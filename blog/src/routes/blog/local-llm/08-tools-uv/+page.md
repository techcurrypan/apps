---
title: 'ローカルLLMを作る (8) 道具をそろえる（2）取得と管理の道具'
date: '2026-12-20'
summary: 設計図を取ってくる Git、ビルドの段取りをする CMake と Ninja、Python を管理する uv、モデルをダウンロードする hf。置き場所をすべて選んだドライブにする設定も行う。
tags: ['ai', 'llm', 'windows', 'python']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、ビルドとダウンロードに要る道具が全部そろう。Python まわりのファイルが C: ドライブに置かれないようにもなる。

**使う画面**：PowerShell

## winget：アプリをコマンドで入れる仕組み

この回の道具は、ほとんどを **winget**（ウィンゲット）で入れる。winget は Windows に最初から入っている、アプリをコマンドで入れる仕組みだ。ブラウザで配布ページを探す手間が省け、正しい配布元から入る。

## 手順 1：Git、CMake、Ninja を入れる

```powershell
winget install --id Git.Git -e
winget install --id Kitware.CMake -e
winget install --id Ninja-build.Ninja -e
```

| 部分 | 意味 |
|---|---|
| `winget install` | アプリを入れる |
| `--id Git.Git` | 入れるアプリの正式な名前。`Git.Git` は Git、`Kitware.CMake` は CMake、`Ninja-build.Ninja` は Ninja |
| `-e` | 名前が完全に一致するものだけを選ぶ。似た名前の別のアプリを入れないため |

| 道具 | 何をするか |
|---|---|
| **Git**（ギット） | 設計図の **リポジトリ**（保管庫）を取ってきたり、変更を記録したりする道具。GitHub という保管サイトから Strata の設計図を取ってくるのに使う |
| **CMake**（シーメイク） | 設計図のどのファイルを、どの順で、どの翻訳機で直すかという**段取り**を決める |
| **Ninja**（ニンジャ） | CMake が決めた段取りどおりに、翻訳機を速く動かす |

入れたら PowerShell を開き直してから、Git の設定を 1 つ変える。

```powershell
git config --global core.longpaths true
```

Windows は、標準ではとても長いファイルの場所を扱えない。この設定で、Git が長い場所も扱えるようにする。`--global` は「このPCのすべての保管庫で」という意味だ。

**確かめる**：

```powershell
git --version
cmake --version
ninja --version
```

3 つとも版番号が出ればよい。

## 手順 2：uv を入れる

**uv**（ユーブイ）は、**Python**（パイソン）を管理する道具だ。

- Python は、プログラムを書く言語の 1 つだ。Strata の下ごしらえの道具と窓口は、Python で書かれている。
- Python のプログラムは、ほかの人が作った**部品**（ライブラリ）を使うことが多い。
- uv は、Python 本体と部品を、作業ごとに分けて入れてくれる。部品の版が作業どうしでぶつかりにくくなる。

```powershell
winget install --id astral-sh.uv -e
```

入れたら PowerShell を開き直す。開き直しても `uv` が「認識されません」と出るなら、PC を再起動する。

winget でうまくいかない場合は、uv の公式のインストーラーでも入れられる。

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

uv 本体（数十 MB）だけは C: ドライブの決まった場所に入る。ほかのものは、次の手順で使うドライブに置く。

## 手順 3：置き場所を全部、使うドライブにする

uv と hf は、何も指定しないと、作ったものを C: ドライブに置く。置き場所を **環境変数** で指定する。

**環境変数**は、PC 全体やアプリに渡す「名前と値の組」の設定だ。アプリは起動するときにこれを読んで、置き場所などを決める。

<figure class="fig">
<svg viewBox="0 0 560 250" role="img" aria-label="uv 本体だけが C ドライブに入り、Python や部品やダウンロードの控えは使うドライブに入る図">
<rect class="fig-box" x="20" y="16" width="170" height="52" rx="8"/><text class="fig-t" x="105.0" y="39.0" text-anchor="middle">C: ドライブ</text><text class="fig-t-s" x="105.0" y="55.0" text-anchor="middle">uv.exe（数十MB）</text><rect class="fig-box-a" x="230" y="16" width="310" height="52" rx="8"/><text class="fig-t" x="385.0" y="39.0" text-anchor="middle">使うドライブ（H:\AI）</text><text class="fig-t-s" x="385.0" y="55.0" text-anchor="middle">それ以外の全部</text><rect class="fig-box" x="230" y="92" width="310" height="30" rx="8"/><text class="fig-m-s" x="244.0" y="112.0" text-anchor="start">uv\python</text><text class="fig-t-s" x="526.0" y="112.0" text-anchor="end">Python 本体</text><rect class="fig-box" x="230" y="130" width="310" height="30" rx="8"/><text class="fig-m-s" x="244.0" y="150.0" text-anchor="start">uv\cache</text><text class="fig-t-s" x="526.0" y="150.0" text-anchor="end">部品の控え</text><rect class="fig-box" x="230" y="168" width="310" height="30" rx="8"/><text class="fig-m-s" x="244.0" y="188.0" text-anchor="start">uv\tools と uv\bin</text><text class="fig-t-s" x="526.0" y="188.0" text-anchor="end">hf などの道具</text><rect class="fig-box" x="230" y="206" width="310" height="30" rx="8"/><text class="fig-m-s" x="244.0" y="226.0" text-anchor="start">hf</text><text class="fig-t-s" x="526.0" y="226.0" text-anchor="end">ダウンロードの作業用</text><line class="fig-a" x1="250" y1="68" x2="250" y2="92"/><rect class="fig-box" x="20" y="120" width="170" height="64" rx="8"/><text class="fig-t" x="105.0" y="141.0" text-anchor="middle">環境変数</text><text class="fig-t-s" x="105.0" y="157.0" text-anchor="middle">UV_… と HF_HOME</text><text class="fig-t-s" x="105.0" y="173.0" text-anchor="middle">で場所を決める</text><line class="fig-a" x1="190.0" y1="152.0" x2="223.0" y2="152.0"/><polygon class="fig-ah" points="230.0,152.0 223.0,156.5 223.0,147.5"/>
</svg>
<figcaption>環境変数で置き場所を指定すると、C: に入るのは uv 本体（数十MB）だけになる。</figcaption>
</figure>

```powershell
mkdir H:\AI\uv\cache, H:\AI\uv\python, H:\AI\uv\tools, H:\AI\uv\bin, H:\AI\hf -Force
setx UV_CACHE_DIR "H:\AI\uv\cache"
setx UV_PYTHON_INSTALL_DIR "H:\AI\uv\python"
setx UV_TOOL_DIR "H:\AI\uv\tools"
setx UV_TOOL_BIN_DIR "H:\AI\uv\bin"
setx HF_HOME "H:\AI\hf"
```

| 環境変数 | 何の置き場所か |
|---|---|
| `UV_CACHE_DIR` | uv がダウンロードした部品の控え（**キャッシュ**）。同じ部品を次に使うとき、ここから取るので速い |
| `UV_PYTHON_INSTALL_DIR` | uv が入れる Python 本体 |
| `UV_TOOL_DIR` | uv で入れる道具（hf など）の本体 |
| `UV_TOOL_BIN_DIR` | 道具の入口のファイル（`hf.exe` など） |
| `HF_HOME` | hf の作業用のファイル |

`setx` は、環境変数を「今後ずっと使う」設定として保存するコマンドだ。それぞれ「成功: 指定した値は保存されました。」と出ればよい。

**ただし、`setx` は今開いている PowerShell には効かない。** 次の 5 行で、今の画面にもすぐ効かせる。

```powershell
$env:UV_CACHE_DIR = "H:\AI\uv\cache"
$env:UV_PYTHON_INSTALL_DIR = "H:\AI\uv\python"
$env:UV_TOOL_DIR = "H:\AI\uv\tools"
$env:UV_TOOL_BIN_DIR = "H:\AI\uv\bin"
$env:HF_HOME = "H:\AI\hf"
```

`$env:名前 = "値"` は、今の PowerShell の中だけで環境変数を決める書き方だ。画面を閉じると消えるが、`setx` で保存したので、次に開いた画面では最初から効いている。

あとで置き場所を変えたくなったら、`setx` で値を入れ直し、PowerShell を開き直せばよい。ただし、すでに置いたファイルは自動では移らない。

## 手順 4：Python 3.11 を入れる

```powershell
cd ~
uv python install 3.11
```

| 部分 | 意味 |
|---|---|
| `cd ~` | 自分のフォルダに移動する。`~` は自分のフォルダを表す。存在しないフォルダの中にいると uv は何も表示せずに失敗するので、確実にあるフォルダへ移ってから打つ |
| `uv python install 3.11` | Python の 3.11 という版を入れる。置き場所は手順 3 で決めた `H:\AI\uv\python` になる |

3.11 にするのは、Strata の道具と、第 15 回で入れる Open WebUI の両方が対応している版だからだ。Open WebUI は 3.13 では動かない。

**確かめる**：

```powershell
uv --version
uv python list --only-installed
```

`cpython-3.11` で始まり、`H:\AI\uv\python` を含む行が出ればよい。同じ 3.11 の行が 2 行出ることがあるが、2 行目は近道なので問題ない。ほかの版の行が出るのは、もともと PC に入っていた Python だ。この連載では使わないので、そのままでよい。

### uv の使い方（この連載で使うのはこれだけ）

| コマンド | 意味 |
|---|---|
| `uv venv --python 3.11` | 今いるフォルダに、そのフォルダ専用の Python 置き場（`.venv`、**仮想環境**）を作る。だから先に `cd` で移動してから打つ |
| `uv pip install 部品名` | `.venv` に部品を入れる |
| `.\.venv\Scripts\activate` | そのフォルダ専用の Python を「使用中」にする。行の先頭に `(フォルダ名)` と出れば使用中だ |
| `deactivate` | 使用中をやめる |
| `uv tool install 道具名` | どこからでも使えるコマンドとして入れる |

**使用中の置き場には気をつける。** 使用中のまま別の作業で `uv pip install` を打つと、部品がその置き場に入ってしまう。別の作業を始める前に `deactivate` で使用中をやめる。この連載でも、Open WebUI を入れるとき（第 15 回）に Strata の置き場が使用中のままになっていた。第 15 回では、入れ先を `--python` ではっきり指定して防いでいる。

## 手順 5：hf を入れる

**hf** は、Hugging Face（第 3 回）からモデルをダウンロードするコマンドだ。途中で止まっても、続きから再開できる。

```powershell
uv tool install huggingface_hub
uv tool update-shell
$env:Path += ";H:\AI\uv\bin"
hf --help
```

| 行 | 意味 |
|---|---|
| `uv tool install huggingface_hub` | hf が入っている部品を、どこからでも使える道具として入れる |
| `uv tool update-shell` | `H:\AI\uv\bin` を **PATH**（コマンドを探す場所の一覧）に登録する。次に開いた PowerShell から効く |
| `$env:Path += ";H:\AI\uv\bin"` | 同じ登録を、今の PowerShell にもすぐ効かせる |
| `hf --help` | hf の使い方の一覧を出す。出れば入っている |

**確かめる**：`uv tool install` の表示に `H:\AI\uv\bin` が含まれ、`hf --help` で一覧が出ればよい。

`uv tool update-shell` の表示が `C:\Users\…\.local\bin` になったら、手順 3 の設定が今の画面に効いていない。`uv tool uninstall huggingface_hub` で外し、手順 3 の `$env:` の 5 行を打ってから入れ直す。

この連載のモデルは公開されているので、Hugging Face へのログインは要らない。

## 手順 6：Claude Code を確かめる

```powershell
claude --version
```

版番号が出ればよい。出なければ、Anthropic の公式ドキュメントにある Windows 向けの手順で入れる。

## まとめて確かめる

```powershell
nvidia-smi
nvcc --version
git --version
cmake --version
ninja --version
uv --version
hf --help
claude --version
```

全部に答えが返れば、道具はそろった。

| よくあるつまずき | 原因 | 直し方 |
|---|---|---|
| 「…は認識されません」 | 入れたあとに PowerShell を開き直していない | 開き直す。だめなら再起動 |
| 「ファンクションが間違っています (os error 1)」 | ドライブが exFAT | 第 6 回の手順で NTFS にする |
| 「スクリプトの実行が無効」 | PowerShell の安全設定 | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` を 1 回だけ打つ |

次の回では、Strata の設計図を取ってきて、strata.exe を組み立てる。
