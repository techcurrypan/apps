---
title: 'ゼロから学ぶAI開発環境 (119) Taste Skill と Svelte で図を画面に載せる'
date: '2026-12-16'
summary: 見た目の判断、部品の実装、表示確認を区別できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第18章　プラグイン・スキル・フック](/ai-guide#chapter-18)

**この回が終わると**、見た目の判断、部品の実装、表示確認を区別できる。

この記事の図は、伝える順序を決めてから箱と文字を配置する。Taste Skill は情報の優先順位や余白を考えるときに使い、Svelte の手順で表示部品を実装する。Playwright はブラウザを操作して結果を確認する道具だ。

## 順番に確かめること

<Diagram kind="flow" rows={[["設計","視線が上から下へ進む"],["実装","箱と矢印の中心を共有"],["検証","異なる幅で実際の境界を測る"]]} caption="図 119　Taste Skill と Svelte で図を画面に載せる" />

## 自分の環境に当てはめる

横スクロールが出なければ文字も読めるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>図全体を小さくしただけでは文字がつぶれ得る。長い用語、図と説明の対応、ボタンの押しやすさ、暗い配色でも確認する。</p>
</details>

## 人に説明するときの要点

検査表に数値で判定する項目と、人が読んで意味を確認する項目を両方入れる。

参考資料（2026年12月16日確認）　[SvelteKit のページ構成](https://svelte.dev/docs/kit/routing)、[Playwright](https://playwright.dev/docs/intro)
