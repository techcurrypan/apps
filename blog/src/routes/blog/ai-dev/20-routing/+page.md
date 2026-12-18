---
title: 'ゼロから学ぶAI開発環境 (20) ローカルLLMに渡した仕事を記録から追う'
date: '2026-12-18'
summary: '自作バッチで誰に何を頼んだかを確認し、キャッシュを除いた消費量を計算します。'
tags: ['ai', 'llm']
---

<script>
import Plate20 from '#lib/ai-guide/Plate20.svelte';
</script>

[全25回の学習目次](/ai-guide#part-4)

## 役割はモデル名でなくタスク種別で決める

実機では Task 種別ごとに固定し、summary、article、diagram を Qwen4 の 8080、review を Flash-Next の 8081、code と test を Inkling の 8082 に送ります。

## GPU は1枚なので、待ちは失敗ではない

batch は並列に見えますが、GPU が1枚なら実行は直列になります。gpu.lock は実行中に置かれる取り合いの目印で、これが残っている間、次の依頼は待ちます。だから応答が遅いのは落ちた証拠ではありません。

<Plate20 />

## report $turn で仕事をたどる

`node scripts/llm.cjs report $turn` を実行します。$turn には追いたい作業のID、つまり作業ごとに振られた番号を入れます。出力には status と calls があり、どちらも report の項目であって独立したコマンドではありません。status は推論を伴う状態確認の回数です。calls は実際に文章を生成した回数です。

## 予算は出力から守り、止まるのは直接編集だけ

`node scripts/llm.cjs budget`

budgetの上限は、新規依頼ではキャッシュ済み入力を除いた新規入力と出力の合計で、10000以上で警告、20000以上で停止です。出力も4000以上で警告、8000以上で停止です。1500字を超える修正はAstraが直接編集せず、必ずバッチに投げます。上限を超えても依頼は続き、止まるのはAstraの直接編集だけです。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/cli/)
- [platform.openai.com 2](https://platform.openai.com/docs/guides/evaluation-best-practices)
