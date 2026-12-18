---
title: 'ゼロから学ぶAI開発環境 (8) 正解を見つけるAIと、誤報が少ないAIを比べる'
date: '2026-12-18'
summary: '10件の校正例で、見逃しと誤報のどちらが業務上の問題になるかを考えます。'
tags: ['ai', 'llm']
---

<script>
import Plate8 from '#lib/ai-guide/Plate8.svelte';
</script>

[全25回の学習目次](/ai-guide#part-2)

## 社外送信の可否を先に確認する

WindowsでAIを使うとき、社外へデータを送ることも、社内PCでAIを動かすことも、どちらも許可が必要です。クラウド型AIは入力した文章を社外のサーバーへ送ります。書誌リストには公開前の原稿や取引先名が含まれ、社外秘に当たる場合があります。まず社内規程や情報セキュリティ担当に確認し、許可が得られない場合は、端末内だけで動く小型モデルに切り替えてください。

## 比較用の課題をつくる

比べる材料として、架空の書誌を10件用意します。Windows標準のメモ帳を開き、UTF-8という文字コードで`bibliography.txt`として保存します。UTF-8は日本語と英字の両方を正しく扱う共通の方式で、後のツールでも読みやすいからです。元のファイルは残し、作業は写しに対して行います。

1. 佐藤 健「分散キャッシュの整合性」日本システム学会論文集 12(3), 45-58, 2019.
2. A. Kumar, L. Chen, "Latency Bounds for Edge Inference," IEEE Trans. Parallel Syst. 32(7), 1602-1615, 2021.
3. 田中 裕「エッジ計算の消費電力モデル」組込みシステム研究 8(1), 12-23, 2020.
4. M. Rossi, "Fault Tolerance in Stream Processing," Journal of Cloud Computting 5(2), 88-101, 2018.
5. 鈴木一誠「時系列予報への注意機構の適用」情報処理学会研究報告 2022-ARC-211, 1-6, 2022.
6. 高橋 望「観測データ欠損の補間手法」データ工学研究 4(2), 30-41, 2023.
7. P. Dubois, "Scheduling for Heterogeneous Nodes," ACM SIGOPS Notes 57(1), 83-38, 2017.
8. 伊藤 恵「組込み向け量子化の誤差解析」組込みシステム研究 9(4), 55-66, 2021.
9. R. Nakamura, S. White, "Drift Detection in Production Models," J. Machine Learning Res. 24(118), 1-29, 2023.
10. 中山 渉「分散学習の通信量削減」日本システム学会論文集 16(1), 77-90, 2023.

実際の誤記は2件だけ仕込みます。1つ目は「Computting」で、tが2つ重複しています。2つ目は「83-38」で、開始ページが終了ページより大きくなっています。

## 正解を見つけるAIと、誤報が少ないAI

正解を見つけるAIは、4番と7番の両方を指摘します。加えて2番の略称が略されていると誤って指摘します。3件中2件が当たったので、適合率は2/3、つまり約67%です。適合率とは指摘のうち正しかった割合のことで、人間が確認する手間を見積もるために使います。見逃しは0件なので、再現率は2/2、つまり100%です。再現率とは本当の誤記のうち見つけられた割合で、取りこぼしを減らす力を表します。

誤報が少ないAIは7番だけを指摘します。指摘は1件で全て正しいので適合率は1/1ですが、4番を見逃すため再現率は1/2にとどまります。どちらを選ぶかは、修正漏れが許さない校閲なら前者、不要な確認作業が致命的なら後者という判断になります。

<Plate8 />

## 何もしない場合の正解率

正解率とは全件中当たっていた割合です。AIに何も指摘させず10件すべてを正しいと判定すると、8件は当たり、2件を外します。したがって正解率は8/10の80%です。この値は、何もせず「全部正しい」と言っても同じ80%になることを示します。正解率だけでAIを評価すると、臆病な判定でも高く見えてしまうのです。

## 出典（2026年12月18日確認）

- [www.nist.gov 1](https://www.nist.gov/itl/ai-risk-management-framework)
- [platform.openai.com 2](https://platform.openai.com/docs/guides/evaluation-best-practices)
- [developers.google.com / accuracy-precision-recall](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)
