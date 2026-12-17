---
title: 'Open WebUIからCodexを使う　雲のボタンからファイルが変わるまで'
date: '2027-06-18'
series: ai-dev
summary: 雲のボタンで選ぶのは、Codexを動かすPCです。WindowsでOpen Terminalを接続し、返事が届くことと、原稿が実際に書き換わることを別々に確かめます。
tags: ['codex', 'ai', 'windows', 'llm']
---

<script>
  import Lab from '#lib/CodexConnection.svelte';
</script>

**「Codexはもう入っているのに、どうしてAstraが出てこない？」**　私の画面でモデル名をクリックすると、出てくるのはQwen4、Flash-Next、Inklingの三つ。検索欄に「astra」と入れても見つからなかった。

見落としたのは、文字を入力する欄の左下にある小さな雲のボタンだった。そこから **Codexを動かすパソコンを選ぶ** と、右側の一覧に `codex/gpt-6.3-astra` が現れた。

**マシンの選択で決まるのは、どのPCでCodexを動かすかだ。** Astraが文章を考える場所はOpenAI側にある。

WindowsでOpen WebUIにログインでき、PowerShellからCodexを使える状態から始める。

## 1. 雲を開いてからマシンを選ぶとCodexの候補が出る

<Lab kind="picker" />

この雲が示す「マシン」とは、プログラムを実行するコンピューターのこと。ここで選んだのは、ブラウザを開いているのと同じPCだ。雲の絵から、インターネット上の別のコンピューターを借りるのだと思っていたら、そこが最初の誤解になる。

例えば、原稿に「金曜に出荷予定です」と書いてある。「丁寧な表現にして」とローカルモデルに頼むと、チャット欄に文案が戻る。あとは自分で文案を選んで原稿に貼る。この時点で、ディスクに保存した原稿には一文字も手を加えていない。

今度はCodexに「原稿のこの一行を、到着日は約束せずに書き換えて。変更点を見せて」と頼む。Codexは許された範囲で原稿を開き、該当する文を探し、書き直し、変更前後を比較できる。この作業には、**どのフォルダーにあるどの原稿を、誰の権限で扱うか** が必要になる。そこで、モデルを決める前に作業するマシンを決める。

模型の「Codex (Windows)」は私が付けた接続名だ。新しくインストールしただけの画面には出てこない。まだ接続先がない場合は、第6〜8章で作る。

## 2. 同じ画面から、手元のPCにもOpenAIにも質問できる

以前は、質問する日はブラウザ、ブログを直す日はPowerShellを開いていた。PowerShellは、文字でWindowsに処理を頼むためのプログラムだ。そこで `codex` と打っていた操作もブラウザから始めたい。これが今回の出発点だった。

<Lab kind="before" />

図の上段で、モデルへの質問は従来どおりStrataに届く。Strataは、PCに保存したモデルを読み込んで文章を作るソフトだ。下段では、Open WebUIのサーバーからOpen Terminalに頼み、Codexを起動してもらう。従来のPowerShellから直接起動する方法も引き続き使える。

ここで変わったのは操作の入口だ。Astraの計算を担うのは引き続きOpenAI側で、今まで一枚のGPUで切り替えていた三つのローカルモデルに、四つ目の巨大なファイルを加えたわけではない。GPUとは、多数の計算を並行して行う装置で、このPCではローカルモデルの計算に使っている。

**ブラウザで操作すること、ファイルがPCにあること、AIがPC内で計算すること。** この三つを別々に考えると、後で扱う料金やデータの送り先も分かりやすい。

## 3. Astraが修正を考え、CodexがPCで実行する

Astraが直し方を選び、Codex CLIがPCの道具で実作業をする。提案の段階と保存の段階を分けて確認する。

同じ「ファイルを直す」という仕事に、五つの名前が出てくる。そこで「原稿から『出荷』と書かれた行を探す」という一つの操作に絞ってみる。

<Lab kind="roles" />

**Open WebUI** の「UI」はUser Interfaceの略で、人が操作する部分を指す。ブラウザは画面を表示し、クリックや文字入力を受け取る。裏側ではOpen WebUIのサーバーが動いていて、登録済みの接続先を調べ、ログインした利用者にその接続を使う権限があるかを確認する。ブラウザのタブを閉じても、このサーバーは動き続ける。

**Open Terminal** は、接続したコンピューターの上でプログラムを動かし、入出力を受け渡す。今回使ったのは、対応するAIエージェントを起動する機能だ。エージェントとは、目標を受け取り、必要な道具を使い、結果を見て次の作業を選ぶ仕組みをいう。

**Codex CLI** のCLIはCommand Line Interface。普段はコマンドを入力して使うCodexのプログラムを、今回はほかのソフトからも操作する。ファイルを検索する道具や、変更を適用する道具を呼び、必要な承認を求め、結果を会話に戻すのがCodex側の仕事だ。PowerShellはCodexを起動できるし、逆にCodexが作業にPowerShellを使うこともある。

**GPT-6.3 Astra** はこのとき選んだモデル。文章やツールから返った情報を基に、次にどの処理を求めるか、どんな修正がよいかを計算する。この計算を推論という。例えば「金曜日にお届けします」という書き換えでは、出荷日が到着日に変わってしまう。モデルにはこの意味の違いを判断させ、元のファイルを変更したかどうかは実際の差分で確かめる。

## 4. 標準機能で接続でき、自作3ファイルは再現と自動化用

**接続だけなら自作ファイルはなくてもよい。** 第6章の標準起動と第8章の管理画面からの登録が基本だ。第7章の自作版は、起動場所、鍵、文字コード、使える機能を毎回同じにし、確認が済んだ組み合わせだけを登録するために用意した。二通りを同時に実行する必要はない。

まず、製品が備えている機能と、自分のPCでそれが使える状態になっていることは違う。実際に、Open WebUIにはマシンを登録する機能があったが、私の接続一覧は空だった。

<Lab kind="origin" />

| 作業前の状態                                             | 今回したこと                            | なぜ必要だったか                       |
| -------------------------------------------------------- | --------------------------------------- | -------------------------------------- |
| Open WebUIが動き、Strataの接続が三つあった               | マシン接続を一件追加                    | 端末をどこに呼び出しに行くかを知らせる |
| Codex CLIがインストール済みで、ChatGPTにログインしていた | Windows用実行ファイルの場所を指定       | 画面を出さずに起動しても同じ実体を使う |
| Open Terminalがなかった                                  | 専用のPython環境に導入                  | Codexを起動して入出力を中継する        |
| ローカルモデル用の起動バッチがあった                     | Open Terminalの起動と起動済み判定を追加 | PCの再起動後も同じ手順を使う           |

### 自分で書いたファイルは三つ

| 名前                      | 新規・変更 | 仕事                                                   |
| ------------------------- | ---------- | ------------------------------------------------------ |
| `serve.py`                | 新規       | 接続を試す、初回登録する、登録済みの鍵を使って起動する |
| `start-open-terminal.bat` | 新規       | Pythonと起動スクリプトを呼ぶ                           |
| `start-all.bat`           | 既存を変更 | 他のサービスと一緒に、端末を一度だけ起動する           |

名前がよく似ている `codex.py` は、Open Terminalのパッケージ内に最初から入っている。ここにはCodexの起動引数や、モデル一覧を取り出す処理が書かれている。私が作った `serve.py` が毎回チャットの文章を解釈したり、Codexの通信規格を実装したりしているわけではない。

## 5. なぜCodex専用のポートは要らないのか

Open WebUIとOpen Terminal間はネットワーク、Open TerminalとCodex間は標準入出力。だから後者にポートを足す必要がない。

### 同じPCの中で、なぜ通信が起こるのか

Windowsで起動中のプログラム一つ一つをプロセスと呼ぶ。プロセスごとに使えるメモリの範囲が違うため、Open WebUIの変数に書いた文章をOpen Terminalが勝手に読めるわけではない。やり取りするには、双方が理解できる送り方を決める必要がある。

<Lab kind="address" />

IPアドレスは通信相手を指定するための数字だ。ここで使う `127.0.0.1` は、自分自身に通信を戻すための特別なIPv4アドレス。よく見かける `localhost` は自分自身を指す名前で、環境によってはIPv6の `::1` に解決される。同じPC上でIPv4だけを待ち受ける今回の例では、接続設定を `127.0.0.1` にそろえた。

その右の番号がポートだ。例えばブラウザは3000番で待ち受けるOpen WebUIへ要求を送る。そのOpen WebUIが8000番のOpen Terminalへ要求を送る。要求を受ける側をサーバー、出す側をクライアントという。**Open WebUIは、相手によってサーバーにもクライアントにもなる。**

ブラウザ、Open WebUI、Open Terminalが別々のコンピューターやコンテナの中で動く場合は事情が変わる。コンテナはアプリの実行環境を分ける仕組みで、内部から見た自分自身は通常、Windows本体を指さない。別PCやDockerの手順を混ぜず、この記事ではすべてWindows上の同じ利用者で動かす。

### HTTPで問い合わせ、WebSocketで会話を続ける

<Lab kind="wire" />

HTTPは、要求の宛先、行いたい操作、本文と、応答の書式を決めた規格。どの操作をどこへ依頼できるかというソフト同士の取り決めをAPIと呼ぶ。その中の個々の窓口がエンドポイントだ。

今回の `GET /files/cwd` は作業場所を取得する要求で、`GET /agents` は利用できるエージェントとモデルの一覧を調べる要求だ。GETは情報の取得に使う。対して `POST /agents/codex/sessions` では、新しい実行セッションを作ってほしいとデータを渡す。処理の結果は200番台の成功、401の認証失敗など、HTTPステータスコードでも伝わる。

セッションを作った後はWebSocketという接続を使う。つながっている間は、双方がそれぞれのタイミングで送信できる。途中の作業状況が届き、承認を求められたら利用者が応答する。この区間のWebSocketと、ブラウザに文字を少しずつ表示する方法は分けて考えたい。HTTPの応答を分割して表示する実装もある。

### JSONはデータの形、JSON-RPCは仕事を頼む手順

次は、Open Terminalに含まれるCodex連携部分が、初期化後にモデルの一覧を尋ねるメッセージを読みやすく整形した例だ。

```json
{
	"id": 2,
	"method": "model/list",
	"params": {
		"cursor": null
	}
}
```

JSONでは波括弧が項目のまとまり、コロンの前が項目名、後ろが値だ。`2` は数、引用符の付いた `"model/list"` は文字列、`null` は値がないことを表す。複数の値を順番に並べるときは角括弧で囲み、配列と呼ぶ。

JSON-RPCでは、この形を使って相手の処理を呼ぶ。上の例の `id` は返答を照合するための番号。`method` は呼ぶ処理、`params` はその処理に渡す条件だ。`cursor` は続きを取得するときの目印で、最初は空にしている。通常の成功応答では対応する番号と `result` が戻る。応答を求めない通知にはこの番号がない。CodexのApp ServerではJSON-RPCの規約に沿いながら、上のようにバージョン欄を省く。

### 最後の一区間は、二つのプログラムを直接つなぐ

<Lab kind="pipes" />

プログラムが文字を受け取る標準入力がstdin、結果を書く標準出力がstdout、診断を書く標準エラー出力がstderr。PowerShellから実行するとキーボードや画面につながっているこれらの経路を、プログラム同士でつなぐこともできる。データを受け渡すこの通路をパイプと呼ぶ。

ここではOpen Terminalが起動したCodexの標準入力へ、先ほどのJSONを実際には一行にまとめ、最後に改行を書き込む。Codexの標準出力から、一行ずつ返答を読む。これがstdio方式で、Codex用にもう一つTCPポートを開く必要がない。ログと返答を混ぜるとJSONを読み取れなくなるため、診断の出力先も重要になる。

## 6. Open Terminalを入れる前に、二つの入口を試す

ここからは、すでにブラウザでOpen WebUIにログインでき、同じWindows利用者がPowerShellからCodexを使える場合の手順だ。先にどちらかが起動しない場合は、それぞれを単独で直してからつなぐ。ローカルLLMを一つも入れていないPCでもCodex接続は試せる。

### どの版を使ったか

| 部品          | この記録の環境 | 先に確かめたいこと                   |
| ------------- | -------------- | ------------------------------------ |
| Windows       | x64版          | この下の自作例はWindows専用          |
| Open WebUI    | 0.14.0         | 管理者としてMachinesを設定できる     |
| Codex CLI     | npm版 0.177.4  | 同じ利用者でログイン済み             |
| Python        | 3.11.18        | 新しい仮想環境を作れる               |
| uv            | 0.13.13        | Pythonの環境とパッケージを管理できる |
| Open Terminal | 0.19.3         | この章で新たに追加する               |

バージョン番号は検証の記録で、必ず入れるべき最新版という意味ではない。手元の版で画面名や保存形式が異なる場合は、[Open WebUIの公式接続手順](https://docs.openwebui.com/getting-started/quick-start/connect-an-agent/)を優先してほしい。この記事ではマシンを追加するためにOpen WebUIを再インストールしない。

PowerShellを開き、次を一行ずつ実行する。先頭の `PS` や現在地を示す表示は入力に含めない。

```powershell
Get-Location
Get-Command codex -All
codex.cmd --version
codex.cmd login status
codex.cmd app-server --help
uv --version
```

`Get-Location` は現在のフォルダーを表示する。`Get-Command` は名前から実行候補を探し、`-All` は同じ名前の候補をまとめて表示する。ここで重要なのは、普段使っている版と、あとでOpen Terminalに渡す実行ファイルが同じ配布物かどうかだ。

今回の `login status` は `Logged in using ChatGPT` だった。未ログインなら `codex.cmd login` を実行し、ChatGPTでのログインを選んで再確認する。APIキーでのログインを使っている人はここでいったん止まり、どちらの契約で使うかを確認しよう。`--help` は使い方を表示して終了するため、サーバーを常駐させずにコマンドの有無が分かる。

### 保存場所を自分で決める

エクスプローラーで、これから使う空のフォルダーを一つ作り、その場所でPowerShellを開く。この例でいう「親フォルダー」はそこを指す。ユーザー名やドライブ名は何でもよい。会社の共有ドライブやWebに公開されるフォルダーは避ける。

<Lab kind="tree" />

`OpenTerminal` には起動用のプログラムを、`launch` には起動手順を、`workspace` には試しに変更してよい原稿を置く。認証情報を持つWebUIの保存場所を作業場所の中に入れない。すでに使っているOpen WebUIのデータはそのままにする。

```powershell
$root = (Get-Location).Path
$terminal = Join-Path $root 'OpenTerminal'
$launch = Join-Path $root 'launch'
$work = Join-Path $root 'workspace'
New-Item -ItemType Directory -Force -Path $terminal,$launch,$work | Out-Null
Set-Location $terminal
uv venv .venv --python 3.11
if ($LASTEXITCODE -ne 0) { throw 'venv failed' }
uv pip install --python .\.venv\Scripts\python.exe 'open-terminal==0.19.3'
if ($LASTEXITCODE -ne 0) { throw 'install failed' }
.\.venv\Scripts\open-terminal.exe run --help
```

最初の `$root` は現在地を覚える変数だ。`Join-Path` で親と子の名前をつなぐと、ドライブ名を書かずに済む。`Set-Location` の後はOpenTerminalフォルダーが現在地になる。先頭の `.\` はここから、`..\` は一つ上から探すという意味だ。

uvはPython用の環境や、誰かが作った部品をまとめたパッケージを管理する道具だ。[uvの仮想環境](https://docs.astral.sh/uv/pip/environments/)を作ると、その環境で使うPythonと追加部品を分けて管理できる。WebUI本体と同じ環境に追加して依存ライブラリの版を入れ替えてしまう事態を避けるため、専用にした。

`--python 3.11` はPythonの系列を指定し、次の `--python` は部品を入れる実体を指定する。`==0.19.3` で本体の版を固定している。依存部品の全バージョンまで固定する指定ではない。`$LASTEXITCODE` は直前の外部プログラムが返した終了番号。異常があれば後ろの操作に進まず、表示された原因を先に調べる。

| できたもの                  | 中身と開き方                                                             |
| --------------------------- | ------------------------------------------------------------------------ |
| `.venv`                     | 仮想環境を収めたフォルダー。先頭の点は名前の一部                         |
| `Scripts\python.exe`        | この環境のPythonを起動するWindows実行ファイル                            |
| `Scripts\open-terminal.exe` | 今回インストールした部品を起動する入口                                   |
| `Lib\site-packages`         | 外部パッケージの置き場所。ここに標準のCodex連携コードもある              |
| `.py` と `.pyc`             | 人が読むPythonソースと、実行用に変換した命令のキャッシュ。編集対象は前者 |
| `.dll` と `.pyd`            | Windowsの共有部品と、Pythonから読み込む拡張部品。通常は直接起動しない    |

### 自作スクリプトを使わずに試す方法

ここから二つの進み方がある。画面から接続する人は **A**、今回作った仕組みを再現する人は **B** を選ぶ。

<Lab kind="choose" />

**A　標準起動。** 新しいOpenTerminalフォルダーの中で実行する。下の例では自分で管理するパスワード管理ツールなどで、別のサービスと共用しない十分に長いランダムな鍵を作っておく。入力時に文字を画面へ出さないようにする。同じ鍵を第8章の管理画面で使う。

```powershell
$work = (Resolve-Path ..\workspace).Path
$secret = Read-Host 'Open Terminal key' -AsSecureString
$env:OPEN_TERMINAL_API_KEY = [Net.NetworkCredential]::new('', $secret).Password
try {
    if ([string]::IsNullOrWhiteSpace($env:OPEN_TERMINAL_API_KEY)) { throw 'Empty key' }
    $env:OPEN_TERMINAL_AGENTS = 'codex'
    $env:PYTHONUTF8 = '1'
    .\.venv\Scripts\open-terminal.exe run --host 127.0.0.1 --port 8000 --cwd "$work"
} finally {
    Remove-Item Env:OPEN_TERMINAL_API_KEY -ErrorAction SilentlyContinue
}
```

`run` は起動、`--host` は待ち受けるアドレス、`--port` は番号、`--cwd` は最初の作業場所だ。空白のあるパスを一つの引数として扱えるように引用符で囲んだ。このウィンドウは起動中なので、次の確認には別のPowerShellを使う。終了するときは実行中の依頼がないことを確認してCtrl+Cを押す。鍵は起動中のプロセスで必要になる。画面に出さないことと、PC内で復号不能であることは別だ。

この最小例は標準の機能設定を多く残す。今回と同じ機能制限にしたい場合は、次章の設定表と照らし合わせて起動環境をそろえる。Aのまま進む場合は第8章の管理画面へ。Bに切り替える場合は、**先にAを終了**する。

## 7. Bはserve.pyで鍵と権限と起動場所を揃える

**標準手順は第8章のAへ。** 

`serve.py` は、Open Terminalを毎回同じ条件で起動するために書いたPythonファイルだ。ダウンロードしたOpen Terminalの中を探しても見つからない。第6章で作ったOpenTerminalフォルダーに置く。編集するときはUTF-8のプレーンテキストで保存し、拡張子が `.py.txt` になっていないかを見る。

**ここからはBの手順。** 初回に限ってOpen WebUIのSQLiteを直接更新する方式を含む。標準の管理画面で設定できる場合はそちらを勧める。書き込みを伴う `setup` は、次章でバックアップと条件を確認するまで実行しない。

### 目的によって四つの動作を切り替える

<Lab kind="modes" />

日常的に使うのは `run` だ。毎朝新しい鍵を作ったら、ブラウザ側に記録されている昨日の鍵と食い違ってしまう。そこで初回だけ鍵を作り、翌日からは同じ保存先を参照するようにした。

### 公開用に変えた場所

実機では作業フォルダーとデータベースの位置が決まっていた。掲載版では `CODEX_WORK` と `WEBUI_DB` で変更できる。指定がなければ、前者は親フォルダーの下のworkspace、後者は同じ親にあるOpenWebUIのdataの下を探す。さらに、実行ファイルを一意に決められないときの停止、既存ポートとの衝突確認、登録前の検査、意図しない宛先への転送拒否を加えた。以下はその掲載版の全文だ。

[掲載コード一式をダウンロードする（ZIP）](/examples/open-webui-codex/code.zip)　展開して内容を確認してから使う。秘密鍵、データベース、モデル本体は含めていない。

```python
"""Windows x64 / npm Codex / Open WebUI 0.14.0 / Open Terminal 0.19.3"""
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORK = Path(os.getenv("CODEX_WORK", ROOT.parent / "workspace")).resolve()
DB = Path(os.getenv("WEBUI_DB", ROOT.parent / "OpenWebUI/data/webui.db")).resolve()
HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}"
ID = "codex-local"
NAME = "Codex (Windows)"


def find_codex():
    override = os.getenv("CODEX_EXE")
    if override:
        exe = Path(override)
        if not exe.is_absolute() or not exe.is_file():
            raise FileNotFoundError("Check CODEX_EXE")
        return exe
    npm = Path(os.environ["APPDATA"]) / "npm/node_modules/@openai/codex"
    vendor = npm / "node_modules/@openai/codex-win32-x64/vendor"
    hits = [p for p in vendor.glob("*/bin/codex.exe") if p.is_file()]
    if len(hits) != 1:
        raise RuntimeError("Set CODEX_EXE to one absolute path")
    return hits[0]


def connections(db):
    row = db.execute(
        "SELECT value FROM config WHERE key='machines.connections'"
    ).fetchone()
    if not row or not isinstance(json.loads(row[0]), list):
        raise RuntimeError("Unsupported config. Use the admin screen.")
    return json.loads(row[0])


def saved():
    with closing(sqlite3.connect(DB.as_uri() + "?mode=ro", uri=True)) as db:
        return connections(db)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def get(key, route):
    req = urllib.request.Request(
        URL + route, headers={"Authorization": "Bearer " + key}
    )
    client = urllib.request.build_opener(
        urllib.request.ProxyHandler({}), NoRedirect()
    )
    with client.open(req, timeout=65) as response:
        return json.load(response)


def verify(key):
    cwd = Path(get(key, "/files/cwd")["cwd"]).resolve()
    agents = get(key, "/agents?provider=codex")["agents"]
    models = [m["id"] for a in agents if a["id"] == "codex"
              for m in a["models"]]
    if cwd != WORK or not models:
        raise RuntimeError("Check workspace or Codex login")
    try:
        get("invalid", "/files/cwd")
    except urllib.error.HTTPError as error:
        if error.code not in (401, 403):
            raise
    else:
        raise RuntimeError("Authentication required")
    print("Workspace:", cwd, "Codex models:", len(models), "Auth: OK")


def launch(key):
    if not WORK.is_dir():
        raise FileNotFoundError("Check CODEX_WORK")
    with socket.socket() as sock:
        sock.bind((HOST, PORT))
    env = {k: v for k, v in os.environ.items()
           if not k.upper().startswith(
               ("OPENAI_", "OPEN_TERMINAL_", "CODEX_", "WEBUI_", "ANTHROPIC_")
           )}
    env.update(
        PYTHONUTF8="1", PYTHONIOENCODING="utf-8",
        OPEN_TERMINAL_API_KEY=key,
        OPEN_TERMINAL_CODEX_COMMAND=str(find_codex()),
        OPEN_TERMINAL_ENABLE_AGENTS="true",
        OPEN_TERMINAL_AGENTS="codex",
        OPEN_TERMINAL_ENABLE_BROWSER="false",
        OPEN_TERMINAL_ENABLE_DESKTOP="false",
        OPEN_TERMINAL_ENABLE_NOTEBOOKS="false",
        OPEN_TERMINAL_ENABLE_TERMINAL="false",
        OPEN_TERMINAL_FILE_BROWSER_ROOT=str(WORK),
        OPEN_TERMINAL_LOG_DIR=str(ROOT / "logs"),
    )
    (ROOT / "logs").mkdir(exist_ok=True)
    exe = ROOT / ".venv/Scripts/open-terminal.exe"
    with open(ROOT / "logs/service.log", "ab") as log:
        return subprocess.Popen(
            [str(exe), "run", "--host", HOST, "--port", str(PORT),
             "--cwd", str(WORK)],
            cwd=WORK, env=env, stdin=subprocess.DEVNULL,
            stdout=log, stderr=log, creationflags=subprocess.CREATE_NO_WINDOW,
        )


def register(key):
    machine = dict(id=ID, name=NAME, url=URL, auth_type="bearer",
                   key=key, enabled=True, config=dict(access_grants=[]))
    with closing(sqlite3.connect(DB.as_uri() + "?mode=rw",
                                 uri=True, timeout=10)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        admins = db.execute(
            "SELECT count(*) FROM user WHERE role='admin'"
        ).fetchone()[0]
        if admins != 1 or connections(db):
            raise RuntimeError("Need one admin and an empty machine list")
        db.execute(
            "UPDATE config SET value=?, updated_at=? "
            "WHERE key='machines.connections'",
            (json.dumps([machine]), int(time.time())),
        )


def setup(save):
    if save and saved():
        raise RuntimeError("Machines already configured")
    key = secrets.token_urlsafe(40)
    child = launch(key)
    try:
        for _ in range(75):
            if child.poll() is not None:
                raise RuntimeError("See logs/service.log")
            try:
                get(key, "/files/cwd")
                break
            except urllib.error.HTTPError:
                raise
            except urllib.error.URLError:
                time.sleep(1)
        else:
            raise TimeoutError("Start timed out")
        verify(key)
        if save:
            register(key)
            print("Registered", NAME)
    finally:
        if child.poll() is None:
            subprocess.run(
                ["taskkill", "/PID", str(child.pid), "/T", "/F"],
                stdout=subprocess.DEVNULL, check=True,
            )


def main(mode):
    if mode in ("probe", "setup"):
        setup(mode == "setup")
        return
    if mode not in ("run", "check"):
        raise SystemExit("Use probe, setup, run or check")
    rows = [x for x in saved() if x.get("id") == ID
            and x.get("url") == URL and x.get("enabled")
            and x.get("auth_type") == "bearer" and x.get("key")]
    if len(rows) != 1:
        raise RuntimeError("Check the machine ID, URL and bearer key")
    key = rows[0]["key"]
    if mode == "check":
        verify(key)
    else:
        sys.exit(launch(key).wait())


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "run")
```

### 起動すると、どの順番で読まれるか

ファイルの先頭から関数の中をすべて実行するわけではない。`import` は必要な部品を読み込み、`def` は後から呼べる処理に名前を付ける。末尾の `if __name__ == "__main__"` はこのファイルを直接実行したときの入口で、コマンドの二つ目の語を `main` に渡す。引数を省いたときは `run` になる。

<Lab kind="source" />

**find_codex。** Windows用npm版の配置から候補を探す。一つなら使い、ゼロまたは複数なら勝手に決めない。別のインストール方法を使った人は、第9章で確認した信頼できる実行ファイルの絶対パスを `CODEX_EXE` に指定する。`CODEX_HOME` はCodexの設定や状態の置き場なので、原稿を置くフォルダーとは分ける。

**saved と connections。** `mode=ro` は読み取り専用。`config` という表から決まった名前の行を読む。見つからない場合に空のデータベースを新しく作って進めると、別の場所を見ていることに気付けない。登録時にも既存のファイルだけを開く `mode=rw` を使っている。

**launch。** 環境変数はプログラムを起動するときに渡せる名前付きの値だ。親の設定をコピーしてから接続に不要な一部の変数を外し、この子プロセス専用の値を加える。`subprocess.Popen` のリストには、実行ファイルと引数を別々に並べる。空白を含むパスも一つの要素になる。起動を頼んだPythonを親、起動されたOpen Terminalを子と呼ぶ。

| 設定                                | 今回の指定               | 指定した理由                                                  |
| ----------------------------------- | ------------------------ | ------------------------------------------------------------- |
| ホストとポート                      | 127.0.0.1、8000          | 待受先をPC内のIPv4に固定。変更時は登録URLとバッチ側も合わせる |
| 作業開始場所                        | WORK                     | 何も選ばずに開いたときの現在地を明確にする                    |
| OPEN_TERMINAL_API_KEY               | 初回に生成               | 起動のたびに同じ鍵を渡す                                      |
| OPEN_TERMINAL_CODEX_COMMAND         | 検出した実行ファイル     | 別の版を拾わないようにする                                    |
| ENABLE_AGENTS と AGENTS             | true、codex              | エージェント機能を有効にし、対象をCodexに限定                 |
| ENABLE_TERMINAL と ENABLE_NOTEBOOKS | false                    | この版で標準有効の通常端末とノートブックを使わない            |
| ENABLE_BROWSER と ENABLE_DESKTOP    | false                    | ブラウザ操作とデスクトップ操作を明示的に無効化                |
| FILE_BROWSER_ROOT と LOG_DIR        | 作業場所、専用ログ置き場 | ファイル表示と動作記録の場所を指定する                        |

表の後半は共通の接頭辞 `OPEN_TERMINAL_` を省略した。実際に渡す名前はコードの `env.update` にすべて書いてある。通常端末を無効にしても、Codex自身が使うコマンド実行機能は残る。

**verify。** `/files/cwd` から返った現在地が指定どおりか、`/agents` にCodexのモデルが一つ以上あるかを調べる。さらに、意図的に別の鍵を一度送って拒否されることも確かめる。ここではAIに文章の生成を依頼していない。接続できることと、実際に一問に答えられることは第13章で分けて確かめる。

**setup と register。** 一時起動した子の準備を待ち、検査に通った場合だけ登録へ進む。`finally` は途中で例外が発生しても後片付けをする部分だ。一時起動した子だけを、子のPIDを指定して終了する。PIDは起動中のプロセスに割り当てられた番号。`/T` はその子孫も含める指定、`/F` は強制終了なので、この試験中に別の仕事をさせない。ほかの8000番の利用者を探して勝手に停止する処理はない。

### 最初の起動を止めたのは、警告文の一文字だった

実際の初回は `UnicodeEncodeError: 'cp932' codec can't encode character` で止まった。起動時に警告の記号をログに書こうとして、出力側が使っていたWindowsの文字コードで表せなかった。通信を調べる前に、ログの最後を読んだのが手掛かりになった。

文字コードとは、文字を数値の並びで保存する取り決めだ。掲載コードの `PYTHONUTF8=1` はPythonのUTF-8モードを有効にし、`PYTHONIOENCODING=utf-8` は標準入出力の文字コードを指定する。PC全体の言語設定は変えず、今回起動する子に渡した。

```powershell
.\.venv\Scripts\python.exe .\serve.py probe
Get-Content .\logs\service.log -Encoding UTF8 -Tail 20
```

起動中は接続拒否を待ち直すが、HTTPの401や403が届いたら再試行せず、宛先と鍵を確認する。作業場所とモデル数、`Auth: OK` が出て、プロンプトに戻れば試験は終了だ。ログには環境固有の情報が残る可能性がある。画面を共有する前にパス、鍵、会話内容を取り除こう。

## 8. マシン登録で接続先と認証鍵を照合する

登録では接続先と認証鍵が食い違っていないか照合する。管理画面で済ませるAと、検証環境で自作登録するBを一方に絞る。

### A　管理画面からつなぐ

標準の方法で起動したOpen Terminalを動かしたまま、Open WebUIに管理者でログインする。管理者用の設定にある **Integrations（連携）→ Machines（マシン）→ ＋** を開く。通常のOpenAI互換モデル用の接続欄とは場所が違う。画面の名前は翻訳や版によって異なる。

<Lab kind="settings" />

接続名は利用者が画面で読む名前、IDは設定を区別するための名前だ。IDが自動で決まる画面なら、標準の手順ではそのままでよい。URL欄にはOpen WebUIのサーバーから届くOpen Terminalのアドレスを指定する。今回の例は `http://127.0.0.1:8000`。ここにモデル用の `/v1` や管理ページの `/docs` は付けない。

認証方法はBearerを選び、起動時に使った鍵そのものをキー欄へ入れる。保存後は管理者だけが利用できる範囲であることを確認する。これでAは登録完了だ。**この先のBの登録を重ねて行わない。** 第10章のマシン選択へ進める。

### どうやって相手を確かめているのか

Bearer認証では、鍵を持つ側が要求のヘッダーにその値を添える。ヘッダーとは、本文をどう扱うかなどの付帯情報を入れる場所だ。実際の鍵を伏せたイメージは次のとおり。

```text
GET /files/cwd HTTP/1.1
Host: 127.0.0.1:8000
Authorization: Bearer <この端末専用の鍵>
```

Open Terminalは起動時に受け取った鍵と照合する。URLとポートが合っていても鍵が合わなければ、作業フォルダーを知らせてもらえない。逆に、持っているだけで使える鍵をログやチャットに貼ると、意図しない相手にも渡ってしまう。ここへChatGPTのパスワードやOpenAIのAPIキーを入力する必要はない。

### B　実機で自動登録したときの条件

このPCではOpen WebUIがSQLiteを使っていた。SQLiteはデータを表の形で管理するデータベースで、主な内容は `webui.db` というファイルに入る。表の名前は `config`。今回の版では、設定項目名の列が `key`、内容が `value`、更新時刻が `updated_at` だった。

そのうち `machines.connections` という行だけを扱った。初回は値が `[]`、つまり接続の件数がゼロだった。登録後は次のような形になった。**構造の説明用で、貼り付ける設定ではない。**

```json
[
	{
		"id": "codex-local",
		"name": "Codex (Windows)",
		"url": "http://127.0.0.1:8000",
		"auth_type": "bearer",
		"key": "<非掲載>",
		"enabled": true,
		"config": { "access_grants": [] }
	}
]
```

二つの `key` に注意したい。表の列名としてのkeyは設定を探す名前で、JSON内のkeyは接続に必要な秘密だ。この版のマシン接続では、空の `access_grants` は一般の利用者に権限を渡さない管理者限定の扱いになる。別のソフトや版でも同じ意味とは限らない。

<Lab kind="keys" />

Bでは、**単独利用の検証環境で、Open WebUIの保存先と版が確かめられる場合** に限り次へ進む。共有環境、別のデータベース、すでにマシンがある場合は管理画面を使う。実行中の会話と作業を終え、Open WebUIを通常の方法で停止する。停止を確認してからデータフォルダー全体を、利用者本人だけが読める公開対象外の場所へコピーする。SQLiteでは本体と一緒に補助ファイルを使う場合があるためだ。

次の例はOpenTerminalフォルダーから実行する。入力するのは自分のOpen WebUIが使っている既存ファイルのパス。バックアップ先には既存データフォルダーの外にある、アクセス制限済みの別フォルダーを選ぶ。

```powershell
$env:WEBUI_DB = (Resolve-Path -LiteralPath (Read-Host 'webui.db full path') -ErrorAction Stop).Path
$data = Split-Path -Parent $env:WEBUI_DB
$backupRoot = (Resolve-Path -LiteralPath (Read-Host 'Private backup folder') -ErrorAction Stop).Path
$backup = Join-Path $backupRoot ('webui-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
if ($backup.StartsWith($data + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Choose another folder' }
Copy-Item -LiteralPath $data -Destination $backup -Recurse -ErrorAction Stop
if (!(Test-Path (Join-Path $backup 'webui.db'))) { throw 'Check backup' }
.\.venv\Scripts\python.exe .\serve.py setup
```

掲載版は、起動と認証の検査を終えるまで書き込まない。さらに書き込み開始時に管理者が一人で、接続一覧が空のままかをもう一度確かめる。SQLiteのトランザクションとは、ひとまとまりの変更を確定するか取り消すか選べる仕組み。`BEGIN IMMEDIATE` で書き込みを確保し、確認途中で失敗したら更新を確定しない。以前の版で見かけた別の列名に読み替えて強行するのは避けたい。

`Registered Codex (Windows)` の表示後、一時的なOpen Terminalは終了する。次は同じPowerShellで通常起動する。

```powershell
.\.venv\Scripts\python.exe .\serve.py run
```

別のPowerShellで、同じフォルダー、同じ保存先と作業場所を指定して確認する。環境変数は別のウィンドウに自動でコピーされないため、既定の場所を変更したらそちらでも指定する。

```powershell
.\.venv\Scripts\python.exe .\serve.py check
```

成功したらOpen WebUIを普段の方法で起動する。登録を戻したいときは、管理画面から対象の接続だけを外すのが先だ。データ全体を復元すると、バックアップ後の会話も元に戻る。復旧が必要な場合は停止し、現在のデータも別名で保全してから、同じ版でバックアップを戻す。

## 9. Open TerminalがCodexを起動する仕組み

Open Terminalはcodex app-serverを起動する。どの実行ファイルを、どのユーザーで動かすのかがずれると同じコマンドでも結果が違う。

### どのファイルが動いたのか

Windowsでnpm版を入れると、同じ名前の `codex.ps1` と `codex.cmd` が見つかることがある。前者はPowerShellが読むスクリプト、後者はWindowsのコマンド処理系が読むスクリプトだ。どちらも、パッケージが提供するコマンドを起動する入口になる。今回Open Terminalへ渡したのは、配布物の中にあるWindows x64の `codex.exe` だった。

<Lab kind="process" />

Node.jsはJavaScriptをブラウザの外で動かす実行環境。npmはパッケージを配布・導入する道具だ。次の例で、npmが管理する共通の置き場所から、この版の実行ファイルを確認できる。

```powershell
$modules = npm.cmd root -g
$package = Join-Path $modules '@openai\codex'
Get-ChildItem -LiteralPath $package -Recurse -Filter codex.exe |
    Select-Object -ExpandProperty FullName
```

`-g` は特定のプロジェクトだけで使う場所とは別の、グローバルな導入先を指定する。`|` は前の処理で見つかったファイルの情報を次へ渡す。複数の候補があれば、入手元と版を確認する。見つからなければ別の配布方式や版の可能性がある。実行ファイルだけをよく分からない場所からコピーして補うのは避ける。

### 人向けの入口と、プログラム向けの入口

```powershell
codex
```

普段はこちらで、文字を入力する対話画面が開く。Open Terminalの標準アダプターは、特定のソフトごとの起動方法を知っている部品だ。Codexを選ぶと、この部品は次の引数を実行ファイルへ渡す。

```powershell
codex app-server --listen stdio://
```

`app-server` は他のアプリから使う機能、`--listen` は通信方法の指定、`stdio://` は第5章で見た標準入出力だ。この例を手で打って無言になっても故障とは限らない。JSON形式の入力を待っている状態だ。確認だけなら `--help` で十分。Open Terminalが使っているプロセスとは別に、手で常駐させる必要はない。

[Codex App Serverの仕様](https://developers.openai.com/codex/app-server/)にあるとおり、初期化、会話、承認、処理中の出来事を扱える。今回の接続に、CodexをMCPサーバーとして公開する操作は必要なかった。

### 普段のCLIと、何が共通になるのか

| 要素                      | 読み取る場所・タイミング                  | 同じにならない例                         |
| ------------------------- | ----------------------------------------- | ---------------------------------------- |
| ChatGPTログイン           | Codexを起動する利用者の認証状態           | 別のWindows利用者、別のコンテナ          |
| `.codex` と `config.toml` | Codexが参照する設定の置き場と設定ファイル | 別のホーム、起動時の指定、個別会話の設定 |
| `AGENTS.md`               | 作業場所に関係する指示文                  | 別のフォルダーから開始した               |
| MCP                       | 設定された外部の道具を呼ぶ仕組み          | 接続先が停止中、対象が無効               |
| Hooks                     | 特定の操作の前後に呼ぶ処理                | 未承認、フックが無効、対象外の操作       |
| Skills                    | 作業に応じて読む手順や資料                | 未導入、適用条件に合わない               |

この例の `serve.py` は、親から渡された `CODEX_` で始まる環境変数を子に持ち込まない。自分の環境で `CODEX_HOME` を変更している場合、その値も外れることになる。デスクトップ版とCLIの両方がある場合も、実際に選んだ実行ファイル、実行ユーザー、作業場所の三つをそろえてから比べる。

## 10. 候補が出てもモデルが応答できるとは限らない

最初、私は上のモデル検索欄で「Astra」と入力していた。ところが、その検索欄が調べるのは、今の画面がすでに知っている候補だ。まだ取得していない名前はいくら検索しても見つからない。

<Lab kind="discovery" />

マシンを選ぶと、Open WebUIは必要に応じて作業場所を取得し、Open Terminalへ `/agents` を問い合わせる。確認した版では、Codex向けの部品がApp Serverに `initialize` を送り、応答を受けて `initialized` を伝える。次に `model/list` を呼び、続きの目印が返れば次のまとまりも取得する。

返る情報にはモデルの識別子、表示名、対応する推論強度などがある。Open WebUIは応答を受け取り、例えば `codex/` と `gpt-6.3-astra` を組み合わせて一覧に表示する。モデル名を自作スクリプトの中に九つ手入力したわけではない。

**実機ではCodex側から9件を取得した。** これはそのときの版と利用環境で取得した件数だ。全員が同じ名前や同じ件数になるとは限らない。モデルが表示されること、実際に利用可能なこと、そのモデルがPCのGPUに載っていることも、それぞれ別の話になる。

### モデル名の横にある推論の設定

モデル名のほかに `medium` や `high` が表示されることがある。これは対応モデルの推論にどれくらい労力をかけるかという設定だ。使える選択肢はモデルによって異なり、強く設定すれば正解が保証されるものでもない。今回の通常のCLI設定はmedium。ブラウザの個々の会話で実際に使われる値は、モデルコントロールとその依頼の記録で確認する。

## 11. 文章が自然でも出荷日が到着日に変わっていたら誤り

第10章は候補を調べる処理だった。ここからは、実際に一つ選んでメッセージを送ったときの話だ。例として、作業場所にある `reply.md` という原稿を使う。

> 「金曜に出荷予定です」を丁寧に直してください。到着日は約束しないでください。変更するのは reply.md の一文だけです。

<Lab kind="session" />

Open WebUIは新しい実行のために `POST /agents/codex/sessions` を送り、発行されたセッションIDを使って `/agents/sessions/…/connect` に接続する。ここでは長いIDを「…」で示した。実行中のCodexプロセスと入出力をやり取りするための接続と、後から続けられる会話の記録は区別されている。

| 名前         | この例での意味                                   | いつ変わるか                             |
| ------------ | ------------------------------------------------ | ---------------------------------------- |
| セッション   | 接続先で動くエージェントと通信するための実行単位 | 実行先への再接続など                     |
| スレッド     | Codex側で続けられる一つの会話                    | 新規会話を作ると別のIDになる             |
| ターン       | 一つの依頼に答えるまでの処理                     | 「やはり元に戻して」と送るのは次のターン |
| コンテキスト | モデルが今回の判断に使う入力                     | 原稿や検査結果を追加すると変わる         |

初回には `thread/start`、以前の会話を再開する場合には `thread/resume` が使われる。個別の依頼は `turn/start` で始まる。一つのターンの中で「ファイルを読む」「変更する」「差分を見る」という道具の呼び出しが何度も起こり得る。

### AIの返事と、ディスクに残った事実

<Lab kind="diff" />

プラスの行が「金曜日にお届けする予定です」なら、文章は丁寧でも依頼に失敗している。出荷する側が決められる日と、荷物が相手に届く日は違うからだ。さらに、チャットに正しい文案が表示されても、元ファイルを読み戻すまでは保存の成否は分からない。

今回はこの区間に、必要に応じてローカルモデルを呼ぶ手順を加えている。MCPは外部の道具を呼び出すための規格で、独自のバッチは別の呼び出し方法だ。実際に第13章の検証で使ったのは後者で、**Open Terminalを入れただけで、ローカルモデルに仕事が自動配分されることはない。**

## 12. 起動を自動化する前に、ポートの使用者を確かめる

### 個別起動は4行から始まった

`.bat` はWindowsのコマンド処理系に、上から実行してほしい手順を記すテキストファイルだ。掲載版は、実機の4行に作業場所の既定値を指定する1行を足した。Bの登録を終えた環境で使う。保存先は `launch\start-open-terminal.bat` だ。

```batch
@echo off
setlocal
cd /d "%~dp0..\OpenTerminal" || exit /b 1
if not defined CODEX_WORK set "CODEX_WORK=%CD%\..\workspace"
".venv\Scripts\python.exe" "serve.py" run
```

`@echo off` でコマンドそのものの繰り返し表示を抑え、`setlocal` でこの処理の設定を外に残さない。`%~dp0` はバッチ自身が置かれたドライブとフォルダーだ。ファイルをダブルクリックした場所に依存せず、隣のOpenTerminalへ移動できる。`cd /d` はドライブも含めた移動。`|| exit /b 1` は失敗したら以降を実行しないという意味だ。

既定と違う `WEBUI_DB`、`CODEX_WORK`、`CODEX_EXE` を使う場合、PowerShellを閉じた後のダブルクリック起動にはその値が残らない。バッチの `setlocal` の直後に、実際に必要なものだけを指定する。次は親の下に保存場所と作業場所を用意した場合の例だ。

```batch
set "WEBUI_DB=%~dp0..\OpenWebUI\data\webui.db"
set "CODEX_WORK=%~dp0..\workspace"
```

### 既存の start-all.bat には何を加えたか

実機の変更点は次の二つ。最初の追加行はOpen WebUIを起動する直前、二つ目はすでにポートが使われているときの処理にある。後者がないと、起動中のOpen TerminalにもStrata専用の設定ファイル検査を行ってしまう。

```diff
 call :service 8082 inkling
+call :service 8000 open-terminal
 call :service 3000 openwebui

+if "%2"=="open-terminal" exit /b 0
 if "%2"=="openwebui" exit /b 0
```

<Lab kind="boot" />

次が掲載版の全文。既存のローカルモデル用バッチを持たない読者もいるので、対応するファイルがあるものだけを呼び出す。Strataの設定場所の照合も固定ドライブから、このバッチ自身の場所に変更した。前提となる起動ファイル名と番号が異なる場合は、自分の設定と照合する。すでに一括起動を使っている人は元のファイルを別名で残し、必要な差分だけを反映する。

```batch
@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist logs mkdir logs
set "LAUNCH_DIR=%CD%"
if exist start-qwen4.bat call :service 8080 qwen4
if exist start-flashnext.bat call :service 8081 flashnext
if exist start-inkling.bat call :service 8082 inkling
call :service 8000 open-terminal
if exist start-openwebui.bat call :service 3000 openwebui
echo Open http://127.0.0.1:3000 after startup.
if defined warn echo [%date% %time%] Check existing server profiles. >>logs\startup.log
exit /b 0

:service
netstat -ano -p tcp | findstr /R /C:":%1 .*LISTENING" >nul
if errorlevel 1 (
  echo [START] %2 on %1
  powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; Start-Process -FilePath $env:ComSpec -WindowStyle Hidden -WorkingDirectory (Get-Location).Path -ArgumentList '/d /c start-%2.bat <nul >>logs\%2.log 2>&1'"
  if errorlevel 1 echo [ERROR] %2 launch failed >>logs\startup.log
  exit /b 0
)
echo [SKIP] Port %1 already in use. Leaving the listener running.
if "%2"=="open-terminal" exit /b 0
if "%2"=="openwebui" exit /b 0
powershell.exe -NoProfile -Command "$p=Get-NetTCPConnection -State Listen -LocalPort %1 -ErrorAction SilentlyContinue; foreach($item in $p){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$item.OwningProcess) -ErrorAction SilentlyContinue; if($proc.CommandLine -and $proc.CommandLine.Contains((Join-Path $env:LAUNCH_DIR '%2.json'))){exit 0}};exit 1"
if errorlevel 1 (
  echo [CHECK] Cannot confirm %2.json on %1. For automatic switching, close the old server and run start-all again. >>logs\startup.log
  set warn=1
) else (
  echo [OK] %2 uses the switching profile.
)
exit /b 0
```

`call :service 8000 open-terminal` は、同じファイルの中の `:service` へ移り、8000を一番目の引数 `%1`、open-terminalを二番目の引数 `%2` として渡す。こうすると `start-%2.bat` が `start-open-terminal.bat` になる。

`netstat -ano -p tcp` でTCPの接続、番号、PIDを一覧にし、`findstr` で指定ポートの待ち受け行を探す。`if errorlevel 1` は直前の終了番号が1以上なら、という分岐だ。検索結果がない場合に起動するが、コマンドそのもののエラーもあり得る。画面の `[START]` は「起動を依頼した」という意味で、準備完了の保証ではない。

PowerShellの `Start-Process` で別のプロセスを起こし、`-WindowStyle Hidden` で起動用の黒い画面を増やさない。`<nul` はキーボード入力を渡さず、`>>` はログの末尾への追記、`2>&1` は標準エラーも標準出力と同じ先へ送る指定だ。

**ポートの使用中と、目的のサービスの稼働中は同じではない。** このバッチは既存の待ち受けを止めない。空き確認から起動までの間に別の処理がポートを確保することもある。起動直後に終了したら、launch 側のログと OpenTerminal 側の logs/service.log の両方を読む。8000番を別のプログラムが使っていてもスキップするため、後で起動元を確かめる必要がある。意図したOpen Terminalだと分からない相手に鍵を送らない。

## 13. 返事、ファイルの保存、プログラムの動作を別々に確かめる

返事が出てもファイルへ書けたとは限らない。さらにプログラムを実行し、在庫0を空でなく0として返せるか試す。

最初の試験は短い会話にした。マシンを選び、モデル欄から `codex/` で始まる候補を一つ選ぶ。私が使ったのは `codex/gpt-6.3-astra` だ。

> 接続テストです。ツールを呼ばず、ファイルの読み書きもせず「Codex 接続OK」とだけ返してください。

返事は「Codex 接続OK」だった。ここで分かるのは、ブラウザからの依頼が届き、返事を受け取れたことまで。まだファイルを書けることも、ローカルモデルを使えることも確認していない。

### 0が消える小さなプログラムを題材にした

商品の在庫数が `0` なら「在庫なし」という確定した答えだ。一方、未入力を表す `null` や `undefined` は、数が分からない状態。候補を順に見て、最初に確定した値を返す処理では、0で止まってほしい。そこで空の作業フォルダーを選び、次のように依頼できる。

> 現在の作業場所を先に確認してください。first-defined.cjs がなければ新しく作り、配列から null と undefined だけを飛ばして最初の値を返す firstDefined を書いてください。候補がなければ null を返してください。CommonJSの module.exports で公開し、ほかのファイルは変更しないでください。既存なら上書きせずに止めてください。

実機では一時ファイル名を使い、既存のローカル振り分け手順も指定した。次は実際に保存された関数で、掲載用にファイル名だけを短くした。Node.jsがCommonJS方式のプログラムとして読み込む拡張子が `.cjs` だ。

```javascript
function firstDefined(values) {
	for (const value of values) {
		if (value !== null && value !== undefined) {
			return value;
		}
	}
	return null;
}

module.exports = firstDefined;
```

`for ... of` は配列の要素を先頭から一つずつ読む。`!==` は種類も含めて等しくないことを確かめ、`&&` は左右がどちらも成り立つ場合だけ真になる。二つの条件に通った時点で `return` が関数を終わらせるので、後ろの数字に上書きされない。

<Lab kind="values" />

ここを `if (value)` とだけ書くと、JavaScriptの条件式で偽と扱われる `0`、`false`、空文字列も飛ばしてしまう。動いたように見えても、在庫が1と表示されてしまう。この違いを調べるファイルを同じ場所に `test.cjs` として保存する。テストは自分で内容を確認してから実行する。

```javascript
const assert = require('node:assert/strict');
const firstDefined = require('./first-defined.cjs');

const cases = [
	[[null, undefined, 0, 1], 0],
	[[false, true], false],
	[[], null],
	[[null, undefined], null],
	[['', 2], ''],
	[[null, 'ok'], 'ok']
];
for (const [input, expected] of cases) {
	assert.equal(firstDefined(input), expected);
}
console.log('Passed', cases.length);
```

```powershell
Get-Location
Get-Content -LiteralPath .\first-defined.cjs
node .\test.cjs
```

`require` が隣のファイルを読み、`assert.equal` が関数の答えと期待した値を厳密に比較する。違えばその場で例外が出る。最後まで進めば `Passed 6`。この6件は、最初に頼んだ3件に、すべて未入力、空文字列、文字列が見つかる場合を足したものだ。**実機で保存されたファイルを別途読み直し、6件すべて通過した。**

### Inklingが担当したと、何を見て判断したか

画面には依頼を受けたAstraの名前が表示された。これだけでは内部で別のモデルを使ったかは判断できない。今回のリポジトリには、処理の種類を受け取って宛先を選ぶ独自スクリプトがあった。`code` の依頼を受けると、Inklingの窓口に一度だけ下書きを頼む。返事は一時ファイルに保存し、Codexが確認した後に目的のファイルを作った。

<Lab kind="usage" />

| 記録で確認したもの                 |      値 | 読み方                                     |
| ---------------------------------- | ------: | ------------------------------------------ |
| Codex側のモデル応答記録            |     9件 | 同じ依頼でも道具の結果を見て次の判断をする |
| Astraの入力                        | 214,430 | 繰り返し参照された入力を含む               |
| うちキャッシュとして記録された入力 | 210,055 | すでに処理した情報を再利用した部分         |
| Astraの出力                        |     811 | 応答などで生成した量                       |
| Inklingへの下書き依頼              |     1回 | 入力66、出力261、合計327                   |
| Inklingの状態確認                  |     1回 | 入力19、出力8。下書きとは別に数えた        |

トークンはAIが文章などを処理する単位で、一文字が必ず一トークンとは限らない。今回はAstraの比較用に、214,430から210,055を引き、811を足して **5,186** とした。これは請求額でも、残り利用枠からそのまま減った数でもない。別のモデルの327も単純に同じ単価で比較できない。

このときは自動チェック用の二つのフックが未承認だった。そのため、読者が同じモデルを選べば自動的にInklingが呼ばれる、とは言えない。確認できたのは、明示した独自手順からInklingへ届き、生成結果が保存され、検査に通ったことだ。独自の分担設定がないPCでは、最初にCodex単体でファイルが作れるところまで確かめればよい。

## 14. ファイルがPCにあっても原稿の内容は外部に送られ得る

作業を頼む前に、原稿から外に出せない情報を取り除いておく。

<Lab kind="auth" />

Open WebUIへのログインは、画面を操作する人を確かめる。Open Terminalの鍵は、端末へ依頼してくるプログラムを確かめる。ChatGPTログインは、CodexがOpenAIのサービスを使うときの利用者を確かめる。パスワードを一か所で変えれば三つすべてが変わるという関係ではない。

### 「自分のPCだけ」で済む処理はどこまでか

仮に原稿に顧客のメールアドレスが入っていたとする。ディスクは自分のPCにあっても、Codexが該当部分を取り出してクラウドのモデルに判断を頼めば、その入力に情報が含まれ得る。ファイルの名前だけを最初に渡した場合にも、その後に道具が読み出した内容は別途考える必要がある。

| 場所                  | 残り得るもの                       | 実務での扱い                                 |
| --------------------- | ---------------------------------- | -------------------------------------------- |
| Open WebUI            | 依頼文、回答、マシンの設定         | 利用アカウントと履歴の保存範囲を確認         |
| Open TerminalのあるPC | 作業ファイル、診断ログ、子プロセス | 試験用フォルダーから始め、鍵を原稿に置かない |
| Codexとその道具       | 選択した資料、差分、コマンドの結果 | 顧客情報や認証情報が含まれない入力で確認     |
| クラウド              | 判断に送った文章やツールの結果     | 組織の規定と契約条件を確認してから扱う       |

`127.0.0.1` はこのPCの中からだけ届くようにする待受先だ。同じPC上の別のプログラムからのアクセスまで禁じる機能ではない。そのため鍵を付けた。HTTP自体に暗号化はないので、この例のアドレスだけを書き替えて社内ネットワークへ公開する手順には使わない。

作業開始場所を指定する `--cwd` は最初に開く場所を決める。ファイルブラウザーの起点も表示のための設定だ。それだけでファイル操作の権限がそのフォルダーに限定されるわけではない。実際に何ができるかは、実行ユーザーの権限、Codexの実行範囲を制限するサンドボックス、操作ごとの承認設定も含めて決まる。コマンドを承認するときは、実行する内容と変更対象を読む。

### 追加料金はどこで発生するのか

今回の作業でOpenAIの有料APIキーは追加していない。Codexのログイン状態がChatGPTであることを確認し、既存プランの枠で接続テストをした。Open Terminalの鍵を作ったこと自体がOpenAIのAPI利用契約になることはない。

ただしChatGPTでログインしても、Codexを無制限に使えるという意味にはならない。利用枠、追加クレジットや組織の設定、APIキーを使う別経路を区別する。固定費の範囲に収めたいなら、購入や従量課金の設定を確認し、枠に達したときに勝手に別経路へ切り替えない。PCで動かすぶんの電力や保守時間も別にかかる。[Codexの認証](https://developers.openai.com/codex/auth/)と[ChatGPTプランでの利用条件](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)は契約を判断するときに読み直したい。

## 15. どこまで動いたかで原因を絞る

一番迷ったのは、ローカルモデルが表示されているのにAstraが見えない場面だった。WebUIを開けるなら、すでにブラウザからWebUIまでの区間は通っている。次に見る場所はその先だ。

<Lab kind="diagnose" />

### 「8000番は使用中です」と言われたら

まず番号を使っているプログラムを特定する。次のコマンドは調べるだけで、終了操作はしない。ポートを変更した人は最初の数字を自分の設定に合わせる。

```powershell
$port = 8000
$listeners = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
$listeners | Select-Object LocalAddress, LocalPort, OwningProcess
foreach ($listener in $listeners) {
    Get-Process -Id $listener.OwningProcess |
        Select-Object Id, ProcessName, Path
}
```

`Listen` は接続を待っている状態、`OwningProcess` はその待ち受けを持つPIDだ。何も表示されないときは、ポートの指定が正しいか、コマンドが使えるかも確認する。Pythonのプロセス名しか分からない場合は、タスクマネージャーの詳細で起動元を照合する。別のソフトが使っていたら、そのソフトを番号だけで止めず、設定する番号を変える方法がある。

| 目の前の症状               | 切り分ける場所         | 次の確認                                                     |
| -------------------------- | ---------------------- | ------------------------------------------------------------ |
| 画面が開かない             | ブラウザとWebUIの間    | WebUIの起動ログと実際のURLを照合                             |
| 雲やマシン名が見えない     | 登録と閲覧権限         | 管理者のMachinesで有効状態を確認し、新規チャットで開く       |
| マシンを選べるが候補がない | Open TerminalからCodex | 実行ファイル、実行ユーザー、ログイン状態、対応版を照合       |
| 特定のモデルだけ見えない   | Codexの候補一覧        | 取得できた別のCodexモデルを確認。名称の手入力で補わない      |
| 401または403               | 拒否した相手           | 画面へのログインか、端末への鍵か、モデル側の認証かを分ける   |
| 一覧は出るが送信後に止まる | セッション作成と通信   | 承認待ち、接続の中断、ログ、利用枠を順に確認                 |
| 違う場所にファイルができた | 作業場所               | 選んだマシンと現在地を照合。別の原稿に上書きしない           |
| 変更が拒否される           | アクセス権と承認       | 読み取り専用の場所、保護ルール、拒否理由を確認               |
| ローカルの実行記録がない   | 独自の作業分担         | 接続だけの状態と区別し、対象条件、フック、バッチの記録を確認 |
| 起動直後に文字コードエラー | Pythonの標準出力       | 第7章の二つのUTF-8指定とログの末尾を確認                     |

直した後は、モデル一覧、短い応答、一つのテストファイルという順に同じ操作をもう一度試す。複数の設定を一度に変えると何が効いたのか分からなくなる。元のローカル経路を確認するときはマシンの選択を外し、通常のモデルを選び直す。

## 16. Open Terminalを止めても動くのはどれか

<Lab kind="map" />

この図で「Open Terminalを止めたらどうなるか」を考えると、役割の境界が見える。独立して動いているOpen WebUIからローカルモデルへ質問する経路は残る。PowerShellから直接Codexを起動することもできる。一方、ブラウザからこのマシンのCodexを新しく呼び出す経路は使えなくなる。

逆にStrataを止めても、ローカルへの委任を必要としないCodexの短い応答までStrataに依存しているわけではない。最初にあった二つの仕組みを残し、**Open WebUIのマシン選択から、既存のCodexを起動できる経路を一本足した**。今回の変更を一番短く表すと、こうなる。

### 参照した資料と配布ファイル

- [Open WebUIでCodexなどを使う公式手順](https://docs.openwebui.com/getting-started/quick-start/connect-an-agent/)　マシンの追加とモデル選択
- [Open Terminalのインストール](https://docs.openwebui.com/features/open-terminal/setup/installation/)　動かす場所と導入方式
- [Codex App Server](https://developers.openai.com/codex/app-server/)　初期化、モデル一覧、会話の開始と再開
- [掲載コード一式（ZIP）](/examples/open-webui-codex/code.zip)　Python、起動バッチ2本、検証用の関数とテスト、この記事の図解用Svelteソース

資料・実機の確認日は2026年12月16日。モデル名、件数、ポート番号、所要時間や利用条件は環境で変わる。図は確認した画面と通信を説明用に描き直したもので、図の操作で実機のファイルや設定が変わることはない。
