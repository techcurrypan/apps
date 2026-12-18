---
title: 'ゼロから学ぶAI開発環境 (10) 質問を送る前に、APIの返事を読む'
date: '2026-12-18'
summary: 'PowerShellから短い質問を送り、通信の失敗とリクエストの間違いを切り分けます。'
tags: ['ai', 'llm']
---

<script>
import Plate10 from '#lib/ai-guide/Plate10.svelte';
</script>

[全25回の学習目次](/ai-guide#part-2)

この先は、ローカルでAPIが起動している状態から始めます。起動が済んでいない場合は、第12回の手順でサーバーを立ち上げてから戻ってきてください。

## 一覧の返事も、文章ではなくデータとして扱う

ローカルとは、プログラムが自分のPCの中で動く状態のことです。APIとは、別のプログラムが「この住所にこう依頼すれば、この結果が返る」ときめておく窓口のことで、外部のサービスに頼らず自分の機械だけでAIを動かせます。127.0.0.1は自分のPC自身を指す番地、8080はそのPCの中で窓口を区別する番号（ポート）です。http://127.0.0.1:8080/v1/models は、自分のPCの8080番にある「models（使えるモデルの一覧）」という棚を指します。

PowerShellで次を入力します。Invoke-RestMethodは、HTTPという通信のきまりに従って依頼し、返ってきたデータをPowerShellがJSONから変換されたオブジェクトとして扱える形に組み立ててくれるコマンドです。GETは「情報をください」という依頼の種類で、何も書き換えないので安全です。

```powershell
$r = Invoke-RestMethod -Uri "http://127.0.0.1:8080/v1/models" -Method Get
$id = $r.data[0].id
if (-not $id) { throw "モデルの一覧が空です。サーバーの起動を確認してください。" }
```

変数の$rは、返ってきた結果を後で使うために取っておく変数です。中身はJSONという、名前と値の組み合わせで情報を書く書き方です。dataはその中の一覧部分で、0番目の要素のidがモデルの名前です。throwは「ここで処理を止めて理由を表示する」指定で、一覧が空のまま進んで後で原因不明のエラーになるより、先に止めるほうが直しやすいからです。

<Plate10 />

## 名前は打ち写さず、返事から受け取る

モデル名は1文字でも違えば「その名前は知らない」と断られます。なので、画面を見て手で打ち写さず、返事から受け取った値を変数$idに入れて使います。入れたモデルを入れ替えても、命令文はそのまま動きます。

## 質問を送る本文を作る

```powershell
$body = @{
  model    = $id
  messages = @(
    @{ role = "user"; content = "Reply OK" }
  )
} | ConvertTo-Json -Depth 5

$ans = Invoke-RestMethod -Uri "http://127.0.0.1:8080/v1/chat/completions" -Method Post -ContentType "application/json" -Body $body
$ans.choices[0].message.content
```

`@{...}`はPowerShellで名前と値をまとめる書き方で、ConvertTo-JsonはそれをJSONの文字列に変換します。-Depth 5は入れ子が5段目まで変換し切る指定で、付けないと奥のメッセージが変換されないまま送られます。POSTは「これを作って受け取ってください」という依頼の種類、ContentType "application/json"は「本文はJSONで読んでください」という伝言で、抜くと相手が本文を解釈できません。

messagesは会話の内容で、roleは発話者の役割、userは依頼する側を意味します。contentには「Reply OK」という短い英語を入れていますが、疎通確認では返事が短く、文字化けも起きにくく、遅いのか速いのか切り分けやすいからです。

## 返事を分解して読む

choicesは返答候補の一覧で、0番目のmessage.contentが実際に表示される文章です。続けて$ans.usageと入力すると、使った分量が見えます。

## 返事が返らないときは番号を見る

エラーのときは文章ではなく番号を見ます。404ならURLかモデル名の違い、400なら本文の形が違っています。接続そのものが拒否されるなら、そのポートで待ち受けているプログラムが起動していない可能性が高いです。どちらもPCを壊す操作ではないので、番号とにらめっこして直していけます。

## 出典（2026年12月18日確認）

- [developer.mozilla.org 1](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
- [www.rfc-editor.org 2](https://www.rfc-editor.org/rfc/rfc8259)
- [platform.openai.com / create](https://platform.openai.com/docs/api-reference/chat/create)
