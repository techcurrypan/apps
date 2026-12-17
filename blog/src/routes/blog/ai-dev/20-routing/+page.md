---
title: 'ゼロから学ぶAI開発環境 (20) 分担と予算を守る自作バッチ'
date: '2026-12-18'
summary: '同じ依頼を流すと担当モデルが変わる。役割はタスク種別とポートで固定し、予算は出力の側から止めます。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-4)

同じ依頼をバッチに流すたびに担当モデルが変わり、どの返答を採用してよいのか分からなくなることがあります。役割はモデル名ではなく、タスク種別とポートで固定すると安定します。予算は出力の側から止めます。

<LessonFigure items={["分担と予算を守る自作バッチ","分類","根拠探しか実装かを決める","選択","適任とロード状況を照合","依頼","必要な抜粋と合否条件だけ渡す","依頼を三つのモデルに振り分ける"]} mode="steps" />

## 役割はモデル名でなくタスク種別で決める

実機では Task 種別ごとに固定し、summary、article、diagram を Qwen4 の 8080、review を Flash-Next の 8081、code と test を Inkling の 8082 に送ります。ポートはローカルで起動したモデルの待ち受け先で、ここが役割の正体です。MCP の登録名（local-llm、local-coder、local-inkling）と実際のモデルの対応は、名前だけから決めつけず、短い依頼を投げて応答の速さと出力の形で確認します。Codex CLI 0.177.4 の .codex/config.toml で gpt-6.3-astra と medium を選び、AGENTS.md（リポジトリの各階層に置く指示書）にこの分担表を書きます。

## GPU は1枚なので、待ちは失敗ではない

batch は並列に見えますが、GPU が1枚なら実行は直列になります。gpu.lock は実行中に置かれる取り合いの目印で、これが残っている間、次の依頼は待ちます。だから応答が遅いのは落ちた証拠ではありません。同じ target に同じ種別の依頼は1IDとして数え、2回目は再試行です。review を2回投げたとき、2件目は新しい成果ではなく1件目を直す費用だと考えます。

## 予算は出力から守り、止まるのは直接編集だけ

budget の上限は、新規の依頼なら入力からキャッシュを引き、出力を足した合計で 10000 / 20000 です。出力が 4000 を超えると警告、8000 を超えると停止します。1500字を超える修正は Astra が直接編集せず、必ずバッチに投げる形にします。上限を超えても依頼そのものは続き、止まるのは Astra の直接編集だけです。

## 自作の hook と標準の機能を分けて信頼する

.codex/hooks.json の PreToolUse と Stop に node scripts/llm.cjs hook を繋ぐのは自作です。まず node scripts/llm.test.cjs で架空の返答を流し、hook が発火し、警告の位置が設定どおりかを確認します。テスト成功は実際の hook 有効化とは別で、ここで通ってから、ブログの check、lint、build の順に本物へ切り替え、かかった入力・出力・待ち時間を1行ずつ残します。

| 項目         | 自作バッチ          | 標準の機能           |
| ------------ | ------------------- | -------------------- |
| 役割分担     | batch の port       | AGENTS.md の指示     |
| 予算         | budget の上限で停止 | 記録だけが残る       |
| 信頼の置き方 | テストで先に確認    | 名前が既知の順に積む |

追加機能側は RTK 1.2.1、CodeGraph 1.6.4、Superpowers、Svelte、Taste、Playwright、TypeScript LSP を使います。失敗したときは、lock の残り、再試行の回数、出力量の順に見て、原因を一つに絞ってから投げ直します。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/cli/)
- [platform.openai.com 2](https://platform.openai.com/docs/guides/evaluation-best-practices)
