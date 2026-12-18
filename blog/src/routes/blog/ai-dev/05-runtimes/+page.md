---
title: 'ゼロから学ぶAI開発環境 (5) PythonとNode.jsの作業環境を混ぜずに使う'
date: '2026-12-18'
summary: '仮想環境のPythonとnpmの保存先を調べ、別のプロジェクトを壊さずに部品を追加する準備をします。'
tags: ['ai', 'llm']
---

<script>
import Plate5 from '#lib/ai-guide/Plate5.svelte';
</script>

[全25回の学習目次](/ai-guide#part-1)

## 混ぜないとは何か

PythonとNode.jsは、互いとは別に動いている言語の実行環境です。AIまわりの部品は、PythonのパッケージとNode.jsのパッケージが別々に配られることが多く、管理ツールも別物です。ここで「混ぜない」とは、2つの部品の置き場を1つのフォルダに混在させない、という意味になります。置き場はプロジェクトフォルダの中に閉じ込め、フォルダごと消せば消える状態にします。

## 公式のインストーラで2つを入れる

uvはPythonのパッケージと仮想環境をまとめて扱う管理ツールです。仮想環境とは、プロジェクトごとにPython本体とパッケージの入れ物を分ける仕組みのことで、OS全体にパッケージを置くことを避けられます。uvは公式サイトが配布するインストールスクリプトをPowerShellで実行して入れます。Node.jsは公式サイトからLTS版、つまり一定期間保守が続く安定版のインストーラを実行します。入れ終えたらターミナルを開き直し、`uv --version`、`node -v`、`npm -v`を順に打って、3つとも番号が返ることを確認します。npmはNode.jsに付いてくるパッケージ管理コマンドです。

## 空のフォルダにPython側を作る

プロジェクト用の空フォルダを作り、その中で `uv venv --python 3.11` を実行します。3.11は使うPythonのバージョン番号です。`.venv` というフォルダが作られ、その中に `Scripts\python.exe` が現れます。このプロジェクト専用のPython実行ファイルです。

続けて `.\.venv\Scripts\python.exe -c "import sys; print(sys.executable)"` を実行します。sys.executableは、いま動いているPython実行ファイルのフルパスを返す値です。出力が `.venv` の内側を指していれば、システム側ではなくプロジェクト側のPythonが選ばれています。

## Node側を作り、置き場所を比べる

同じフォルダで `npm.cmd init -y` を実行します。package.jsonという、このプロジェクトの依存関係を管理する目録が作られます。-yは質問にすべて既定値で答える指定です。Windowsではnpmが `npm.cmd` というバッチファイル経由で起動するため、名前を明示するとどちらのNode.jsが呼ばれたか迷いません。

次に `npm.cmd root` を実行すると、依存の置き場であるnode_modulesフォルダのパスが返ります。先ほどのsys.executableの出力と見比べると、どちらもプロジェクトフォルダの直下にある別のサブフォルダだと分かります。下の図は、そのときのフォルダ構造です。

<Plate5 />

## 同居してよい理由と、ビルドと実行の分け方

`.venv` と `node_modules` は同じプロジェクト内に並んでいますが、中身は互いに参照しません。Pythonのパッケージは `.venv` の中に、Node.jsのパッケージは `node_modules` の中にだけ入るため、名前が同じでも衝突しません。むしろ1つのフォルダに集まっているほうが、コピーも削除も追いやすいです。

もう一つ切り分けるのが、依存導入とビルドと実行です。`uv pip install`や`npm.cmd install`は依存を入れる作業で、ビルドとは限りません。ビルドはコードをまとめて動く形に整える作業です。実行は、`python.exe`や`node`を動かす別コマンドです。venvを有効化しなくても、実行ファイルのフルパスを指定すれば目的の環境を使いやすいので、打ち間違いによる混線を防げます。

## 出典（2026年12月18日確認）

- [docs.python.org 1](https://docs.python.org/ja/3/tutorial/venv.html)
- [docs.astral.sh 2](https://docs.astral.sh/uv/guides/projects/)
- [docs.npmjs.com 3](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)
- [docs.astral.sh / environments](https://docs.astral.sh/uv/pip/environments/)
- [nodejs.org / download](https://nodejs.org/en/download)
- [docs.astral.sh / installation](https://docs.astral.sh/uv/getting-started/installation/)
