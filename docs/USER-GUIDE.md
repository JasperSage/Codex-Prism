# Codex Prism User Guide

English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Prism adds refracted light, Ray, and optional local usage charts to native Codex on Windows x64 and macOS. Use a preview from `main` for the Data tab and turn comparison. Windows also has a stable ZIP with the original lighting controls and usage panel. [Preview packages](#preview-builds-on-github) · [Windows stable](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Compatibility](../native/compatibility.json)

- [Windows installation](#windows-installation)
- [macOS preview](#macos-preview)
- [Preview builds on GitHub](#preview-builds-on-github)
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

1. [Get the Windows preview](#preview-builds-on-github) for the Data tab and turn comparison, or [download the stable Windows ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip). Extract the installer ZIP before proceeding.
2. Double-click **Install-Codex-Prism.cmd** in the extracted folder.
3. Open **Codex Prism** from the desktop or Start menu. If Codex is running, save your work and quit Codex from its menu when prompted. Prism will reopen it.

Run `Start-Native-Prism.cmd` from the extracted folder to try Prism without installing it and see startup progress in the console.

## macOS preview

Use macOS 14 or later. The official Apple Silicon Codex **26.1120.50957 (30866)** is listed for preview testing and still awaits native acceptance. The Universal DMG includes an Intel launcher and runtime, but the launcher has no compatible Intel Codex host listed yet. [Compatibility](../native/compatibility.json)

To try the prebuilt DMG, download **macos-universal-preview** from a successful verification run, check its SHA-256, then open the DMG and drag **Codex Prism** to Applications. The preview uses ad-hoc signing. If macOS blocks the download, build the same revision on your Mac. [Find and verify a package](#preview-builds-on-github)

To build the current preview from source:

1. Install Xcode and Node.js 18 or later on the Mac, then run these commands in Terminal.

   ```sh
   git clone --branch main --single-branch https://github.com/JasperSage/Codex-Prism.git
   cd Codex-Prism
   node scripts/build-macos.cjs
   ```

2. Open `dist/Codex-Prism-macOS-universal-preview.dmg`, drag **Codex Prism** to Applications, and open it. The app bundles its runtime. The preview uses ad-hoc signing and is intended for testing on the Mac that built it.
3. If Codex is running, save your work, choose **Wait for Codex**, and quit Codex from its menu. Prism reopens Codex. Look for Ray when the workspace opens. If Prism shows a compatibility message, choose **Open Original Codex** to open the official app.

For smoke tests and signed distribution builds, see the [macOS development guide](../CONTRIBUTING.md#macos).

## Preview builds on GitHub

Sign in to GitHub and open a successful **Verify Prism** push run on `main` for the commit you want. Download the artifact named for your platform and unzip it. Each download contains an installer and `SHA256SUMS.txt`. If the artifact has expired, select a newer run or build locally. [Verification runs](https://github.com/JasperSage/Codex-Prism/actions/workflows/verify.yml?query=branch%3Amain+event%3Apush)

- **macos-universal-preview** contains the ad-hoc-signed Universal DMG. Run `shasum -a 256 -c SHA256SUMS.txt` in the extracted folder. If macOS blocks the downloaded app, use the local build steps above.
- **windows-x64-preview** contains the Windows preview ZIP. Compare `Get-FileHash -Algorithm SHA256 .\Codex-Prism-Windows-x64-preview.zip` with the checksum, then fully extract the installer ZIP and follow the Windows installation steps.

## Ray and effects

Click Ray to open the panel. Drag Ray to move it, or focus it and use the arrow keys. Hold Shift to move it farther per press. Press Esc with focus on Ray or inside the panel to close the panel and return focus to Ray.

- **Thread** jumps to a question in the open conversation. To start a new question, write it and select **Open as a Codex draft**, then review and send it in Codex.
- **Usage** shows token counts and output by turn after you turn on **Local thread usage**.
- **Effects** adjusts refraction, spectrum, beam intensity, and rim brightness. Use **Preview animation** to replay the startup refraction or **Reset defaults** to restore the original settings.
- **Data** imports and exports saved scenes, and exports usage for the open local thread.

In the `main` preview, **Effects → Workspace scenes** applies a light and layout preset in one click. **Focus** uses low, still light with the Classic layout. **Review** pairs Tidal facets with a Workbench outline in wide windows. **Showcase** uses bright amber aurora light with the Classic layout. Adjust a scene to suit your workspace. A combination outside the presets appears as **Custom**. Select **Undo** to reverse the last scene switch before editing a scene setting or reloading the window. The Windows v0.3.0 stable package has the individual controls.

Choose **Workbench** under **Thread layout** to see a side outline when there is room. **Pause skin** removes the visual overlay until you select **Resume skin**.

The macOS preview offers **Gentle**, **Enhanced**, and **Still** under **Light motion**. Gentle is the default. It adds a short startup refraction and brief animations for drag release, panel opening and tab switches, task state, and new chart bars. Prism follows the system's reduced-motion setting.

Ray, the outline, task messages, chart labels, and number formats follow the display language in Codex. English, Simplified Chinese, Traditional Chinese, Japanese, and Korean are available, with English as the fallback. Installer text, launcher messages, and the optional plugin listing use English.

![The Effects controls in a light workspace](images/effects.png)

## Live scenes

In the Windows and macOS previews from `main`, open **Ray → Effects → Live scenes**. Choose a scene for **While working**, **Awaiting approval**, or **Just finished**. For a first setup, try **Focus** while working, **Showcase** for approval, and **Review** at completion. A row’s preview button applies its light temporarily, even before you connect task activity.

To run the rules on real tasks, connect task activity and open a local thread. Rules follow events from that thread. The lighting returns to your saved scene when the stage ends or you switch threads. A manual lighting adjustment takes precedence for the current stage. Rules preserve the thread layout and respect Pause skin and system Reduce Motion. Choose **Keep current** for any stage you want to leave alone.

## Share a scene

Open **Ray → Data**. **Export scene** saves your six lighting and layout settings as a JSON file. **Copy saved scene** gives you the same recipe as text.

Choose **Import scene** or drop a JSON file onto the import area. Review the swatch and settings, then select **Apply scene**. **Undo** restores the previous scene. For a recipe copied as text, open **Paste a recipe** and select **Preview recipe**. The preview shows any motion adjustment when moving between Windows and macOS.

![Ray's Data tab with scene file import, export, preview, and usage CSV actions](images/data.png)

## Local thread usage

Usage starts off. Open a local thread and turn on **Ray → Usage → Local thread usage**. A compact readout appears under the composer. Select it to open the usage panel.

- **Thread total** is the token total recorded by Codex. The input count includes cached input.
- **Context usage** is the token count from the latest model call divided by the context limit.
- **Last turn average** divides output tokens by the full turn time, including tool use and waiting.

**Output by turn** shows up to 12 recent turns with complete data. Select a bar for its output and average rate. Missing values appear as **—**, and the panel shows a waiting message until the thread supplies data. Prism reads counts and timing from the selected local thread and computes these figures in memory.

## Compare and export turns

After enabling **Local thread usage**, open **Usage → Compare turns**. The two most recent complete records are selected initially. Pick a baseline and another turn to see their output tokens, elapsed time, and average output rate. **Change** subtracts the baseline from the second turn. When Ray can match a displayed question to that turn, **Locate question** scrolls to it and briefly outlines it.

To use the figures in a spreadsheet, open **Data → Export usage CSV**. The CSV contains the open thread's available totals and recent completed turns. Turn numbers refer to positions in that sample. Blank cells indicate missing or inapplicable values. Export requires local usage to be enabled.

## Task activity and recap

In **Ray → Thread**, select **Connect task activity**. Follow the Codex prompts to install the optional local activity plugin and review its hooks. If you already use the activity plugin, update it to v0.5.0 from the Codex plugin page. Ray shows running tasks, requests for approval, completion, and interruption. The hook saves the phase, timestamps, and hashed identifiers in the user directory. [Codex hook documentation](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks)

**Last completed task** shows the latest recorded completion for the open local thread. **Jump to question** opens the corresponding question when Ray can match the turn in the conversation. When **Local thread usage** is enabled, the recap also shows output and time for that exact turn when the figures are available. Use a new task to try the recap after updating the activity plugin.

![Ray's Thread panel showing the completed turn, its usage, and the Jump to question button](images/task-recap.png)

## Update, restore, and uninstall

- On **Windows**, quit Codex and run the new `Install-Codex-Prism.cmd` to update. Your shortcuts still work. For the original appearance, quit Codex and reopen it from its original shortcut. To uninstall, quit Prism and run **Uninstall Codex Prism** from the Start menu.
- On **macOS**, quit Prism and replace the app in Applications to update. To restore the original appearance in an open Codex window, choose **Quit Codex Prism** from Prism's Dock menu. To uninstall, quit Prism and move **Codex Prism.app** to the Trash.

Manage the optional activity hook on the Codex plugin page.

## Troubleshooting

- **Windows blocks the installer script.** Verify the ZIP's source and checksum. For a trusted archive, use **Properties → Unblock** on the ZIP and extract it again.
- **Ray is missing.** Launch from **Codex Prism** and open the Codex workspace. After a Codex update, check the build against the compatibility file and look at the launch log. [Compatibility](../native/compatibility.json)
- **Data and Compare turns are missing.** Install the latest `main` preview for your platform. [Preview packages](#preview-builds-on-github)
- **The chart is empty.** Open a local thread, enable **Local thread usage**, and wait for a completed turn with timing and token data.
- **Preview animation is disabled.** Resume the skin and select a motion setting with animation. Prism uses still visuals when the system requests reduced motion.
- **Activity stays disconnected.** Check that the plugin is enabled, review its hooks in Codex settings, and run a local task.
- **Startup fails.** The Windows log is at `%LOCALAPPDATA%\Tideglass\native-launch.log`. The macOS log is at `~/Library/Logs/Codex Prism/native-launch.log`. Include your OS, architecture, Codex build, and a redacted log excerpt when reporting a bug. [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

[Contributing](../CONTRIBUTING.md) · [MIT License](../LICENSE)
