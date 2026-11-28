# Codex Prism

[English guide](docs/USER-GUIDE.md) · [简体中文使用手册](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

Codex Prism adds a refracted light field, a draggable companion named Ray, and optional local thread usage to the desktop Codex window.

[Download for Windows](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Releases](https://github.com/JasperSage/Codex-Prism/releases) · [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

![Prism's dark workspace with Ray's usage panel and token totals below the composer](docs/images/usage.png)

*The screenshot uses a demo thread and sample data.*

## Get started

- **Windows x64** uses the ZIP installer with a supported Microsoft Store build of Codex. [Windows installation](docs/USER-GUIDE.md#windows-installation)
- **macOS** is in preview. Use a local build with the Apple Silicon Codex build listed in the compatibility file. [macOS installation](docs/USER-GUIDE.md#macos-preview) · [Compatibility](native/compatibility.json)
- **Preview packages** for macOS and Windows are attached to verification runs. [Find and verify a preview package](docs/USER-GUIDE.md#preview-builds-on-github)

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Prism loads its UI through a local pipe inherited when it starts the signed Codex app. The light effects, companion, and usage panel were inspired by [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) for Antigravity.

[MIT License](LICENSE)
