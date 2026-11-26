# 参与 Codex Prism 开发

欢迎反馈 Windows 安装与兼容性问题，也欢迎改进光效、小鳐界面和会话用量的可读性。可以先在 Issue 说明现象或构思。 [Issues](https://github.com/JasperSage/Codex-Prism/issues)

## 搭建本地开发环境

1. Fork 后克隆自己的仓库，并创建一个描述改动的分支。
2. 双击 `Start-Native-Prism.cmd` 调试启动，也可在 Windows PowerShell 中运行 `.\native\Start-Native.ps1`。
3. 改安装器时，从源码根目录运行 `Install-Codex-Prism.cmd`。从桌面和开始菜单各试一次，正常退出后再测试更新与卸载。

运行浮光需要 Windows x64 和 [兼容的 Microsoft Store Codex](native/compatibility.json)。用量测试和页面预览可用 Node.js 18 或以上版本执行。

## 验证改动

在项目根目录执行相关检查。

```powershell
node --test test/usage.test.cjs
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

- `-Smoke` 使用临时空白配置验证原生渲染目标、挂载、刷新和撤回。
- 界面测试在隔离的 Chrome 或 Edge 中使用演示会话和用量数据，覆盖动效、滑杆、拖拽和窄窗口。末尾可加 `docs/images` 重拍预览图。
- 改动安装行为时，验证首次安装、重复安装、窗口正常退出后的再次启动及卸载。保留 Windows 现有安全策略，使用当前用户的安装范围。
- 新增 Codex 版本前，运行隔离验证并检查登录工作区的会话、输入区和主题。确认后再更新 `native/compatibility.json`，在 PR 中记下验证版本。
- 修改用量时，用测试中的合成日志覆盖正常数据、缺字段和会话切换。保留手动开启的统计选项。

## 提交 Pull Request

说明要解决的用户问题、改动理由和跑过的验证。涉及视觉改动时请附浅色或深色截图，界面与布局改动可以附窄窗口截图。提交兼容性问题时，请提供 Windows 版本、Microsoft Store Codex 完整版本和浮光版本。

提交诊断日志前，请检查用户名、项目路径和会话标识等信息。预览可使用 `renderer-probe/fixture.html` 中的演示会话。提交的源码按 [MIT License](LICENSE) 分发。
