---
title: 'ゼロから学ぶAI開発環境 (113) local_llm_mcp.py の中で何が起こるか'
date: '2027-04-26'
summary: 道具名から処理先まで追跡できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、道具名から処理先まで追跡できる。

三つの登録で同じ Python の原稿を使う。LOCAL_LLM_NAME は取り次ぎの名前、LOCAL_LLM_BASE_URL は実際の接続先を指定する環境変数だ。処理先の違いがあるので、登録名が正しく見えても URL を照合する。

## 順番に確かめること

<Diagram kind="flow" rows={[["受付","local_draft_code を指定"],["準備","対象の抜粋と依頼をまとめる"],["送信","基準 URL に会話用パスを加える"]]} caption="図 113　local_llm_mcp.py の中で何が起こるか" />

## 実習と読み方

local-coder と表示されるのに、接続先が 8082 だった場合にどちらが答えるか。

```toml
[mcp_servers.local-coder.env]
LOCAL_LLM_NAME = "local-coder"
LOCAL_LLM_BASE_URL = "http://127.0.0.1:8081/v1"
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>実際の要求がこの例の 8082 に届けば Inkling 側。名前の表示だけを根拠にしない。既定値を使う設定もあるので、変数がないときの処理も読む。</p>
</details>

## 人に説明するときの要点

期待するモデル名、登録名、実際の通信先を三列で記録する。下は個人情報を除いた設定の一部だ。

参考資料（2026年12月16日確認）　[Codex・MCP](https://developers.openai.com/codex/mcp/)、[Python チュートリアル](https://docs.python.org/ja/3/tutorial/)
