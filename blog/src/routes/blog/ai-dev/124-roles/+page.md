---
title: 'ゼロから学ぶAI開発環境 (124) 指示役・実装役・検証役を分ける'
date: '2026-12-16'
summary: 成果物と責任を役割ごとに定義できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第19章　複数の AI による役割分担](/ai-guide#chapter-19)

**この回が終わると**、成果物と責任を役割ごとに定義できる。

指示役が目的と合否条件を決め、実装役が案を作る。検証役は元の条件で試す。この環境ではローカルモデルから返るコードは下書きであり、採用と編集は Codex が行う。独立レビューでは実装者の説明だけに依存しない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["指示","0 を有効な番号として扱う"],["実装","関数の変更案を作る"],["検証","0 と欠損と通常値を試す"]]} caption="図 124　指示役・実装役・検証役を分ける" />

## 同僚からの質問

実装担当が自分の案を読み直したら独立レビューになるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>自己点検として役立つが独立した確認とは区別する。別の担当に元の条件と差分を渡し、失敗例を探してもらう。</p>
</details>

## 設計メモに残すこと

責任表には承認者まで書く。レビューが終わったことと、本番へ送ってよいことは別の判断だ。

参考資料（2026年12月16日確認）　[Codex のサブエージェント](https://developers.openai.com/codex/subagents/)、[OpenAI・評価設計](https://platform.openai.com/docs/guides/evaluation-best-practices)
