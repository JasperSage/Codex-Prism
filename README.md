# Codex Prism

Codex Prism adds adjustable prism lighting, workspace scenes, and a draggable companion named Ray to the Codex desktop app on Windows and macOS. Set up a quiet workspace for coding, find your way through a long conversation, or compare two attempts in the same chat.

| Platform | Download | Release notes and checksum |
| --- | --- | --- |
| **Windows x64** | [Download ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) | [**Stable release**](https://github.com/JasperSage/Codex-Prism/releases/latest) |
| **macOS Apple Silicon** | [Download DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.5.3-beta.1/Codex-Prism-macOS-universal-preview.dmg) | [**macOS preview**](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1) |

[English guide](docs/USER-GUIDE.md) · [简体中文](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

## Install

- **Windows x64.** Extract the ZIP and double-click `Install-Codex-Prism.cmd` once. Pin the **Codex Prism** shortcut with the Prism icon to the taskbar for daily launches. Setup can also add a **ChatGPT** desktop shortcut. [Windows guide](docs/USER-GUIDE.md#windows-installation)
- **macOS 14+.** Open the DMG, drag **Codex Prism** to Applications, and keep it in the Dock. The preview supports Apple Silicon and the listed native Codex build. [macOS guide](docs/USER-GUIDE.md#macos-preview) · [Compatibility](native/compatibility.json)

[Install with an agent](docs/INSTALL-WITH-AN-AGENT.md). The installer picks the public package for your platform and verifies it. You can keep your existing Prism settings when upgrading.

## Update

Use **Start → Update Codex Prism** on Windows or **Dock → Codex Prism → Check for Updates** on macOS. Quit Codex normally when ready or update with Codex closed. Install the current release once to add these entries to older installations. [Update guide](docs/USER-GUIDE.md#update-restore-and-uninstall)

![Showcase prism lighting and Ray’s workspace scene controls on a sample conversation](docs/images/effects.png)

## What you can do

- **Set the light and layout.** Switch between Focus, Review, and Showcase. Use Live scenes to turn the light amber when Codex needs approval. [Scenes and effects](docs/USER-GUIDE.md#ray-and-effects) · [Live scenes](docs/USER-GUIDE.md#live-scenes)
- **See usage in the conversation.** The summary above the composer opens charts, turn comparison, and CSV export. Use it to check context, token counts, and the last completed turn’s output rate. [Turn comparison](docs/USER-GUIDE.md#compare-and-export-turns)
- **Share a scene or export usage.** Preview imported lighting and layout settings before applying them. Export scene settings as JSON or save the open chat’s usage as CSV. [Scene files](docs/USER-GUIDE.md#share-a-scene) · [Usage export](docs/USER-GUIDE.md#compare-and-export-turns)

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
