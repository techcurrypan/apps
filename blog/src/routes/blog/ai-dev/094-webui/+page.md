---
title: 'ゼロから学ぶAI開発環境 (94) Open WebUI で三つの接続を登録する'
date: '2026-12-16'
summary: モデル選択と実際の回答を段階別に確認できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第14章　三つのモデルを一枚の GPU で使う](/ai-guide#chapter-14)

**この回が終わると**、モデル選択と実際の回答を段階別に確認できる。

Windows 上で直接動かすこの例では、3000 番の画面で管理者設定の接続一覧を開き、OpenAI 互換の接続を追加する。下の三行を一件ずつ別の基準 URL として登録する。既存の登録があれば重複させず、認証設定は接続先の実際の構成に従う。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["保存","各 URL を別の接続として登録"],["確認","新しい会話で候補を選ぶ"],["実行","一問ずつ送って返答を待つ"]]} caption="図 94　Open WebUI で三つの接続を登録する" />

## 実習と読み方

一つだけ候補がない。全部を作り直す前に何を確認するか。

```text
http://127.0.0.1:8080/v1
http://127.0.0.1:8081/v1
http://127.0.0.1:8082/v1
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>そのポートの待機、一覧取得、保存した URL、接続の有効状態、利用者への表示条件を順に確認する。コンテナ内からは localhost の意味も変わり得る。</p>
</details>

## 設計メモに残すこと

候補が三つ見えた時点と、三つから順に返答が得られた時点を分けて記録する。

参考資料（2026年12月16日確認）　[Open WebUI・接続設定](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)
