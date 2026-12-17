---
title: 'ゼロから学ぶAI開発環境 (14) Open WebUIとターミナルを一括起動する手順'
date: '2026-12-18'
summary: '起動順を決めた一括起動ファイルと、開いた後のポート確認の手順を分けて持つ。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

三つのモデルとターミナルを毎回ひとつずつ開くと、開き忘れやポートの重複が起きやすい。start-all.batに起動順をまとめ、モデル、ターミナル、WebUIの順で立たせる。開いたあとのポートと応答の確認は別の手順として置く。

<LessonFigure items={["手動・一括・再起動はそれぞれ何を確かめるか","起動順を固定","モデル、ターミナル、WebUI","一括起動","start-all.batで開く","ポートを確認する手順","待受と応答を分けて読む","失敗したら手動起動に戻して切り分ける。"]} mode="steps" />

## 起動順はモデル、ターミナル、WebUIの順に固定する

start-all.bat は自作の合図ファイルです。中では start-qwen4.bat（8080）、start-flashnext.bat（8081）、start-inkling.bat（8082）、start-open-terminal.bat（8000）、start-openwebui.bat（3000）の順に呼び出します。Open WebUI はブラウザでモデルと話す画面、Open Terminal はブラウザからコマンドを打つための端末操作用APIです。WebUI を最後にするのは、接続先が応答する前に画面だけを開かないためです。宛先はすべて 127.0.0.1 に固定します。これは自分のPCだけを指すアドレスで、外から届く経路を作りません。

## Open WebUIの接続先は環境変数と画面のどちらに寄せるか

uv は Python の環境を作る道具です。Python 3.11.18 を使い、Open WebUI 0.14.0 と Open Terminal 0.19.3 を別々の .venv に入れます。.venv はその作品専用のライブラリ置き場で、分けておくと片方の更新がもう片方を壊しません。

start-openwebui.bat では DATA_DIR（設定と会話履歴の保存先）、HF_HOME（モデルのキャッシュ先）、OPENAI_API_BASE_URLS（接続先を渡す環境変数）を決め、8080〜8082 の /v1 を設定します。鍵は接続先の実際の構成に合わせてください。管理者設定の接続一覧へ同じ宛先を手入力すると重複するので、環境変数か画面のどちらか一方に寄せます。

## 手動・一括・再起動はそれぞれ何を確かめるか

| 起動のしかた     | 向く場面           | 確かめること         |
| ---------------- | ------------------ | -------------------- |
| 手動で個別バッチ | 切り分けと復旧     | どの宛先が欠けたか   |
| start-all.bat    | 毎日の作業開始     | 五つが順に開いたか   |
| 再起動           | 状態が読めないとき | 待受がゼロに戻ったか |

## 確認は待受と応答を分けて読む

```powershell
Get-NetTCPConnection -State Listen |
  Where-Object { $_.LocalPort -in 3000,8080,8081,8082,8000 } |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

LocalAddress が 127.0.0.1 なら自分のPC専用で待っています。行が足りないなら、そのポートのバッチがまだ始まっていないか失敗しています。OwningProcess は担当のプロセス番号で、ブラウザを閉じただけでは残りません。

## 失敗したら手動起動に戻して切り分ける

一括起動で候補が一つも出ないときは、start-all.bat を使わず該当する個別バッチだけを先に開きます。Open Terminal は実行する権限の持ち方が他と違うため、8000 番の --cwd（作業フォルダを渡す引数）付きで単独で起動します。画面内の設定、認証、再起動をまたぐ永続化は未確認なので、一括起動の前提には置かないでください。復旧では、上のコマンドで残った待受を見てから担当を照合し、番号だけでプロセスを止めないでください。

## 出典（2026年12月18日確認）

- [docs.openwebui.com 1](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)
- [github.com 2](https://github.com/open-webui/open-terminal)
- [docs.openwebui.com 3](https://docs.openwebui.com/getting-started/quick-start/connect-an-agent/)
