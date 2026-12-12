---
title: 'ローカルLLMを作る (9) Strata を取得して組み立てる'
date: '2026-12-21'
summary: 推論エンジン Strata の設計図を取ってきて、Python の置き場を作り、Qwen4 の形を読める strata.exe をビルドする。ビルドの設定ひとつひとつの意味も書く。
tags: ['ai', 'llm', 'cuda', 'git']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、Qwen4 を動かせる `strata.exe` ができる。

**使う画面**：PowerShell

## Strata とは

**Strata**（ストラータ）は、推論エンジン（第 2 回）だ。小さめの GPU で、大きな MoE のモデルを速く動かすことに特化している。

| 工夫 | 何をするか |
|---|---|
| エキスパートキャッシュ | よく呼ばれる専門家だけを VRAM に置き、残りは RAM や SSD に置く |
| 言葉の組み合わせ辞書を SSD から読む | 巨大な表を VRAM に置かず、要る行だけを読む |
| 先読み（MTP） | 次の数トークンをまとめて予想して、書く速さを上げる |

### この連載で使う版

Strata の本家（Niko1221/Strata）は、この連載を書いた時点ではまだ Qwen4 を読めない。Qwen4 に対応させる試作版を、別の開発者（saatvik-viniak）が作っている。本家への取り込みの申し出（PR #7774）は出ているが、まだ取り込まれていない。

この連載では、その試作版を使う。

| 項目 | 値 |
|---|---|
| 保管庫 | `saatvik-viniak/Strata`（本家から分かれた **フォーク**） |
| 版 | `qwen4-35b-a3b` という **ブランチ**（試作の分かれ道） |

本家が Qwen4 に正式に対応したら、本家に乗り換えるのがよい。

### 設計図の中身

取ってくる設計図には、次のものが全部入っている。すべて Strata の開発者が書いたものだ。

| 場所 | 何か |
|---|---|
| `engine` | strata.exe の設計図（C++ と CUDA） |
| `terminal\serve\server.py` | 窓口のプログラム（第 5 回） |
| `terminal\tools` | 下ごしらえの道具（第 10 回） |
| `terminal\setup.py` | 公式のセットアップ。対応しているモデルなら、ダウンロードから設定まで自動で行う（第 13 回） |
| `terminal\requirements.txt` | Python の部品の一覧 |

## 手順 1：設計図を取ってくる

```powershell
cd H:\AI\Strata
git clone --depth 1 --branch qwen4-35b-a3b https://github.com/saatvik-viniak/Strata.git source
cd source
git log -1 --oneline
```

| 部分 | 意味・なぜ要るか |
|---|---|
| `git clone` | GitHub の保管庫を、まるごと PC に写す |
| `--depth 1` | 最新の状態だけを取る。過去の変更の記録まで取ると何倍も大きくなるため |
| `--branch qwen4-35b-a3b` | Qwen4 に対応した試作の版を選ぶ。指定しないと、Qwen4 を読めない版が来る |
| `https://github.com/saatvik-viniak/Strata.git` | 試作版の保管庫の住所 |
| `source` | 写し先のフォルダ名。`H:\AI\Strata\source` にできる |
| `git log -1 --oneline` | 取ってきた版の番号と説明を 1 行で出す。どの版を使ったかの記録になる |

**確かめる**：

```powershell
Test-Path terminal\tools\qwen4_split_gguf.py
Test-Path terminal\tools\iq_pack.py
Test-Path terminal\tools\make_profile.py
```

3 行とも `True` ならよい。

## 手順 2：Strata 用の Python 置き場を作る

```powershell
cd H:\AI\Strata\source
uv venv --python 3.11
uv pip install -r terminal\requirements.txt
uv pip install gguf
.\.venv\Scripts\activate
```

| 行 | 何をしているか・なぜ要るか |
|---|---|
| `uv venv --python 3.11` | このフォルダ専用の Python 置き場（`.venv`）を、Python 3.11 で作る。ほかの作業の部品と混ざらないようにするため |
| `uv pip install -r terminal\requirements.txt` | `-r` は「一覧のファイルに書かれた部品を全部入れる」という意味。窓口と道具が使う部品が入る |
| `uv pip install gguf` | GGUF ファイル（第 3 回）を読み書きする部品。下ごしらえの道具が使うが、一覧に入っていないので別に入れる |
| `.\.venv\Scripts\activate` | 作った置き場を使用中にする。この画面の `python` は、この置き場の Python になる |

**確かめる**：行の先頭に `(source)` と出ればよい。置き場の名前として、フォルダ名の `source` が出る。

**`H:\AI\Strata\source` は、あとから動かさない。** uv で作った置き場には、作った場所が書き込まれている。フォルダを動かすと置き場が使えなくなり、`.venv` を消して作り直すことになる。起動設定に書いた場所も、全部書き換えが要る。

## 手順 3：strata.exe をビルドする

### ビルドの設定で、読めるモデルの形が決まる

<figure class="fig">
<svg viewBox="0 0 560 260" role="img" aria-label="同じ設計図から、ビルドの設定を変えて、モデルの形に合わせた2つの strata.exe を作る図">
<rect class="fig-box-a" x="200" y="16" width="160" height="52" rx="8"/><text class="fig-t" x="280.0" y="39.0" text-anchor="middle">設計図（engine）</text><text class="fig-t-s" x="280.0" y="55.0" text-anchor="middle">Strata の開発者が書いた</text><rect class="fig-box" x="20" y="110" width="240" height="52" rx="8"/><text class="fig-t" x="140.0" y="133.0" text-anchor="middle">ビルド（第9回）</text><text class="fig-t-s" x="140.0" y="149.0" text-anchor="middle">STRATA_GEOMETRY=q4_lite</text><rect class="fig-box" x="300" y="110" width="240" height="52" rx="8"/><text class="fig-t" x="420.0" y="133.0" text-anchor="middle">ビルド（第13回）</text><text class="fig-t-s" x="420.0" y="149.0" text-anchor="middle">setup.py が標準の設定で</text><line class="fig-a" x1="250.0" y1="68.0" x2="146.5" y2="107.5"/><polygon class="fig-ah" points="140.0,110.0 144.9,103.3 148.1,111.7"/><line class="fig-a" x1="310.0" y1="68.0" x2="413.5" y2="107.5"/><polygon class="fig-ah" points="420.0,110.0 411.9,111.7 415.1,103.3"/><rect class="fig-box" x="20" y="194" width="240" height="52" rx="8"/><text class="fig-t" x="140.0" y="217.0" text-anchor="middle">build-q4lite\strata.exe</text><text class="fig-t-s" x="140.0" y="233.0" text-anchor="middle">Qwen4 の形を読める</text><rect class="fig-box" x="300" y="194" width="240" height="52" rx="8"/><text class="fig-t" x="420.0" y="217.0" text-anchor="middle">terminal\engine\strata.exe</text><text class="fig-t-s" x="420.0" y="233.0" text-anchor="middle">Flash-Next の形を読める</text><line class="fig-a" x1="140.0" y1="162.0" x2="140.0" y2="187.0"/><polygon class="fig-ah" points="140.0,194.0 135.5,187.0 144.5,187.0"/><line class="fig-a" x1="420.0" y1="162.0" x2="420.0" y2="187.0"/><polygon class="fig-ah" points="420.0,194.0 415.5,187.0 424.5,187.0"/>
</svg>
<figcaption>設計図は1つ。ビルドするときの設定で、どの形のモデルを読める exe になるかが決まる。</figcaption>
</figure>

Strata の設計図は 1 つだが、**ビルドするときの設定で、どの形のモデルを読める exe になるかが決まる**。モデルの形とは、層の数、専門家の数、部品の並び方のことだ。

- Qwen4 を読むには、Qwen4 の形を指定してビルドする（この回）。
- Flash-Next を読むには、標準の形でビルドする。これは第 13 回で setup.py が行う。

2 つの exe は別のフォルダにできるので、混ざらない。

### 64 ビットの C++ 環境を読み込む

新しい PowerShell を開き、第 7 回の 2 行を打つ。

```powershell
Import-Module "C:\Program Files\Microsoft Visual Studio\2022\Community\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath "C:\Program Files\Microsoft Visual Studio\2022\Community" -SkipAutomaticLocation -DevCmdArguments "-arch=x64 -host_arch=x64"
cl
```

`cl` の表示の最後が `x64` であることを確かめる。忘れると、ビルドが「No CMAKE_CXX_COMPILER could be found」（C++ の翻訳機が見つからない）で止まる。

### ビルドする

```powershell
cd H:\AI\Strata\source
cmake -S engine -B build-q4lite -G Ninja `
  -DCMAKE_BUILD_TYPE=Release `
  -DSTRATA_ENABLE_CUDA=ON `
  -DSTRATA_NATIVE_EXPERTS=ON `
  -DSTRATA_GEOMETRY=q4_lite `
  -DCMAKE_CUDA_ARCHITECTURES=89 `
  -DCMAKE_CUDA_COMPILER="C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v13.5\bin\nvcc.exe"
cmake --build build-q4lite --target strata --parallel 8
```

行の最後の `` ` ``（バッククォート）は、「次の行に続く」という PowerShell の印だ。まとめて貼り付ける。

1 つ目の `cmake` が段取りを決め、2 つ目の `cmake --build` が実際に作る。

| 設定 | 意味 | 変えるとどうなるか |
|---|---|---|
| `-S engine` | 設計図の場所 | |
| `-B build-q4lite` | 作ったものを置くフォルダ。Qwen4 用と分かる名前にした | 別の名前にすると、別のフォルダにできる |
| `-G Ninja` | 段取りの実行役に Ninja を使う | |
| `CMAKE_BUILD_TYPE=Release` | 速く動く完成版として作る | `Debug` にすると、調べもの用の遅い版になる |
| `STRATA_ENABLE_CUDA=ON` | GPU を使う版にする | 外すと GPU を使わない、とても遅い版になる |
| `STRATA_NATIVE_EXPERTS=ON` | 専門家を GGUF から直接速く読むしくみを入れる。第 11 回の `--native` に要る | 外すと `--native` が使えない |
| `STRATA_GEOMETRY=q4_lite` | **Qwen4 の形** に合わせて作る | 外すと Qwen4 を読めない |
| `CMAKE_CUDA_ARCHITECTURES=89` | GPU の世代の番号。RTX 40 番台は 89 | RTX 30 番台なら 86 にする。合わないと動かない |
| `CMAKE_CUDA_COMPILER=…nvcc.exe` | GPU 用の翻訳機の場所をはっきり指定する | 指定しないと、見つからなかったり別の版を使ったりすることがある |
| `--target strata` | strata.exe だけを作る | 全部作ろうとすると、途中で失敗するという報告がある |
| `--parallel 8` | 8 つの作業を同時に進める | 数を増やすと速いが、メモリを多く使う |

数十分かかることがある。

**確かめる**：

```powershell
Get-ChildItem -Recurse build-q4lite -Filter strata.exe
```

`Get-ChildItem -Recurse … -Filter strata.exe` は、フォルダの中を全部探して `strata.exe` を見つけるコマンドだ。場所が表示されればよい。

### CUDA でエラーが出たら

Qwen4 対応の試作版を CUDA 13 でビルドした報告は、この連載を書いた時点では少ない。`was removed` や `is not a member` のような、CUDA に関するエラーで止まった場合は、エラー文をそのまま Claude Code に見せる。それでもだめなら、CUDA 12.8 を追加で入れて、`CMAKE_CUDA_COMPILER` を 12.8 の `nvcc.exe` に変えてビルドし直す。2 つの版は同時に入れておける。

ビルドをやり直すときは、`build-q4lite` フォルダを消してから行う。中に前回の段取りが残っているためだ。

次の回では、Qwen4 をダウンロードして、Strata が読める形に下ごしらえする。
