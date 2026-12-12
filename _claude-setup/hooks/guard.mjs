// PreToolUse フック：devlearn/CLAUDE.md の「やってはいけないこと」を、機械で止める。
// loop.ps1 は --dangerously-skip-permissions で動くので、規則を守らせるのはここだけ。
// 止める時は理由を標準エラーに書いて終了コード 2（Claude に理由が返り、そのツールは実行されない）。
// 書いた理由（どの規則か）は、各行の文に CLAUDE.md の章・D 番号で付けてある。
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..", ".."); // devlearn/
const root = resolve(app, ".."); // apps/（git の根）

let input;
try {
	input = JSON.parse(readFileSync(0, "utf8"));
} catch {
	process.exit(0); // 読めない入力では止めない
}
const tool = input.tool_name ?? "";
const t = input.tool_input ?? {};
const cwd = input.cwd ?? app;

const deny = (msg) => {
	console.error(`[guard] ${msg}`);
	process.exit(2);
};

// リポジトリの根からの相対パス（/ 区切り）。根の外なら null
const fromRoot = (p) => {
	if (!p) return null;
	p = p.replaceAll("\\", "/");
	const abs = isAbsolute(p) ? p : resolve(cwd, p);
	const rel = relative(root, abs).replaceAll("\\", "/");
	return rel.startsWith("..") ? null : rel;
};

// 凍結した物（D-28・D-30）：FROZEN.sha256 に載っている物と、一覧そのもの・確かめの道具
const frozenList = resolve(app, "docs/prototype/learn/FROZEN.sha256");
const frozen = new Set([
	"devlearn/docs/prototype/learn/FROZEN.sha256",
	"devlearn/scripts/frozen-check.ts",
]);
if (existsSync(frozenList)) {
	for (const line of readFileSync(frozenList, "utf8").split(/\r?\n/)) {
		const f = line.trim().split(/\s+/)[1];
		if (f) frozen.add(`devlearn/${f.replace(/^\*/, "")}`);
	}
}

// ---------- ファイルを書く道具 ----------
if (["Edit", "MultiEdit", "Write", "NotebookEdit"].includes(tool)) {
	const rel = fromRoot(t.file_path ?? t.notebook_path);
	if (rel) {
		if (rel.startsWith("blog/") || rel === ".github/workflows/deploy-blog.yml")
			deny("隣の blog/ と deploy-blog.yml には触らない（PROMPT.txt・CLAUDE.md 第 2 章）。");

		if (
			(rel.startsWith("devlearn/.claude/hooks/") || rel === "devlearn/.claude/settings.json") &&
			process.env.DEVLEARN_GUARD_EDIT !== "1"
		)
			deny("見張り（.claude/hooks・settings.json）は書き換えない（CLAUDE.md 第 14 章）。利用者が直す時は環境変数 DEVLEARN_GUARD_EDIT=1 で起動する。");

		if (frozen.has(rel))
			deny(`${rel} は凍結した物。変えない（D-28・D-30）。変える必要があるなら decisions.md の未決に書いて DECISIONNEEDED。`);

		const edits = tool === "MultiEdit" ? (t.edits ?? []) : [t];

		// CI の「試作の凍結を確かめる」「試作と比べる」の段を消す・弱めない（CLAUDE.md 第 13 章・D-28）
		if (rel === ".github/workflows/deploy-devlearn.yml") {
			const guarded = ["試作の凍結を確かめる", "試作と比べる", "npm run frozen", "npm run parity"];
			const after =
				tool === "Write" ? t.content ?? "" : edits.map((e) => e.new_string ?? "").join("\n");
			const before =
				tool === "Write"
					? readIf(resolve(root, rel))
					: edits.map((e) => e.old_string ?? "").join("\n");
			for (const g of guarded)
				if (before.includes(g) && !after.includes(g))
					deny(`deploy-devlearn.yml から「${g}」を消さない（D-28）。`);
		}

		// 利用者の指示の一覧は、足すだけ。消す・弱める・書き換えない（CLAUDE.md 第 13 章・D-30）
		if (rel === "devlearn/docs/user-instructions.md") {
			if (tool === "Write") {
				const now = readIf(resolve(root, rel));
				const next = t.content ?? "";
				const lost = now.split(/\r?\n/).filter((l) => l.trim() && !next.includes(l.trim()));
				if (lost.length)
					deny(`user-instructions.md の既存の行を消さない・書き換えない（足すだけ）。消える行：${lost[0].slice(0, 60)}`);
			} else {
				for (const e of edits)
					if ((e.old_string ?? "") && !(e.new_string ?? "").includes(e.old_string))
						deny("user-instructions.md の既存の文を変えない（足すだけ。D-30）。足す時は、元の文を残したまま後ろに書く。");
			}
		}
	}
}

// ---------- シェル ----------
if (tool === "Bash" || tool === "PowerShell") {
	const c = t.command ?? "";

	if (/\bwrangler(\.cmd)?\s+(deploy|publish)\b/.test(c))
		deny("手元から wrangler deploy しない。公開は GitHub Actions からだけ（CLAUDE.md 第 4 章）。");

	if (/\bwrangler(\.cmd)?\s+secret\b/.test(c))
		deny("wrangler secret は使わない。秘密情報の扱いは利用者が決める（CLAUDE.md 第 2 章の 2）。");

	if (/\bgit\s+push\b[^;&|]*(\s--force(-with-lease)?\b|\s-[a-zA-Z]*f\b|\s\+\S)/.test(c))
		deny("force push はしない。");

	if (/\bgit\s+push\b/.test(c)) {
		try {
			execSync("npm run -s secrets", { cwd: app, stdio: "pipe", timeout: 90_000 });
		} catch (e) {
			const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split(/\r?\n/).slice(-5).join("\n");
			deny(`npm run secrets が通らないので push しない（CLAUDE.md 第 5 章）。\n${out}`);
		}
	}
}

process.exit(0);

function readIf(p) {
	try {
		return readFileSync(p, "utf8");
	} catch {
		return "";
	}
}
