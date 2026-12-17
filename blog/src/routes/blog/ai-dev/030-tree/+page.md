---
title: 'ゼロから学ぶAI開発環境 (30) H ドライブの開発フォルダを地図にする'
date: '2026-12-16'
summary: 原本・生成物・設定・記録の保管場所を説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、原本・生成物・設定・記録の保管場所を説明できる。

H:\git\apps を一つのリポジトリ、つまり Git が履歴を管理する単位として使う。blog と devlearn は隣り合い、共通の指示は親にある。一方で H:\AI は別の場所。ブログの履歴を戻しただけで AI のモデル一式まで戻るわけではない。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["起動設定","H:\\AI\\launch"],["取り次ぎ","H:\\AI\\mcp"],["作業対象","H:\\git\\apps 内のプロジェクト"]]} caption="図 30　H ドライブの開発フォルダを地図にする" />

## 考えてみよう

記事の +page.md、index.generated.ts、起動時の .log、設定の .toml を原本、生成物、記録、設定に分ける。どれを失うと作り直すのが難しいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>原稿、生成した一覧、実行記録、設定の順。原稿と設定は再現に必要で、一覧は材料から再生成できる。過去の障害の記録は後から同じものを作れない。</p>
</details>

## 仕事で使うときの注意点

復旧の担当者に、どの範囲が Git に含まれるかを明記する。履歴管理外のモデルには配布元と版を記録し、巨大なファイルを原稿と混在させない。

## 第4章の提出課題

新しい担当者に渡すファイル台帳を作る。原本、設定、生成物、記録を各一例挙げ、開く道具・変更する人・復元方法を説明できれば合格だ。

参考資料（2026年12月16日確認）　[Microsoft・ファイルとパス](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file)、[Pro Git 日本語版](https://git-scm.com/book/ja/v2)
