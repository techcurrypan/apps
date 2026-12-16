---
title: 'ゼロから学ぶAI開発環境 (122) CodeGraph で変更の影響を追う'
date: '2027-05-05'
summary: 関数の定義と呼び出し元をたどれる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第18章　プラグイン・スキル・フック](/ai-guide#chapter-18)

**この回が終わると**、関数の定義と呼び出し元をたどれる。

コードの索引には、関数名や定義の場所、呼び出し関係などが記録される。ある部品を変更する前に、どこから使われているかを調べると読む範囲を減らせる。文章や実行中の設定まで常に索引に入るわけではない。

## 順番に確かめること

<Diagram kind="flow" rows={[["起点","記事一覧を作る buildIndex"],["参照","どこで一覧を利用するか"],["検査","ホームと連載ページを表示"]]} caption="図 122　CodeGraph で変更の影響を追う" />

## 実習と読み方

関数を探しても何も出なかった。「使われていない」と断定できるか。

```powershell
codegraph explore "buildIndex"
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>対象リポジトリ、索引の有無と更新時刻、対象言語を調べる。文字列で組み立てた参照や Markdown からのリンクも別途確認する。</p>
</details>

## 人に説明するときの要点

この環境では索引がある場合に CodeGraph を先に使い、足りない範囲だけを直接読む。下の例は索引作成済みの場所で使う。

## 第18章の提出課題

一つの拡張について、提供元、働く場面、実行内容、費用、停止時の影響を記録する。名前だけを見て許可しない理由を説明する。

参考資料（2026年12月16日確認）　[CodeGraph](https://github.com/colbymchenry/codegraph)
