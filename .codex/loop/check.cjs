"use strict";
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const allowed = new Set([
  "check",
  "lint",
  "test",
  "content:check",
  "secrets",
  "frozen",
  "build",
  "parity",
]);
function compact(output) {
  const rows = output
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const keep = new Set();
  rows.forEach((s, i) => {
    if (
      /error|failed|failure|exception|expected|received|assertion|✗|×|エラー|失敗|違反/i.test(
        s,
      )
    ) {
      for (let j = Math.max(0, i - 1); j <= i + 2 && j < rows.length; j++)
        keep.add(rows[j].slice(0, 240));
    }
  });
  return [
    ...new Set([
      ...Array.from(keep).slice(0, 9),
      ...rows.slice(-4).map((s) => s.slice(0, 240)),
    ]),
  ]
    .join("\n")
    .slice(0, 2200);
}
function check(task) {
  if (!allowed.has(task)) throw Error("Unsupported npm script");
  const r = spawnSync(
    process.env.ComSpec || "cmd.exe",
    ["/d", "/c", "npm run " + task],
    {
      cwd: path.resolve(__dirname, "../../devlearn"),
      encoding: "utf8",
      timeout: 900000,
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
    },
  );
  const ok = r.status === 0 && !r.error;
  console.log(task + (ok ? " OK" : " FAILED " + (r.error?.code || r.status)));
  if (!ok && task !== "secrets")
    console.log(compact((r.stdout || "") + "\n" + (r.stderr || "")));
  return ok;
}
if (require.main === module) {
  const tasks = process.argv.slice(2);
  if (!tasks.length || tasks.some((t) => !allowed.has(t))) {
    console.error("Specify one or more known npm scripts");
    process.exitCode = 2;
  } else
    for (const task of tasks)
      if (!check(task)) {
        process.exitCode = 1;
        break;
      }
}
module.exports = { compact };
