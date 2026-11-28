# 參與 Codex Prism 開發

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · 繁體中文 · [日本語](CONTRIBUTING.ja.md) · [한국어](CONTRIBUTING.ko.md)

可以先建立 [Issue](https://github.com/JasperSage/Codex-Prism/issues) 回報問題或討論較大的修改。提交 PR 前，請先 Fork 儲存庫並建立描述修改內容的分支。

## 執行專案

- 使用 `Start-Native-Prism.cmd` 啟動浮光並查看啟動記錄。
- `Install-Codex-Prism.cmd` 會為目前的 Windows 使用者建立桌面和開始功能表捷徑。
- [native/](../native) 包含視覺覆蓋、啟動器與用量讀取程式。選用的任務 Hook 位於 [plugins/tideglass-activity/](../plugins/tideglass-activity)。
- 開發檢查使用 Node.js 18 以上版本。原生驗證需要[支援的 Codex 版本](../native/compatibility.json)。
- [macOS 建置與驗證（英文）](../CONTRIBUTING.md#macos)涵蓋 Universal 安裝包與發佈流程。

## 驗證修改

在儲存庫根目錄執行相關檢查。

```powershell
node --test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

原生冒煙測試使用一次性的 Codex 設定，檢查掛載、語言訊號、重新載入和移除。執行同一指令碼時傳入 `-SmokeLocale zh-TW`，可確認 Codex 啟動時會套用繁體中文設定。Chromium 示範測試以範例資料檢查互動及版面。修改安裝程式時，請測試首次安裝、更新與解除安裝。

## 翻譯與擷取畫面

- 翻譯位於 [native/locales/](../native/locales)。鍵名和命名預留位置請與 `en.json` 一致。切換 Codex 的顯示語言後，請在一般和較窄的視窗中確認介面。
- 新增語言時，在 `native/i18n.cjs` 登錄字典、將檔案納入 `native/Install-Native.ps1`，再新增測試與翻譯文件的連結。
- 在預覽指令的最後加上 `docs/images` 可重新擷取公開畫面。示範對話和浮光介面一律使用英文。

提交 PR 時請說明使用者可見的修改和已完成的驗證。回報相容性問題時，請提供 Windows 與 Codex 版本。附上畫面或記錄前，請檢查其中的私人資訊。[MIT 授權條款](../LICENSE)
