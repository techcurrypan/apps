---
title: 'ゼロから学ぶAI開発環境 (106) CLAUDE.md を引き継ぐ方法'
date: '2027-04-19'
summary: 旧ツール固有の操作を目的と手順に分けられる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第16章　設定ファイルと指示ファイル](/ai-guide#chapter-16)

**この回が終わると**、旧ツール固有の操作を目的と手順に分けられる。

Claude Code での規則には、文章の書き方のように再利用できるものと、特定の機能の呼び出し方が混在する。まず一行ずつ「守りたい条件」を書き出す。名前を全部置き換えるだけでは、元の実行条件まで再現できない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["旧指示","変更前に担当を呼ぶ"],["目的","別の視点で設計を確認"],["新手順","役割と確認資料を指定"]]} caption="図 106　CLAUDE.md を引き継ぐ方法" />

## 同僚からの質問

旧指示に「Opus で判定」と書いてある。別のモデルに置き換えたときに同じ結果としてよいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>作業の代替なら条件を決めて再検証する。モデルそのものが評価条件の試験なら別の試験になる。未実施を合格とは記録しない。</p>
</details>

## 設計メモに残すこと

移行台帳に旧規則、目的、新しい実装、検証結果、残る差異を記入する。元の記録を保持して戻れるようにする。

参考資料（2026年12月16日確認）　[Claude Code のメモリ](https://code.claude.com/docs/en/memory)、[AGENTS.md の読み順](https://developers.openai.com/codex/guides/agents-md/)
