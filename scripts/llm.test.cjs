const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const {
  summarize,
  sampling,
  thresholds,
  targets,
  route,
  run,
  hook,
  report,
} = require("./llm.cjs");
test("sampling", () => {
  assert.deepStrictEqual(sampling(8080), { temperature: 1, top_p: 0.95, top_k: 20 });
  assert.deepStrictEqual(sampling(8081), { temperature: 0.2 });
  assert.deepStrictEqual(sampling(8082), { temperature: 0.2 });
});
const record = {
  turn_id: "turn1",
  response_id: "r",
  model: "gpt-6.3-astra",
  usage: {
    input_tokens: 30000,
    cached_input_tokens: 10000,
    output_tokens: 12000,
  },
};
test("ignore duplicate, unrelated turn, do not convert missing cache to 0", () => {
  const a = summarize(
    [record, record, { ...record, turn_id: "other", response_id: "x" }],
    "turn1",
  );
  assert.equal(a.total, 32000);
  assert.equal(a.models[record.model].calls, 1);
  assert.equal(
    summarize(
      [{ ...record, usage: { input_tokens: 12, output_tokens: 1 } }],
      "turn1",
    ).total,
    null,
  );
  assert.deepEqual(thresholds(32000, 10000), [30000]);
  assert.deepEqual(thresholds(null, 0), []);
});
test("roles", () => {
  assert.deepEqual(
    ["article", "code", "test", "review"].map(route),
    [8080, 8082, 8082, 8081],
  );
  assert.throws(() => route("auto"));
});
const file = "blog/src/routes/blog/demo/+page.md";
const edit = {
  session_id: "session",
  turn_id: "turn1",
  hook_event_name: "PreToolUse",
  cwd: process.cwd(),
  tool_name: "apply_patch",
  tool_input: {
    command: "*** Begin Patch\n*** Add File: " + file + "\n+abc\n*** End Patch",
  },
};
test("monitor and enforce without running real models", async (t) => {
  const dir = fs.mkdtempSync(path.join(__dirname, "test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const log = path.join(dir, "session.jsonl");
  fs.writeFileSync(
    log,
    JSON.stringify({ type: "token_usage_record", payload: record }) + "\n",
  );
  const input = { ...edit, transcript_path: log };
  const h = () => hook(input, dir);
  assert.equal(h().hookSpecificOutput.permissionDecision, "deny");
  assert.equal(report(dir, "turn1").total, 32000);
  const job = {
    id: "one",
    kind: "article",
    target: file,
    prompt: "test",
    required: ["check"],
  };
  let ports = [];
  const call = async (port, prompt, limit) => {
    ports.push(port);
    return {
      text: limit === 8 ? "OK" : "check",
      finish: "stop",
      input: 1,
      output: 2,
    };
  };
  await run(dir, "turn1", [job], call);
  assert.deepEqual(ports, [8080, 8080]);
  assert.equal(h().hookSpecificOutput.permissionDecision, "deny");
  assert.equal(
    h().hookSpecificOutput.permissionDecisionReason.includes("budget"),
    true,
  );
  const under = {
    ...record,
    usage: { ...record.usage, input_tokens: 11000, output_tokens: 100 },
  };
  const small = path.join(dir, "under.jsonl");
  fs.writeFileSync(
    small,
    JSON.stringify({ type: "token_usage_record", payload: under }),
  );
  assert.equal(
    hook({ ...input, transcript_path: small }, dir).hookSpecificOutput
      ?.permissionDecision,
    undefined,
  );
  assert.equal(report(dir, "turn1").local["8080"].calls, 1);
  assert.equal(report(dir, "turn1").local["8080"].status, 1);
  assert.equal(
    hook({ ...input, turn_id: "turn2" }, dir).hookSpecificOutput
      .permissionDecision,
    "deny",
  );
  await run(dir, "turn2", [job], async () => ({
    finish: "length",
    text: "check",
  }));
  assert.equal(
    hook({ ...input, turn_id: "turn2" }, dir).hookSpecificOutput
      .permissionDecision,
    "deny",
  );
  await run(dir, "turn2", [job], async () => ({
    finish: "length",
    text: "check",
  }));
  assert.equal(
    hook({ ...input, turn_id: "turn2" }, dir).hookSpecificOutput
      ?.permissionDecision,
    undefined,
  );
  await assert.rejects(run(dir, "turn2", [job], call));
  await assert.rejects(run(dir, "turn1", [{ ...job, id: "../bad" }], call));
  assert.throws(() => report(dir, "../bad"));
});
test("small edits exempt", () =>
  assert.deepEqual(
    targets({
      ...edit,
      tool_input: {
        command:
          "*** Begin Patch\n*** Update File: foo.js\n+fix\n*** End Patch",
      },
    }),
    [],
  ));
test("exact scope, developer docs, shell redirect, bulk patch", () => {
  const pick = (cmd) =>
    targets({ ...edit, tool_name: "Bash", tool_input: { command: cmd } });
  assert.deepEqual(pick("Set-Content 'blog/src/a.ts' -Value test"), [
    "blog/src/a.ts",
  ]);
  assert.deepEqual(pick("Get-Content 'blog/src/a.ts'"), []);
  assert.deepEqual(
    pick("Set-Content 'devlearn/docs/progress.md' -Value test"),
    [],
  );
  assert.deepEqual(
    pick(
      "*** Begin Patch\n*** Update File: devlearn/src/x.ts\n" +
        "+y\n".repeat(10) +
        "*** End Patch",
    ),
    ["devlearn/src/x.ts"],
  );
});
test("required text, review is independent, lock and stop report", async (t) => {
  const dir = fs.mkdtempSync(path.join(__dirname, "test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const job = {
    id: "p",
    kind: "article",
    target: file,
    prompt: "test",
    required: ["pass"],
  };
  {
    let calls = 0;
    const mock = async () => { calls++; return { finish: "stop", text: job.required.join(" ") }; };
    await assert.rejects(run(dir, "uniqueTurn", [job, { ...job, id: "otherId" }], mock));
    assert.equal(calls, 0);
    await assert.rejects(run(dir, "duplicateTurn", [job, job], mock));
    assert.equal(calls, 0);
  }
  const stub = async () => ({ finish: "stop", text: "ok" });
  assert.equal((await run(dir, "turn1", [job], stub))[0].state, "retry");
  assert.equal(hook(edit, dir).hookSpecificOutput.permissionDecision, "deny");
  assert.equal(
    (
      await run(dir, "turn1", [job], async () => ({
        finish: "stop",
        text: "pass",
      }))
    )[0].state,
    "draft",
  );
  hook({ ...edit, hook_event_name: "Stop" }, dir);
  assert.equal(report(dir, "turn1").local["8080"].calls, 2);
  assert.equal(report(dir, "turn1").local["8080"].input, null);
  fs.writeFileSync(path.join(dir, "gpu.lock"), "1");
  await assert.rejects(run(dir, "turn3", [job], stub), { code: "EEXIST" });
});
test("status failure never counts as an inference job", async (t) => {
  const dir = fs.mkdtempSync(path.join(__dirname, "test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const job = {
    id: "p",
    kind: "article",
    target: file,
    prompt: "test",
    required: ["pass"],
  };
  const [result] = await run(dir, "turn1", [job], async () => {
    throw Object.assign(Error("private"), { code: "EACCES" });
  });
  assert.equal(result.state, "handoff");
  assert.equal(result.error, "EACCES");
  const flow = require("./local-first.cjs");
  const out = await flow(dir, "turn1", { ...job, kind: "summary" }, async () => [result]);
  assert.match(out.issue, /status.*EACCES/);
  assert.equal(out.steps[0].reason, "status");
  assert.equal(report(dir, "turn1").local["8080"].calls, 0);
});
