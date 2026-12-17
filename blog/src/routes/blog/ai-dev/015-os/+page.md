---
title: 'ゼロから学ぶAI開発環境 (15) Windows が引き受ける仕事'
date: '2026-12-16'
summary: アプリ・OS・機器の役割を切り分けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、アプリ・OS・機器の役割を切り分けられる。

OS は Operating System の略。複数のアプリが同じ CPU やディスクを使えるよう調整し、ファイルの読み書きなど共通の操作を提供する。ブログの原稿を開く場面では、エディターが場所を指定し、Windows がアクセス権を確認して記憶装置との間を取り持つ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["アプリ","原稿を開きたいと要求"],["Windows","場所と権限を確認"],["機器","要求されたデータを読み出す"]]} caption="図 15　Windows が引き受ける仕事" />

## 考えてみよう

メモ帳で自分の短い文を開く。文字を変えて保存せずに閉じ、元の文を開き直す。画面と保存内容が違うのはなぜか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>編集はアプリの作業領域でもできる。保存の処理が行われるまでは元のファイルが変わらない。自動保存の有無も確かめてから結果を解釈する。</p>
</details>

## 仕事で使うときの注意点

読み込みに失敗したときは、アプリ名、保存場所、権限の表示を残す。OS の再設定を先に行うと元の条件が失われる。

参考資料（2026年12月16日確認）　[Microsoft・プロセスとスレッド](https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads)
