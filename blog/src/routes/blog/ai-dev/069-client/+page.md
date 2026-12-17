---
title: 'ゼロから学ぶAI開発環境 (69) サーバーは大きな機械なのか'
date: '2026-12-16'
summary: 一つのソフトが二役を担う例を説明できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第11章　ネットワークの基礎](/ai-guide#chapter-11)

**この回が終わると**、一つのソフトが二役を担う例を説明できる。

依頼を送る側がクライアント、受けて応じる側がサーバー。呼び名はやり取りごとに決まる。Open WebUI はブラウザから依頼を受ける一方、モデルの返事を得るため Strata へ依頼を送る。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["ブラウザ","利用者の依頼を送る"],["Open WebUI","受け取って別の依頼を作る"],["Strata","推論の結果を返す"]]} caption="図 69　サーバーは大きな機械なのか" />

## 考えてみよう

Open WebUI はクライアントとサーバーのどちらか。矢印を二つに分けて答える。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>左の通信ではブラウザに対するサーバー。次の通信では Strata に対するクライアントになる。返事の向きが逆でも役割は変わらない。</p>
</details>

## 仕事で使うときの注意点

画面が正常で回答だけ出ないときは、二つ目の通信で処理が止まっていないかを見る。

参考資料（2026年12月16日確認）　[MDN・HTTP](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
