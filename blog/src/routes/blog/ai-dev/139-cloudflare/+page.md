---
title: 'ゼロから学ぶAI開発環境 (139) Cloudflare へ配信されるまで'
date: '2026-12-16'
summary: ビルド・配備・公開先の確認を分けられる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、ビルド・配備・公開先の確認を分けられる。

Cloudflare はサイトを配信する基盤の一つで、Wrangler はその開発や配備に使うコマンドラインの道具だ。このブログは SvelteKit の Cloudflare 向けアダプターを通して出力を準備する。アダプターは実行先に合わせて成果物を整える部品だ。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["ビルド","配信用の出力を作る"],["配備","承認した版を対象の環境へ反映"],["確認","実際の URL から対象記事を開く"]]} caption="図 139　Cloudflare へ配信されるまで" />

## 同僚からの質問

ビルドが成功したが、公開ページは古い。次の確認は何か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>対象コミット、配備先、配備結果を照合する。別環境に反映された可能性や以前の表示が残っている場合を切り分ける。</p>
</details>

## 設計メモに残すこと

このブログの公開用スクリプトは変更の取り込みや送信を伴う。表示を確かめるためだけには実行しない。

## 第21章の提出課題

一つの記事の URL と原稿の場所を対応させ、表示、索引、ビルド、配信の各工程で何を確かめるかを説明する。

参考資料（2026年12月16日確認）　[Cloudflare・SvelteKit](https://developers.cloudflare.com/workers/framework-guides/web-apps/sveltekit/)、[GitHub Actions](https://docs.github.com/en/actions/about-github-actions/understanding-github-actions)
