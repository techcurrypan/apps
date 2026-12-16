---
title: 'ゼロから学ぶAI開発環境 (46) 機械学習と深層学習を小さな例で比べる'
date: '2027-02-18'
summary: 正解付きの練習と未知の例による確認を分けられる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第3部・第7章　AI とは何か](/ai-guide#chapter-7)

**この回が終わると**、正解付きの練習と未知の例による確認を分けられる。

迷惑メールの例に正解の印を付け、予測が外れた度合いに応じて内部の数値を調整する。これが教師あり学習の一例だ。複数段の計算を重ねたニューラルネットワークを学習に使う方法を深層学習と呼ぶ。機械学習のすべてが深層学習というわけではない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["学習用","正解を使って調整"],["検証用","設定候補を比較"],["テスト用","最後まで取り置いた例で測る"]]} caption="図 46　機械学習と深層学習を小さな例で比べる" />

## 同僚からの質問

同じメールの転送コピーを学習用とテスト用に分けると何が起きるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>内容をほぼ知った状態で試すため、新しい表現への対応力を高く見積もりやすい。重複をまとめた上で分け直す。</p>
</details>

## 設計メモに残すこと

結果を報告するときは、どの期間のどの種類のデータを除外したかを併記する。

参考資料（2026年12月16日確認）　[Google・ニューラルネットワーク](https://developers.google.com/machine-learning/crash-course/neural-networks)、[Google・機械学習入門](https://developers.google.com/machine-learning/intro-to-ml)
