---
title: 'ゼロから学ぶAI開発環境 (32) cmd と PowerShell の環境変数を読む'
date: '2026-12-16'
summary: 二つのシェルの表記を見分けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、二つのシェルの表記を見分けられる。

環境変数は、動いているプログラムが名前で参照できる設定値だ。同じ Windows のフォルダを調べる場合でも、cmd.exe と PowerShell では名前の囲み方が違う。下の例は一行目だけを cmd、二行目だけを PowerShell に入力する。

## 順番に確かめること

<Diagram kind="flow" rows={[["調べる名前","SystemRoot"],["シェルが展開","変数を値に置き換える"],["画面に表示","Windows の保存場所"]]} caption="図 32　cmd と PowerShell の環境変数を読む" />

## 実習と読み方

一行目を PowerShell で実行したらパーセント記号を含む文字が見えた。保存場所がないという意味か。

```text
echo %SystemRoot%
$env:SystemRoot
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>異なるシェル向けの書式を使ったため、期待した変数展開が行われなかった可能性がある。二行目は環境を表す env: を通して値を読む。</p>
</details>

## 人に説明するときの要点

二種類の説明を一つの実行ブロックにまとめるときは各行の実行先を明記する。運用手順では片方に統一すると間違いが減る。

参考資料（2026年12月16日確認）　[PowerShell の基本概念](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_powershell_exe)、[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)
