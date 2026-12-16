---
title: 'ゼロから学ぶAI開発環境 (75) API はプログラム同士の約束'
date: '2027-03-19'
summary: 画面を操作しなくても依頼できる理由を説明できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第12章　API とデータ通信](/ai-guide#chapter-12)

**この回が終わると**、画面を操作しなくても依頼できる理由を説明できる。

Application Programming Interface の略が API。別のプログラムが機能を使うための取り決めだ。関数の呼び方も、HTTP を使った質問の送り方も API になり得る。ここで扱うのは処理先にデータを送り結果を受け取る方式だ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["呼び出し側","決まった項目を用意"],["受け口","形式を読んで処理を依頼"],["利用側","必要な結果を取り出す"]]} caption="図 75　API はプログラム同士の約束" />

## 考えてみよう

画面の送信ボタンの色が変わると、同じ API を使うプログラムも修正が必要か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>色だけなら通常は不要。一方、応答の項目名や型が変われば、読み取る部分の修正が必要になる。</p>
</details>

## 仕事で使うときの注意点

連携先の仕様には入力例、正常応答、失敗時の扱い、対応する版を一緒に記載する。

参考資料（2026年12月16日確認）　[MDN・API](https://developer.mozilla.org/ja/docs/Glossary/API)
