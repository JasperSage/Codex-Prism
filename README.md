# Codex Prism

[English guide](docs/USER-GUIDE.md) · [简体中文使用手册](docs/README.zh-CN.md) · [繁體中文](docs/README.zh-TW.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

Codex Prism brings task-aware lighting and a draggable companion named Ray to native Codex on **Windows x64** and **macOS (Universal preview)**. Compare two turns inside the conversation, then carry your scene or usage figures into another workspace.

[Windows x64 ZIP](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0-beta.1/Codex-Prism-Windows-x64.zip) · [macOS DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0-beta.1/Codex-Prism-macOS-universal-preview.dmg) · [v0.4.0-beta.1 release notes and checksums](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.4.0-beta.1)

![Ray comparing the output, elapsed time, and average output rate of two turns](docs/images/compare-turns.png)

## Get started

| Platform | Which build to use | First launch |
| --- | --- | --- |
| Windows x64 | Preview ZIP with the Data tab and turn comparison for the [listed Microsoft Store builds](native/compatibility.json) | Extract the installer ZIP, double-click `Install-Codex-Prism.cmd`, then open **Codex Prism** from Start. [Windows guide](docs/USER-GUIDE.md#windows-installation) |
| macOS 14+ | Universal preview DMG with native Codex launch for Apple Silicon, targeting Codex 26.1120.50957 (30866) | Open the DMG and drag **Codex Prism** to Applications. [Mac guide and local build](docs/USER-GUIDE.md#macos-preview) |

If you already use Prism on Windows, quit it before running the new installer. Open Prism again from your existing shortcut. [Update instructions](docs/USER-GUIDE.md#update-restore-and-uninstall) · [Windows v0.3.0 stable](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.3.0)

## Use Ray in a real task

- **Compare two attempts.** Pick a baseline and a second turn in **Usage**. Read the difference in output, time, and average output rate, then jump to an available question in the thread. [Compare turns](docs/USER-GUIDE.md#compare-and-export-turns)
- **Move data between workspaces.** Open **Data** to import or export a scene JSON file or save the open thread's usage as CSV. Preview a scene before applying it. [Scene files](docs/USER-GUIDE.md#share-a-scene) · [Usage CSV](docs/USER-GUIDE.md#compare-and-export-turns)
- **See when Codex needs you.** Configure **Live scenes** to turn the light amber when Codex awaits approval. After it finishes, Ray can take you back to the task's question. [Live scenes](docs/USER-GUIDE.md#live-scenes) · [Task recap](docs/USER-GUIDE.md#task-activity-and-recap)

These features are available in v0.4.0-beta.1 for Windows and macOS.

## Development

[Contribution guide](CONTRIBUTING.md) · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Both platforms develop on `main`. Ray, the light field, translations, and usage charts share one implementation. Windows and macOS have their own launchers and installers. We welcome ideas from the Codex community that make a real task easier or the native window more enjoyable to use. [Design research](docs/DESIGN-RESEARCH.md)

The first Prism light field and companion were inspired by Obsidian Prism for Antigravity. [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)

[MIT License](LICENSE)
