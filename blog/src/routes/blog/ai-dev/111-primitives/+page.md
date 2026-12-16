---
title: 'ゼロから学ぶAI開発環境 (111) Tools・Resources・Prompts を選び分ける'
date: '2027-04-24'
summary: 実行する処理と読む資料と依頼のひな型を区別できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第17章　MCP の仕組み](/ai-guide#chapter-17)

**この回が終わると**、実行する処理と読む資料と依頼のひな型を区別できる。

Tool は入力を受けて機能を実行する道具、Resource は読み取る情報、Prompt は再利用できる依頼のひな型だ。どれを公開するかは提供側によって違う。この PC の local_summarize_files は資料を扱うが、要約という処理を呼び出すため Tool にあたる。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["目的","資料の要点を求める"],["機能を選ぶ","要約の道具を指定"],["入力を用意","対象ファイルと着眼点"]]} caption="図 111　Tools・Resources・Prompts を選び分ける" />

## 考えてみよう

完成した手順書を読む機能と、毎回選択した範囲で手順書を作る機能をどう分けるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>既存文書の取得には Resource が候補。作成処理は Tool、作成を依頼する文の型は Prompt が候補だ。実装された一覧を確認する。</p>
</details>

## 仕事で使うときの注意点

機能一覧に「何が読めるか」「何が実行されるか」を分けて記載し、必要な操作だけを登録する。

参考資料（2026年12月16日確認）　[MCP の構成](https://modelcontextprotocol.io/docs/learn/architecture)
