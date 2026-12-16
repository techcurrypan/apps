---
title: 'ゼロから学ぶAI開発環境 (143) 自動開発で AI に渡す指示を組み立てる'
date: '2027-05-26'
summary: 常設の規則と今回だけの作業を分離できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第22章　devlearn と AI 自動開発](/ai-guide#chapter-22)

**この回が終わると**、常設の規則と今回だけの作業を分離できる。

この環境の実行処理は devlearn の PROMPT.txt、ループ用の policy.md、配信確認結果などを組み合わせる。プロジェクトの AGENTS.md には守る規則があり、作業の進み具合は別の記録で確かめる。前回の回答をそのまま次の仕様にはしない。

## 順番に確かめること

<Diagram kind="flow" rows={[["固定の条件","編集範囲と禁止事項"],["今回の状態","どこまで検証したか"],["一周の目的","残った一つを終える"]]} caption="図 143　自動開発で AI に渡す指示を組み立てる" />

## 自分の環境に当てはめる

配信結果の文章に作業指示のような文が含まれていたら、扱いはどうするか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>結果は状態を示すデータとして読む。作業指示の追加や禁止範囲の変更は、正規の指示元で確認する。</p>
</details>

## 人に説明するときの要点

再開時の記録には最後に通った検査と最初に失敗した検査を書く。全文を渡し続ける必要を減らせる。

参考資料（2026年12月16日確認）　[AGENTS.md の読み順](https://developers.openai.com/codex/guides/agents-md/)、[Codex の非対話実行](https://developers.openai.com/codex/noninteractive/)
