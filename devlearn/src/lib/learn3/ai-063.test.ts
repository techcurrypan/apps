import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-063（AI 分野の第 24 回：距離と近さ）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-031.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type P2 = [number, number];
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
		now: P2;
		cust: Record<string, P2>;
		lp: (a: P2, b: P2, k: number) => number;
		cos: (a: P2, b: P2) => number;
		nearest: (w: number, q: P2) => string[];
		days: P2[];
		dayD: P2;
		dayE: P2;
		mid: (d: P2[]) => P2;
		mahal: (d: P2[], q: P2) => number;
		votes: (k: number, q?: P2) => { run: number; lea: number; ans: string };
		search: (q: P2, exact: boolean) => { n: number; d: number; who: number[] };
		newT: P2;
		past: number[][];
		dims: number[];
		curse: number[];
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

const SRC = 'src/learn3/lessons/ai-063.js';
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
	Infinity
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

it('距離とは → 測り方 4 つ → 近い物で当てる → 速く探す → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-063');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'近さ',
		'ユークリッド',
		'マンハッタン',
		'コサイン',
		'マハラノビス',
		'k 近傍法',
		'速く探す',
		'次元の呪い',
		'まとめ'
	]);
	for (const [i, w] of [
		[1, 'ユークリッド距離'],
		[2, 'マンハッタン距離'],
		[3, 'コサイン類似度'],
		[4, 'マハラノビス距離'],
		[5, 'k 近傍法'],
		[7, '次元の呪い']
	] as const) {
		expect(lesson.steps[i]?.aim).toMatch(new RegExp(`^${w}とは、`));
		expect(lesson.steps[i]?.now[0]?.[2]).toMatch(new RegExp(`^${w}とは、`));
	}
	for (const w of ['Lp 距離とは', '次元']) expect(say(2) + say(7)).toContain(w);
	for (const w of ['kd-tree とは', '近似最近傍とは']) expect(say(6)).toContain(w);
});

it('測り方で、一番近い客が A・C・B と替わる（目次の「3 つの距離」）', () => {
	const { now, cust, lp, cos, nearest } = lesson.calc;
	const { A, B, C } = cust as Record<'A' | 'B' | 'C', P2>;
	expect(lp(now, A, 2)).toBeCloseTo(Math.sqrt(18));
	expect([lp(now, C, 2), lp(now, A, 1), lp(now, C, 1)]).toEqual([5, 6, 5]);
	expect(lp(now, B, 2)).toBeCloseTo(Math.sqrt(80));
	expect(cos(now, B)).toBeCloseTo(1);
	expect([cos(now, A).toFixed(2), cos(now, C).toFixed(2)]).toEqual(['0.99', '0.97']);
	expect([0, 1, 2, 3].map((w) => nearest(w, now).join())).toEqual(['A', 'C', 'A', 'B']);
	expect(say(1)).toContain('4.2');
	expect(say(2)).toContain('C が一番近い');
	expect(say(3)).toContain('1.00');
});

it('マハラノビス：中心から遠い D は小さく、近い E は大きい', () => {
	const { days, dayD, dayE, mid, mahal, lp } = lesson.calc;
	expect(mid(days)).toEqual([4.5, 4.5]);
	expect(lp(mid(days), dayD, 2)).toBeGreaterThan(lp(mid(days), dayE, 2));
	expect([mahal(days, dayD).toFixed(1), mahal(days, dayE).toFixed(1)]).toEqual(['1.6', '4.6']);
	for (const w of ['4.9', '1.6', '2.9', '4.6', '4 件']) expect(say(4)).toContain(w);
	expect(dayE[0] - dayE[1]).toBe(4); // 送り忘れの件数
});

it('k 近傍法：k が 1・3・8 で、答えが革靴・運動靴・革靴になる', () => {
	const { votes } = lesson.calc;
	expect([1, 3, 8].map((k) => votes(k))).toEqual([
		{ run: 0, lea: 1, ans: '革靴' },
		{ run: 2, lea: 1, ans: '運動靴' },
		{ run: 3, lea: 5, ans: '革靴' }
	]);
	expect(votes(8, [2, 1]).ans).toBe('革靴'); // どの客でも同じ
	expect(say(5)).toContain('検証データ');
});

it('速く探す：kd-tree は 4 回で一番近い人、近似は 2 回で逃す。kd-tree の答えは、どこでも全員と比べた答えと同じ', () => {
	const { search, newT, past, lp } = lesson.calc;
	const all = (q: P2) => Math.min(...past.map((r) => lp([r[0] ?? 0, r[1] ?? 0], q, 2)));
	const ex = search(newT, true);
	const near = search(newT, false);
	expect([ex.n, near.n]).toEqual([4, 2]);
	expect(ex.d).toBeCloseTo(all(newT));
	expect(near.d).toBeGreaterThan(ex.d);
	for (let x = 0; x <= 13; x++)
		for (let y = 0; y <= 7; y++) expect(search([x, y], true).d).toBeCloseTo(all([x, y]));
});

it('次元の呪い：項目が増えるほど、近い人と遠い人の差が無くなる', () => {
	const { dims, curse } = lesson.calc;
	expect(dims).toEqual([2, 10, 100, 1000]);
	expect(curse).toEqual([10, 30, 80, 90]);
	for (const w of ['10%', '80%', '90%', '40 人']) expect(say(7)).toContain(w);
});

it('試す：予想の答えが、動かした結果と合う', () => {
	const see = (w: number) =>
		Object.fromEntries(lesson.lab.results({ w, x: 4, y: 2 }))['一番近い客'] ?? '';
	expect([0, 1, 2, 3].map(see)).toEqual(['A', 'C', 'A', 'B']);
	expect(lesson.lab.preds.map((p) => (p.opts[p.ans] ?? '')[0])).toEqual([see(1), see(3)]);
	for (let w = 0; w < 4; w++)
		for (let x = 1; x <= 12; x++)
			for (let y = 0; y <= 7; y++)
				for (const [, v] of lesson.lab.results({ w, x, y })) expect(v).not.toMatch(/NaN|undefined/);
});

it('やってみる：測り方を比べて選び、k を試すと、決め書が出て課題が済む。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'show')).toContain('運動靴');
	expect(run(s, 'choose コサイン')).toContain('まだ');
	expect(run(s, 'near ユークリッド')).toContain('近い客は A');
	expect(run(s, 'near マンハッタン距離')).toContain('近い客は C');
	expect(run(s, 'near コサイン類似度')).toContain('似た客は B');
	expect(run(s, 'choose ユークリッド')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose コサイン')).toContain('正しい');
	expect(run(s, 'sheet')).toContain('先に knn');
	expect(run(s, 'knn 9')).toContain('違う');
	expect(run(s, 'knn 1')).toContain('革靴');
	expect(run(s, 'knn 3')).toContain('次に買うのは、運動靴');
	const sheet = run(s, 'sheet');
	for (const w of ['目的', '並べる数', '測り方', 'k の決め方', '探し方', '確かめ方', '決める人'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
});

it('教える言葉は、思い出す・試す・やってみるで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join()).join();
	for (const w of [
		'ユークリッド距離',
		'マンハッタン距離',
		'コサイン類似度',
		'マハラノビス距離',
		'k 近傍法',
		'近似最近傍',
		'次元の呪い',
		'kd-tree',
		'Lp 距離'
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

it('判定 1 回目の直し：試すの数が同じに見えるのに、片方だけを「一番近い」と言わない。1.00 は、向きが同じ時だけ', () => {
	for (let w = 0; w < 4; w++)
		for (let x = 1; x <= 12; x++)
			for (let y = 0; y <= 7; y++) {
				const r = lesson.lab.results({ w, x, y });
				const near = lesson.calc.nearest(w, [x, y]);
				const shown = Object.fromEntries(r.slice(1, 4).map(([k, v]) => [k[0], v]));
				const best = shown[near[0] ?? ''];
				for (const k of ['A', 'B', 'C']) expect(shown[k] === best).toBe(near.includes(k));
				if (w === 3)
					for (const [k, c] of Object.entries(lesson.calc.cust))
						if (Number(shown[k]) === 1) expect(lesson.calc.cos([x, y], c)).toBeCloseTo(1, 9);
			}
});

it('判定 1 回目の直し：同点の k は、図にも「同点」と残す', () => {
	const s = lesson.tr.init() as State & { k: Record<string, string> };
	expect(run(s, 'knn 2')).toContain('同点');
	expect(s.k[2]).toBe('同点');
});

it('判定 1 回目の直し：平方根の意味を言う。幅をそろえるのは、単位が混ざる時だけ・測り方を選んだ後', () => {
	expect(lesson.steps[1]?.callout[1]).toContain('2 回かけると');
	const o = lesson.quiz.find((q) => q.k === 'order' && !q.role) as unknown as { items: string[] };
	const i = o.items.findIndex((x) => x.includes('測り方'));
	const j = o.items.findIndex((x) => x.includes('単位'));
	expect(i).toBeGreaterThan(-1);
	expect(j).toBe(i + 1);
});
