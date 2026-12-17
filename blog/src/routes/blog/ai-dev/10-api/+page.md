---
title: 'ゼロから学ぶAI開発環境 (10) JSONでAPI疎通'
date: '2026-12-18'
summary: 'モデルの一覧は取れるのに質問を送ると弾かれる。宛先より、送る本文の形とモデル名の受け取り方を確かめる。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-2)

モデルの一覧は取得できるのに、質問を送る段で弾かれることがある。宛先より先に確かめたいのは、送る本文の形と、モデル名の受け取り方だ。一覧と推論は別の窓口で、GETとPOSTでも意味が変わる。JSONの値の型まで揃えて、分けて確認する。

<LessonFigure items={["一覧から送信までの順","一覧を取得","使える名前を読み取る","本文を作る","値の型までJSONを揃える","質問を送る","別の窓口で確認する","一覧と送信を分けて、通らない箇所を絞る。"]} mode="steps" />

## 一覧と推論は別の窓口なので、名前は固定せず一覧から読む

エンドポイントは特定の機能を利用する窓口で、HTTPでは同じパスでも操作の種類によって意味が変わる。GETは対象の情報を取得する操作、POSTは渡した内容を処理してもらう操作だ。手元の接続先 http://127.0.0.1:8080/v1 では、一覧が /models、質問が /chat/completions と分かれる。

モデル名を固定の文字列で書いておくと、実際に起動しているモデルと送った名前がずれ、要求が通らなくなる。名前は一覧の応答から読み取る。ただし一覧が示すのは名前だけで、推論側が受け付ける項目や操作まで制限するわけではない。逐次配信か一括応答かは一覧からは読めないので、別途確認する。

## JSONは値の型まで揃えないと通らない

JSONは名前を付けた値の集まりを表す書き方で、波括弧で囲むと名前付きの集まり、角括弧で囲むと順番のある配列になる。名前と値の間にコロン、項目の間にカンマ、文字列は二重引用符。messages は配列なので、role と content を持つ集まりを角括弧で囲んで渡す。stream は引用符のない false が真偽値で、"false" は文字列になる。扱うプログラムによっては文字列が真と判定されることがあるので、型まで揃える。ready のような項目は練習用の自作例で、標準の応答とは限らない。

## 一覧の取得と質問の送信を分けて確認する

```powershell
$base = 'http://127.0.0.1:8080/v1'
$models = Invoke-RestMethod "$base/models"
$models.data | Select-Object -ExpandProperty id
$id = $models.data[0].id
$body = @{ model = $id; stream = $false; messages = @(@{ role = 'user'; content = 'Reply OK' }) } | ConvertTo-Json -Depth 5
$reply = Invoke-RestMethod "$base/chat/completions" -Method Post -ContentType 'application/json; charset=utf-8' -Body $body
$reply.choices[0].message.content
```

前半3行は一覧だけ、後半は質問の送信だ。前半で名前が1件も出ないなら、まだ接続前段階で止まっている。

| 確認したいこと       | 操作                     | 失敗したときの見方           |
| -------------------- | ------------------------ | ---------------------------- |
| 接続先が生きているか | GET /models              | 接続拒否はサーバー未起動     |
| 名前が合っているか   | 一覧の id をそのまま使う | 404はパス違い、400は本文の形 |
| 回答が返るか         | POST で1件               | 200でも本文が空なら不合格    |

## 失敗は分岐で切り分ける

応答が一切返らないときはステータスコードを受けていないので、404と決めつけない。タイムアウトのあとに再送すると、最初の処理が続いている場合があり、重複の影響を確認してから試す。

## 出典（2026年12月18日確認）

- [developer.mozilla.org 1](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
- [www.rfc-editor.org 2](https://www.rfc-editor.org/rfc/rfc8259)
