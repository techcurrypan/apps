---
title: 'ゼロから学ぶAI開発環境 (148) 一周のトークン使用量を検算する'
date: '2027-05-31'
summary: キャッシュ済みと未利用分を二重に足さずに計算できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第23章　運用・保守・改善](/ai-guide#chapter-23)

**この回が終わると**、キャッシュ済みと未利用分を二重に足さずに計算できる。

この環境では logs/devlearn に使用量をまとめた .usage.json が作られる。以前の一周の例は総入力 2,066,076、うちキャッシュ済み 1,980,544、出力 5,340 トークン。キャッシュ済みとは以前の計算を再利用したと記録された分だ。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["総入力","2,066,076"],["内数を引く","1,980,544"],["キャッシュ外","85,532"]]} caption="図 148　一周のトークン使用量を検算する" />

## 同僚からの質問

キャッシュ済みの割合が約 95.9％なら、以前の構成から費用を 95.9％減らせたか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>示しているのは入力の内訳だ。以前との比較には同程度の作業と合格条件、両方の利用記録が必要になる。出力は入力とは別に扱う。</p>
</details>

## 設計メモに残すこと

モデルの再試行、読み込み、CI 待機、担当者の手直しを合わせて見る。合格した一件当たりの負担で比較する。

参考資料（2026年12月16日確認）　[OpenAI・利用枠](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-usage-limits)、[OpenAI・評価設計](https://platform.openai.com/docs/guides/evaluation-best-practices)
