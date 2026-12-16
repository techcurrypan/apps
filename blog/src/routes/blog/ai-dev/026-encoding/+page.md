---
title: 'ゼロから学ぶAI開発環境 (26) UTF-8 と改行コードを実際に見る'
date: '2027-01-29'
summary: 文字数とバイト数と行数の違いを説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、文字数とバイト数と行数の違いを説明できる。

文字と番号の対応を定める Unicode に対して、UTF-8 は番号をバイト列にする方法の一つ。A は 1 バイト、あ は 3 バイトを使う。改行にも表現があり、LF は一つの制御文字、CRLF は二つの制御文字で一回の改行を表す。

## 順番に確かめること

<Diagram kind="flow" rows={[["文字を選ぶ","A と あ"],["UTF-8 で表す","41 と E3 81 82"],["合計を数える","2 文字で 4 バイト"]]} caption="図 26　UTF-8 と改行コードを実際に見る" />

## 実習と読み方

PowerShell で下の二行を試す。末尾に LF を一つ加える場合と CRLF を加える場合、保存されるデータの長さはいくつか。

```powershell
[Text.Encoding]::UTF8.GetByteCount('Aあ')
[BitConverter]::ToString([Text.Encoding]::UTF8.GetBytes('Aあ'))
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>先頭に識別用の印などがなければ 5 と 6 バイト。表示上の一回の改行でも値は違う。出力の数字と英字は 16 進法で、二桁が一バイトを表す。</p>
</details>

## 人に説明するときの要点

文章を一行直しただけで全行に差分が出るなら、まず改行形式を比較する。文字化けした状態で保存し直す前に原本を保つ。

参考資料（2026年12月16日確認）　[Unicode・UTF-8](https://www.unicode.org/faq/utf_bom.html)
