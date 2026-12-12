---
title: 'ローカルLLMを作る (10) Qwen4 のダウンロードと下ごしらえ'
date: '2026-12-22'
summary: Qwen4 のモデルを Hugging Face からダウンロードし、Strata が速く読める形に下ごしらえする。trunk40、pack、Expert Profile がそれぞれ何をするのか。
tags: ['ai', 'llm', 'python']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、Qwen4 のモデルが、Strata の読める形になってそろう。

**使う画面**：PowerShell

## 使うモデル

| 項目 | 値 |
|---|---|
| モデル | Qwen4-35B-A3B（Qwen の配布） |
| 縮めた版 | Unsloth の `UD-Q4_K_M`（第 3 回） |
| 置き場 | Hugging Face の `unsloth/Qwen4-35B-A3B-GGUF` |
| 大きさ | 約 35GB（2 ファイル） |

Strata の試作版で動いた記録があるのが、この版だ。まずは記録と同じ材料で確実に動かす。

## 下ごしらえとは

配布されている GGUF は、別の推論エンジン（llama.cpp）向けの並べ方になっている。Strata が速く読めるように、中の数字は変えずに、**切り分けて並べ直す**。これを下ごしらえと呼ぶ。

<figure class="fig">
<svg viewBox="0 0 560 360" role="img" aria-label="Qwen4 のファイルをダウンロードしてから、Strata が読める形に下ごしらえする流れ">
<rect class="fig-box" x="20" y="16" width="250" height="52" rx="8"/><text class="fig-t" x="145.0" y="39.0" text-anchor="middle">ファイル1（約23.7GB）</text><text class="fig-t-s" x="145.0" y="55.0" text-anchor="middle">モデルの本体</text><rect class="fig-box" x="290" y="16" width="250" height="52" rx="8"/><text class="fig-t" x="415.0" y="39.0" text-anchor="middle">ファイル2（約11.5GB）</text><text class="fig-t-s" x="415.0" y="55.0" text-anchor="middle">言葉の組み合わせ辞書（PLE）</text><rect class="fig-box-a" x="20" y="108" width="250" height="52" rx="8"/><text class="fig-t" x="145.0" y="131.0" text-anchor="middle">trunk40（約23GB）</text><text class="fig-t-s" x="145.0" y="147.0" text-anchor="middle">40層だけを切り出して並べ直す</text><line class="fig-a" x1="145.0" y1="68.0" x2="145.0" y2="101.0"/><polygon class="fig-ah" points="145.0,108.0 140.5,101.0 149.5,101.0"/><text class="fig-t-s" x="153.0" y="92.0" text-anchor="start">qwen4_split_gguf.py</text><rect class="fig-box-a" x="20" y="200" width="250" height="52" rx="8"/><text class="fig-t" x="145.0" y="223.0" text-anchor="middle">pack-qwen4</text><text class="fig-t-s" x="145.0" y="239.0" text-anchor="middle">速く読める並べ方＋辞書（トークナイザー）</text><line class="fig-a" x1="145.0" y1="160.0" x2="145.0" y2="193.0"/><polygon class="fig-ah" points="145.0,200.0 140.5,193.0 149.5,193.0"/><text class="fig-t-s" x="153.0" y="184.0" text-anchor="start">iq_pack.py</text><rect class="fig-box-a" x="290" y="200" width="250" height="52" rx="8"/><text class="fig-t" x="415.0" y="223.0" text-anchor="middle">Expert Profile</text><text class="fig-t-s" x="415.0" y="239.0" text-anchor="middle">誰を VRAM に置くかの最初の表</text><text class="fig-t-s" x="415.0" y="186.0" text-anchor="middle">make_profile.py</text><rect class="fig-box" x="150" y="292" width="260" height="52" rx="8"/><text class="fig-t" x="280.0" y="315.0" text-anchor="middle">起動設定（strata-qwen4.json）</text><text class="fig-t-s" x="280.0" y="331.0" text-anchor="middle">全部の場所をまとめて書く</text><line class="fig-a" x1="145.0" y1="252.0" x2="213.8" y2="288.7"/><polygon class="fig-ah" points="220.0,292.0 211.7,292.7 215.9,284.7"/><line class="fig-a" x1="415.0" y1="252.0" x2="346.2" y2="288.7"/><polygon class="fig-ah" points="340.0,292.0 344.1,284.7 348.3,292.7"/><text class="fig-t-xs" x="546.0" y="150.0" text-anchor="end">そのまま使う</text><line class="fig-a" x1="540" y1="42" x2="552" y2="42" stroke-dasharray="4 4"/><line class="fig-a" x1="552" y1="42" x2="552" y2="318" stroke-dasharray="4 4"/><line class="fig-a" x1="552.0" y1="318.0" x2="417.0" y2="318.0" stroke-dasharray="4 4"/><polygon class="fig-ah" points="410.0,318.0 417.0,313.5 417.0,322.5"/>
</svg>
<figcaption>ファイル2（辞書）は下ごしらえせず、起動のたびにそのまま読む。</figcaption>
</figure>

| できるもの | 何か | 作る道具 |
|---|---|---|
| **trunk40** | ファイル 1 から、本体の 40 層だけを切り出したもの | `qwen4_split_gguf.py` |
| **pack** | trunk40 を、Strata が速く読める並べ方に組み直したフォルダ。言葉を数字に変える辞書（**トークナイザー**）も一緒に入る | `iq_pack.py` |
| **Expert Profile** | 最初にどの専門家を VRAM に置くかの表 | `make_profile.py` |

道具はどれも、第 9 回で取ってきた Strata の設計図に入っている。Strata の開発者が書いたものだ。

## 手順 1：ダウンロードする

```powershell
cd H:\AI\Qwen4
hf download unsloth/Qwen4-35B-A3B-GGUF --include "*UD-Q4_K_M*" --local-dir .\gguf\unsloth-ud-q4_k_m
```

| 部分 | 意味・なぜ要るか |
|---|---|
| `hf download unsloth/Qwen4-35B-A3B-GGUF` | Hugging Face の「unsloth」さんの「Qwen4-35B-A3B-GGUF」という置き場から取る |
| `--include "*UD-Q4_K_M*"` | 名前に `UD-Q4_K_M` が入ったファイルだけを取る。置き場には大きさ違いが何十個もあり、全部取ると数百 GB になる。`*` は「何でもよい」という印 |
| `--local-dir .\gguf\unsloth-ud-q4_k_m` | 保存先。`.` は今いるフォルダ（`H:\AI\Qwen4`）。指定しないと C: ドライブの決まった場所に入る |

途中で止まっても、同じコマンドをもう一度打てば続きから再開する。

**確かめる**：

```powershell
Get-ChildItem -Recurse .\gguf\unsloth-ud-q4_k_m | Select-Object FullName, Length
```

| ファイル | 大きさ | 中身 |
|---|---|---|
| `…UD-Q4_K_M-00001-of-00002.gguf`（ファイル 1） | 約 23.7GB | モデルの本体（40 層と専門家たち） |
| `…UD-Q4_K_M-00002-of-00002.gguf`（ファイル 2） | 約 11.5GB | 言葉の組み合わせ辞書（PLE、第 3 回）。起動のたびに読む。**消すと動かない** |

2 つとも、中の `UD-Q4_K_M` フォルダに入る。一緒にできる `.cache` フォルダはダウンロードの記録なので、そのままでよい。

## 手順 2：trunk40 を作る

```powershell
cd H:\AI\Strata\source
.\.venv\Scripts\activate
python terminal\tools\qwen4_split_gguf.py `
  --gguf H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\UD-Q4_K_M\Qwen4-35B-A3B-UD-Q4_K_M-00001-of-00002.gguf `
  --out H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf
```

| 部分 | 意味 |
|---|---|
| `.\.venv\Scripts\activate` | Strata 用の Python 置き場を使用中にする（第 9 回で作ったもの） |
| `qwen4_split_gguf.py` | 本体の 40 層を切り出して、Strata の読める並べ方にする道具 |
| `--gguf …00001-of-00002.gguf` | 元にするファイル（ファイル 1） |
| `--out …trunk40.gguf` | できあがりの保存先。本体の 40 層だけが入る。先読み用の部品と辞書は外される（辞書は起動のときにファイル 2 から読む） |

**確かめる**：

```powershell
Get-Item H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf | Select-Object FullName, Length
```

Length（大きさ）がおよそ 23,000,000,000（約 23GB）ならよい。

## 手順 3：pack を作る

```powershell
python terminal\tools\iq_pack.py `
  --gguf H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf `
  --out H:\AI\Qwen4\packs\pack-qwen4 `
  --compat-bf16
```

| 部分 | 意味 |
|---|---|
| `--gguf …trunk40.gguf` | 手順 2 で作ったファイルを元にする |
| `--out …pack-qwen4` | できあがりのフォルダ |
| `--compat-bf16` | Strata が直接扱えない小さな部品だけを、16 ビットに戻して入れる。Unsloth のような一般向けの GGUF を使うときに要る。専門家と辞書には手を付けない |

**確かめる**：

```powershell
Test-Path H:\AI\Qwen4\packs\pack-qwen4\tokenizer\vocab.json
```

`True` ならよい。`vocab.json` は、トークナイザーの単語の一覧だ。

## 手順 4：Expert Profile を作る

```powershell
python terminal\tools\make_profile.py `
  --no-base --n-layer 40 --n-expert 256 `
  --out H:\AI\Qwen4\profiles\expert-profile-40x256.bin
```

| 部分 | 意味 |
|---|---|
| `--no-base` | Strata に付いてくる見本の表を使わない。見本は Flash-Next 用（48 層×512 人）で、Qwen4 とは形が違うため |
| `--n-layer 40` | 層の数。Qwen4 は 40 層 |
| `--n-expert 256` | 1 層あたりの専門家の数。Qwen4 は 256 人 |
| `--out …expert-profile-40x256.bin` | できあがりの保存先 |

最初は、全員を平等に扱う表で十分だ。どの専門家がよく呼ばれるかは、使っているうちに Strata が覚える。

この道具が 48 層に決め打ちされていてエラーになる版もある（本家では直されている）。エラーが出たら、エラー文を Claude Code に見せ、「40 層×256 エキスパートの均一な Expert Profile を作るスクリプトを書いて」と頼むのが確実だ。

## まとめ

| できたもの | 場所 |
|---|---|
| ファイル 2（辞書） | `H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\UD-Q4_K_M\…00002-of-00002.gguf` |
| trunk40 | `H:\AI\Qwen4\gguf\unsloth-ud-q4_k_m\qwen4-35b-a3b-trunk40.gguf` |
| pack | `H:\AI\Qwen4\packs\pack-qwen4` |
| Expert Profile | `H:\AI\Qwen4\profiles\expert-profile-40x256.bin` |

ファイル 1 は、trunk40 を作ったあとは起動に使わない。ただ、作り直すときに要るので残しておく。

次の回では、これらの場所を起動設定に書き、Qwen4 を起動して返事を確かめる。
