---
title: 'ゼロから学ぶAI開発環境 (35) パイプで必要な列だけ渡す'
date: '2027-02-07'
summary: 画面表示、次の処理への受け渡し、保存を区別できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、画面表示、次の処理への受け渡し、保存を区別できる。

縦棒は前の処理の結果を次へ渡すパイプだ。PowerShell のコマンド同士では、名前や数値を持つオブジェクトを渡せる。出力先をファイルなどに変更する操作はリダイレクトと呼ぶ。出力を残す必要がなければ表示だけで済む。

## 順番に確かめること

<Diagram kind="flow" rows={[["取得","Get-Process で実行中の一覧"],["並べ替え","CPU の累計時間が大きい順"],["選択","先頭の 3 件と必要な列"]]} caption="図 35　パイプで必要な列だけ渡す" />

## 実習と読み方

下の例を試す。最上位の処理は、今この瞬間に一番 CPU を使っていると言えるか。

```powershell
Get-Process | Sort-Object CPU -Descending | Select-Object -First 3 ProcessName,CPU
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>CPU 列はそれまでに費やした CPU 時間で、瞬間の使用率とは違う。長く動く処理が上位に来る場合がある。-Descending は降順、-First 3 は先頭三件だ。</p>
</details>

## 人に説明するときの要点

出力をファイルに向ける記号には上書きと追記の違いがある。既存の記録を消さないよう、保存の前に出力先を確認する。

参考資料（2026年12月16日確認）　[PowerShell・パイプライン](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_pipelines)、[PowerShell・環境変数](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_environment_variables)
