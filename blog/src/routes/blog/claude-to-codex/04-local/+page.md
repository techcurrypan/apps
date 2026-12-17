---
title: 'Claude Code から Codex へ (4) GPU は 1 枚、使うモデルは 3 つ'
date: '2026-12-15'
summary: Open WebUI と Codex で同じ 3 台の Strata サーバーを使う。モデルを一つずつ入れ替える仕組みを実測値で試す。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

**この回が終わると**、三つのモデルを選べるのに、GPU のメモリには一つしか載せない仕組みを説明できる。Claude Code で使った接続先を Codex からも呼べるようにする。

まず下の図で Qwen4、次に Flash-Next を押してみてほしい。GPU が計算に使う専用メモリを VRAM と呼ぶ。この PC の容量は約 12 GiB。二つ目を載せる前に、一つ目の場所を空ける必要がある。

<Diagram kind="gpu" title="GPU の中身を切り替えてみる" caption="手元で測った GPU 全体の使用量を再現した図。待機中も画面表示などでメモリを使う。ボタンは読者の PC には接続しない。" />

## 1. 二つの入口と三つの接続先を確認する

ブラウザで自分が会話する入口は Open WebUI。Codex から依頼する入口は MCP だ。Codex から Open WebUI の画面を操作する必要はない。

<Diagram kind="join" title="どちらからも同じ Strata に届く" rows={[["ブラウザから","Open WebUI（3000）"],["Codex から","役割ごとの MCP"],["選んだ Strata サーバー","8080・8081・8082 のうち 1 台"]]} caption="3000 は画面の窓口。下の表の 8080〜8082 がモデルごとの窓口になる。" />

| 役割           | MCP の登録名    | モデル     | ポート |
| -------------- | --------------- | ---------- | ------ |
| 長文の整理     | `local-llm`     | Qwen4      | 8080   |
| コードの下書き | `local-coder`   | Flash-Next | 8081   |
| 文章の下書き   | `local-inkling` | Inkling    | 8082   |

ここからは[Strata の準備](/blog/local-llm/09-strata-build)、[モデルの切り替え](/blog/local-llm/14-switch)、[Open WebUI の導入](/blog/local-llm/15-openwebui)を済ませた Windows 環境を使う。以下のファイル名はこの PC の例だ。

## 2. サーバーだけを先に起動する

以前の個別起動用バッチには、起動と同時にモデルを読み込むものがあった。三つまとめて起動する前に、それぞれの設定を見直す。手元の Strata で使った Inkling 用 JSON の抜粋がこれだ。モデルの場所など、ほかの設定は残す。

```json
{
	"port": 8082,
	"lazy_load": true,
	"before_load": ["python.exe", "H:/AI/launch/release.py", "8082"],
	"before_load_strict": true,
	"before_load_timeout_s": 265,
	"min_free_vram_mib": 8000
}
```

`lazy_load` は最初の依頼まで読み込みを待つ設定。`python.exe` は使用する Python の絶対パスに直す。残りの二つも `port` と末尾の引数を自分の番号にそろえる。8,000 MiB はこの環境の空き容量の目安だ。利用中の Strata がこれらの設定に対応することを先に確かめよう。

<Diagram kind="flow" title="8082 に初めて依頼したとき" rows={[["Inkling への初回の依頼（8082）","release.py が 8080 と 8081 に解放を依頼"],["両方の応答を確認","解放済み、または未ロードなら次へ"],["GPU の空き容量を確認","8,000 MiB 以上あれば次へ"],["Inkling を読み込む","8082 が依頼に回答する"]]} caption="解放に失敗したときや空き容量が足りないときは、読み込みを中止する。" />

`release.py` は自分で用意した補助プログラムだ。要点を抜き出すとこうなる。接続を拒否されたポートは停止中として扱い、応答の異常や時間切れでは処理を止める。

```python
import http.client
import json
import sys

ports = (8080, 8081, 8082)
me = int(sys.argv[1])
if me not in ports:
    raise ValueError(me)
for port in ports:
    if port == me:
        continue
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=125)
    try:
        try:
            conn.connect()
        except ConnectionRefusedError:
            continue
        conn.request("POST", "/unload?wait=1", b"{}", {"Content-Type": "application/json"})
        reply = conn.getresponse()
        if reply.status != 200 or json.loads(reply.read()).get("status") not in ("unloaded", "not loaded"):
            raise RuntimeError(f"Strata {port} could not release GPU")
    finally:
        conn.close()
```

これは同時に来た二つの依頼を並べる仕組みまでは持たない。自分の PC では一度に一件だけ頼む。三つの起動処理と Open WebUI をまとめた自作の `start-silent.vbs` を使い、起動後に次を確認した。

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,8080,8081,8082 |
  Select-Object LocalPort, OwningProcess
nvidia-smi
```

ポートが開いていて、VRAM が待機時に近ければ狙いどおり。8082 が既に使用中だったときは、次のようにプロセスを調べた。古い起動分かを確かめる前に停止しない。

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8082 |
  ForEach-Object { Get-Process -Id $_.OwningProcess }
```

## 3. ブラウザと Codex を別々に試す

[手元の Open WebUI](http://localhost:3000/) で管理者の接続設定を開き、OpenAI 互換の接続として `http://127.0.0.1:8080/v1` を登録する。8081、8082 も同様に保存し、チャットの候補に三つ出るかを見る。これは同じ Windows 上で直接動かす場合のアドレスだ。

Codex には以前の [MCP の取り次ぎプログラム](/blog/local-llm/12-claude-code)を登録する。`uv` が使える環境で、`~/.codex/config.toml` に追加する一つ分の例を示す。既に同じ名前があれば重複させない。

```toml
[mcp_servers.local-coder]
command = "uv"
args = ["run", "--no-project", "--python", "3.11", "H:/AI/mcp/local_llm_mcp.py"]

[mcp_servers.local-coder.env]
LOCAL_LLM_BASE_URL = "http://127.0.0.1:8081/v1"
LOCAL_LLM_NAME = "local-coder"
```

表に合わせて二つの見出しの登録名、URL のポート、`LOCAL_LLM_NAME` を変えて残りを追加する。Codex を再起動し、`/mcp` で登録を確認する。

## 4. 一件ずつ送る

ブラウザの一覧で三つ見えたところで、まだ回答の確認は済んでいない。モデルを選んで短い質問を送り、応答を待ってから次に移る。Codex 側でも「local-coder の local_status だけを確認して」と頼む。この環境の `local_status` は短い推論を行うので、確認だけでもモデルが入れ替わる。

手元の切り替え試験では Qwen4 が約 50 秒、Flash-Next が約 4 分、Inkling が約 70 秒、再び Qwen4 が約 95 秒かかった。これはブラウザの表示速度ではなく、読み込みを含む待ち時間だ。短い作業を交互に頼むと、この待ち時間を何度も払う。そこで[次回は依頼する仕事の大きさを決める](/blog/claude-to-codex/05-loop)。

公式資料（2026年12月15日確認）　[Open WebUI の接続設定](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)・[Codex の MCP 設定](https://developers.openai.com/codex/mcp/)
