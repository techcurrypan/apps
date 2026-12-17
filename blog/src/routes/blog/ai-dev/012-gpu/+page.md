---
title: 'ゼロから学ぶAI開発環境 (12) GPU が文章の計算を手伝う理由'
date: '2026-12-16'
summary: 同じ計算をまとめて実行する利点と準備時間を説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第2章　コンピューターの内部構造](/ai-guide#chapter-2)

**この回が終わると**、同じ計算をまとめて実行する利点と準備時間を説明できる。

GPU は Graphics Processing Unit。画像を描くために多数の数値を扱う技術が、AI の計算にも生かされている。例えば入力の数値の並びに、いくつもの異なる重みを掛けて足す。各組の答えを別々に計算できるので、並行して進めやすい。仕事を準備する CPU と、まとめて計算を引き受ける GPU が協力する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["CPU","計算に必要なデータを準備"],["GPU","独立した掛け算と足し算を並行処理"],["結果を利用","次の処理へ数値を渡す"]]} caption="図 12　GPU が文章の計算を手伝う理由" />

## 考えてみよう

入力を 2 と 3 とする。重みが 1 と 4 の組、5 と 0 の組で、対応する数を掛けて合計しよう。どこが同時に計算できるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>一組目は 2×1＋3×4 で 14。二組目は 2×5＋3×0 で 10。二組目は 14 を待たなくてよい。一方、次の文字を決めた後にしか進めない段階もある。</p>
</details>

## 仕事で使うときの注意点

小さい計算では転送や準備の時間が支配的になる。GPU の型番だけで高速化を保証せず、普段の入力で所要時間を比べる。

参考資料（2026年12月16日確認）　[NVIDIA・CUDA プログラミングの基礎](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)、[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
