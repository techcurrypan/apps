import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-046（AI 分野の第 115 回：LLM の答えを測る）の並びと、頁の中の 20 問の採点の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-115.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Rule = { short?: boolean; ex?: boolean; none?: boolean };
type Q = { n: number; k: string; w: string };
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
		QS: Q[];
		VER: Record<string, Rule>;
		pass: (r: Rule) => number[];
		diff: (a: Rule, b: Rule) => { better: number[]; worse: number[] };
		agree: (mode: string) => number;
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

const src = readFileSync('src/learn3/lessons/ai-046.js', 'utf8');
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
it('測るとは → 評価セット → 基準 → LLM の採点 → くせ → 回帰試験 → 点の読み方 → 続ける → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-046');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'LLM の答えを測るとは'],
		[1, '評価セットとは'],
		[2, '採点の基準とは'],
		[3, 'LLM による採点とは'],
		[5, '回帰試験とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
	expect(say(1)).toMatch(/20〜50 問/); // 一次資料の数
	expect(say(7)).toMatch(/2026 年 11 月末/);
});

it('20 問の採点：版ごとの合格・良くなった問い・悪くなった問いが、文に出る数と合う', () => {
	const { QS, VER, pass, diff, agree } = lesson.calc;
	const v = (n: number) => VER[String(n)] as Rule;
	expect(QS.length).toBe(20);
	for (const k of ['期限', '金額', '例外', '無い'])
		expect(QS.filter((q) => q.k === k).length).toBe(5);
	expect([1, 2, 3, 4].map((n) => pass(v(n)).length)).toEqual([13, 14, 18, 20]);
	expect(diff(v(1), v(2))).toEqual({ better: [3, 6, 7, 8, 15], worse: [11, 12, 13, 14] });
	expect(diff(v(1), v(3)).worse).toEqual([]);
	expect(diff(v(2), v(3))).toEqual({ better: [11, 12, 13, 14], worse: [] });
	expect(say(0)).toMatch(/直す前は 13 問、直した後は 14 問/);
	expect(say(5)).toMatch(/5 問が合格に.*13 問から 14 問.*例外の 4 問.*18 問、悪くなった問いは 0/);
	expect(say(6)).toMatch(/良くなった 4 問/);
	// 人と LLM の採点の一致：あいまい 65% → はっきり 85% → 規程も渡す 95%
	expect(['甲', '乙', '丙'].map(agree)).toEqual([13, 17, 19]);
	expect(say(4)).toMatch(/65%.*85%.*95%/);
	// 75% を 3 回続けて
	expect(Math.round(0.75 ** 3 * 100)).toBe(42);
	expect(say(6)).toMatch(/75%.*42%/);
	expect(say(3)).toMatch(/3 分かけると、20 問で 60 分/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (s: number, e: number, u: number, b: number) =>
		Object.fromEntries(lesson.lab.results({ s, e, u, b }));
	const [p, q] = lesson.lab.preds;
	expect(see(1, 0, 0, 0)['合格']).toBe('14 問（70%）');
	expect(see(1, 0, 0, 0)['悪くなった']).toBe('4 問');
	expect(p?.opts[p.ans]).toMatch(/1 問増える.*4 問/);
	expect(see(1, 1, 0, 0)['合格']).toBe('18 問（90%）');
	expect(see(1, 1, 0, 0)['悪くなった']).toBe('0 問');
	expect(see(1, 1, 0, 0)['配ってよい？']).toBe('配ってよい');
	expect(q?.opts[q.ans]).toContain('配ってよい');
	for (const a of [0, 1])
		for (const b of [0, 1])
			for (const c of [0, 1])
				for (const d of [0, 1])
					for (const v of Object.values(see(a, b, c, d)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：全問を流して悪くなった問いを見つけ、直し、採点と出す条件を決めると、計画の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'diff 1 2')).toContain('まだ');
	expect(run(s, 'fix 例外')).toContain('まだ');
	expect(run(s, 'set')).toMatch(/期限.*金額.*例外.*無い/);
	expect(run(s, 'run 1')).toContain('13 問');
	expect(run(s, 'run 3')).toContain('まだ');
	expect(run(s, 'run 2')).toContain('14 問');
	expect(run(s, 'diff 1 2')).toMatch(/良くなった：5 問.*悪くなった：4 問/);
	expect(run(s, 'look 11')).toMatch(/合格.*不合格/);
	expect(run(s, 'fix 消す')).toMatch(bad);
	expect(run(s, 'fix 手本')).toMatch(bad);
	expect(run(s, 'fix 例外')).toMatch(/正しい.*理由/);
	expect(run(s, 'judge 丙')).toContain('まだ');
	expect(run(s, 'run 3')).toMatch(/18 問.*悪くなった問い：0/);
	expect(run(s, 'judge 甲')).toMatch(bad);
	expect(run(s, 'judge 乙')).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'judge 丙')).toMatch(/正しい.*理由/);
	expect(run(s, 'gate 合計')).toMatch(bad);
	expect(run(s, 'gate 両方')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['評価セット', '採点の基準', 'LLM による採点', '回帰試験', '95%', '18 問', '例'])
		expect(sheet).toContain(w);
	expect(run(s, 'list')).toContain('思い出す');
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'run',
		'run 9',
		'run 4',
		'diff',
		'diff 1 9',
		'diff 2 3',
		'look',
		'look 99',
		'fix',
		'fix 犬',
		'judge',
		'judge 犬',
		'gate',
		'gate 犬',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['評価セット', '採点の基準', 'LLM による採点', '回帰試験']) {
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
		shown.filter((l) =>
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify|Llama|Gemma|EXAONE|Mistral|Meta|Promptfoo|Bedrock/.test(
				l
			)
		)
	).toEqual([]);
});

it('板の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF } = lesson.calc;
	expect(termOf('job', '評価セット')).toBe('set');
	expect(termOf('head', '採点する LLM')).toBe('judge');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	// 左と真ん中の板に付ける名前（nm の 1 つ目と 2 つ目）は、どれも表にある
	const names = [...src.matchAll(/nm: \(i(?:, k)?\) => \[(.*)\],$/gm)].flatMap((m) => {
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
	expect(names.filter((n) => !((n ?? '') in TERM_OF))).toEqual([]);
});
