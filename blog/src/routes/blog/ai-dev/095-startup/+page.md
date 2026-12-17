---
title: 'ゼロから学ぶAI開発環境 (95) 一括起動から終了確認までの手順書'
date: '2026-12-16'
summary: 余計な窓を開かずに利用開始と終了を確認できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第14章　三つのモデルを一枚の GPU で使う](/ai-guide#chapter-14)

**この回が終わると**、余計な窓を開かずに利用開始と終了を確認できる。

この PC の H ドライブにある AI フォルダの launch を開き、依頼が進行中でないことを確かめる。通常の入口は start-silent.vbs だ。ここから start-all.bat が動く。個別のバッチをさらに三つ開く必要はない。

## 順番に確かめること

<Diagram kind="flow" rows={[["起動","一括起動を一度だけ実行"],["点検","四つの待受と一件の回答を確認"],["終了","処理完了後に対象ごとの終了を確認"]]} caption="図 95　一括起動から終了確認までの手順書" />

## 実習と読み方

作業終了時は新しい依頼を止め、回答と必要な記録を保存する。各サービスの通常の終了操作後に下の一覧を読む。何が残れば再確認が必要か。

```powershell
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3000,8080,8081,8082 }
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>終了対象の待受が残っていれば、担当 PID と起動記録を照合する。ブラウザを閉じるだけではサーバーの終了にならない。この例で全体停止用の一括ファイルの存在は前提にしない。</p>
</details>

## 人に説明するときの要点

停止が必要なのは画面だけか、モデルのメモリか、サービス全体かを先に決める。見知らぬプロセスを番号だけで止めない。

## 第14章の提出課題

起動直後、初回応答後、切替後を並べた観測表を作る。切替中に次の依頼を送らない理由と、確認に失敗したときの中止条件を同僚に伝える。

参考資料（2026年12月16日確認）　[Microsoft・TCP 接続](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection)、[Microsoft・Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)
