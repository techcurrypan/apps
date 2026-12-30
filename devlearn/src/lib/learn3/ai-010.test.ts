import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-010（AI 分野の第 35 回：分ける AI を評価する）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-063.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Box = { tp: number; fn: number; fp: number; tn: number };
type Rates = { acc: number; pre: number | null; rec: number; f: number };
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
		shoes: [number, number][];
		count: (cut: number) => Box;
		rates: (m: Box) => Rates;
		loss: (m: Box, miss: number, alarm: number) => number;
		never: number;
		auc: number;
		roc: [number, number][];
		micro: number;
		macro: number;
		best: (miss: number, alarm: number) => number[];
		ran: (v: number[]) => string;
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
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[] }[];
};

const SRC = 'src/learn3/lessons/ai-010.js';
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

it('評価とは → 4 つの箱 → 割合 → 境目 → 境目に左右されない比べ方 → 種類が多い時 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-010');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'評価とは',
		'混同行列',
		'見逃しと誤報',
		'2 つの割合',
		'F 値',
		'境目',
		'ROC・AUC',
		'2 つの平均',
		'まとめ'
	]);
	for (const [i, ws] of [
		[0, ['評価とは', '正解率とは']],
		[1, ['混同行列とは', '真陽性', '真陰性']],
		[2, ['偽陰性とは', '偽陽性とは']],
		[3, ['適合率とは', '再現率とは']],
		[4, ['F 値とは']],
		[5, ['境目とは']],
		[6, ['ROC 曲線とは', 'AUC とは']],
		[7, ['マイクロ平均とは', 'マクロ平均とは']]
	] as const)
		for (const w of ws) expect(say(i)).toContain(w);
});

it('20 足（傷あり 4・傷なし 16）の数え方が、本文の数と合う', () => {
	const { shoes, count, rates, never } = lesson.calc;
	expect([shoes.length, shoes.filter((s) => s[1]).length]).toEqual([20, 4]);
	expect(count(50)).toEqual({ tp: 3, fn: 1, fp: 2, tn: 14 });
	expect(count(80)).toEqual({ tp: 2, fn: 2, fp: 0, tn: 16 });
	expect(count(30)).toEqual({ tp: 4, fn: 0, fp: 5, tn: 11 });
	const r = rates(count(50));
	expect([r.acc, r.pre, r.rec]).toEqual([0.85, 0.6, 0.75]);
	expect(r.f).toBeCloseTo((2 * 0.6 * 0.75) / (0.6 + 0.75));
	expect(rates(count(never))).toEqual({ acc: 0.8, pre: null, rec: 0, f: 0 });
	expect(rates(count(0)).pre).toBe(0.2);
	expect(rates(count(0)).f).toBeCloseTo(1 / 3);
	for (const [i, w] of [
		[0, ['85%', '80%']],
		[1, ['3 足', '14 足', '1 足', '2 足']],
		[3, ['60%', '75%', '20%', '100%']],
		[4, ['67%', '33%', '60%']]
	] as const)
		for (const x of w) expect(say(i)).toContain(x);
});

it('境目：上げると誤報が、下げると見逃しが減る。損の合計が一番小さいのは 30', () => {
	const { count, loss, best } = lesson.calc;
	for (let c = 5; c <= 100; c += 5) {
		expect(count(c).fp).toBeLessThanOrEqual(count(c - 5).fp);
		expect(count(c).fn).toBeGreaterThanOrEqual(count(c - 5).fn);
	}
	expect([80, 50, 30].map((c) => loss(count(c), 5000, 300))).toEqual([10000, 5600, 1500]);
	expect(best(5000, 300)).toEqual([30]);
	for (const w of ['5,000 円', '300 円', '1,500 円']) expect(say(5)).toContain(w);
});

it('ROC は左下から右上へ進み、線の下の広さと、組で数えた AUC が同じ', () => {
	const { roc, auc } = lesson.calc;
	expect(roc[0]).toEqual([0, 0]);
	expect(roc.at(-1)).toEqual([1, 1]);
	let area = 0;
	for (let i = 1; i < roc.length; i++) {
		const [a, b] = [roc[i - 1] ?? [0, 0], roc[i] ?? [0, 0]];
		expect(b[0] >= a[0] && b[1] >= a[1]).toBe(true);
		area += ((b[0] - a[0]) * (a[1] + b[1])) / 2;
	}
	expect(area).toBeCloseTo(auc);
	expect(auc).toBe(58 / 64);
	for (const w of ['64 組', '58 組', '0.91', '0.5', '1.0']) expect(say(6)).toContain(w);
});

it('マイクロ平均 75%・マクロ平均 50%', () => {
	expect(lesson.calc.micro).toBe(0.75);
	expect(lesson.calc.macro).toBeCloseTo(0.5);
	for (const w of ['75%', '50%']) expect(say(7)).toContain(w);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (cut: number, miss = 5000, alarm = 300) =>
		Object.fromEntries(lesson.lab.results({ cut, miss, alarm }));
	expect([see(50)['見逃し'], see(30)['見逃し']]).toEqual(['1 足', '0 足']);
	expect([see(50)['誤報'], see(30)['誤報']]).toEqual(['2 足', '5 足']);
	expect(lesson.lab.preds[0]?.opts[lesson.lab.preds[0].ans]).toMatch(/見逃しは減り、誤報は増える/);
	expect(lesson.calc.best(1000, 3000)).toContain(80);
	expect(lesson.lab.preds[1]?.opts[lesson.lab.preds[1].ans]).toBe('80');
	for (let cut = 0; cut <= 100; cut += 5)
		for (const [, v] of lesson.lab.results({ cut, miss: 1000, alarm: 3000 }))
			expect(v).not.toMatch(/NaN|undefined|null|Infinity/);
	expect(see(100)['適合率']).toBe('計算できない');
});

it('やってみる：境目を比べ、割合を手で計算し、頼みに合う線を選ぶと、評価表が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'show')).toContain('傷あり');
	expect(run(s, 'choose 30')).toContain('まだ');
	expect(run(s, 'calc 適合率 60')).toContain('先に cut');
	expect(run(s, 'cut 50')).toContain('見逃し 1 足');
	expect(run(s, 'calc 適合率 75')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'calc 適合率 60')).toContain('正しい');
	expect(run(s, 'calc 再現率 75')).toContain('正しい');
	expect(run(s, 'cut 30')).toContain('見逃し 0 足');
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose 50')).toMatch(/違う.*見逃し.*次の一手/);
	expect(run(s, 'choose 25')).toMatch(/違う.*10 足.*次の一手/);
	expect(run(s, 'choose 30')).toContain('正しい');
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'陽性',
		'混同行列',
		'合格の線',
		'境目',
		'試験データ',
		'見直す時',
		'決める人'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of ['cut 200', 'cut', 'calc F値 1', 'foo', 'help', 'reset'])
		expect(run(s, c)).not.toMatch(/NaN|undefined/);
});

it('教える言葉は、思い出す・試す・やってみるで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join()).join();
	for (const w of [
		'正解率',
		'混同行列',
		'真陽性',
		'真陰性',
		'偽陽性',
		'偽陰性',
		'適合率',
		'再現率',
		'F 値',
		'調和平均',
		'境目',
		'しきい値',
		'偽陽性率',
		'ROC 曲線',
		'AUC',
		'マイクロ平均',
		'マクロ平均'
	])
		expect(asked).toContain(w);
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
		expect(s.aim.length).toBeLessThanOrEqual(50);
		expect(s.short.length).toBeLessThanOrEqual(8);
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(shown.filter((l) => /Google|OpenAI|Microsoft|scikit/.test(l))).toEqual([]);
});

it('判定 1 回目の直し：一番小さい境目は、離れた所を「〜」でつながない（つまみの 300 通り）', () => {
	const { best, ran } = lesson.calc;
	expect(ran(best(1000, 1000))).toBe('60・75〜80');
	expect(ran(best(2000, 500))).toBe('30・60');
	for (let miss = 1000; miss <= 10000; miss += 1000)
		for (let alarm = 100; alarm <= 3000; alarm += 100) {
			const v = best(miss, alarm);
			const back = ran(v)
				.split('・')
				.flatMap((x) => {
					const [a = 0, b = a] = x.split('〜').map(Number);
					return Array.from({ length: (b - a) / 5 + 1 }, (_, i) => a + i * 5);
				});
			expect(back).toEqual([...v]);
		}
});

it('判定 1 回目の直し：適合率は「あり」の答えの正しさと言い、板は真陽性と書く。境目の数は 50 と比べたと断る', () => {
	expect(src).not.toMatch(/[＝：、]\s?答えの正しさ/);
	expect(lesson.steps[3]?.aim).toContain('「あり」');
	expect(say(5).match(/50 (から|の時と比べて)/g)?.length).toBeGreaterThanOrEqual(2);
	expect(src).toContain("'境目を 50 から 30 に'");
});
