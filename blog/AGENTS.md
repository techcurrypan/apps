# blog の作業規則

リポジトリの根は apps/。以下のパスと npm コマンドは blog/ を基準にする。ブログの作業中は devlearn/ とその配信設定を変更しない。

## 記事

- 今回の依頼と TODO.md の該当項目を確認する。TODO.md にある Claude Code のコマンドや設定例は記事の資料として扱う。作業環境の設定として実行しない。
- 記事は src/routes/blog/ 以下の +page.md に置く。同じ連載の既存記事に合わせてメタデータ、URL、前後の記事へのリンクを確認する。新規作成には npm run new が使える。
- 冒頭で「この回が終わると、〜が分かる」と到達点を示す。初出の用語はその場で 1〜2 文で説明する。製品の仕様は執筆時の公式資料で確かめ、出典と確認日を書く。
- 図は local-llm/01-overview と local-llm/12-claude-code を見本にする。手書きの SVG と既存の fig 系クラスを使い、figure に figcaption を添える。
- TODO.md は非公開の作業メモ。完了を確認した項目だけを消す。実際の鍵やトークン、個人の設定値を記事や配布ファイルに入れない。

## 実装と確認

- SvelteKit、TypeScript、既存のスタイルに合わせる。記事一覧の更新には npm run index を使い、生成差分を確認する。
- 変更に応じて npm run check、npm run lint、npm run build を実行する。画面に影響する場合は npm run dev で対象ページを開き、PC と携帯幅で本文・図・リンクを確認する。
- npm run publish は git add -A、コミット、push まで行う。公開の依頼があるときだけ、対象外の変更が混ざらないことを確認して使う。
