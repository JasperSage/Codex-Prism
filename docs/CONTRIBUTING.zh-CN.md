# 参与 Codex Prism 开发

[English](../CONTRIBUTING.md) · 简体中文 · [繁體中文](CONTRIBUTING.zh-TW.md) · [日本語](CONTRIBUTING.ja.md) · [한국어](CONTRIBUTING.ko.md)

Windows x64 和 macOS Universal 预览版都在 `main` 开发。请从 `main` 创建功能分支，完成后向 `main` 提交 PR。欢迎讨论社区里见过的好点子，请写明它能改善哪一步操作，并附上出处或示例。[问题讨论](https://github.com/JasperSage/Codex-Prism/issues) · [产品调研（英文）](DESIGN-RESEARCH.md)

## 运行项目

- 在 Windows 上双击 `Start-Native-Prism.cmd` 启动浮光并查看启动日志。
- `Install-Codex-Prism.cmd` 为当前 Windows 用户创建桌面和开始菜单入口。
- 两个平台共用 [native/](../native) 下的光效、界面、翻译和用量逻辑，以及[可选任务 Hook](../plugins/tideglass-activity)。Windows 的启动器在 `native/DesktopLauncher.cs`，macOS 的启动器在 `native/macos/Launcher.swift`。
- 开发检查使用 Node.js 18 或以上版本。原生验证需要[兼容的 Codex 构建](../native/compatibility.json)。
- 在 macOS 上，安装 Xcode 和 Node.js 后，从仓库根目录运行 `node scripts/build-macos.cjs` 构建 Universal 应用。兼容清单目前只列出 Apple Silicon 的预览宿主。Intel 的构建与打包检查独立于 Codex 真机验收。[macOS 构建与验收](../CONTRIBUTING.md#macos)

## 验证改动

`node --test` 可在两个平台运行。以下是 Windows 的原生验证与 Chromium 演示检查。macOS 的构建、场景测试和原生验收命令见上方指南。

```powershell
node --test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

原生冒烟测试在一次性 Codex 配置中检查挂载、语言信号、重载和撤回。为同一脚本传入 `-SmokeLocale zh-CN`，可验证 Codex 启动时应用简体中文设置。Chromium 演示用例用示例数据检查交互与布局。修改安装器时，请测试首次安装、更新和卸载。

## 翻译与截图

- 翻译位于 [native/locales/](../native/locales)。键名和命名占位符要与 `en.json` 一致。请在切换 Codex 显示语言后检查控件，同时检查窄窗口布局。
- 添加新语言时，在 `native/i18n.cjs` 注册字典，将它加入 `native/Install-Native.ps1`，再补测试与对应的文档链接。
- 给预览命令加上最后一个参数 `docs/images` 可重拍公开截图。演示会话和浮光界面使用英文。

提交 PR 时请说明用户能看到的变化，并区分 Chromium 演示验证与原生 Codex 验证。反馈兼容性问题时，请提供操作系统、处理器架构和 Codex 构建号。上传截图和日志前请检查私密信息。[MIT 许可证](../LICENSE)
