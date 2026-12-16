---
title: 'ゼロから学ぶAI開発環境 (109) MCP と API を一つの依頼で読み分ける'
date: '2027-04-22'
summary: 一回の依頼で二つのインターフェースを使う理由が分かる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、一回の依頼で二つのインターフェースを使う理由が分かる。

Codex は local_ask という道具に質問を渡す。取り次ぎプログラムはその内容を会話用の HTTP API の形式に整える。MCP は道具の見つけ方や呼び出しを定め、API はより広くプログラムから使える機能の取り決めを指す。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["Codex","MCP で道具を選ぶ"],["取り次ぎ","入力を会話の形式へ変換"],["Strata","HTTP の要求に返答する"]]} caption="図 109　MCP と API を一つの依頼で読み分ける" />

## 同僚からの質問

HTTP 経由の質問は通るのに Codex に道具が出ない。どの部分から調べるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>MCP の登録名、起動コマンド、道具の一覧を確認する。推論先の動作確認だけでは Codex と取り次ぎの接続を検証できていない。</p>
</details>

## 設計メモに残すこと

不具合報告に最後に成功した境界を書く。通信方式を一つの名前でまとめるより担当者が調べやすい。

参考資料（2026年12月16日確認）　[MCP の構成](https://modelcontextprotocol.io/docs/learn/architecture)、[Chat Completions](https://platform.openai.com/docs/api-reference/chat/create)
