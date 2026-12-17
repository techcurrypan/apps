---
title: 'ゼロから学ぶAI開発環境 (110) ホスト・クライアント・サーバーの三役'
date: '2026-12-16'
summary: MCP の役割を実際のプログラムに対応付けられる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、MCP の役割を実際のプログラムに対応付けられる。

ホストは利用者と AI と道具をまとめるアプリ。ホスト内のクライアントが一つのサーバーとの接続を管理する。サーバーは提供できる道具などを知らせ、依頼を処理する。本連載のサーバーはローカルで動く Python の取り次ぎだ。

## 順番に確かめること

<Diagram kind="flow" rows={[["ホスト","Codex が作業を管理"],["クライアント","対象の MCP 接続を扱う"],["サーバー","Python が機能を提供"]]} caption="図 110　ホスト・クライアント・サーバーの三役" />

## 自分の環境に当てはめる

8080 の Strata と MCP サーバーは同じプログラムか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>この PC では違う。Python の取り次ぎは MCP に応答すると同時に、Strata の HTTP API に対してはクライアントになる。</p>
</details>

## 人に説明するときの要点

構成図には「誰にとってのサーバーか」を書く。一台の PC でも役割を分けると停止箇所を絞れる。

参考資料（2026年12月16日確認）　[MCP の構成](https://modelcontextprotocol.io/docs/learn/architecture)、[Codex・MCP](https://developers.openai.com/codex/mcp/)
