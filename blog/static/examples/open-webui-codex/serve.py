"""Windows x64 / npm Codex / Open WebUI 0.14.0 / Open Terminal 0.19.3"""
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORK = Path(os.getenv("CODEX_WORK", ROOT.parent / "workspace")).resolve()
DB = Path(os.getenv("WEBUI_DB", ROOT.parent / "OpenWebUI/data/webui.db")).resolve()
HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}"
ID = "codex-local"
NAME = "Codex (Windows)"


def find_codex():
    override = os.getenv("CODEX_EXE")
    if override:
        exe = Path(override)
        if not exe.is_absolute() or not exe.is_file():
            raise FileNotFoundError("Check CODEX_EXE")
        return exe
    npm = Path(os.environ["APPDATA"]) / "npm/node_modules/@openai/codex"
    vendor = npm / "node_modules/@openai/codex-win32-x64/vendor"
    hits = [p for p in vendor.glob("*/bin/codex.exe") if p.is_file()]
    if len(hits) != 1:
        raise RuntimeError("Set CODEX_EXE to one absolute path")
    return hits[0]


def connections(db):
    row = db.execute(
        "SELECT value FROM config WHERE key='machines.connections'"
    ).fetchone()
    if not row or not isinstance(json.loads(row[0]), list):
        raise RuntimeError("Unsupported config. Use the admin screen.")
    return json.loads(row[0])


def saved():
    with closing(sqlite3.connect(DB.as_uri() + "?mode=ro", uri=True)) as db:
        return connections(db)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def get(key, route):
    req = urllib.request.Request(
        URL + route, headers={"Authorization": "Bearer " + key}
    )
    client = urllib.request.build_opener(
        urllib.request.ProxyHandler({}), NoRedirect()
    )
    with client.open(req, timeout=65) as response:
        return json.load(response)


def verify(key):
    cwd = Path(get(key, "/files/cwd")["cwd"]).resolve()
    agents = get(key, "/agents?provider=codex")["agents"]
    models = [m["id"] for a in agents if a["id"] == "codex"
              for m in a["models"]]
    if cwd != WORK or not models:
        raise RuntimeError("Check workspace or Codex login")
    try:
        get("invalid", "/files/cwd")
    except urllib.error.HTTPError as error:
        if error.code not in (401, 403):
            raise
    else:
        raise RuntimeError("Authentication required")
    print("Workspace:", cwd, "Codex models:", len(models), "Auth: OK")


def launch(key):
    if not WORK.is_dir():
        raise FileNotFoundError("Check CODEX_WORK")
    with socket.socket() as sock:
        sock.bind((HOST, PORT))
    env = {k: v for k, v in os.environ.items()
           if not k.upper().startswith(
               ("OPENAI_", "OPEN_TERMINAL_", "CODEX_", "WEBUI_", "ANTHROPIC_")
           )}
    env.update(
        PYTHONUTF8="1", PYTHONIOENCODING="utf-8",
        OPEN_TERMINAL_API_KEY=key,
        OPEN_TERMINAL_CODEX_COMMAND=str(find_codex()),
        OPEN_TERMINAL_ENABLE_AGENTS="true",
        OPEN_TERMINAL_AGENTS="codex",
        OPEN_TERMINAL_ENABLE_BROWSER="false",
        OPEN_TERMINAL_ENABLE_DESKTOP="false",
        OPEN_TERMINAL_ENABLE_NOTEBOOKS="false",
        OPEN_TERMINAL_ENABLE_TERMINAL="false",
        OPEN_TERMINAL_FILE_BROWSER_ROOT=str(WORK),
        OPEN_TERMINAL_LOG_DIR=str(ROOT / "logs"),
    )
    (ROOT / "logs").mkdir(exist_ok=True)
    exe = ROOT / ".venv/Scripts/open-terminal.exe"
    with open(ROOT / "logs/service.log", "ab") as log:
        return subprocess.Popen(
            [str(exe), "run", "--host", HOST, "--port", str(PORT),
             "--cwd", str(WORK)],
            cwd=WORK, env=env, stdin=subprocess.DEVNULL,
            stdout=log, stderr=log, creationflags=subprocess.CREATE_NO_WINDOW,
        )


def register(key):
    machine = dict(id=ID, name=NAME, url=URL, auth_type="bearer",
                   key=key, enabled=True, config=dict(access_grants=[]))
    with closing(sqlite3.connect(DB.as_uri() + "?mode=rw",
                                 uri=True, timeout=10)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        admins = db.execute(
            "SELECT count(*) FROM user WHERE role='admin'"
        ).fetchone()[0]
        if admins != 1 or connections(db):
            raise RuntimeError("Need one admin and an empty machine list")
        db.execute(
            "UPDATE config SET value=?, updated_at=? "
            "WHERE key='machines.connections'",
            (json.dumps([machine]), int(time.time())),
        )


def setup(save):
    if save and saved():
        raise RuntimeError("Machines already configured")
    key = secrets.token_urlsafe(40)
    child = launch(key)
    try:
        for _ in range(75):
            if child.poll() is not None:
                raise RuntimeError("See logs/service.log")
            try:
                get(key, "/files/cwd")
                break
            except urllib.error.HTTPError:
                raise
            except urllib.error.URLError:
                time.sleep(1)
        else:
            raise TimeoutError("Start timed out")
        verify(key)
        if save:
            register(key)
            print("Registered", NAME)
    finally:
        if child.poll() is None:
            subprocess.run(
                ["taskkill", "/PID", str(child.pid), "/T", "/F"],
                stdout=subprocess.DEVNULL, check=True,
            )


def main(mode):
    if mode in ("probe", "setup"):
        setup(mode == "setup")
        return
    if mode not in ("run", "check"):
        raise SystemExit("Use probe, setup, run or check")
    rows = [x for x in saved() if x.get("id") == ID
            and x.get("url") == URL and x.get("enabled")
            and x.get("auth_type") == "bearer" and x.get("key")]
    if len(rows) != 1:
        raise RuntimeError("Check the machine ID, URL and bearer key")
    key = rows[0]["key"]
    if mode == "check":
        verify(key)
    else:
        sys.exit(launch(key).wait())


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "run")
