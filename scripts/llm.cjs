"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const root = path.resolve(__dirname, ".."),
  base = path.join(root, "logs", "llm");
function key(s) {
  if (typeof s !== "string" || !/^[\w-]{1,100}$/.test(s))
    throw Error("Invalid turn or job id");
  return s;
}
function rel(s, cwd = root) {
  const name = path
    .relative(root, path.resolve(cwd, s))
    .replaceAll("\\", "/")
    .toLowerCase();
  if (
    !name ||
    name.startsWith("..") ||
    path.isAbsolute(name) ||
    /[:*?"<>|\r\n]/.test(name)
  )
    throw Error("Target outside repository");
  return name;
}
function write(p, obj) {
  const tmp = p + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), { flag: "wx" });
  fs.renameSync(tmp, p);
}
function read(p, otherwise) {
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : otherwise;
}
const valid = (n) => Number.isSafeInteger(n) && n >= 0;
function summarize(records, turn) {
  const models = Object.create(null),
    seen = new Set();
  let incomplete = false;
  for (const p of records) {
    if (!p || p.turn_id !== turn || seen.has(p.response_id)) continue;
    const u = p.usage;
    if (!p.response_id || !valid(u?.input_tokens) || !valid(u.output_tokens)) {
      incomplete = true;
      continue;
    }
    seen.add(p.response_id);
    const a = (models[p.model || "unknown"] ??= {
      calls: 0,
      input: 0,
      cached: 0,
      output: 0,
    });
    a.calls++;
    a.input += u.input_tokens;
    a.output += u.output_tokens;
    a.cached =
      a.cached !== null &&
      valid(u.cached_input_tokens) &&
      u.cached_input_tokens <= u.input_tokens
        ? a.cached + u.cached_input_tokens
        : null;
  }
  let total = 0;
  for (const a of Object.values(models)) {
    if (a.cached === null) incomplete = true;
    else total += a.input - a.cached + a.output;
  }
  return { turn, models, total: seen.size && !incomplete ? total : null };
}
function transcript(file, turn) {
  const records = [];
  if (file && fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      if (!line.includes("token_usage_record") || !line.includes(turn))
        continue;
      try {
        const m = JSON.parse(line);
        if (m.type === "token_usage_record") records.push(m.payload);
      } catch {
        /* next hook retries incomplete last line */
      }
    }
  }
  return summarize(records, turn);
}
function thresholds(total, previous) {
  return [10000, 30000, 50000, 100000].filter(
    (n) => previous < n && total >= n,
  );
}
function report(dir, turn) {
  const folder = path.join(dir, key(turn)),
    local = {};
  const jobs = read(path.join(folder, "jobs.json"), []);
  for (const job of jobs) {
    const a = (local[job.port] ??= {
      calls: 0,
      status: 0,
      input: 0,
      output: 0,
      states: {},
    });
    if (job.state === "status") {
      a.status++;
      continue;
    }
    if (job.reason === "status") {
      a.states.handoff = (a.states.handoff || 0) + 1;
      continue;
    }
    a.calls++;
    a.states[job.state] = (a.states[job.state] || 0) + 1;
    for (const k of ["input", "output"])
      a[k] = a[k] !== null && valid(job[k]) ? a[k] + job[k] : null;
  }
  const usage = read(path.join(folder, "usage.json"), {});
  const snapshot = read(path.join(folder, "checkpoint.json"), {});
  return {
    turn, models: {}, total: null,
    ...(snapshot.at && (!usage.at || snapshot.at > usage.at) ? snapshot : usage),
    local,
  };
}
function route(kind) {
  if (["article", "summary", "diagram"].includes(kind)) return 8080;
  if (["code", "test"].includes(kind)) return 8082;
  if (kind === "review") return 8081;
  throw Error("Unsupported kind");
}
function sampling(port) {
  if (port === 8080) return { temperature: 1, top_p: 0.95, top_k: 20 };
  if (port === 8081 || port === 8082) return { temperature: 0.2 };
  throw new Error(`unsupported port: ${port}`);
}

function failure(e) {
  if (e instanceof SyntaxError) return "invalid_json";
  const code = e && e.code;
  if (["EACCES", "EPERM", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT"].includes(code)) {
    return code;
  }
  return /^HTTP [1-5]\d{2}$/.test(e?.message) ? e.message : "unknown";
}
function local(port, prompt, limit) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: "/v1/chat/completions",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        agent: false,
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("error", reject);
        res.on("end", () => {
          try {
            if (res.statusCode !== 200) throw Error("HTTP " + res.statusCode);
            const data = JSON.parse(body),
              c = data.choices[0];
            resolve({
              text: (c.message.content || "")
                .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "")
                .trim(),
              finish: c.finish_reason,
              input: data.usage?.prompt_tokens,
              output: data.usage?.completion_tokens,
            });
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.setTimeout(1800000, () =>
      req.destroy(Object.assign(Error("Timeout"), { code: "ETIMEDOUT" })),
    );
    req.on("error", reject);
    req.end(
      JSON.stringify({
        model: "strata",
        messages: [{ role: "user", content: prompt }],
        max_tokens: limit,
        ...sampling(port),
        stream: false,
      }),
    );
  });
}
function validate(job) {
  key(job.id);
  route(job.kind);
  if (
    typeof job.prompt !== "string" ||
    !job.prompt.trim() ||
    job.prompt.length > 18000 ||
    !Array.isArray(job.required) ||
    !job.required.length ||
    !job.required.every((s) => typeof s === "string" && s.trim())
  )
    throw Error("Provide a short prompt and required nonempty strings");
  const target = rel(job.target);
  if (!target.startsWith("blog/") && !target.startsWith("devlearn/") &&
      !["scripts/local-first.cjs", "scripts/local-first.test.cjs"].includes(target))
    throw Error("Only blog/ or devlearn/ targets or local-first implementation and tests");
  if (
    (job.kind === "article" && !target.endsWith(".md")) ||
    (["code", "test"].includes(job.kind) && target.endsWith(".md"))
  )
    throw Error("Task type and file mismatch");
  return { ...job, target };
}
async function run(dir, turn, jobs, call = local) {
  const folder = path.join(dir, key(turn));
  fs.mkdirSync(folder, { recursive: true });
  const lock = path.join(dir, "gpu.lock"),
    db = path.join(folder, "jobs.json");
  if (!Array.isArray(jobs) || !jobs.length) throw Error("Jobs array required");
  const queue = jobs
    .map(validate)
    .sort((a, b) => route(a.kind) - route(b.kind));
  fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  try {
    const history = read(db, []),
      results = [];
    let active = null;
    let statusError;
    const planned = [...history];
    const ready = queue.map((job) => {
      const { id, kind, target } = job,
        port = route(kind);
      const prev = planned.filter(
        (x) =>
          x.state !== "status" &&
          (x.id === id ||
            (x.target === target &&
              (x.kind === kind ||
                (["test", "code"].includes(kind) &&
                  ["test", "code"].includes(x.kind))))),
      );
      if (
        prev.some(
          (x) => x.target !== target || x.id !== id || x.kind !== kind,
        ) ||
        prev.length >= 2 ||
        ["running", "handoff"].includes(prev.at(-1)?.state)
      )
        throw Error("Job identity changed, pending or exhausted: " + id);
      planned.push({ id, kind, target, state: "running" });
      return { job, port, attempt: prev.length + 1 };
    });
    for (const { job, port, attempt } of ready) {
      const { id, kind, target } = job;
      if (active !== port) {
        const status = { port, state: "status", at: new Date().toISOString() };
        history.push(status);
        try {
          const s = await call(port, "Reply OK only.", 8);
          status.ok = !!s.text || s.finish === "length";
          if (!status.ok) statusError = "empty";
          status.input = s.input;
          status.output = s.output;
          if (status.ok) active = port;
        } catch (e) {
          statusError = failure(e);
          status.ok = false;
        }
        if (!status.ok) status.error = statusError;
        write(db, history);
      }
      const row = {
        id,
        kind,
        target,
        port,
        attempt,
        state: "running",
        at: new Date().toISOString(),
      };
      history.push(row);
      write(db, history);
      let answer;
      if (active === port) {
        try {
          answer = await call(port, job.prompt, 4096);
        } catch (e) {
          row.reason = "transport";
          row.error = failure(e);
        }
      } else {
        row.reason = "status";
        row.error = statusError;
      }
      if (answer) {
        row.input = answer.input;
        row.output = answer.output;
        const text = answer.text.trim();
        const missing = job.required.filter((s) => !text.includes(s));
        if (!text) {
          row.reason = "empty";
          if (answer.finish === "length") row.error = "length";
        } else if (answer.finish !== "stop") row.reason = "incomplete";
        else if (missing.length) row.reason = "missing";
        row.missing = missing.length;
        if (text) {
          row.draft = id + "-" + row.attempt + ".txt";
          fs.writeFileSync(path.join(folder, row.draft), text, { flag: "wx" });
        }
      }
      row.state = !row.reason
        ? "draft"
        : row.attempt === 2 ||
            ["status", "transport", "empty"].includes(row.reason)
          ? "handoff"
          : "retry";
      write(db, history);
      results.push(row);
      if (row.state !== "draft") break;
    }
    return results;
  } finally {
    fs.unlinkSync(lock);
  }
}
function targets(input, all = false) {
  const t = input.tool_input || {},
    cmd = t.cmd || t.command || t.patch || t.input || "";
  if (typeof cmd !== "string") return [];
  const files = [];
  const add = (s) => {
    try {
      const f = rel(s.trim(), input.cwd || root);
      if (f.endsWith(".md") && !f.startsWith("blog/src/routes/blog/")) return;
      if (
        /^(blog|devlearn)\/.*\.(?:md|[cm]?[jt]sx?|svelte|css|py|ps1|html|svg)$/.test(
          f,
        )
      )
        files.push(f);
    } catch {
      /* out of scope */
    }
  };
  if (input.tool_name === "apply_patch" || cmd.startsWith("*** Begin Patch")) {
    for (const m of cmd
      .replaceAll("\r", "")
      .matchAll(
        /^\*\*\* (Add|Update) File: (.+)\n([\s\S]*?)(?=^\*\*\* |(?![\s\S]))/gm,
      )) {
      if (all || m[1] === "Add" || (m[3].match(/^\+/gm) || []).length >= 10)
        add(m[2]);
    }
  } else if (
    /^(?:Bash|PowerShell|exec_command)$/.test(input.tool_name) &&
    /(?:writeFile(?:Sync)?|WriteAllText|Set-Content|Add-Content|Out-File|(?:^|\s)>{1,2}\s)/i.test(
      cmd,
    )
  ) {
    for (const m of cmd.matchAll(
      /(?:^|[\s"'(])((?:[A-Za-z]:[\\/])?[\w+.\\/-]+\.(?:md|[cm]?[jt]sx?|svelte|css|py|ps1|html|svg))(?=[\s"',)]|$)/gi,
    ))
      add(m[1]);
  }
  return [...new Set(files)];
}
function assemble(folder, jobs, ids) {
  const allowed = new Set(["article", "code", "test", "diagram"]);
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    new Set(ids).size !== ids.length
  )
    throw new Error("ids は空でなく、重複しないこと");

  const rows = ids.map((id) => {
    const row = jobs.findLast((j) => j.id === key(id));
    if (
      row?.state !== "draft" ||
      !Number.isSafeInteger(row.attempt) ||
      row.draft !== id + "-" + row.attempt + ".txt"
    )
      throw Error("No current draft: " + id);
    return row;
  });

  if (new Set(rows.map((r) => r.target)).size !== 1)
    throw new Error("target が揃わない");
  if (new Set(rows.map((r) => r.kind)).size !== 1 || !allowed.has(rows[0].kind))
    throw new Error("kind が不正または揃わない");

  const bodies = rows.map((r) => {
    const p = path.join(folder, `${r.id}-${r.attempt}.txt`);
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink() || !st.isFile())
      throw new Error(`symlink/file拒否: ${p}`);
    const body = fs.readFileSync(p, "utf8").trimEnd();
    if (!body) throw new Error(`空本文: ${p}`);
    return body;
  });

  return bodies.join("\n\n") + "\n";
}

function budget({ models, total }) {
  const output = Object.values(models).reduce((n, a) => n + a.output, 0);
  const state =
    total == null
      ? "unknown"
      : total >= 20000 || output >= 8000
        ? "stop"
        : total >= 10000 || output >= 4000
          ? "warn"
          : "ok";
  return { state, total, output };
}
// UUIDv7 timestamps locate this thread only. Host and local dates can differ.
function current() {
  const thread = process.env.CODEX_THREAD_ID;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9-]{21}$/i.test(thread))
    throw Error("Missing UUIDv7 CODEX_THREAD_ID");
  const ms = parseInt(thread.slice(0, 13).replace("-", ""), 16);
  for (const delta of [0, 1, -1]) {
    const date = new Date(ms + delta * 86400000).toISOString().slice(0, 10);
    const dir = path.join(
      process.env.CODEX_HOME ||
        path.join(require("node:os").homedir(), ".codex"),
      "sessions",
      ...date.split("-"),
    );
    if (!fs.existsSync(dir)) continue;
    const name = fs
      .readdirSync(dir)
      .find((n) => n.endsWith("-" + thread + ".jsonl"));
    if (!name) continue;
    const lines = fs.readFileSync(path.join(dir, name), "utf8").split("\n");

    for (let i = lines.length - 1; i >= 0; i--) {
      if (!/^.{0,70}"type":"turn_context"/.test(lines[i])) continue;
      let item;
      try {
        item = JSON.parse(lines[i]);
      } catch {
        continue;
      }

      if (item.type === "turn_context") {
        const turn = key(item.payload.turn_id);
        return transcript(path.join(dir, name), turn);
      }
    }
  }
  throw Error("No active transcript; budget unknown");
}

function hook(input, dir = base) {
  const turn = key(input.turn_id),
    folder = path.join(dir, turn);
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "usage.json"),
    old = read(file, {}),
    now = transcript(input.transcript_path, turn);
  const levels = thresholds(now.total, old.high || 0);
  const high = levels.at(-1) || old.high || 0;
  const usage = {
    ...now,
    budget: budget(now),
    high,
    at: new Date().toISOString(),
  };
  write(file, usage);
  const result = {};
  if (levels.length)
    result.systemMessage =
      "Astra " +
      turn +
      ": " +
      now.total +
      " uncached input + output. Review local delegation and reduce context. Keep all quality checks.";
  if (input.hook_event_name === "Stop") {
    const summary = report(dir, turn);
    write(path.join(folder, "report.json"), summary);
    const counts = Object.entries(summary.local)
      .map(([port, v]) => port + "=" + v.calls)
      .join(", ");
    result.systemMessage = [
      result.systemMessage,
      "Turn " +
        turn +
        " | uncached input + output: " +
        (summary.total ?? "unknown") +
        " | local batch calls: " +
        (counts || "none"),
    ]
      .filter(Boolean)
      .join("\n");
    return result;
  }
  const history = read(path.join(folder, "jobs.json"), []);

  const meter = budget(now);
  const t = input.tool_input || {};
  const length = String(t.cmd || t.command || t.patch || t.input || "").length;
  const files = targets(input, meter.state === "stop" || length > 1500);
  if (files.length && (meter.state === "stop" || length > 1500)) {
    result.hookSpecificOutput = {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason:
        meter.state === "stop"
          ? "Astra budget reached. Stop Astra direct edits only. Continue research, local LLM generation, review and verification."
          : "Direct edit exceeds 1500 characters. Use local drafts and assemble, not split writes.",
    };
    return result;
  }
  const pending = files.filter((f) => {
    const kinds = f.endsWith(".md")
      ? ["article"]
      : f.endsWith(".svg")
        ? ["diagram", "code"]
        : ["code", "test"];
    const last = history
      .filter((x) => x.target === f && kinds.includes(x.kind))
      .at(-1);
    return !["draft", "handoff"].includes(last?.state);
  });
  const output = { hookEventName: "PreToolUse" };
  if (pending.length) {
    output.permissionDecision = "deny";
    output.permissionDecisionReason =
      "Local draft required before writing: " +
      pending.slice(0, 4).join(", ") +
      ". Run node H:/git/apps/scripts/llm.cjs flow " +
      turn +
      " with one JSON job per scripts/ROUTING.md. If already started, resume only the failed step via batch.";
  } else if (!old.at || levels.length || old.budget?.state !== meter.state) {
    output.additionalContext =
      "Budget " +
      meter.state +
      ". Turn " +
      turn +
      ". Use node H:/git/apps/scripts/llm.cjs flow " + turn + " with a single JSON job before substantial edits. Inspect concise results first." +
      (levels.length
        ? " Measured uncached input + output " +
          now.total +
          ". Minimize repeated context, preserve verification."
        : "");
  } else return result;
  result.hookSpecificOutput = output;
  return result;
}
async function main([mode, turn, file]) {
  if (mode === "budget") {
    const usage = current();
    const meter = budget(usage);
    if (meter.state === "stop" || meter.state === "unknown")
      process.exitCode = 2;
    const dir = path.join(base, key(usage.turn));
    fs.mkdirSync(dir, { recursive: true });
    const p = path.join(dir, "checkpoint.json");
    const last = read(p, {});
    const delta = valid(last.total) && valid(usage.total)
      ? usage.total - last.total : null;
    const data = { ...usage, ...meter, delta, at: new Date().toISOString() };
    write(p, data);
    return data;
  }
  if (mode === "assemble") {
    const folder = path.join(base, key(turn));
    const ids = file.split(",");
    const body = assemble(
      folder,
      read(path.join(folder, "jobs.json"), []),
      ids,
    );
    const staged = path.join(folder, key(ids[0]) + ".assembled.txt");
    fs.writeFileSync(staged, body, { flag: "wx" });
    return { staged, chars: body.length };
  }
  if (mode === "hook") {
    const input = JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
    if (!input.turn_id)
      return { systemMessage: "LLM hook: no turn_id; monitoring unavailable." };
    return hook(input);
  }
  if (mode === "report") {
    if (!turn) {
      const dirs = fs
        .readdirSync(base)
        .filter(
          (s) =>
            /^[\w-]+$/.test(s) &&
            fs.existsSync(path.join(base, s, "usage.json")),
        );
      turn = dirs.sort(
        (a, b) =>
          fs.statSync(path.join(base, b, "usage.json")).mtimeMs -
          fs.statSync(path.join(base, a, "usage.json")).mtimeMs,
      )[0];
    }
    key(turn);
    if (file) return { ...report(base, turn), ...transcript(file, turn) };
    if (!fs.existsSync(path.join(base, turn))) throw Error("No such turn");
    return report(base, turn);
  }
  if (mode === "flow") {
    key(turn);
    const spec = JSON.parse(fs.readFileSync(file || 0, "utf8").replace(/^\uFEFF/, ""));
    validate(spec);
    const result = await require("./local-first.cjs")(base, turn, spec, run);
    if (result.state !== "reviewed") process.exitCode = 2;
    return result;
  }
  if (mode === "batch") {
    const jobs = JSON.parse(
      fs.readFileSync(file || 0, "utf8").replace(/^\uFEFF/, ""),
    );
    const rows = await run(base, turn, jobs);
    if (rows.some((r) => r.state !== "draft")) process.exitCode = 2;
    return {
      folder: path.join(base, turn),
      processed: rows,
      remaining: jobs.length - rows.length,
    };
  }
  throw Error("Use hook, flow TURN [file], batch TURN [file] or report [TURN [transcript]]");
}
module.exports = {
  sampling,
  assemble,
  budget,
  summarize,
  thresholds,
  route,
  targets,
  run,
  hook,
  report,
  transcript,
};
if (require.main === module)
  main(process.argv.slice(2))
    .then((x) => console.log(JSON.stringify(x, null, 2)))
    .catch((e) => {
      if (process.argv[2] === "hook")
        console.log(
          JSON.stringify({
            systemMessage:
              "LLM monitoring/routing unavailable: " +
              (e.code || "invalid record"),
          }),
        );
      else {
        console.error(
          e instanceof SyntaxError ? "Invalid JSON input" : e.message,
        );
        process.exitCode = 1;
      }
    });
