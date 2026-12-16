---
title: 'ゼロから学ぶAI開発環境 (24) 先頭に点が付いたファイルを見つける'
date: '2027-01-27'
summary: 隠し属性とドットで始まる名前の違いを説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、隠し属性とドットで始まる名前の違いを説明できる。

.codex のような名前は、設定をまとめるための慣習として使われる。Windows の隠し属性は名前とは別に管理される。.gitignore は Git の追跡対象から外す候補を記すファイルで、.git という履歴の保存場所とは働きが違う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["一覧を表示","現在地と表示設定を見る"],["属性を確認","名前だけで判断しない"],["用途を確認","設定か履歴かを見分ける"]]} caption="図 24　先頭に点が付いたファイルを見つける" />

## 実習と読み方

apps で次の表示を行う。-Force を付ければアクセス権のないファイルも読めるか。

```powershell
Get-ChildItem -Force -Name .codex
Get-Item -Force .codex | Select-Object Name,Attributes
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>表示から省かれた項目も一覧の対象になるが、権限が付与されるわけではない。Attributes の Hidden が隠し属性。下の例で読むのは項目の名前と属性だ。</p>
</details>

## 仕事で使うときの注意点

移行時に設定フォルダを取りこぼさない。同時に、個人の認証情報を共有する設定例に混ぜない。

参考資料（2026年12月16日確認）　[Microsoft・ファイルとパス](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file)
