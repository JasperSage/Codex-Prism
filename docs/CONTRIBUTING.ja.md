# Codex Prism の開発に参加する

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · [繁體中文](CONTRIBUTING.zh-TW.md) · 日本語 · [한국어](CONTRIBUTING.ko.md)

不具合の報告や大きな変更の相談は [Issue](https://github.com/JasperSage/Codex-Prism/issues) で受け付けています。プルリクエストを作成する場合は、リポジトリをフォークし、変更内容が分かるブランチを作成してください。

## プロジェクトを実行する

- `Start-Native-Prism.cmd` で Prism を実行し、起動ログを確認できます。
- `Install-Codex-Prism.cmd` は現在のユーザー用にデスクトップとスタートメニューのショートカットを作成します。
- [native/](../native) にオーバーレイ、ランチャー、使用量の取得処理があります。オプションのタスクフックは [plugins/tideglass-activity/](../plugins/tideglass-activity) にあります。
- 開発時のチェックには Node.js 18 以降を使用します。ネイティブ版の確認には [対応する Codex](../native/compatibility.json) が必要です。
- Universal パッケージのビルドと検証は [macOS 開発ガイド（英語）](../CONTRIBUTING.md#macos)を参照してください。

## 変更を確認する

リポジトリのルートで、変更に応じたチェックを実行します。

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

プルリクエストには、ユーザーから見える変更と実行したチェックを記載してください。互換性の問題には Windows と Codex のバージョンを添えてください。画像やログを添付する前に、個人情報が含まれていないか確認してください。[MIT ライセンス](../LICENSE)
