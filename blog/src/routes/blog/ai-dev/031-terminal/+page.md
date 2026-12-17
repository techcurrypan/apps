---
title: 'ゼロから学ぶAI開発環境 (31) ターミナルとシェルの違い'
date: '2026-12-16'
summary: 同じ黒い窓で異なる命令が動く理由を話せる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第5章　コマンドとプログラムの実行](/ai-guide#chapter-5)

**この回が終わると**、同じ黒い窓で異なる命令が動く理由を話せる。

GUI はボタンなどを操作する画面、CLI は命令を文字で伝える入口だ。文字を中心にした画面を CUI と呼ぶこともある。Windows Terminal は文字を表示してキー入力を受け取るアプリ。入力を解釈するシェルには PowerShell や cmd.exe がある。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["端末","キー入力を受け取る"],["シェル","命令を解釈する"],["プログラム","処理結果を端末へ返す"]]} caption="図 31　ターミナルとシェルの違い" />

## 同僚からの質問

Windows Terminal のタブに PowerShell とコマンドプロンプトがある。同じアプリで二つの書き方が必要なのはなぜか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>タブの内側で入力を解釈する相手が違う。Codex を起動した後はさらに入力先が変わり、自然文で開発作業を頼める。</p>
</details>

## 設計メモに残すこと

操作例には窓の色よりも、どのシェルを使うか、起動前か起動後かを書く。入力先の勘違いを減らせる。

参考資料（2026年12月16日確認）　[Windows Terminal](https://learn.microsoft.com/ja-jp/windows/terminal/)
