# Codex Prism User Guide

English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Prism adds refracted light, Ray, and optional local usage charts to desktop Codex. Windows x64 has a stable installer, and macOS has a preview for Apple Silicon Codex. [Windows stable](https://github.com/JasperSage/Codex-Prism/releases/latest) · [macOS preview](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1) · [Compatibility](../native/compatibility.json)

- [Windows installation](#windows-installation)
- [macOS preview](#macos-preview)
- [Install with an agent](INSTALL-WITH-AN-AGENT.md)
- [Downloads and checksums](#downloads-and-checksums)
- [Ray and effects](#ray-and-effects)
- [Local thread usage](#local-thread-usage)
- [Compare and export turns](#compare-and-export-turns)
- [Live scenes](#live-scenes)
- [Share a scene](#share-a-scene)
- [Task activity and recap](#task-activity-and-recap)
- [Update, restore, and uninstall](#update-restore-and-uninstall)
- [Troubleshooting](#troubleshooting)

## Windows installation

Use Windows x64 and a compatible Microsoft Store build of Codex. Prism uses Windows .NET Framework and looks for the Node runtime bundled with Codex first. [Supported Codex builds](../native/compatibility.json)

1. Download the Windows ZIP and choose **Extract All** in File Explorer. [Windows x64 stable](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip)
2. Quit Codex Prism if it is open, then double-click **Install-Codex-Prism.cmd** in the extracted folder. Choose **Yes** to also set up a **ChatGPT** desktop shortcut, or **No** to use the separate **Codex Prism** shortcut.
3. Open **Codex Prism** from the desktop or Start menu. If Codex is running, save your work and quit Codex from its menu when prompted. Prism will reopen it.

To launch from the taskbar, pin the **Codex Prism** shortcut with the Prism icon once. The running Codex window groups under that pin. An existing Microsoft Store ChatGPT pin opens the original app. The optional **ChatGPT** desktop shortcut also opens Codex with Prism.

If Codex exits before the overlay loads, Prism tries the registered Microsoft Store app once. Updates keep your shortcut choice, and uninstall restores the original shortcuts.

Run `Start-Native-Prism.cmd` from the extracted folder to try Prism without installing it and see startup progress in the console.

## macOS preview

Use macOS 14 or later. Native Codex launch in this preview is for Apple Silicon with official Codex **26.1120.50957 (30866)**. The Universal DMG includes an Intel launcher and runtime for packaging tests. [Compatibility](../native/compatibility.json)

Download and open the DMG, then drag **Codex Prism** to Applications and open it from there. The preview uses ad-hoc signing. If macOS offers **Open Anyway** in **System Settings → Privacy & Security**, follow Apple's steps after verifying the download. If approval is unavailable, use the local build below. [macOS DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.5.3-beta.1/Codex-Prism-macOS-universal-preview.dmg) · [Verify the download](#downloads-and-checksums) · [Apple's instructions](https://support.apple.com/en-us/102445)

Build the same preview locally if you need a source installation.

1. Install Xcode and Node.js 18 or later on the Mac, then run these commands in Terminal.

   ```sh
   git clone --branch v0.5.3-beta.1 --single-branch https://github.com/JasperSage/Codex-Prism.git
   cd Codex-Prism
   node scripts/build-macos.cjs --version v0.5.3-beta.1
   ```

2. Open `dist/Codex-Prism-macOS-universal-preview.dmg`, drag **Codex Prism** to Applications, and open it. The app bundles its runtime. The preview uses ad-hoc signing and is intended for testing on the Mac that built it.
3. If Codex is running, save your work, choose **Wait for Codex**, and quit Codex from its menu. Prism reopens Codex. Look for Ray when the workspace opens. If Prism shows a compatibility message, choose **Open Original Codex** to open the official app.

Keep **Codex Prism** in the Dock for daily launches.

For smoke tests and signed distribution builds, see the [macOS development guide](../CONTRIBUTING.md#macos).

## Downloads and checksums

Compare the SHA-256 of the installer with the line for your file in the release's `SHA256SUMS.txt`.

- **Windows x64.** Run `Get-FileHash -Algorithm SHA256 .\Codex-Prism-Windows-x64.zip`. [Windows stable release](https://github.com/JasperSage/Codex-Prism/releases/latest)
- **macOS.** Run `shasum -a 256 Codex-Prism-macOS-universal-preview.dmg`. [macOS preview release](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1)

### Preview builds on GitHub

To test a newer commit on `main`, sign in to GitHub and open a successful **Verify Prism** push run. Its **Artifacts** section offers `windows-x64-preview` and `macos-universal-preview`. Each archive includes an installer and its checksum. [Verification runs](https://github.com/JasperSage/Codex-Prism/actions/workflows/verify.yml?query=branch%3Amain+event%3Apush)

## Ray and effects

Click Ray to open the panel. Drag Ray to move it, or focus it and use the arrow keys. Hold Shift to move it farther per press. Press Esc with focus on Ray or inside the panel to close the panel and return focus to Ray.

- **Thread** jumps to a question in the open conversation. To start a new question, write it and select **Open as a Codex draft**, then review and send it in Codex.
- The **usage summary above the composer** shows context, token totals, and the latest completed turn’s average output rate when available. Select it to open the detailed charts and controls.
- **Effects** adjusts refraction, spectrum, beam intensity, and rim brightness. Use **Preview animation** to replay the startup refraction or **Reset defaults** to restore the original settings.
- **Data** imports and exports saved scenes.

In **Effects → Workspace scenes**, apply a light and layout preset in one click. **Focus** uses low, still light with the Classic layout. **Review** pairs Tidal facets with a Workbench outline in wide windows. **Showcase** uses bright amber aurora light with the Classic layout. Adjust a scene to suit your workspace. A combination outside the presets appears as **Custom**. Select **Undo** to reverse the last scene switch before editing a scene setting or reloading the window.

Thread switches, tab selections, and settings navigation show brief particles and a changing digit. Select **Still** or enable the system setting for reduced motion to stop them. Choose **Workbench** under **Thread layout** to see a side outline when there is room. **Pause Prism** in the Effects tab removes the overlay and pauses usage and task updates. Ray stays available with a **Resume Prism** button. The pause setting carries across windows and launches.

The macOS preview offers **Gentle**, **Enhanced**, and **Still** under **Light motion**. Gentle is the default. It adds a short startup refraction and brief animations for drag release, panel opening and tab switches, task state, and new chart bars. Prism follows the system's reduced-motion setting.

Ray, the outline, task messages, chart labels, and number formats follow the display language in Codex. English, Simplified Chinese, Traditional Chinese, Japanese, and Korean are available, with English as the fallback. Installer text, launcher messages, and the optional plugin listing use English.

![The Effects controls in a light workspace](images/effects.png)

## Live scenes

Open **Ray → Effects → Live scenes**. Choose a scene for **While working**, **Awaiting approval**, or **Just finished**. For a first setup, try **Focus** while working, **Showcase** for approval, and **Review** at completion. A row’s preview button applies its light temporarily, even before you connect task activity.

To run the rules on real tasks, connect task activity and open a local thread. Rules follow events from that thread. The lighting returns to your saved scene when the stage ends or you switch threads. A manual lighting adjustment takes precedence for the current stage. Rules preserve the thread layout and respect the pause setting and system Reduce Motion. Choose **Keep current** for any stage you want to leave alone.

## Share a scene

Open **Ray → Data**. **Export scene** saves your six lighting and layout settings as a JSON file. **Copy saved scene** gives you the same recipe as text.

Choose **Import scene** or drop a JSON file onto the import area. Review the swatch and settings, then select **Apply scene**. **Undo** restores the previous scene. For a recipe copied as text, open **Paste a recipe** and select **Preview recipe**. The preview shows any motion adjustment when moving between Windows and macOS.

![Ray's Data tab with scene file import, export, and preview](images/data.png)

## Local thread usage

Prism enables local usage on a fresh profile. Open the summary above the composer to change **Local thread usage**. Prism remembers your choice across windows and launches.

Open a local thread to see the usage summary above the composer. In a read-only conversation, it appears by the title. Select the summary to see recent turns, compare them, or export a CSV.

- **Thread total** is the token total recorded by Codex. The input count includes cached input.
- **Context usage** is the token count from the latest model call divided by the context limit.
- **Last turn average** divides output tokens by the full turn time, including tool use and waiting.

**Output by turn** shows up to 12 recent turns with complete data. Select a bar for its output and average rate. Missing values appear as **—**, and the panel shows a waiting message until the thread supplies data. Prism reads counts and timing from the selected local thread and computes these figures in memory.

## Compare and export turns

After enabling **Local thread usage**, open the composer summary and choose **Compare turns**. The two most recent complete records are selected initially. Pick a baseline and another turn to see their output tokens, elapsed time, and average output rate. **Change** subtracts the baseline from the second turn. When Prism can match a displayed question to that turn, **Locate question** scrolls to it and briefly outlines it.

To use the figures in a spreadsheet, open **Usage → Export usage CSV**. The CSV contains the open thread's available totals and recent completed turns. Turn numbers refer to positions in that sample. Blank cells indicate missing or inapplicable values. Export requires local usage to be enabled.

## Task activity and recap

In **Ray → Thread**, select **Connect task activity**. Follow the Codex prompts to install the optional local activity plugin and review its hooks. If you already use the activity plugin, update it to v0.5.0 from the Codex plugin page. Ray shows running tasks, requests for approval, completion, and interruption. The hook saves the phase, timestamps, and hashed identifiers in the user directory. [Codex hook documentation](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks)

**Last completed task** shows the latest recorded completion for the open local thread. **Jump to question** opens the corresponding question when Ray can match the turn in the conversation. When **Local thread usage** is enabled, the recap also shows output and time for that exact turn when the figures are available. Use a new task to try the recap after updating the activity plugin.

![Ray's Thread panel showing the completed turn, its usage, and the Jump to question button](images/task-recap.png)

## Update, restore, and uninstall

- **Windows.** Select **Update Codex Prism** from Start. If Codex is open through Prism, the update waits up to ten minutes after confirmation for you to quit Codex normally. To restore the original appearance, pause Prism in Ray. To uninstall, quit Codex and select **Uninstall Codex Prism** from Start.
- **macOS.** Right-click the Prism Dock icon and select **Check for Updates**, then quit Codex normally. The update keeps your app in its current Applications folder. A preview update may require macOS approval on first open. To restore the original appearance, choose **Quit Codex Prism** from its Dock menu. To uninstall, quit Prism and move **Codex Prism.app** to the Trash.

Updates run when you ask for them, check SHA-256, and preserve your Prism settings. To add the updater to an older installation or recover from a network failure, use the latest ZIP or DMG once. [Downloads](../README.md) · [Agent installation and updates](INSTALL-WITH-AN-AGENT.md)

Manage the optional activity hook on the Codex plugin page.

## Troubleshooting

- **Codex reports `Connection for host ID local not found`.** This launch error has been reported for Microsoft Store Codex `26.1120.6357.0`. If Codex closed, use the **ChatGPT** entry in Start to relaunch the registered app. [Upstream report](https://github.com/openai/codex/issues/64186)

- **Windows blocks the installer script.** Verify the ZIP's source and checksum. For a trusted archive, use **Properties → Unblock** on the ZIP and extract it again.
- **The usage summary and Ray are missing.** On Windows, quit Codex normally and use the **Codex Prism** desktop shortcut. The Microsoft Store entry opens the original desktop app. After a Codex update, check its build against the compatibility file. [Compatibility](../native/compatibility.json)
- **Data and Compare turns are missing.** Install the current release for your platform. [Downloads](#downloads-and-checksums)
- **The chart is empty.** Open a local thread, enable **Local thread usage**, and wait for a completed turn with timing and token data.
- **Preview animation is disabled.** Resume the skin and select a motion setting with animation. Prism uses still visuals when the system requests reduced motion.
- **Activity stays disconnected.** Check that the plugin is enabled, review its hooks in Codex settings, and run a local task.
- **Startup fails.** The Windows log is at `%LOCALAPPDATA%\Tideglass\native-launch.log`. The macOS log is at `~/Library/Logs/Codex Prism/native-launch.log`. Include your OS, architecture, Codex build, and a redacted log excerpt when reporting a bug. [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

[Contributing](../CONTRIBUTING.md) · [MIT License](../LICENSE)
