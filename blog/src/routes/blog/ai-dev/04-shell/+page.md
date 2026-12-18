---
title: 'ゼロから学ぶAI開発環境 (4) PowerShellの現在地と、バッチが起動する場所'
date: '2026-12-18'
summary: '同じバッチを別のフォルダーから呼び出し、現在地と保存場所が違うと何が起こるかを調べます。'
tags: ['ai', 'llm']
---

<script>
import Plate4 from '#lib/ai-guide/Plate4.svelte';
</script>

[全25回の学習目次](/ai-guide#part-1)

## 現在地は「どこから起動したか」で決まる

Get-Locationは、現在の作業フォルダのパスを表示するコマンドレット、つまり組み込みの小さなコマンドです。

エクスプローラーで空のフォルダを開き、アドレスバーに powershell と入力してEnterを押します。アドレスバーはフォルダを表示するだけでなくプログラムも起動する場所なので、こうして起動したPowerShellの作業フォルダは、そのフォルダになります。プロンプトに Get-Location と打つと、開いたフォルダのパスが返ってきました。現在地は起動元が決めると言う意味です。

## 空白を含むフォルダと引用符

そのPowerShellで、次の一行を打って「my test」というフォルダを作ります。

```
mkdir "my test"
```

名前を引用符で囲むのは、コマンドの後ろに続く値を引数といい、半角スペースで区切られるためです。空白を含む名前を囲まないと2つの引数に分かれてしまいます。cd "my test" で入り、Get-Location を打って、空白が残ったまま表示されることを確認します。

## check.bat をメモ帳でつくる

メモ帳を開き、次の3行だけを打ちます。

```bat
@echo off
echo %CD%
echo %~dp0
```

名前を付けて保存するとき、ファイルの種類を「すべてのファイル」にしないと拡張子が.txtになり実行できません。保存先は「my test」の内部です。

<Plate4 />

1行目は、実行したコマンドそのものの表示を止める指定です。2行目の%CD%は、そのバッチが動いているときの作業フォルダを表す変数です。3行目の%~dp0は、バッチファイル自身の場所を表し、dがドライブ、pがパスを意味します。

## 別の場所から & で呼ぶ

cd .. で親のフォルダに戻り、次のように実行します。

```
& ".\my test\check.bat"
```

PowerShellの&は、続く文字列を1つのコマンドとして実行する演算子です。パスに空白を含むとき、引用符でくくった文字列をまるごとコマンドとして渡すために必要になります。

出力は2行です。1行目は親フォルダのパス、2行目は「my test」のパスで、末尾にバックスラッシュが付きます。作業フォルダとバッチの置き場所は別々のものだと、この結果が示しています。

## 実行しているのは誰か

.batファイルを渡すと、Windowsは拡張子を見てcmd.exeを起動します。cmd.exeは古くからあるコマンド解釈プログラムで、PowerShellとは別のものです。PowerShell自身のスクリプトは拡張子が.ps1で、ダブルクリックでは実行されない設定が一般的です。echoが流し出す文字列は標準出力と呼ばれる結果の出口へ送られ、画面に表示されます。エラーは別の出口へ流れるため、正常な出力と混ざりません。

## 出典（2026年12月18日確認）

- [learn.microsoft.com 1](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_powershell_exe)
- [learn.microsoft.com 2](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_pipelines)
- [learn.microsoft.com / call](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/call)
