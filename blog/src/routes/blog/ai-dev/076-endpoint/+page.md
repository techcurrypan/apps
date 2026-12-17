---
title: 'ゼロから学ぶAI開発環境 (76) エンドポイントと REST の考え方'
date: '2026-12-16'
summary: 資源の場所と操作を組にして説明できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第12章　API とデータ通信](/ai-guide#chapter-12)

**この回が終わると**、資源の場所と操作を組にして説明できる。

エンドポイントは特定の機能を利用する窓口。HTTP では同じパスでも操作の種類によって意味が変わる。REST は資源を識別し、一定の形式でやり取りする設計の考え方だ。JSON を返すだけで全ての REST の条件が満たされるわけではない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["目的","モデルの一覧を読む"],["組み合わせ","GET と /v1/models"],["結果","利用できる識別名を確認"]]} caption="図 76　エンドポイントと REST の考え方" />

## 同僚からの質問

/v1 と /v1/models は同じものか。会話用の接続設定で不足しやすい情報は何か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>前者は複数の操作で共通の基準になり得る。後者は一覧のパスだ。使う側がどこまでを補うかを確認し、基準と完全な宛先を区別する。</p>
</details>

## 設計メモに残すこと

接続先を変更するときは、設定した文字列と実際に要求されたパスを対にして確認する。

参考資料（2026年12月16日確認）　[MDN・HTTP](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)、[Chat Completions](https://platform.openai.com/docs/api-reference/chat/create)
