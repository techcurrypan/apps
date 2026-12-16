---
title: 'ゼロから学ぶAI開発環境 (112) JSON-RPC で依頼と返事を対応させる'
date: '2027-04-25'
summary: 通信相手と通信に使う形式を区別できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、通信相手と通信に使う形式を区別できる。

RPC は Remote Procedure Call の略。別の処理の機能を呼び出す考え方で、同じ PC 内でも使える。JSON-RPC は依頼を JSON で表す。標準入出力を使う接続では、MCP のメッセージと人向けの診断文を別々に扱う。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["要求","id が 7 の一覧照会"],["処理","method を読んで道具を集める"],["返事","id が 7 の結果を受け取る"]]} caption="図 112　JSON-RPC で依頼と返事を対応させる" />

## 実習と読み方

下は初期化後の照会例だ。id を 8 にした別の要求の返答が先に来たら、どちらへの返事かどう見分けるか。

```json
{ "jsonrpc": "2.0", "id": 7, "method": "tools/list", "params": {} }
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>到着順より id の対応を見る。method は操作名、params は引数だ。応答を必要としない通知には id を付けない。</p>
</details>

## 設計メモに残すこと

調査では番号と操作名を記録すれば、資料の全文を転記せずに別々の依頼を追跡できる。

参考資料（2026年12月16日確認）　[JSON-RPC 2.0](https://www.jsonrpc.org/specification)、[MCP の構成](https://modelcontextprotocol.io/docs/learn/architecture)
