---
title: 'ローカルLLMを作る (17) Claude Code から2つを使い分ける'
date: '2026-12-29'
summary: 取り次ぎ役をもう 1 つ、Flash-Next の 8081 番向けに登録する。同じプログラムを、つなぎ先だけ変えて使う。交互に呼ばない作業ルールも足す。
tags: ['ai', 'llm', 'mcp']
---

<script>
	import DrivePicker from '../../../../lib/DrivePicker.svelte';
</script>

<DrivePicker />


**この回が終わると**、Claude Code が、普段の下作業は Qwen4 に、量の多いコードは Flash-Next に任せるようになる。

**使う画面**：コマンドプロンプト、PowerShell

## しくみ

<figure class="fig">
<svg viewBox="0 0 560 250" role="img" aria-label="Claude Code が作業の種類で、local-llm と local-coder を使い分ける図">
<rect class="fig-box" x="200" y="16" width="160" height="48" rx="8"/><text class="fig-t" x="280.0" y="37.0" text-anchor="middle">Claude Code</text><text class="fig-t-s" x="280.0" y="53.0" text-anchor="middle">作業ルールで選ぶ</text><rect class="fig-box" x="20" y="100" width="240" height="52" rx="8"/><text class="fig-t" x="140.0" y="123.0" text-anchor="middle">local-llm</text><text class="fig-t-s" x="140.0" y="139.0" text-anchor="middle">要約、言い換え、短い下書き</text><rect class="fig-box" x="300" y="100" width="240" height="52" rx="8"/><text class="fig-t" x="420.0" y="123.0" text-anchor="middle">local-coder</text><text class="fig-t-s" x="420.0" y="139.0" text-anchor="middle">量の多いコード、念入りなレビュー</text><line class="fig-a" x1="250.0" y1="64.0" x2="146.7" y2="97.8"/><polygon class="fig-ah" points="140.0,100.0 145.3,93.5 148.1,102.1"/><line class="fig-a" x1="310.0" y1="64.0" x2="413.3" y2="97.8"/><polygon class="fig-ah" points="420.0,100.0 411.9,102.1 414.7,93.5"/><rect class="fig-box-a" x="20" y="186" width="240" height="48" rx="8"/><text class="fig-t" x="140.0" y="215.0" text-anchor="middle">8080番：Qwen4</text><rect class="fig-box-a" x="300" y="186" width="240" height="48" rx="8"/><text class="fig-t" x="420.0" y="215.0" text-anchor="middle">8081番：Flash-Next</text><line class="fig-a" x1="140.0" y1="152.0" x2="140.0" y2="179.0"/><polygon class="fig-ah" points="140.0,186.0 135.5,179.0 144.5,179.0"/><line class="fig-a" x1="420.0" y1="152.0" x2="420.0" y2="179.0"/><polygon class="fig-ah" points="420.0,186.0 415.5,179.0 424.5,179.0"/>
</svg>
<figcaption>同じプログラムを、つなぎ先だけ変えて2つ登録する。交互に呼ぶと毎回入れ替わりが起きる。</figcaption>
</figure>

第 12 回の取り次ぎ役 `local_llm_mcp.py` は、話しかける窓口を環境変数 `LOCAL_LLM_BASE_URL` で変えられる。そこで、**同じプログラムを、つなぎ先だけ変えてもう 1 つ登録する**。新しく入れるものはない。

| 登録の名前 | つなぎ先 | 中のモデル | 任せる作業 |
|---|---|---|---|
| `local-llm`（第 12 回） | 8080 | Qwen4 | 要約、言い換え、翻訳、短い下書き |
| `local-coder`（この回） | 8081 | Flash-Next | 量の多いコードの下書き、画面（UI）のコード、念入りなレビュー |

Claude は、登録の名前で 2 つを見分ける。どちらに頼むかは、作業ルール（CLAUDE.md）を材料に Claude が決める（第 4 回）。

## 手順 1：2 つ目を登録する

**この手順は、PowerShell ではなくコマンドプロンプトで打つ。** PowerShell は途中の `--` を消すことがあり、登録が壊れるためだ（第 12 回では、それを避けるために add-json の形を使った）。

スタートメニューで「cmd」と入れて、コマンドプロンプトを開く。次の 1 行を貼り付けて Enter を押す。

```bat
claude mcp add --env LOCAL_LLM_BASE_URL=http://127.0.0.1:8081/v1 --env LOCAL_LLM_TIMEOUT=1800 --env UV_CACHE_DIR=H:\AI\uv\cache --env UV_PYTHON_INSTALL_DIR=H:\AI\uv\python --transport stdio --scope user local-coder -- uv run --no-project --python 3.11 H:/AI/Qwen4/mcp/local_llm_mcp.py
```

| 部分 | 何を指定するか | なぜこの値か |
|---|---|---|
| `--env LOCAL_LLM_BASE_URL=…8081/v1` | 話しかける窓口 | 8081 は Flash-Next の窓口だから。`local-llm` は何も指定していないので、標準の 8080 につながっている |
| `--env LOCAL_LLM_TIMEOUT=1800` | 返事を何秒まで待つか | Flash-Next は読み込みだけで約 15 分かかる。標準の 600 秒（10 分）では、返事の前に諦めてしまうので、30 分にする |
| `--env UV_CACHE_DIR=…` と `--env UV_PYTHON_INSTALL_DIR=…` | uv の部品と Python の置き場 | C: ドライブに置かれないように、念のため指定する（第 8 回と同じ場所） |
| `--transport stdio` | Claude Code とのやり取りの方法 | `local-llm` と同じく、窓口番号を使わずに直接話す（第 4 回） |
| `--scope user` | どこで使えるか | どのフォルダで Claude Code を開いても使える |
| `local-coder` | 登録の名前 | Claude はこの名前で見分ける |
| `--` から後ろ | 取り次ぎ役を起動するコマンド | `local-llm` と同じ |

`--env` のすぐ後ろに登録の名前を書くと、名前も環境変数の続きと読まれてしまう。そのため、名前は `--scope user` の後ろに置いている。

登録はあとから変えられる。`claude mcp remove local-coder --scope user` で消してから、登録し直す。

## 手順 2：確かめる

```bat
claude mcp list
claude mcp get local-coder
```

| コマンド | 出ればよいもの |
|---|---|
| `claude mcp list` | `local-llm` と `local-coder` の両方に `√ Connected` |
| `claude mcp get local-coder` | Environment の欄に `LOCAL_LLM_BASE_URL=http://127.0.0.1:8081/v1` |

`list` では 2 つが同じコマンドに見える。`list` は環境変数を表示しないためで、中身は正しく分かれている。この確かめでは、取り次ぎ役が起動するだけで、モデルは読み込まれない。

## 手順 3：作業ルールを入れ替える

2 つの使い分けを書き足した作業ルールに入れ替える。ここからは PowerShell で打つ。

```powershell
Invoke-WebRequest -Uri https://blog.techcurrybread.workers.dev/files/local-llm/claude-rules-2.md -OutFile H:\AI\Qwen4\mcp\CLAUDE.md
Copy-Item H:\AI\Qwen4\mcp\CLAUDE.md "$env:USERPROFILE\.claude\CLAUDE.md"
```

2 行目は、第 12 回で置いた作業ルールを上書きする。第 12 回で、もとからあった CLAUDE.md に付け足した場合は、上書きせずに、[claude-rules-2.md](/files/local-llm/claude-rules-2.md) の「2つの切り替えについて」の部分だけを手で書き足す。

### 書き足したルール

| ルール | 理由 |
|---|---|
| 普段の下作業は `local-llm`（Qwen4）を使う | 読み込みが早く、軽い作業には十分なため |
| 量の多いコードや画面のコードは `local-coder`（Flash-Next）を使う | コードに強いため |
| `local-llm` と `local-coder` を交互に呼ばない。使うときは、作業をまとめて続けて頼む | 切り替えるたびに読み込み直しが入る（Flash-Next は約 15 分） |
| `local-coder` の `local_status` も、使うと決めたときだけ呼ぶ | 状態を確かめるだけでも、Flash-Next の読み込みが始まるため |
| 時間がかかる切り替えの前に、あなたに一言伝える | Open WebUI で使っている最中のモデルも外れるため |

## 手順 4：試す

Claude Code で、次のように頼む。

```text
local-coder を使って、Python で CSV を読み込んで列ごとの平均を出すスクリプトの下書きを書かせて。
下書きは確認してから見せて。
```

Flash-Next が読み込まれていなければ、最初の返事まで約 15 分かかる。Claude が `local-coder` の `local_draft_code` を使い、下書きを確かめてから見せれば完成だ。

これで、この連載で作るものは全部そろった。

## 困ったときは

エラーが出たら、エラー文をそのまま Claude Code に見せるのがいちばん早い。そのとき、次の 3 つを一緒に伝える。

| 伝えること | 例 |
|---|---|
| どの画面で打ったか | PowerShell、コマンドプロンプト、ブラウザ |
| 何を打ったか | 打ったコマンドを、そのまま貼る |
| 何が出たか | エラー文を、途中で切らずに貼る |
