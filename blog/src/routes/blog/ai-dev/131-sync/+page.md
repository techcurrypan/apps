---
title: 'ゼロから学ぶAI開発環境 (131) add・commit・push・pull の方向'
date: '2026-12-16'
summary: 履歴を送る操作と取り込む操作を説明できる。
tags: ['ai', 'git']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第20章　Git・GitHub・バージョン管理](/ai-guide#chapter-20)

**この回が終わると**、履歴を送る操作と取り込む操作を説明できる。

add は次の記録の内容を選ぶ操作、commit は選んだ内容を手元に記録する操作。push は共有先の参照を更新し、pull は共有先の情報を取得して現在の作業へ統合する。この回は方向を確認する演習で、外部への送信は不要だ。

## 順番に確かめること

<Diagram kind="flow" rows={[["add","対象の内容を準備"],["commit","手元の履歴に記録"],["push","承認した変更を共有先へ送る"]]} caption="図 131　add・commit・push・pull の方向" />

## 自分の環境に当てはめる

pull は push の取り消しになるか。作業中にほかの人の修正が来た場合はどうするか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>取り消しにはならない。まず手元の変更を確認し、共有先の差分を把握してから統合方法を決める。同じ箇所を変えていたら調整が必要になる。</p>
</details>

## 人に説明するときの要点

共有先への送信を契機に自動配信が動くこともある。連携先まで確認してから送信の承認を取る。

参考資料（2026年12月16日確認）　[Pro Git 日本語版](https://git-scm.com/book/ja/v2)
