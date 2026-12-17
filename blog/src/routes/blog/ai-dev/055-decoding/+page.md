---
title: 'ゼロから学ぶAI開発環境 (55) 次のトークンを一つずつ選ぶ'
date: '2026-12-16'
summary: 回答が途中で途切れる原因を分けられる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第8章　LLM が文章を生成する仕組み](/ai-guide#chapter-8)

**この回が終わると**、回答が途中で途切れる原因を分けられる。

モデルが出す各候補の点数を変換すると、次に選ぶための確率分布が得られる。点数最大の候補を選ぶ方法も、分布に従って抽選する方法もある。一つ選ぶたびに入力の続きを更新し、終了の印や長さの上限などに達するまで繰り返す。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["入力","今日は"],["一つ選択","晴れ"],["続きを計算","今日は晴れ、の続き"]]} caption="図 55　次のトークンを一つずつ選ぶ" />

## 同僚からの質問

「次の三点を」と頼んだのに二点目の途中で終わった。すぐモデルを変更するべきか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>先に終了理由と出力上限を調べる。長さによる打ち切りなら依頼を分け、通信断なら接続記録を調べる。生成の終了と作業の完了は同じとは限らない。</p>
</details>

## 設計メモに残すこと

機械で読む出力は区切りや項目数を確認する。途中までの設定例を完成品として使用しない。

参考資料（2026年12月16日確認）　[Hugging Face・生成設定](https://huggingface.co/docs/transformers/main_classes/text_generation)、[Google・大規模言語モデル](https://developers.google.com/machine-learning/crash-course/llm)
