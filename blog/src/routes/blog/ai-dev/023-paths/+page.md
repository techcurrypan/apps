---
title: 'ゼロから学ぶAI開発環境 (23) 現在地が変わると同じ命令が失敗する'
date: '2027-01-26'
summary: 絶対パス・相対パス・ホームを使い分けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、絶対パス・相対パス・ホームを使い分けられる。

ファイルまでの道順をパスという。H:\git\apps\blog は起点が決まった絶対パス。先頭の . は現在地、.. は一つ上を表す。PowerShell の $HOME は利用者のホームフォルダだ。プロジェクトの先頭とホームは一致しなくてよい。

## 順番に確かめること

<Diagram kind="flow" rows={[["現在地は blog","まず Get-Location で読む"],["一つ上へ",".. は apps を指す"],["共通規則を選ぶ","..\\AGENTS.md を解決"]]} caption="図 23　現在地が変わると同じ命令が失敗する" />

## 実習と読み方

ブログのフォルダにいるときに二つの Resolve-Path の結果を比べる。どちらがリポジトリ共通の規則か。

```powershell
Get-Location
Resolve-Path .\AGENTS.md
Resolve-Path ..\AGENTS.md
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>二番目だ。最初は blog 内、二番目は apps 内を指す。Resolve-Path は存在する場所を解決して表示するだけで、現在地は変えない。</p>
</details>

## 人に説明するときの要点

手順書には最初の作業フォルダと入力例をセットで書く。空白を含むパスは引用符で囲む。

参考資料（2026年12月16日確認）　[Microsoft・ファイルとパス](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file)
