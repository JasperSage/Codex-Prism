# 参与 Codex Prism 开发

[English](../CONTRIBUTING.md) · 简体中文 · [繁體中文](CONTRIBUTING.zh-TW.md) · [日本語](CONTRIBUTING.ja.md) · [한국어](CONTRIBUTING.ko.md)

如果发现问题或想讨论较大的改动，可以先开一个 [Issue](https://github.com/JasperSage/Codex-Prism/issues)。提交 PR 前，Fork 仓库并创建说明改动的分支。

## 运行项目

- 双击 `Start-Native-Prism.cmd` 启动浮光并查看启动日志。
- `Install-Codex-Prism.cmd` 为当前 Windows 用户创建桌面和开始菜单入口。
- [native/](../native) 包含视觉覆盖、启动器和用量读取。可选的任务 Hook 位于 [plugins/tideglass-activity/](../plugins/tideglass-activity)。
- 开发检查使用 Node.js 18 或以上版本。原生验证需要[兼容的 Codex 构建](../native/compatibility.json)。
- [macOS 构建与验收](../CONTRIBUTING.md#macos)包含 Universal 打包、隔离冒烟测试和发版步骤。

## 验证改动

在仓库根目录运行相关检查。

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

提交 PR 时请说明用户能看到的变化和已做的验证。反馈兼容性问题时，请提供 Windows 与 Codex 版本。上传截图和日志前请检查私密信息。[MIT 许可证](../LICENSE)
