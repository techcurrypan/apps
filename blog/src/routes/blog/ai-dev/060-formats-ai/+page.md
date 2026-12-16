---
title: 'ゼロから学ぶAI開発環境 (60) GGUF と Safetensors を見分ける'
date: '2027-03-04'
summary: ファイルを選ぶ前に読み込み側の対応を確認できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第9章　モデルの性能と必要な機器](/ai-guide#chapter-9)

**この回が終わると**、ファイルを選ぶ前に読み込み側の対応を確認できる。

GGUF はモデルの情報と数値の配列を格納できる形式。Safetensors は数値を多次元に並べたテンソルの保存形式で、モデルの構成や語彙表を別ファイルで配る場合もある。この PC の Inkling は .strata のデータを使う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["配布元","モデル名と版を確認"],["形式","本体と必要な付属品を確認"],["実行側","方式と分割形式に対応するか確認"]]} caption="図 60　GGUF と Safetensors を見分ける" />

## 考えてみよう

ファイル名の末尾が 00001-of-00002.gguf だった。一つ目だけを移せば足りるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>二分割の一部である可能性が高い。配布元の一覧と設定で二つ目の参照も確認する。拡張子の書き換えで形式は変換されない。</p>
</details>

## 仕事で使うときの注意点

台帳にはモデル名、配布元、分割数、容量、形式、利用条件を残す。別製品へ移行できるかを事前に判断しやすい。

参考資料（2026年12月16日確認）　[Hugging Face・GGUF](https://huggingface.co/docs/hub/gguf)、[Safetensors](https://huggingface.co/docs/safetensors/index)
