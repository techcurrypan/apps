---
title: 'ゼロから学ぶAI開発環境 (135) フロントエンドとバックエンドを切り分ける'
date: '2027-05-18'
summary: 表示側の問題とサーバー側の問題を区別できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、表示側の問題とサーバー側の問題を区別できる。

利用者が触る表示や入力部分をフロントエンド、画面から依頼を受けて処理する側をバックエンドという。第 7 回の試算は画面内で計算できる。一方、記事のアドレスを開いたときはページを受け取る処理が必要だ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["ページを取得","配信先へ要求"],["ブラウザ","内容を読み込む"],["操作","試算結果を画面内で更新"]]} caption="図 135　フロントエンドとバックエンドを切り分ける" />

## 考えてみよう

電気単価のつまみを動かすたびに、必ずサーバーの料金計算が発生するか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>この例はブラウザ内の式で計算するので、値の変更ごとに計算を依頼する必要はない。ページ本体の取得とは分けて考える。</p>
</details>

## 仕事で使うときの注意点

金額を正式に確定するシステムでは、利用者側で表示した値と、信頼できる側で確定する金額を分ける。

参考資料（2026年12月16日確認）　[MDN・ウェブの仕組み](https://developer.mozilla.org/ja/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works)、[MDN・HTTP](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
