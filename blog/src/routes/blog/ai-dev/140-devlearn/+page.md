---
title: 'ゼロから学ぶAI開発環境 (140) 教材サイト devlearn の全体構成'
date: '2026-12-16'
summary: 要求、教材、画面、検査の関係を説明できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第22章　devlearn と AI 自動開発](/ai-guide#chapter-22)

**この回が終わると**、要求、教材、画面、検査の関係を説明できる。

この開発環境では blog と devlearn を別の作業対象として扱う。devlearn は学習用の画面や設問を扱うプロジェクトだ。docs/requirements.md が要求、docs/plan.md が計画、docs/decisions.md が判断の記録を担う。実装を読む前に、何を満たす変更なのかを確かめる。

## 順番に確かめること

<Diagram kind="flow" rows={[["要件","学習者が何を行うか"],["実装","教材と画面を組み合わせる"],["検査","操作と採点結果を照合"]]} caption="図 140　教材サイト devlearn の全体構成" />

## 自分の環境に当てはめる

記事の表示を直すついでに教材の見た目も合わせるべきか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>別プロジェクトの要件と変更範囲を確認する。見た目が似ていても同じ部品や更新条件を使うとは限らない。</p>
</details>

## 人に説明するときの要点

構成図には対象外の場所も記す。ここからの実習は手順の読解と紙上演習であり、教材を実際に変更・配信するものではない。

参考資料（2026年12月16日確認）　[SvelteKit のページ構成](https://svelte.dev/docs/kit/routing)、[Playwright](https://playwright.dev/docs/intro)
