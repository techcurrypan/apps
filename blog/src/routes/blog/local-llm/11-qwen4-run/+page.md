---
title: 'ローカルLLMを作る (11) Qwen4 を起動して確かめる'
date: '2026-12-23'
summary: 起動設定ファイルを作り、窓口（server.py）を 8080 番で開いて Qwen4 に話しかける。設定の項目ごとの意味と、起動用の bat の作り方。
tags: ['ai', 'llm', 'windows']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、ダブルクリックで Qwen4 の窓口が開き、話しかけると返事が来る。

**使う画面**：PowerShell、ブラウザ

## 起動のしくみ

<figure class="fig">
<svg viewBox="0 0 560 300" role="img" aria-label="bat をダブルクリックしてから、窓口が開き、最初の頼みでモデルが読み込まれるまでの流れ">
<rect class="fig-box" x="20" y="16" width="200" height="48" rx="8"/><text class="fig-t" x="120.0" y="37.0" text-anchor="middle">start-qwen4.bat</text><text class="fig-t-s" x="120.0" y="53.0" text-anchor="middle">ダブルクリック</text><rect class="fig-box-a" x="300" y="16" width="240" height="48" rx="8"/><text class="fig-t" x="420.0" y="37.0" text-anchor="middle">server.py（窓口 8080）</text><text class="fig-t-s" x="420.0" y="53.0" text-anchor="middle">Strata の Python で動く</text><line class="fig-a" x1="220.0" y1="40.0" x2="293.0" y2="40.0"/><polygon class="fig-ah" points="300.0,40.0 293.0,44.5 293.0,35.5"/><rect class="fig-box" x="300" y="110" width="240" height="48" rx="8"/><text class="fig-t" x="420.0" y="131.0" text-anchor="middle">strata-qwen4.json</text><text class="fig-t-s" x="420.0" y="147.0" text-anchor="middle">どの exe、どのファイル、どの設定</text><line class="fig-a" x1="420.0" y1="64.0" x2="420.0" y2="103.0"/><polygon class="fig-ah" points="420.0,110.0 415.5,103.0 424.5,103.0"/><text class="fig-t-s" x="428.0" y="92.0" text-anchor="start">① 読む</text><rect class="fig-box" x="20" y="110" width="200" height="48" rx="8"/><text class="fig-t" x="120.0" y="131.0" text-anchor="middle">頼み（質問）</text><text class="fig-t-s" x="120.0" y="147.0" text-anchor="middle">ブラウザや MCP から</text><line class="fig-a" x1="220.0" y1="134.0" x2="294.5" y2="74.4"/><polygon class="fig-ah" points="300.0,70.0 297.3,77.9 291.7,70.9"/><text class="fig-t-s" x="230.0" y="92.0" text-anchor="start">② 届く</text><rect class="fig-box-a" x="300" y="210" width="240" height="56" rx="8"/><text class="fig-t" x="420.0" y="235.0" text-anchor="middle">strata.exe</text><text class="fig-t-s" x="420.0" y="251.0" text-anchor="middle">モデルを読み込み、文章を作る</text><line class="fig-a" x1="420.0" y1="158.0" x2="420.0" y2="203.0"/><polygon class="fig-ah" points="420.0,210.0 415.5,203.0 424.5,203.0"/><text class="fig-t-s" x="428.0" y="190.0" text-anchor="start">③ 起動する</text><rect class="fig-box" x="20" y="210" width="200" height="56" rx="8"/><text class="fig-t" x="120.0" y="235.0" text-anchor="middle">モデルのファイル</text><text class="fig-t-s" x="120.0" y="251.0" text-anchor="middle">VRAM・RAM・SSD に置く</text><line class="fig-a" x1="300.0" y1="238.0" x2="227.0" y2="238.0"/><polygon class="fig-ah" points="220.0,238.0 227.0,233.5 227.0,242.5"/><text class="fig-t-s" x="234.0" y="230.0" text-anchor="start">④ 読む</text>
</svg>
<figcaption>窓口（server.py）は設定ファイルを読み、頼まれたら strata.exe を起動してモデルを読み込ませる。</figcaption>
</figure>

1. 起動用の bat（後で作る）をダブルクリックすると、窓口（`server.py`）が動き出す。
2. 窓口は、起動設定ファイルを読む。そこには、どの `strata.exe` を使うか、どのファイルをどんな設定で読むかが書いてある。
3. 窓口は `strata.exe` を起動し、モデルを読み込ませる。
4. 頼みが来たら `strata.exe` に渡し、できた文章を返す。

## 手順 1：起動設定ファイルを作る

起動設定は、**JSON**（第 4 回）で書いたファイルだ。`H:\AI\Qwen4\config\strata-qwen4.json` に作る。

メモ帳で書くと、ファイルの先頭に見えない印（**BOM**）が付くことがある。印が付くと窓口が設定を読めないので、PowerShell で作る。次をまとめて貼り付けて実行する。

```powershell
cd H:\AI\Strata\source
$exe = (Get-ChildItem -Recurse build-q4lite -Filter strata.exe | Select-Object -First 1).FullName
$cfg = [ordered]@{
  exe        = $exe
  cwd        = "H:\AI\Strata\source\terminal"
  tokenizer  = "H:\AI\Qwen4\packs\pack-qwen4\tokenizer"
  model_name = "qwen4-35b-a3b"
  host       = "127.0.0.1"
  log        = "H:\AI\Qwen4\logs\strata-qwen4.log"
  lib_dirs   = @("C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v13.5\bin", "C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v13.5\bin\x64")
  args       = @(
    "--pack", "H:\AI\Qwen4\packs\pack-qwen4",
    "--native", "H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf",
    "--native-dense-gguf", "H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf",
    "--ple-gguf", "H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\UD-Q4_K_M\Qwen4-35B-A3B-UD-Q4_K_M-00002-of-00002.gguf",
    "--expert-profile", "H:\AI\Qwen4\profiles\expert-profile-40x256.bin",
    "--expert-cache", "auto",
    "--prefill", "4096",
    "--max-context", "32768",
    "--kv", "fp16",
    "--spec", "2"
  )
}
[IO.File]::WriteAllText("H:\AI\Qwen4\config\strata-qwen4.json", ($cfg | ConvertTo-Json -Depth 5))
Get-Content H:\AI\Qwen4\config\strata-qwen4.json
```

| 行 | 何をしているか |
|---|---|
| `$exe = …` | 第 9 回で作った `strata.exe` の場所を探して、`$exe` という入れ物に入れる |
| `$cfg = [ordered]@{ … }` | 設定の中身を、書いた順のまま組み立てる |
| `[IO.File]::WriteAllText(…)` | 組み立てた中身を JSON にして、BOM を付けずに保存する |
| `Get-Content …` | 保存したファイルの中身を表示する |

### 窓口への設定

| 項目 | 意味 | あとで変えられるか |
|---|---|---|
| `exe` | 使う strata.exe の場所 | 変えられる。ビルドし直して場所が変わったら書き換える |
| `cwd` | strata.exe を動かすときの作業フォルダ（Strata の `terminal`） | 変えない |
| `tokenizer` | トークナイザー（第 10 回の pack に入っている辞書）の場所 | 変えない |
| `model_name` | ほかのソフトから見えるモデルの名前。Open WebUI の一覧にもこの名前で出る | 変えられる。変えたら、呼ぶ側も同じ名前にする |
| `host` | どこからの頼みを受け付けるか。`127.0.0.1` はこの PC だけ（第 5 回） | 変えられるが、変えない方がよい |
| `log` | 動作の記録の保存先 | 変えられる |
| `lib_dirs` | CUDA の部品（DLL）がある場所。ない方は無視される | CUDA の版を変えたら書き換える |
| `args` | strata.exe に渡す設定（下の表） | |

### strata.exe への設定（`args`）

| 設定 | 値 | 意味 | 変えるとどうなるか |
|---|---|---|---|
| `--pack` | pack-qwen4 | 第 10 回で作った pack | |
| `--native` | trunk40 | trunk40 から専門家を直接速く読む。すぐ後ろにファイルの場所が要る | 場所を書き忘れると、後ろの設定がずれて `unknown argument` で止まる |
| `--native-dense-gguf` | trunk40 | 専門家以外の部分も同じファイルから読む | |
| `--ple-gguf` | ファイル 2 | 言葉の組み合わせ辞書 | |
| `--expert-profile` | 第 10 回の表 | 専門家の最初の配置 | |
| `--expert-cache` | `auto` | VRAM に入るだけ専門家を置く | 数字を入れると置く量を決められる |
| `--prefill` | `4096` | 質問の文章を、一度に何トークンずつ読むか | 大きくすると長い質問を速く読むが、VRAM を多く使う。この pack では必須 |
| `--max-context` | `32768` | 一度に覚えていられる長さ（第 2 回） | 大きくすると長い資料を読めるが、遅くなる |
| `--kv` | `fp16` | 会話のメモ帳（KV キャッシュ）を 16 ビットで書く | `int8` にすると約半分の大きさになり、長いコンテキストでも VRAM が足りやすい |
| `--spec` | `2` | 先読み（MTP）で、何トークン先まで予想するか | この pack では 2 以上が必須。外すと `it needs … --spec T (T >= 2)` で止まる |

### コンテキストの目安

| `--max-context` | `--kv` | 会話のメモ帳の大きさ | 使いどころ |
|---|---|---|---|
| 32768（32K） | fp16 | 約 0.65GB | まずはここ |
| 65536（64K） | fp16 | 約 1.3GB | ファイル 1〜数個の要約にほぼ足りる |
| 131072（128K） | int8 | 約 1.3GB | 長い資料を読ませたいとき |

大きさは、Qwen4 の作り（40 層のうち 10 層だけが長いメモを持つ）から計算した目安だ。

**確かめる**：表示された中身の `"exe"` の行に strata.exe の場所が入っていればよい。JSON の中では `\` を 2 つ重ねて書く決まりなので、`H:\\AI\\…` のように見える。

## 手順 2：起動用の bat を作る

**bat**（バット）は、コマンドを書いておくファイルだ。ダブルクリックすると、中のコマンドが上から順に実行される。毎回長いコマンドを打たずに済む。

起動用の bat は、全部 `H:\AI\launch` にまとめる。

```powershell
mkdir H:\AI\launch -Force
$bat = @'
@echo off
title Strata Qwen4 (8080)
cd /d "H:\AI\Strata\source\terminal"
"H:\AI\Strata\source\.venv\Scripts\python.exe" "H:\AI\Strata\source\terminal\serve\server.py" --engine strata --config "H:\AI\Qwen4\config\strata-qwen4.json" --port 8080
if errorlevel 1 pause
'@
Set-Content -Path H:\AI\launch\start-qwen4.bat -Value $bat -Encoding ASCII
Get-Content H:\AI\launch\start-qwen4.bat
```

PowerShell の部分の意味：

| 部分 | 意味 |
|---|---|
| `$bat = @'` から `'@` まで | bat に書く文章を、そのままひとかたまりで入れ物に入れる。ここでは実行されない。`'@` は行の先頭に置く |
| `Set-Content … -Encoding ASCII` | 入れ物の中身をファイルに書き出す。中身が英数字だけなので、bat が確実に読める形式にする |

**bat の中身（`@echo off` から `if errorlevel 1 pause` まで）だけを PowerShell に打ってはいけない。** 中身はコマンドプロンプトの書き方なので、PowerShell に直接打つと `式またはステートメントのトークン 'off' を使用できません` のようなエラーが 1 行ずつ出る。必ず `$bat = @'` から `Get-Content` の行までを、まとめて 1 回で貼り付ける。

bat の中身の意味：

| 行 | 意味 |
|---|---|
| `@echo off` | 実行するコマンドを、いちいち画面に表示しない |
| `title Strata Qwen4 (8080)` | 黒い画面の題名。どの窓口の画面か見分けるため |
| `cd /d "…\terminal"` | 作業フォルダに移る。`/d` はドライブも一緒に移るという意味 |
| `"…\.venv\Scripts\python.exe" "…\serve\server.py"` | Strata 用の Python で、窓口のプログラムを動かす。使用中にする手間（activate）が要らない |
| `--engine strata` | 本物の Strata を使う。指定しないと、試験用の偽物（mock）が動いて AI は何も考えない |
| `--config "…\strata-qwen4.json"` | 手順 1 の起動設定を読む |
| `--port 8080` | 窓口の番号（第 5 回）。指定しないと 8095 番になる |
| `if errorlevel 1 pause` | エラーで止まったときは、画面を閉じずに待つ。エラー文を読めるようにするため |

## 手順 3：起動して話しかける

1. エクスプローラーで `H:\AI\launch` を開き、`start-qwen4.bat` をダブルクリックする。黒い画面が開く。
2. モデルの読み込みに数分かかる。途中で `YOUR PC CAN BE SLOW…` と出て、1〜3 分ほど PC が重くなるが正常だ。
3. `ready: http://127.0.0.1:8080/v1` のような行が出たら準備完了だ。

**この黒い画面は開いたままにする。** 閉じると窓口が止まる。

ブラウザで `http://127.0.0.1:8080/` を開くと、Strata の簡単な会話画面が出る。「日本の首都はどこ？一言で答えて。」と聞いて、返事に「東京」が含まれれば完了だ。

### PowerShell から話しかける

API（第 5 回）で直接頼むこともできる。別の PowerShell で打つ。

```powershell
$body = @{ model = "qwen4-35b-a3b"; messages = @(@{ role = "user"; content = "日本の首都はどこ？一言で答えて。" }); max_tokens = 200 } | ConvertTo-Json -Depth 5
$w = Invoke-WebRequest -UseBasicParsing -Uri http://127.0.0.1:8080/v1/chat/completions -Method Post -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($body))
([Text.Encoding]::UTF8.GetString($w.RawContentStream.ToArray()) | ConvertFrom-Json).choices[0].message.content
```

| 行 | 意味 |
|---|---|
| 1 行目 | 頼みの中身を JSON で作る。`model` はモデルの名前、`messages` は会話、`max_tokens` は返事の長さの上限 |
| 2 行目 | 窓口の `/v1/chat/completions`（会話の続きを書く受付）に送る |
| 3 行目 | 返事を日本語の文字コード（UTF-8）として読み直し、返事の文章だけを取り出す。そのまま表示すると文字化けするため |

### 動いている様子を見る

```powershell
nvidia-smi -l 1
```

`-l 1` は「1 秒ごとに表示し直す」という意味だ。止めるときは Ctrl + C を押す。

| 見るところ | 目安 |
|---|---|
| `Memory-Usage` | 12GB のうち 11GB 前後なら正常。Strata は空きを専門家の置き場に使うので、ほぼいっぱいになるのが普通 |
| `GPU-Util` | 返事を作っている間に上がれば、GPU が使われている |
| `Temp`（温度） | 80℃ 台前半までが目安 |

### 止め方

黒い画面で Ctrl + C を押すか、画面を閉じる。動かしたままだと、VRAM をほとんど使い続ける。

次の回では、Claude Code からこの Qwen4 に作業を頼めるようにする。
