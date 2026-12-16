# Pocket Level

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-pocket-level/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-pocket-level/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-pocket-level/)

[English README](README.md)

スマホを**水平器**として使えます。棚や机の傾きは角度や勾配で、壁や柱の垂直はスマホの側面を当てて確認します。

## 測定画面と固定

- スマホの測定画面では説明と補助情報カードを隠し、気泡・角度・安定状態を中心に表示します。下部は「ゼロ設定」「固定」「2秒平均」の3操作、設定は右上に配置しています。PC版は補助情報も表示します。
- 保存したゼロ基準を使用中は、数値のそばに基準とリセット操作を表示します。スマホでは標準の基準表示を省略します。「基準を戻す」は現在のモードだけに作用します。
- 「安定したら自動固定」を押し、端末を置いて手を離してください。1秒の準備時間の後、少なくとも1秒間の新しい安定した値を待って固定します。15秒で安定しなければ終了します。キャンセル、モード・基準の変更、画面を離れる操作で中断できます。
- ゼロ基準との比較は、端末の向きと接地面をそろえてください。基準は端末内に保存されます。
- 以前の「辺・垂直」のゼロ基準は接地方向が不明なため、更新時に一度だけリセットしてお知らせします。平面の基準と互換性のある校正値は維持します。校正をリセットすると、その校正で設定したゼロ基準も戻ります。
- 平面の傾きと平均は重力の向きから計算します。90°以上の勾配は、測定中も平均結果も「—」で示します。安定表示は精度保証ではありません。

## 🚀 デモ

### [GitHub PagesでPocket Levelを開く](https://ttomohisa.github.io/htmlapps-pocket-level/)

最初のHTMLはGitHub Pagesから配信されますが、センサー値の取得・校正・平均化・画面表示は端末内で処理されます。ランタイムCDN、解析タグ、テレメトリ、アカウント、外部APIはありません。

[![Pocket Levelの画面](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-pocket-level/)

<img src="assets/screenshot-mobile.png" alt="Pocket Level スマホ表示" width="320">

画面例の数値はテスト用の模擬データです。実機の測定精度を示すものではありません。

## 主な機能

- **平面モード** — 2軸の気泡表示、X/Y角度、合成傾斜角
- **辺・垂直モード** — 棚板の辺、壁、柱などを1軸で水平・垂直確認
- 角度に加えて**勾配 %**を表示し、設定で大きく表示する値を選択・保存
- **ゼロ設定** — 現在の角度をゼロ基準として端末内に保存
- **固定 / 再開** — 読み値を保持したままスマホを動かせる
- 水平判定の許容誤差を ±0.1° / ±0.3° / ±0.5° / ±1.0° から選択
- **安定度表示** — 直近のセンサー値の揺れから測定状態を表示
- 水平に入った瞬間の音・振動通知（対応端末のみ）
- 測定中の画面消灯を抑えるScreen Wake Lock（対応ブラウザーのみ）
- **2秒平均** — 2秒間の平均値を固定。PCではばらつきも表示
- **180°反転の2点校正** — 同じ面を180°回して2回測り、端末側のX/Yセンサー偏りを推定
- センサー未対応・権限拒否・HTTPS必須・イベント未受信などを検出して理由を表示
- ヘルプや設定では背景を固定して内容だけをスクロールできます。閉じるボタン、Esc、外側のクリックで閉じます。
- 日本語 / Englishを1つのHTML内で切り替え
- スマホでは親指で操作しやすい画面下部の操作バー
- 外部ランタイムライブラリなし

## 180°反転の2点校正について

**ゼロ設定**は、水平かどうかにかかわらず、今の角度を比較の基準にする機能です。端末のセンサーの偏りを補正したいときは、同じ面でスマホの向きを180°変えて2回測ります。

概念的には、

```text
m1 = surface + deviceBias
m2 = -surface + deviceBias
```

なので、

```text
(m1 + m2) / 2 ≈ deviceBias
```

として、端末側に一定して存在するセンサー偏りを推定します。

ただし、ケース、ボタン、丸みのある側面、カメラの出っ張りなどによって**接地状態そのものが変わる誤差**は補正できません。本アプリは手軽な確認用であり、精度保証された施工・測量機器の代替ではありません。

## すぐに使う

### Webで使う

スマートフォンで[デモを開く](https://ttomohisa.github.io/htmlapps-pocket-level/)だけで利用できます。インストールやアカウント登録は不要です。

1. **測定を開始**をタップします。
2. ブラウザーからモーション / 傾きセンサーの利用許可を求められた場合は許可します。
3. 平らな面では**平面**、棚板の辺や壁の垂直確認では**辺・垂直**を使います。
4. 現在の角度を基準にしたい場合は**ゼロ設定**を使います。
5. スマホを動かしても値を残したい場合は**固定**を使います。

右上の **？** を開くと、末尾の **アプリ情報** でバージョン、生成日時（UTC）、MITライセンス全文を確認できます。PCではフッターにGitHubへのリンクもあります。測定モードのタブにフォーカスがあるときは、← / → または Home / End でモードを切り替えられます。

### 大きく表示する値を選ぶ

**設定 → 大きく表示する値**で、**角度 (°)** または**勾配 (%)**を選べます。初期値は角度で、LocalStorageが使える場合は選択を端末内に保存します。「固定」中や「2秒平均」の結果でも切り替えられます。気泡の動き、X/Y角度、辺の符号付き角度、水平判定、校正は引き続き角度が基準です。極端に大きい有限の勾配値は、小さな画面でも読めるよう主表示を指数表記にします。保持している測定値は変わりません。

### HTMLをダウンロードして使う

`dist/index.html` または同じ内容の `pocket-level.html` をブラウザーで直接開けます。容量の小さい `dist/index.self-extract.html` は、`DecompressionStream` 対応ブラウザーで同じ画面を展開します。

ただし、スマートフォンのブラウザーによっては `file://` で開いたHTMLからモーションセンサーを利用できません。Pocket Levelが「センサー値を取得できない」と表示した場合は、GitHub Pages / Browser Kittyなど**HTTPSで配信されたページ**から利用してください。

バックエンドAPIやアプリサーバーは不要です。ブラウザーがSecure Contextを要求する場合でも、HTTPSの静的ホスティングだけで利用できます。

## センサーが使えない場合

Pocket Levelは、実際のセンサー値が1件届くまで `0.0°` を「測定中の値」として表示しません。

開始画面では、以下のような状態を検出して理由を表示します。

- Device Motion と Device Orientation のどちらにも未対応
- ブラウザーがHTTPSを必要としている安全でないコンテキスト
- モーション / 傾きセンサーの権限拒否
- `file://` で開いたHTMLにセンサーイベントが届かない
- API自体は存在するが、有効な傾きセンサー値が届かない端末・ブラウザー

beta/gammaのいずれかが欠けている、または有限の数値でない傾きイベントは無視します。数値の0は有効ですが、欠けた値を0に変換して測定を開始することはありません。

利用不能が確定した場合は、動かない**測定を開始**ボタンを残さず無効化します。

## 精密測定機能

### 2秒平均

「固定」の隣か設定画面で「2秒平均」を押すと、そこから2秒間の平均値を固定します。PCでは「現在の測定」にばらつきも表示します。

### 180°反転の2点校正

1. 同じ面にスマホを置き、1点目を記録します。
2. スマホの同じ面を接地したままにします。
3. 平面上でスマホを180°回転します。
4. 2点目を記録します。
5. Pocket LevelがX/Y方向の一定したセンサー偏りを推定して補正値として保存します。

校正値は設定画面からリセットできます。

## タグとGitHub Releaseを公開する

通常のマージだけではタグやGitHub Releaseは作成されません。リリース時は新しいバージョンとリリースノートを用意し、`.github/release-request.json` を追加・変更します。`main` にその変更が入ると、GitHub Actionsがバージョンとmainのコミットを確認し、ビルド・回帰テスト・配布ファイルの検証を実行します。成功すると通常の単一HTML、自己展開HTML、配布ZIP、`SHA256SUMS.txt`の4ファイルが公開されます。

PR中は**配布ファイルの作成と検査だけ**を行い、タグやReleaseは作成しません。既存タグは上書きしないため、事前にタグを手動作成しないでください。

リリースノート: [v1.2.0](docs/releases/v1.2.0.md)。

## GitHub Pagesで公開する

このリポジトリには、単一HTMLをビルド・検証して `dist/` をGitHub Pagesへ自動公開するワークフローが含まれています。

1. リポジトリ名を `htmlapps-pocket-level` としてGitHubへプッシュします。
2. **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選択します。
3. `main` へプッシュするか、Actions画面から **Deploy GitHub Pages** を手動実行します。
4. ビルド成功後、`https://ttomohisa.github.io/htmlapps-pocket-level/` で公開されます。

公開時には生成物を再ビルドし、リポジトリチェックに通過した `dist/` をデプロイします。

## 開発とビルド構成

```text
.
├─ src/index.template.html       # アプリ本体
├─ app.config.json               # アプリ名・バージョンなどの設定
├─ dependencies.json             # 内包依存定義（現在は依存なし）
├─ build-standalone.bat          # Windows用ビルド入口
├─ build-standalone.ps1          # 単一HTML生成処理
├─ scripts/check-repository.ps1  # ビルド + リポジトリ検証
├─ scripts/package-release.ps1   # リリース配布物とSHA-256の生成
├─ dist/index.html               # 可読な単一HTML生成物
├─ dist/index.self-extract.html  # gzip自己展開版
└─ .github/workflows/
   ├─ build-standalone.yml       # ビルド検証
   ├─ deploy-pages.yml           # GitHub Pages自動公開
   └─ publish-release.yml        # リリース要求に応じてタグとGitHub Releaseを公開
```

### Windowsでビルド

```bat
build-standalone.bat
```

またはリポジトリ全体をチェックします。回帰テストにはNode.js 22以降が必要です。

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-repository.ps1
```

生成物:

- `dist/index.html`
- `pocket-level.html`（読み取り可能版と同一内容のルート配布ファイル）
- `dist/index.self-extract.html`
- `dist/build-manifest.json`
- `dist/dependency-manifest.json`

編集するのは `src/index.template.html` です。`dist/` や `pocket-level.html` の生成物は直接編集しないでください。`app.config.json` で出力先を変更しても、ルート配布ファイルは同じソースから毎回更新します。

リポジトリチェックでは、合成センサー値と設定操作の回帰テストをソース・通常版・ルート配布版・自己展開版の展開内容に対して実行します。標準およびカスタム出力先で配布ファイルが古いまま残らないことも確認します。実センサーやブラウザーの権限要求は使いません。物理的な測定精度や表示レイアウトは、引き続き実機のHTTPS環境で確認が必要です。Linux/macOSではPowerShell 7でも実行でき、実行ファイル名が `pwsh` でない場合は `PWSH_PATH` を指定します。

## プライバシーと通信防止

Pocket Levelはローカル処理を前提にしています。

- センサー値はブラウザーのメモリ内だけで処理
- 校正値・設定は利用可能な場合のみ `localStorage` に保存
- カメラ / マイク / GPS / アカウント / クラウドストレージ不使用
- Analytics / Telemetryなし
- 外部ランタイムライブラリなし
- 生成HTMLのContent Security Policyに `connect-src 'none'` を設定

GitHub Pages版では最初にHTMLを読み込みます。GitHubへのリンクを開くと外部サイトへ移動しますが、アプリはセンサー値を送信しません。

## 制限事項

- センサー精度は端末・ブラウザー・端末自身の校正状態・ケース・接地方法によって異なります。
- カメラの出っ張り、丸みのあるケース、側面ボタンなどによる物理的な誤差はセンサー校正だけでは補正できません。
- ブラウザーによっては `file://` でDevice Orientation / Motionを利用できないため、その場合はHTTPSで開く必要があります。
- iOSなど一部ブラウザーでは、ユーザーのタップ操作を起点にモーション / 傾きセンサー権限を要求する必要があります。
- Wake Lock・振動・音通知は端末やブラウザーの対応状況、ユーザー設定に依存します。
- 本アプリは校正証明された測定器ではありません。専門機器の精度が必要な用途には使用しないでください。

## 使用ライブラリ

Pocket Levelは現在、**外部ランタイムライブラリを使用していません**。センサー取得、校正、描画、UI、保存、平均化はブラウザー標準APIとアプリ内コードで実装しています。

依存関係の情報は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を確認してください。

## コントリビューション

バグ報告や機能提案はGitHub Issuesからお願いします。開発への参加方法は [CONTRIBUTING.md](CONTRIBUTING.md) を確認してください。

## ライセンス

Copyright © 2026 ttomohisa

このプロジェクトは [MIT License](LICENSE) で公開されています。

