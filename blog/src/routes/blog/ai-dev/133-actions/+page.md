---
title: 'ゼロから学ぶAI開発環境 (133) GitHub Actions と CI/CD の読み方'
date: '2027-05-16'
summary: どの変更のどの検査が通ったかを特定できる。
tags: ['ai', 'git']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第20章　Git・GitHub・バージョン管理](/ai-guide#chapter-20)

**この回が終わると**、どの変更のどの検査が通ったかを特定できる。

継続的インテグレーション（CI）は変更をこまめに合わせ、検査して問題を見つける考え方。CD は文脈によって配信できる状態を保つことや自動配備を指す。GitHub Actions では、きっかけで動く一連の定義がワークフロー、その中の実行単位がジョブ、個々の処理がステップだ。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["イベント","指定した変更が届く"],["ジョブ","ビルドや検査を行う"],["ステップ","最初に失敗した処理を確認"]]} caption="図 133　GitHub Actions と CI/CD の読み方" />

## 同僚からの質問

昨日の検査は成功、今日の検査は待機中。今日の修正を成功と報告できるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>対象のコミットと実行記録を照合する。古い成功では今回の変更を確認できない。待機なら待機と伝える。</p>
</details>

## 設計メモに残すこと

検査成功と配信成功を別々に表示し、公開後に対象ページを確認する担当を決める。

## 第20章の提出課題

練習用の一行の変更を、手元の差分、記録、共有先、検査結果の順に追う。実際に送信しなくても各状態を説明できることを目標とする。

参考資料（2026年12月16日確認）　[GitHub Actions](https://docs.github.com/en/actions/about-github-actions/understanding-github-actions)
