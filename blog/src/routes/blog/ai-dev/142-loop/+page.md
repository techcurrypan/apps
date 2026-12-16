---
title: 'ゼロから学ぶAI開発環境 (142) loop.ps1 は何を起動するか'
date: '2027-05-25'
summary: 事前点検と開発を進める実行を区別できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第22章　devlearn と AI 自動開発](/ai-guide#chapter-22)

**この回が終わると**、事前点検と開発を進める実行を区別できる。

loop.ps1 はこのリポジトリ独自の PowerShell ファイル。起動する Codex を探し、Node.js に .codex/loop/run.cjs と引数を渡す。点検では関連ファイルが読めるか、必要なフックが利用できる状態かなどを確認する。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["PowerShell","引数と実行元を確認"],["Node.js","開発開始前の条件を調べる"],["点検モード","成否を報告して終了"]]} caption="図 142　loop.ps1 は何を起動するか" />

## 実習と読み方

下の一行目と二行目は実行せずに比較する。-MaxRuns 1 は一度だけ点検する指定か。

```text
.\loop.ps1 -Check
.\loop.ps1 -MaxRuns 1
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>一行目が点検。二行目は実際の開発を最大一周行う指定で、変更や外部送信を伴い得る。Guard OK は開始条件の確認で、課題の完成を示さない。</p>
</details>

## 設計メモに残すこと

本番の実施前に作業対象と現在の差分を確かめる。練習資料の例をそのまま本番で実行しない。

参考資料（2026年12月16日確認）　[Codex の非対話実行](https://developers.openai.com/codex/noninteractive/)、[PowerShell の基本概念](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_powershell_exe)
