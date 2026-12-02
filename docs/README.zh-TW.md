# Codex Prism · 浮光

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md)

浮光是為 Windows x64 和 macOS 原生 Codex 開發的社群外掛。你可以調整工作區的稜鏡光效，把小鰩拖到手邊，也可以在輸入框旁查看本機對話用量。

[Windows x64 正式版 ZIP](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [macOS 預覽版 DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.5.3-beta.1/Codex-Prism-macOS-universal-preview.dmg)

[Windows 發布頁](https://github.com/JasperSage/Codex-Prism/releases/latest) · [macOS v0.5.3-beta.1 發布頁](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.5.3-beta.1) · [回報問題](https://github.com/JasperSage/Codex-Prism/issues) · [參與開發](CONTRIBUTING.zh-TW.md)

[使用 Agent 安裝或更新（可複製指令）](INSTALL-WITH-AN-AGENT.md)

![深色工作區、用量詳情與輸入框上方的 Token 數據](images/usage.png)

*英文畫面使用示範對話與範例資料。*

## Windows 安裝與啟動

需要 Windows x64 和[支援的 Microsoft Store 版 Codex](../native/compatibility.json)。浮光使用 Windows 隨附的 .NET Framework 和 Codex 隨附的 Node 執行環境。

1. 下載上方的 Windows ZIP 並完整解壓縮。
2. 若浮光正在執行，先從 Codex 選單結束程式，再於解壓縮的資料夾裡按兩下 **Install-Codex-Prism.cmd**。
3. 從桌面或開始功能表開啟 **Codex Prism**。如果 Codex 已在執行，請先儲存工作，再依提示從 Codex 選單結束程式。浮光會重新開啟原生視窗。

將帶有稜鏡圖示的 **Codex Prism** 捷徑固定到工作列。之後使用這個圖示即可連同浮光開啟 Codex，執行中的視窗也會歸在同一圖示下。原有的 Microsoft Store ChatGPT 固定項目會開啟原版。若 Codex 在浮光載入前異常結束，浮光會透過系統入口開啟原版一次。

首次安裝時選 **Yes** 可一併建立開啟浮光的 **ChatGPT** 桌面捷徑，選 **No** 則使用獨立的 **Codex Prism** 捷徑。Microsoft Store 的同名項目仍可直接開啟 Codex。更新會保留選擇，解除安裝時會還原原有的個人捷徑。

想先試用，可執行 `Start-Native-Prism.cmd` 查看啟動進度。如果 Windows 封鎖下載的 PowerShell 指令碼，請先確認來源。確定信任後，到 ZIP 的**內容 → 解除封鎖**，再重新解壓縮。

## macOS 預覽

需要 macOS 14 或更新版本。預覽版可在 Apple Silicon 上啟動官方 Codex **26.1120.50957（30866）**。Universal 套件也含有供封裝測試的 Intel 啟動器與執行環境。[相容清單](../native/compatibility.json)

下載並打開上方的 DMG，將 **Codex Prism** 拖入「應用程式」。預覽版採用臨時簽署（ad-hoc signing）。若 macOS 封鎖應用程式，可用同一版本的原始碼在本機建置。[下載與驗證（英文）](USER-GUIDE.md#downloads-and-checksums) · [建置步驟（英文）](USER-GUIDE.md#macos-preview)

將 **Codex Prism** 保留在 Dock，即可用它日常啟動 Codex。

## 介面語言

浮光會跟隨 Codex 設定的顯示語言。Codex 套用後，小鰩、對話索引、任務提示、圖表和數字格式都會更新。支援繁體中文、簡體中文、英文、日文和韓文，其他語言會顯示英文。安裝程式、啟動器訊息與選用外掛的目錄資訊採用英文。

## 光效與版面

點選小鰩可開啟面板。拖曳小鰩，或將焦點移到小鰩後按方向鍵，就能移動它。在**光效**頁變更折射形態與光譜，分別調整光場強度和描邊亮度，或試播啟動動畫。浮光會依照系統的減少動態效果設定運作。空間足夠時，**光學工作台**會顯示對話索引。可在**光效**頁選擇**暫停浮光**。光效、用量和任務更新會暫停，設定會在重啟後保留。再次點選小鰩可恢復。

開啟**小鰩 → 光效 → 工作場景**，即可切換三組設定。

- **專注**採用低亮度靜態光線與經典版面，適合寫程式。
- **審閱**搭配潮汐晶面與工作台，在寬視窗顯示對話目錄。
- **展映**搭配明亮的琥珀極光與經典版面，適合展示。

切換後可選**復原**找回先前的光效與版面。也可以繼續微調，參數與所有預設都不同時會顯示**自訂**。復原只適用於最近一次切換，有效期到手動調整場景參數或重新載入為止。

![啟動時的稜鏡折射動畫](images/startup.png)

![淺色工作區中的光效控制項](images/effects.png)

## 場景連動與分享

開啟**小鰩 → 光效 → 場景連動**，分別為任務執行中、等待核准及剛完成選擇光效。每列的預覽按鈕可試用對應光效。在對話頁連接任務狀態後，規則會依目前對話的任務階段執行。階段結束或切換對話後會恢復已儲存的光效。規則保留目前版面，並遵循系統的減少動態效果設定。

**資料**和**比較輪次**已包含在 Windows 正式版與 macOS 預覽版中。[下載與驗證（英文）](USER-GUIDE.md#downloads-and-checksums)

開啟**小鰩 → 資料**。選擇**匯出場景**，將六項光效和版面設定儲存為 JSON。點選**匯入場景**或拖入檔案，檢查預覽後再**套用場景**。也可以複製設定並用**貼上配方**分享。套用後可復原先前設定。

已使用活動外掛的使用者，請先在 Codex 外掛頁更新至 v0.5.0。連接任務狀態後，**最近完成的任務**會顯示目前本機對話的最新記錄。可以在找到對應提問時選擇**跳至提問**。啟用本機用量後，資料可用時會顯示該輪的輸出 Token 和耗時。

## 本機用量與任務狀態

在本機對話的輸入框上方點選用量摘要，可查看詳細圖表並控制統計。輸入框不可見時，摘要顯示在對話標題附近。統計設定會保留。切換對話或頁籤時會顯示短暫的隨機粒子與數字。選擇靜態光場或系統的減少動態效果可關閉動畫。

開啟**本機對話統計**後，可在**用量 → 比較輪次**選擇基準和比較的輪次，查看輸出 Token、整輪耗時與平均速率。配對到原提問時可選擇**定位提問**。在**用量 → 匯出用量 CSV**可取得目前對話的計數與耗時。

開啟一段本機對話後，精簡數據會出現在輸入框上方。點選**近期各輪的輸出量**中的柱狀圖，可查看最近最多 12 輪資料完整的記錄。

| 數據 | 意義 |
| --- | --- |
| 對話累計 | Codex 記錄的 Token 總量。快取輸入是輸入量的一部分。 |
| 上下文使用率 | 最近一次模型呼叫的 Token 數除以上下文上限。 |
| 上一輪平均 | 輸出 Token 數除以整輪耗時，包含工具操作與等待。 |

首次使用時，浮光會開啟本機對話統計。可從輸入框上方的用量詳情調整，設定會在各視窗及重啟後保留。

浮光讀取目前本機對話的計數與耗時，並在記憶體中計算。缺少資料時會顯示 **—** 或等待提示。

在**對話**頁可跳到提問，也可以在 Codex 中開啟草稿，再檢查並送出。**連接任務狀態**會開啟選用的本機 Hook，讓小鰩反映任務執行、完成、中斷與等待確認等狀態。

## 更新、解除安裝與疑難排解

- **Windows**　從開始功能表選擇 **Update Codex Prism**。若透過浮光開著 Codex，確認後請在十分鐘內從 Codex 選單正常結束。可從小鰩暫停浮光，或從開始功能表執行 **Uninstall Codex Prism**。
- **macOS**　在浮光的 Dock 圖示按右鍵，選擇 **Check for Updates**，再從 Codex 選單正常結束。預覽版更新後可能需要 macOS 核准。要解除安裝，請結束浮光並將應用程式移至垃圾桶。

舊版請先以新的 ZIP 或 DMG 安裝一次。更新會驗證下載內容並保留偏好。
- 兩個平台皆可在 Codex 外掛頁面管理選用的任務 Hook。
- **啟動失敗**　Windows 可查看 `%LOCALAPPDATA%\Tideglass\native-launch.log`，macOS 可查看 `~/Library/Logs/Codex Prism/native-launch.log`。若 Codex 剛更新，請核對[相容版本](../native/compatibility.json)。
- **圖表空白**　確認目前是本機對話且已開啟統計，並等待一輪具有完整耗時的任務結束。

## 原始碼與貢獻

兩個平台都在 `main` 開發。小鰩、光效、翻譯與用量圖表共用程式碼，啟動器與安裝程式則依平台實作。[貢獻指南](CONTRIBUTING.zh-TW.md) · [設計調查（英文）](DESIGN-RESEARCH.md)

光效、小鰩和用量面板的構想來自 Antigravity 的 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)。用量術語參考 [Codex App Server 文件](https://learn.chatgpt.com/docs/app-server)。

[MIT 授權條款](../LICENSE)
