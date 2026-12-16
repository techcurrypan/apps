---
title: 'ゼロから学ぶAI開発環境 (130) 作業ツリーとステージの違い'
date: '2027-05-13'
summary: 一つのファイルに二種類の差分がある理由を説明できる。
tags: ['ai', 'git']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第20章　Git・GitHub・バージョン管理](/ai-guide#chapter-20)

**この回が終わると**、一つのファイルに二種類の差分がある理由を説明できる。

作業ツリーは手元で編集するファイル群。ステージは次のコミットに入れる内容を準備する場所だ。HEAD は通常、現在のブランチの先端にある記録を指す。ファイルを一度準備してから再び編集すると二つの比較にそれぞれ差分が出る。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["HEAD","記録済みは A"],["ステージ","次に入れる内容は B"],["作業ツリー","追加編集後は C"]]} caption="図 130　作業ツリーとステージの違い" />

## 実習と読み方

三つの状態で通常の git diff と --cached はどこを比較するか。

```powershell
git status --short
git diff --stat
git diff --cached --stat
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>通常は B と C、--cached は A と B。準備した後の修正が次のコミットに含まれるとは限らない。</p>
</details>

## 設計メモに残すこと

公開前には新規ファイル、未準備の差分、準備済みの差分を別々に見る。

参考資料（2026年12月16日確認）　[Pro Git 日本語版](https://git-scm.com/book/ja/v2)
