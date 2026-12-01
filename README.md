# Codex Prism

[English guide](docs/USER-GUIDE.md) · [简体中文使用手册](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

Codex Prism brings task-aware lighting and a draggable companion named Ray to native Codex on **Windows x64** and **macOS (Universal preview)**. Compare two turns inside the conversation, then carry your scene or usage figures into another workspace.

[Get the Windows or macOS preview](docs/USER-GUIDE.md#preview-builds-on-github) · [Windows stable](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [Report an issue](https://github.com/JasperSage/Codex-Prism/issues)

![Ray comparing the output, elapsed time, and average output rate of two turns](docs/images/compare-turns.png)

## Get started

| Platform | Which build to use | First launch |
| --- | --- | --- |
| Windows x64 | Preview ZIP with the Data tab and turn comparison for the [listed Microsoft Store builds](native/compatibility.json) | Extract the installer ZIP, double-click `Install-Codex-Prism.cmd`, then open **Codex Prism** from Start. [Windows guide](docs/USER-GUIDE.md#windows-installation) |
| macOS 14+ | Universal preview DMG. Apple Silicon preview targets Codex 26.1120.50957 (30866) and awaits native acceptance. Intel is packaged and has no listed Codex host build yet. | Download a verification artifact or build from `main`, then drag **Codex Prism** to Applications. [Mac guide](docs/USER-GUIDE.md#macos-preview) |

To try changes on `main` before a stable release, use the preview package for your platform. [Preview downloads and checksums](docs/USER-GUIDE.md#preview-builds-on-github)

## Use Ray in a real task

- **Compare two attempts.** Pick a baseline and a second turn in **Usage**. Read the difference in output, time, and average output rate, then jump to an available question in the thread. [Compare turns](docs/USER-GUIDE.md#compare-and-export-turns)
- **Move data between workspaces.** Open **Data** to import or export a scene JSON file or save the open thread's usage as CSV. Preview a scene before applying it. [Scene files](docs/USER-GUIDE.md#share-a-scene) · [Usage CSV](docs/USER-GUIDE.md#compare-and-export-turns)
- **See when Codex needs you.** Configure **Live scenes** to turn the light amber when Codex awaits approval. After it finishes, Ray can take you back to the task's question. [Live scenes](docs/USER-GUIDE.md#live-scenes) · [Task recap](docs/USER-GUIDE.md#task-activity-and-recap)

These features are in the `main` previews for Windows and macOS. The Windows v0.3.0 stable package offers individual lighting controls and local usage.

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
