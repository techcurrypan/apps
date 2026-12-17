---
title: 'ゼロから学ぶAI開発環境 (100) 会話の再開とプロジェクトの記憶'
date: '2026-12-16'
summary: 引き継ぎに必要な情報を四つに絞れる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、引き継ぎに必要な情報を四つに絞れる。

セッションは一連のやり取りを扱う単位。履歴は以前の記録で、今回のモデルが参照できるコンテキストと常に同じではない。会話が長いと以前の詳細が要約される場合がある。繰り返す規則はファイルに残す。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["決定","何を変えるか"],["現状","変更箇所と検査結果"],["引き継ぎ","残件と次の一手"]]} caption="図 100　会話の再開とプロジェクトの記憶" />

## 実習と読み方

直前の会話を再開しても、別の人が原稿を書き換えていたら何を優先するか。

```powershell
codex resume --last
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>現在のファイルと最新の指示を確認する。引き継ぎには目的、変更済みの場所、未解決点、次の検査を書く。下の例は Codex の会話を再開するためのものだ。</p>
</details>

## 設計メモに残すこと

履歴を丸ごと貼らず、必要な決定事項と根拠を残す。Claude の履歴はこの命令だけでは移らない。

参考資料（2026年12月16日確認）　[Codex CLI のコマンド](https://developers.openai.com/codex/cli/reference/)、[AGENTS.md の読み順](https://developers.openai.com/codex/guides/agents-md/)
