---
title: 'ゼロから学ぶAI開発環境 (71) 四つのポートとプロセスを対応させる'
date: '2027-03-15'
summary: 3000 と 8080 番台の用途を識別できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第11章　ネットワークの基礎](/ai-guide#chapter-11)

**この回が終わると**、3000 と 8080 番台の用途を識別できる。

住所だけでは、一台の中にある複数の処理を区別できない。TCP ではポート番号が窓口の区別に使われる。この環境では 3000 が会話画面、8080 が Qwen4、8081 が Flash-Next、8082 が Inkling の接続先だ。どの PC でもこの対応になる規約はない。

## 順番に確かめること

<Diagram kind="flow" rows={[["番号を選ぶ","この例は 8082"],["現在の担当を調べる","OwningProcess を読む"],["照合","同じ時点の PID と名前を確認"]]} caption="図 71　四つのポートとプロセスを対応させる" />

## 実習と読み方

「8082 は使用中」と表示された。下の命令で何を記録すれば、二重起動かどうかを判断しやすいか。

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8082 | Select-Object LocalAddress,OwningProcess
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>時刻、LocalAddress、担当 PID を控え、意図した起動分か確認する。番号だけで処理を終了すると、使用中の別作業を止めるおそれがある。</p>
</details>

## 人に説明するときの要点

接続先の台帳に用途と確認日を加える。PID は起動ごとに変わり得るため固定の識別名にはしない。

参考資料（2026年12月16日確認）　[Microsoft・TCP 接続](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection)
