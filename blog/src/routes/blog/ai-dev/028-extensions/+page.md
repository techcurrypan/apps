---
title: 'ゼロから学ぶAI開発環境 (28) py・js・ts・ps1 を読むプログラム'
date: '2027-01-31'
summary: スクリプトの拡張子から実行環境の候補を挙げられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、スクリプトの拡張子から実行環境の候補を挙げられる。

スクリプトは、別のプログラムに読ませる命令の集まりだ。.py は Python、.ps1 は PowerShell の原稿。.js は JavaScript、.ts は型の情報を加えた TypeScript だ。Node.js では .mjs を ES モジュール、.cjs を CommonJS として扱い、部品の呼び込み方が変わる。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["名前を読む","local_llm_mcp.py"],["読み手を調べる","Python が担当"],["入口を確認","この PC では uv 経由で起動"]]} caption="図 28　py・js・ts・ps1 を読むプログラム" />

## 同僚からの質問

.bat、.cmd、.vbs、.svelte のうち、画面の部品はどれか。それ以外はどこで使うか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>.svelte が表示部品。.bat と .cmd は Windows のコマンド処理、.vbs はこの環境の非表示起動に使う VBScript。VBScript の利用可否は Windows の構成に依存する。</p>
</details>

## 設計メモに残すこと

拡張子から候補を出したら、実際の起動引数やプロジェクトの作業定義で裏付ける。名前だけを見て実行しない。

参考資料（2026年12月16日確認）　[Node.js 入門](https://nodejs.org/en/learn/getting-started/introduction-to-nodejs)、[Python チュートリアル](https://docs.python.org/ja/3/tutorial/)
