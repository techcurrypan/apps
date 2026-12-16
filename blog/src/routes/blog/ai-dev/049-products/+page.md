---
title: 'ゼロから学ぶAI開発環境 (49) ChatGPT・Claude・Gemini と公開モデルの関係'
date: '2027-02-21'
summary: サービス名、モデル名、動かす場所を別々に記録できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第7章　AI とは何か](/ai-guide#chapter-7)

**この回が終わると**、サービス名、モデル名、動かす場所を別々に記録できる。

ChatGPT、Claude、Gemini などの名称は会話製品を指す場面があり、モデルの系列名と重なるものもある。公開された重みを手元に置いて動かす場合は、どの版のデータをどの実行ソフトで使ったかも必要だ。公開されている範囲や利用条件はモデルごとに違う。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["入口","Open WebUI を開く"],["実行ソフト","Strata が処理を受ける"],["モデル","この例では Qwen4 を選ぶ"]]} caption="図 49　ChatGPT・Claude・Gemini と公開モデルの関係" />

## 同僚からの質問

画面を変えずに Inkling を選んだら変わるものは何か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>送信先のポートと推論に使うモデルが変わる。同じ画面であっても回答品質や必要メモリが同じとは限らない。</p>
</details>

## 設計メモに残すこと

製品選定表に、入口、提供者、モデルの版、計算場所、利用条件を分けて記録する。画面名だけで情報の送信範囲を判断しない。

## 第7章の提出課題

問い合わせの分類・返事の作成・金額の合計を別の処理に振り分け、理由を説明する。正解が一意の作業を確実に処理できる設計にする。

参考資料（2026年12月16日確認）　[Codex アプリ](https://developers.openai.com/codex/app/)、[Qwen4 モデルカード](https://huggingface.co/Qwen/Qwen4-35B-A3B)、[Inkling 2 Mini モデルカード](https://thinkingmachines.ai/model-card/inkling-2-mini/)
