# ギフトコイン当てゲーム

TikTokギフトのコイン数を当てるゲームです。Next.jsの静的エクスポートを使い、GitHub Pagesで動作します。データベース、ランキング、スコア送信API、Supabaseの環境変数は不要です。

- 難易度：かんたん（5問）、ふつう（10問）、むずかしい（20問）、おに（20問）から選びます。

## 開発

Node.js 24を使用します。

```sh
npm ci
npm run dev
```

http://localhost:3000/ を開きます。

## 静的サイトの確認

```sh
npm run build
npm start
```

`out/` に公開用のHTML、JavaScript、CSS、画像が生成されます。`npm start` はこのフォルダーを静的配信します。

GitHub Pagesの配信パスをローカルで検証する場合、ビルド前に `NEXT_PUBLIC_BASE_PATH=/gift-coin-game` を設定します（PowerShellでは `$env:NEXT_PUBLIC_BASE_PATH = "/gift-coin-game"`）。この場合は `out/` を静的サーバーの `/gift-coin-game/` に配置して確認してください。環境変数を外して再ビルドするとルート配信に戻ります。

## GitHub Pagesへの公開

1. GitHubのリポジトリで **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に設定します。
2. この変更を既定ブランチ `master` にマージします。pushで `.github/workflows/pages.yml` がビルドと公開を実行します。
3. **Actions → Deploy to GitHub Pages** で成功を確認します。手動の **Run workflow** でも実行できます。

公開パスはGitHub Pagesの設定から自動取得します。通常の公開URLは https://miso-eg.github.io/gift-coin-game/ です。カスタムドメインではその設定に合わせてビルドされます。

## 媒体・ギフト・ルールの追加

`data/platforms.ts` の `platforms` に媒体を追加すると、トップの媒体選択に表示されます。ギフトのデータと画像が揃った媒体のみ登録してください。

- `id`：URLに使う一意のID（例：英小文字とハイフン）。
- `name` / `description`：媒体名と説明。
- `unit`：コイン、ポイントなど回答の単位。
- `gifts`：`id`、`name`、`value`（正解の数値）、`imageUrl`を持つ配列。画像は `public/` に配置します。
- `rules.timeLimitSeconds`：1問の制限秒数。
- `rules.toleranceRate`：自由入力時の許容誤差（`0.1` = ±10%）。

4択のため、ギフトには少なくとも4種類の異なる正解値を用意してください。現時点の回答は数値方式です。数値以外の独自ルールを追加するときは、共通の出題・判定処理 `lib/quiz.ts` を拡張してください。

媒体は `platform` クエリでゲーム・結果・再挑戦まで引き継ぎます。従来の媒体指定がないURLはTikTokとして動作します。制限時間と許容誤差には各媒体の設定値を使用します。

## Palmuのギフトデータ

MISSION PANEL MAKERの `palmu-gifts.js` に含まれる画像・名称・価格から取り込んでいます。0コインは出題と4択の選択肢の両方から除外します。ギフト名の先頭の金額も表示しません。

データを更新する場合は、元ファイルを指定して再取り込みします（元のファイルはクイズのリポジトリに含めません）。

```sh
node scripts/import-plamu-gifts.mjs /path/to/palmu-gifts.js
npm test
npm run build
```

取り込み先は `data/plamu-gifts.ts` と `public/images/plamu/` です。表示名はPalmu、媒体IDは `plamu`。4段階の難易度（5問・10問・20問）に対応しています。

## 難易度

| 難易度 | 問題数 | 回答形式 | ギフト名 | 制限時間 |
| --- | --- | --- | --- | --- |
| かんたん | 5 | 4択 | 表示 | なし |
| ふつう | 10 | 4択 | 表示 | 1問30秒 |
| むずかしい | 20 | 自由入力 | 非表示 | 1問30秒 |
| おに | 20 | 自由入力 | 非表示 | 1問30秒 |

難易度は `lib/quiz.ts` の `difficulties` に定義しています。制限秒数は媒体の `timeLimitSeconds`、むずかしい・おにの誤差許容は `toleranceRate`（現在は両媒体とも±10%）を使用します。媒体には20件以上のギフトを用意してください。URLは `platform` と `difficulty` を使い、古い個別設定・連続チャレンジの指定は無効です。

おには不正解または時間切れで即終了し、そこまでの出題と回答を結果画面に表示します。

## 出題ごとの結果

結果画面に出題順のギフト画像・名前・正解値・回答・正誤を表示します。時間切れと、自由入力で誤差許容内だった回答も区別します。回答履歴は最大20問分を結果URLに含めるため、再読み込みしても同じ結果を表示でき、データベースや端末への永続保存は使用しません。履歴のない旧URLでは、問題を推測して表示せず、回答履歴がない旨を表示します。
