---
title: 'ゼロから学ぶAI開発環境 (138) 記事索引とビルドを切り分ける'
date: '2026-12-16'
summary: 本文が更新されても一覧が古い原因を探せる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第21章　ブログを構成する技術](/ai-guide#chapter-21)

**この回が終わると**、本文が更新されても一覧が古い原因を探せる。

このブログでは記事の先頭に題名、日付、要約、タグを書く。build-index.mjs が対象原稿を集め、日付順に並べて index.generated.ts を作る。ビルドは画面の部品や原稿を実行・配信可能な形にまとめる別の工程だ。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["入力","原稿冒頭の日付"],["索引","新しい日付を先に並べる"],["画面","一覧と連載順を使い分ける"]]} caption="図 138　記事索引とビルドを切り分ける" />

## 実習と読み方

昨日書いた原稿より今日書いた原稿が下にある。何の日時を比べればよいか。

```powershell
npm.cmd run index
npm.cmd run check
npm.cmd run build
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>ファイルの保存日時より先に原稿の date を比べる。未来の日付もこの一覧の並びに影響する。予約配信の機能とは異なる。</p>
</details>

## 仕事で使うときの注意点

公開日と並び順を別々に管理したい運用では、専用の順序や公開状態を設計する。この例は日付順を用いる。

参考資料（2026年12月16日確認）　[npm スクリプト](https://docs.npmjs.com/cli/v11/using-npm/scripts)、[SvelteKit のページ構成](https://svelte.dev/docs/kit/routing)
