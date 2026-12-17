---
title: 'ゼロから学ぶAI開発環境 (96) ChatGPT と Codex のどちらを開くか'
date: '2026-12-16'
summary: 会話、モデル、開発作業の違いを説明できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、会話、モデル、開発作業の違いを説明できる。

同じアカウントを使っても、文章案を会話で受け取る場合と、作業フォルダを指定して開発を任せる場合は確認する成果が違う。Codex は対象のファイルを調べたり、許可された操作を実行したりできる。モデルはその中で判断や生成を担う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["依頼","原稿を読みやすくする"],["作業","ファイルを選び差分を作る"],["確認","保存場所と表示結果を確かめる"]]} caption="図 96　ChatGPT と Codex のどちらを開くか" />

## 考えてみよう

会話の中で修正文が表示された。どの証拠があれば実際に記事が変わったと言えるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>対象ファイルの差分と、組み立て直したページを確認する。「更新した」という返事だけでは、別のコピーを変更した可能性を除けない。</p>
</details>

## 仕事で使うときの注意点

担当者が期待する納品物を、文案、変更済みファイル、公開済みページのどれかで合意する。

参考資料（2026年12月16日確認）　[Codex アプリ](https://developers.openai.com/codex/app/)、[Codex CLI](https://developers.openai.com/codex/cli/)
