---
title: 'ゼロから学ぶAI開発環境 (38) 人が書いた命令をどう渡すか'
date: '2026-12-16'
summary: 言語と実行環境を区別して説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第6章　プログラムの実行環境](/ai-guide#chapter-6)

**この回が終わると**、言語と実行環境を区別して説明できる。

プログラミング言語は処理を表すための文法と意味の取り決めだ。同じ足し算でも、結果を画面に出す方法は言語や環境ごとに違う。Python には print、JavaScript を実行する Node.js には console.log がある。

## 順番に確かめること

<Diagram kind="flow" rows={[["原稿","2 と 3 を足して表示"],["実行環境","文法に従って計算"],["標準出力","5 を確認"]]} caption="図 38　人が書いた命令をどう渡すか" />

## 実習と読み方

次の二行は別々の環境向けだ。2 と 3 をそれぞれ引用符で囲んでから足すとどうなるか。

```text
print(2 + 3)
console.log(2 + 3)
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>両方ともこの例では文字列同士の連結になり 23 と表示する。数値と数字を表す文字を区別しないと、合計が壊れる。</p>
</details>

## 人に説明するときの要点

AI に処理を頼むときは対象言語のほかに、入力が文字か数値か、期待する結果の型まで指定する。

参考資料（2026年12月16日確認）　[Python チュートリアル](https://docs.python.org/ja/3/tutorial/)、[Node.js 入門](https://nodejs.org/en/learn/getting-started/introduction-to-nodejs)
