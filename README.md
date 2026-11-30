# Codex Prism

[English guide](docs/USER-GUIDE.md) · [简体中文使用手册](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

Codex Prism brings task-aware lighting, a draggable companion named Ray, and optional local usage to native Codex on **Windows x64** and **macOS (Universal preview)**.

[Download Windows stable](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Get the macOS preview](docs/USER-GUIDE.md#macos-preview) · [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

![Ray’s Live scenes panel with amber lighting while a task awaits approval](docs/images/live-scenes.png)

## Get started

| Platform | Which build to use | First launch |
| --- | --- | --- |
| Windows x64 | Stable ZIP for the [listed Microsoft Store builds](native/compatibility.json) | Extract the ZIP, double-click `Install-Codex-Prism.cmd`, then open **Codex Prism** from Start. [Windows guide](docs/USER-GUIDE.md#windows-installation) |
| macOS 14+ | Universal preview DMG. Apple Silicon preview targets Codex 26.1120.50957 (30866) and awaits native acceptance. Intel is packaged and has no listed Codex host build yet. | Download a verification artifact or build from `main`, then drag **Codex Prism** to Applications. [Mac guide](docs/USER-GUIDE.md#macos-preview) |

To try changes on `main` before a stable release, use the preview package for your platform. [Preview downloads and checksums](docs/USER-GUIDE.md#preview-builds-on-github)

## Live scenes in the preview

- **Respond to task stages.** Set **Live scenes** to keep the light still while Codex works, turn amber when it awaits approval, and use cool facets just after a task finishes. Try a rule with the preview button. [Configure Live scenes](docs/USER-GUIDE.md#live-scenes)
- **Share your scene.** Copy your saved lighting and layout as a recipe. The recipient can preview it, apply it, and undo the change. [Share a scene](docs/USER-GUIDE.md#share-a-scene)
- **Return to the finished turn.** Open **Ray → Thread** to jump to the last completed task’s question when it is available in the conversation. Turn on local usage to see the matching output and duration. [Task recap](docs/USER-GUIDE.md#task-activity-and-recap)

These features are in the `main` previews for Windows and macOS. The Windows v0.3.0 stable package offers individual lighting controls and local usage.

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
