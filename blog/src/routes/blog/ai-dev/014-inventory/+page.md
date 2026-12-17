---
title: 'ゼロから学ぶAI開発環境 (14) この PC の構成表を作る'
date: '2026-12-16'
summary: 購入時の仕様と今使える資源を分けて記録できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第2章　コンピューターの内部構造](/ai-guide#chapter-2)

**この回が終わると**、購入時の仕様と今使える資源を分けて記録できる。

今回の Windows PC では Intel Core i7-14700F、搭載 RAM は約 128 GB、GPU は NVIDIA GeForce RTX 4070 SUPER。ドライバーが報告した総量は 12,282 MiB だった。ドライバーとは OS と機器のやり取りを仲介するソフトだ。総量だけで毎回同じ空きがあるとは限らない。

## 順番に確かめること

<Diagram kind="flow" rows={[["起動直後","全体量と使用済みを記録"],["モデル選択後","回答を一つ受け取って再測定"],["解放後","元の水準に戻ったか確認"]]} caption="図 14　この PC の構成表を作る" />

## 実習と読み方

次の表示コマンドで GPU の名前、総量、使用量、空きを左から読む。総量 12,282、使用量 10,886 MiB なら残りの概算はいくつか。

```powershell
nvidia-smi --query-gpu=name,memory.total,memory.used,memory.free --format=csv
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>差は 1,396 MiB。予約領域などがある場合は空きの実測欄も見る。コマンドがない場合は Windows のタスクマネージャーで「専用 GPU メモリ」を確認し、共有分と分けて記す。</p>
</details>

## 人に説明するときの要点

構成表に測定日時、同時起動中のアプリ、モデル名、空き容量を一行で残す。機器購入の相談では最低値と通常値の両方を示す。

## 第2章の提出課題

自分の PC の構成表を作ろう。CPU、論理プロセッサ数、RAM、GPU、専用メモリの総量と空き、保存先を記入する。「搭載量」と「今使える量」の二つの列があれば、別の人でも条件を再現しやすい。

参考資料（2026年12月16日確認）　[Node.js・OS の情報](https://nodejs.org/api/os.html)、[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
