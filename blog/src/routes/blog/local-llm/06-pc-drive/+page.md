---
title: 'ローカルLLMを作る (6) PCの確認とドライブ選び'
date: '2026-12-18'
summary: 必要な PC の性能を確かめ、全部を置くドライブを決める。ドライブ文字の固定、NTFS かどうかの確認、スリープの止め方、フォルダの作り方。
tags: ['ai', 'llm', 'windows']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


ここから手を動かす。この回では、PC が足りているかを確かめ、置き場所のドライブを整える。

**この回が終わると**、選んだドライブに作業用のフォルダができている。

**使う画面**：PowerShell、エクスプローラー、Windows の設定

## PowerShell の開き方

この連載のコマンドは、特に書いていなければ **PowerShell**（パワーシェル）で打つ。PowerShell は、文字で PC に命令する画面だ。

1. スタートボタンを右クリックする。
2. 「ターミナル」を選ぶ。青か黒の画面が開き、`PS C:\Users\…>` と出ていれば PowerShell だ。

コマンドは、記事のコピー釦で写し、PowerShell に貼り付けて Enter を押せば実行できる。貼り付けは、画面の上で右クリックするか、Ctrl + V を押す。

**似た画面にコマンドプロンプトがある。** 先頭が `C:\Users\…>` だけで `PS` が付かない画面だ。書き方が違うので、PowerShell 用のコマンドはそちらでは動かない。逆も同じだ。どちらで打つかは、各回の最初に書いてある。たとえば `cd /d H:\AI` はコマンドプロンプトの書き方で、PowerShell で打つと `引数 'H:\AI' を受け入れる位置指定パラメーターが見つかりません` というエラーになる。PowerShell では `cd H:\AI` と打つ。

## 必要な性能

| 部品 | この連載で確かめた PC | 目安 |
|---|---|---|
| GPU | NVIDIA RTX 4070 SUPER（VRAM 12GB） | NVIDIA の RTX 30 番台以降で、VRAM 12GB 以上 |
| メモリ（RAM） | 128GB | Qwen4 だけなら 64GB。Flash-Next も使うなら 96GB 以上 |
| 置き場所 | 外付け SSD 1TB 以上（NTFS） | 空きが 300GB 以上 |
| OS | Windows 11 | Windows 11 |

GPU が NVIDIA でない場合は、この連載の方法では動かない。Strata が NVIDIA の CUDA（第 7 回）を使うためだ。

### GPU を確かめる

```powershell
nvidia-smi
```

`nvidia-smi` は、NVIDIA の GPU の様子を表示するコマンドだ。ドライバ（第 7 回）と一緒に入っている。

| 見るところ | 意味 |
|---|---|
| 表の中ほどの GPU の名前 | `NVIDIA GeForce RTX 4070 SUPER` のように出る |
| `Memory-Usage` の右側 | VRAM の全体量。`12282MiB` なら約 12GB |

「認識されません」と出たら、ドライバが入っていない。第 7 回で入れてから戻ってくればよい。

### メモリを確かめる

```powershell
(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB
```

| 部分 | 意味 |
|---|---|
| `Get-CimInstance Win32_ComputerSystem` | PC 本体の情報を取り出す |
| `.TotalPhysicalMemory` | その中の、メモリの合計（バイト単位） |
| `/ 1GB` | GB 単位に直す |

`127.8` のような数字が出る。少し少なく出るのは正常だ。

## ドライブを選ぶ

全部を 1 つのドライブに置く。C: ドライブ以外にするのは、次の理由からだ。

- モデルは 1 つで数十 GB ある。C: ドライブがいっぱいになると、Windows 自体が不安定になる。
- やめるときに、フォルダごと消せば元に戻る。

記事の上の「使うドライブ」で、自分のドライブ文字を選んでおく。この連載の記事は H ドライブを例に書いてあるが、選ぶと全部の記事のコマンドとパスがそのドライブに変わる。

**この連載では、ドライブ文字を「使うドライブ」と書く。** 選ばなかった場合は、記事の中の H ドライブを、自分のドライブに読み替えればよい。

### 外付け SSD を使う場合

| 決めごと | 理由 |
|---|---|
| PC 本体の USB 3.2 Gen 2（10Gbps）以上の端子に、ハブを通さず直接つなぐ。USB4 や Thunderbolt ならなおよい | 遅い端子だと、モデルの読み込みが何倍も遅くなる |
| ドライブ文字を固定する | 挿す順番で文字が変わると、設定ファイルに書いた場所が全部ずれる |
| 使うときは常につないでおく | Python もモデルも設定も、全部このドライブにあるため |

ドライブ文字の固定は、次の手順で行う。

1. スタートボタンを右クリックし、「ディスクの管理」を選ぶ。
2. 外付け SSD を右クリックし、「ドライブ文字とパスの変更」を選ぶ。
3. 「変更」を押し、使うドライブ文字を選んで「OK」を押す。

## 形式が NTFS かを確かめる

ドライブには **形式**（ファイルシステム）がある。ファイルをどう並べて記録するかの決まりだ。この連載では **NTFS**（エヌ・ティー・エフ・エス）でなければならない。

```powershell
Get-Volume -FilePath H:\
```

`-FilePath H:\` は「この場所があるドライブについて」という意味だ。表示の `FileSystemType` が `NTFS` ならよい。

| 形式 | 使えるか | 理由 |
|---|---|---|
| NTFS | 使える | Windows の標準の形式 |
| exFAT | **使えない** | 買ったばかりの外付け SSD に多い。uv（第 8 回）が作る「近道フォルダ」を作れず、「ファンクションが間違っています」というエラーで止まる |
| FAT32 | **使えない** | 4GB を超えるファイルを置けない |

exFAT や FAT32 だった場合は、NTFS に **フォーマット**（形式を作り直すこと）する。**中身はすべて消える**ので、先に別の場所へ退避しておく。

1. エクスプローラーで、使うドライブを右クリックし、「フォーマット」を選ぶ。
2. ファイルシステムを「NTFS」、アロケーションユニットサイズを「既定」にし、「クイックフォーマット」にチェックを入れる。
3. 「開始」を押す。

終わったら、もう一度 `Get-Volume -FilePath H:\` で `NTFS` になったか確かめる。

フォーマットの前にそのドライブの中のフォルダを開いていた PowerShell は、閉じて開き直す。消えたフォルダの中にいると、コマンドが何も表示せずに失敗するためだ。

## スリープを止める

モデルのダウンロードやビルドには、何時間もかかることがある。途中で PC がスリープすると、やり直しになる。

1. 「設定」を開き、「システム」、「電源」の順に進む。
2. 「画面とスリープ」で、電源接続時にスリープする時間を「なし」にする。

作業が終わったら戻してよい。

## 作業用のフォルダを作る

<figure class="fig">
<svg viewBox="0 0 560 384" role="img" aria-label="ドライブの AI フォルダの中に、何をどこへ置くかの図">
<text class="fig-accent-t" x="20.0" y="30.0" text-anchor="start">H:\AI</text><line class="fig-a" x1="30" y1="38" x2="30" y2="55"/><line class="fig-a" x1="30" y1="55" x2="39" y2="55"/><text class="fig-m" x="42.0" y="60.0" text-anchor="start">Strata\source</text><text class="fig-t-s" x="544.0" y="60.0" text-anchor="end">Strata の設計図と道具（第9回）</text><line class="fig-a" x1="52" y1="68" x2="52" y2="85"/><line class="fig-a" x1="52" y1="85" x2="61" y2="85"/><text class="fig-m" x="64.0" y="90.0" text-anchor="start">build-q4lite</text><text class="fig-t-s" x="544.0" y="90.0" text-anchor="end">Qwen4 用の strata.exe</text><line class="fig-a" x1="52" y1="98" x2="52" y2="115"/><line class="fig-a" x1="52" y1="115" x2="61" y2="115"/><text class="fig-m" x="64.0" y="120.0" text-anchor="start">terminal\engine</text><text class="fig-t-s" x="544.0" y="120.0" text-anchor="end">Flash-Next 用の strata.exe</text><line class="fig-a" x1="52" y1="128" x2="52" y2="145"/><line class="fig-a" x1="52" y1="145" x2="61" y2="145"/><text class="fig-m" x="64.0" y="150.0" text-anchor="start">.venv</text><text class="fig-t-s" x="544.0" y="150.0" text-anchor="end">Strata 用の Python 置き場</text><line class="fig-a" x1="30" y1="158" x2="30" y2="175"/><line class="fig-a" x1="30" y1="175" x2="39" y2="175"/><text class="fig-m" x="42.0" y="180.0" text-anchor="start">Qwen4</text><text class="fig-t-s" x="544.0" y="180.0" text-anchor="end">Qwen4 のモデルと設定（第10・11回）</text><line class="fig-a" x1="52" y1="188" x2="52" y2="205"/><line class="fig-a" x1="52" y1="205" x2="61" y2="205"/><text class="fig-m" x="64.0" y="210.0" text-anchor="start">gguf / packs / profiles</text><text class="fig-t-s" x="544.0" y="210.0" text-anchor="end">モデルと下ごしらえ</text><line class="fig-a" x1="52" y1="218" x2="52" y2="235"/><line class="fig-a" x1="52" y1="235" x2="61" y2="235"/><text class="fig-m" x="64.0" y="240.0" text-anchor="start">config / mcp / logs</text><text class="fig-t-s" x="544.0" y="240.0" text-anchor="end">設定、取り次ぎ役、記録</text><line class="fig-a" x1="30" y1="248" x2="30" y2="265"/><line class="fig-a" x1="30" y1="265" x2="39" y2="265"/><text class="fig-m" x="42.0" y="270.0" text-anchor="start">FlashNext</text><text class="fig-t-s" x="544.0" y="270.0" text-anchor="end">Flash-Next のモデル（第13回）</text><line class="fig-a" x1="30" y1="278" x2="30" y2="295"/><line class="fig-a" x1="30" y1="295" x2="39" y2="295"/><text class="fig-m" x="42.0" y="300.0" text-anchor="start">OpenWebUI</text><text class="fig-t-s" x="544.0" y="300.0" text-anchor="end">ブラウザの画面（第15回）</text><line class="fig-a" x1="30" y1="308" x2="30" y2="325"/><line class="fig-a" x1="30" y1="325" x2="39" y2="325"/><text class="fig-m" x="42.0" y="330.0" text-anchor="start">launch</text><text class="fig-t-s" x="544.0" y="330.0" text-anchor="end">起動用の bat（第14回）</text><line class="fig-a" x1="30" y1="338" x2="30" y2="355"/><line class="fig-a" x1="30" y1="355" x2="39" y2="355"/><text class="fig-m" x="42.0" y="360.0" text-anchor="start">uv / hf</text><text class="fig-t-s" x="544.0" y="360.0" text-anchor="end">道具の部品とダウンロードの控え（第8回）</text>
</svg>
<figcaption>モデルごとのフォルダと、どのモデルにも使う共通の道具のフォルダを分ける。</figcaption>
</figure>

まず、Strata と Qwen4 のフォルダを作る。ほかのフォルダは、使う回でそのつど作る。

```powershell
mkdir H:\AI\Strata, H:\AI\Qwen4\gguf, H:\AI\Qwen4\packs, H:\AI\Qwen4\profiles, H:\AI\Qwen4\config, H:\AI\Qwen4\mcp, H:\AI\Qwen4\logs -Force
```

| 部分 | 意味 |
|---|---|
| `mkdir` | フォルダを作る |
| `,` で区切った場所 | 作るフォルダ。途中のフォルダ（`H:\AI` など）も自動でできる |
| `-Force` | すでにあってもエラーにしない。何度実行しても同じ結果になる |

| フォルダ | 何を置くか |
|---|---|
| `H:\AI\Strata` | Strata の設計図と strata.exe。どのモデルにも使う共通の道具なので、モデルのフォルダとは分ける |
| `H:\AI\Qwen4\gguf` | Qwen4 のモデルのファイル（第 10 回） |
| `H:\AI\Qwen4\packs` | Strata が速く読めるように並べ直したもの（第 10 回） |
| `H:\AI\Qwen4\profiles` | 専門家の最初の配置の表（第 10 回） |
| `H:\AI\Qwen4\config` | Qwen4 の起動設定（第 11 回） |
| `H:\AI\Qwen4\mcp` | Claude Code との取り次ぎ役と作業ルール（第 12 回） |
| `H:\AI\Qwen4\logs` | Strata の動作の記録。困ったときに原因を調べる |

フォルダの名前やドライブは、あとから変えると設定ファイルの書き直しが要る。ここで決めた形のまま進めるのがよい。

**確かめる**：エクスプローラーで `H:\AI` を開き、`Strata` と `Qwen4` があり、`Qwen4` の中に 6 つのフォルダがあればよい。

次の回では、GPU と組み立ての道具を入れる。
