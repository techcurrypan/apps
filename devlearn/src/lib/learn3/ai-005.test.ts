import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-005（AI 分野の第 22 回：機械学習の 3 つの型）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-038.test.ts と同じ）。

type State = { f: Record<string, boolean> };
type Pt = [number, number];
type Lesson = {
	id: string;
	steps: {
		short: string;
		aim: string;
		layout: Record<string, number[]>;
		now: [number, string, string][];
		metrics: Record<string, string>;
	}[];
	calc: {
		days: Pt[];
		wrongDays: Pt[];
		fit: (d: Pt[]) => number;
		predict: (d: Pt[], x: number) => number;
		guests: Pt[];
		group: (p: Pt[], k: number) => number[];
		roads: number[];
		point: (steps: number) => number;
		choose: (tried: number, f?: (steps: number) => number) => number;
	};
	lab: { results: (p: Record<string, number>) => [string, string][] };
	tr: {
		init: () => State;
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { t: string; ok: (s: State) => boolean }[];
	};
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[] }[];
};

const SRC = 'src/learn3/lessons/ai-005.js';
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
	Boolean
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${readFileSync(SRC, 'utf8')}\n}`, { ctx });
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

it('3 つの型 → 1 つずつ → 見分け方 → 気をつける所 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-005');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'3 つの型とは',
		'教師あり',
		'教師なし',
		'強化学習',
		'型の見分け方',
		'失敗の出方',
		'まとめ'
	]);
	for (const [i, w] of [
		[1, '教師あり学習'],
		[2, '教師なし学習'],
		[3, '強化学習']
	] as const) {
		expect(lesson.steps[i]?.aim).toMatch(new RegExp(`^${w}とは、`));
		expect(lesson.steps[i]?.now[0]?.[2]).toMatch(new RegExp(`^${w}とは、`));
	}
});

it('教師あり：引く数は「気温 − 売れた数」の平均で、外れの 2 乗の合計が一番小さい', () => {
	const { days, fit, predict, wrongDays } = lesson.calc;
	const b = fit(days);
	const loss = (v: number) => days.reduce((a, [x, y]) => a + (x - v - y) ** 2, 0);
	for (let v = 10; v <= 22; v += 0.5) expect(loss(b)).toBeLessThanOrEqual(loss(v));
	expect([b, predict(days, 26)]).toEqual([16, 10]);
	expect(say(1)).toContain('16');
	expect(say(1)).toContain('10 足');
	expect(predict(wrongDays, 26)).toBe(7.5);
	expect(say(5)).toContain('7.5 足');
});

it('教師なし：近い客どうしが 3 人ずつに分かれ、3 つに分けてもまとまりは出る', () => {
	const { guests, group } = lesson.calc;
	const g = group(guests, 2);
	expect(g).toEqual([0, 0, 0, 1, 1, 1]);
	// 分け終わりの形：どの客も、自分のまとまりの真ん中が一番近い
	for (const k of [2, 3]) {
		const r = group(guests, k);
		expect(new Set(r).size).toBe(k);
		const c = [...Array(k).keys()].map((j) => {
			const m = guests.filter((_, i) => r[i] === j);
			return [0, 1].map((d) => m.reduce((a, p) => a + (p[d] ?? 0), 0) / m.length);
		});
		guests.forEach((p, i) => {
			const far = c.map((q) => Math.hypot(p[0] - (q[0] ?? 0), p[1] - (q[1] ?? 0)));
			expect(far[r[i] ?? 0]).toBe(Math.min(...far));
		});
	}
	expect(say(2)).toContain('3 人ずつ');
});

it('強化学習：試した道の中で点の多い道を選ぶ。点の付け方を変えると、覚える道が変わる', () => {
	const { roads, point, choose } = lesson.calc;
	expect(roads.map(point)).toEqual([2, 4, 6]);
	expect([1, 2, 3].map((n) => choose(n))).toEqual([0, 1, 2]);
	expect(choose(3, (steps) => steps)).toBe(0);
	expect(say(3)).toContain('8 歩');
	expect(say(5)).toContain('道 A');
});

it('試す：渡す量を変えると答えが変わり、同じつまみなら同じ結果', () => {
	const see = (k: number, n: number) => Object.fromEntries(lesson.lab.results({ k, n }));
	expect(see(0, 1)['答え']).toContain('11 足');
	expect(see(0, 4)['答え']).toContain('10 足');
	expect(see(1, 3)['答え']).not.toBe(see(1, 6)['答え']);
	expect(see(2, 2)['答え']).toContain('道 B');
	expect(see(2, 3)['答え']).toContain('道 C');
	expect(see(2, 6)).toEqual(see(2, 6));
});

it('やってみる：6 つの相談を分けると、仕分け表が出て課題が済む。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'ask 1')).toContain('正解');
	expect(run(s, 'put 1 教師なし')).toContain('違う');
	run(s, 'put 1 教師あり', 'put 2 教師なし', 'ask 3', 'put 3 強化');
	run(s, 'put 4 教師あり', 'put 5 教師なし', 'put 6 強化');
	const sheet = run(s, 'sheet');
	for (const w of ['最初に集める物', '確かめ方', '決める人']) expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想.*わけ|わけ.*予想/);
});

it('思い出す：答えの番号は選択肢の中にあり、片寄らない。talk と qa がある（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	for (const q of picks) expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((q) => q.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((q) => q.role === 'talk')).toBe(true);
	expect(lesson.quiz.filter((q) => q.role === 'qa').length).toBeGreaterThanOrEqual(2);
});

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。指標に結果を先に出さない（B-2・B-14・B-20）', () => {
	for (const s of lesson.steps) {
		for (const n of s.now) expect(n[2].length > 70 ? n[2] : '').toBe('');
		expect(s.aim.length).toBeLessThanOrEqual(50);
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
});

it('判定 1 回目の直し：種類を当てる前に、メールの正解つきの見本で学ぶ。探索を否定しない。会社の名前を出さない', () => {
	const now = lesson.steps[1]?.now.map((n) => n[1]) ?? [];
	const learn = now.findIndex((w) => w.includes('メールの見本'));
	expect(learn).toBeGreaterThan(0);
	expect(now[learn + 1]).toContain('種類');
	const src = readFileSync(SRC, 'utf8');
	expect(src).toContain("'見本：メールと係'");
	expect(src).not.toMatch(/試さない道は選べない|試していないので選べない/);
	// 2 回目：「見本」の説明は、気温の見本とメールの見本の両方に合う
	expect(src.match(/sample: \{[^}]*\}/)?.[0]).toMatch(/気温.*メール/);
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(shown.filter((l) => /Google|OpenAI|Microsoft/.test(l))).toEqual([]);
});
