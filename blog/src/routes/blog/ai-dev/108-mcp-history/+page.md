---
title: 'ゼロから学ぶAI開発環境 (108) なぜ AI と道具の間に MCP を置くのか'
date: '2026-12-16'
summary: 共通の接続方法を持つ利点と残る作業を説明できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、共通の接続方法を持つ利点と残る作業を説明できる。

複数の AI アプリがそれぞれファイル検索や資料整理を利用するたびに専用の接続を作ると、同じような処理が増える。Model Context Protocol は、利用できる道具の発見や呼び出しを共通の形式で扱う仕組みだ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["アプリ側","欲しい機能を決める"],["共通の手順","利用可能な道具を確認"],["提供側","固有の処理を実行する"]]} caption="図 108　なぜ AI と道具の間に MCP を置くのか" />

## 考えてみよう

アプリが三つ、機能が四つなら接続の組は何通りか。MCP なら試験も七回で済むか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>組は 12 通り。共通化でアプリ側三つと提供側四つに実装を整理できても、組み合わせごとの互換性や権限の確認は残る。</p>
</details>

## 仕事で使うときの注意点

連携追加の手間と保守対象を比較する。機能が一つに固定されるなら専用の連携の方が簡単な場合もある。

参考資料（2026年12月16日確認）　[MCP の構成](https://modelcontextprotocol.io/docs/learn/architecture)
