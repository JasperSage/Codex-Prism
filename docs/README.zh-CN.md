# Codex Prism · 浮光

[English](../README.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

浮光是 Windows 原生 Codex 的视觉扩展，提供棱镜光场、可拖拽的小鳐和可选的本机会话用量。

[下载 Windows 安装包](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [反馈问题](https://github.com/JasperSage/Codex-Prism/issues) · [参与开发](CONTRIBUTING.zh-CN.md)

![暗色工作区、小鳐用量面板和输入框下方的 Token 读数](images/usage.png)

*英文截图使用演示会话和示例数据。*

## 安装与启动

需要 Windows x64 和[受支持的 Microsoft Store 版 Codex](../native/compatibility.json)。浮光使用 Windows 自带的 .NET Framework 和 Codex 附带的 Node 运行时。

1. 下载并完整解压 Windows ZIP。也可以使用[源码 ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip)中的同一个安装器。
2. 双击解压目录里的 **Install-Codex-Prism.cmd**。
3. 从桌面或开始菜单打开 **Codex Prism**。如果 Codex 已在运行，先保存工作，再按提示从 Codex 菜单退出。浮光会自动打开原生窗口。

想先试用，可双击 `Start-Native-Prism.cmd` 查看启动进度。如果 Windows 拦截下载的 PowerShell 脚本，请先核对来源。确认信任后，在 ZIP 的**属性 → 解除锁定**中解除下载标记，再重新解压。

## 界面语言

浮光跟随 Codex 设置里的显示语言。Codex 应用新语言后，小鳐、会话索引、任务提示、图表和数字格式会一起更新。支持简体中文、繁体中文、英语、日语和韩语。其他语言使用英文。Windows 安装器、启动提示和可选插件的目录条目采用英文。

## 光效与布局

单击小鳐打开面板。可以拖动，也可以聚焦后按方向键移动。在**光效**页选择折射形态和光谱，分别调节光场强度与描边亮度，还可以预览启动动画。浮光遵守系统的减少动态效果设置。空间充足时，**光学工作台**会显示会话索引。选择**暂停皮肤**即可暂时撤下视觉覆盖。

![启动时的棱镜折射动画](images/startup.png)

![浅色工作区中的光效控件](images/effects.png)

## 本机用量与任务状态

打开本机会话，开启**小鳐 → 用量 → 本机会话统计**。紧凑读数会出现在输入框下方。单击**最近各轮的输出量**中的柱可查看最近最多 12 轮有完整数据的记录。

| 读数 | 含义 |
| --- | --- |
| 会话累计 | Codex 记录的 Token 总量。缓存输入属于输入量。 |
| 上下文占用 | 最近一次模型调用的 Token 数除以上下文上限。 |
| 最近一轮平均 | 输出 Token 数除以整轮耗时，包含工具执行和等待。 |

统计默认关闭。开启后只从当前本机会话读取计数与耗时，并在内存中计算。缺少数据时会显示 **—** 或等待提示。

在**会话**页可以定位提问，也可打开 Codex 草稿再确认发送。**接入任务状态**会打开可选的本地 Hook，让小鳐反映任务运行、结束、中断和等待确认的状态。

## 更新、卸载和排查

- **更新**　退出浮光打开的 Codex，再运行新版的 `Install-Codex-Prism.cmd`。快捷方式继续可用。
- **恢复原生外观**　从 Codex 菜单退出，再用原版图标打开。
- **卸载**　退出浮光后，从开始菜单运行 **Uninstall Codex Prism**。可选任务 Hook 在 Codex 的插件页面管理。
- **启动问题**　查看 `%LOCALAPPDATA%\Tideglass\native-launch.log`。如果 Codex 刚更新，请对照[兼容清单](../native/compatibility.json)。
- **图表为空**　确认在本机会话中启用了统计，并等待一轮具有完整耗时的任务结束。

## 源码与贡献

浮光通过启动时继承的本地调试管道，把自己的界面加载到签名的 Codex 程序中。安装范围为当前 Windows 用户。详见[贡献指南](CONTRIBUTING.zh-CN.md)。

光效、小鳐和用量面板受到 Antigravity 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) 启发。用量术语参考 [Codex App Server 文档](https://learn.chatgpt.com/docs/app-server)。

[MIT 许可证](../LICENSE)
