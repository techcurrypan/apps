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
- サブエージェント `devlearn/.claude/agents/`：learner（Sonnet。初めは一番小さいモデルだったが、D-31 で変えた）・examiner・judge・reviewer
- プラグイン：typescript-lsp・svelte・superpowers（user）、playwright（local）。`/plugin` で入れる方法と、`.claude/settings.json` の `enabledPlugins` に書く方法の違いも説明する（利用者は「プラグインは /plugin で入れるのでは？」と迷った）
- `/agents` の設定画面は今の版では無くなっていた。サブエージェントの確認は「使えるサブエージェントを一覧にして」と Claude に聞く
- 落とし穴：Windows PowerShell 5.1 は、外部コマンドがエラー出力に書くとエラー扱いにする。UTF-8 の日本語が文字化けして見える

## 2. local-llm 連載を、一回でうまくいき、理解しながら進められる形に直す

依頼：2026-12-13。「今後は一回でうまくいく且つ理解しながら進められるようブログ記事をあとから修正すること」。
材料：2026-12-13 に、Inkling 2 Mini を足して Claude Code から使えるようにした作業で、実際につまずいた所（下の 2-2）。

### 2-1. 全部の回に当てはめる書き方

- **どこで打つかを、毎回はっきり書く**：PowerShell・コマンドプロンプト・Claude Code の入力欄・ブラウザ。PowerShell とコマンドプロンプトの見分け方（先頭が `PS` かどうか）も書く。VS Code の中のターミナルは避ける（理由は 2-2 の 2）
- **打つ前の確かめを置く**：その手順に要る物があるかを先に確かめるコマンドを置く（例：`Get-Command uv`、`strata launch --status`、`nvidia-smi`）。無ければどの回に戻るかを書く
- **打った後の確かめを置く**：うまくいった時に何が出るかを、実物の表示で書く。出なかった時の原因と直し方を、表にして手順のすぐ後に置く
- **言葉は初めて出た所で説明する**：PATH、窓口（ポート）、取り次ぎ役（MCP サーバ）、登録の範囲（user・project・local）、VRAM と RAM、量子化の版の名前（SQ-10・IQ3_S など）
- **数字には根拠と測った条件を付ける**：このPC（RTX 4070 SUPER 12GB・RAM 128GB）で測った値と、配布元の値を分けて書く
- **どの回にも「困ったときは」を置く**：第 17 回の形（どの画面・何を打った・何が出た、を Claude Code に見せる）を全部の回に広げる

### 2-2. 実際につまずいた所（それぞれ、記事のどこで防ぐかを決めて直す）

1. **PowerShell が `--` を消す**：`claude mcp add … -- uv run …` を PowerShell で打つと `error: unknown option '--no-project'` で止まる。第 12 回は add-json、第 17 回はコマンドプロンプトと、回ごとに逃げ方が違う。PowerShell のままでも通る `cmd /c "claude mcp add …"` に、全部の回をそろえる。エラーの実物と、なぜ起きるかも書く
2. **古いターミナルでは uv が見つからない**：VS Code の中のターミナルは、VS Code を起動した時点の PATH を引き継ぐ。uv を入れる前から開いていると `uv` が見つからず、そこから起動した Claude Code では、取り次ぎ役が全部 `Connection closed` で落ちる。直し方は 2 つ書く。(a) VS Code などを開き直す。(b) 登録に uv.exe の場所を直接書く（`%LOCALAPPDATA%\Microsoft\WinGet\Packages\astral-sh.uv_Microsoft.Winget.Source_8wekyb3d8bbwe\uv.exe`）。(b) を標準の手順にする
3. **`claude mcp list` の Connected は、場所ごとに違うことがある**：C:\Users\…で Connected でも、作業フォルダで起動した Claude Code では落ちることがある。確かめは、作業するフォルダで打つ。原因を見る手順（同じ場所で、取り次ぎ役を手で起動する）も書く
4. **取り次ぎ役の置き場所**：`H:\AI\Qwen4\mcp` に置いたため、3 つの登録が全部 Qwen4 用に見えた。Qwen4 のフォルダを消すと、ほかの登録も巻き込まれる。どのモデルにも寄らない `H:\AI\mcp` に置き、1 つのプログラムを 3 つの登録で共有する形にする（今の PC はこの形にした。`H:\AI\mcp\reregister.ps1`）
5. **取り次ぎ役の版がずれていた**：手元の `local_llm_mcp.py` は、ブログの配布版より古かった（途中で切れた返事の扱いが無い）。配布するファイルに版の番号を付け、入れ替え方を書く。配布版（`static/files/local-llm/local_llm_mcp.py`）を、`H:\AI\mcp\local_llm_mcp.py` の内容（temperature・返事の長さの上限・使用量の報告を足した版）に入れ替える
6. **考えてから答えるモデルは、返事の長さの上限が足りない**：取り次ぎ役の上限が 2048〜4096 に固定されていると、考える途中で切れて答えが出ない。`LOCAL_LLM_MAX_TOKENS` と `LOCAL_LLM_TEMPERATURE` を説明する
7. **`claude mcp list` が環境変数を見せないので、3 つが同じに見える**：違いを見るのは `claude mcp get <名前>`。`LOCAL_LLM_MAX_TOKENS` の値は `[REDACTED]`（伏せ字）と出る（名前に TOKEN を含むため）ことも書く
8. **Strata 本家の今**：本家は 0.2.19 で Inkling 2 Mini、0.2.26 で Qwen4-35B-A3B に正式に対応した。連載は Qwen4 を試作版（saatvik-viniak/Strata の qwen4-35b-a3b）で動かしている。本家に乗り換える回を足すか、第 9 回の説明を直す。本家を入れる `install.ps1` は、前に入れたモデル（約 92GB）を「移すか」と聞いてくる。`k`（そのまま）を選ぶ理由（bat と起動設定に置き場所が書き込まれている）を書く
9. **Inkling 2 Mini の回を足す**：会社（Thinking Machines Lab）、作り（26.4B・3.4B が働く・同じ層を 3 回通す）、SQ-10・SQ-15・SQ-20 の意味と選び方（このPCは品質を優先して SQ-20）、起動のコマンドと各指定の意味、窓口 8082 番、確かめ方。このPCでの実測：VRAM 10.2GB・RAM 50.1GB（ほかのアプリ込み）、1 秒に約 18 トークン（SQ-20、一部を RAM に置いて）
10. **GPU の取り合い**：Qwen4・Flash-Next は頼まれてから読み込み、相手にだけ「外して」と頼む。Inkling は起動した時点で GPU を約 10GB 取る。Inkling が動いている間は、Qwen4・Flash-Next は 8000MiB の空きが無いので断る（503）。`start-inkling.bat`（先に 8080・8081 に外してもらう）と `stop-inkling.bat` を載せる。Inkling はスタートアップに入れない理由も書く
11. **スタートアップと、ほかの GPU を使うアプリ**：前に入れた Ollama がスタートアップに残っていた（Ollama は今の仕組みと無関係で、約 23GB のモデルが C: にあった。利用者はスタートアップから外した）。Strata を動かす前に、スタートアップと GPU を使うアプリを確かめる手順を置く（`shell:startup`、nvidia-smi の読み方。Windows では各アプリの使用量が `N/A` と出る理由）
12. **窓口の番号の一覧**：8080 Qwen4・8081 Flash-Next・8082 Inkling・3000 Open WebUI を、1 つの表にして第 1 回と第 5 回に置く。Open WebUI から 8082 を使う場合の書き足しも載せる
13. **作業ルール（~/.claude/CLAUDE.md）とのぶつかり**：作業ルールは「要約は local-llm、コードは local-coder」と言う。Inkling が動いている間は、この 2 つは断られる。フォルダごとに使う取り次ぎ役を決める書き方（devlearn では local-inkling だけ）を載せる
14. **install.ps1 の動作テストが止まる**：Windows PowerShell 5.1 は、外部コマンドがエラー出力に書くと止まる（`$ErrorActionPreference = "Stop"` の時）。フックのテストのように、止める動作を試す所では `Continue` にする。日本語が文字化けして見えるのは、PowerShell の表示だけの問題であることも書く
