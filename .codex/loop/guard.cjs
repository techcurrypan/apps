"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "../..");
const app = path.join(root, "devlearn");
const frozenNames = new Map(
  fs
    .readFileSync(path.join(app, "docs/prototype/learn/FROZEN.sha256"), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const name = "devlearn/" + line.trim().split(/\s+/)[1].replace(/^\*/, "");
      return [name.toLowerCase(), name];
    }),
);
const original = path.join(app, ".claude/hooks/guard.mjs");

function guard(input) {
  const cwd = input.cwd || app;
  const check = (tool_name, tool_input) => {
    const p = spawnSync(process.execPath, [original], {
      cwd: app,
      encoding: "utf8",
      timeout: 100000,
      input: JSON.stringify({ cwd, tool_name, tool_input }),
    });
    if (p.status !== 0) throw Error(p.stderr || "Guard unavailable");
  };
  const t = input.tool_input || {};
  if (
    input.tool_name === "apply_patch" ||
    /^\*\*\* Begin Patch/.test(t.command || "")
  ) {
    const patch = t.command ?? t.patch ?? t.input;
    if (typeof patch !== "string") throw Error("Missing patch");
    const parts = patch
      .replaceAll("\r", "")
      .split(/^\*\*\* (?:Add|Update|Delete) File: /m)
      .slice(1);
    if (!parts.length) throw Error("Unrecognized patch");
    for (const part of parts) {
      const [file, ...lines] = part.split("\n");
      const targets = [
        file,
        ...lines
          .filter((l) => l.startsWith("*** Move to: "))
          .map((l) => l.slice(13)),
      ];
      for (const target of targets) {
        const name = path.resolve(cwd, target.trim());
        const rel = path
          .relative(root, name)
          .replaceAll("\\", "/")
          .toLowerCase();
        if (
          rel.startsWith("../") ||
          path.isAbsolute(rel) ||
          rel.startsWith(".codex/") ||
          rel.startsWith("devlearn/.codex/") ||
          rel.startsWith("devlearn/.claude/") ||
          rel === ".github/workflows/deploy-devlearn.yml"
        )
          throw Error("Protected path: " + rel);
        if (
          rel === "devlearn/docs/user-instructions.md" &&
          (targets.length > 1 ||
            lines.some((l) => l.startsWith("-")) ||
            !lines.some((l) => l.startsWith("+")))
        )
          throw Error("User instructions are append-only");
        check("Edit", {
          file_path: path.join(
            root,
            frozenNames.get(rel) ||
              (rel === "devlearn/docs/prototype/learn/frozen.sha256"
                ? "devlearn/docs/prototype/learn/FROZEN.sha256"
                : rel),
          ),
          old_string: "",
          new_string: "",
        });
      }
    }
  } else if (["Bash", "PowerShell"].includes(input.tool_name)) {
    if (typeof t.command !== "string") throw Error("Missing command");
    check("Bash", {
      command: t.command.toLowerCase().replace(/\bgit\.exe\b/g, "git"),
    });
  } else if (
    ["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(input.tool_name)
  ) {
    check(input.tool_name, t);
  } else throw Error("Unexpected guard input");
}
if (require.main === module) {
  try {
    guard(JSON.parse(fs.readFileSync(0, "utf8")));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
module.exports = guard;
