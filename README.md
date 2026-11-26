# Codex Prism · 浮光

给 Windows 原生 Codex 加上棱镜光场、可拖拽的小鳐和本机会话用量。侧栏、输入框和会话仍在原生窗口里工作。

[下载 Windows 试用包](https://github.com/JasperSage/Codex-Prism/releases) · [下载源码 ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip) · [反馈问题](https://github.com/JasperSage/Codex-Prism/issues) · [MIT License](LICENSE)

![暗色工作区、小鳐用量面板和输入框底部读数](docs/images/usage.png)

*预览使用演示会话和示例数值。运行时读取你手动开启统计的本机会话。*

## 一键上手

**适用版本**为 Windows x64 上的 Microsoft Store Codex `26.1120.5083.0`。浮光优先使用 Codex 自带的 Node 运行时，跑这版通常无需安装 Node.js、npm 或 Git。

1. 从 [Releases](https://github.com/JasperSage/Codex-Prism/releases) 下载 `Codex-Prism-Windows-x64.zip` 并完整解压。源码 ZIP 也有同一个启动入口。
2. 在资源管理器双击解压目录里的 **Start-Native-Prism.cmd**。如果 Codex 已开着，先结束任务，再从 Codex 菜单正常退出。CMD 会等最多两分钟，然后自动重开 Codex。
3. 等 CMD 显示 **浮光皮肤已挂载**，使用它打开的窗口。下次想用浮光，仍从这个 CMD 打开。控制台可以最小化。

如果 Windows 因下载标记阻止运行 PowerShell 文件，可以先检查来源和源码。确认信任这个包后，在 ZIP 的 **属性 → 解除锁定** 中解除该文件的下载标记，再重新解压。

## 光效怎么调

单击小鳐打开面板，拖动它可以换位置。用键盘聚焦小鳐时，方向键也能移动它。点击 **光效** 可以调节这些参数。

| 设置 | 效果 |
| --- | --- |
| 折射形态 | 棱面形成折角，极光采用曲线光带，细光减少光带宽度和背景网格 |
| 棱镜光谱 | 潮汐、琥珀和翡翠三套分光配色 |
| 光场强度 / 描边亮度 | 分别控制工作区光束和输入框发光，拖动立即预览 |
| 动效 / 启动折射 | 切换动态或静态，单独开启或预览启动光束。系统减少动态效果设置优先 |
| 会话布局 | 宽屏工作台提供会话索引。窄窗口和 Codex 右栏会让它自动收起 |

光效选择和小鳐位置会保留。**恢复默认**重置光效参数，**暂停皮肤**即时撤回覆盖。

![启动时入射光穿过棱面并分光](docs/images/startup.png)

![浅色窗口里的光谱、形态和强度控制](docs/images/effects.png)

## 查看 Token 用量

打开一个本机会话，选择 **小鳐 → 用量 → 本机会话统计**。开启后，输入框底部会显示紧凑读数。单击读数可回到用量面板。最近有完整数据的最多 12 轮会显示输出柱状图，点击任一柱可查看该轮的输出量和平均速度。

| 读数 | 含义 |
| --- | --- |
| 会话累计 | Codex 本机日志报告的输入、输出和累计 Token。缓存输入是输入的子项 |
| 上下文占用 | 最近一次模型调用的 Token 数除以 Codex 记录的上下文上限 |
| 最近一轮平均 | 该轮的输出 Token 数除以整轮耗时，包含思考、工具执行和等待 |

统计默认关闭。开启后只处理当前打开的本机会话日志，提取用量和时间，计算结果留在本机内存。刷新后会从日志重新计算。数据缺失时显示等待或 **—**。云端任务、缺少本机日志的会话及未提供某些字段的模型，能显示的指标会少一些。

## 会话与任务状态

小鳐的 **会话** 页可以跳到本次会话的提问，也可把问题带到一个新的 Codex 草稿，由你在 Codex 内确认后发送。想让小鳐显示本机任务的工作、等待确认和结束状态，可通过 **接入任务状态** 安装并信任可选的本地 Hook。

## 更新、恢复与排查

- **更新浮光**　解压新版到新目录，结束当前任务后，从新版 CMD 启动。
- **恢复原生外观**　从 Codex 菜单退出，再用日常快捷方式启动。便携目录可以按需移除。
- **界面没变化**　检查打开的是 CMD 自动启动的窗口，查看控制台和 `%LOCALAPPDATA%\Tideglass\native-launch.log` 的末尾。如果 Codex 刚自动更新，先核对支持版本。
- **图表还是空白**　确认已开启统计并打开一条有本机日志的会话。至少结束一轮完整任务后，图表才有该轮耗时。

## 源码与验证

浮光用应用启动时继承的本地调试管道加载自己的样式和控件。它沿用签名的应用安装与账号环境，皮肤随启动器连接生效。调试管道无需开放 TCP 端口。

| 路径 | 内容 |
| --- | --- |
| [native](native) | 启动器、棱镜光场、小鳐界面和用量读取 |
| [plugins/tideglass-activity](plugins/tideglass-activity) | 可选的本机任务状态 Hook |
| [renderer-probe](renderer-probe) | 隔离验证和 README 预览的演示页面 |
| [test](test) | 用量日志读取测试 |

Windows PowerShell 可用 `native\Start-Native.ps1 -Smoke` 验证安装版本、原生皮肤加载、刷新和撤回。开发者可执行 `node --test test/usage.test.cjs` 检查用量解析。想重拍预览图，可执行 `node renderer-probe/preview.cjs <Chrome或Edge可执行文件> docs/images`。

## 致谢

功能构思参考了 Antigravity 的 [Obsidian Prism · 黑曜棱镜](https://github.com/RMvdesi/obsidian-prism)，特别是光谱控制、小伙伴和本地用量界面。浮光的实现、角色和预览独立制作。用量语义参考了 [Codex App Server 文档](https://learn.chatgpt.com/docs/app-server)。

本项目采用 [MIT License](LICENSE)。
