# Codex Prism User Guide

English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Prism adds refracted light, a draggable companion named Ray, and optional local thread usage to desktop Codex. The Windows installer is available from Releases. The macOS preview is built from source. [Releases](https://github.com/JasperSage/Codex-Prism/releases) · [Compatibility](../native/compatibility.json)

- [Windows installation](#windows-installation)
- [macOS preview](#macos-preview)
- [Ray and effects](#ray-and-effects)
- [Local thread usage](#local-thread-usage)
- [Task activity](#task-activity)
- [Update, restore, and uninstall](#update-restore-and-uninstall)
- [Troubleshooting](#troubleshooting)

## Windows installation

Use Windows x64 and a compatible Microsoft Store build of Codex. Prism uses Windows .NET Framework and looks for the Node runtime bundled with Codex first. [Supported Codex builds](../native/compatibility.json)

1. [Download the Windows ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) and extract it. If the release supplies a SHA-256 checksum, compare it with `Get-FileHash -Algorithm SHA256 .\Codex-Prism-Windows-x64.zip` in PowerShell.
2. Double-click **Install-Codex-Prism.cmd** in the extracted folder.
3. Open **Codex Prism** from the desktop or Start menu. If Codex is running, save your work and quit Codex from its menu when prompted. Prism will reopen it.

Run `Start-Native-Prism.cmd` from the extracted folder to try Prism without installing it and see startup progress in the console.

## macOS preview

Finder launch in the current preview is enabled for official Codex **26.1120.50957 (30866)** on Apple Silicon. The Universal package contains arm64 and x86_64 slices. Compatible Intel Codex builds are added after native testing. The build targets macOS 14 or later. [Compatibility](../native/compatibility.json)

1. Install Xcode and Node.js 18 or later on a Mac. Check out the source that contains this guide and run `node scripts/build-macos.cjs` from the repository root.
2. Open `dist/Codex-Prism-macOS-universal-preview.dmg`, drag **Codex Prism** to Applications, and open it from Finder. The app bundles its runtime.
3. If Codex is running, save your work, choose **Wait for Codex**, and quit Codex from its menu. If Prism shows a compatibility message, choose **Open Original Codex** to open the official app.

For smoke tests and signed distribution builds, see the [macOS development guide](../CONTRIBUTING.md#macos).

## Ray and effects

Click Ray to open the panel. Drag Ray to move it, or focus it and use the arrow keys. Hold Shift to move it farther per press. Press Esc with focus inside the panel to close it and return focus to Ray.

- **Thread** jumps to a question in the open conversation. To start a new question, write it and select **Open as a Codex draft**, then review and send it in Codex.
- **Usage** shows token counts and output by turn after you turn on **Local thread usage**.
- **Effects** adjusts refraction, spectrum, beam intensity, and rim brightness. Use **Preview animation** to replay the startup refraction or **Reset defaults** to restore the original settings.

Choose **Workbench** under **Thread layout** to see a side outline when there is room. **Pause skin** removes the visual overlay until you select **Resume skin**.

The macOS preview offers **Gentle**, **Enhanced**, and **Still** under **Light motion**. Gentle is the default. It adds a short startup refraction and brief animations for drag release, panel changes, task state, and new chart bars. Prism follows the system's reduced-motion setting.

Ray, the outline, task messages, chart labels, and number formats follow the display language in Codex. English, Simplified Chinese, Traditional Chinese, Japanese, and Korean are available, with English as the fallback.

![The Effects controls in a light workspace](images/effects.png)

*The screenshot uses a demo thread and sample data.*

## Local thread usage

Usage starts off. Open a local thread and turn on **Ray → Usage → Local thread usage**. A compact readout appears under the composer. Select it to open the usage panel.

- **Thread total** is the token total recorded by Codex. The input count includes cached input.
- **Context usage** is the token count from the latest model call divided by the context limit.
- **Last turn average** divides output tokens by the full turn time, including tool use and waiting.

**Output by turn** shows up to 12 recent turns with complete data. Select a bar for its output and average rate. Missing values appear as **—**, and the panel shows a waiting message until the thread supplies data. Prism reads counts and timing from the selected local thread and computes these figures in memory.

## Task activity

In **Ray → Thread**, select **Connect task activity**. Follow the Codex prompts to install the optional local activity plugin and review its hooks. Ray then shows running tasks, requests for approval, completion, and interruption. The hook saves the phase, a timestamp, and hashed identifiers in the user directory. [Codex hook documentation](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks)

## Update, restore, and uninstall

- On **Windows**, quit Codex and run the new `Install-Codex-Prism.cmd` to update. Your shortcuts still work. For the original appearance, quit Codex and reopen it from its original shortcut. To uninstall, quit Prism and run **Uninstall Codex Prism** from the Start menu.
- On **macOS**, quit Prism and replace the app in Applications to update. To restore the original appearance in an open Codex window, choose **Quit Codex Prism** from Prism's Dock menu. To uninstall, quit Prism and move **Codex Prism.app** to the Trash.

Manage the optional activity hook on the Codex plugin page.

## Troubleshooting

- **Windows blocks the installer script.** Verify the ZIP's source and checksum. For a trusted archive, use **Properties → Unblock** on the ZIP and extract it again.
- **Ray is missing.** Launch from **Codex Prism** and open the Codex workspace. After a Codex update, check the build against the compatibility file and look at the launch log. [Compatibility](../native/compatibility.json)
- **The chart is empty.** Open a local thread, enable **Local thread usage**, and wait for a completed turn with timing and token data.
- **Preview animation is disabled.** Resume the skin and select a motion setting with animation. Prism uses still visuals when the system requests reduced motion.
- **Activity stays disconnected.** Check that the plugin is enabled, review its hooks in Codex settings, and run a local task.
- **Startup fails.** The Windows log is at `%LOCALAPPDATA%\Tideglass\native-launch.log`. The macOS log is at `~/Library/Logs/Codex Prism/native-launch.log`. Include your OS, architecture, Codex build, and a redacted log excerpt when reporting a bug. [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

[Contributing](../CONTRIBUTING.md) · [MIT License](../LICENSE)
