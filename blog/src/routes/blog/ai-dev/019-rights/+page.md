---
title: 'ゼロから学ぶAI開発環境 (19) 管理者として実行する前に確認すること'
date: '2027-01-22'
summary: 利用者の権限と作業に必要な権限を照合できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、利用者の権限と作業に必要な権限を照合できる。

アクセス権は、対象に対して誰が何をしてよいかを定める。読み取り、書き込み、実行は別の操作だ。Windows の UAC は User Account Control の略で、高い権限を必要とする変更の際に確認や資格情報の入力を求める仕組みだ。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["作業内容","自分の原稿を一つ編集"],["対象","作業用フォルダのファイル"],["必要な範囲","読み取りと書き込み"]]} caption="図 19　管理者として実行する前に確認すること" />

## 同僚からの質問

原稿は開けるが保存できない。管理者として起動する前に、何を確認するか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>保存先が本当に自分の作業コピーか、ファイルの読み取り専用属性、同期やほかのアプリの使用状態を確認する。組織の制限なら管理担当に確認する。</p>
</details>

## 設計メモに残すこと

開発ツール全体に強い権限を渡すと、操作ミスの影響範囲も広がる。作業単位の権限と承認者を設計書に残す。

参考資料（2026年12月16日確認）　[Microsoft・ユーザーアカウント制御](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/)
