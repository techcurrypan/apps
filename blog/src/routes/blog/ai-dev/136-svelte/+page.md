---
title: 'ゼロから学ぶAI開発環境 (136) Svelte の部品と SvelteKit の道順'
date: '2026-12-16'
summary: 共通部品を変えたときの影響先を挙げられる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、共通部品を変えたときの影響先を挙げられる。

Svelte は表示や動きを部品として記述できる。SvelteKit は URL に応じてページを選び、共通レイアウトを重ねる仕組みなどを持つ。この記事では原稿をページとして扱い、図を別の部品から呼び出している。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["URL","読みたい記事を指定"],["ページ","原稿と図を組み合わせる"],["共通レイアウト","タイトルと前後リンクを付ける"]]} caption="図 136　Svelte の部品と SvelteKit の道順" />

## 同僚からの質問

全記事で見出しの余白がおかしい。全原稿を一つずつ編集する前に何を調べるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>共通レイアウトとスタイルを確認する。見出しだけか、本文、表、目次も同時に影響を受けるかで調査範囲を絞る。</p>
</details>

## 設計メモに残すこと

共通部品を変えたら、一番短い記事、長い見出し、図のある記事を含めて確認する。

参考資料（2026年12月16日確認）　[SvelteKit のページ構成](https://svelte.dev/docs/kit/routing)
