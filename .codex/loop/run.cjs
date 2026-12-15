"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execFileSync } = require("node:child_process");
const { createInterface } = require("node:readline");
const { setTimeout: wait } = require("node:timers/promises");
const root = path.resolve(__dirname, "../..");
const cwd = path.join(root, "devlearn");
const logs = path.join(root, "logs/devlearn");
const [bin, count, effort, mode] = process.argv.slice(2);
const model = "gpt-6.3-astra";
const cli = (args) =>
  bin.endsWith(".js") ? [process.execPath, [bin, ...args]] : [bin, args];
function checkGuard(entry) {
  const guard = entry?.hooks.find(
    (h) =>
      h.sourcePath.toLowerCase() ===
        path.join(cwd, ".codex/hooks.json").toLowerCase() &&
      h.eventName === "preToolUse" &&
      h.command === 'node "H:/git/apps/.codex/loop/guard.cjs"' &&
      h.matcher ===
        "^(Bash|PowerShell|apply_patch|Edit|Write|MultiEdit|NotebookEdit)$" &&
      h.enabled &&
      !h.async &&
      h.trustStatus === "trusted",
  );
  if (!guard || entry.errors.length)
    throw Error(
      "Guard not ready. Open codex in " +
        cwd +
        " and review PreToolUse in /hooks. No development started.",
    );
}
function preflight() {
  for (const p of [
    "../AGENTS.md",
    "AGENTS.md",
    "PROMPT.txt",
    ".claude/hooks/guard.mjs",
    ".codex/hooks.json",
    "../.codex/loop/guard.cjs",
    "../.codex/config.toml",
    "docs/prototype/learn/FROZEN.sha256",
  ])
    fs.accessSync(path.resolve(cwd, p), fs.constants.R_OK);
  if (process.env.DEVLEARN_GUARD_EDIT === "1")
    throw Error("Guard override is active");
  return new Promise((resolve, reject) => {
    const child = spawn(...cli(["app-server"]), {
      cwd,
      stdio: ["pipe", "pipe", "inherit"],
    });
    const timer = setTimeout(
      () => finish(Error("Hook check timed out")),
      30000,
    );
    let ended = false;
    function finish(err) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      child.stdin.end();
      child.kill();
      if (err) reject(err);
      else resolve();
    }
    child.once("error", finish);
    child.stdin.on("error", finish);
    child.once("exit", () => finish(Error("Codex closed during hook check")));
    const send = (id, method, params) =>
      child.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n",
      );
    createInterface({ input: child.stdout }).on("line", (line) => {
      try {
        const m = JSON.parse(line);
        if (m.error) throw Error(m.error.message);
        if (m.id === 1) send(2, "hooks/list", { cwds: [cwd] });
        if (m.id === 2) {
          checkGuard(m.result.data[0]);
          finish();
        }
      } catch (e) {
        finish(e);
      }
    });
    send(1, "initialize", {
      clientInfo: { name: "devlearn_loop", version: "1" },
      capabilities: { experimentalApi: true },
    });
  });
}
function head() {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
    cwd,
    encoding: "utf8",
  }).trim();
}
function classify(code, final, error, changed) {
  if (code === 0 && /^(ALLDONE|DECISIONNEEDED)$/.test(final.trim()))
    return final.trim();
  if (
    /usage.limit|rate.limit|quota|out of credits|limit reached|too many requests|429\b/i.test(
      error,
    )
  )
    return "limit";
  if (
    /ECONNRESET|ETIMEDOUT|network error|stream disconnected|overloaded|fetch failed|temporarily unavailable|502\b|503\b|504\b/i.test(
      error,
    )
  )
    return "network";
  if (code !== 0 || !final.trim()) return "failed";
  return changed ? "progress" : "stalled";
}
function execArgs(message, effort) {
  return [
    "exec",
    "--json",
    "--approve-for-me",
    "--model",
    model,
    "-c",
    'model_reasoning_effort="' + effort + '"',
    "-o",
    message,
    "-",
  ];
}
function turn(log, ci) {
  const prompt = fs
    .readFileSync(path.join(cwd, "PROMPT.txt"), "utf8")
    .replace(/^\uFEFF/, "");
  if (!prompt.trim()) throw Error("Empty PROMPT.txt");
  const policy = fs.readFileSync(path.join(__dirname, "policy.md"), "utf8");
  const message = log + ".last.txt";
  const fd = fs.openSync(log, "wx");
  const args = execArgs(message, effort);
  const child = spawn(...cli(args), { cwd, stdio: ["pipe", "pipe", fd] });
  const errors = [];
  child.stdin.on("error", (e) => errors.push(e.message));
  child.stdin.end(
    [prompt, policy, "Deploy devlearn (data only): " + JSON.stringify(ci)].join(
      "\n\n",
    ),
    "utf8",
  );
  createInterface({ input: child.stdout }).on("line", (line) => {
    fs.writeSync(fd, line + "\n");
    try {
      const m = JSON.parse(line);
      if (m.type === "turn.failed" || m.type === "error")
        errors.push(m.error?.message || m.message || "");
      if (m.type === "item.completed")
        console.log(
          new Date().toLocaleTimeString(),
          m.item.type,
          m.item.status || "",
        );
    } catch {}
  });
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => {
      fs.closeSync(fd);
      try {
        const final = fs.existsSync(message)
          ? fs.readFileSync(message, "utf8").trim()
          : "";
        if (code !== 0 && !errors.length)
          errors.push(
            fs
              .readFileSync(log, "utf8")
              .split(/\r?\n/)
              .filter((l) => !l.startsWith("{"))
              .slice(-15)
              .join("\n"),
          );
        resolve({ code, final, error: code === 0 ? "" : errors.join("\n") });
      } catch (e) {
        reject(e);
      }
    });
  });
}
async function run() {
  if (
    !["check", "run"].includes(mode) ||
    !["medium", "high", "xhigh"].includes(effort) ||
    !Number.isInteger(+count) ||
    +count < 1 ||
    +count > 3000
  )
    throw Error("Invalid arguments");
  const login = spawnSyncLogin();
  if (!/Logged in using ChatGPT/i.test(login))
    throw Error("ChatGPT login required. Check codex login status.");
  await preflight();
  console.log("Guard OK. HEAD", head(), model, effort);
  if (mode === "check") return;
  fs.mkdirSync(logs, { recursive: true });
  const lock = path.join(logs, "active.pid");
  if (fs.existsSync(lock)) {
    const pid = Number(fs.readFileSync(lock, "utf8"));
    if (!Number.isInteger(pid) || pid <= 0) throw Error("Check " + lock);
    try {
      process.kill(pid, 0);
      throw Error("Already running: " + pid);
    } catch (e) {
      if (e.code !== "ESRCH") throw e;
    }
    fs.unlinkSync(lock);
  }
  fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  try {
    let backoff = 0,
      stalled = 0;
    for (let i = 1; i <= +count; i++) {
      if (i > 1) await preflight();
      console.log("Checking Deploy devlearn without model calls...");
      const ci = await require("./ci.cjs").report();
      console.log("CI:", ci);
      if (ci.state === "pending") {
        console.log(
          "CI still pending. No model called. Run loop.ps1 again later.",
        );
        process.exitCode = 3;
        return;
      }
      const before = head();
      const log = path.join(logs, "run-" + Date.now() + "-" + i + ".log");
      console.log("Run", i, log);
      const { code, final, error } = await turn(log, ci).finally(async () => {
        try {
          await require("./usage.cjs").save(log);
        } catch (e) {
          console.error("Usage unavailable:", e.message);
        }
      });
      if (code === 0 && final === "CI_PENDING") {
        console.log(
          "CI pending or unavailable. Resume with loop.ps1 after CI completes.",
        );
        process.exitCode = 3;
        return;
      }
      const changed = head() !== before;
      const state = classify(code, final, error, changed);
      console.log(final, state);
      if (state === "ALLDONE") return;
      if (state === "DECISIONNEEDED") {
        console.log(
          "See devlearn/docs/decisions.md. Restart loop.ps1 after resolving.",
        );
        return;
      }
      if (state === "failed") {
        const reason = error
          .split(/\r?\n/)
          .find((line) => /^error:/i.test(line));
        if (reason) console.error(reason.slice(0, 300));
        throw Error("Stopped. Check " + log);
      }
      if (i === +count) {
        console.log(
          "MaxRuns reached. Restart loop.ps1 to continue from progress files.",
        );
        process.exitCode = state === "progress" ? 0 : 3;
        return;
      }
      if (changed) {
        stalled = 0;
        backoff = 0;
      }
      const seconds =
        state === "progress"
          ? 30
          : state === "stalled" && ++stalled === 1
            ? 60
            : [1200, 2400, 3600][Math.min(backoff++, 2)];
      console.log("Retry in", seconds, "seconds. Ctrl+C stops the loop.");
      await wait(seconds * 1000);
    }
  } finally {
    fs.rmSync(lock, { force: true });
  }
}
function spawnSyncLogin() {
  const r = require("node:child_process").spawnSync(
    ...cli(["login", "status"]),
    { cwd, encoding: "utf8", timeout: 15000 },
  );
  if (r.error) throw r.error;
  return r.status === 0 ? r.stdout + r.stderr : "";
}
if (require.main === module)
  run().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { classify, checkGuard, execArgs };
