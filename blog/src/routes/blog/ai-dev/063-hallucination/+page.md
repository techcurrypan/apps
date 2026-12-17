---
title: 'ゼロから学ぶAI開発環境 (63) もっともらしい誤答を見抜く'
date: '2026-12-16'
summary: 事実と推測が混ざった文を検証できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第10章　AI の限界と評価方法](/ai-guide#chapter-10)

**この回が終わると**、事実と推測が混ざった文を検証できる。

生成 AI が根拠のない内容を自然な文章で示す現象をハルシネーションと呼ぶ。例えば「8082 が応答した。従って三つのモデルは同時に GPU に載っている」。前半に記録があっても、後半を導くにはメモリと各サーバーの状態が必要だ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["主張を分ける","接続とロードを分離"],["根拠を探す","各主張に観測を対応"],["保留する","記録のない所は未確認"]]} caption="図 63　もっともらしい誤答を見抜く" />

## 考えてみよう

架空の仕様書名と正しい数値を一緒に返されたら、その回答は合格か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>出典の正しさが必須なら不合格。文書が実在し、対象版の該当箇所が実際に数値を裏付けるか確認する。</p>
</details>

## 仕事で使うときの注意点

根拠がないときは「未確認」と返せる合格条件を入れる。無理に全欄を埋めさせない。

参考資料（2026年12月16日確認）　[NIST・AI リスク管理](https://www.nist.gov/itl/ai-risk-management-framework)、[Inkling 2 Mini モデルカード](https://thinkingmachines.ai/model-card/inkling-2-mini/)
