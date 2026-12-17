---
title: 'Claude Code から Codex へ (3) 道具をつなぎ、フックの働きを確かめる'
date: '2026-12-15'
summary: Superpowers はどこから来たのか。プラグインの一覧とフックの実行内容を確認し、RTK を短い入力で試す。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

**この回が終わると**、Codex に何が入っているかを調べ、起動時の `Hooks need review` で、実行を許可するか自分で判断できる。

## 1. 「入れた覚えがない」から始める

Claude Code で使っていた Superpowers が、Codex にも見えている。これだけで Claude の設定が引き継がれたとは判断できない。同名の道具でも、まず Codex 側の登録と提供元を調べる。

```powershell
codex plugin list
codex mcp list
```

Codex の入力欄では `/plugins` で拡張機能を、`/mcp` で接続先を確認する。追加する場合はプラグインの詳細を開き、提供元と同梱される機能を読んでからインストールする。再起動後に一覧を開き直そう。

<Diagram kind="map" title="記事を一つ直すとき、何が働くか" rows={[[ "スキル", "直す前に何を調べるか、手順を読む" ],[ "MCP", "コードの索引など、外の道具に問い合わせる" ],[ "フック", "決まったタイミングでコマンドを実行する" ]]} caption="プラグインはこうした機能をまとめて配る仕組み。個人の設定で別に追加したフックもある。" />

今回は調査やテスト設計に Superpowers、設計案の比較に pstack、余分な作り込みの点検に Ponytail を選んだ。ブログの画面なら Taste Skill と Svelte の手順を使い、最後に Playwright でブラウザを操作して確かめる。全部を毎回呼ぶ必要はない。外部に差分を送るレビューは、送信範囲と料金を確認できるまで保留にした。

## 2. 起動時の二つのフックを見分ける

`Hooks need review` が出たら、まず **Review hooks** を選ぶ。フックは許可すると、Codex の操作を制限する環境（サンドボックス）の外でも動き得る。判断できなければ **Continue without trusting** で、そのフックを動かさずに続けられる。

<Diagram kind="flow" title="「変更点を調べて」と送ってから" rows={[["依頼を送信（UserPromptSubmit）","CodeGraph が調査の手順を補う"],["Codex がコマンドを選ぶ","変更点を調べるために git status を選択"],["実行直前（PreToolUse）","RTK が rtk git status への変更を提案"],["実行後","Codex が結果を読み、変更点を説明する"]]} caption="手元の例。依頼を送るたびに起きるイベントと、特定のツールを使う直前に起きるイベントは別だ。" />

`/hooks` から各項目を開く。今回はどちらも `~/.codex/hooks.json` の登録だった。`Source` は設定の出所、`Command` は実行内容、`Matcher` は対象を絞る条件だ。

- **UserPromptSubmit** では `codegraph.cmd prompt-hook` が動く。索引のあるプロジェクトでコード調査の手順を補うか確認する。
- **PreToolUse** では `rtk hook codex` が動く。対象が Bash で、対応するコマンドの書き換えを提案するか確認する。

```powershell
Get-Command rtk, codegraph.cmd | Select-Object Name, Source
Get-Content -LiteralPath "$HOME\.codex\hooks.json"
```

表示された実行ファイルと設定を照合し、意図したものだけを個別に許可する。変更後に再び確認が出たら、前と同じ名前でも内容を読み直す。`Trusted` は許可済みという意味で、動作確認はまだだ。

## 3. RTK が止まって見えた理由

RTK は、コマンドの出力から重複などを減らす道具だ。手元では実行内容が `rtk hook claude` のままだった。まず、Codex 用の初期設定で何が変わるかだけを見る。

```powershell
rtk init -g --codex --dry-run
```

`Nothing written` ならまだ何も変わっていない。新規設定なら変更予定を読んでから `rtk init -g --codex` を実行する。今回は既存の登録を重ねないよう、設定を控えてから該当するコマンドだけを `rtk hook codex` に直し、Codex を開き直した。

ここで `rtk hook codex` とだけ入力したら、プロンプトが戻らなかった。フックは Codex から届くデータを標準入力で待っている。手で起動した分は Ctrl+C で抜け、次はデータも一緒に送る。

```powershell
'{"hook_event_name":"PreToolUse","permission_mode":"default","tool_name":"Bash","tool_input":{"command":"git status"}}' | rtk hook codex
```

返ってきた `updatedInput.command` に `rtk` が付いていれば、書き換えの提案まで確認できた。実行の成否は別に見る。今回は制限された環境で実行が止まった例もあった。普段の作業フォルダで次の二つを比べると、何が省かれるか分かる。

```powershell
git status
rtk git status
```

短くなったのは、この道具が処理した出力だけだ。次は[長い仕事を PC 内で処理する仕組み](/blog/claude-to-codex/04-local)をつなぐ。

公式資料（2026年12月15日確認）　[プラグイン](https://developers.openai.com/codex/plugins/)・[MCP](https://developers.openai.com/codex/mcp/)・[フック](https://developers.openai.com/codex/hooks/)・[RTK の Codex 連携](https://github.com/rtk-ai/rtk/blob/develop/hooks/codex/README.md)
