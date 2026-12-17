---
title: 'ゼロから学ぶAI開発環境 (134) HTML・CSS・JavaScript を見分ける'
date: '2026-12-16'
summary: 一つのボタンから三つの技術の役割を説明できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、一つのボタンから三つの技術の役割を説明できる。

HTML は見出しやボタンなどの構造に意味を付ける。CSS は余白や色や配置を指定する。JavaScript はクリックなどを受けて状態を変更できる。第 1 回の図では選んだモデルが変わると強調する箱も移動する。

## 順番に確かめること

<Diagram kind="flow" rows={[["HTML","押せるボタンを置く"],["CSS","選択中の外観を指定"],["JavaScript","選択に応じて表示を更新"]]} caption="図 134　HTML・CSS・JavaScript を見分ける" />

## 自分の環境に当てはめる

ボタンを押すと回答文は変わるが、青色だけが変わらない。どこを先に見るか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>選択を表す属性やクラスが変わっているか調べる。変わっていれば CSS の対象と優先順位を確認する。</p>
</details>

## 人に説明するときの要点

色だけに頼らず選択したモデル名も文字で出す。キーボードだけで操作できるか確認する。

参考資料（2026年12月16日確認）　[MDN・ウェブ標準](https://developer.mozilla.org/ja/docs/Learn_web_development/Getting_started/Web_standards)
