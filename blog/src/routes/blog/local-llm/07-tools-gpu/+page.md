---
title: 'ローカルLLMを作る (7) 道具をそろえる（1）GPUと組み立ての道具'
date: '2026-12-19'
summary: GPU を計算に使うための NVIDIA ドライバ、プログラムを組み立てるための Visual Studio と CUDA。何のための道具か、どの順で入れるか、どう確かめるか。
tags: ['ai', 'llm', 'windows', 'cuda']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、GPU を計算に使う準備と、strata.exe を組み立てる翻訳機がそろう。

**使う画面**：PowerShell、ブラウザ、各ソフトのインストーラー

## なぜ道具が要るのか

Strata は、完成品のアプリとして配られているのではない。**設計図**（ソースコード）として配られている。設計図は、人が読み書きするための文章で、そのままでは PC が実行できない。

設計図を、PC が実行できるファイル（`strata.exe`）に作り直す作業を **ビルド** と呼ぶ。ビルドには、設計図の言葉を PC の言葉に直す **翻訳機**（コンパイラ）が要る。この回と次の回で入れる道具は、ほとんどがビルドのためのものだ。

<figure class="fig">
<svg viewBox="0 0 560 330" role="img" aria-label="組み立ての道具と、それぞれが何をするかの図">
<rect class="fig-box" x="20" y="16" width="150" height="48" rx="8"/><text class="fig-t" x="95.0" y="37.0" text-anchor="middle">Git</text><text class="fig-t-s" x="95.0" y="53.0" text-anchor="middle">設計図を取ってくる</text><rect class="fig-box-a" x="205" y="16" width="150" height="48" rx="8"/><text class="fig-t" x="280.0" y="37.0" text-anchor="middle">設計図</text><text class="fig-t-s" x="280.0" y="53.0" text-anchor="middle">ソースコード</text><line class="fig-a" x1="170.0" y1="40.0" x2="198.0" y2="40.0"/><polygon class="fig-ah" points="205.0,40.0 198.0,44.5 198.0,35.5"/><rect class="fig-box" x="20" y="110" width="150" height="48" rx="8"/><text class="fig-t" x="95.0" y="131.0" text-anchor="middle">CMake</text><text class="fig-t-s" x="95.0" y="147.0" text-anchor="middle">段取りを決める</text><rect class="fig-box" x="205" y="110" width="150" height="48" rx="8"/><text class="fig-t" x="280.0" y="131.0" text-anchor="middle">Ninja</text><text class="fig-t-s" x="280.0" y="147.0" text-anchor="middle">段取りどおり動かす</text><rect class="fig-box" x="390" y="90" width="150" height="44" rx="8"/><text class="fig-t" x="465.0" y="109.0" text-anchor="middle">Visual Studio</text><text class="fig-t-s" x="465.0" y="125.0" text-anchor="middle">C++ の翻訳機</text><rect class="fig-box" x="390" y="150" width="150" height="44" rx="8"/><text class="fig-t" x="465.0" y="169.0" text-anchor="middle">CUDA</text><text class="fig-t-s" x="465.0" y="185.0" text-anchor="middle">GPU 用の翻訳機</text><line class="fig-a" x1="280.0" y1="64.0" x2="280.0" y2="103.0"/><polygon class="fig-ah" points="280.0,110.0 275.5,103.0 284.5,103.0"/><line class="fig-a" x1="170.0" y1="134.0" x2="198.0" y2="134.0"/><polygon class="fig-ah" points="205.0,134.0 198.0,138.5 198.0,129.5"/><line class="fig-a" x1="355.0" y1="126.0" x2="383.5" y2="114.6"/><polygon class="fig-ah" points="390.0,112.0 385.2,118.8 381.8,110.4"/><line class="fig-a" x1="355.0" y1="142.0" x2="384.7" y2="167.4"/><polygon class="fig-ah" points="390.0,172.0 381.8,170.9 387.6,164.0"/><rect class="fig-box-a" x="205" y="230" width="150" height="48" rx="8"/><text class="fig-t" x="280.0" y="251.0" text-anchor="middle">strata.exe</text><text class="fig-t-s" x="280.0" y="267.0" text-anchor="middle">動くプログラム</text><line class="fig-a" x1="280.0" y1="158.0" x2="280.0" y2="223.0"/><polygon class="fig-ah" points="280.0,230.0 275.5,223.0 284.5,223.0"/><rect class="fig-box" x="390" y="230" width="150" height="48" rx="8"/><text class="fig-t" x="465.0" y="251.0" text-anchor="middle">NVIDIA ドライバ</text><text class="fig-t-s" x="465.0" y="267.0" text-anchor="middle">GPU を動かす</text><line class="fig-a" x1="390.0" y1="254.0" x2="362.0" y2="254.0"/><polygon class="fig-ah" points="355.0,254.0 362.0,249.5 362.0,258.5"/><rect class="fig-box" x="20" y="230" width="150" height="48" rx="8"/><text class="fig-t" x="95.0" y="251.0" text-anchor="middle">uv と Python</text><text class="fig-t-s" x="95.0" y="267.0" text-anchor="middle">下ごしらえの道具</text><text class="fig-t-xs" x="280.0" y="306.0" text-anchor="middle">※ hf はモデルのダウンロード、Claude Code は指示役</text>
</svg>
<figcaption>設計図（ソースコード）を、道具を順に使って strata.exe に組み立てる。</figcaption>
</figure>

| 道具 | 何をするか | 入れる回 |
|---|---|---|
| NVIDIA ドライバ | Windows が GPU を動かすための小さなソフト | この回 |
| Visual Studio 2022 | **C++**（シー・プラス・プラス）という言語の翻訳機。Strata の大部分は C++ で書かれている | この回 |
| CUDA Toolkit | GPU で動く部分の翻訳機（`nvcc`）と、GPU 用の部品 | この回 |
| Git | 設計図を取ってくる | 第 8 回 |
| CMake / Ninja | ビルドの段取りを決めて、その順に動かす | 第 8 回 |
| uv / Python | 下ごしらえの道具（Python で書かれている）を動かす | 第 8 回 |
| hf | モデルをダウンロードする | 第 8 回 |

## 大事な習慣：入れたら PowerShell を開き直す

ソフトを入れたら、そのつど PowerShell を閉じて開き直す。PowerShell は、開いた時点の「コマンドの探し場所」を覚えている。開き直さないと、新しく入れたコマンドが「認識されません」と言われる。

開き直しても直らないときは、PC を再起動する。

## 手順 1：Windows を最新にする

古い Windows だと、新しいドライバや開発の道具が入らないことがある。

1. 「設定」を開き、「Windows Update」、「更新プログラムのチェック」の順に押す。
2. 出てきた更新を入れて再起動する。更新が出なくなるまで繰り返す。

「オプションの更新」に NVIDIA のドライバが出ていても、ここでは入れない。手順 2 で入れる。

## 手順 2：NVIDIA ドライバを入れる

**何をするか**：Windows が GPU を計算に使えるようにする。

まず、今の版を確かめる。

```powershell
nvidia-smi
```

右上の `Driver Version`（新しいドライバでは `KMD Version`）が **572.61 以上**なら、この手順は飛ばしてよい。この連載では 621.47 を使った。

古い場合は、NVIDIA 公式サイトの「ドライバー ダウンロード」で、自分の GPU（例：GeForce RTX 40 Series、RTX 4070 SUPER）と Windows 11 を選んで、最新版を入れる。

| 選ぶもの | どれにするか | 理由 |
|---|---|---|
| 種類 | Game Ready でも Studio でもよい | どちらも計算に使える。安定を重視するなら Studio |
| インストールの種類 | 「カスタム」を選び、「クリーンインストール」にチェック | 古い設定を残さないため |

終わったら再起動する。

**確かめる**：もう一度 `nvidia-smi` を打ち、GPU の名前と VRAM（`12282MiB` 前後）、版が 572.61 以上なら完了だ。

右上の `CUDA Version`（新しいドライバでは `CUDA UMD Version`）は、**このドライバが対応できる CUDA の上限**だ。CUDA が入っているという意味ではない。この値が 13.5 以上なら、手順 4 で CUDA 13.5 を入れられる。

### VRAM を空けておく

画面のあるアプリは、少しずつ VRAM を使っている。写真の編集ソフト、ブラウザ、ゲームなどだ。ローカルLLMを動かすときは、`nvidia-smi` の `Memory-Usage` が、何もしていない状態で 1〜2GB 程度になるまで、使わないアプリを閉じておく。空きが少ないと、VRAM に置ける専門家が減って遅くなる。

## 手順 3：Visual Studio 2022 を入れる

**何をするか**：C++ の翻訳機を入れる。

**CUDA より先に入れる。** CUDA のインストーラーが Visual Studio を見つけて、2 つをつなぐ部品を入れるためだ。順番を逆にした場合は、CUDA のインストーラーをもう一度実行すれば直る。

1. Microsoft の公式の直接リンク `https://aka.ms/vs/17/release/vs_community.exe` から、Visual Studio 2022 Community（無料）をダウンロードして実行する。公式サイトの入口には新しい版しか出ないので、この直接リンクを使う。2022 を選ぶのは、Strata の Qwen4 対応版で動いた記録が 2022 だったためだ。
2. 「ワークロード」の画面で、「C++ によるデスクトップ開発」にチェックを入れる。
3. 右側の一覧で、「MSVC v143」と「Windows 11 SDK」にもチェックが入っていることを確かめて、インストールする。

| 選ぶもの | 意味 |
|---|---|
| C++ によるデスクトップ開発 | C++ で Windows のプログラムを作る道具一式 |
| MSVC v143 | C++ の翻訳機の本体（Microsoft Visual C++ の版 143） |
| Windows 11 SDK | Windows の機能を使うための部品集 |

### 64 ビットの C++ 環境を読み込む

Visual Studio の翻訳機は、入れただけでは普通の PowerShell から使えない。使う前に、毎回次の 2 行を打って読み込む。

```powershell
Import-Module "C:\Program Files\Microsoft Visual Studio\2022\Community\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath "C:\Program Files\Microsoft Visual Studio\2022\Community" -SkipAutomaticLocation -DevCmdArguments "-arch=x64 -host_arch=x64"
```

| 部分 | 意味 |
|---|---|
| `Import-Module …DevShell.dll` | Visual Studio の「開発用の画面にする機能」を読み込む |
| `Enter-VsDevShell` | 今の PowerShell を、開発用の画面に切り替える |
| `-VsInstallPath "…"` | Visual Studio が入っている場所 |
| `-SkipAutomaticLocation` | 切り替えたときに、勝手に別のフォルダへ移動しない |
| `-arch=x64 -host_arch=x64` | 64 ビット用の翻訳機を使う。CUDA のビルドは 64 ビットでないと通らない |

この 2 行は C: ドライブの Visual Studio を指している。Visual Studio は C: に入るので、ドライブを選んでもここは変わらない。

続けて、次を打つ。

```powershell
cl
```

`cl` は C++ の翻訳機の名前だ。`Microsoft (R) C/C++ Optimizing Compiler … for x64` と出ればよい。最後が `x64` でなく `x86` なら、32 ビット用になっている。

**この 2 行を、この連載では「64 ビットの C++ 環境を読み込む」と呼ぶ。** PowerShell を閉じると元に戻るので、ビルドの前に毎回打つ。

スタートメニューにある「Developer PowerShell for VS 2022」は、32 ビット用で開くので使わない。普通の PowerShell で `cl` が「認識されません」と出るのは、読み込む前なら正常だ。

## 手順 4：CUDA Toolkit 13.5 を入れる

**何をするか**：GPU で動く部分の翻訳機（`nvcc`）と、GPU 用の部品を入れる。ドライバとは別物だ。

1. NVIDIA の CUDA Toolkit のダウンロードページで、Windows、x86_64、11、exe (local) の順に選び、CUDA Toolkit 13.5 をダウンロードして実行する。
2. 「カスタム（詳細）」を選び、「Visual Studio Integration」が入っていることを確かめてインストールする。
3. 終わったら再起動する。

| 選ぶもの | 意味 |
|---|---|
| exe (local) | 必要なものを全部まとめたインストーラー。途中でネットが切れても失敗しにくい |
| Visual Studio Integration | 手順 3 の Visual Studio と CUDA をつなぐ部品 |

CUDA 13.1 以降のインストーラーには、ドライバが入っていない。入れても、手順 2 のドライバが古い版に戻ることはない。

**確かめる**：

```powershell
nvcc --version
Test-Path "C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v13.5\bin\nvcc.exe"
```

1 行目で `release 13.5`、2 行目で `True` と出ればよい。`Test-Path` は「その場所にファイルがあるか」を `True`（ある）か `False`（ない）で答えるコマンドだ。CUDA も C: に入るので、ここもドライブを選んでも変わらない。

## まとめ

| 道具 | 確かめ方 | 出ればよいもの |
|---|---|---|
| NVIDIA ドライバ | `nvidia-smi` | 版が 572.61 以上 |
| Visual Studio 2022 | 64 ビットの C++ 環境を読み込んで `cl` | `for x64` |
| CUDA 13.5 | `nvcc --version` | `release 13.5` |

次の回では、設計図を取ってくる道具と、Python まわりの道具を入れる。
