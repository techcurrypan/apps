---
title: 'ローカルLLMを作る (13) 2つ目のモデルを setup.py で入れる'
date: '2026-12-25'
summary: コード用の Qwen3.8-Flash-Next を、Strata の公式セットアップ setup.py で入れる。なぜこのモデルか、setup.py が何をするのか、指定と質問の意味、選んだ値。
tags: ['ai', 'llm', 'python']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、Flash-Next が入り、8081 番の窓口で返事をする。

**使う画面**：PowerShell

## なぜ Flash-Next か

コード用のモデルに求めた条件と、Flash-Next の答えは次のとおりだ。

| 条件 | Flash-Next |
|---|---|
| Strata で動く | Strata は、もともとこのモデルを普通の PC で動かすために作られた。いちばんよく試されているモデルだ |
| PC のメモリに収まる | 全体は約 180B だが、一度に働くのは約 6B 分（第 2 回の MoE）。IQ3_S なら、メモリと VRAM を合わせて約 84GB で全部を載せられる |
| コードに強い | 配布元（Qwen）の発表では、コードの試験で高い点（SWE-bench Pro 62.5、LiveCodeBench v6 91.9）。ただし配布元自身の測定だ |
| 画面（UI）の出来 | 人が見比べて点を付ける WebDev Arena では、141 モデル中 28 位前後（2026 年 12 月時点）。上位の有料モデルには及ばないが、手元で動くモデルとしては上の方だ |

### Qwen4 と入れ方が違う理由

| | Qwen4（第 9〜11 回） | Flash-Next（この回） |
|---|---|---|
| Strata の対応 | 試作版だけが対応 | 本家が正式に対応 |
| 入れ方 | 手作業で、ビルドと下ごしらえを 1 つずつ | **setup.py** が全部まとめて行う |

setup.py は、Strata に入っている公式のセットアップだ（Strata の開発者が書いた）。中に「入れられるモデルの一覧」が書き込まれていて、その中のモデルなら、ダウンロードから設定まで自動で行う。Qwen4 はこの一覧に入っていないので、手作業で入れた。

## setup.py がすること

<figure class="fig">
<svg viewBox="0 0 560 190" role="img" aria-label="setup.py が順に行う7つの段階">
<rect class="fig-box" x="16" y="20" width="120" height="60" rx="8"/><text class="fig-t" x="76.0" y="47.0" text-anchor="middle">1</text><text class="fig-t-s" x="76.0" y="63.0" text-anchor="middle">PC を調べる</text><line class="fig-a" x1="136.0" y1="50.0" x2="145.0" y2="50.0"/><polygon class="fig-ah" points="152.0,50.0 145.0,54.5 145.0,45.5"/><rect class="fig-box" x="152" y="20" width="120" height="60" rx="8"/><text class="fig-t" x="212.0" y="47.0" text-anchor="middle">2</text><text class="fig-t-s" x="212.0" y="63.0" text-anchor="middle">質問に答える</text><line class="fig-a" x1="272.0" y1="50.0" x2="281.0" y2="50.0"/><polygon class="fig-ah" points="288.0,50.0 281.0,54.5 281.0,45.5"/><rect class="fig-box" x="288" y="20" width="120" height="60" rx="8"/><text class="fig-t" x="348.0" y="47.0" text-anchor="middle">3</text><text class="fig-t-s" x="348.0" y="63.0" text-anchor="middle">Python の部品</text><line class="fig-a" x1="408.0" y1="50.0" x2="417.0" y2="50.0"/><polygon class="fig-ah" points="424.0,50.0 417.0,54.5 417.0,45.5"/><rect class="fig-box" x="424" y="20" width="120" height="60" rx="8"/><text class="fig-t" x="484.0" y="47.0" text-anchor="middle">4</text><text class="fig-t-s" x="484.0" y="63.0" text-anchor="middle">strata.exe を作る</text><rect class="fig-box-a" x="16" y="120" width="120" height="60" rx="8"/><text class="fig-t" x="76.0" y="147.0" text-anchor="middle">5</text><text class="fig-t-s" x="76.0" y="163.0" text-anchor="middle">ダウンロード</text><line class="fig-a" x1="136.0" y1="150.0" x2="145.0" y2="150.0"/><polygon class="fig-ah" points="152.0,150.0 145.0,154.5 145.0,145.5"/><rect class="fig-box" x="152" y="120" width="120" height="60" rx="8"/><text class="fig-t" x="212.0" y="147.0" text-anchor="middle">6</text><text class="fig-t-s" x="212.0" y="163.0" text-anchor="middle">下ごしらえ</text><line class="fig-a" x1="272.0" y1="150.0" x2="281.0" y2="150.0"/><polygon class="fig-ah" points="288.0,150.0 281.0,154.5 281.0,145.5"/><rect class="fig-box-a" x="288" y="120" width="120" height="60" rx="8"/><text class="fig-t" x="348.0" y="147.0" text-anchor="middle">7</text><text class="fig-t-s" x="348.0" y="163.0" text-anchor="middle">設定と bat</text><polyline class="fig-a" points="484,80 484,98 84,98 84,112"/><polygon class="fig-ah" points="84,120 79.5,111 88.5,111"/>
</svg>
<figcaption>全部を setup.py が順に行う。途中で止まっても、やり直すと済んだ段階は飛ばす。</figcaption>
</figure>

| 段階 | 何をするか |
|---|---|
| 1 | PC を調べる（GPU、メモリ、CPU、つなぎ方） |
| 2 | 足りない設定を質問する |
| 3 | Python の部品を、**今使用中の置き場**に入れる |
| 4 | strata.exe をビルドする（Flash-Next の形を読める標準の版。第 9 回の図） |
| 5 | モデルをダウンロードし、改ざんされていないかを確かめる |
| 6 | Strata 用の下ごしらえと、先読み（MTP）の部品を作る |
| 7 | 起動設定ファイルと、起動用の bat を作る |

途中で止まっても、もう一度実行すれば、済んだ段階は飛ばして続きから進む。ダウンロードも続きから再開する。

## 手順 1：Qwen4 を止める

ダウンロードとビルドの間、Qwen4 とメモリや GPU を取り合わないようにする。`start-qwen4.bat` の黒い画面が開いていたら、Ctrl + C で止めるか、閉じる。

## 手順 2：準備

新しい PowerShell を開き、64 ビットの C++ 環境を読み込んでから（第 7 回）、Strata 用の Python 置き場を使用中にする。

```powershell
Import-Module "C:\Program Files\Microsoft Visual Studio\2022\Community\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath "C:\Program Files\Microsoft Visual Studio\2022\Community" -SkipAutomaticLocation -DevCmdArguments "-arch=x64 -host_arch=x64"
cd H:\AI\Strata\source\terminal
..\.venv\Scripts\activate
uv pip install pip
```

| 行 | 意味 |
|---|---|
| 1〜2 行目 | 64 ビットの C++ 環境を読み込む。段階 4 のビルドに要る |
| `cd …\terminal` | setup.py がある場所に移る |
| `..\.venv\Scripts\activate` | Strata 用の置き場を使用中にする。`..` は 1 つ上のフォルダ |
| `uv pip install pip` | 置き場に **pip**（Python の標準の部品の入れ方）を入れる。setup.py の段階 3 は pip を使うが、uv で作った置き場には pip が入っていないため。入れないと `No module named pip` で止まる |

## 手順 3：PC を確かめる（何も入れない）

```powershell
python setup.py --check
```

`--check` は、PC を調べて、一覧の各モデルがこの PC に収まるか（`fits`）を表示するだけだ。何もダウンロードしない。

並ぶのは、PC の中にあるモデルではない。setup.py に書き込まれた「入れられるモデルの一覧」だ。同じ Flash-Next を、いろいろな人がいろいろな細かさで縮めた版が並ぶ。

| 一覧の名前 | 作った人 | 特徴 | 必要なメモリ（この PC の表示） |
|---|---|---|---|
| **IQ3_S**（選んだもの） | ISTA-DASLab（研究室） | 約 3.5 ビット。setup.py の説明では、公開された試験で元のモデルと同じ点。メモリ 64GB 以上の PC に setup.py が最初に勧める、標準の版 | 約 84GB |
| IQ1_M（Coder 版） | ISTA-DASLab | 512 人の専門家のうち、コード・道具の使用・画像に使う 256 人だけを残した版。軽くて速いが、コード以外は弱くなる | 約 30GB |
| UD-IQ4_XS | Unsloth | 約 4 ビット。品質は IQ3_S より少し上だが、IQ3_S の時点で元とほぼ同じなので、差は小さい | 約 65GB |

**IQ3_S を選んだ理由**：品質は元のモデルとほぼ同じで、Strata の標準の道なので、いちばん安心して使えるからだ。

必要なメモリは、`--check` が実際に出した数字を信じる。setup.py の中には、別の数え方の数字も書かれている。

## 手順 4：入れる

```powershell
python setup.py --family qwen --model IQ3_S --build --cuda 13 --data-dir H:\AI\FlashNext --port 8081 --context 32768 --vision no --no-start
```

| 指定 | 意味 | あとで変えられるか |
|---|---|---|
| `--family qwen` | 元の Flash-Next（ISTA-DASLab の版）の系統を選ぶ | |
| `--model IQ3_S` | 大きさは IQ3_S | 別の大きさにするには、入れ直す |
| `--build` | 出来合いの strata.exe を使わず、この PC でビルドする。置き場所は `terminal\engine` なので、Qwen4 用の `build-q4lite` には触らない | |
| `--cuda 13` | CUDA 13（入れてある 13.5）でビルドする | |
| `--data-dir H:\AI\FlashNext` | モデルのファイルを全部ここに置く | |
| `--port 8081` | 窓口を 8081 番にする。Qwen4 の 8080 番と分ける（第 5 回） | 変えられる。`python setup.py --setup` で |
| `--context 32768` | 一度に覚えていられる長さ（第 2 回）。最大は 262144 | 変えられる。`python setup.py --setup` で |
| `--vision no` | 画像を読む部品は入れない | あとで足せる |
| `--no-start` | 入れ終わっても、まだ起動しない | |

ダウンロード（約 84GB）とビルドで、数時間かかることがある。

### 途中の質問

指定していない設定は、途中で質問される。この連載では、次のように答えた。

| 質問 | 選んだ答え | 理由 |
|---|---|---|
| 会話のメモ帳（KV キャッシュ）の細かさ | 8 ビット（`1`） | 大きさが半分になり、そのぶん専門家を VRAM に多く置けるため |
| 実験的な速さの工夫を使うか | 使わない | まだ実験の段階で、答えの質への影響がはっきりしないため |

答えに迷ったら、答える前にその画面を Claude Code に見せるとよい。設定はあとで `python setup.py --setup` から変えられる。ダウンロードはやり直さない。

## 手順 5：できたものを確かめる

```powershell
Get-ChildItem H:\AI\FlashNext | Select-Object Name, Length
Get-ChildItem H:\AI\Strata\source\terminal\engine -Filter strata.exe
Get-ChildItem H:\AI\Strata\source\terminal -Filter *iq3_s*
```

| できたもの | 場所 | 大きさ |
|---|---|---|
| モデル本体 | `H:\AI\FlashNext\Qwen3.8-Flash-Next-GSQ-RCO-IQ3_S-00001-of-00002.gguf` | 約 54.8GB |
| 言葉の組み合わせ辞書 | `H:\AI\FlashNext\…-00002-of-00002.gguf` | 約 28.8GB |
| 先読みの部品 | `H:\AI\FlashNext\mtp-q2_0.gguf` | 約 0.9GB |
| Flash-Next 用の strata.exe | `H:\AI\Strata\source\terminal\engine\strata.exe` | |
| 起動設定 | `H:\AI\Strata\source\terminal\strata-iq3_s.json` | |
| 起動用の bat | `H:\AI\Strata\source\terminal\run-iq3_s.bat` | |

起動設定と bat は setup.py が作ったものだ。第 11 回で Qwen4 用に手で作ったものと、同じ形をしている。

## 手順 6：起動して話しかける

試しに、setup.py が作った bat で起動する（第 14 回で、Qwen4 とそろえた bat に置き換える）。

```powershell
cd H:\AI\Strata\source\terminal
.\run-iq3_s.bat
```

**読み込みに約 15 分かかる。** その間、`[strata] still starting (145 s)…` のように、経過の秒数が出続ける。`ready: http://127.0.0.1:8081/v1 … context 32768 tokens` と出たら準備完了だ。

ブラウザで `http://127.0.0.1:8081/` を開き、「日本の首都は？」と聞いて「東京」と返れば完了だ。

### なぜ 15 分もかかるのか

Flash-Next は全体で約 84GB あり、そのほとんどを SSD から RAM と VRAM に読み込むためだ。速さは SSD とつなぎ方（第 6 回）でほぼ決まる。一度読み込めば、止めるまでは速く返事をする。

次の回では、Qwen4 と Flash-Next を、窓口を開けたまま自動で入れ替えられるようにする。
