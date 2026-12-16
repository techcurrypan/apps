---
title: 'ゼロから学ぶAI開発環境 (125) 依頼を三つのモデルに振り分ける'
date: '2027-05-08'
summary: 作業内容と切替費用から最初の担当を決められる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第19章　複数の AI による役割分担](/ai-guide#chapter-19)

**この回が終わると**、作業内容と切替費用から最初の担当を決められる。

この環境では資料整理を Qwen4、範囲の狭いコードを Inkling、複数ファイルの整合を Flash-Next に頼む。短い修正は Codex が直接扱う。専門が近い仕事は今読み込んでいるモデルでまとめた方が待ち時間を減らせる。

## 順番に確かめること

<Diagram kind="flow" rows={[["分類","根拠探しか実装かを決める"],["選択","適任とロード状況を照合"],["依頼","必要な抜粋と合否条件だけ渡す"]]} caption="図 125　依頼を三つのモデルに振り分ける" />

## 自分の環境に当てはめる

短い関数と、その関数の説明を二行書きたい。説明用に別のモデルを必ず起動するか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>Inkling に同時に頼み、説明の事実と日本語を Codex が点検する。確認のためだけに別モデルを読み込む費用を避ける。</p>
</details>

## 人に説明するときの要点

役割名はこの PC の運用ルールだ。MCP の登録名だけで使える機能が一つに決まるわけではない。

参考資料（2026年12月16日確認）　[Qwen4 モデルカード](https://huggingface.co/Qwen/Qwen4-35B-A3B)、[Flash-Next モデルカード](https://huggingface.co/Qwen/Qwen3.8-Flash-Next)、[Inkling 2 Mini モデルカード](https://thinkingmachines.ai/model-card/inkling-2-mini/)
