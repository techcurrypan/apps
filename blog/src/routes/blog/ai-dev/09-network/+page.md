---
title: 'ゼロから学ぶAI開発環境 (9) localhostの3000番には届くのに8080番には届かない'
date: '2026-12-18'
summary: '画面が表示されることと推論用のサーバーが応答することを分けて調べます。'
tags: ['ai', 'llm']
---

<script>
import Plate9 from '#lib/ai-guide/Plate9.svelte';
</script>

[全25回の学習目次](/ai-guide#part-2)

## 症状をポートの言葉に置き換える

「チャット画面だけ開く」という症状は、ブラウザが3000番まで届いて8080番で止まっている状態です。URLは `http://localhost:3000` のように書かれ、プロトコル、接続先、ポートの三つから構成されます。ポートはTCP(通信の順番を管理する仕組み)の番号で、0から65535まで使えます。IPアドレスが建物の住所なら、ポートはその建物内の部屋番号です。ブラウザはポートごとに別のプログラムへ届けるので、3000番が開いても8080番が無応答になり得ます。この環境では3000番にOpen WebUI、8000番にOpen Terminal、8080番にStrataが対応しています。

localhostは「自分のPC自身」を指す名前です。解決するとループバックアドレス、つまり外部へ出ずにPCの内部へ戻る専用のアドレスになります。IPv4では127.0.0.1、IPv6では::1で、どちらになるかはOSや設定によって変わります。

<Plate9 />

## 待受けているかを確認する

PowerShellはWindowsに標準で入るコマンドラインです。Listenは「接続を待っている」状態を指し、ポートが開いているかどうかはこれで判断できます。次のコマンドは読み取り専用なので、システムを変更することはありません。

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen |
  Select-Object LocalAddress, OwningProcess
```

行が返れば3000番は開いています。0件なら、そのポートで待受けているプログラムが存在しません。

## PIDをプログラム名と照合する

OwningProcessはプロセスID、実行中のプログラムに割り当てられた番号です。名前を合わせるには変数でつなぎます。

```powershell
$listen = Get-NetTCPConnection -LocalPort 3000 -State Listen |
  Select-Object LocalAddress, OwningProcess
$listen | ForEach-Object { Get-Process -Id $_.OwningProcess }
```

表示された名前がOpen WebUIの実行ファイルであれば、3000番は想定どおりです。8080番を同じ要領で調べるときは、該当行が無い場合も正常に扱えるようにします。条件に合う接続が無いとき、Get-NetTCPConnectionはエラーを出力するためです。

```powershell
$listen = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($listen) {
  $listen | ForEach-Object { Get-Process -Id $_.OwningProcess }
} else {
  '8080番で待受けているプログラムはありません'
}
```

「ありません」と出れば、Strataは起動していないか起動時に失敗しています。行はあるのに届かない場合は、次のLocalAddressを見ます。

## 待ち受けアドレスを自分宛に保つ

LocalAddressは「どの接続元を受け付けるか」です。127.0.0.1ならIPv4の自分宛だけ、::1ならIPv6の自分宛だけを受け付けます。0.0.0.0はIPv4の接続元すべて、`*`はIPv6も含むすべてです。localhostが::1に解決される環境でプログラムが127.0.0.1だけで待受けていると、ブラウザの接続は届きません。逆の組み合わせでも同じことが起きます。

まず試すのは設定変更を伴わない方法です。ブラウザのURLを `http://127.0.0.1:8080` と書き換えて、IPv4で接続を強制します。これで開けば、待ち受けアドレスとlocalhostの解決先が食い違っていた証拠です。恒常的に直すなら、Strata側の設定で待受地址をブラウザと同じ形式に合わせます。

LocalAddressが0.0.0.0や`*`のまま残っている場合は、同じネットワーク内の他のマシンから届く状態です。今回は不要なので、設定で127.0.0.1に限定します。ループバック宛の通信はファイアウォールの対象外なので、Windowsファイアウォールの規則を追加する必要はありません。修正後は3000番と8080番の両方が自分宛でListenしていることを同じコマンドで確認し、ブラウザで8080番を直接開いて応答の有無を確かめます。

## 出典（2026年12月18日確認）

- [developer.mozilla.org 1](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
- [learn.microsoft.com 2](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection)
- [developer.mozilla.org 3](https://developer.mozilla.org/ja/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL)
