---
title: 'ゼロから学ぶAI開発環境 (144) テスト合格と教材としての合格'
date: '2027-05-27'
summary: 自動検査、採点、査読の不足を見つけられる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第22章　devlearn と AI 自動開発](/ai-guide#chapter-22)

**この回が終わると**、自動検査、採点、査読の不足を見つけられる。

プログラムが正しく実行できても、問題文が曖昧なら教材として困る。devlearn では型検査、コード規則、テスト、教材の整合、固定物の確認などに加え、役割ごとの判定条件を持つ。人に読ませる文章と機械が採点する値は別の角度から検査する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["動作","正解と誤答をそれぞれ入力"],["採点","結果と理由を照合"],["査読","別解や曖昧な表現を点検"]]} caption="図 144　テスト合格と教材としての合格" />

## 考えてみよう

「容量は何 GB か」としか書かず、換算基準が採点側にしかない。自動テストは全て通った。公開に進めるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>単位や丸め方を明記し、正当な別解を確認する。指定されたモデルの評価が未実施なら、代替の結果だけで完了にしない。</p>
</details>

## 仕事で使うときの注意点

検査ごとに対象、担当、結果、未実施理由を分ける。実行可能な検査に合格しても、欠けた検査は残る。

参考資料（2026年12月16日確認）　[Playwright](https://playwright.dev/docs/intro)、[OpenAI・評価設計](https://platform.openai.com/docs/guides/evaluation-best-practices)
