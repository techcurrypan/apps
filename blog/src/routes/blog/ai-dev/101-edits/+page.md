---
title: 'ゼロから学ぶAI開発環境 (101) AI の編集を差分で検収する'
date: '2026-12-16'
summary: 提案・反映・検証・公開を区別できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、提案・反映・検証・公開を区別できる。

ファイル名を指定して依頼すると、Codex は内容と指示を確認し、変更を提案または適用する。適用後のファイルはまだ作業中の状態だ。差分では目的外の変更や、合格させるために検査条件が弱くなっていないかも調べる。

## 順番に確かめること

<Diagram kind="flow" rows={[["変更前","元からある差分を記録"],["変更後","増えた箇所だけを比較"],["検収","同じ条件で再試験"]]} caption="図 101　AI の編集を差分で検収する" />

## 実習と読み方

見出し一つの訂正を頼んだら、検査ファイルも変わっていた。何を調べるか。

```powershell
git status --short
git diff --stat
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>変更前の一覧と照合し、今回の編集が原因かを特定する。別の人の変更を勝手に戻さない。新規ファイルは通常の git diff だけでは見えない。</p>
</details>

## 人に説明するときの要点

完了報告は変更対象、実施した検査、未確認事項、公開状態を分けて残す。

## 第15章の提出課題

同じ依頼を画面から始める場合と端末から始める場合の手順書を作る。ログイン方式、対象フォルダ、実行してよい操作を書き分ける。

参考資料（2026年12月16日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)、[Pro Git 日本語版](https://git-scm.com/book/ja/v2)
