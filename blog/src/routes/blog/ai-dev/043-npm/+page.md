---
title: 'ゼロから学ぶAI開発環境 (43) npm・npx・node_modules の関係'
date: '2026-12-16'
summary: プロジェクトの検査コマンドを実行前に読める。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第6章　プログラムの実行環境](/ai-guide#chapter-6)

**この回が終わると**、プロジェクトの検査コマンドを実行前に読める。

npm はパッケージ管理と作業コマンドの起動に使う。package.json は必要な部品と作業定義、package-lock.json は依存関係の解決結果、node_modules は配置した部品の場所だ。npx はパッケージの命令を起動し、未導入なら取得を伴う場合もある。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["作業名","check を選ぶ"],["定義","前処理と本体を読む"],["実行","検査結果と終了コードを確認"]]} caption="図 43　npm・npx・node_modules の関係" />

## 実習と読み方

blog で下の命令を使い、check と precheck の違いを読む。型検査だけが動くと思ってよいか。

```powershell
npm.cmd pkg get scripts.check scripts.precheck
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>precheck は check より前に動く。このブログでは生成物の整理と記事一覧の更新も行う。下の命令は定義を表示するだけだ。</p>
</details>

## 設計メモに残すこと

作業名はプロジェクトごとに決められる。特に publish は外部公開を伴い得るので名前だけで試さない。

## 第6章の提出課題

新しい PC で一つのツールを動かすために必要な実行環境、依存関係、固定した版、起動コマンドを整理する。元の PC の絶対パスをそのまま使う箇所がないか確認する。

参考資料（2026年12月16日確認）　[npm・package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)、[npm スクリプト](https://docs.npmjs.com/cli/v11/using-npm/scripts)
