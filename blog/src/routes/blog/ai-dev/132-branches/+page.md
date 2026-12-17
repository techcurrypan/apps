---
title: 'ゼロから学ぶAI開発環境 (132) ブランチ・マージ・worktree の違い'
date: '2026-12-16'
summary: 別の作業を混ぜずに進める方法を選べる。
tags: ['ai', 'git']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第20章　Git・GitHub・バージョン管理](/ai-guide#chapter-20)

**この回が終わると**、別の作業を混ぜずに進める方法を選べる。

ブランチは作業の流れを指す名前。マージは別の流れを統合する操作だ。Git の worktree を使うと、履歴を共有したまま別の作業場所を持てる。片方で記事を書きながら、別の場所で表示修正を検証できる。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["分岐","共通の記録から始める"],["別々の場所","本文と画面を修正"],["統合","両方の意図と結果を確認"]]} caption="図 132　ブランチ・マージ・worktree の違い" />

## 実習と読み方

別の作業場所で同じ見出しを異なる文に直した。自動的に両方の意味が残るか。

```powershell
git branch --show-current
git worktree list
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>競合が起きる場合も、自動統合後に意味が食い違う場合もある。前後の本文と参照リンクを確認する。</p>
</details>

## 仕事で使うときの注意点

依存パッケージや未追跡の設定は作業場所ごとに別になることがある。検査を実行した場所も残す。

参考資料（2026年12月16日確認）　[Git・worktree](https://git-scm.com/docs/git-worktree)、[Pro Git 日本語版](https://git-scm.com/book/ja/v2)
