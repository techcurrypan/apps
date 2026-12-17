---
title: 'ゼロから学ぶAI開発環境 (34) 標準入力・標準出力・標準エラー出力'
date: '2026-12-16'
summary: 対話しないコマンドが返事を待つ理由を説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、対話しないコマンドが返事を待つ理由を説明できる。

プログラムには標準入力という受け口、標準出力という通常の返答先、標準エラー出力という診断先がある。同じ端末に表示されても、別のプログラムへ渡すときに区別できる。フックは特定の出来事で呼ばれる処理で、呼び出し元からの入力を待つものもある。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["呼び出し元","イベントのデータを送る"],["フック","標準入力から読む"],["呼び出し元","標準出力の返答を読む"]]} caption="図 34　標準入力・標準出力・標準エラー出力" />

## 同僚からの質問

入力を待つフックを単独で起動したら、何も表示されない。直ちに故障だと判断できるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>できない。人が直接使う命令か、自動処理からデータを受ける命令か確認する。手で始めた待機をやめるなら、その端末で Ctrl+C を使う。</p>
</details>

## 設計メモに残すこと

機械が読む返答に説明の文章を混ぜると解析が失敗し得る。実行記録を分ければ調査もしやすい。

参考資料（2026年12月16日確認）　[PowerShell・パイプライン](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_pipelines)、[Codex フック](https://developers.openai.com/codex/hooks/)
