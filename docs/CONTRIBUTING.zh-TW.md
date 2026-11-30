# 參與 Codex Prism 開發

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · 繁體中文 · [日本語](CONTRIBUTING.ja.md) · [한국어](CONTRIBUTING.ko.md)

Windows x64 與 macOS Universal 預覽版都在 `main` 開發。請從 `main` 建立功能分支，再向 `main` 提交 PR。歡迎分享社群點子，請附上來源或範例，並說明能改善哪一步操作。[討論問題](https://github.com/JasperSage/Codex-Prism/issues) · [設計調查（英文）](DESIGN-RESEARCH.md)

## 執行專案

- 在 Windows 上，使用 `Start-Native-Prism.cmd` 啟動浮光並查看啟動記錄。
- `Install-Codex-Prism.cmd` 會為目前的 Windows 使用者建立桌面和開始功能表捷徑。
- 兩個平台共用 [native/](../native) 下的光效、介面、翻譯與用量功能，以及[選用的任務 Hook](../plugins/tideglass-activity)。Windows 啟動器位於 `native/DesktopLauncher.cs`，macOS 啟動器位於 `native/macos/Launcher.swift`。
- 開發檢查使用 Node.js 18 以上版本。原生驗證需要[支援的 Codex 版本](../native/compatibility.json)。
- 在 macOS 上，安裝 Xcode 和 Node.js 後，從儲存庫根目錄執行 `node scripts/build-macos.cjs` 建置 Universal 應用程式。相容清單目前只列出 Apple Silicon 的預覽版本。Intel 的建置與封裝檢查和原生驗收分開進行。[macOS 建置與驗證（英文）](../CONTRIBUTING.md#macos)

## 驗證修改

`node --test` 可在兩個平台執行。以下是 Windows 的原生驗證與 Chromium 示範檢查。macOS 建置、場景測試與原生驗收指令請參見上方指南。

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

提交 PR 時請說明使用者可見的變更，並區分 Chromium 示範環境與原生 Codex 的驗證結果。回報相容性問題時，請提供作業系統、處理器架構與 Codex 建置版本。附上畫面或記錄前請檢查私人資訊。[MIT 授權條款](../LICENSE)
