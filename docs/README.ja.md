# Codex Prism

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · 日本語 · [한국어](README.ko.md)

デスクトップ版 Codex に、プリズムの光、ドラッグで動かせる相棒のレイ、オプションの使用量パネルを追加するアドオンです。

[Windows 版をダウンロード](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [問題を報告](https://github.com/JasperSage/Codex-Prism/issues) · [開発に参加](CONTRIBUTING.ja.md)

![ダークテーマのワークスペース、レイの使用量パネル、入力欄の下のトークン情報](images/usage.png)

*英語のスクリーンショットは、デモ用のスレッドとサンプルデータを使っています。*

## Windows でインストールして開く

Windows x64 と [対応する Microsoft Store 版 Codex](../native/compatibility.json) が必要です。Prism は Windows の .NET Framework と Codex に付属の Node ランタイムを使用します。

1. Windows 用の ZIP をダウンロードして、すべて展開します。[ソースコードの ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip) にも同じインストーラーが含まれています。
2. 展開先の **Install-Codex-Prism.cmd** をダブルクリックします。
3. デスクトップまたはスタートメニューから **Codex Prism** を開きます。Codex が開いている場合は、作業を保存し、案内に従って Codex のメニューから終了してください。Prism がネイティブウィンドウを開き直します。

インストール前に試す場合は `Start-Native-Prism.cmd` を実行すると、起動の進行状況がコンソールに表示されます。Windows がダウンロードしたスクリプトをブロックする場合は、配布元を確認してください。信頼できる ZIP の **プロパティ**でブロックを解除し、再度展開します。

## macOS プレビュー

macOS のプレビュー版はソースコードからビルドできます。Finder からの起動は、互換性一覧にある Apple Silicon 版 Codex に対応しています。[macOS プレビューの手順（英語）](USER-GUIDE.md#macos-preview) · [GitHub のプレビューパッケージ（英語）](USER-GUIDE.md#preview-builds-on-github) · [互換性一覧](../native/compatibility.json)

## 表示言語

Prism は Codex の設定で選んだ表示言語に従います。Codex が設定を適用すると、レイ、スレッドの目次、タスクの通知、グラフ、数値表記が切り替わります。日本語、英語、簡体字中国語、繁体字中国語、韓国語に対応しています。その他の言語では英語が表示されます。Windows インストーラー、起動メッセージ、オプションのプラグイン一覧は英語です。

## 光の演出とレイアウト

レイをクリックするとパネルが開きます。ドラッグするか、レイにフォーカスして矢印キーを押すと移動できます。**光の演出**では屈折の形や配色を選択し、光の強さと縁の明るさを別々に調整できます。起動アニメーションも試せます。システムの動きを減らす設定が優先されます。幅に余裕があると、**ワークベンチ**にスレッドの目次が表示されます。**スキンを一時停止**で光学エフェクトを一時的に解除できます。

![起動時の屈折アニメーション](images/startup.png)

![ライトテーマで表示した光の演出タブ](images/effects.png)

## ローカル使用量とタスク状況

ローカルスレッドを開き、**レイ → 使用量 → ローカルスレッドの使用量**をオンにします。入力欄の下にも要約が表示されます。**ターン別の出力**で棒を選ぶと、データがそろっている直近最大 12 ターンの情報を確認できます。

| 表示 | 内容 |
| --- | --- |
| スレッド合計 | Codex が記録したトークン数の合計。キャッシュ入力は入力の一部です。 |
| コンテキスト使用率 | 直近のモデル呼び出しのトークン数をコンテキスト上限で割った値。 |
| 前のターンの平均 | 出力トークン数を、ツール実行と待ち時間を含むターン全体の所要時間で割った値。 |

使用量の取得は初期状態ではオフです。オンにすると、開いているローカルスレッドのカウントと所要時間を読み取り、メモリ内で計算します。該当データがない場合は **—** や待機中のメッセージを表示します。

**スレッド**タブから質問へ移動したり、Codex で確認する下書きを開いたりできます。**タスク状況を連携**からオプションのローカルフックを開くと、レイがタスクの実行、完了、中断、承認待ちに反応します。

## 更新、アンインストール、トラブル対処

- **更新**　Prism で開いた Codex を終了し、新しい `Install-Codex-Prism.cmd` を実行します。既存のショートカットを引き続き使用できます。
- **元の外観に戻す**　Codex のメニューから終了して、元のアイコンで開きます。
- **アンインストール**　Prism を閉じてからスタートメニューの **Uninstall Codex Prism** を開きます。オプションのフックは Codex のプラグイン画面で管理できます。
- **起動に失敗した場合**　`%LOCALAPPDATA%\Tideglass\native-launch.log` を確認します。Codex を更新した場合は [対応バージョン](../native/compatibility.json) も確認してください。
- **グラフが空の場合**　ローカルスレッドで使用量をオンにします。所要時間が記録されたターンが完了するとグラフに表示されます。

## ソースコードと開発への参加

Prism は起動時に継承するローカルデバッグパイプを通じて、署名済みの Codex アプリに自分の UI を読み込ませます。インストールの範囲は現在の Windows ユーザーです。詳しくは [コントリビューションガイド](CONTRIBUTING.ja.md) をご覧ください。

光の演出、相棒、使用量パネルは、Antigravity 向けの [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) から着想を得ています。用語は [Codex App Server のドキュメント](https://learn.chatgpt.com/docs/app-server) を参照しています。

[MIT ライセンス](../LICENSE)
