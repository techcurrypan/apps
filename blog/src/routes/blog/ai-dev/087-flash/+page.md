---
title: 'ゼロから学ぶAI開発環境 (87) Flash-Next に複数ファイルを照合させる'
date: '2027-03-31'
summary: 関連する変更箇所を絞った依頼を作れる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第13章　Strata とローカル LLM](/ai-guide#chapter-13)

**この回が終わると**、関連する変更箇所を絞った依頼を作れる。

8081 番の Qwen3.8-Flash-Next は IQ3_S の分割データを使う。複数の役割を持つコードの照合を主に頼む。例えば記事の summary を description に改名すると、原稿を読む処理、一覧の型、画面の表示が関係する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["書き込み","原稿の項目名"],["読み取り","一覧生成時の参照"],["表示","一覧と本文の両方を確認"]]} caption="図 87　Flash-Next に複数ファイルを照合させる" />

## 考えてみよう

変更案の回答が「一覧画面だけ直す」だった。追加で何を渡すか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>一覧を作る部分の抜粋と、旧形式の原稿を今後も読める必要があるかを伝える。移行期間には新旧どちらを優先するかも決める。</p>
</details>

## 仕事で使うときの注意点

リポジトリ全体を送る前に参照箇所を索引で絞る。モデルの提案に含まれないテストも担当者が確認する。

参考資料（2026年12月16日確認）　[Flash-Next モデルカード](https://huggingface.co/Qwen/Qwen3.8-Flash-Next)
