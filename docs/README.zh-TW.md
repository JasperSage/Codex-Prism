# Codex Prism · 浮光

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md)

浮光為桌面版 Codex 加上稜鏡光場、可拖曳的小鰩，以及可選用的本機對話用量面板。

[下載 Windows 安裝包](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [回報問題](https://github.com/JasperSage/Codex-Prism/issues) · [參與開發](CONTRIBUTING.zh-TW.md)

![深色工作區、小鰩用量面板與輸入框下方的 Token 數據](images/usage.png)

*英文畫面使用示範對話與範例資料。*

## Windows 安裝與啟動

需要 Windows x64 和[支援的 Microsoft Store 版 Codex](../native/compatibility.json)。浮光使用 Windows 隨附的 .NET Framework 和 Codex 隨附的 Node 執行環境。

1. 下載並完整解壓縮 Windows ZIP。[原始碼 ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip)也包含同一個安裝程式。
2. 在解壓縮的資料夾裡按兩下 **Install-Codex-Prism.cmd**。
3. 從桌面或開始功能表開啟 **Codex Prism**。如果 Codex 已在執行，請先儲存工作，再依提示從 Codex 選單結束程式。浮光會重新開啟原生視窗。

想先試用，可執行 `Start-Native-Prism.cmd` 查看啟動進度。如果 Windows 封鎖下載的 PowerShell 指令碼，請先確認來源。確定信任後，到 ZIP 的**內容 → 解除封鎖**，再重新解壓縮。

## macOS 預覽

macOS 預覽版可從原始碼建置。Finder 啟動適用於相容清單中列出的 Apple Silicon Codex 版本。[macOS 預覽說明（英文）](USER-GUIDE.md#macos-preview) · [GitHub 預覽包（英文）](USER-GUIDE.md#preview-builds-on-github) · [相容清單](../native/compatibility.json)

## 介面語言

浮光會跟隨 Codex 設定的顯示語言。Codex 套用後，小鰩、對話索引、任務提示、圖表和數字格式都會更新。支援繁體中文、簡體中文、英文、日文和韓文，其他語言會顯示英文。Windows 安裝程式、啟動訊息與選用外掛的目錄資訊採用英文。

## 光效與版面

點選小鰩可開啟面板。拖曳小鰩，或將焦點移到小鰩後按方向鍵，就能移動它。在**光效**頁變更折射形態與光譜，分別調整光場強度和描邊亮度，或試播啟動動畫。浮光會依照系統的減少動態效果設定運作。空間足夠時，**光學工作台**會顯示對話索引。選擇**暫停佈景**可暫時移除視覺效果。

![啟動時的稜鏡折射動畫](images/startup.png)

![淺色工作區中的光效控制項](images/effects.png)

## 本機用量與任務狀態

開啟一段本機對話，選擇**小鰩 → 用量 → 本機對話統計**。精簡數據會出現在輸入框下方。點選**近期各輪的輸出量**中的柱狀圖，可查看最近最多 12 輪資料完整的記錄。

| 數據 | 意義 |
| --- | --- |
| 對話累計 | Codex 記錄的 Token 總量。快取輸入是輸入量的一部分。 |
| 上下文使用率 | 最近一次模型呼叫的 Token 數除以上下文上限。 |
| 上一輪平均 | 輸出 Token 數除以整輪耗時，包含工具操作與等待。 |

統計預設關閉。開啟後，只讀取目前本機對話的計數與耗時，並在記憶體中計算。缺少資料時會顯示 **—** 或等待提示。

在**對話**頁可跳到提問，也可以在 Codex 中開啟草稿，再檢查並送出。**連接任務狀態**會開啟選用的本機 Hook，讓小鰩反映任務執行、完成、中斷與等待確認等狀態。

## 更新、解除安裝與疑難排解

- **更新**　結束浮光開啟的 Codex，再執行新版的 `Install-Codex-Prism.cmd`。原有捷徑可繼續使用。
- **恢復原生外觀**　從 Codex 選單結束程式，再以原版圖示開啟。
- **解除安裝**　結束浮光後，從開始功能表執行 **Uninstall Codex Prism**。選用的任務 Hook 可在 Codex 的外掛頁面管理。
- **啟動失敗**　查看 `%LOCALAPPDATA%\Tideglass\native-launch.log`。若 Codex 剛更新，請核對[相容版本](../native/compatibility.json)。
- **圖表空白**　確認目前是本機對話且已開啟統計，並等待一輪具有完整耗時的任務結束。

## 原始碼與貢獻

浮光透過啟動時繼承的本機偵錯管道，將自己的介面載入已簽署的 Codex 程式。安裝範圍為目前的 Windows 使用者。詳見[貢獻指南](CONTRIBUTING.zh-TW.md)。

光效、小鰩和用量面板的構想來自 Antigravity 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)。用量術語參考 [Codex App Server 文件](https://learn.chatgpt.com/docs/app-server)。

[MIT 授權條款](../LICENSE)
