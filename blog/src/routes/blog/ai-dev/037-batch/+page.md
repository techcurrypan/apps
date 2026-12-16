---
title: 'ゼロから学ぶAI開発環境 (37) 起動バッチを実行する前に読む'
date: '2027-02-09'
summary: 起動用ファイルの呼び出し順を追える。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、起動用ファイルの呼び出し順を追える。

複数の命令をまとめたものをバッチと呼ぶ。この PC では start-silent.vbs が cmd.exe を通して start-all.bat を非表示で起動する。その中で個別のバッチを呼び出す。非表示なのは窓であり、起動した処理の数が一つになるわけではない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["start-silent.vbs","一括起動を呼び出す"],["start-all.bat","各窓口の状態を確認"],["個別のバッチ","必要な処理を起動する"]]} caption="図 37　起動バッチを実行する前に読む" />

## 実習と読み方

H:\AI\launch に移動済みのとき、次の命令で呼び出し箇所を読む。個別バッチをさらに全て起動すべきか。

```powershell
Select-String -Path .\start-all.bat -Pattern 'call :service'
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>重複の原因になるので、まず待ち受け状況とログを確認する。Select-String は文字を探す命令で、該当バッチそのものは実行しない。</p>
</details>

## 設計メモに残すこと

手順書では通常起動の入口を一つに決め、個別起動は原因調査用と分ける。自動開発を開始する loop.ps1 は別の役割だ。

## 第5章の提出課題

自分の現在地、検索されるコマンド、バージョン、実行結果を順に記した起動手順書を作る。出力が空の場合の判断も添える。

参考資料（2026年12月16日確認）　[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)、[PowerShell の基本概念](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_powershell_exe)
