---
title: 'Claude Code から Codex へ (1) 同じフォルダーを開いても、会話の前提は引き継がれない'
date: '2026-12-15'
summary: 「金曜に出荷」を「金曜に届く」と変えないために、移行時に残す情報を依頼文で比べます。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

「金曜に出荷で。今日が水曜だから、あと2日ね」

Claude Codeでこの話をして、Codex（開発用のアプリ）に作業を引き継ぎます。コードやドキュメントは同じフォルダに残り、Git（変更の履歴を保存する仕組み）の記録もそのままです。ファイルの中身は失われません。

## 「金曜に出荷」をどう引き継ぐか

「前の相談どおりに納期の案内を直して」だけでは、金曜が倉庫を出る日か、お客様に届く日かを判断できません。例えば、新しい会話には次のように渡します。

> 注文案内の原稿を確認してください。金曜は出荷日です。到着日は未定なので約束しないでください。まず修正案だけを示し、ファイルはまだ変更しないでください。

「金曜にお届けします」と出たら不採用です。「金曜に出荷します」なら、確定した事実だけが残っています。

## 判断するのはモデル、計算はクラウド

アプリを乗り換えても、文章やコードを判断するのはOpusやAstraといったモデルです。どのモデルを使うかは、アプリごとに別途確認が必要です。

OpenAIのモデルはクラウド側で計算されます。入力した内容は外部へ送られるため、社外に出せない情報や秘密鍵はそのまま貼らないでください。必要なら顧客名や日付を仮の値に置き換えてから渡します。

<Diagram kind="compare" caption="上からクラウドのAI、PCの開発ツール、手元で動くAI。移行後に変わったところを青くした。モデル名は今回の例。" />

| したいこと           | Claude Code       | Codex での入口        |
| -------------------- | ----------------- | --------------------- |
| 同じ場所で起動       | `claude`          | `codex`               |
| 毎回守る決まりを書く | `CLAUDE.md`       | `AGENTS.md`           |
| 外部の道具を確認     | `claude mcp list` | `codex mcp list`      |
| 前の作業を再開       | `claude -c`       | `codex resume --last` |

最後の行が落とし穴だった。`codex resume --last` が再開するのは Codex 側の会話だ。Claude で何を決めたかは、別に引き継ぐ必要がある。

## 月額の範囲で使いたい

この PC では ChatGPT でログインした。API キーを使って開発者向けの API に課金する方式とは、利用状況を確認する場所が違う。

1. PowerShell で `codex login status` を実行し、ChatGPT でログインしていることを確認する。
2. アプリの使用量と請求の画面で、残りの利用枠、追加クレジットの残高、自動購入の設定を別々に見る。
3. 月額の範囲にとどめるなら、自動購入をオフにし、上限に達したら回復を待つ。残高がゼロでも自動購入がオフとは限らない。

外部のサービスを追加する場合は、そちらの契約も確認する。ローカル LLM の計算には PC の電力が要る。結果をクラウドの AI に読ませた分は、その AI の入力になる。

## 全 5 回の進め方

1. 同じフォルダーを開いても、会話の前提は引き継がれない
2. [WindowsでCodexを起動し、作業ルールの読み込みを確かめる](/blog/claude-to-codex/02-setup)
3. [一覧にある道具が動かないとき、どこを見るか](/blog/claude-to-codex/03-tools)
4. [GPUは1枚。3つのモデルをどう切り替えるか](/blog/claude-to-codex/04-local)
5. [自動処理が終わった。ローカルLLMは本当に働いたか](/blog/claude-to-codex/05-loop)

公式資料（2026年12月18日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)、[Claude Code のメモリ](https://code.claude.com/docs/en/memory)、[利用枠](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-usage-limits)、[クレジット](https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans)
