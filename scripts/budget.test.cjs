const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { hook, assemble, budget } = require("./llm.cjs");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "llm-test-"));
try {
  const folder = path.join(dir, "t"),
    file = path.join(dir, "session.jsonl");
  fs.mkdirSync(folder);
  const jobs = ["a", "b"].map((id) => ({
    id,
    attempt: 1,
    draft: id + "-1.txt",
    target: "blog/src/routes/blog/x/+page.md",
    kind: "article",
    state: "draft",
  }));
  for (const j of jobs) fs.writeFileSync(path.join(folder, j.draft), j.id);
  fs.writeFileSync(path.join(folder, "jobs.json"), JSON.stringify(jobs));
  const event = {
    turn_id: "t",
    transcript_path: file,
    hook_event_name: "PreToolUse",
    tool_name: "exec_command",
    tool_input: { cmd: "Set-Content blog/src/routes/blog/x/+page.md abc" },
  };
  const deny = () => hook(event, dir).hookSpecificOutput?.permissionDecision;
  function usage(output_tokens) {
    fs.writeFileSync(
      file,
      JSON.stringify({
        type: "token_usage_record",
        payload: {
          turn_id: "t",
          response_id: "r",
          usage: {
            input_tokens: 100000,
            cached_input_tokens: 99000,
            output_tokens,
          },
        },
      }),
    );
  }
  usage(8000);
  assert.equal(deny(), "deny");
  usage(100);
  assert.equal(deny(), undefined);
  event.tool_input.cmd += "x".repeat(1600);
  assert.equal(deny(), "deny");
  usage(28000);
  event.tool_input.cmd = "npm run check";
  assert.equal(deny(), undefined);
  assert.equal(budget({ models: {}, total: null }).state, "unknown");
  assert.equal(budget({ models: {}, total: 20000 }).state, "stop");
  assert.equal(assemble(folder, jobs, ["b", "a"]), "b\n\na\n");
  for (const ids of [[], ["a", "a"], [".."], ["missing"]])
    assert.throws(() => assemble(folder, jobs, ids));
  jobs[1].target = "other";
  assert.throws(() => assemble(folder, jobs, ["a", "b"]));
  console.log("budget tests passed");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
