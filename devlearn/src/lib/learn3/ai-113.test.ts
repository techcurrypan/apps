import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-113（AI 分野の第 108 回：指示の書き方）の並びと、頁の中の採点、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-040.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Score = { pass: number; fail: number[]; calls: number; tok: number };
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
		CASES: [string, string, string, string][];
		score: (parts: string, ex: number, split: number) => Score;
		NEW: { n: number; ok: number };
		termOf: (id: string, name: string) => string;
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
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[]; why?: string }[];
};

const SRC = 'src/learn3/lessons/ai-113.js';
const src = readFileSync(SRC, 'utf8');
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

it('指示とは → 役割と材料 → 出力の条件 → システムプロンプト → 例 → 手順 → 採点 → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-113');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '指示（プロンプト）とは'],
		[1, '役割とは'],
		[2, '出力の条件とは'],
		[3, 'システムプロンプトとは'],
		[4, '例を見せるとは'],
		[5, '手順を分けるとは'],
		[6, '合格率とは'],
		[7, '指示の限界とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/仕事に使える/); // 学ぶ理由を、最初のステップで言う（U-42）
});

it('採点：文に出した件数が、計算と合う', () => {
	const { CASES, score, NEW } = lesson.calc;
	expect(CASES.length).toBe(10);
	const n = (p: string, e = 0, s = 0) => score(p, e, s).pass;
	expect([n(''), n('R'), n('RM'), n('RMC'), n('RMCF')]).toEqual([2, 3, 5, 6, 8]);
	expect([n('RMCF', 2), n('RMCF', 2, 1)]).toEqual([9, 10]);
	expect(n('RMCF', 1)).toBe(7); // 返品の手本だけだと、送料・届く日まで「返品」になる
	expect(NEW).toEqual({ n: 10, ok: 9 });
	expect(say(0)).toMatch(/10 件のうち.*2 件.*8 件/);
	expect(say(6)).toMatch(/役割で 3 件、材料で 5 件、条件で 6 件、形で 8 件/);
	expect(say(6)).toMatch(/8 件が 7 件.*10 件.*9 件/);
	// 手順を分けると、頼む回数と読ませる量が 3 倍になる
	const a = score('RMCF', 2, 0);
	const b = score('RMCF', 2, 1);
	expect([b.calls, b.tok]).toEqual([a.calls * 3, a.tok * 3]);
	expect(say(5)).toMatch(/3 倍/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (p: number, e: number, s: number) =>
		Object.fromEntries(lesson.lab.results({ p, e, s }));
	const [p, q] = lesson.lab.preds;
	expect(see(4, 0, 0)['合格']).toBe('8 / 10 件');
	expect(see(4, 1, 0)['合格']).toBe('7 / 10 件');
	expect(p?.opts[p.ans]).toContain('7 件');
	expect(see(0, 2, 1)['合格']).toBe('4 / 10 件');
	expect(q?.opts[q.ans]).toContain('4 件');
	for (let i = 0; i <= 4; i++)
		for (const e of [0, 1, 2])
			for (const s of [0, 1])
				for (const v of Object.values(see(i, e, s)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：1 か所ずつ直して採点すると、そのまま使える指示書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	const bad = /違う.*理由.*次の一手/;
	expect(run(s, 'list')).toMatch(/2 \/ 10/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'ex B')).toContain('まだ');
	expect(run(s, 'see 4')).toMatch(/14 日/);
	for (const c of ['put 役割 1', 'put 材料 1', 'put 条件 1', 'put 形 1'])
		expect(run(s, c)).toMatch(/違う.*理由.*次の一手|正しい/);
	const t = lesson.tr.init();
	run(t, 'see 4');
	expect(run(t, 'put 役割 2')).toMatch(bad);
	expect(run(t, 'put 材料 1')).toMatch(bad);
	expect(run(t, 'put 条件 2')).toMatch(bad);
	expect(run(t, 'put 形 1')).toMatch(bad);
	expect(run(t, 'put 役割 1')).toMatch(/正しい.*2 \/ 10 → 3 \/ 10/);
	expect(run(t, 'put 材料 2')).toMatch(/3 \/ 10 → 5 \/ 10/);
	expect(run(t, 'put 条件 1')).toMatch(/5 \/ 10 → 6 \/ 10/);
	expect(run(t, 'put 形 2')).toMatch(/6 \/ 10 → 8 \/ 10/);
	expect(run(t, 'ex A')).toMatch(bad);
	expect(run(t, 'ex A')).toContain('7 / 10');
	expect(run(t, 'split 2 3 1')).toContain('まだ');
	expect(run(t, 'ex B')).toMatch(/8 \/ 10 → 9 \/ 10/);
	expect(run(t, 'split 1 2 3')).toMatch(bad);
	expect(run(t, 'new')).toContain('まだ');
	expect(run(t, 'split 2 3 1')).toMatch(/9 \/ 10 → 10 \/ 10/);
	expect(run(t, 'last 道具')).toContain('まだ');
	expect(run(t, 'new')).toMatch(/9 \/ 10.*在庫/);
	expect(run(t, 'last 指示')).toMatch(bad);
	expect(run(t, 'sheet')).toContain('まだ');
	expect(run(t, 'last 道具')).toMatch(/正しい/);
	const sheet = run(t, 'sheet');
	for (const w of [
		'システムプロンプト',
		'役割',
		'材料',
		'30 日以内',
		'60 字',
		'例',
		'手順',
		'客の文',
		'合格率',
		'版',
		'分からない',
		'人が読'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(t))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'see',
		'see 99',
		'put',
		'put 役割',
		'put 役割 9',
		'put 犬 1',
		'ex',
		'ex Z',
		'split',
		'split 1 1 1',
		'last',
		'last 犬',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(t, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の字のまま出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['システムプロンプト', '例を見せる', '手順を分ける', '出力の条件']) {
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

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。指標に結果を先に出さない。会社の名前を出さない', () => {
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
		shown.filter((l) => /Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT/.test(l))
	).toEqual([]);
});

it('判定 1 回目の直し：条件と出力の条件の関係、直らない物の分け方、合格の決め方、版の番号、客の文', () => {
	expect(say(2)).toMatch(/「条件」と「答えの形」を合わせ/);
	// 決まった事実は指示に書けば直り、変わる事実は道具で見る（ステップ 2 と食い違わない）
	expect(say(7)).toMatch(/店の決まりは指示に書/);
	expect(lesson.steps[7]?.aim).toContain('変わる事実');
	expect(src).not.toMatch(/足りない事実(・計算|は、?道具)|'知らない事'/);
	// 形を頼む前の版も合格があるので、合格の決め方は、問いごとに書く
	expect(src).not.toMatch(/3 行・60 字まで・約束しない/);
	expect(src).toContain('合格の決め方：問いごとに');
	expect(src).toContain('版 2 から版 5');
	// 決まりと客の文は、LLM の左右から別々に渡す
	expect(Object.keys(lesson.steps[3]?.layout ?? {})).toEqual(['sys', 'head', 'usr']);
	// 3 回に分ける動きは、1 往復ずつ見せるので長い
	const at = lesson.steps[5]?.now.map((n) => n[0]) ?? [];
	expect((at[4] ?? 0) - (at[3] ?? 0)).toBeGreaterThan(3000);
});

it('板の名前と、指を置いた時の説明が合う：客の文・問いの組に「指示」の説明を出さない（判定 2 回目）', () => {
	const { termOf } = lesson.calc;
	expect(termOf('ins', '指示')).toBe('ins');
	expect(termOf('ins', '客の文')).toBe('usr');
	expect(termOf('ins', '問いの組')).toBe('set');
	// 名前で引いた説明を、板・名前の札・渡る札・思い出すの図の全てで使う
	expect(src).not.toMatch(/data-term="\$\{OB\[id\]\.term\}"|term: OB\[(d\.id|id)\]\.term/);
});
