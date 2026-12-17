---
title: 'ゼロから学ぶAI開発環境 (33) コマンドのどこまでが名前か'
date: '2026-12-16'
summary: 引数、オプション、終了コードを読み取れる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、引数、オプション、終了コードを読み取れる。

codex --version と書くと、codex が実行する名前、残りはプログラムに渡す引数。動き方を選ぶ指定をオプションという。多くの外部プログラムは終了時に数値を返し、0 を正常終了とする。具体的な意味はツールの決まりに従う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["呼び出し","codex を探す"],["引数","版を表示するよう指定"],["終了","値と表示内容を確認"]]} caption="図 33　コマンドのどこまでが名前か" />

## 実習と読み方

PowerShell で二行を順番に実行する。数字の前に出た版の文字列と最後の数字は何を表すか。

```powershell
codex --version
$LASTEXITCODE
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>文字列は導入されたツールの版。$LASTEXITCODE は最後に実行した外部プログラムの終了コードだ。起動自体に失敗した場合は以前の値が残ることがあるため、最初のエラーも見る。</p>
</details>

## 仕事で使うときの注意点

自動処理では終了コードと業務上の達成条件を分ける。版を表示できてもログインや記事更新は確認できない。

参考資料（2026年12月16日確認）　[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)、[Codex CLI のコマンド](https://developers.openai.com/codex/cli/reference/)
