---
title: 'ゼロから学ぶAI開発環境 (11) CPU のコア数と仕事の順序'
date: '2027-01-14'
summary: 一人分の応答時間と同時に処理できる件数を区別できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第2章　コンピューターの内部構造](/ai-guide#chapter-2)

**この回が終わると**、一人分の応答時間と同時に処理できる件数を区別できる。

CPU は Central Processing Unit、中央処理装置だ。メモリから命令を読み、意味を解釈し、計算や読み書きを行う。命令を実行する中心部分をコアという。OS から見える実行の単位が論理プロセッサで、物理コアと数が一致しない機種もある。

## 順番に確かめること

<Diagram kind="flow" rows={[["原稿を読む","読み取り完了を待つ"],["単語を数える","文ごとに分けて集計できる"],["件数を合算","各集計の完了が必要"]]} caption="図 11　CPU のコア数と仕事の順序" />

## 自分の環境に当てはめる

タスクマネージャーの「パフォーマンス」で CPU を選び、コアと論理プロセッサの値を別々に記録する。28 と表示されれば一つの処理は 28 倍速いか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>この PC で Node.js から見える論理プロセッサは 28。前の結果を次に使う部分は順番を守る必要がある。同時に処理できる作業の割合と待ち時間を測らないと倍率は分からない。</p>
</details>

## 人に説明するときの要点

一件の完了秒数と、十分間に処理できた件数を別の列にする。利用者の待ち時間を改善したいのか、全体の処理量を増やしたいのかを先に決める。

参考資料（2026年12月16日確認）　[Node.js・OS の情報](https://nodejs.org/api/os.html)、[Microsoft・プロセスとスレッド](https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads)
