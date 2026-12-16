---
title: 'ゼロから学ぶAI開発環境 (99) モデルと推論の強さを分けて選ぶ'
date: '2027-04-12'
summary: medium・high・xhigh を使い分ける理由を説明できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、medium・high・xhigh を使い分ける理由を説明できる。

このリポジトリでは GPT-6.3 Astra を指定し、通常の指示役に medium を選んだ。推論の強さは考えるための労力を調整する設定で、同じモデルでも変更できる場合がある。利用可能な組み合わせはその環境で確かめる。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["通常の編集","medium で結果を検証"],["難しい設計","high の専門担当へ"],["難問が残る場合","xhigh を検討"]]} caption="図 99　モデルと推論の強さを分けて選ぶ" />

## 考えてみよう

文字の修正と、複数の仕組みに影響する設計変更が来た。両方を最も高い設定にするべきか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>文字修正は安価に直接確認できる。影響の大きい設計には深い検討が必要になり得る。強さを上げるだけで事実確認やテストが不要になるわけではない。</p>
</details>

## 仕事で使うときの注意点

処理時間、入出力量、やり直しの回数を同じ課題で並べる。等級をそのまま費用の倍率に換算しない。

参考資料（2026年12月16日確認）　[Codex 設定項目](https://developers.openai.com/codex/config-reference/)、[Codex のサブエージェント](https://developers.openai.com/codex/subagents/)
