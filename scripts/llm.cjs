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
  return {
    ...read(path.join(folder, "usage.json"), { turn, models: {}, total: null }),
    local,
  };
}
function route(kind) {
  if (["article", "summary", "diagram"].includes(kind)) return 8080;
  if (["code", "test"].includes(kind)) return 8082;
  if (kind === "review") return 8081;
  throw Error("Unsupported kind");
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
      req.destroy(Error("No response for 30 minutes")),
    );
    req.on("error", reject);
    req.end(
      JSON.stringify({
        model: "strata",
        messages: [{ role: "user", content: prompt }],
        max_tokens: limit,
        temperature: 0.2,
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
  if (!target.startsWith("blog/") && !target.startsWith("devlearn/"))
    throw Error("Only blog/ or devlearn/ targets");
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
    for (const job of queue) {
      const { id, kind, target } = job,
        port = route(kind);
      const prev = history.filter(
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
      if (active !== port) {
        const status = { port, state: "status", at: new Date().toISOString() };
        history.push(status);
        try {
          const s = await call(port, "Reply OK only.", 8);
          status.ok = !!s.text || s.finish === "length";
          if (!status.ok) throw Error("unavailable");
          status.input = s.input;
          status.output = s.output;
          active = port;
        } catch {
          status.ok = false;
        }
        write(db, history);
      }
      const row = {
        id,
        kind,
        target,
        port,
        attempt: prev.length + 1,
        state: "running",
        at: new Date().toISOString(),
      };
      history.push(row);
      write(db, history);
      let answer;
      if (active === port) {
        try {
          answer = await call(port, job.prompt, 4096);
        } catch {
          row.reason = "transport";
        }
      } else row.reason = "status";
      if (answer) {
        row.input = answer.input;
        row.output = answer.output;
        const text = answer.text.trim();
        const missing = job.required.filter((s) => !text.includes(s));
        if (!text) row.reason = "empty";
        else if (answer.finish !== "stop") row.reason = "incomplete";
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
function targets(input) {
  const t = input.tool_input || {},
    cmd = t.command || t.patch || t.input || "";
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
      if (m[1] === "Add" || (m[3].match(/^\+/gm) || []).length >= 10) add(m[2]);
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
function hook(input, dir = base) {
  const turn = key(input.turn_id),
    folder = path.join(dir, turn);
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "usage.json"),
    old = read(file, {}),
    now = transcript(input.transcript_path, turn);
  const levels = thresholds(now.total, old.high || 0);
  const high = levels.at(-1) || old.high || 0;
  const usage = { ...now, high, at: new Date().toISOString() };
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
  const pending = targets(input).filter((f) => {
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
      ". Run node H:/git/apps/scripts/llm.cjs batch " +
      turn +
      " with JSON on stdin per AGENTS.md, inspect draft or handoff and retry.";
  } else if (!old.at || levels.length) {
    output.additionalContext =
      "Turn " +
      turn +
      ". Use scripts/local-batch.ps1 before substantial blog/devlearn edits (see root AGENTS.md)." +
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
  throw Error("Use hook, batch TURN [file] or report [TURN [transcript]]");
}
module.exports = {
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
