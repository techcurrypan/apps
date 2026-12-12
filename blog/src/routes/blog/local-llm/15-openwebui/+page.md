---
title: 'ローカルLLMを作る (15) Open WebUI で使う'
date: '2026-12-27'
summary: ブラウザで AI と話す画面 Open WebUI を、Docker を使わずに入れる。3000 番で開き、Qwen4 と Flash-Next を選んで話す。PC の起動と同時に全部が立ち上がるようにする。
tags: ['ai', 'llm', 'python', 'windows']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、ブラウザで `http://localhost:3000/` を開くだけで、2 つのモデルを選んで話せる。

**使う画面**：PowerShell、ブラウザ、エクスプローラー

## Open WebUI とは

**Open WebUI**（オープン・ウェブ・ユーアイ）は、ブラウザで AI と話すための画面だ。ChatGPT のような画面を、自分の PC の中で動かせる。Open WebUI の開発者が作り、無料で公開している。

<figure class="fig">
<svg viewBox="0 0 560 260" role="img" aria-label="ブラウザから Open WebUI を通して、選んだモデルの窓口に頼む図">
<rect class="fig-box" x="20" y="16" width="160" height="52" rx="8"/><text class="fig-t" x="100.0" y="39.0" text-anchor="middle">ブラウザ</text><text class="fig-t-s" x="100.0" y="55.0" text-anchor="middle">localhost:3000</text><rect class="fig-box-a" x="220" y="16" width="320" height="52" rx="8"/><text class="fig-t" x="380.0" y="39.0" text-anchor="middle">Open WebUI（3000番）</text><text class="fig-t-s" x="380.0" y="55.0" text-anchor="middle">画面、会話の記録、モデルの選択</text><line class="fig-a" x1="180.0" y1="42.0" x2="213.0" y2="42.0"/><polygon class="fig-ah" points="220.0,42.0 213.0,46.5 213.0,37.5"/><rect class="fig-box" x="220" y="110" width="150" height="52" rx="8"/><text class="fig-t" x="295.0" y="133.0" text-anchor="middle">8080番</text><text class="fig-t-s" x="295.0" y="149.0" text-anchor="middle">Qwen4</text><rect class="fig-box" x="390" y="110" width="150" height="52" rx="8"/><text class="fig-t" x="465.0" y="133.0" text-anchor="middle">8081番</text><text class="fig-t-s" x="465.0" y="149.0" text-anchor="middle">Flash-Next</text><line class="fig-a" x1="330.0" y1="68.0" x2="299.5" y2="104.6"/><polygon class="fig-ah" points="295.0,110.0 296.0,101.7 302.9,107.5"/><line class="fig-a" x1="430.0" y1="68.0" x2="460.5" y2="104.6"/><polygon class="fig-ah" points="465.0,110.0 457.1,107.5 464.0,101.7"/><rect class="fig-box" x="20" y="110" width="160" height="52" rx="8"/><text class="fig-t" x="100.0" y="133.0" text-anchor="middle">データ</text><text class="fig-t-s" x="100.0" y="149.0" text-anchor="middle">ドライブの OpenWebUI\data</text><line class="fig-a" x1="220.0" y1="60.0" x2="126.3" y2="106.9" stroke-dasharray="4 4"/><polygon class="fig-ah" points="120.0,110.0 124.2,102.8 128.3,110.9"/><rect class="fig-box" x="220" y="196" width="320" height="48" rx="8" stroke-dasharray="4 4"/><text class="fig-t" x="380.0" y="225.0" text-anchor="middle">モデルの一覧は、両方の窓口に聞いて作る</text>
</svg>
<figcaption>Open WebUI は画面と会話の記録を受け持ち、文章を作るのは窓口の先の Strata。</figcaption>
</figure>

| Open WebUI がすること | 文章を作るのは |
|---|---|
| 画面を出す、会話を記録する、モデルを選ばせる、ネット検索をする（第 16 回） | 窓口の先の Strata |

Open WebUI と Strata の窓口は、OpenAI 互換 API（第 5 回）でつながる。

### Docker を使わない理由

Open WebUI の入れ方の案内では、**Docker**（ドッカー）を使う方法が先に出てくる。Docker は、アプリを箱に入れて動かす仕組みだ。ただ、Windows で Docker を使うには Docker Desktop を入れる必要があり、C: ドライブに大きく場所を取る。

この連載では、Open WebUI の公式の案内にある、**Python で入れる方法**を使う。Python は uv で管理しているので、置き場所を使うドライブにできる。

## 手順 1：Open WebUI を入れる

**使用中の Python 置き場があれば、先にやめる。** 行の先頭に `(source)` などと出ていたら、そのまま入れると Strata の置き場に入ってしまう。

```powershell
deactivate
mkdir H:\AI\OpenWebUI -Force
cd H:\AI\OpenWebUI
uv venv --python 3.11 .venv
uv pip install --python H:\AI\OpenWebUI\.venv\Scripts\python.exe open-webui
```

| 行 | 意味 |
|---|---|
| `deactivate` | 使用中の置き場をやめる。使用中でなければ「認識されません」と出るが、気にしなくてよい |
| `mkdir … -Force` | Open WebUI 用のフォルダを作る |
| `uv venv --python 3.11 .venv` | Open WebUI 専用の Python 置き場を作る。Strata の部品と混ぜないため。Open WebUI は 3.11 と 3.12 に対応していて、3.13 では動かない |
| `uv pip install --python …\python.exe open-webui` | Open WebUI を入れる。`--python` で入れ先をはっきり指定するので、ほかの置き場が使用中でも間違えない |

部品が多い（数 GB）ので、数十分かかることがある。この連載では 0.14.0 が入った。

## 手順 2：起動用の bat を作る

```powershell
$bat = @'
@echo off
title Open WebUI (3000)
set DATA_DIR=H:\AI\OpenWebUI\data
set HF_HOME=H:\AI\OpenWebUI\hf-cache
set ENABLE_OLLAMA_API=False
set OPENAI_API_BASE_URLS=http://127.0.0.1:8080/v1;http://127.0.0.1:8081/v1
set OPENAI_API_KEYS=none;none
"H:\AI\OpenWebUI\.venv\Scripts\open-webui.exe" serve --host 127.0.0.1 --port 3000
if errorlevel 1 pause
'@
Set-Content -Path H:\AI\launch\start-openwebui.bat -Value $bat -Encoding ASCII
Get-Content H:\AI\launch\start-openwebui.bat
```

`set 名前=値` は、コマンドプロンプトの書き方の環境変数（第 8 回）だ。この bat の中だけで効く。

| 行 | 何を指定するか | なぜこの値か | あとで変えられるか |
|---|---|---|---|
| `DATA_DIR` | 会話の記録、アカウント、設定の保存先 | 指定しないと一時的なフォルダに置かれ、消えることがある | 変えられる。ただし前の記録は新しい場所にはない |
| `HF_HOME` | 文書を探すための小さな部品のダウンロード先 | 指定しないと C: ドライブに入る | 変えられる。次の起動でダウンロードし直すだけ |
| `ENABLE_OLLAMA_API=False` | Ollama（別の推論エンジン）への接続を切る | 使わないため。つながらない相手を毎回探しに行かなくなる | 管理者の設定でオンにできる |
| `OPENAI_API_BASE_URLS` | 話しかける窓口。`;` で区切って 2 つ | 8080 が Qwen4、8081 が Flash-Next | **最初の起動のときだけ読まれる。** 2 回目からは画面の「管理者設定」の「接続」で変える |
| `OPENAI_API_KEYS` | 窓口ごとの合言葉。窓口と同じ数を `;` で区切る | Strata は合言葉を確かめないので、仮の `none` を入れる | 上と同じ |
| `--host 127.0.0.1` | どこからの接続を受け付けるか | 標準では同じネットワークのほかの機器からも開けてしまうので、この PC だけにする（第 5 回） | 変えられる |
| `--port 3000` | Open WebUI の窓口番号 | 標準は 8080 で、Qwen4 とぶつかるため | 変えられる。変えたら、開く住所もその番号になる |

## 手順 3：起動して確かめる

1. `start-qwen4.bat` と `start-flashnext.bat` を起動する（第 14 回）。
2. `start-openwebui.bat` を起動する。
3. 初回は、文書を探すための小さな部品（約 90MB）をダウンロードする。会話に使うモデルとは別物で、ファイルを渡して「この資料について答えて」と聞くときに、資料の中から関係する部分を探す係だ。次からはダウンロードしない。
4. 黒い画面に `Uvicorn running on http://127.0.0.1:3000` と出たら準備完了だ。
5. ブラウザで `http://localhost:3000/` を開く。
6. 最初に、管理者のアカウントを作る画面が出る。名前、メール、合言葉を入れる。この PC の中にだけ保存され、外には登録されない。
7. 左上のモデルの選択に、`qwen4-35b-a3b` と Flash-Next の 2 つが出れば成功だ。

**確かめる**：Qwen4 を選んで「日本の首都は？」と聞く。次に Flash-Next に切り替えて同じことを聞く。どちらも「東京」と返ればよい。

Flash-Next に切り替えた最初の返事は、読み込みのため約 15 分かかる。画面が止まって見えるが、Open WebUI は標準では待ち時間に上限がないので、途中で切れない。

## 手順 4：PC の起動と同時に立ち上げる

**Windows のスタートアップ** フォルダに、3 つの bat への **ショートカット** を置く。このフォルダに入れたものは、PC にサインインしたときに自動で起動する。

窓口は `lazy_load`（第 14 回）にしてあるので、起動しただけではモデルを読み込まない。PC の起動が重くなることはない。

1. Windows キーと R を同時に押し、出てきた欄に `shell:startup` と入れて Enter を押す。スタートアップのフォルダが開く。
2. もう 1 つエクスプローラーを開いて、`H:\AI\launch` を表示する。
3. `start-qwen4.bat`、`start-flashnext.bat`、`start-openwebui.bat` を、**右ボタンを押したまま** スタートアップのフォルダへドラッグする。指を離したら「ショートカットをここに作成」を選ぶ。

**左ボタンでドラッグしない。** 本体が C: ドライブへ移ってしまう。ショートカットは場所を指すだけの小さなファイルで、本体は使うドライブに残る。

| 気をつけること | 理由 |
|---|---|
| 黒い画面が 3 つ開くので、最小化しておく | 閉じると、その窓口が止まる |
| PC を起動するときは、使うドライブをつないでおく | つながっていないと、3 つともエラーで止まる |
| 自動で起動したくなくなったら、スタートアップのフォルダからショートカットを消す | bat の本体には影響しない |

**確かめる**：PC を再起動し、`http://localhost:3000/` が開ければよい。

次の回では、Open WebUI にネット検索を付ける。
