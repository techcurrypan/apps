---
title: 'ゼロから学ぶAI開発環境 (120) Hooks need review が出たときの読み方'
date: '2026-12-16'
summary: どの出来事で何を実行するかを確認できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第18章　プラグイン・スキル・フック](/ai-guide#chapter-18)

**この回が終わると**、どの出来事で何を実行するかを確認できる。

フックは、依頼の送信や道具の実行前といった出来事をきっかけに動く処理。手元では UserPromptSubmit と PreToolUse が別の役割を持つ。設定変更によって再確認が必要になることもある。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["表示","Review hooks で個別に確認"],["詳細","出所と対象とコマンドを照合"],["判断","内容を理解した項目だけを許可"]]} caption="図 120　Hooks need review が出たときの読み方" />

## 考えてみよう

Trusted と表示された。意図した命令が実際に実行された証拠だろうか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>信頼状態を示すだけだ。対象条件が一致しているかと動作結果は別に調べる。内容が分からなければ信頼せずに続け、提供元を確認する。</p>
</details>

## 仕事で使うときの注意点

許可した処理がサンドボックスの外で動く場合もある。更新前後の差分と承認した理由を残す。

参考資料（2026年12月16日確認）　[Codex フック](https://developers.openai.com/codex/hooks/)
