---
title: 'Claude Code から Codex へ (4) GPUは1枚。3つのモデルをどう切り替えるか'
date: '2026-12-15'
summary: Strataの待受とモデルの読み込みを分け、前のモデルを解放する自作のPythonコードを読みます。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

RTX4070 SUPER の VRAM（GPUの作業メモリ）は 12282MiB です。Qwen4・Inkling・Flash-Next を同時に載せる余地はありません。だから Strata（モデルを待たせておくサーバー）を3つ立て、待受ポートを分けます。8080 が Qwen4、8082 が Inkling、8081 が Flash-Next。サーバーは3つ待受状態にできますが、実機では GPU に実際にロードされるのは1つだけです。

## Open WebUIから人が聞く経路

朝、記事本文の叩き台を作るときは、Open WebUI の画面で8080の Qwen4 を選び、質問を直接打ちます。人が画面越しに聞く経路で、入力してから返答が画面に出るまでの間、モデルがGPUへ載ります。資料を読み上げる用途でも同じ8080です。

## Codexから scripts/llm.cjs batch で送る経路

サンプル実装を書くときは、Codex が自作の Node スクリプト scripts/llm.cjs を batch 引数付きで呼び出し、8082 の Inkling に送ります。batch は依頼をまとめて1回で投げる方式で、結果はファイルとして受け取ります。人が画面を見ている必要がありません。その実装の第三者レビューは、8081 の Flash-Next へ別の呼び出しで投げます。

## 待受・常駐・lazy_load・解放の意味

待受は通信を受けられる状態、待受ポートは「どの番地で質問を受けるか」の番号、常駐はモデルをGPUに載せっぱなしにすること、lazy_load は「質問が来るまで載せない」設定、解放は載せたモデルをGPUから下ろすことです。lazy_load を選んでおけば、使っていない2つは VRAM を空けたままにできます。

## 経路が分かれていても排他はできない

Open WebUI で人が8080に聞きながら、Codex が8082へ batch を投げると、GPUには2つ目のモデルを載せようとする状況が起きます。重なりを避ける判断は呼び出し側の仕事で、gpu.lock は自作バッチ間だけで有効です。

ここからは[Strata の準備](/blog/local-llm/09-strata-build)、[モデルの切り替え](/blog/local-llm/14-switch)、[Open WebUI の導入](/blog/local-llm/15-openwebui)を済ませた Windows 環境を使う。以下のファイル名はこの PC の例だ。

## Inklingを読み込む前に、ほかのモデルにメモリを空けてもらう

```json
{
	"port": 8082,
	"lazy_load": true,
	"before_load": ["python.exe", "<作業フォルダー>/release.py", "8082"],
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

公式資料（2026年12月18日確認）　[Strata](https://github.com/saatvik-viniak/Strata)、[Open WebUI](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)、[MCP](https://developers.openai.com/codex/mcp/)
