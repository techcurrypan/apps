"use strict";
const assert = require("node:assert/strict");
const { monitor, report } = require("./ci.cjs");
const { compact } = require("./check.cjs");
const { summarize } = require("./usage.cjs");
(async function test() {
  const sha = "a".repeat(40),
    pending = { id: 12, head_branch: "main", status: "queued", head_sha: sha },
    done = { ...pending, status: "completed", conclusion: "success" };
  let waits = 0;
  const sleep = async (ms) => {
    assert.equal(ms, 60000);
    waits++;
  };
  const sequence = [{ workflow_runs: [pending] }, pending, done];
  assert.equal(
    (await monitor(sha, { get: () => sequence.shift(), sleep })).state,
    "success",
  );
  assert.equal(waits, 2);
  const get = (url) =>
    url.includes("workflows/") ? { workflow_runs: [pending] } : pending;
  assert.equal(
    (await monitor(sha, { get, sleep, attempts: 2 })).state,
    "pending",
  );
  assert.equal(
    (await report("b".repeat(40), { get, sleep })).state,
    "unavailable",
  );
  assert.equal(
    (await report(sha, { get: () => ({ workflow_runs: [] }), sleep })).state,
    "missing",
  );
  const failure = await monitor(sha, {
    get: (url) =>
      url.includes("/jobs")
        ? {
            jobs: [
              {
                id: 56,
                conclusion: "failure",
                steps: [{ name: "lint", conclusion: "failure" }],
              },
            ],
          }
        : { workflow_runs: [{ ...done, conclusion: "failure" }] },
    sleep,
  });
  assert.deepEqual(failure.failed, [{ job: 56, step: "lint" }]);
  const out = compact(
    "x".repeat(40000) + "\nERROR: broken\n" + "y".repeat(40000),
  );
  assert(out.length <= 2200 && out.includes("ERROR: broken"));
  const m = summarize();
  for (const [server, tool] of [
    ["local-coder", "local_draft_code"],
    ["codex_apps", "github.fetch_workflow_run_jobs"],
  ])
    m.add({
      type: "item.started",
      item: { type: "mcp_tool_call", server, tool },
    });
  m.add({
    type: "turn.completed",
    usage: { input_tokens: 105, cached_input_tokens: 100, output_tokens: 2 },
  });
  assert.equal(m.result.usage.uncached, 5);
  assert.equal(m.result.local["local-coder/local_draft_code"], 1);
  assert.equal(m.result.ciCalls, 1);
  console.log("PASS: CI waiting, SHA, failure, missing run, output cap, usage");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
