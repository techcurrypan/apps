---
title: 'ゼロから学ぶAI開発環境 (105) 共通ルールをどこまで広げるか'
date: '2026-12-16'
summary: 一つの規則を適切なフォルダに置ける。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第16章　設定ファイルと指示ファイル](/ai-guide#chapter-16)

**この回が終わると**、一つの規則を適切なフォルダに置ける。

ブログと教材は同じリポジトリにある。どちらも必要な差分だけを扱うが、記事一覧の生成はブログ固有、採点手順は教材固有だ。共有する範囲を広げすぎると片方で必要のない検査が動く。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["対象を列挙","両方か片方か"],["共通なら","親の AGENTS.md"],["個別なら","対象の AGENTS.md"]]} caption="図 105　共通ルールをどこまで広げるか" />

## 考えてみよう

「全記事に図の説明を付ける」「ローカルモデルは一つずつ使う」をそれぞれどこに書くか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>前者はブログに、後者は同じ PC の資源を使う複数の作業に必要なので共通規則に置く。図は対象から範囲を決めていく手順だ。</p>
</details>

## 仕事で使うときの注意点

同じ設定値を何か所にも複写せず、共通規則を参照し、個別の例外や追加手順だけを近くに書く。

参考資料（2026年12月16日確認）　[AGENTS.md の読み順](https://developers.openai.com/codex/guides/agents-md/)、[Codex 設定項目](https://developers.openai.com/codex/config-reference/)
