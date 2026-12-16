---
title: 'ゼロから学ぶAI開発環境 (56) Temperature と Top-p を比べる'
date: '2027-02-28'
summary: 候補の偏りと選択範囲を区別できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第8章　LLM が文章を生成する仕組み](/ai-guide#chapter-8)

**この回が終わると**、候補の偏りと選択範囲を区別できる。

Temperature は抽選前の点数の差を調整する値で、低くすると高得点の候補に寄りやすい。Top-p は確率の高い順に累積して、指定した割合に達する候補を残す方法。抽選しないモードでは効かない指定もある。

## 順番に確かめること

<Diagram kind="flow" rows={[["候補の確率","0.60、0.25、0.15"],["Top-p を 0.8 に設定","上から累積して 0.85"],["残る候補","最初の二つから抽選"]]} caption="図 56　Temperature と Top-p を比べる" />

## 自分の環境に当てはめる

同じ確率で Top-p が 0.95 なら三つ目は残るか。設定を下げると誤答がなくなるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>二つでは 0.85 なので三つ目も必要。高い点数の候補自体が誤りなら、選択を絞っても誤答は残る。</p>
</details>

## 人に説明するときの要点

翻訳の一貫性を測るなら設定を一つずつ変える。表現の種類と事実の正確さを別々に数える。

## 第8章の提出課題

「今日は晴れ」という入力を使って、分割、数値化、文脈の反映、次の候補の選択を紙に描く。どこに偶然性が入るか説明する。

参考資料（2026年12月16日確認）　[Hugging Face・生成設定](https://huggingface.co/docs/transformers/main_classes/text_generation)
