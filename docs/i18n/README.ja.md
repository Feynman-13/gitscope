# GitScope

**コードを一目で把握。** 1 コマンドであらゆる git リポジトリを美しいインタラクティブ HTML マップに変換します — インストール不要、ネットワーク不要、アカウント不要。

[![node: >=18](https://img.shields.io/badge/node-%E2%9C%93%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![dependencies: zero](https://img.shields.io/badge/dependencies-zero-brightgreen)](https://github.com/Feynman-13/gitscope)
[![works offline](https://img.shields.io/badge/network-none%20required-blueviolet)](https://github.com/Feynman-13/gitscope)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> 各リポジトリには履歴に隠されたストーリーがあります。GitScope は 1 枚の画面で語ります — 誰が作成し、何が構成で、今アクションが起きているかを。

---

##  problem

新しいリポジトリを引き継ぎ、 usual な質問に直面します：

- このコードは実際に何の言語とフレームワークで構成されていますか？
- どのコーナーのコードが誰のものですか？
- どのファイルが最も速く変更されていますか — 本当のホットスポットは？

通常、これが `git log` の山、スプレッドシート、あるいはソースコードをアップロードしたい SaaS ダッシュボードを意味します。GitScope はローカルで、数秒で、単一の自己完結型ファイルで答えます。開いたり検索して共有できます。

## GitScope が選ばれる理由

- **セットアップ不要。** Node 18+ と git がすべてが必要です。 `npm install` もビルドステップも設定ファイルも不要です。
- **完全にプライベート。** すべてローカルで実行されます。GitScope はネットワーク呼び出しを行わず、テレメトリを収集しません。あなたのコードはディスクから jamais で出ません。
- **1 つのポータブルファイル。** レポートはすべて CSS、JS、データがインラインになっている単一の HTML ファイルです。メールで送信したり、ウィキにドロップしたり、 USB メモリから開いたり — ただ動作するだけでオフラインで動作します。
- **デフォルトで美しい。** アニメated言語バー、ファイルのtreemap、アクティビティタイムライン、貢献者リーダーボードを備えたダーク/ライトのインタラクティブ レポート。
- **設計通りに共有。** GitScope 1200×630 の SVG ポスターを生成し、プロジェクトへのクレジットとリンクを含めます — 本物の opt-in バックリンクループ。毎回含めるかどうかを制御できます。

## Quick start

```bash
git clone https://github.com/Feynman-13/gitscope.git
cd gitscope
node bin/gitscope.js /path/to/repo -o report.html
```

`report.html` を任意のブラウザで開きます。これだけです。

もっと詳しく知りたいですか？ 現在のディレクトリを解析し、ポスターと生の統計をエクスポートして、結果を開きます：

```bash
node bin/gitscope.js . --poster poster.svg --json stats.json --open
```

GitScope も awkward なケースを処理します：空のリポジトリ、git リポジトリでないディレクトリ、パスに空白、および非常に長い履歴 (`--max-files`)。

## CLI フラグ

| フラグ | 引数 | 既定 | 何をするか |
| --- | --- | --- | --- |
| *(位置引数)* | `<リポジトリパス>` | `.` | 分析する git リポジトリのパス |
| `-o`, `--output` | `<ファイル>` | `gitscope-report.html` | self-contained HTML レポートを書き込む場所 |
| `--poster` | `<ファイル>` | — | 1200×630 の SVG ポスターも書き込む |
| `--json` | `<ファイル>` | — | 生の分析を JSON でもエクスポート |
| `--theme` | `dark\|light` | `dark` | レポートの開始テーマ |
| `--since` | `<日数>` | `90` | ホットスポットの見直しウィンドウ (日単位) |
| `--max-files` | `<n>` | `5000` | ディレクトリの巨大リポジトリで解析するファイル数の上限 |
| `--open` | — | off | 完成したレポートをデフォルトブラウザで開く |
| `-h`, `--help` | — | — | 使用方法を印刷して終了 |

終了コード: `0` 成功、`1` 使用エラー、`2` 分析エラー — スクリプトと CI に友好的です。

## 入手できるもの

レポートはスクロール可能なページでリポジトリの形をまとめます：

- **概カード** — コミット、ファイル、行数、貢献者、言語を一目で把握
- **言語ブレイクダウン** — アニメーションバーコードと凡例、コードベースが実際に何で構成されているかを示します
- **ファイルのtreemap** — コード行数でサイズが決まり、言語で色付けされたブロック; ホバーするとパス、行数、コミット数、 churn を表示
- **アクティビティタイムライン** — 最後の 12+ ヶ月間のコミットの SVG チャート
- **貢献者リーダーボード** — コミット数でランク付けされたイニシャルアバター
- **ホットスポット** — 最近最も変更されたファイルなので、技術的負債になる前に churn をスポットできます
- **依存性ヒント** — `package.json`、`requirements.txt`、`Cargo.toml`、`go.mod`、`pyproject.toml` からの信号
- **検索とフィルタ** — トレムap内でファイルを瞬時に見つけます
- **ダーク/ライト トグル、 レスポンシブ レイアウト、およびサ accessible ラベル 全体を通じて

![GitScope レポートスクリーンショット](assets/screenshot.png)

*上のスクリーンショットは GitScope 自体によって小さなサンプルリポジトリから生成されました — [ライブ デモ](demo/report.html) をご覧ください。*

### 共有ポスター

![例のポスター](assets/poster-preview.png)

`--poster poster.svg` は、リポジトリ名、ヘッドライン統計、言語バーコード、およびフッターに **"Made with GitScope · github.com/Feynman-13/gitscope"** を読む 1200×630 のカードを作成します。その画像をブログ記事、スライドデッキ、または README で共有すると、クレジットが添付されます。どうやって作成したかに興味がある人は、プロジェクトへの直接の道筋を持っています — 自然な opt-in バックリンク rather than a demand. 含めるかどうかは毎回あなたが制御します。

自分の README 用に小さなバッジが必要ですか？ 使ってください：

```markdown
[![リポジトリ マップ by GitScope](https://raw.githubusercontent.com/Feynman-13/gitscope/main/assets/badge.svg)](https://github.com/Feynman-13/gitscope)
```

![バッジのプレビュー](assets/badge.svg)

## ユースケース

- **オンボーディング.** 新しいチームメイトにコードベースの地図を手渡し、リンクの壁ではなく 5 分で言語、大きなファイル、誰に聞くべきかを表示します。
- **コードレビューと計画.** リファクタリング前にホットスポットを発見します。 "最近最も変更された "リストは、注意を最も高い churn が集中する場所に絞り込む素早い方法です。
- **ドキュメンテーション.** 最新のスナップショットをプロジェクトのドキュメントやウィキにドロップして、何も clon しなくても読者が orient できるようにします。
- **ポートフォリオと執筆.** プロジェクトの規模と構造をクリーンなビジュアルで表示し、記事を公開するときにポスターを共有します。

## GitHub Action で使用する

リポジトリはコンポジットアクションを ships、 so your CI can generate a map on every push:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0 # full history makes the timeline and hotspots meaningful
- uses: Feynman-13/gitscope@v1
  with:
    repo-path: .
    output: gitscope-report.html
    poster: gitscope-poster.svg
- uses: actions/upload-artifact@v4
  with:
    name: repository-map
    path: |
      gitscope-report.html
      gitscope-poster.svg
```

アクションはレポートのパスをその `report` 出力に書き込むので、好きな場所にファイルを公開できます。

## 詳しくはこちら

- [ライブ ランディング ページ](docs/index.html)、[サンプル レポート](demo/report.html)、および [オンライン クイック ルック](docs/online.html) は、ブラウザで任意のパブリック GitHub リポジトリをマップします。
- [寄付ガイド](CONTRIBUTING.md) — バグ、アイデア、そしてプルリクエストは歓迎されます。
- [リリースと共有ノート](docs/LAUNCH.md) — 私たちは正直にプロジェクトについて話します。
- [セキュリティポリシー](SECURITY.md) と [行動規範](CODE_OF_CONDUCT.md)。

## よくある質問 (FAQ)

**何かをインストールする必要がありますか？**
Node.js 18 以上と git が必要です。依存関係のインストールもビルドステップも必要ありません。

**GitScope は私のコードをどこかに送信しますか？**
いいえ。完全にオフラインで実行され、依存関係はゼロで、テレメトリは収集されません。生成された HTML はローカルにデータを埋め込み、ネットワークから何も読み込みません。

**チェックアウトされていないリポジトリや空のリポジトリでも動作しますか？**
git リポジトリでないパスについては明確なエラーを報告し、確認がないリポジトリに対して合理的な空のレポートを生成します。

**CI で使用できますか？**
はい。終了コードは安定しています (`0`  OK、`1` 使用エラー、`2` 分析エラー)、そして `--json` はマシン読み取り可能な出力を与えます。存在するだけで git 履歴が必要です。

**開始時の外観を変更するにはどうすればよいですか？**
`--theme light` または `--theme dark` を使用します。いずれにせよ、レポートにはページ内トグルが含まれます。

**プログラムから使用できますか？**
はい。`index.js` から `analyze`、`renderHtml`、`renderPoster`、`collectGitData`、そして `run` をエクスポートします。

## 寄付

貢献は歓迎されます — バグレポートからドキュメント修正まで新しいビジュアルまで。始める前に [寄付ガイド](CONTRIBUTING.md) と [行動規範](CODE_OF_CONDUCT.md) をお読みください。pull request を開く前に `npm test` を実行してください。

## ライセンス

MIT © 2026 Feynman-13. [LICENSE](LICENSE) を見る。