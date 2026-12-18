---
title: 'ゼロから学ぶAI開発環境 (19) 検索・出力・記録を分担する三つの道具'
date: '2026-12-18'
summary: '調査するファイル、読むログ、実行の記録を別々に管理します。'
tags: ['ai', 'llm']
---

<script>
import Plate19 from '#lib/ai-guide/Plate19.svelte';
</script>

[全25回の学習目次](/ai-guide#part-4)

## 索引の在否を確認してから検索する

CodeGraph1.6.4 は、ソースコードの中の呼び出し関係をあらかじめ解析し、その結果をリポジトリ直下の `.codegraph` ディレクトリに置いておく道具です。リポジトリとは、プロジェクト一式と変更の履歴をまとめて管理する場所のことです。このディレクトリをインデックスと呼びます。インデックスとは辞書の引きのことで、並べ替えて置いた索引がなければ、道具は探す対象そのものを持ちません。1.6.4 ではインデックスが無い状態で検索を投げると空の結果が返り、それを「該当する場所はない」と読み違えやすくなります。だから検索の前に在否を確かめます。

Windows には標準で PowerShell が入っています。PowerShell はコマンドを打ち込んで実行するための窓のことで、次の `Test-Path` は指定したパスが本当に存在するかを問い、あるなら True、ないなら False を返します。

```powershell
if (Test-Path .codegraph) { codegraph explore "buildIndex" } else { git grep -n "buildIndex" }
```

`codegraph explore` はインデックスから buildIndex というシンボルを辿って関係者を表示します。シンボルとは関数名やクラス名のように、コードに付けられた名前のことです。`git grep` は Git が組み込んでいるテキスト検索で、一致した行を行番号付きで並べます。Git は変更の履歴を管理する道具で、この検索は読み取り専用なので、どちらの道を通ってもファイルは書き換わりません。

## 出力は二つの書式で突き合わせる

作業ツリーとは、いま開いている作業ディレクトリの中でファイルがどうなっているかという状態のことです。AI が「直しました」と報告しても、実際に入った変更はここに現れます。確認には `git status --short` を使います。変更のあったファイルを記号付きで短く一行ずつ出すコマンドで、状態を変えることはありません。

RTK1.2.1は同じ状態を別の書式で出す道具です。rtk git status --shortのようにGitのサブコマンドを続けられます。同じ作業ツリーなら扱うファイルは同じで、並びや書式が違います。

## 記録は自作のフックに任せる

フックとは、AI の処理の節目に割り込ませて自分のプログラムを実行する仕組みです。`.codex/hooks.json` に PreToolUse と Stop を書き、どちらも `node scripts/llm.cjs hook` を呼ぶようにします。PreToolUse は AI が道具を使う直前に走り、Stop は一連の作業を終えた瞬間に走ります。

<Plate19 />

フックはあなたの権限で動くため、終了コードの扱いを誤ると、本来続くべき操作まで止めることがあります。まず編集を伴わない依頼で動かし、ログが増えたことを確認してから本番へ渡します。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/hooks/)
- [github.com 2](https://github.com/rtk-ai/rtk)
- [github.com 3](https://github.com/colbymchenry/codegraph)
