# Codex Prism

English · [简体中文](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

A visual add-on for native Codex on Windows. Prism adds refracted light, a draggable companion named Ray, and an optional local usage panel.

[Download for Windows](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Releases](https://github.com/JasperSage/Codex-Prism/releases) · [Report an issue](https://github.com/JasperSage/Codex-Prism/issues) · [Contributing](CONTRIBUTING.md)

![Prism's dark workspace with Ray's usage panel and token totals below the composer](docs/images/usage.png)

*The English screenshots use a demo thread and sample data.*

## Install and open

Use Windows x64 and a [supported Microsoft Store version of Codex](native/compatibility.json). Prism uses the Windows .NET Framework and the Node runtime bundled with Codex.

1. [Download the Windows ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) and extract it. The [source ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip) includes the same installer.
2. Double-click **Install-Codex-Prism.cmd** in the extracted folder.
3. Open **Codex Prism** from the desktop or Start menu. If Codex is already running, save your work and quit it from its menu when prompted. Prism will reopen the native window.

To try Prism without installing it, run `Start-Native-Prism.cmd` from the extracted folder. The console shows startup progress.

If Windows blocks the downloaded PowerShell script, review the package source first. For a package you trust, use **Properties → Unblock** on the ZIP and extract it again.

## Language

Prism follows the display language selected in Codex Settings. The companion panel, thread outline, task messages, chart labels, and numbers update when Codex applies the language. English, Simplified Chinese, Traditional Chinese, Japanese, and Korean are available. Prism uses English for other languages. The Windows installer, startup messages, and optional plugin listing use English.

## Light effects and layout

Click Ray to open the panel. Drag it to move it, or focus it and use the arrow keys. On the **Effects** tab, choose a refraction shape and spectrum, tune the beam and rim separately, or preview the startup animation. Prism respects the system's reduced-motion preference. **Workbench** adds an outline when there is enough space. **Pause skin** removes the visual overlay until you resume it.

![Prism's refraction animation on startup](docs/images/startup.png)

![The light workspace with the Effects tab and independent light controls](docs/images/effects.png)

## Local usage and task activity

Open a local thread and turn on **Ray → Usage → Local thread usage**. The compact figures appear below the composer. Select a bar in **Output by turn** to inspect up to 12 recent turns with complete data.

| Reading | What it measures |
| --- | --- |
| Thread total | Token totals recorded by Codex. Cached input is part of input. |
| Context usage | The latest recorded model call's tokens divided by the context limit. |
| Last turn average | Output tokens divided by the full turn duration, including tools and waiting. |

Usage is off by default. Once enabled, Prism reads token counts and timing from the open local thread and calculates the display in memory. Missing values appear as **—** or a waiting state.

Use **Thread** to jump to a question or open a new Codex draft for review. **Connect task activity** opens the optional local Codex hook that lets Ray react to running, completed, and interrupted tasks or requests for approval.

## Update, uninstall, and troubleshoot

- **Update** by quitting Codex Prism and running `Install-Codex-Prism.cmd` from the new release. The shortcuts stay in place.
- **Use the original appearance** by quitting and reopening Codex from its original shortcut. Prism's overlay connects at startup through the **Codex Prism** shortcut.
- **Uninstall** by quitting Codex Prism and opening **Uninstall Codex Prism** from the Start menu. Manage the optional activity hook from Codex's plugin page.
- **Check a failed start** in `%LOCALAPPDATA%\Tideglass\native-launch.log`. If Codex recently updated, compare it with the [supported versions](native/compatibility.json).
- **Check empty charts** in a local thread with usage enabled. The chart needs a completed turn with timing data.

## Source and contributions

Prism loads its own UI through a local debugging pipe inherited when it starts the signed Codex app. The launcher and installation live under your Windows user account. See the [contribution guide](CONTRIBUTING.md) for source layout, translation, and testing.

The light effects, companion, and usage panel were inspired by [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) for Antigravity. Usage terminology follows the [Codex App Server documentation](https://learn.chatgpt.com/docs/app-server).

[MIT License](LICENSE)
