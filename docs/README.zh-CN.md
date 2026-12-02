# Codex Prism 浮光使用手册

[English](USER-GUIDE.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

浮光是为 Windows x64 和 macOS 原生 Codex 开发的社区插件。写代码时可以调低光效，审阅长对话时可以展开目录，也可以直接在输入框上方查看本机会话用量。两个平台在 `main` 共同开发。

[Windows x64 正式版 ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [macOS 预览版 DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.5.3-beta.1/Codex-Prism-macOS-universal-preview.dmg)

[Windows 发布页](https://github.com/JasperSage/Codex-Prism/releases/latest) · [macOS v0.5.3-beta.1 发布页](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1)

[用 Agent 安装或升级（可复制指令）](INSTALL-WITH-AN-AGENT.md)

- [Windows 安装](#windows-安装)
- [macOS 预览](#macos-预览)
- [下载与校验](#下载与校验)
- [小鳐和光效](#小鳐和光效)
- [本机会话用量](#本机会话用量)
- [任务状态](#任务状态)
- [更新、恢复和卸载](#更新恢复和卸载)
- [故障排查](#故障排查)

## Windows 安装

需要 Windows x64 和兼容的 Microsoft Store 版 Codex。启动器使用 Windows 的 .NET Framework，优先使用 Codex 随附的 Node 运行时。[支持的 Codex 版本](../native/compatibility.json)

1. 下载并完整解压 ZIP。[Windows x64 正式版](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip)
2. 如果浮光正在运行，先从 Codex 菜单退出，再双击解压目录里的 **Install-Codex-Prism.cmd**。
3. 从桌面或开始菜单打开 **Codex Prism**。若 Codex 正在运行，先保存工作，再按提示从 Codex 菜单退出。浮光会重新打开 Codex。

右键带棱镜图标的 **Codex Prism** 快捷方式，固定到任务栏一次。以后点击该图标即可带浮光启动，运行中的 Codex 窗口也会归到它下面。以前固定的 Microsoft Store ChatGPT 图标会打开原版。若 Codex 在浮光加载前异常退出，浮光会通过系统入口打开原版一次。

首次安装时，点 **Yes** 可同时添加启动浮光的 **ChatGPT** 桌面快捷方式，点 **No** 则使用独立的 **Codex Prism** 快捷方式。微软商店的同名应用项仍可直接打开 Codex。升级会保留选择，卸载时会恢复原有个人快捷方式。

想试用时，可以从解压目录运行 `Start-Native-Prism.cmd`，在控制台查看启动进度。

## macOS 预览

需要 macOS 14 或更新版本。预览版支持在 Apple Silicon 上启动官方 Codex **26.1120.50957（30866）**。Universal 包也包含供打包测试的 Intel 启动器和运行时。[兼容清单](../native/compatibility.json)

下载并打开 DMG，把 **Codex Prism** 拖到「应用程序」。预览包采用即席签名。若 macOS 拦截应用，可按以下步骤从同一版本的源码构建。[macOS 预览版 DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.5.3-beta.1/Codex-Prism-macOS-universal-preview.dmg) · [校验下载](#下载与校验)

1. 在 Mac 上安装 Xcode 和 Node.js 18 或更新版本，然后在终端中运行以下命令。

   ```sh
   git clone --branch v0.5.3-beta.1 --single-branch https://github.com/JasperSage/Codex-Prism.git
   cd Codex-Prism
   node scripts/build-macos.cjs --version v0.5.3-beta.1
   ```

2. 打开 `dist/Codex-Prism-macOS-universal-preview.dmg`，把 **Codex Prism** 拖进「应用程序」，再打开它。应用已附带运行时。浮光预览包采用开发用即席签名，建议在构建它的 Mac 上试用。
3. 若 Codex 正在运行，保存工作，选择 **Wait for Codex**，然后从 Codex 菜单退出。浮光会重新打开 Codex。进入工作区后，窗口中的小鳐就是浮光的入口。若启动器提示构建不兼容，可以选择 **Open Original Codex** 打开官方应用。

日常可将 **Codex Prism** 保留在 Dock，从那里直接启动。

构建、冒烟测试和正式包签名见[开发指南](../CONTRIBUTING.md#macos)。

## 下载与校验

从安装包的发布页下载 `SHA256SUMS.txt`，与本地算出的 SHA-256 比较。

- **Windows x64。** 运行 `Get-FileHash -Algorithm SHA256 .\Codex-Prism-Windows-x64.zip`。[Windows 正式版发布页](https://github.com/JasperSage/Codex-Prism/releases/latest)
- **macOS。** 运行 `shasum -a 256 Codex-Prism-macOS-universal-preview.dmg`。[macOS 预览版发布页](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1)

### GitHub 预览包

如需试用 `main` 上更新的提交，可登录 GitHub，从成功的 **Verify Prism** 推送记录下载 **Artifacts** 下对应平台的预览包。[主分支的验证记录](https://github.com/JasperSage/Codex-Prism/actions/workflows/verify.yml?query=branch%3Amain+event%3Apush)

## 小鳐和光效

单击小鳐打开面板。拖拽小鳐可移动位置，也可先聚焦，再用方向键移动。按住 Shift 可加大步幅。焦点在小鳐或面板内时，按 Esc 关闭面板，焦点回到小鳐。

- 在**会话**页，从「当前会话提问」跳到消息。也可写下问题后选择**打开 Codex 草稿**，到 Codex 确认内容后再发送。
- 输入框上方的用量摘要显示当前会话的上下文占比、Token 总量和最近一轮平均速率。点击摘要可打开详情和设置。
- 在**光效**页，选择折射形态或棱镜光谱，分别调整**光场强度**和**描边亮度**。可以开关启动折射动画，随时**预览动画**或**恢复默认**。

打开**小鳐 → 光效 → 工作场景**，即可切换三组设置。

- **专注**采用低亮度静态光线和经典布局，适合写代码。
- **审阅**搭配潮汐晶面与工作台，在宽窗口显示会话目录。
- **展映**搭配明亮的琥珀极光与经典布局，适合演示。

切换后可点**撤销**找回之前的光效与布局。也可以继续微调，参数与三个预设都不匹配时会显示**自定义**。撤销只针对最近一次切换，有效期到手动调整场景参数或重新加载为止。

「会话布局」选**光学工作台**时，窗口空间充足便会在侧边显示会话索引。**小鳐 → 光效 → 暂停浮光**会暂停光效、用量和任务更新，并保留小鳐作为恢复入口。下次打开时继续使用你选择的状态。

会话切换、页签和设置入口会触发短暂的随机微粒和数字动效。选择静态光场或开启系统的「减少动态效果」可关闭它们。macOS 的「光场动效」有**轻盈**、**增强**和**静态**三档。轻盈为默认，包含短时入场折光、拖拽回弹、面板和页签过渡、任务状态光脉冲和新用量柱过渡。浮光遵循系统的「减少动态效果」设置。

小鳐、会话索引、任务提示、图表和数字格式跟随 Codex 的显示语言。支持简体中文、繁体中文、英语、日语和韩语，其他语言使用英语。安装程序、启动器提示和可选插件的目录信息采用英语。

![浅色工作区中的光效控件](images/effects.png)

*截图使用演示会话和示例数据。*

## 场景联动与分享

打开**小鳐 → 光效 → 场景联动**，给运行中、等待审批、刚完成三个阶段分别选光效。可以先点每行的预览按钮。要随实际状态切换，请在会话页接入任务状态。阶段结束或切换对话后，浮光恢复保存的光效。规则保留当前布局，并遵循系统的减少动态效果设置。

**数据**和**对比轮次**已包含在 Windows 正式版和 macOS 预览版中。[下载与校验](#下载与校验)

打开**小鳐 → 数据**。选择**导出场景**，把六项光效与布局设置保存为 JSON。点击**导入场景**或拖入文件，核对预览后选择**应用场景**。也可以复制设置，用**粘贴配方**分享。应用后可用**撤销**恢复此前设置。

已使用活动插件的用户，请先在 Codex 插件页更新至 v0.5.0。接入任务状态后，**会话 → 最近完成的任务**显示当前本机会话的最新记录。有对应提问时可点**跳到提问**。开启本机会话统计后，数据可用时会显示该轮的输出 Token 和耗时。

## 本机会话用量

开启**本机会话统计**后，可在**用量 → 对比轮次**选一轮作基准，再挑一轮比较输出 Token、整轮耗时和平均速率。能匹配到原提问时，**定位提问**会跳回对话。点击**用量 → 导出用量 CSV**可把当前会话的计数与耗时带到表格中。

首次使用时，浮光默认开启本机会话统计。点击输入框上方的摘要即可开关统计，浮光会记住你的选择。

打开本机会话后，用量摘要出现在输入框上方。输入框不可见时，摘要显示在会话标题附近。点击摘要可打开详情、对比轮次和导出 CSV。

- **会话累计**是 Codex 记录的 Token 总量，缓存输入包含在输入计数内。
- **上下文占用**是最近一次模型调用使用的 Token 数除以上下文容量。
- **最近一轮平均**是该轮输出 Token 数除以整轮耗时，计入工具执行和等待。

「最近各轮的输出量」最多展示 12 轮有完整数据的记录。单击某根柱查看该轮的输出量和平均速率。未提供的读数显示为 **—**，会话数据尚未到达时显示等待提示。浮光从当前本机会话提取计数和时间，在内存中计算读数。

## 任务状态

在**小鳐 → 会话**选择**接入任务状态**，按 Codex 的提示安装本地活动插件并审核 Hook。启用后，小鳐会显示本机任务运行、等待确认、完成和中断的状态。Hook 在用户目录里保存任务阶段、时间戳和散列标识。[Codex Hook 文档](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks)

## 更新、恢复和卸载

- 在 **Windows** 上，从开始菜单选择 **Update Codex Prism**，按提示正常退出 Codex 后完成更新。从小鳐暂停浮光可恢复原版外观。卸载时先退出 Codex，再从开始菜单运行 **Uninstall Codex Prism**。
- 在 **macOS** 上，右键浮光的 Dock 图标选择 **Check for Updates**，然后正常退出 Codex。要在当前 Codex 窗口恢复原版外观，从浮光的程序坞菜单选择**退出 Codex Prism**。卸载时退出浮光，再把 **Codex Prism.app** 移到废纸篓。

在 Codex 插件页管理或移除可选的任务 Hook。

## 故障排查

- **启动时提示 `Connection for host ID local not found`。** Microsoft Store 版 Codex `26.1120.6357.0` 已有同样的报错记录。如果窗口已退出，可从开始菜单的 **ChatGPT** 重开原版。[上游问题记录](https://github.com/openai/codex/issues/64186)

- **Windows 阻止运行安装脚本。** 核对 ZIP 的发布来源和校验值。确认信任来源后，可以在原 ZIP 的**属性 → 解除锁定**中解除下载标记，再重新解压。
- **窗口里没有浮光或用量摘要。** 正常退出 Codex，再用桌面的 **Codex Prism** 快捷方式打开。Windows 开始菜单中的官方 ChatGPT 应用项会直接启动原版。若 Codex 刚更新，对照兼容清单，再查看启动日志。[兼容清单](../native/compatibility.json)
- **用量或图表为空。** 查看摘要上的状态。已关闭时可点开详情恢复统计，等待数据时可等 Codex 记录首个用量事件。图表中的平均速率要等有耗时数据的一轮完成。
- **预览动画按钮不可用。** 恢复浮光，选择支持动画的光场动效档。系统开启「减少动态效果」时，浮光使用静态呈现。
- **小鳐一直显示任务状态尚未接入。** 在 Codex 插件页确认活动插件已启用，在设置的 Hook 页面完成审核，再运行一次本地任务。
- **启动失败。** Windows 查看 `%LOCALAPPDATA%\Tideglass\native-launch.log`。macOS 查看 `~/Library/Logs/Codex Prism/native-launch.log`。反馈时附上操作系统、架构、Codex 构建号和相关日志，先移除私密内容。[反馈问题](https://github.com/JasperSage/Codex-Prism/issues)

[参与开发](CONTRIBUTING.zh-CN.md) · [MIT 许可证](../LICENSE)
