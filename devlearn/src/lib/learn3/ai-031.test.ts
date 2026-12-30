import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-031（AI 分野の第 23 回：データを集めて整える）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-005.test.ts と同じ）。

type State = { f: Record<string, boolean> };
type Row = [number | null, number];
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
		dirty: Row[];
		clean: Row[];
		leather: Row[];
		train: Row[];
		valid: Row[];
		test: Row[];
		orders: Row[];
		border: (d: Row[]) => number;
		byBorder: (d: Row[], b: number) => number;
		byHeart: (d: Row[], learned: Row[]) => number;
		byRefund: (d: Row[], known: boolean) => number;
		voices: string[];
		count: (w: string) => number;
		ann: number[][];
		same: (a: number[], b: number[]) => number;
	};
	lab: { results: (p: Record<string, number>) => [string, string][] };
	tr: {
		init: () => State;
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { t: string; ok: (s: State) => boolean }[];
	};
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[] }[];
};

const SRC = 'src/learn3/lessons/ai-031.js';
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
	Boolean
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

it('質とは → 集める → 印を付ける → 整える → 分ける → 漏れ → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-031');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'データの質',
		'公開データ',
		'コーパス',
		'印を付ける',
		'整える',
		'3 つに分ける',
		'答えの漏れ',
		'まとめ'
	]);
	for (const [i, w] of [
		[1, 'オープンデータセット'],
		[2, 'コーパス'],
		[3, 'アノテーション'],
		[6, 'データリーケージ']
	] as const) {
		expect(lesson.steps[i]?.aim).toMatch(new RegExp(`^${w}とは、`));
		expect(lesson.steps[i]?.now[0]?.[2]).toMatch(new RegExp(`^${w}とは、`));
	}
});

it('質：欠けを 0 と読むと境目がずれて 4 ミリ を外し、整えると当たる', () => {
	const { dirty, clean, border } = lesson.calc;
	expect(border(clean)).toBe(5);
	expect(border(dirty)).toBeCloseTo(11 / 3);
	expect(4 > border(dirty)).toBe(true); // 返品ありと答えて、外れ
	expect(4 > border(clean)).toBe(false); // 返品なしと答えて、当たり
	expect(say(0)).toContain('3.7');
	expect(say(0)).toContain('5 ミリ');
});

it('整える：重なりで割合が変わり、革靴は革靴の見本で境目が変わる', () => {
	const { dirty, clean, leather, border } = lesson.calc;
	const known = dirty.filter((r) => r[0] !== null);
	expect(known.filter((r) => r[1]).length).toBe(2);
	expect(known.length).toBe(3);
	expect(clean.filter((r) => r[1]).length / clean.length).toBe(0.5);
	expect(border(leather)).toBe(3);
	expect(say(4)).toContain('3 件中 2 件');
	expect(say(4)).toContain('革靴');
});

it('コーパスの数えと、2 人の印のそろい', () => {
	const { count, ann, same } = lesson.calc;
	expect([count('小さ'), count('色'), count('痛')]).toEqual([3, 1, 1]);
	expect(say(2)).toContain('3 回');
	expect(same(ann[0] ?? [], ann[1] ?? [])).toBe(3);
	expect(same(ann[0] ?? [], ann[2] ?? [])).toBe(4);
	expect(say(3)).toContain('4 枚中 3 枚');
});

it('分ける：丸暗記は訓練で満点でも、検証で負ける。3 つの組に同じ注文は無い', () => {
	const { train, valid, test, border, byBorder, byHeart } = lesson.calc;
	const b = border(train);
	expect(b).toBe(5);
	expect([byHeart(train, train), byBorder(train, b)]).toEqual([4, 3]);
	expect([byHeart(valid, train), byBorder(valid, b)]).toEqual([1, 2]);
	expect(byBorder(test, b)).toBe(2);
	const all = [...train, ...valid, ...test].map((r) => r[0]);
	expect(new Set(all).size).toBe(all.length);
});

it('漏れ：返金日を使うと試験は満点、本番で落ちる。外すと両方が同じ点', () => {
	const { orders, clean, border, byBorder, byRefund } = lesson.calc;
	expect([byRefund(orders, true), byRefund(orders, false)]).toEqual([4, 2]);
	expect(byBorder(orders, border(clean))).toBe(3);
	for (const w of ['4 件中 2 件', '4 件中 3 件']) expect(say(6)).toContain(w);
});

it('試す：直し方を変えると、境目・割合・本番の点が変わる', () => {
	const see = (k: number, d: number, l: number) =>
		Object.fromEntries(lesson.lab.results({ k, d, l }));
	expect(see(0, 0, 0)['本番の点']).toBe('4 件中 2 件');
	expect(see(1, 1, 0)['本番の点']).toBe('4 件中 3 件');
	expect(see(1, 1, 1)['試験の点']).toBe('4 件中 4 件');
	expect(see(1, 1, 1)['本番の点']).toBe('4 件中 2 件');
	expect(see(1, 0, 0)['返品の割合']).not.toBe(see(1, 1, 0)['返品の割合']);
	expect(see(2, 1, 0)).toEqual(see(2, 1, 0));
});

it('やってみる：4 つの問題を見つけて直し、分けると、点検表が出て課題が済む。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'show')).toContain('返金日');
	expect(run(s, 'fix')).toContain('まだ');
	expect(run(s, 'find 4 重複')).toContain('違う');
	run(s, 'find 4 欠損値', 'find 3 重複', 'find 返金日 漏れ', 'find 種類 偏り');
	expect(run(s, 'split 4 2 2')).toContain('先に');
	run(s, 'fix');
	expect(run(s, 'split 8 0 0')).toContain('違う');
	run(s, 'split 4 2 2');
	const sheet = run(s, 'sheet');
	for (const w of ['集めた所', '使う条件', '印の付け方', '直した物', '分け方', '決める人'])
		expect(sheet).toContain(w);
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

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。指標に結果を先に出さない。会社の名前を出さない', () => {
	for (const s of lesson.steps) {
		for (const n of s.now) {
			expect(n[2].length > 70 ? n[2] : '').toBe('');
			expect(n[1].length > 30 ? n[1] : '').toBe('');
		}
		expect(s.aim.length).toBeLessThanOrEqual(50);
		expect(s.short.length).toBeLessThanOrEqual(8);
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(shown.filter((l) => /Google|OpenAI|Microsoft|scikit/.test(l))).toEqual([]);
});
