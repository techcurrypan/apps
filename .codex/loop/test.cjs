"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { classify, checkGuard, execArgs } = require("./run.cjs");
const args = execArgs("result.txt", "medium");
assert(args.includes("--approve-for-me"));
assert(!args.includes("--sandbox") && !args.includes("-s"));
assert(!args.some(arg => arg.startsWith("--dangerously-")));
assert.equal(args.at(-1), "-");
const guard = require("./guard.cjs");
const cwd = path.resolve(__dirname, "../../devlearn");
const sourcePath = path.join(cwd, ".codex/hooks.json");
const def = JSON.parse(fs.readFileSync(sourcePath)).hooks.PreToolUse[0];
const hook = {
  ...def.hooks[0],
  matcher: def.matcher,
  eventName: "preToolUse",
  enabled: true,
  sourcePath,
};
for (const trustStatus of ["untrusted", "modified", undefined])
  assert.throws(() =>
    checkGuard({ errors: [], hooks: [{ ...hook, trustStatus }] }),
  );
checkGuard({ errors: [], hooks: [{ ...hook, trustStatus: "trusted" }] });
for (const [code, text, error, changed, expected] of [
  [0, "ALLDONE\n", "", true, "ALLDONE"],
  [0, "DECISIONNEEDED", "", false, "DECISIONNEEDED"],
  [0, "not ALLDONE", "", false, "stalled"],
  [0, "more work", "", true, "progress"],
  [1, "ALLDONE", "usage limit reached", true, "limit"],
  [1, "", "network error", false, "network"],
  [1, "", "authentication failed", false, "failed"],
  [0, "", "", true, "failed"],
])
  assert.equal(classify(code, text, error, changed), expected);
const cmd = (command) =>
  guard({ cwd, tool_name: "Bash", tool_input: { command } });
const patch = (file) =>
  guard({
    cwd,
    tool_name: "apply_patch",
    tool_input: {
      command: "*** Begin Patch\n*** Delete File: " + file + "\n*** End Patch",
    },
  });
cmd("git status");
patch("src/example.ts");
for (const command of [
  "git push --force",
  "rtk git push -f",
  "wrangler deploy",
  "wrangler.cmd secret list",
])
  assert.throws(() => cmd(command));
for (const file of [
  "../blog/README.md",
  ".claude/settings.json",
  ".codex/hooks.json",
  "../.github/workflows/deploy-blog.yml",
  "docs/prototype/learn/FROZEN.sha256",
  "docs/prototype/learn/learn11.html",
  "docs/user-instructions.md",
  "scripts/frozen-check.ts",
])
  assert.throws(() => patch(file));
console.log(
  "PASS: hook trust, exit markers, error classification and guard checks",
);
