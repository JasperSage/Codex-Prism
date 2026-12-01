import AppKit
import Darwin
import Security

private struct LaunchError: LocalizedError {
    let errorDescription: String?

    init(_ description: String) {
        errorDescription = description
    }
}

private struct Compatibility: Decodable {
    struct Mac: Decodable {
        struct Build: Decodable {
            let version: String
            let build: String
            let verified: Bool
        }

        let bundleId: String
        let teamId: String
        let builds: [String: [Build]]
    }

    let macOS: Mac
}

private struct CodexHost {
    let url: URL
    let executable: URL
    let version: String
    let build: String
}

private struct PrismInstall {
    static var architecture: String {
        #if arch(arm64)
        return "arm64"
        #else
        return "x64"
        #endif
    }

    let resources: URL
    let compatibility: Compatibility.Mac
    let preview: Bool
    let logs = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Logs/Codex Prism", isDirectory: true)

    init() throws {
        guard let resources = Bundle.main.resourceURL else {
            throw LaunchError("The Prism application resources are missing.")
        }
        self.resources = resources
        let file = resources.appendingPathComponent("native/compatibility.json")
        compatibility = try JSONDecoder().decode(Compatibility.self, from: Data(contentsOf: file)).macOS
        preview = Bundle.main.object(forInfoDictionaryKey: "PrismPreview") as? Bool == true
    }

    func resolveHost(at location: URL? = nil) throws -> CodexHost {
        guard let installed = location ?? NSWorkspace.shared.urlForApplication(withBundleIdentifier: compatibility.bundleId) else {
            throw LaunchError("Install the official ChatGPT desktop app with Codex, then open Prism again.")
        }
        let url = installed.resolvingSymlinksInPath()
        guard let bundle = Bundle(url: url),
              bundle.bundleIdentifier == compatibility.bundleId,
              let executable = bundle.executableURL,
              let version = bundle.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
              let build = bundle.object(forInfoDictionaryKey: "CFBundleVersion") as? String
        else {
            throw LaunchError("The selected app is missing Codex bundle information.")
        }
        let expectedCPU = Self.architecture == "arm64" ? CPU_TYPE_ARM64 : CPU_TYPE_X86_64
        guard bundle.executableArchitectures?.contains(NSNumber(value: expectedCPU)) == true else {
            throw LaunchError("Install the official Codex app for this Mac's architecture.")
        }
        let requirementText = "anchor apple generic and identifier \"\(compatibility.bundleId)\" and certificate leaf[subject.OU] = \"\(compatibility.teamId)\""
        var requirement: SecRequirement?
        var code: SecStaticCode?
        let flags = SecCSFlags(rawValue: UInt32(kSecCSStrictValidate | kSecCSCheckAllArchitectures))
        guard SecRequirementCreateWithString(requirementText as CFString, [], &requirement) == errSecSuccess,
              let requirement,
              SecStaticCodeCreateWithPath(url as CFURL, [], &code) == errSecSuccess,
              let code,
              SecStaticCodeCheckValidity(code, flags, requirement) == errSecSuccess
        else {
            throw LaunchError("Choose a Codex app with a valid OpenAI signature.")
        }
        return CodexHost(url: url, executable: executable, version: version, build: build)
    }

    func supports(_ host: CodexHost) -> Bool {
        compatibility.builds[Self.architecture]?.contains {
            $0.version == host.version && $0.build == host.build && ($0.verified || preview)
        } == true
    }

    func makeRunner(for host: CodexHost, arguments: [String]) -> Process {
        let process = Process()
        process.executableURL = Bundle.main.bundleURL.appendingPathComponent("Contents/MacOS/node")
        // The bridge handles local I/O and runs in the interpreter on both architectures.
        process.arguments = ["--jitless", resources.appendingPathComponent("native/launch.cjs").path, host.executable.path] + arguments
        process.currentDirectoryURL = resources
        var environment = ProcessInfo.processInfo.environment
        environment.removeValue(forKey: "NODE_OPTIONS")
        environment.removeValue(forKey: "NODE_PATH")
        process.environment = environment
        return process
    }

    func otherCodexIsRunning() -> Bool {
        NSRunningApplication.runningApplications(withBundleIdentifier: compatibility.bundleId).contains {
            !$0.isTerminated
        }
    }
}

private final class Launcher: NSObject, NSApplicationDelegate {
    private var runner: Process?
    private var timer: Timer?
    private var quitting = false
    private var quitReplied = false
    private var runnerOutput = Data()
    private var lock: Int32 = -1
    private var updatePending = false
    private var updater: Process?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let applicationItem = NSMenuItem()
        let applicationMenu = NSMenu(title: "Codex Prism")
        applicationMenu.addItem(updateItem())
        applicationMenu.addItem(withTitle: "Quit Codex Prism", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        applicationItem.submenu = applicationMenu
        menu.addItem(applicationItem)
        NSApp.mainMenu = menu

        do {
            let install = try PrismInstall()
            try FileManager.default.createDirectory(at: install.logs, withIntermediateDirectories: true,
                                                    attributes: [.posixPermissions: 0o700])
            let lockPath = install.logs.appendingPathComponent("launcher.lock").path
            lock = open(lockPath, O_WRONLY | O_CREAT | O_NOFOLLOW, 0o600)
            guard lock >= 0 else { throw LaunchError("Prism could not open its launcher lock.") }
            guard flock(lock, LOCK_EX | LOCK_NB) == 0 else {
                NSApp.terminate(nil)
                return
            }
            let updateLock = Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent(".codex-prism-update.lock")
            if FileManager.default.fileExists(atPath: updateLock.path) {
                throw LaunchError("Codex Prism is being updated. Open it again when the update finishes.")
            }
            let host = try install.resolveHost()
            guard install.supports(host) else {
                show("Codex compatibility", "Codex \(host.version) (\(host.build)) is not listed for this build of Prism.", original: host)
                return
            }
            if install.otherCodexIsRunning() {
                waitForCodex(install)
            } else {
                start(install, host: host)
            }
        } catch {
            show("Codex Prism could not start", error.localizedDescription)
        }
    }

    func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
        let menu = NSMenu()
        menu.addItem(updateItem())
        return menu
    }

    private func updateItem() -> NSMenuItem {
        let item = NSMenuItem(title: "Check for Updates", action: #selector(requestUpdate), keyEquivalent: "")
        item.target = self
        return item
    }

    @objc private func requestUpdate() {
        guard updater == nil && !updatePending else { return }
        if runner?.isRunning == true {
            updatePending = true
            let alert = NSAlert()
            alert.messageText = "Codex Prism update scheduled"
            alert.informativeText = "Prism will check for updates when you quit Codex. You can finish working and quit from the Codex menu when ready."
            alert.addButton(withTitle: "OK")
            NSApp.activate(ignoringOtherApps: true)
            alert.runModal()
        } else {
            startUpdate()
        }
    }

    private func startUpdate() {
        timer?.invalidate()
        updatePending = false
        guard let resources = Bundle.main.resourceURL else { return }
        let child = Process()
        child.executableURL = URL(fileURLWithPath: "/bin/bash")
        child.arguments = [resources.appendingPathComponent("native/install-macos.sh").path, "--update",
                           Bundle.main.bundleURL.path, String(ProcessInfo.processInfo.processIdentifier)]
        let output = Pipe()
        child.standardOutput = output
        child.standardError = output
        child.terminationHandler = { [weak self] stopped in
            let data = output.fileHandleForReading.readDataToEndOfFile()
            let lines = String(decoding: data, as: UTF8.self).split(whereSeparator: \.isNewline)
            DispatchQueue.main.async { [weak self] in
                guard let self else { return }
                self.updater = nil
                let details = lines.suffix(stopped.terminationStatus == 0 ? 1 : 3).joined(separator: "\n")
                let title = stopped.terminationStatus == 0 ? "Codex Prism Update" : "Codex Prism Could Not Update"
                self.show(title, details.isEmpty ? "Open Codex Prism again when ready." : details)
            }
        }
        do {
            try child.run()
            updater = child
        } catch {
            show("Codex Prism Could Not Update", error.localizedDescription)
        }
    }

    private func waitForCodex(_ install: PrismInstall) {
        let alert = NSAlert()
        alert.messageText = "Quit Codex to open it with Prism"
        alert.informativeText = "Save your work and quit Codex from its menu. Prism will wait up to two minutes."
        alert.addButton(withTitle: "Wait for Codex")
        alert.addButton(withTitle: "Cancel")
        NSApp.activate(ignoringOtherApps: true)
        guard alert.runModal() == .alertFirstButtonReturn else {
            NSApp.terminate(nil)
            return
        }
        let deadline = ProcessInfo.processInfo.systemUptime + 120
        var ready = false
        timer = Timer.scheduledTimer(withTimeInterval: 0.35, repeats: true) { [weak self] timer in
            guard let self else { timer.invalidate(); return }
            let isClear = !install.otherCodexIsRunning()
            if isClear && ready {
                timer.invalidate()
                self.timer = nil
                do {
                    let host = try install.resolveHost()
                    guard install.supports(host) else {
                        self.show("Codex compatibility", "Codex updated to \(host.version) (\(host.build)).", original: host)
                        return
                    }
                    self.start(install, host: host)
                } catch {
                    self.show("Codex Prism could not start", error.localizedDescription)
                }
            } else if ProcessInfo.processInfo.systemUptime >= deadline {
                timer.invalidate()
                self.timer = nil
                self.show("Codex is still running", "Open Codex Prism again after Codex quits.")
            } else {
                ready = isClear
            }
        }
    }

    private func start(_ install: PrismInstall, host: CodexHost) {
        let log = install.logs.appendingPathComponent("native-launch.log")
        let child = install.makeRunner(for: host, arguments: [log.path])
        let output = Pipe()
        child.standardOutput = output
        child.standardError = FileHandle.nullDevice
        output.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let chunk = handle.availableData
            guard !chunk.isEmpty else {
                handle.readabilityHandler = nil
                return
            }
            DispatchQueue.main.async { [weak self] in self?.receiveRunnerOutput(chunk) }
        }
        child.terminationHandler = { [weak self] stopped in
            let status = stopped.terminationStatus
            DispatchQueue.main.async { [weak self] in
                guard let self else { return }
                self.runner = nil
                if self.updatePending {
                    self.startUpdate()
                } else if self.quitting {
                    self.finishQuit()
                } else if status != 0 {
                    self.show("Codex Prism stopped", "Check the startup log at \(log.path).", original: host)
                } else {
                    NSApp.terminate(nil)
                }
            }
        }
        do {
            try child.run()
            runner = child
        } catch {
            output.fileHandleForReading.readabilityHandler = nil
            show("Codex Prism could not start", error.localizedDescription, original: host)
        }
    }

    private func receiveRunnerOutput(_ chunk: Data) {
        runnerOutput.append(chunk)
        while let end = runnerOutput.firstIndex(of: 10) {
            let line = String(decoding: runnerOutput[..<end], as: UTF8.self)
            runnerOutput.removeSubrange(...end)
            if line == "PRISM_OVERLAY_DETACHED" && quitting && !updatePending { finishQuit() }
        }
        if runnerOutput.count > 4096 { runnerOutput.removeAll() }
    }

    private func finishQuit() {
        guard !quitReplied else { return }
        quitReplied = true
        NSApp.reply(toApplicationShouldTerminate: true)
    }

    private func show(_ title: String, _ description: String, original: CodexHost? = nil) {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = description
        if original != nil {
            alert.addButton(withTitle: "Open Original Codex")
            alert.addButton(withTitle: "Check for Updates")
        }
        alert.addButton(withTitle: "Close")
        NSApp.activate(ignoringOtherApps: true)
        let choice = alert.runModal()
        if choice == .alertFirstButtonReturn, let original {
            NSWorkspace.shared.openApplication(at: original.url, configuration: .init())
        } else if choice == .alertSecondButtonReturn && original != nil {
            startUpdate()
            return
        }
        if quitting { finishQuit() } else { NSApp.terminate(nil) }
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if updater?.isRunning == true { return .terminateCancel }
        guard let runner, runner.isRunning else { return .terminateNow }
        if !quitting {
            quitting = true
            runner.terminate()
        }
        return .terminateLater
    }

    func applicationWillTerminate(_ notification: Notification) {
        timer?.invalidate()
        if lock >= 0 { close(lock) }
    }
}

@main
private struct CodexPrism {
    static func main() {
        var arguments = Array(CommandLine.arguments.dropFirst())
        if let first = arguments.first, ["--probe", "--smoke", "--smoke-shell"].contains(first) {
            let option = arguments.removeFirst()
            do {
                var location: URL?
                if let index = arguments.firstIndex(of: "--codex-app") {
                    guard index + 1 < arguments.count else { throw LaunchError("--codex-app requires a path.") }
                    location = URL(fileURLWithPath: arguments[index + 1])
                    arguments.removeSubrange(index...index + 1)
                }
                guard arguments.count <= (option == "--probe" ? 0 : 1) else {
                    throw LaunchError("Use --probe, --smoke [locale], or --smoke-shell [locale], optionally followed by --codex-app PATH.")
                }
                let install = try PrismInstall()
                let host = try install.resolveHost(at: location)
                print("Testing Codex \(host.version) (\(host.build)) on \(PrismInstall.architecture).")
                fflush(stdout)
                let runner = install.makeRunner(for: host, arguments: [option] + arguments)
                try runner.run()
                runner.waitUntilExit()
                exit(runner.terminationStatus)
            } catch {
                FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8))
                exit(1)
            }
        }
        let app = NSApplication.shared
        let launcher = Launcher()
        app.delegate = launcher
        app.setActivationPolicy(.regular)
        withExtendedLifetime(launcher) { app.run() }
    }
}
