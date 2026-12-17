---
title: 'ゼロから学ぶAI開発環境 (54) Transformer と Attention を一文で追う'
date: '2026-12-16'
summary: 文脈によって参照する情報が変わることを示せる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第8章　LLM が文章を生成する仕組み](/ai-guide#chapter-8)

**この回が終わると**、文脈によって参照する情報が変わることを示せる。

「GPU を交換した。それは高価だった」の「それ」を解釈するには前の語が役立つ。Transformer は Attention と呼ばれる計算などを重ねる構造だ。探す側の数値を Query、照合相手を Key、受け取る内容を Value と呼ぶ。照合の結果を使って内容を重み付きで集約する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["Query","今どの情報を探すか"],["Key","候補ごとの関連を計算"],["Value","重みに応じて情報を混ぜる"]]} caption="図 54　Transformer と Attention を一文で追う" />

## 考えてみよう

二つの値 10 と 30 に対し、仮の重み 0.8 と 0.2 を掛けて足す。どちらの影響が強いか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>結果は 8＋6 で 14。重みの大きい 10 に近い。説明用の一段の計算であり、モデルが実際に代名詞をこう判断した証拠ではない。</p>
</details>

## 仕事で使うときの注意点

資料を入れさえすれば必ず利用されるとは限らない。回答と該当箇所を照合する試験を用意する。

参考資料（2026年12月16日確認）　[Transformer 原論文](https://arxiv.org/abs/1706.03762)
