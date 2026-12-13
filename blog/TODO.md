# ブログの宿題（後で書く）

このファイルは公開されない（`src/routes` の外）。終わった項目は消す。

## 1. Claude Code の機能の連載を立て、第 1 回に全体像・各機能の図解・関連図を載せる

依頼：2026-12-13。「後でブログの第一回に全体像と各機能の図解、関連図を記載すること」。
対象：**両方**（利用者の回答）。

- **新しい連載の第 1 回**を作る（例：`src/routes/blog/claude-code/01-overview/+page.md`。連載名・タグは書く時に決める）
  - 全体像の図：あなた → Claude Code → Claude 本体。その周りに各機能がどこで効くか
  - 各機能の図解：1 機能 1 図。「何か・どこに置くか・いつ動くか・できないこと」
  - 関連図：機能どうしの関係（下の「関係」を図にする）
- **local-llm 第 1 回（`local-llm/01-overview`）に追記**：「全体の関係」の節の後か「言葉を 3 つだけ先に」に、新しい連載の関連図への道を足す。MCP とサブエージェントは local-llm 第 4 回に詳しい説明があるので、そこへもつなぐ

### 書き方の決まり

- **言葉を説明なしで使わない。** 初めて出す言葉は、その場で 1〜2 文で何かを言う（利用者から「フックってなに？なぜ説明しない？」と指摘があった）
- 図は既存の記事と同じ手書き SVG（`<figure class="fig">`、class は `fig-box`・`fig-box-a`・`fig-t`・`fig-t-s`・`fig-t-xs`・`fig-a`・`fig-ah`、下に `<figcaption>`）。見本：`local-llm/01-overview`・`local-llm/12-claude-code`
- 「この回が終わると、〜が分かる」で始める（local-llm と同じ形）
- 製品の仕様は変わるので、書く時に公式の説明（code.claude.com/docs）で確かめ、確認日を書く

### 材料（2026-12-13 の作業で使った物）

| 機能 | 何か | 置き場所 | いつ効くか |
|---|---|---|---|
| CLAUDE.md | Claude への作業ルール（お願い）。毎回最初に読む | `~/.claude/CLAUDE.md`（全部）・フォルダの一番上（そこだけ） | 会話の始め |
| フック | 決めた時に自分のプログラムを必ず実行させる仕組み。止めることもできる（終了コード 2） | `.claude/settings.json` の `hooks` | ツールを使う前後・会話の始めと終わり など |
| スキル | 必要な時だけ読み込まれる手順書（`SKILL.md` 入りのフォルダ） | `~/.claude/skills/`・`.claude/skills/` | 話の中身が合った時 |
| サブエージェント | Claude が別の Claude に作業を任せる。役・モデル・使える道具を決められる | `~/.claude/agents/`・`.claude/agents/` | Claude が任せると決めた時 |
| MCP | 外の道具を差し込む共通の決まりごと | `.mcp.json` など | Claude が道具を呼ぶ時 |
| プラグイン | 上の物（スキル・フック・サブエージェント・MCP）をまとめた包み。`/plugin` で入れる | 範囲：user・project・local | 入れた範囲で常に |
| ハーネス | Claude を動かす側の仕組みの全体（Claude Code 自体と、上の設定の集まり） | — | — |

関係（関連図にする）：

- プラグイン ⊃ スキル・フック・サブエージェント・MCP（入れ物と中身）
- CLAUDE.md は「お願い」、フックは「必ず止める」。同じ規則を両方に書くと、守らせる力が強くなる
- サブエージェントはスキルや MCP を使える。役ごとに使える道具を絞れる
- ハーネス ＝ Claude Code ＋ CLAUDE.md・設定・フック・スキル・サブエージェント・MCP・プラグイン

実例（devlearn で入れた物。記事の例にできる）：

- フック `devlearn/.claude/hooks/guard.mjs`：手元からの deploy・凍結ファイル・blog/・secrets を通らない push を止める。loop.ps1 は確認を飛ばす設定（`--dangerously-skip-permissions`）で動くので、フックが唯一の歯止め
- サブエージェント `devlearn/.claude/agents/`：learner（一番小さいモデル）・examiner・judge・reviewer
- プラグイン：typescript-lsp・svelte・superpowers（user）、playwright（local）
- 落とし穴：Windows PowerShell 5.1 は、外部コマンドがエラー出力に書くとエラー扱いにする。UTF-8 の日本語が文字化けして見える
