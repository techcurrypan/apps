---
title: 'ゼロから学ぶAI開発環境 (29) JSON・TOML・YAML の書式を比べる'
date: '2026-12-16'
summary: 同じ値を形式ごとに正しく読み取れる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、同じ値を形式ごとに正しく読み取れる。

設定には名前と値がある。例えば窓口に付ける番号なら名前が port、値が 8082。JSON は波括弧の中に項目を並べ、TOML は等号で代入し、YAML はインデントで階層を表す。似た名前でも、読み取る側が対応していない書式は使えない。

## 順番に確かめること

<Diagram kind="flow" rows={[["設定先を確認","どのプログラムが読むか"],["項目名を探す","port の役割を確認"],["型を照合","整数か文字列かを見る"]]} caption="図 29　JSON・TOML・YAML の書式を比べる" />

## 実習と読み方

下の三行はそれぞれ独立した例だ。上から何の形式か。数値を引用符で囲むとどう変わるか。

```text
{"port": 8082}
port = 8082
port: 8082
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>上から JSON、TOML、YAML。8082 を引用符で囲むと文字列になり、数値を要求する設定では拒否され得る。.jsonc はコメントを扱える拡張形式で、普通の JSON と区別する。</p>
</details>

## 人に説明するときの要点

実値を載せない .env.example のような見本と、環境ごとの値を分ける。.env は名前と値を読み込む仕組みがあって初めて働く。

参考資料（2026年12月16日確認）　[JSON 仕様](https://www.rfc-editor.org/rfc/rfc8259)、[TOML 仕様](https://toml.io/ja/v1.0.0)、[YAML 仕様](https://yaml.org/spec/1.2.2/)
