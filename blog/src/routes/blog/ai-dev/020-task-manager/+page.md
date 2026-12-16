---
title: 'ゼロから学ぶAI開発環境 (20) タスクマネージャーで待ち時間を調べる'
date: '2027-01-23'
summary: CPU・ディスク・GPU の変化を時間に沿って観察できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、CPU・ディスク・GPU の変化を時間に沿って観察できる。

Ctrl、Shift、Esc を同時に押してタスクマネージャーを開く。「プロセス」では仕事ごと、「パフォーマンス」では部品ごとに見る。使用率は一定時間にどの程度働いたか、使用量はどれだけ場所を占めているかを示す。モデルが載っていても質問がなければ計算は少ない。

## 順番に確かめること

<Diagram kind="flow" rows={[["待機時","専用メモリの基準値を記録"],["初回の質問","ディスクと専用メモリを観察"],["回答の生成","GPU の計算用グラフを見る"]]} caption="図 20　タスクマネージャーで待ち時間を調べる" />

## 自分の環境に当てはめる

一回目と二回目に同じ短い質問をする。二回目だけ速かった場合に記録すべき数値は何か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>送信から最初の文字までと、最後の文字までを分ける。初回だけディスク読み出しと使用量の増加があればロードが候補だ。3D 表示のグラフだけでは計算負荷を見落とし得る。</p>
</details>

## 人に説明するときの要点

この章の成果物は時刻入りの観測表。観測した事実と原因の仮説を別の列にし、機器更新の前に再現する。

## 第3章の提出課題

同じ仕事を二度行い、時刻・PID・最初の応答までの秒数・GPU メモリ量を記録する。待ち時間の原因を一つ挙げ、その仮説が外れる例を添える。

参考資料（2026年12月16日確認）　[Microsoft・Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)、[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
