// 本物で確かめる（mastery-standard.md 9.4・EV-12・explanation-standard.md 検査 63）。
// 学ぶ人が自分の PC の本物の道具（無料・アカウント不要）で動かし、出力を貼る。貼った出力の形は、ここの関数がブラウザの中で読む（外へ送らない。L-6）。

/** 本物で確かめる 1 題（Practice.real） */
export type RealPractice = {
	/** 使う道具（docs/tools.md の「本物で確かめる道具（無料・アカウント不要）」の表にある名前） */
	tool: string;
	/** 手順（使い捨ての環境の中で行う） */
	steps: string[];
	/** 期待する出力の形を読む関数の名前（READERS の鍵） */
	read: string;
	/** よくある失敗と次の一手（1 件以上） */
	fails: { when: string; next: string }[];
	/** 元に戻す手順（先に示す） */
	undo: string[];
};

export type ReadResult = { ok: boolean; why: string };

const lines = (out: string) => out.split(/\r?\n/).map((l) => l.trim());

/** 出力の形を読む関数。名前は RealPractice.read に書く */
export const READERS: Record<string, (out: string) => ReadResult> = {
	/** curl -v：TCP の接続ができた行（* Connected to）と、答えの状態の行（< HTTP/…）がある */
	readCurlVerbose(out) {
		const ls = lines(out);
		if (!ls.some((l) => /^\*\s*Connected to /.test(l)))
			return {
				ok: false,
				why: '「* Connected to」の行が無い。接続ができていないか、-v を付け忘れた'
			};
		if (!ls.some((l) => /^<\s*HTTP\/[\d.]+ \d{3}/.test(l)))
			return { ok: false, why: '「< HTTP/1.1 200 OK」のような答えの行が無い' };
		return { ok: true, why: '接続ができ、答えが届いた' };
	},
	/** kubectl get pods：見出しの行（NAME … STATUS）と、Running の行が 1 つ以上ある */
	readKubectlPods(out) {
		const ls = lines(out);
		if (!ls.some((l) => /^NAME\s+READY\s+STATUS/.test(l)))
			return {
				ok: false,
				why: '「NAME READY STATUS」の見出しが無い。Pod が 1 つも無いか、別の命令を打った'
			};
		if (!ls.some((l) => /\sRunning\s/.test(l + ' ')))
			return { ok: false, why: 'Running の Pod が無い。kubectl describe pod で Events を見る' };
		return { ok: true, why: 'Pod が動いている' };
	}
};

/** docs/tools.md の「本物で確かめる道具（無料・アカウント不要）」の節の表から、1 列目の道具の名前を読む */
export function realTools(md: string): string[] {
	const i = md.search(/^## .*本物で確かめる道具（無料・アカウント不要）/m);
	if (i < 0) return [];
	const rest = md.slice(i).split('\n').slice(1);
	const end = rest.findIndex((l) => l.startsWith('## '));
	return (end < 0 ? rest : rest.slice(0, end))
		.filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l))
		.slice(1)
		.map((l) => l.split('|')[1]?.trim() ?? '')
		.filter((x) => x.length > 0);
}

const blank = (s: unknown) => typeof s !== 'string' || s.trim() === '';

/** 検査 63：手順・読む関数・よくある失敗と次の一手・元に戻す手順がそろい、道具が表にある */
export function checkReal(
	r: RealPractice,
	tools: readonly string[],
	add: (where: string, msg: string) => void
): void {
	if (!Array.isArray(r.steps) || r.steps.length === 0 || r.steps.some(blank))
		add('practice.real.steps', '手順を 1 つ以上書く');
	if (!READERS[r.read]) add('practice.real.read', `出力を読む関数「${r.read}」が READERS に無い`);
	if (
		!Array.isArray(r.fails) ||
		r.fails.length === 0 ||
		r.fails.some((f) => blank(f.when) || blank(f.next))
	)
		add('practice.real.fails', 'よくある失敗と次の一手（when・next）を 1 件以上書く');
	if (!Array.isArray(r.undo) || r.undo.length === 0 || r.undo.some(blank))
		add('practice.real.undo', '元に戻す手順を 1 つ以上書く');
	if (!tools.includes(r.tool))
		add(
			'practice.real.tool',
			`道具「${r.tool}」が docs/tools.md の「本物で確かめる道具」の表に無い`
		);
}
