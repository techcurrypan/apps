---
title: 'ゼロから学ぶAI開発環境 (41) uv と仮想環境で作業を分ける'
date: '2026-12-16'
summary: 二つのプロジェクトで異なる版を使う方法を説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第6章　プログラムの実行環境](/ai-guide#chapter-6)

**この回が終わると**、二つのプロジェクトで異なる版を使う方法を説明できる。

仮想環境は Python の実行元や追加部品を作業ごとに分ける仕組み。uv は Python や依存関係、実行を管理できるツールだ。プロジェクト方式では pyproject.toml に必要条件を書き、uv.lock に解決された版を記録できる。

## 順番に確かめること

<Diagram kind="flow" rows={[["必要条件","プロジェクトが要求する範囲"],["版の解決","一緒に使える組を決める"],["仮想環境","選んだ部品を配置する"]]} caption="図 41　uv と仮想環境で作業を分ける" />

## 自分の環境に当てはめる

手元の MCP は uv run --no-project --python 3.11 を使っている。隣にあるプロジェクトの uv.lock が必ず使われるか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>--no-project は通常のプロジェクト探索を行わないため、隣のロックファイルに依存する前提を置けない。3.11 は使う Python の系列だ。</p>
</details>

## 人に説明するときの要点

仮想環境はパッケージを分けるためのもの。ファイルへのアクセス権まで分離されると誤解しない。

参考資料（2026年12月16日確認）　[uv のプロジェクト管理](https://docs.astral.sh/uv/guides/projects/)、[Python の仮想環境](https://docs.python.org/ja/3/tutorial/venv.html)
