# Codex Prism

[English guide](docs/USER-GUIDE.md) · [简体中文使用手册](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

Codex Prism is a community-built add-on for native Codex on **Windows x64** and **macOS (Universal preview)**. Tune the refracted light around your conversation, drag Ray beside a long-running task, or open its panel to see how much context your thread has used. Usage statistics are opt-in and stay on your computer.

[Download Windows stable](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Get the macOS preview](docs/USER-GUIDE.md#macos-preview) · [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

![Prism's dark workspace with Ray's usage panel and token totals below the composer](docs/images/usage.png)

*The screenshot uses a demo thread and sample data.*

## Get started

| Platform | Which build to use | First launch |
| --- | --- | --- |
| Windows x64 | Stable ZIP for the [listed Microsoft Store builds](native/compatibility.json) | Extract the ZIP, double-click `Install-Codex-Prism.cmd`, then open **Codex Prism** from Start. [Windows guide](docs/USER-GUIDE.md#windows-installation) |
| macOS 14+ | Universal preview DMG. Apple Silicon preview targets Codex 26.1120.50957 (30866) and awaits native acceptance. Intel is packaged and has no listed Codex host build yet. | Download a verification artifact or build from `main`, then drag **Codex Prism** to Applications. [Mac guide](docs/USER-GUIDE.md#macos-preview) |

To try changes on `main` before a stable release, use the preview package for your platform. [Preview downloads and checksums](docs/USER-GUIDE.md#preview-builds-on-github)

## Workspace scenes in the preview

Open **Ray → Effects → Workspace scenes** to change the light and layout together. **Focus** keeps the light low and still while you write. **Review** adds a thread outline in a wide window. **Showcase** frames the conversation with bright amber light. You can fine-tune a scene afterward. **Undo** restores the light and layout you used before switching scenes. Try scenes in a `main` preview or source build. The Windows v0.3.0 stable package has the individual controls.

![Ray’s Effects panel with three workspace scenes](docs/images/effects.png)

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
