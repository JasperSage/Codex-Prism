# Designing workspace scenes for Codex Prism

[中文摘要](#中文摘要) · [Windows and macOS user guide](USER-GUIDE.md)

What should change when someone moves from reading a long answer to reviewing a thread or demonstrating Codex on screen? Prism already controls the light field and thread outline in the native Codex window. A scene gives those controls a purpose. This note records the product and code review behind the first three scenes.

## Four projects we studied

The sample comprises four open-source Codex desktop customization projects with more than ten GitHub stars on November 30, 2026. The counts come from GitHub on that date. Each source link points to the revision inspected. The review covered source and documentation. It did not include comparative performance measurements.

| Project | Stars | What the code does | What it suggests for Prism |
| --- | ---: | --- | --- |
| Codex Styler | 18 | The theme editor checks primary and secondary text, icons, status colors and diff colors against multiple surfaces. Its draft editor groups slider changes in undo history. [Visual quality checks](https://github.com/xuhuanstudio/codex-styler/blob/ee3dce2e69cc2ec884f0567d4475eb33722054e5/apps/desktop/src/lib/theme-visual-quality.ts) · [Edit history](https://github.com/xuhuanstudio/codex-styler/blob/ee3dce2e69cc2ec884f0567d4475eb33722054e5/apps/desktop/src/features/theme-editor/use-theme-draft-history.ts) | Let someone try a brighter scene during a real conversation and return to their tuned settings in one action. Test small controls and diff text in both appearances. |
| Codex Dream Skin | 15,495 | The shared theme importer checks manifest version, platform, license and asset limits. Transparency preferences are saved by theme on both operating systems. [Importer](https://github.com/Fei-Away/Codex-Dream-Skin/blob/6fc42df48a6a5365011f55cc349e20c038e56d1d/runtime/theme-package-validator.mjs) · [Preferences](https://github.com/Fei-Away/Codex-Dream-Skin/blob/6fc42df48a6a5365011f55cc349e20c038e56d1d/runtime/theme-preferences.mjs) | A contributor could share a small, versioned scene recipe containing the settings Prism already understands. The same file could serve both platforms. |
| HeiGe Codex Skin Studio | 512 | The in-app menu offers a keyboard-accessible reading enhancement switch with its own saved state. Presets can select a crop for previews and a separate crop for thumbnails. [Menu](https://github.com/HeiGeAi/heige-codex-skin-studio/blob/275384c6c7b3388959760a85decd5f46b37247d8/src/skin-menu.mjs) · [Example preset](https://github.com/HeiGeAi/heige-codex-skin-studio/blob/275384c6c7b3388959760a85decd5f46b37247d8/themes/caishen-readable/theme.json) | Give reading a deliberate visual treatment. Keep the controls in Ray so users can judge the result against their own conversation. |
| Codex Dynamic Skin | 99 | Its Windows manager indexes local images and videos for search. Windows users can adjust wallpaper strength and panel transparency separately. Its documentation lists the smaller macOS feature set. [Wallpaper catalog](https://github.com/CCDawn/Codex-Dynamic-Skin/blob/ebc6704717b5ad4dc87cf859df0743d5f4893b09/windows/app/CodexDreamSkin.Manager/WallpaperCatalog.cs) · [Platform guide](https://github.com/CCDawn/Codex-Dynamic-Skin/blob/ebc6704717b5ad4dc87cf859df0743d5f4893b09/README.md) | Keep surface and light controls independent, and show which platform can run each feature. Video playback would need separate power and visibility tests. |

Dynamic Skin builds on Dream Skin. They illustrate two directions for one codebase. The star counts describe repository visibility and cannot estimate the market for Prism.

## What users actually reported

- A Dream Skin user reported that changing the accent could make a primary button's text blend into its background on both operating systems. A review screenshot should show a selected control and a primary action alongside the artwork. [Issue 80](https://github.com/Fei-Away/Codex-Dream-Skin/issues/80)
- A Dynamic Skin user moved a transparency slider and saw no visible change. This makes a good acceptance test for Prism. Select a scene and check both a visible surface and the outline or motion it is supposed to control. [Discussion 11](https://github.com/CCDawn/Codex-Dynamic-Skin/discussions/11)
- One contributor proposed a wallpaper marketplace. A separate Codex community demo lets users apply a skin and immediately revert it. These examples suggest an inexpensive first experiment for contributors: send someone a recipe, have them try it on the other OS, and see whether they choose to keep it. [Marketplace proposal](https://github.com/CCDawn/Codex-Dynamic-Skin/discussions/12) · [Codex community demo](https://github.com/openai/codex/discussions/34350)

## The first experiment in Prism

In the Windows and macOS preview builds from `main`, open **Ray → Effects → Workspace scenes**. Try switching between two scenes in the same conversation.

| Scene | When to try it | What changes |
| --- | --- | --- |
| Focus | Read a long answer or follow a code example | Dim mint lines, still light and the classic layout leave more room for the text. |
| Review | Revisit an earlier decision in a long thread | Faceted light and the Workbench layout bring back the question outline when the window has room. |
| Showcase | Walk someone through a conversation on screen | Bright amber ribbons and the classic layout frame the conversation. Prism follows the OS reduced-motion setting. |

Ray applies the settings together. You can undo a scene switch or adjust individual controls to make a custom combination. Choosing a scene keeps local usage collection under the separate opt-in on the Usage tab. The stable Windows v0.3.0 package predates this experiment.

## Task-aware lighting and sharing

VS Code lets users associate profiles with workspaces and inspect what they are importing. Prism applies that idea to six appearance settings and gives the recipient a swatch and an undo action. [VS Code Profiles](https://code.visualstudio.com/docs/configure/profiles)

Hammerspoon distinguishes application lifecycle events, and Karabiner applies a clear priority when several rules could match. Prism has one optical scene per task stage. The open conversation determines which event applies. Manual light controls can take over for the current stage. [Hammerspoon application watcher](https://www.hammerspoon.org/docs/hs.application.watcher.html) · [Karabiner rule order](https://karabiner-elements.pqrs.org/docs/json/complex-modifications-manipulator-evaluation-priority/)

CodePet combines task notifications with a way to return to a conversation. CodeStatus uses lifecycle hooks to tell waiting for approval from active work. Prism brings both signals into the native window. The light can show which stage needs attention, and Ray can take the user to the question from a completed turn. [CodePet](https://github.com/nokryong/CodePet#features) · [CodeStatus](https://github.com/henriquegpb/codestatus#how-it-works)

## What to validate with contributors

| Trial | Success criterion |
| --- | --- |
| Exchange scene recipes between Windows and macOS | The six settings transfer, the recipient understands any motion adjustment, and the previous scene can be restored. |
| Use a three-stage lighting setup during a real Codex task | Users can tell working from waiting for approval at a glance. Moving to another conversation restores its saved appearance. |
| Return to a completed turn in a long thread | Users can find the question faster using Ray. With opt-in usage enabled, the numbers match that exact turn. |

Try the three workflows from the Windows and macOS preview packages. [User guide](USER-GUIDE.md)

## Compare two attempts in the thread

ccusage shows that local Codex counts are useful in structured reports. Prism puts the comparison next to the original conversation. A developer can check two attempts against the same baseline, then locate each question to recover the context. The companion can also export a CSV for further analysis. [ccusage for Codex](https://github.com/ccusage/ccusage/blob/main/docs/guide/codex/index.md) · [Compare and export turns](USER-GUIDE.md#compare-and-export-turns)

The Data tab makes scene files and usage exports visible as soon as Ray opens. The scene preview helps a recipient check how a shared setup will look on their platform. The usage export has numeric values from the open local conversation and sequence numbers within the sample.

## 中文摘要

四个项目里，Codex Styler 的撤销与可读性检查、Dream Skin 的跨平台主题包、HeiGe 的阅读增强、Dynamic Skin 的动态壁纸库，分别解决了不同问题。最值得 Prism 先做的是降低切换工作状态的成本。在对话里打开小鳐，可以用「专注」安静读代码，用「审阅」借助大纲找回之前的问题，再用「展映」向同事展示结果。切换后可以撤销，也能继续微调。Windows 与 macOS 预览共用这套实现。

现在可以跨平台分享场景配方，自选运行、等待审批和完成时的光效，并在小鳐里回到完成轮次的对应提问。可以请两位贡献者交换配方，在真实任务里观察他们是否愿意保留新场景，是否能更快发现待审批状态、找回先前的一轮对话。[简体中文使用手册](README.zh-CN.md)
