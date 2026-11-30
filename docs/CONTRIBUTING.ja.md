# Codex Prism の開発に参加する

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · [繁體中文](CONTRIBUTING.zh-TW.md) · 日本語 · [한국어](CONTRIBUTING.ko.md)

Windows x64 と macOS Universal プレビュー版はどちらも `main` で開発しています。`main` から作業用ブランチを作成し、プルリクエストの宛先も `main` にしてください。コミュニティで見つけた案を提案するときは、改善したい操作と元の例を添えてください。[Issue](https://github.com/JasperSage/Codex-Prism/issues) · [デザイン調査（英語）](DESIGN-RESEARCH.md)

## プロジェクトを実行する

- Windows では `Start-Native-Prism.cmd` で Prism を実行し、起動ログを確認できます。
- `Install-Codex-Prism.cmd` は現在のユーザー用にデスクトップとスタートメニューのショートカットを作成します。
- 両 OS で [native/](../native) の光の演出、UI、翻訳、使用量処理と、[タスクフック](../plugins/tideglass-activity)を共有しています。Windows のランチャーは `native/DesktopLauncher.cs`、Mac のランチャーは `native/macos/Launcher.swift` にあります。
- 開発時のチェックには Node.js 18 以降を使用します。ネイティブ版の確認には [対応する Codex](../native/compatibility.json) が必要です。
- macOS では Xcode と Node.js を用意し、ルートで `node scripts/build-macos.cjs` を実行して Universal アプリをビルドします。現在登録されている Codex は Apple Silicon のプレビュー用です。Intel パッケージの検証と Codex 実機の受け入れ確認は別々に行います。[macOS 開発ガイド（英語）](../CONTRIBUTING.md#macos)

## 変更を確認する

`node --test` はどちらの OS でも実行できます。以下は Windows 用のチェックです。macOS のビルド、Chromium テスト、ネイティブ版の確認手順は上記のガイドを参照してください。

```powershell
node --test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

ネイティブ版のスモークテストは使い捨ての Codex プロファイルで読み込み、言語切り替えの通知、再読み込み、取り外しを確認します。同じスクリプトに `-SmokeLocale ja` を渡すと、日本語の設定で Codex が起動することを確認できます。Chromium のデモではサンプルデータで操作とレイアウトを確認します。インストーラーを変更した場合は、新規インストール、更新、アンインストールも確認してください。

## 翻訳とスクリーンショット

- 翻訳は [native/locales/](../native/locales) にあります。キーと名前付きプレースホルダーは `en.json` とそろえてください。Codex の表示言語を切り替えた直後や、ウィンドウを狭めた場合でも確認してください。
- 言語を追加する場合は `native/i18n.cjs` に辞書を登録し、`native/Install-Native.ps1` のインストール対象に加えます。テストケースと翻訳した文書へのリンクも追加してください。
- プレビューコマンドの末尾に `docs/images` を指定すると、公開用のスクリーンショットを撮り直せます。デモのスレッドと Prism の UI は英語で表示します。

プルリクエストにはユーザーから見える変更と検証結果を記載し、実際の Codex と Chromium デモのどちらで確認したかを明記してください。互換性の報告には OS、CPU アーキテクチャ、Codex のビルド番号を添えます。添付する画像やログに個人情報がないことを確認してください。[MIT ライセンス](../LICENSE)
