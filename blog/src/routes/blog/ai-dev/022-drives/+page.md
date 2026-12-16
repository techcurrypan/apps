---
title: 'ゼロから学ぶAI開発環境 (22) C ドライブと H ドライブを使い分ける'
date: '2027-01-25'
summary: ドライブ文字と物理的な保存装置を区別できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、ドライブ文字と物理的な保存装置を区別できる。

Windows は利用できる保存領域にドライブ文字を割り当てる。C: と H: が二つ見えても、別の物理ディスクとは限らない。この環境では Windows 側の個人設定と、H ドライブ側の共同作業用ファイルを分けている。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["H","\\git\\apps:変更履歴を管理する場所"],["blog","ブログのプロジェクト"],["src","原稿と表示部品を置く"]]} caption="図 22　C ドライブと H ドライブを使い分ける" />

## 実習と読み方

下の命令で C と H の Used と Free を比べる。H が表示されなかったとき、H のフォルダをすぐ作り直してよいか。

```powershell
Get-PSDrive -Name C,H
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>まず接続状態、ドライブ文字、現在の端末から見える範囲を確認する。別の文字で既存のデータが見えているかもしれない。Used は使用分、Free は空きだ。</p>
</details>

## 設計メモに残すこと

H:\AI にあるモデル本体と H:\git\apps にあるソースを分けて台帳に載せる。同じ機器内にコピーしても機器故障への備えにはならない。

参考資料（2026年12月16日確認）　[Microsoft・ファイルとパス](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file)
