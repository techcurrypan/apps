---
title: 'ゼロから学ぶAI開発環境 (23) 依頼から障害復旧まで'
date: '2026-12-18'
summary: '同じ記事を検証していても、実行のたびに作業場所がずれると、やり直すほど状態が乱れます。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-5)

同じ記事を検証していても、実行のたびに作業場所がずれると、やり直すほど状態が乱れます。原因は依頼文の書き方より、「どの対象のどの実行か」を指す識別子の付け方にあり、記録を一つに絞れば防げます。

<LessonFigure items={["依頼から障害復旧まで","停止","最後の記録を残す","確認","変更済みの場所と失敗工程を調べる","再開判断","未完了の手順だけを特定","失敗した一周を再開する条件"]} mode="steps" />

## 対象とIDを分けて持つ

## 実行途中で拒否していた検査を前倒し

実行途中で拒否していた検査を前倒し

## gpu.lockがあるときは起動しない

実行ロックが残っている場合は前の実行が生きている可能性があり、この時点で二重起動しません。まず実行記録を確認し、実行中のプロセスIDを照合します。プロセスIDが生きていれば待機し、いなければロックが残った原因を調べてから進めます。

## 差分と再開の記録

再開時は git diff で手元の変更を確認し、前回の変更と今回の依頼が混ざっていないかを見ます。差分が混在したまま進めると、どちらの失敗か切り分けられません。障害が起きたときは、最初に失敗した検査と、その前に通った検査のSHA（コミットを特定する識別値）を記録し、再開のときはその検査から始めます。全文を渡し直す必要はなくなります。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/guides/agents-md/)
- [platform.openai.com 2](https://platform.openai.com/docs/guides/evaluation-best-practices)
- [docs.github.com 3](https://docs.github.com/en/actions/about-github-actions/understanding-github-actions)
