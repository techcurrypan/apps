---
title: 'Claude Code から Codex へ (1) 移行前と移行後を見比べる'
date: '2026-12-15'
summary: Claude Code で使っていた開発環境のどこが変わるか。指示を出す AI、PC に残すもの、利用枠の関係を図で見る。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

**この回が終わると**、Claude Code から Codex に移るとき、何を入れ替え、何をそのまま使えるかが分かる。

「このブログの続きを書いて」と頼む。これまでは Claude Code が記事を探し、書き方の決まりを読み、ファイルを編集していた。今度は同じフォルダを Codex で開いて、同じことを頼みたい。別の場所にブログを作り直す必要はあるだろうか。

## 同じ頼みごとを、移行前と移行後で追う

手元で動く開発ツールと、そのツールを通して判断する AI を分けて見る。ここでいう **Codex CLI** は、ターミナルに文字を打って使う開発ツール。ChatGPT のアカウントでログインして使った。図の点線は自分の PC を表す。

<Diagram kind="compare" caption="上からクラウドのAI、PCの開発ツール、手元で動くAI。移行後に変わったところを青くした。モデル名は今回の例。" />

いちばん下の Strata は、自分の PC で言語モデルを動かすソフトだ。このように手元で動かすモデルを **ローカル LLM** と呼ぶ。両者の間にある **MCP** は、開発ツールから別のプログラムに作業を頼むための共通の取り決めだ。

例えば、長いログからエラーを探すときはこうなる。

<Diagram kind="flow" title="3,000 行のログからエラーを探す流れ" rows={[["Codex","調べたいエラーとログの場所を指定","調査の依頼"],["PC 内の MCP サーバー","指定されたログを読み込む","ログ 3,000 行"],["ローカル LLM","エラーに関係する行を絞り込む","原因の候補と行番号"],["Codex","該当行を確かめて修正箇所を決める"]]} caption="ログの全文を読むのは PC 内のモデル。Codex には MCP を通じて原因の候補と行番号だけを返す。" />

ローカル LLM をまだ持っていなくても、第 3 回までは進められる。手元の AI を一から用意したい場合は、先に[ローカルLLMを作る 第1回](/blog/local-llm/01-overview)を読んでほしい。

## 引っ越しの荷物を三つに分ける

<Diagram kind="map" rows={[[ "そのまま使う", "記事、ソースコード、Git の履歴、テスト" ],[ "書き直す", "作業規則、ツールの登録、起動コマンド" ],[ "別に保管する", "Claude の会話履歴、固有の設定、元の実行手順" ]]} caption="まず元の環境を残す。新しい環境で一つずつ確かめれば、失敗した場所を特定しやすい。" />

| したいこと           | Claude Code       | Codex での入口        |
| -------------------- | ----------------- | --------------------- |
| 同じ場所で起動       | `claude`          | `codex`               |
| 毎回守る決まりを書く | `CLAUDE.md`       | `AGENTS.md`           |
| 外部の道具を確認     | `claude mcp list` | `codex mcp list`      |
| 前の作業を再開       | `claude -c`       | `codex resume --last` |

最後の行が落とし穴だった。`codex resume --last` が再開するのは Codex 側の会話だ。Claude で何を決めたかは、別に引き継ぐ必要がある。

## 月額の範囲で使いたい

この PC では ChatGPT Plus でログインした。API キーを使って開発者向けの API に課金する方式とは、利用状況を確認する場所が違う。

1. PowerShell で `codex login status` を実行し、ChatGPT でログインしていることを確認する。
2. アプリの使用量と請求の画面で、残りの利用枠、追加クレジットの残高、自動購入の設定を別々に見る。
3. 月額の範囲にとどめるなら、自動購入をオフにし、上限に達したら回復を待つ。残高がゼロでも自動購入がオフとは限らない。

外部のサービスを追加する場合は、そちらの契約も確認する。ローカル LLM の計算には PC の電力が要る。結果をクラウドの AI に読ませた分は、その AI の入力になる。

## 全 5 回の進め方

1. **移行前と移行後を見比べる**（このページ）
2. [Windows で起動し、作業規則を移す](/blog/claude-to-codex/02-setup)
3. [道具をつなぎ、フックの働きを確かめる](/blog/claude-to-codex/03-tools)
4. [GPU は 1 枚、使うモデルは 3 つ](/blog/claude-to-codex/04-local)
5. [自動開発で、AI に渡す量を減らす](/blog/claude-to-codex/05-loop)

公式資料（2026年12月15日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)・[利用枠の仕組み](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-usage-limits)・[クレジットの扱い](https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans)
