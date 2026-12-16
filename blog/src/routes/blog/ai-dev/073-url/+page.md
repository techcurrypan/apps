---
title: 'ゼロから学ぶAI開発環境 (73) URL を左から分解する'
date: '2027-03-17'
summary: 接続先、ポート、パス、問い合わせ条件を読み取れる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第11章　ネットワークの基礎](/ai-guide#chapter-11)

**この回が終わると**、接続先、ポート、パス、問い合わせ条件を読み取れる。

URL は資源の場所を指定する表記だ。例えば http://127.0.0.1:8080/v1/models の http は方式、127.0.0.1 はホスト、8080 はポート番号。その後の /v1/models が相手に求める場所である。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["方式を読む","http"],["相手を選ぶ","127.0.0.1 の 8080 番"],["目的を指定","/v1/models で一覧を求める"]]} caption="図 73　URL を左から分解する" />

## 同僚からの質問

記事の URL の末尾に ?page=2#intro を付けた。二つの記号の後ろは同じ働きか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>疑問符からの部分は問い合わせ条件。番号記号からの部分はフラグメントといい、通常の HTTP 要求ではサーバーに送らずブラウザ側で場所を示す。</p>
</details>

## 設計メモに残すこと

接続先の基準 URL と個々の操作のパスを分けて記録する。末尾の /v1 が二度付く設定ミスを防げる。

参考資料（2026年12月16日確認）　[MDN・URL](https://developer.mozilla.org/ja/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL)
