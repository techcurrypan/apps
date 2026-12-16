---
title: 'ゼロから学ぶAI開発環境 (42) JavaScript・TypeScript・Node.js の関係'
date: '2027-02-14'
summary: 言語、型検査、実行場所を対応付けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第6章　プログラムの実行環境](/ai-guide#chapter-6)

**この回が終わると**、言語、型検査、実行場所を対応付けられる。

JavaScript はブラウザなどで動く言語。Node.js はブラウザの外でも JavaScript を動かせる実行環境だ。TypeScript は文字列や数値などの型を表現できる。型を検査する工程と、実際の入力で結果を確かめる工程は目的が違う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["記述","引数を数値と宣言"],["検査","文字列を渡す呼び出しを探す"],["実行","0 や負数で期待どおりか試す"]]} caption="図 42　JavaScript・TypeScript・Node.js の関係" />

## 考えてみよう

関数の引数を数値に限定すれば、電気代が負になる入力を必ず拒否できるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>負の値も数値なので、型だけでは防げない。料金の計算では許容する値の範囲を明示し、入力時にも検査する。</p>
</details>

## 仕事で使うときの注意点

画面の入力、通信で受け取る値、保存された値は信用できる型とは限らない。検査を入れる場所を設計時に決める。

参考資料（2026年12月16日確認）　[Node.js 入門](https://nodejs.org/en/learn/getting-started/introduction-to-nodejs)、[TypeScript ハンドブック](https://www.typescriptlang.org/docs/handbook/intro.html)
