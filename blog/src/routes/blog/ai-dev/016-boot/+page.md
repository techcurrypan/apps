---
title: 'ゼロから学ぶAI開発環境 (16) 電源を入れてから AI が返事をするまで'
date: '2027-01-19'
summary: PC の起動とアプリの利用開始を分けて確認できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、PC の起動とアプリの利用開始を分けて確認できる。

電源を入れると機器に組み込まれたファームウェアが初期化を行い、起動用の処理が Windows の中核をメモリに準備する。サインイン後にデスクトップが見えても、自分で導入した会話サービスが動いているかは別だ。この環境では一括起動のファイルを用意した。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["Windows 起動","機器と基本機能を準備"],["利用者がサインイン","作業用の画面が開く"],["一括起動","モデル別の窓口と会話画面を準備"]]} caption="図 16　電源を入れてから AI が返事をするまで" />

## 同僚からの質問

PC の電源投入、デスクトップ表示、会話画面表示、最初の回答の四時点をメモする。最後にだけ時間がかかる場合は何を疑うか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>モデルの初回読み込みや推論が候補になる。同じモデルへの二回目と比べて差を調べる。自動起動が設定された別の PC では順番が違うこともある。</p>
</details>

## 設計メモに残すこと

始業前に必要な準備時間を測るときは、利用者が実際に作業を始められる瞬間までを含める。

参考資料（2026年12月16日確認）　[Microsoft・プロセスとスレッド](https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads)、[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)
