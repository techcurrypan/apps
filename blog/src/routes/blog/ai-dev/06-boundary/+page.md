---
title: 'ゼロから学ぶAI開発環境 (6) どのデータが PC の外に出るのか'
date: '2026-12-16'
summary: localhost の意味と四つのポートを確かめ、社内資料を渡す前に通信経路をたどる。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[全165回の学習目次　第1部・第1章　完成した環境を見てみよう](/ai-guide#chapter-1)

**この回が終わると**、ローカル LLM を使った作業について、PC 内に残る情報と、外へ送られる可能性のある情報を分けて説明できる。

同僚が「資料は手元の AI で要約したから、外には出ていない」と言う。そのあと要約をどこに貼ったか、聞いてみてほしい。要約の中に顧客名や未発表の数字があれば、原文が手元に残っていても、その情報は要約に含まれている。

## アドレスを三つに分けて読む

第1回で使った `http://localhost:3000/` は、接続方法、接続先の名前、窓口の番号を組み合わせたものだ。

<Diagram kind="map" title="ブラウザのアドレス欄を読む" rows={[[ "http", "要求を送り、返事を受け取るための取り決め" ],[ "localhost", "ブラウザを動かしているコンピューター自身" ],[ "3000", "この例では Open WebUI が待つポート番号" ]]} caption="最後の / はその接続先の先頭の場所を指す。別の PC で同じ文字を打つと、その別の PC 自身に接続する。" />

HTTP は Hypertext Transfer Protocol の略。`127.0.0.1` も自分自身を指すアドレスの一つだ。ここで分かるのは、最初に話しかけた相手まで。Open WebUI がその後どの接続先を使ったかは、別に確かめる。

## 一つのログが二通りに流れる

例として、架空の作業記録に「顧客 A の処理でメモリ不足」と書かれていたとする。

**経路 A**　PC 内の Open WebUI からローカルの Strata だけに送り、返事をその画面で読む。外部検索などを使わない場合、この質問と回答の経路は PC 内で完結できる。

**経路 B**　Codex が取り次ぎ用のプログラムに調査を依頼し、返ってきた結果をクラウド側の判断に使う。例えば次のように分かれる。

<Diagram kind="flow" title="原文を PC 内で処理しても、結果が外へ出る例" rows={[[ "PC 内のファイル", "顧客 A の処理でメモリ不足" ],[ "PC 内で要点を抽出", "担当名を含めず、不足量と行番号を選ぶ" ],[ "クラウド側で読まれる結果", "3 行目で 1,000 MiB 不足" ]]} caption="ここでは取り次ぎ側で項目を絞ると仮定した。AI の返答から自動的に個人名が消える保証はない。依頼文やファイル名も確認する。" />

原文を最初からクラウド側の会話に貼り付ければ、後からローカルで要約しても、その送信は取り消せない。社内資料では、使ってよいサービス、送信可能な項目、保存先を先に確認する。許可の判断ができるまでは、架空の例に置き換えて練習する。

## Windows で四つの窓口を見る

この環境を起動済みなら、PowerShell で次のコマンドを実行できる。状態を表示するだけで、モデルの読み込みやプロセスの停止は行わない。

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,8080,8081,8082 |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

**TCP** は Transmission Control Protocol の略で、コンピューター間で順番を保ってデータをやり取りする仕組み。`Get-NetTCPConnection` は Windows が管理している TCP の情報を取得する。

| 指定            | 何を示すか                           |
| --------------- | ------------------------------------ |
| `-State Listen` | 接続を待っているものに絞る           |
| `-LocalPort`    | この PC のポート番号を指定する       |
| `,`             | 調べる番号や表示する項目を複数並べる |
| `\|`            | 左の命令の結果を、右の命令に渡す     |
| `Select-Object` | 表示する項目を選ぶ                   |
| `LocalAddress`  | どのアドレスで受け付けているか       |
| `OwningProcess` | その窓口を使っている処理の識別番号   |

Windows が動かしているプログラムの一つ一つを**プロセス**と呼ぶ。その識別番号が PID（Process ID）だ。例えば、結果の PID が 1234 だった場合に限り、次のように名前を調べられる。手元では実際に表示された番号に置き換える。

```powershell
Get-Process -Id 1234
```

四つの番号がそろっても、分かったのは待ち受けの有無まで。実際に何を送ったか、外部接続が一切ないかまでは、この一覧では分からない。特に `0.0.0.0` はすべての IPv4 インターフェースで待ち受ける指定で、`127.0.0.1` 限定とは意味が違う。外部から到達できるかはネットワークの設定にもよる。

## 上司に説明してみよう

「社内 PC に置けば、社外への送信はゼロになる？」と聞かれた。30 秒でどう答えるか。

<details>
<summary>回答例</summary>
<p>モデルの計算場所とデータの送信先は別々に確認します。PC 内で完結する処理もありますが、クラウド側の判断に使う結果や、外部検索への質問は別です。まず架空の資料で経路を確認し、どの項目をどこまで渡せるかを決めてから使います。</p>
</details>

参考資料（2026年12月15日確認）は Microsoft の [Get-NetTCPConnection](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection) と [Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)、[Open WebUI の接続先設定](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)、[Codex の MCP 接続](https://developers.openai.com/codex/mcp/)。
