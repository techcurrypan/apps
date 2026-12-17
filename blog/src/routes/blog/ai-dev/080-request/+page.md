---
title: 'ゼロから学ぶAI開発環境 (80) 手元のモデルに短い質問を送る'
date: '2026-12-16'
summary: 一覧から識別名を取り出し、回答の一部だけを表示できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第12章　API とデータ通信](/ai-guide#chapter-12)

**この回が終わると**、一覧から識別名を取り出し、回答の一部だけを表示できる。

起動済みのこの PC の 8080 番を使う実習だ。別のモデルが計算していないときだけ試す。質問を送ると GPU のモデルが替わる場合がある。下の PowerShell では最初に一覧を取得し、先頭の名前を使って一件の質問を組み立てる。

## 順番に確かめること

<Diagram kind="flow" rows={[["GET","一覧の data から id を取得"],["POST","messages に質問を入れて送る"],["取り出し","先頭の返答の content を読む"]]} caption="図 80　手元のモデルに短い質問を送る" />

## 実習と読み方

下のコードで stream を false にしたのはなぜか。何を確認してから質問を送るか。

```powershell
$base = 'http://127.0.0.1:8080/v1'
$model = (Invoke-RestMethod "$base/models").data[0].id
$model
$request = @{model=$model; stream=$false; messages=@(@{role='user'; content='Reply OK'})}
$body = $request | ConvertTo-Json -Depth 5
$reply = Invoke-RestMethod "$base/chat/completions" -Method Post -ContentType 'application/json' -Body $body
$reply.choices[0].message.content
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>応答全体をまとめて扱うためだ。最初の二行で手元のモデル名が得られることを確認してから先へ進む。-Depth 5 は入れ子のデータを JSON に変換できる深さを指定する。</p>
</details>

## 人に説明するときの要点

業務資料を使う前に架空の短文で確認する。ネットワーク上の成功と、期待した語が返ったことを両方記録する。

## 第12章の提出課題

架空の一問について、宛先、送信形式、応答から取り出す項目、失敗時の確認箇所を一枚にまとめる。

参考資料（2026年12月16日確認）　[Chat Completions](https://platform.openai.com/docs/api-reference/chat/create)、[Microsoft・TCP 接続](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection)
