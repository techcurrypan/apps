---
title: 'ゼロから学ぶAI開発環境 (57) 35B はファイルの大きさか'
date: '2026-12-16'
summary: 総パラメータ数から重みの容量を概算できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第9章　モデルの性能と必要な機器](/ai-guide#chapter-9)

**この回が終わると**、総パラメータ数から重みの容量を概算できる。

モデル名の B は billion、十億を表すことがある。パラメータは学習で決まる重みなどの数値。Qwen4-35B-A3B のように、全体の規模と一回の計算で主に使う規模を分けて示すモデルがある。使う部品を選ぶ方式でも、全体の保存場所が不要になるわけではない。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["仮に 350 億個","一つを 4 ビットとする"],["総ビット数","1,400 億ビット"],["バイトへ変換","8 で割って約 17.5 GB"]]} caption="図 57　35B はファイルの大きさか" />

## 考えてみよう

同じ個数を 16 ビットで表すと何 GB か。実際の配布物のサイズも必ずこの値か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>単純計算では 70 GB。混合精度、量子化用の補助情報、形式の管理情報などで変わるので、実際のファイルを確認する。</p>
</details>

## 仕事で使うときの注意点

保存容量の概算と GPU の必要量を一つにまとめない。どの部分を CPU 側に置けるかも調べる。

参考資料（2026年12月16日確認）　[Qwen4 モデルカード](https://huggingface.co/Qwen/Qwen4-35B-A3B)、[Hugging Face・量子化](https://huggingface.co/docs/transformers/quantization/overview)
