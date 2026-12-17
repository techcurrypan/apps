---
title: 'ゼロから学ぶAI開発環境 (36) codex だけで起動できる仕組み'
date: '2026-12-16'
summary: 同名のプログラムが複数ある場合に起動元を調べられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、同名のプログラムが複数ある場合に起動元を調べられる。

PATH は実行ファイルを探すフォルダの候補を持つ環境変数。PowerShell は別名や関数なども解決するため、PATH の先頭だけを調べても十分とは限らない。デスクトップ版と npm 版が共存する PC では、更新した対象と呼び出した対象を照合する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["名前","codex と入力"],["候補","Get-Command で種類と場所を確認"],["照合","意図した版が使われたか調べる"]]} caption="図 36　codex だけで起動できる仕組み" />

## 実習と読み方

下の結果が二つ以上出た。古そうな方を削除する前に確認すべきことは何か。

```powershell
Get-Command codex -All | Select-Object CommandType,Name,Source
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>CommandType は種類、Source は出所を示す。必要なアプリがどちらを参照するか確認する。設定変更前からある端末は以前の環境を引き継いでいる場合もある。</p>
</details>

## 仕事で使うときの注意点

障害報告には表示された版に加えて、解決されたファイル名も添える。共有時は個人名を含む場所を伏せる。

参考資料（2026年12月16日確認）　[PowerShell・環境変数](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_environment_variables)
