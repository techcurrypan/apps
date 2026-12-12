---
title: 'ローカルLLMを作る (14) 2つのモデルを切り替える'
date: '2026-12-26'
summary: 窓口を 2 つとも開けたまま、頼まれた方のモデルだけを GPU に載せる。最初の頼みで読み込む設定、相手に外してもらう設定、空きを確かめる設定と、起動用の bat をそろえる。
tags: ['ai', 'llm', 'windows']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、2 つの窓口を開けておくだけで、頼まれた方のモデルが自動で GPU に載るようになる。

**使う画面**：PowerShell、エクスプローラー、ブラウザ

## 何が困るのか

GPU の VRAM は 12GB しかない。Qwen4 と Flash-Next は、同時には載らない。

今のままだと、窓口は起動した瞬間にモデルを読み込む。8080 番と 8081 番を両方起動すると、2 つのモデルが VRAM を取り合ってしまう。

そこで、窓口に次の 3 つを設定する。

| 設定 | 意味 |
|---|---|
| `lazy_load` | 起動しただけではモデルを読み込まない。最初に頼まれたときに読み込む |
| `before_load` | 読み込む前に、決めたコマンドを実行する。ここでは「もう片方の窓口に、モデルを外してもらう」コマンド |
| `min_free_vram_mib` | 読み込む前に、VRAM がこれだけ空いているかを確かめる。空いていなければ読み込まずに断る |

<figure class="fig">
<svg viewBox="0 0 560 330" role="img" aria-label="Flash-Next の窓口に頼みが来たとき、Qwen4 を外してから Flash-Next を読み込む流れ">
<rect class="fig-box" x="20" y="16" width="200" height="48" rx="8"/><text class="fig-t" x="120.0" y="37.0" text-anchor="middle">頼みが届く</text><text class="fig-t-s" x="120.0" y="53.0" text-anchor="middle">8081番（Flash-Next）へ</text><rect class="fig-box-a" x="20" y="100" width="200" height="56" rx="8"/><text class="fig-t" x="120.0" y="125.0" text-anchor="middle">① before_load</text><text class="fig-t-s" x="120.0" y="141.0" text-anchor="middle">8080番に「外して」と頼む</text><line class="fig-a" x1="120.0" y1="64.0" x2="120.0" y2="93.0"/><polygon class="fig-ah" points="120.0,100.0 115.5,93.0 124.5,93.0"/><rect class="fig-box" x="320" y="100" width="220" height="56" rx="8"/><text class="fig-t" x="430.0" y="125.0" text-anchor="middle">8080番の窓口</text><text class="fig-t-s" x="430.0" y="141.0" text-anchor="middle">Qwen4 を外す（unload）</text><line class="fig-a" x1="220.0" y1="128.0" x2="313.0" y2="128.0"/><polygon class="fig-ah" points="320.0,128.0 313.0,132.5 313.0,123.5"/><text class="fig-t-s" x="250.0" y="120.0" text-anchor="start">curl</text><rect class="fig-box-a" x="20" y="190" width="200" height="56" rx="8"/><text class="fig-t" x="120.0" y="215.0" text-anchor="middle">② min_free_vram_mib</text><text class="fig-t-s" x="120.0" y="231.0" text-anchor="middle">VRAM が 8000MiB 空いたか</text><line class="fig-a" x1="120.0" y1="156.0" x2="120.0" y2="183.0"/><polygon class="fig-ah" points="120.0,190.0 115.5,183.0 124.5,183.0"/><rect class="fig-box" x="20" y="270" width="200" height="48" rx="8"/><text class="fig-t" x="120.0" y="291.0" text-anchor="middle">③ 読み込む</text><text class="fig-t-s" x="120.0" y="307.0" text-anchor="middle">Flash-Next（約15分）</text><line class="fig-a" x1="120.0" y1="246.0" x2="120.0" y2="263.0"/><polygon class="fig-ah" points="120.0,270.0 115.5,263.0 124.5,263.0"/><text class="fig-t-s" x="128.0" y="262.0" text-anchor="start">空いた</text><rect class="fig-box" x="320" y="196" width="220" height="48" rx="8" stroke-dasharray="4 4"/><text class="fig-t" x="430.0" y="217.0" text-anchor="middle">読み込まずに断る</text><text class="fig-t-s" x="430.0" y="233.0" text-anchor="middle">空かなければ 503 を返す</text><line class="fig-a" x1="220.0" y1="220.0" x2="313.0" y2="220.0"/><polygon class="fig-ah" points="320.0,220.0 313.0,224.5 313.0,215.5"/><text class="fig-t-s" x="236.0" y="212.0" text-anchor="start">空かない</text>
</svg>
<figcaption>窓口が自分で相手の窓口に「外して」と頼み、空いたのを確かめてから読み込む。</figcaption>
</figure>

3 つとも、Strata の窓口（server.py）がもともと持っている設定だ。書き足すだけで使える。

### それぞれの値と理由

| 設定 | 値 | なぜこの値か | 変えるとどうなるか |
|---|---|---|---|
| `lazy_load` | `true` | 2 つの窓口を同時に開けておくため | `false` に戻すと、起動と同時に読み込む |
| `before_load` | 相手の窓口の `/unload?wait=1` に頼む `curl.exe` のコマンド | 相手に「モデルを外して」と頼むため。`wait=1` は「返事を書いている途中なら、書き終わるまで待ってから外して」という意味 | 外すと、相手のモデルが載ったまま読み込もうとする |
| `min_free_vram_mib` | `8000` | 単位は **MiB**（メビバイト、約 1MB）。8000MiB は約 8GB。相手が外したあと、これだけ空けば読み込める | 小さくすると、空きが足りないまま読み込んで遅くなったり失敗したりする。大きくしすぎると、いつまでも読み込まない |

相手に頼むコマンドが失敗したときは（相手の窓口が開いていないときなど）、`min_free_vram_mib` の確かめで決まる。空いていれば読み込み、空いていなければ断る（`503` という「今は応えられない」印を返す）。

**curl**（カール）は、コマンドで住所に頼みを送る道具だ。Windows 11 には `curl.exe` が最初から入っている。

## 手順 1：Qwen4 の設定に書き足す

窓口が開いていたら、先に止める。書き足す前に、元のファイルを `.bak` として残しておく。

```powershell
$c = "H:\AI\Qwen4\config\strata-qwen4.json"
Copy-Item $c "$c.bak"
$j = Get-Content $c -Raw | ConvertFrom-Json
$j | Add-Member -Force -NotePropertyName lazy_load -NotePropertyValue $true
$j | Add-Member -Force -NotePropertyName min_free_vram_mib -NotePropertyValue 8000
$j | Add-Member -Force -NotePropertyName before_load -NotePropertyValue @("curl.exe","-s","-X","POST","-H","Content-Type: application/json","-d","{}","http://127.0.0.1:8081/unload?wait=1")
[IO.File]::WriteAllText($c, ($j | ConvertTo-Json -Depth 10))
Select-String -Path $c -Pattern "lazy_load|min_free_vram_mib|unload"
```

| 行 | 何をしているか |
|---|---|
| `Copy-Item $c "$c.bak"` | 元のファイルを `.bak` という名前で残す。うまくいかなければ、これを戻せばよい |
| `ConvertFrom-Json` | JSON を、PowerShell で扱える形に読み込む |
| `Add-Member -Force …` | 項目を足す。`-Force` は、すでにあれば上書きするという意味 |
| `[IO.File]::WriteAllText(…)` | BOM を付けずに保存する（第 11 回） |
| `Select-String …` | 足した 3 つの項目を探して表示する |

Qwen4 の `before_load` は、**相手の 8081 番**に頼む。

`before_load` の中身の意味：

| 部分 | 意味 |
|---|---|
| `curl.exe -s` | curl を、途中経過を表示せずに動かす |
| `-X POST` | 「取ってくる」ではなく「頼みを送る」形で送る |
| `-H "Content-Type: application/json"` | 送る中身が JSON だと伝える |
| `-d {}` | 送る中身。空の JSON |
| `http://127.0.0.1:8081/unload?wait=1` | 8081 番の窓口の「モデルを外す」受付 |

**確かめる**：3 行が表示されればよい。

## 手順 2：Flash-Next の設定に書き足す

同じことを、Flash-Next の設定にも行う。`before_load` は **相手の 8080 番**に頼む。

```powershell
$c = "H:\AI\Strata\source\terminal\strata-iq3_s.json"
Copy-Item $c "$c.bak"
$j = Get-Content $c -Raw | ConvertFrom-Json
$j | Add-Member -Force -NotePropertyName lazy_load -NotePropertyValue $true
$j | Add-Member -Force -NotePropertyName min_free_vram_mib -NotePropertyValue 8000
$j | Add-Member -Force -NotePropertyName before_load -NotePropertyValue @("curl.exe","-s","-X","POST","-H","Content-Type: application/json","-d","{}","http://127.0.0.1:8080/unload?wait=1")
[IO.File]::WriteAllText($c, ($j | ConvertTo-Json -Depth 10))
Select-String -Path $c -Pattern "lazy_load|min_free_vram_mib|unload"
```

## 手順 3：起動用の bat をそろえる

Qwen4 は第 11 回で作った `H:\AI\launch\start-qwen4.bat`、Flash-Next は setup.py が作った `run-iq3_s.bat` で起動していた。置き場所も書き方も違う。Flash-Next 用も `H:\AI\launch` に、同じ形で作る。

```powershell
$bat = @'
@echo off
title Strata Flash-Next (8081)
cd /d "H:\AI\Strata\source\terminal"
"H:\AI\Strata\source\.venv\Scripts\python.exe" "H:\AI\Strata\source\terminal\serve\server.py" --engine strata --config "H:\AI\Strata\source\terminal\strata-iq3_s.json" --port 8081
if errorlevel 1 pause
'@
Set-Content -Path H:\AI\launch\start-flashnext.bat -Value $bat -Encoding ASCII
Get-Content H:\AI\launch\start-flashnext.bat
```

`start-qwen4.bat` との違いは、題名、起動設定の場所、窓口の番号の 3 つだけだ。

setup.py の `run-iq3_s.bat` には、起動したらブラウザを開く `--open` が付いている。毎回ブラウザが開くと邪魔なので、こちらでは外した。`run-iq3_s.bat` は消さずに残しておいてよい。

| bat | 窓口 | モデル |
|---|---|---|
| `H:\AI\launch\start-qwen4.bat` | 8080 | Qwen4 |
| `H:\AI\launch\start-flashnext.bat` | 8081 | Flash-Next |

## 手順 4：切り替えを試す

1. `H:\AI\launch` の `start-qwen4.bat` と `start-flashnext.bat` を、両方ダブルクリックする。黒い画面が 2 つ開く。この時点では、どちらもモデルを読み込まないので、すぐに開く。
2. ブラウザで `http://127.0.0.1:8080/` を開き、「日本の首都は？」と聞く。Qwen4 が読み込まれて（数分）、「東京」と返る。
3. 次に `http://127.0.0.1:8081/` を開き、同じことを聞く。
4. Flash-Next の黒い画面に `before loading: curl.exe …` と出て、Qwen4 の画面にモデルを外したという表示が出る。そのあと Flash-Next が読み込まれて（約 15 分）、「東京」と返る。

**確かめる**：2 と 4 で、それぞれ「東京」と返ればよい。

### 気をつけること

- 切り替えのたびに読み込みが入る。Flash-Next への切り替えは約 15 分、Qwen4 への切り替えは数分かかる。交互に頻繁に使うのは向かない。
- どちらの窓口が読み込んでいるかは、黒い画面の表示で分かる。

次の回では、ブラウザの画面（Open WebUI）から、この 2 つを選んで話せるようにする。
