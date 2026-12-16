---
title: 'ゼロから学ぶAI開発環境 (62) 必要な RAM と VRAM を見積もる'
date: '2027-03-06'
summary: 手持ちの PC で試せる構成を選べる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第9章　モデルの性能と必要な機器](/ai-guide#chapter-9)

**この回が終わると**、手持ちの PC で試せる構成を選べる。

メモリには重みのほか、途中計算、キャッシュ、画面表示なども乗る。まず普段の使用量を記録し、モデルを一つだけ読み込み、短い質問と長い質問で最大使用量を測る。RAM に移した部分はシステム側の空きと処理時間にも影響する。

## 順番に確かめること

<Diagram kind="flow" rows={[["総量","12,282 MiB"],["待機中の例","1,916 MiB を使用"],["差し引き","約 10,366 MiB"]]} caption="図 62　必要な RAM と VRAM を見積もる" />

## 自分の環境に当てはめる

ある時点で GPU 全体の使用量が 10,935 MiB になった。追加分と残量を計算する。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>待機時から 9,019 MiB 増え、単純な残量は 1,347 MiB。別アプリの変動も含み得るため、追加分をそのままモデルのファイル容量とは呼べない。</p>
</details>

## 人に説明するときの要点

同時利用者が増える案件では、一人分の結果から必要台数を断定しない。待ち行列、最大入力、同時要求数を加えた試験を設計する。

## 第9章の提出課題

候補を二つ選び、重みだけの概算、途中計算の余裕、実測値を並べる。モデルのファイル容量だけで可否を決めなかった理由を残す。

参考資料（2026年12月16日確認）　[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)、[Hugging Face・キャッシュ](https://huggingface.co/docs/transformers/kv_cache)
