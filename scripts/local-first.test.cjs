const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const flow = require("./local-first.cjs");

function setup() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "lf-test-"));
  const turn = "turn1";
  fs.mkdirSync(path.join(base, turn), { recursive: true });
  return { base, turn };
}
function cleanup(base) {
  fs.rmSync(base, { recursive: true, force: true });
}

function writeDraft(base, turn, name, body) {
  fs.writeFileSync(path.join(base, turn, name), body, "utf8");
}

function makeRun(handler) {
  const calls = [];
  const run = async (base, turn, jobs) => {
    calls.push(jobs.map((j) => ({ ...j })));
    return handler(jobs, calls.length);
  };
  run.calls = calls;
  return run;
}

function draftRow(job, body, state = "draft", extra = {}) {
  const name = `${job.id}.txt`;
  writeDraft(baseRef.base, baseRef.turn, name, body);
  return {
    id: job.id,
    kind: job.kind,
    target: job.target,
    state,
    draft: name,
    reason: extra.reason || "",
    missing: extra.missing || [],
  };
}
let baseRef = null;

function withBase(base, turn, fn) {
  baseRef = { base, turn };
  return fn();
}

test("不正入力は事前拒否（run 未呼出）", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun(() => []);
    await assert.rejects(() =>
      flow(
        base,
        turn,
        { id: "", kind: "article", target: "t", prompt: "p", required: ["a"] },
        run,
      ),
    );
    await assert.rejects(() =>
      flow(
        base,
        turn,
        { id: "x", kind: "bad", target: "t", prompt: "p", required: ["a"] },
        run,
      ),
    );
    await assert.rejects(() =>
      flow(
        base,
        turn,
        { id: "x", kind: "article", target: "t", prompt: "p", required: [] },
        run,
      ),
    );
    await assert.rejects(() =>
      flow(
        base,
        turn,
        {
          id: "x",
          kind: "article",
          target: "t",
          prompt: "a".repeat(18001),
          required: ["a"],
        },
        run,
      ),
    );
    assert.equal(run.calls.length, 0);
  } finally {
    cleanup(base);
  }
});

test("直列順: plan -> main -> check（1呼出1ジョブ）", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        const body = j.id.endsWith("_plan")
          ? "要点: 要点"
          : j.id.endsWith("_check")
            ? "判定:OK"
            : "成果物 必須語";
        return draftRow(j, body);
      }),
    );
    const spec = {
      id: "a1",
      kind: "article",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const out = await withBase(base, turn, () => flow(base, turn, spec, run));
    assert.equal(run.calls.length, 3);
    assert.deepEqual(
      run.calls.map((c) => c[0].id),
      ["a1_plan", "a1", "a1_check"],
    );
    assert.ok(run.calls.every((c) => c.length === 1));
    assert.equal(out.state, "reviewed");
  } finally {
    cleanup(base);
  }
});

test("必須不足は同一IDで1度だけretry", async () => {
  const { base, turn } = setup();
  try {
    let mainCount = 0;
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id === "a2") {
          mainCount++;
          if (mainCount === 1)
            return draftRow(j, "不足", "retry", {
              reason: "missing",
              missing: ["必須語"],
            });
          return draftRow(j, "成果物 必須語");
        }
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        return draftRow(j, "判定:OK");
      }),
    );
    const spec = {
      id: "a2",
      kind: "code",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const out = await withBase(base, turn, () => flow(base, turn, spec, run));
    const mainCalls = run.calls.filter((c) => c[0].id === "a2");
    assert.equal(mainCalls.length, 2);
    assert.equal(out.state, "reviewed");
  } finally {
    cleanup(base);
  }
});

test("NG判定は issues、不明判定は reviewed にしない", async () => {
  const { base, turn } = setup();
  try {
    const runNG = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        if (j.id.endsWith("_check")) return draftRow(j, "判定:NG 問題箇所");
        return draftRow(j, "成果物 必須語");
      }),
    );
    const spec = {
      id: "a3",
      kind: "summary",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const outNG = await withBase(base, turn, () =>
      flow(base, turn, spec, runNG),
    );
    assert.equal(outNG.state, "issues");
    assert.ok(outNG.issue.length <= 240);

    const runUnknown = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_check")) return draftRow(j, "判定:不明");
        return draftRow(j, "成果物 必須語");
      }),
    );
    const outU = await withBase(base, turn, () =>
      flow(base, turn, spec, runUnknown),
    );
    assert.notEqual(outU.state, "reviewed");
  } finally {
    cleanup(base);
  }
});

test("handoff は後続を止める", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id === "a4")
          return draftRow(j, "", "handoff", { reason: "handoff" });
        return draftRow(j, "要点: 要点");
      }),
    );
    const spec = {
      id: "a4",
      kind: "article",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const out = await withBase(base, turn, () => flow(base, turn, spec, run));
    assert.equal(out.state, "handoff");
    assert.ok(!run.calls.some((c) => c[0].id === "a4_check"));
  } finally {
    cleanup(base);
  }
});

test("stdout に原稿・プロンプトを出さない", async () => {
  const { base, turn } = setup();
  try {
    const secret = "SECRET_PROMPT_AND_DRAFT";
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        if (j.id.endsWith("_check")) return draftRow(j, "判定:OK");
        return draftRow(j, `成果物 ${secret}`);
      }),
    );
    const spec = {
      id: "a5",
      kind: "article",
      target: "t",
      prompt: secret,
      required: ["成果物"],
    };
    const orig = process.stdout.write;
    let captured = "";
    process.stdout.write = (s) => {
      captured += String(s);
      return true;
    };
    try {
      await withBase(base, turn, () => flow(base, turn, spec, run));
    } finally {
      process.stdout.write = orig;
    }
    assert.ok(!captured.includes(secret));
  } finally {
    cleanup(base);
  }
});
test("planはsummary、生成はarticle、checkはreview", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        if (j.id.endsWith("_check")) return draftRow(j, "判定:OK");
        return draftRow(j, "成果物 必須語");
      }),
    );
    const spec = {
      id: "a6",
      kind: "article",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    await withBase(base, turn, () => flow(base, turn, spec, run));
    assert.equal(run.calls[0][0].kind, "summary");
    assert.equal(run.calls[1][0].kind, "article");
    assert.equal(run.calls[2][0].kind, "review");
  } finally {
    cleanup(base);
  }
});

test("判定:OKとNG混在は issues", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        if (j.id.endsWith("_check"))
          return draftRow(j, "判定:OK 判定:NG 問題箇所");
        return draftRow(j, "成果物 必須語");
      }),
    );
    const spec = {
      id: "a7",
      kind: "article",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const out = await withBase(base, turn, () => flow(base, turn, spec, run));
    assert.equal(out.state, "issues");
  } finally {
    cleanup(base);
  }
});

test("retry reason incomplete は必須語があっても review に進まない", async () => {
  const { base, turn } = setup();
  try {
    const run = makeRun((jobs) =>
      jobs.map((j) => {
        if (j.id.endsWith("_plan")) return draftRow(j, "要点: 要点");
        if (j.id.endsWith("_check")) return draftRow(j, "判定:OK");
        return draftRow(j, "成果物 必須語", "retry", { reason: "incomplete" });
      }),
    );
    const spec = {
      id: "a8",
      kind: "article",
      target: "t",
      prompt: "依頼",
      required: ["必須語"],
    };
    const out = await withBase(base, turn, () => flow(base, turn, spec, run));
    assert.notEqual(out.state, "reviewed");
    assert.ok(!run.calls.some((c) => c[0].id === "a8_check"));
  } finally {
    cleanup(base);
  }
});
