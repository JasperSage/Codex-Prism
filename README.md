# Codex Prism

Codex Prism adds adjustable prism lighting, workspace scenes, and a draggable companion named Ray to the Codex desktop app on Windows and macOS. Set up a quiet workspace for coding, find your way through a long conversation, or compare two attempts in the same chat.

| Platform | Download | Release notes and checksum |
| --- | --- | --- |
| **Windows x64** | [Download ZIP](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0/Codex-Prism-Windows-x64.zip) | [**v0.4.0 stable**](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.4.0) |
| **macOS Universal** | [Download DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0-beta.1/Codex-Prism-macOS-universal-preview.dmg) | [**v0.4.0-beta.1 preview**](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.4.0-beta.1) |

[English guide](docs/USER-GUIDE.md) · [简体中文](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

![Showcase prism lighting and Ray’s workspace scene controls on a sample conversation](docs/images/effects.png)

## Install

- **Windows x64.** Quit Codex Prism if it is open. Extract the ZIP, double-click `Install-Codex-Prism.cmd`, and open **Codex Prism** from the desktop or Start menu. Requires a supported Microsoft Store build of Codex. [Windows guide](docs/USER-GUIDE.md#windows-installation) · [Compatibility](native/compatibility.json)
- **macOS 14+.** Open the DMG and drag **Codex Prism** to Applications. The preview launches official Codex `26.1120.50957 (30866)` on Apple Silicon. If macOS blocks the ad-hoc-signed app, follow the local build steps. [macOS guide and local build](docs/USER-GUIDE.md#macos-preview)

Pin **Codex Prism** to the taskbar or keep it in the Dock for daily launches. Builds from `main` remember whether Prism is paused. [Daily launch and setup](docs/USER-GUIDE.md#windows-installation)

## What you can do

- **Set the light and layout.** Switch between Focus, Review, and Showcase. Use Live scenes to turn the light amber when Codex needs approval. [Scenes and effects](docs/USER-GUIDE.md#ray-and-effects) · [Live scenes](docs/USER-GUIDE.md#live-scenes)
- **Compare two turns.** With local usage enabled, compare output tokens, elapsed time, and average output rate. Ray can take you back to an available question in the conversation. [Turn comparison](docs/USER-GUIDE.md#compare-and-export-turns)
- **Share a scene or export usage.** Preview imported lighting and layout settings before applying them. Export scene settings as JSON or save the open chat’s usage as CSV. [Scene files](docs/USER-GUIDE.md#share-a-scene) · [Usage export](docs/USER-GUIDE.md#compare-and-export-turns)

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
