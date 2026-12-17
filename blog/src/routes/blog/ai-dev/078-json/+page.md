---
title: 'ゼロから学ぶAI開発環境 (78) JSON を外側から一段ずつ読む'
date: '2026-12-16'
summary: オブジェクト、配列、文字列、真偽値を区別できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第12章　API とデータ通信](/ai-guide#chapter-12)

**この回が終わると**、オブジェクト、配列、文字列、真偽値を区別できる。

JSON は JavaScript Object Notation の略。名前を付けた値の集まりを波括弧、順番のある配列を角括弧で囲む。名前と値の間にコロン、隣り合う項目の間にカンマを置く。文字列は二重引用符で囲む。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["外側","data という名前を探す"],["配列","先頭の一件を選ぶ"],["内側","id の値を読む"]]} caption="図 78　JSON を外側から一段ずつ読む" />

## 実習と読み方

下の架空の応答で最初の id を読み、ready の false と文字列の false が異なる理由を説明する。

```json
{ "data": [{ "id": "demo", "ready": false }] }
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>id は demo。引用符のない false は真偽値で、引用符で囲った場合は文字の並びになる。扱うプログラムによっては真逆の判定になるので型まで確認する。</p>
</details>

## 仕事で使うときの注意点

取り決めに必須項目、型、値がない場合の扱いを残す。下の ready は練習用の項目で、Strata の標準応答とは限らない。

参考資料（2026年12月16日確認）　[JSON 仕様](https://www.rfc-editor.org/rfc/rfc8259)
