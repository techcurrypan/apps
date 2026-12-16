---
title: 'ゼロから学ぶAI開発環境 (137) Markdown 原稿に SVG を組み込む'
date: '2027-05-20'
summary: 原稿・図の座標・図の説明の役割を区別できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、原稿・図の座標・図の説明の役割を区別できる。

mdsvex は Markdown と Svelte の部品を組み合わせるために使う。SVG は座標や線などで図を表す形式。viewBox が図の中で使う座標の範囲を決める。外側の表示幅が変わっても同じ座標系で箱と矢印を描けば相対位置を保てる。

## 順番に確かめること

<Diagram kind="flow" rows={[["箱を定義","左端 20、幅 200"],["中心を計算","20 に幅の半分を加える"],["矢印","先端の横座標を 120 にする"]]} caption="図 137　Markdown 原稿に SVG を組み込む" />

## 自分の環境に当てはめる

箱の幅だけを 240 に変え、左端を固定した。矢印の横座標をいくつにするか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>20＋120 で 140。表示倍率を変えても箱と矢印が同じ座標系なら対応する。図を小さくしたときは文字の大きさも確認する。</p>
</details>

## 人に説明するときの要点

図には説明文を添え、色や矢印だけで意味を伝えない。分岐を並べるときは条件も書く。

参考資料（2026年12月16日確認）　[mdsvex](https://github.com/pngwn/MDsveX)、[MDN・SVG](https://developer.mozilla.org/ja/docs/Web/SVG)
