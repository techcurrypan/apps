---
title: 'ゼロから学ぶAI開発環境 (81) ローカル LLM に必要な部品をそろえる'
date: '2027-03-25'
summary: 不足している部品を購入前に洗い出せる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第13章　Strata とローカル LLM](/ai-guide#chapter-13)

**この回が終わると**、不足している部品を購入前に洗い出せる。

モデルを入手しただけでは会話できない。重みを読み取るソフト、対応する機器とドライバー、利用者から依頼を受ける入口が必要だ。最初は一つのモデルと一つの窓口で確かめ、動く組み合わせを記録してから追加する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["機器","空き容量と対応 GPU を確認"],["実行環境","モデル形式と対応版を照合"],["試運転","短い質問と回答を記録"]]} caption="図 81　ローカル LLM に必要な部品をそろえる" />

## 考えてみよう

Web 画面を入れる前にモデルの応答を試す利点は何か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>画面側の設定と推論側の問題を分けられる。前回の小さな質問を基準にすれば、画面追加後にも同じ入力を比較できる。</p>
</details>

## 仕事で使うときの注意点

購入条件にはモデル名だけでなく、想定する入力の長さ、必要な速度、同時に使う人数を入れる。

参考資料（2026年12月16日確認）　[Strata の実装](https://github.com/saatvik-viniak/Strata)、[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
