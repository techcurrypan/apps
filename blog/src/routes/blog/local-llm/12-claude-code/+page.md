---
title: 'ローカルLLMを作る (12) Claude Code とつなぐ'
date: '2026-12-24'
summary: 取り次ぎ役（MCP サーバ）を置いて Claude Code に登録し、何を任せるかの作業ルール（CLAUDE.md）を置く。Claude が長いファイルを Qwen4 に要約させるまで。
tags: ['ai', 'llm', 'mcp']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、Claude Code が、長いファイルの要約や下書きを Qwen4 に任せるようになる。MCP のしくみは第 4 回で説明した。

**使う画面**：PowerShell、Claude Code

## 置くもの

<figure class="fig">
<svg viewBox="0 0 560 250" role="img" aria-label="Claude Code に取り次ぎ役を登録し、作業ルールを置いたあとのつながり">
<rect class="fig-box" x="20" y="16" width="160" height="52" rx="8"/><text class="fig-t" x="100.0" y="47.0" text-anchor="middle">Claude Code</text><rect class="fig-box" x="220" y="16" width="150" height="52" rx="8"/><text class="fig-t" x="295.0" y="39.0" text-anchor="middle">.claude.json</text><text class="fig-t-s" x="295.0" y="55.0" text-anchor="middle">登録表</text><rect class="fig-box" x="400" y="16" width="140" height="52" rx="8"/><text class="fig-t" x="470.0" y="39.0" text-anchor="middle">CLAUDE.md</text><text class="fig-t-s" x="470.0" y="55.0" text-anchor="middle">作業ルール</text><line class="fig-a" x1="220.0" y1="52.0" x2="187.0" y2="52.0"/><polygon class="fig-ah" points="180.0,52.0 187.0,47.5 187.0,56.5"/><text class="fig-t-xs" x="200.0" y="86.0" text-anchor="middle">起動のしかた</text><polyline class="fig-a" points="470,68 470,98 160,98 160,76"/><polygon class="fig-ah" points="160,68 155.5,77 164.5,77"/><text class="fig-t-xs" x="400.0" y="112.0" text-anchor="middle">いつ使うか</text><rect class="fig-box-a" x="20" y="120" width="220" height="52" rx="8"/><text class="fig-t" x="130.0" y="143.0" text-anchor="middle">local_llm_mcp.py</text><text class="fig-t-s" x="130.0" y="159.0" text-anchor="middle">取り次ぎ役（stdio で話す）</text><line class="fig-a" x1="100.0" y1="68.0" x2="100.0" y2="113.0"/><polygon class="fig-ah" points="100.0,120.0 95.5,113.0 104.5,113.0"/><text class="fig-t-s" x="108.0" y="98.0" text-anchor="start">起動</text><rect class="fig-box-a" x="300" y="120" width="240" height="52" rx="8"/><text class="fig-t" x="420.0" y="143.0" text-anchor="middle">8080番の窓口</text><text class="fig-t-s" x="420.0" y="159.0" text-anchor="middle">Qwen4</text><line class="fig-a" x1="240.0" y1="146.0" x2="293.0" y2="146.0"/><polygon class="fig-ah" points="300.0,146.0 293.0,150.5 293.0,141.5"/><text class="fig-t-s" x="250.0" y="138.0" text-anchor="start">HTTP</text><rect class="fig-box" x="20" y="196" width="520" height="40" rx="8" stroke-dasharray="4 4"/><text class="fig-t" x="280.0" y="221.0" text-anchor="middle">ファイルを読むのは取り次ぎ役。Claude 本体には要約だけが届く</text>
</svg>
<figcaption>登録表は「どう起動するか」、CLAUDE.md は「いつ使うか」を Claude Code に教える。</figcaption>
</figure>

| ファイル | 置き場所 | 何か | 誰が作ったか |
|---|---|---|---|
| `local_llm_mcp.py` | `H:\AI\Qwen4\mcp` | 取り次ぎ役のプログラム。Python の標準の機能だけで動くので、部品の追加は要らない | この連載で Claude が書いた |
| `.claude.json` の中の 1 項目 | 自分のフォルダ（C: ドライブ） | Claude Code の登録表。手順 2 のコマンドが自動で書き込む | Claude Code |
| `CLAUDE.md` | 自分のフォルダの `.claude` の中 | Claude への作業ルール | この連載で Claude が書いた |

`.claude.json` と `.claude` フォルダは、Claude Code が決めた場所（C: ドライブの自分のフォルダ）にある。ここだけは使うドライブに移せない。どちらも小さなファイルだ。

## 手順 1：取り次ぎ役を置く

このブログに置いてあるファイルを、そのままダウンロードする。

```powershell
Invoke-WebRequest -Uri https://blog.techcurrybread.workers.dev/files/local-llm/local_llm_mcp.py -OutFile H:\AI\Qwen4\mcp\local_llm_mcp.py
Invoke-WebRequest -Uri https://blog.techcurrybread.workers.dev/files/local-llm/claude-rules-1.md -OutFile H:\AI\Qwen4\mcp\CLAUDE.md
```

`Invoke-WebRequest -Uri 住所 -OutFile 保存先` は、ネットのファイルを保存するコマンドだ。

中身を自分の目で確かめてから使いたい場合は、ブラウザで [local_llm_mcp.py](/files/local-llm/local_llm_mcp.py) と [claude-rules-1.md](/files/local-llm/claude-rules-1.md) を開けば読める。

### 動くか試す

```powershell
uv run --no-project --python 3.11 H:\AI\Qwen4\mcp\local_llm_mcp.py
```

| 部分 | 意味 |
|---|---|
| `uv run` | uv が用意した Python でプログラムを動かす |
| `--no-project` | 周りのフォルダの設定を気にせず、このファイルだけを動かす |
| `--python 3.11` | Python 3.11 で動かす（第 8 回で入れたもの） |

`[local-llm] 起動しました。接続先: http://127.0.0.1:8080/v1` と出て止まればよい。止まって見えるのは、Claude Code からの頼みを待っている状態だ。Ctrl + C で終わらせる。

普段は、自分でこのコマンドを打つ必要はない。Claude Code が起動のたびに自分で動かす（第 4 回）。

### 取り次ぎ役の設定

取り次ぎ役は、環境変数（第 8 回）で設定を変えられる。普段は変えなくてよい。

| 環境変数 | 標準の値 | 意味 |
|---|---|---|
| `LOCAL_LLM_BASE_URL` | `http://127.0.0.1:8080/v1` | 話しかける窓口。第 17 回で 8081 番用を作るときに使う |
| `LOCAL_LLM_MODEL` | `strata` | 窓口に伝えるモデルの名前 |
| `LOCAL_LLM_TIMEOUT` | `600` | 返事を何秒まで待つか |
| `LOCAL_LLM_MAX_INPUT_CHARS` | `60000` | 1 回に渡す文字数の上限。コンテキスト 32K に合わせた |

## 手順 2：Claude Code に登録する

```powershell
claude mcp add-json local-llm --scope user '{\"command\":\"uv\",\"args\":[\"run\",\"--no-project\",\"--python\",\"3.11\",\"H:/AI/Qwen4/mcp/local_llm_mcp.py\"]}'
claude mcp list
```

| 部分 | 意味 |
|---|---|
| `claude mcp add-json` | 取り次ぎ役の登録を、JSON のまとまりで渡す |
| `local-llm` | 登録する名前。Claude にはこの名前で見える |
| `--scope user` | どのフォルダで Claude Code を開いても使えるようにする |
| `'{…}'` | 起動のしかた。手順 1 で試したコマンドを、JSON で書いたもの |

JSON の中で `\"` と書いているのは、PowerShell から Claude Code に `"` を正しく渡すためだ。ファイルの場所を `\` ではなく `/` で区切っているのは、JSON の中では `\` が特別な意味を持つためだ。

**なぜ `claude mcp add … -- uv run …` の形を使わないのか**：PowerShell は、途中の `--` を勝手に消すことがある。消えると `error: unknown option '--no-project'` で止まる。add-json の形なら `--` を使わない。

**確かめる**：`claude mcp list` で `local-llm` に `√ Connected` と出ればよい。Connected は、試しに起動して会話できたという意味だ。この確かめでは、モデルは読み込まれない。

登録をやり直すときは、`claude mcp remove local-llm --scope user` で消してから登録し直す。

### 何が書き込まれたか

登録のコマンドは、自分のフォルダの `.claude.json` の `mcpServers` という欄に、次の内容を書き込む。

```json
"local-llm": {
  "type": "stdio",
  "command": "uv",
  "args": ["run", "--no-project", "--python", "3.11", "H:/AI/Qwen4/mcp/local_llm_mcp.py"]
}
```

「local-llm という道具を使うときは、uv に Python 3.11 で local_llm_mcp.py を動かしてもらい、stdio で話す」という意味だ。

## 手順 3：作業ルール（CLAUDE.md）を置く

**なぜ要るか**：道具を登録しただけでは、Claude は長いファイルも自分で読んでしまう。それでは利用量が減らない。「何を任せ、何を自分でやるか」を毎回伝える。

| 置き場所 | 効く範囲 |
|---|---|
| 自分のフォルダの `.claude\CLAUDE.md` | すべての作業フォルダ |
| 作業するフォルダの一番上（例：`H:\project\CLAUDE.md`） | そのフォルダだけ |

すべてのフォルダで効くように、自分のフォルダの `.claude` にコピーする。すでに CLAUDE.md がある場合は、上書きせずに止まる。

```powershell
if (Test-Path "$env:USERPROFILE\.claude\CLAUDE.md") { "すでにあります。上書きせずに止めました" } else { Copy-Item H:\AI\Qwen4\mcp\CLAUDE.md "$env:USERPROFILE\.claude\CLAUDE.md"; "コピーしました" }
```

`$env:USERPROFILE` は自分のフォルダの場所を表す環境変数だ。

「すでにあります」と出た場合は、今ある内容を消さないよう、最後に付け足す。

```powershell
Add-Content "$env:USERPROFILE\.claude\CLAUDE.md" ("`n" + (Get-Content H:\AI\Qwen4\mcp\CLAUDE.md -Raw -Encoding UTF8)) -Encoding UTF8
```

### 作業ルールの中身

| 決めていること | 内容 |
|---|---|
| ローカルLLMに任せる | 1 ファイル 300 行以上の読み込みは要約の道具で。定型のコードの下書き、変更前の一次レビュー、文章の下書きや翻訳 |
| Claude が自分でやる | 設計の判断、ローカルLLMの出力の確かめ、セキュリティや削除にかかわる操作、短いファイルの確認 |
| 使い方 | 最初に `local_status` で動いているか確かめる。動いていなければ、あなたに伝えて、使わずに続けるか確かめる |
| 量 | 1 回に渡すのはおよそ 6 万文字まで |
| 報告 | 最後の報告に、どの部分をローカルLLMに任せたかを 1 行添える |

## 手順 4：試す

1. `start-qwen4.bat` で Qwen4 の窓口を開いておく（第 11 回）。
2. 作業用のフォルダに移って、Claude Code を開く。

```powershell
cd H:\AI\Qwen4
claude
```

「このフォルダを信用しますか？」と聞かれたら、「Yes, I trust this folder」を選ぶ。自分のフォルダ（`C:\Users\ユーザー名`）で開いたときは、個人のファイルが多いので「No, exit」を選び、作業用のフォルダで開き直す。

3. Claude Code の入力欄（`>`）に、次の文を入れる。PowerShell に直接打つのではない。

```text
local_status でローカルAIが動いているか確認して。
動いていたら、H:\AI\Strata\source\README.md をローカルAIに要約させて、その要約を見せて。
```

初回は、道具を使ってよいか聞かれるので許可する。

**確かめる**：Claude が `local_summarize_files` を使い、要約が表示され、最後に「ローカルLLMの担当：…」と 1 行添えられていれば完成だ。終わるときは `/exit` と入れる。

Qwen4 の窓口を止めたまま Claude Code を使っても問題ない。その場合、Claude は `local_status` で返事がないことに気づき、ローカルLLMを使わずに続けるか確かめてくる。

ここまでで、Qwen4 を Claude Code の下請けにする形ができた。次の回からは、コード用の 2 つ目のモデルを入れる。
