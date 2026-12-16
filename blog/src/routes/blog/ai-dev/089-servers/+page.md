---
title: 'ゼロから学ぶAI開発環境 (89) 三つのサーバーと一枚の GPU'
date: '2027-04-02'
summary: モデルの一覧と実際の同時実行数を分けて考えられる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第14章　三つのモデルを一枚の GPU で使う](/ai-guide#chapter-14)

**この回が終わると**、モデルの一覧と実際の同時実行数を分けて考えられる。

この環境では 8080、8081、8082 に別々のサーバーを置く。起動用の設定も qwen4.json、flashnext.json、inkling.json に分ける。応答の計算をする GPU は共通なので、二つの入口から同時に違うモデルを頼まない。

## 順番に確かめること

<Diagram kind="flow" rows={[["受付","三つのポートが待機"],["選択","一件の依頼を一つへ送る"],["実行","選んだモデルが GPU を使用"]]} caption="図 89　三つのサーバーと一枚の GPU" />

## 自分の環境に当てはめる

自分がブラウザから Inkling を使っている最中に Codex が別モデルへ頼んだら、順番は保証されるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>この構成では保証しない。解放用の処理は、複数の利用者を順に並べる待ち行列ではない。先の処理が終わるまで次を送らない。</p>
</details>

## 人に説明するときの要点

共同利用では一つの受付で順番を管理する設計や、別の GPU を用意する案も比較する。

参考資料（2026年12月16日確認）　[Microsoft・TCP 接続](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection)、[Open WebUI・接続設定](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)
