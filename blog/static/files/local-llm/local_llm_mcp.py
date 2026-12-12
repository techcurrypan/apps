# -*- coding: utf-8 -*-
"""
local_llm_mcp.py
================
Claude Code から、PC内で動くローカルLLM（Strata）に下作業を頼むための MCP サーバです。

しくみ
------
Claude Code ──(MCP)──> このプログラム ──(OpenAI互換API)──> Strata (http://127.0.0.1:8080/v1)

- Python の標準ライブラリだけで動きます（部品の追加インストールは不要です）。
- Claude Code が「道具（ツール）」として呼び出します。
- ファイルの中身はこのプログラムが直接読み、ローカルLLMに渡します。
  Claude には要約や下書きなどの「結果」だけが返るので、Claude が読む量が減ります。

登録方法（PowerShell で1回だけ）
--------------------------------
  claude mcp add-json local-llm --scope user '{\\"command\\":\\"uv\\",\\"args\\":[\\"run\\",\\"--no-project\\",\\"--python\\",\\"3.11\\",\\"H:/AI/Qwen4/mcp/local_llm_mcp.py\\"]}'

設定（環境変数。普通は変更不要）
--------------------------------
  LOCAL_LLM_BASE_URL        既定: http://127.0.0.1:8080/v1
  LOCAL_LLM_MODEL           既定: strata
  LOCAL_LLM_API_KEY         既定: none
  LOCAL_LLM_TIMEOUT         既定: 600   （秒。長い要約は時間がかかるため長め）
  LOCAL_LLM_MAX_INPUT_CHARS 既定: 60000 （1回に渡す文字数の上限。Context 32K 向け）
"""

import json
import os
import re
import sys
import urllib.error
import urllib.request

SERVER_NAME = "local-llm"
SERVER_VERSION = "0.1.0"
DEFAULT_PROTOCOL = "2025-06-18"

BASE_URL = os.environ.get("LOCAL_LLM_BASE_URL", "http://127.0.0.1:8080/v1").rstrip("/")
MODEL = os.environ.get("LOCAL_LLM_MODEL", "strata")
API_KEY = os.environ.get("LOCAL_LLM_API_KEY", "none")
TIMEOUT = float(os.environ.get("LOCAL_LLM_TIMEOUT", "600"))
MAX_INPUT_CHARS = int(os.environ.get("LOCAL_LLM_MAX_INPUT_CHARS", "60000"))

SYSTEM_JA = (
    "あなたは優秀なアシスタントです。必ず日本語で、簡潔かつ正確に答えてください。"
    "分からないことは推測せず「不明」と書いてください。"
)

# ---------------------------------------------------------------------------
# ローカルLLM（OpenAI互換API）を呼ぶ部分
# ---------------------------------------------------------------------------

THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL)
THINK_OPEN_RE = re.compile(r"<think>.*\Z", re.DOTALL)  # 閉じないまま上限で切れた考える過程


def call_local_llm(messages, max_tokens=2048, temperature=0.7):
    """Strata の /v1/chat/completions を呼び、返事の文章を返す。"""
    body = json.dumps(
        {
            "model": MODEL,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "stream": False,
        },
        ensure_ascii=False,
    ).encode("utf-8")
    req = urllib.request.Request(
        BASE_URL + "/chat/completions",
        data=body,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Authorization": "Bearer " + API_KEY,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    choice = data["choices"][0]
    text = choice["message"].get("content") or ""
    # 考える過程（<think>…</think>）が混ざっていたら取り除く。閉じていないもの（途中で切れたもの）も取り除く
    text = THINK_RE.sub("", text)
    text = THINK_OPEN_RE.sub("", text).strip()
    if choice.get("finish_reason") == "length":
        text += "\n\n（注意：返事の長さの上限に達したため、ここで途切れています）"
    usage = data.get("usage") or {}
    return text, usage


def read_text_file(path):
    """ファイルを文字列として読む（UTF-8 → だめなら CP932）。"""
    if not os.path.isfile(path):
        raise FileNotFoundError("ファイルが見つかりません: " + path)
    with open(path, "rb") as f:
        raw = f.read()
    for enc in ("utf-8", "utf-8-sig", "cp932"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def gather_files(paths):
    """複数ファイルを見出し付きで1つの文字列にまとめる。上限を超えたら切り詰める。"""
    parts = []
    for p in paths:
        parts.append("===== ファイル: {} =====\n{}".format(p, read_text_file(p)))
    joined = "\n\n".join(parts)
    note = ""
    if len(joined) > MAX_INPUT_CHARS:
        joined = joined[:MAX_INPUT_CHARS]
        note = "（注意: 入力が長すぎたため先頭 {} 文字だけを渡しました）\n".format(MAX_INPUT_CHARS)
    return joined, note


# ---------------------------------------------------------------------------
# Claude Code に見せる「道具（ツール）」の定義
# ---------------------------------------------------------------------------

TOOLS = [
    {
        "name": "local_status",
        "description": "ローカルLLM（Strata）が起動していて返事をするか確認する。最初に1回使う。",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "local_ask",
        "description": (
            "ローカルLLMに自由な質問や下書きを頼む。調べ物の整理、文章の下書き、"
            "単純な変換など、最終判断が要らない作業向け。"
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string", "description": "ローカルLLMへの依頼文"},
                "max_tokens": {"type": "integer", "description": "返事の長さの上限（既定 2048）"},
            },
            "required": ["prompt"],
        },
    },
    {
        "name": "local_summarize_files",
        "description": (
            "指定したファイルをローカルLLMが読み、要約だけを返す。"
            "長いファイルやログを Claude が直接読む代わりに使う。"
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "paths": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "読むファイルの絶対パス（複数可）",
                },
                "focus": {
                    "type": "string",
                    "description": "特に知りたいこと（例: エラーの原因、関数の一覧）",
                },
            },
            "required": ["paths"],
        },
    },
    {
        "name": "local_draft_code",
        "description": (
            "ローカルLLMにコードの下書きを書かせる。参考ファイルを渡せる。"
            "結果は必ず Claude が確認してから使うこと。"
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "instructions": {"type": "string", "description": "何を書くかの指示"},
                "context_paths": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "参考にするファイルの絶対パス（任意）",
                },
            },
            "required": ["instructions"],
        },
    },
    {
        "name": "local_review",
        "description": (
            "ローカルLLMにファイルの一次レビューをさせ、気になる点の一覧だけを返す。"
            "採否の判断は Claude が行う。"
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "paths": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "レビューするファイルの絶対パス（複数可）",
                },
                "focus": {"type": "string", "description": "観点（例: バグ、読みやすさ）"},
            },
            "required": ["paths"],
        },
    },
]


def run_tool(name, args):
    """ツールを実行して、Claude に返す文章を作る。"""
    if name == "local_status":
        text, _ = call_local_llm(
            [{"role": "user", "content": "「OK」とだけ答えてください。"}], max_tokens=512
        )
        return "ローカルLLMは応答しています（{}）。返事: {}".format(BASE_URL, text)

    if name == "local_ask":
        text, usage = call_local_llm(
            [
                {"role": "system", "content": SYSTEM_JA},
                {"role": "user", "content": args["prompt"]},
            ],
            max_tokens=int(args.get("max_tokens") or 2048),
        )
        return text

    if name == "local_summarize_files":
        content, note = gather_files(args["paths"])
        focus = args.get("focus") or "全体の要点"
        prompt = (
            "次のファイルを読み、「{}」を中心に要約してください。"
            "重要な名前・数値・行番号はそのまま残し、箇条書きで最大20行にしてください。\n\n{}"
        ).format(focus, content)
        text, _ = call_local_llm(
            [{"role": "system", "content": SYSTEM_JA}, {"role": "user", "content": prompt}],
            max_tokens=4096,
            temperature=0.3,
        )
        return note + text

    if name == "local_draft_code":
        context = ""
        note = ""
        if args.get("context_paths"):
            context, note = gather_files(args["context_paths"])
        prompt = "次の指示どおりにコードを書いてください。説明は短く、コードを中心に。\n\n指示:\n{}".format(
            args["instructions"]
        )
        if context:
            prompt += "\n\n参考ファイル:\n" + context
        text, _ = call_local_llm(
            [{"role": "system", "content": SYSTEM_JA}, {"role": "user", "content": prompt}],
            max_tokens=4096,
            temperature=0.4,
        )
        return note + "【ローカルLLMによる下書き。採用前に確認してください】\n" + text

    if name == "local_review":
        content, note = gather_files(args["paths"])
        focus = args.get("focus") or "バグ、危険な処理、分かりにくい箇所"
        prompt = (
            "次のファイルをレビューし、「{}」の観点で気になる点だけを列挙してください。"
            "各項目は「ファイル名:行番号 - 内容」の形で、確信度（高/中/低）を付けてください。\n\n{}"
        ).format(focus, content)
        text, _ = call_local_llm(
            [{"role": "system", "content": SYSTEM_JA}, {"role": "user", "content": prompt}],
            max_tokens=2048,
            temperature=0.3,
        )
        return note + "【ローカルLLMによる一次レビュー】\n" + text

    raise ValueError("知らないツールです: " + name)


# ---------------------------------------------------------------------------
# MCP のやり取り（標準入出力で JSON を1行ずつ受け渡す）
# ---------------------------------------------------------------------------


def send(msg):
    sys.stdout.buffer.write((json.dumps(msg, ensure_ascii=False) + "\n").encode("utf-8"))
    sys.stdout.buffer.flush()


def log(text):
    # 標準出力は MCP 専用なので、ログは標準エラーに出す
    sys.stderr.write("[local-llm] " + text + "\n")
    sys.stderr.flush()


def handle(req):
    method = req.get("method")
    req_id = req.get("id")
    params = req.get("params") or {}

    if req_id is None:
        return None  # 通知（notifications/initialized など）には返事をしない

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": params.get("protocolVersion") or DEFAULT_PROTOCOL,
                "capabilities": {"tools": {}},
                "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
            },
        }
    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}
    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        try:
            text = run_tool(name, args)
            is_error = False
        except urllib.error.URLError as e:
            text = (
                "ローカルLLMに接続できませんでした（{}）。Strata が起動しているか確認してください。詳細: {}"
            ).format(BASE_URL, e)
            is_error = True
        except Exception as e:  # noqa: BLE001
            text = "エラー: {}: {}".format(type(e).__name__, e)
            is_error = True
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {"content": [{"type": "text", "text": text}], "isError": is_error},
        }
    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": "Method not found: {}".format(method)},
    }


def main():
    log("起動しました。接続先: " + BASE_URL)
    for raw in sys.stdin.buffer:
        line = raw.decode("utf-8", errors="replace").strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError:
            send({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
            continue
        resp = handle(req)
        if resp is not None:
            send(resp)


if __name__ == "__main__":
    main()
