---
title: 'ゼロから学ぶAI開発環境 (5) ビルドとPython・Nodeの分離'
date: '2026-12-18'
summary: '部品が同じフォルダにあっても解決結果は書き換わらない。どちらの目録が基準かを実行のたびに確かめる。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-1)

Pythonの部品とNodeの部品が同じフォルダにあっても、互いの解決結果は書き換わらない。uvは実行したフォルダから親を辿ってpyproject.tomlを探し、npmもpackage.jsonを辿る。最初に当たった目録が基準になる。

<LessonFigure items={["混在と分離の比較","同じフォルダ","片方の直しがもう片方を壊す","Python側","uvのプロジェクトを一つに絞る","Node側","npmの目録で切り離す","左が混在、右が分離。公開前の確認は分けた後に行う。"]} mode="compare" />

## 併置そのものが原因ではない

Python の部品と Node の部品は置き場が違うだけで、同居そのものが原因で互いの解決結果を書き換えるわけではありません。同じフォルダに併置しても、両方入ります。落ちるのは、どちらの目録が効いているかを実行のたびに決めつけてしまう場合です。uv は実行したフォルダから親を辿って pyproject.toml を探し、npm も package.json を辿ります。最初に当たった目録が、その実行の基準になるため、作業フォルダと起動コマンドの組み合わせを間違えると、意図しない側の環境で動きます。

## 空のフォルダを二つ作って分けて確かめる

まだ何も入っていないフォルダを二つ用意します。以下では py-side と node-side と呼びます。既存のプロジェクトには触れません。

```powershell
mkdir py-side, node-side
cd py-side
uv --version
node --version
```

実機では uv 0.13.13 と v24.19.0 が出ます。この時点ではどちらの目録も効いておらず、コマンドはシステム側の設定だけを読みます。

## Python 側を uv のプロジェクトに固定する

uv は Python の版と依存関係をまとめる道具です。py-side の中で進めます。

```powershell
uv init
uv python pin 3.11.18
uv add requests
uv run python -c "import sys; print(sys.version)"
```

`uv init` が pyproject.toml を作り、`uv python pin` が .python-version に 3.11.18 と書き込みます。`uv add` は .venv を作って requests を入れ、uv.lock に解決された版を記録します。pyproject.toml には必要条件だけが残ります。

実行元が .venv を指しているかは、パスの表示ではなくコマンドで確かめます。

```powershell
uv run python -c "import sys; print(sys.prefix)"
```

既存のツールを隣のプロジェクトに引き込まないときは、`--no-project` を付けます。この場合、sys.prefix はシステム側の Python を指します。

## Node 側を npm の目録に固定する

node-side に移ります。

```powershell
cd ..\node-side
npm.cmd init -y
npm.cmd install --save-exact typescript
npm.cmd ls --depth=0
npm.cmd root
```

package.json が必要条件と作業の目録、package-lock.json が解決結果、node_modules が配置先です。`--save-exact` は範囲指定ではなく正確な版を記録する指定です。`npm.cmd root` が返す先が node-side の下の node_modules であることを確認します。親に package.json がある場合は、そちらが返ります。

## 起動時にどちらの環境かを決める

起動バッチに絶対パスを書くと、フォルダを動かした瞬間に解決先が変わります。パスではなくコマンド名だけを書き、作業フォルダは cd で決め、確認コマンドを先頭に置く形にします。同じフォルダで Python と Node を併置する場合も、どちらの目録が効いているかを実行のたびに確認する運用にすれば、両立できます。

## 公開前に確認すること

`npm pack --dry-run` は同梱されるファイルの一覧を表示するだけで、実際に送る範囲は package.json の files に明示します。

| 対象   | 置き場所     | 目録           | 固定のされ方      | 確認コマンド                                       |
| ------ | ------------ | -------------- | ----------------- | -------------------------------------------------- |
| Python | .venv        | pyproject.toml | uv.lock           | `uv run python -c "import sys; print(sys.prefix)"` |
| Node   | node_modules | package.json   | package-lock.json | `npm.cmd root`                                     |

## 出典（2026年12月18日確認）

- [docs.python.org 1](https://docs.python.org/ja/3/tutorial/venv.html)
- [docs.astral.sh 2](https://docs.astral.sh/uv/guides/projects/)
- [docs.npmjs.com 3](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)
