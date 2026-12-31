import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-251（AI 分野の第 109 回：作らずに使う・組む）の並びと、頁の中の道の選び方・費用、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-113.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Way = 'rpa' | 'ready' | 'nocode' | 'own';
type Lesson = {
	id: string;
	steps: {
		short: string;
		aim: string;
		callout: [string, string];
		layout: Record<string, number[]>;
		now: [number, string, string][];
		metrics: Record<string, string>;
	}[];
	calc: {
		JOBS: { n: string; judge: number; auto: number; parts: number }[];
		route: (judge: number, auto: number, parts: number) => Way;
		cost: (way: Way, people: number, years: number) => number;
		even: number;
		termOf: (id: string, name: string) => string;
		TERM_OF: Record<string, string>;
	};
	lab: {
		results: (p: Record<string, number>) => [string, string][];
		preds: { ans: number; opts: string[] }[];
	};
	tr: {
		init: () => State;
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { t: string; ok: (s: State) => boolean }[];
	};
	terms: Record<string, unknown>;
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[]; why?: string }[];
};

const src = readFileSync('src/learn3/lessons/ai-251.js', 'utf8');
const stub: () => string = new Proxy(() => '', { get: () => '' });
const lessons: Lesson[] = [];
const base: Record<string, unknown> = {
	LESSONS: lessons,
	Math,
	JSON,
	Object,
	Array,
	String,
	Number,
	Boolean,
	Infinity,
	Set
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${src}\n}`, { ctx });
const lesson = lessons[0] as Lesson;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('3 つの道 → 既製 → ノーコード → RPA との違い → 自作 → 選ぶ順 → 増えた道具 → 費用と限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-251');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[1, '既製の AI アシスタントとは'],
		[2, 'ノーコードの組み立てとは'],
		[3, '決まった操作の自動化 (RPA) とは'],
		[4, '自作とは'],
		[6, '勝手に増えた道具の管理とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/既製.*ノーコード.*自作/);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点を、最初のステップで言う（U-42）
});

it('道の選び方：3 つの問いの順に決まる。5 つの仕事は 2・2・1 に分かれ、1 つは AI が要らない', () => {
	const { JOBS, route } = lesson.calc;
	expect(route(0, 1, 1)).toBe('rpa');
	expect(route(0, 0, 0)).toBe('rpa');
	expect(route(1, 0, 0)).toBe('ready');
	expect(route(1, 1, 1)).toBe('nocode');
	expect(route(1, 1, 0)).toBe('own');
	const ways = JOBS.map((j) => route(j.judge, j.auto, j.parts));
	expect(ways.filter((w) => w !== 'rpa').length).toBe(5);
	expect([
		ways.filter((w) => w === 'ready').length,
		ways.filter((w) => w === 'nocode').length,
		ways.filter((w) => w === 'own').length
	]).toEqual([2, 2, 1]);
	expect(say(5)).toMatch(/既製が 2 つ、ノーコードが 2 つ、自作が 1 つ/);
});

it('費用：文に出した金額が、計算と合う', () => {
	const { cost, even } = lesson.calc;
	expect(cost('ready', 20, 3)).toBe(216);
	expect(cost('ready', 100, 3)).toBe(1080);
	expect(cost('nocode', 20, 3)).toBe(210);
	expect(cost('own', 20, 3)).toBe(840);
	expect(cost('own', 100, 3)).toBe(840);
	// even：既製の 3 年の費用が、自作を初めて超える人数
	expect(cost('ready', even, 3)).toBeGreaterThan(840);
	expect(cost('ready', even - 1, 3)).toBeLessThanOrEqual(840);
	expect(say(7)).toMatch(/20 人.*216 万円.*840 万円/);
	expect(say(7)).toMatch(/100 人.*1,080 万円.*840 万円/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (j: number, a: number, p: number, n: number) =>
		Object.fromEntries(lesson.lab.results({ j, a, p, n }));
	const [p, q] = lesson.lab.preds;
	expect(see(1, 1, 0, 20)['合う道']).toBe('自作');
	expect(p?.opts[p.ans]).toContain('自作');
	expect(see(1, 0, 1, 100)['3 年の費用']).toBe('1,080 万円');
	expect(q?.opts[q.ans]).toContain('1,080 万円');
	for (const j of [0, 1])
		for (const a of [0, 1])
			for (const x of [0, 1])
				for (let n = 10; n <= 200; n += 10)
					for (const v of Object.values(see(j, a, x, n)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：仕事を分け、費用を比べ、増えた道具を片付けると、提案書が出る。誤りにはわけを返す', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'list')).toMatch(/売上の転記/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'cost 20')).toContain('まだ');
	expect(run(s, 'act A 移す')).toContain('まだ');
	expect(run(s, 'put 1 自作')).toMatch(bad);
	expect(run(s, 'put 3 既製')).toMatch(bad);
	expect(run(s, 'put 5 ノーコード')).toMatch(bad);
	expect(run(s, 'put 6 既製')).toMatch(bad);
	expect(run(s, 'put 6 rpa')).toMatch(/正しい/);
	for (const c of [
		'put 1 既製',
		'put 2 既製',
		'put 3 ノーコード',
		'put 4 ノーコード',
		'put 5 自作'
	])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	expect(run(s, 'cost 20')).toMatch(/216 万円/);
	expect(run(s, 'act A 移す')).toContain('まだ');
	expect(run(s, 'cost 100')).toMatch(/1,080 万円/);
	expect(run(s, 'act A そのまま')).toMatch(bad);
	expect(run(s, 'act B 移す')).toMatch(bad);
	expect(run(s, 'act C 引き継ぐ')).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	for (const c of ['act A 移す', 'act B 引き継ぐ', 'act C そのまま'])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'既製',
		'ノーコード',
		'自作',
		'RPA',
		'216 万円',
		'台帳',
		'持ち主',
		'見直す日',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'put',
		'put 9 既製',
		'put 1 犬',
		'cost',
		'cost 0',
		'cost 99999999',
		'act',
		'act Z 移す',
		'act A 犬',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'既製の AI アシスタント',
		'ノーコードの組み立て',
		'RPA',
		'勝手に増えた道具の管理',
		'シャドー AI'
	]) {
		expect(seen).toContain(w);
		expect(asked).toContain(w);
	}
	for (const s of lesson.steps.slice(0, -1)) expect(s.callout[1]).not.toContain('<b>');
});

it('思い出す：答えの番号は選択肢の中にあり、片寄らない。talk と qa がある（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	for (const q of picks) expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((q) => q.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((q) => q.role === 'talk')).toBe(true);
	expect(lesson.quiz.filter((q) => q.role === 'qa').length).toBeGreaterThanOrEqual(2);
});

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。会社の名前を出さない', () => {
	for (const s of lesson.steps) {
		for (const n of s.now) {
			expect(n[2].length > 70 ? n[2] : '').toBe('');
			expect(n[1].length > 30 ? n[1] : '').toBe('');
		}
		expect(s.aim.length > 50 ? s.aim : '').toBe('');
		expect(s.short.length > 8 ? s.short : '').toBe('');
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(
		shown.filter((l) => /Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify/.test(l))
	).toEqual([]);
});

it('板の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF } = lesson.calc;
	expect(termOf('tool', '既製の AI')).toBe('ready');
	expect(termOf('tool', 'LLM と RPA')).toBe('mix');
	expect(termOf('job', '届いた文')).toBe('inp');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	// 左と真ん中の板に付ける名前（nm の 1 つ目と 2 つ目）は、どれも表にある
	const names = [...src.matchAll(/nm: \(i\) => \[(.*)\],$/gm)].flatMap((m) => {
		let depth = 0;
		let cut = 0;
		let commas = 0;
		for (const [k, ch] of [...(m[1] ?? '')].entries()) {
			if ('([{'.includes(ch)) depth++;
			if (')]}'.includes(ch)) depth--;
			if (ch === ',' && depth === 0 && ++commas === 2) cut = k;
		}
		return [
			...[...(m[1] ?? '')]
				.slice(0, cut)
				.join('')
				.matchAll(/'([^']+)'/g)
		].map((x) => x[1]);
	});
	expect(names.length).toBeGreaterThan(20);
	expect(
		names.filter((n) => !['使う人', '社員'].includes(n ?? '') && !((n ?? '') in TERM_OF))
	).toEqual([]);
});

it('誤解しやすい 4 つを、短い文で言い切る（判定 1 回目の不合格）', () => {
	const now = (i: number, k: number) => lesson.steps[i]?.now[k]?.[2] ?? '';
	const s = lesson.tr.init();
	// ② は、届いて動く事だけでなく、人の代わりに直接答える事も含む。社内規程の質問は「はい」
	expect(now(5, 0)).toMatch(/人の代わりに/);
	expect(now(5, 3)).toMatch(/係の代わりに.*② は「はい」/);
	expect(run(s, 'put 4 既製')).toMatch(/係の代わりに.*② は「はい」/);
	// 止まったわけ（つなぐ許し）と、直した物が合う
	expect(now(6, 3)).toMatch(/許しでつないで.*許しを付け直し/);
	for (const c of ['1 既製', '2 既製', '3 ノーコード', '4 ノーコード', '5 自作', '6 RPA'])
		run(s, `put ${c}`);
	expect(run(s, 'cost 20')).toMatch(/同じ事ができる時だけ/);
	expect(run(s, 'cost 100')).toMatch(/同じ事ができる時だけ/);
	expect(run(s, 'act B 引き継ぐ')).toMatch(/許しを付け直す.*理由.*許しでつないで/);
	// 人数で増える既製の費用と、1 つの仕組みの自作の費用を、そのまま替えられる物として並べない
	expect(now(7, 3)).toMatch(/自作 1 つ.*同じ事ができる時だけ/);
	// 直せないのは製品や部品の中身。組んだ流れは直せる
	expect(now(7, 0)).toMatch(/製品や部品の中身は、自分で直せません/);
	expect(src).not.toContain("['自分で直す', v(1, 'できない')]");
});
