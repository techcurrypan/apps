---
title: 'ゼロから学ぶAI開発環境 (68) ブラウザと AI を結ぶネットワーク'
date: '2027-03-12'
summary: 同じ PC 内の通信と機器をまたぐ通信を描ける。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第11章　ネットワークの基礎](/ai-guide#chapter-11)

**この回が終わると**、同じ PC 内の通信と機器をまたぐ通信を描ける。

ネットワークは機器や処理がデータをやり取りする仕組み。家庭や事務所の限られた範囲のものを LAN と呼ぶ。インターネットは多数のネットワークをつないでいる。一台の中でも、ブラウザと別のプログラムが通信の仕組みを利用できる。

## 順番に確かめること

<Diagram kind="flow" rows={[["質問を入力","手元のブラウザ"],["会話画面","この PC の Open WebUI"],["推論先","選んだ接続先に届く"]]} caption="図 68　ブラウザと AI を結ぶネットワーク" />

## 自分の環境に当てはめる

手元の画面が見えていても、回答にインターネットが必要な場合を一つ挙げる。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>画面が手元で動いても、選んだ処理先が外部のサービスなら外へ通信する。外部検索を使う場合も同じだ。</p>
</details>

## 人に説明するときの要点

機器の位置と、実際のデータの行き先を別に聞き取る。画面の住所だけで社内完結と判断しない。

参考資料（2026年12月16日確認）　[MDN・ウェブの仕組み](https://developer.mozilla.org/ja/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works)
