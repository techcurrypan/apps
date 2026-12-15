"use strict";
const { execFileSync } = require("node:child_process");
const { setTimeout: delay } = require("node:timers/promises");
const base = "https://api.github.com/repos/techcurrypan/apps/actions/";
function request(route) {
  const raw = execFileSync(
    "curl.exe",
    ["-q", "-fsS", "--max-time", "15", base + route],
    {
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  return JSON.parse(raw);
}
async function monitor(
  sha,
  { get = request, sleep = delay, attempts = 20 } = {},
) {
  if (sha && !/^[0-9a-f]{40}$/i.test(sha)) throw Error("Use a full commit SHA");
  const list =
    "workflows/deploy-devlearn.yml/runs?branch=main&per_page=1" +
    (sha ? "&head_sha=" + sha : "");
  let run;
  for (let i = 0; i < attempts; i++) {
    if (i) await sleep(60000);
    run = run ? get("runs/" + run.id) : get(list).workflow_runs[0];
    if (!run) {
      if (!sha || i >= 2) return { state: "missing", sha };
      continue;
    }
    if (
      !Number.isSafeInteger(run.id) ||
      run.head_branch !== "main" ||
      !run.head_sha ||
      (sha && run.head_sha !== sha)
    )
      throw Error("Unexpected workflow run");
    if (run.status !== "completed") continue;
    const result = {
      state: run.conclusion || "unknown",
      id: run.id,
      sha: run.head_sha,
    };
    if (result.state !== "success") {
      try {
        result.failed = get("runs/" + run.id + "/jobs?per_page=50")
          .jobs.filter((j) => !["success", "skipped"].includes(j.conclusion))
          .slice(0, 4)
          .map((j) => ({
            job: j.id,
            step: (
              j.steps?.find((s) => s.conclusion === "failure")?.name || j.name
            ).slice(0, 100),
          }));
      } catch {
        result.details = "unavailable";
      }
    }
    return result;
  }
  return { state: "pending", id: run?.id, sha: run?.head_sha || sha };
}
async function report(sha, options) {
  try {
    return await monitor(sha, options);
  } catch (e) {
    return {
      state: "unavailable",
      reason: e.stderr?.toString().slice(0, 140) || e.message.slice(0, 140),
    };
  }
}
if (require.main === module) {
  const arg = process.argv[2];
  report(
    arg === "--once" ? undefined : arg,
    arg === "--once" ? { attempts: 1 } : {},
  ).then((r) => {
    console.log(JSON.stringify(r));
    process.exitCode =
      r.state === "success" ? 0 : r.state === "pending" ? 2 : 1;
  });
}
module.exports = { monitor, report };
