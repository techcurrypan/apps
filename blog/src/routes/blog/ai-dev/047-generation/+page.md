---
title: 'ゼロから学ぶAI開発環境 (47) 生成 AI と検索結果の違い'
date: '2026-12-16'
summary: 文章の生成と原文の取得を分けて検証できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第7章　AI とは何か](/ai-guide#chapter-7)

**この回が終わると**、文章の生成と原文の取得を分けて検証できる。

検索は資料の中から条件に合う候補を見つける。生成 AI は与えられた条件に応じて新しい文章などを組み立てる。両者は組み合わせられる。例えば製品の説明書から保証期間の記述を探し、購入者向けの文に言い換える。

## 順番に確かめること

<Diagram kind="flow" rows={[["取得","保証条項を探す"],["生成","条件を短く説明"],["照合","期間と例外を原文に戻って確認"]]} caption="図 47　生成 AI と検索結果の違い" />

## 自分の環境に当てはめる

「通常一年、登録時は二年」という原文を「二年保証」とだけ要約した。何が失われたか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>登録という条件と未登録時の期間だ。数字の転記だけが合っていても説明は誤っている。</p>
</details>

## 人に説明するときの要点

条件、例外、数値の三つを抜き出す欄を先に設ける。文章を滑らかにするのはその後でよい。

参考資料（2026年12月16日確認）　[Google・機械学習入門](https://developers.google.com/machine-learning/intro-to-ml)、[Google・大規模言語モデル](https://developers.google.com/machine-learning/crash-course/llm)
