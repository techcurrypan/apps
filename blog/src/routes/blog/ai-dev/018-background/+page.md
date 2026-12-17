---
title: 'ゼロから学ぶAI開発環境 (18) 画面を閉じてもサーバーが動く理由'
date: '2026-12-16'
summary: 画面の有無と裏側で動く処理を区別できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、画面の有無と裏側で動く処理を区別できる。

手前の画面を使いながら別の処理が進むことをバックグラウンド実行という。長く起動して待つプログラムは常駐と呼ばれる。Windows サービスはサービス管理の仕組みに登録されて動くものだ。非表示で起動しただけのプログラムが自動的にサービスになるわけではない。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["起動用の窓","処理を開始する"],["裏で待つサーバー","次の質問を受け付ける"],["ブラウザ","必要なときだけ接続する"]]} caption="図 18　画面を閉じてもサーバーが動く理由" />

## 実習と読み方

ブラウザを閉じる前後で 3000 番を調べる。表示が続いた場合、何が分かるか。

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>確認した時点でそのポートを待ち受ける処理がある。返答の内容や GPU の利用までは分からない。下の命令は待機中の 3000 番だけを指定している。</p>
</details>

## 仕事で使うときの注意点

利用者向け手順を「画面を閉じる」「モデルを解放する」「サーバーを終了する」の三つに分ける。

参考資料（2026年12月16日確認）　[Microsoft・Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)、[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)
