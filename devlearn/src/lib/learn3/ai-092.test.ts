import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-092（AI 分野の第 71 回：文を分けて数える）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-010.test.ts と同じ）。

type State = { f: Record<string, unknown> };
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
		docs: { t: string; k: string[] }[];
		tf: (w: string, d: number) => number;
		df: (w: string) => number;
		idf: (w: string) => number;
		tfidf: (w: string, d: number) => number;
		total: (w: string) => number;
		search: (q: string[]) => { d: number; s: number }[];
		hot: (w: string) => number[];
		bow: (d: number) => number[];
		grams: (ws: string[], n: number) => string[][];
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

const SRC = 'src/learn3/lessons/ai-092.js';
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

it('分けて数える → 分ける → つなぐ → 数える形 → 点 → 探す → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-092');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'分けて数える',
		'形態素解析',
		'構文解析',
		'n-gram',
		'ワンホット',
		'BoW',
		'TF-IDF',
		'情報検索',
		'まとめ'
	]);
	for (const [i, w] of [
		[1, '形態素解析とは'],
		[2, '構文解析とは'],
		[3, 'n-gram とは'],
		[4, 'ワンホットベクトルとは'],
		[5, 'BoW（Bag-of-Words）とは'],
		[6, 'TF-IDF とは'],
		[7, '情報検索とは']
	] as const)
		expect(say(i)).toContain(w);
});

it('10 件の口コミの数え方と点が、本文の数と合う', () => {
	const { docs, tf, df, idf, tfidf, total } = lesson.calc;
	expect(docs.length).toBe(10);
	// 数える語は、どれも元の文に出てくる（元の形に直した語は、語の頭で確かめる）
	for (const d of docs) for (const k of d.k) expect(d.t).toContain(k.slice(0, 1));
	expect(['靴', '底', 'はがれる', '黒い'].map(df)).toEqual([10, 2, 1, 5]);
	expect(['靴', '底', 'はがれる', '黒い'].map((w) => tf(w, 0))).toEqual([2, 1, 1, 1]);
	expect(['靴', '黒い', '底'].map(total)).toEqual([11, 5, 2]);
	expect(['靴', '底', 'はがれる', '黒い'].map((w) => idf(w).toFixed(2))).toEqual([
		'0.00',
		'0.70',
		'1.00',
		'0.30'
	]);
	const order = ['靴', '底', 'はがれる', '黒い'].sort((a, b) => tfidf(b, 0) - tfidf(a, 0));
	expect(order).toEqual(['はがれる', '底', '黒い', '靴']);
	for (const w of ['11 回', '5 回', '2 回']) expect(say(0)).toContain(w);
	for (const w of ['0.70', '0.30', '1 点']) expect(say(6)).toContain(w);
});

it('ワンホットは 1 か所だけ 1。BoW は、そのワンホットを足した数と同じ', () => {
	const { hot, bow, docs } = lesson.calc;
	expect(hot('底')).toEqual([0, 1, 0, 0]);
	expect(hot('靴')).toEqual([1, 0, 0, 0]);
	docs.forEach((d, i) => {
		const sum = d.k.map(hot).reduce((a, b) => a.map((x, j) => x + (b[j] ?? 0)), [0, 0, 0, 0]);
		expect([...bow(i)]).toEqual([...sum]);
	});
	expect(bow(0)).toEqual([2, 1, 1, 1]);
	expect(bow(3)).toEqual([1, 1, 0, 0]);
});

it('n-gram：4 語の文から、2-gram は 3 つ、3-gram は 2 つ', () => {
	const g = (n: number) =>
		lesson.calc.grams(['値段', 'も', '高く', 'ない'], n).map((x) => x.join('・'));
	expect(g(2)).toEqual(['値段・も', 'も・高く', '高く・ない']);
	expect(g(3)).toEqual(['値段・も・高く', 'も・高く・ない']);
});

it('情報検索：「底」「はがれる」で、1 件目 1.70、4 件目 0.70、残りは 0 点', () => {
	const r = lesson.calc.search(['底', 'はがれる']);
	expect(r.slice(0, 2).map((x) => [x.d, x.s.toFixed(2)])).toEqual([
		[0, '1.70'],
		[3, '0.70']
	]);
	expect(r.slice(2).every((x) => x.s === 0)).toBe(true);
	for (const w of ['1.70', '0.70', '8 件']) expect(say(7)).toContain(w);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (tf: number, n: number, df: number) =>
		Object.fromEntries(lesson.lab.results({ tf, n, df }))['TF-IDF の点'] ?? '';
	expect([see(2, 0, 1), see(2, 0, 10)]).toEqual(['2.00', '0.00']);
	expect(lesson.lab.preds[0]?.opts[lesson.lab.preds[0].ans]).toMatch(/0 点/);
	expect([see(1, 0, 1), see(1, 2, 1)]).toEqual(['1.00', '3.00']);
	expect(lesson.lab.preds[1]?.opts[lesson.lab.preds[1].ans]).toMatch(/3 倍/);
	for (let tf = 0; tf <= 5; tf++)
		for (let n = 0; n <= 2; n++)
			for (let df = 1; df <= 10; df++)
				for (const [, v] of lesson.lab.results({ tf, n, df }))
					expect(v).not.toMatch(/NaN|undefined|Infinity|-/);
});

it('やってみる：分けて、数えて、点を手で計算し、探す語を選ぶと、決め書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'show')).toContain('10 件');
	expect(run(s, 'choose はがれる')).toContain('まだ');
	expect(run(s, 'split 1')).toContain('はがれる');
	expect(run(s, 'df 靴')).toContain('10 件');
	expect(run(s, 'calc 靴 2')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'calc 靴 0')).toContain('正しい');
	expect(run(s, 'df はがれる')).toContain('1 件');
	expect(run(s, 'calc 底 0.7')).toContain('正しい');
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose 靴')).toMatch(/違う.*全部.*次の一手/);
	expect(run(s, 'choose 好き')).toMatch(/違う.*困/);
	expect(run(s, 'choose はがれる')).toContain('正しい');
	expect(run(s, 'sheet')).toContain('先に search');
	expect(run(s, 'search 底 はがれる')).toContain('1.70');
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'分け方',
		'点の付け方',
		'探す語',
		'言いかえ',
		'確かめ方',
		'個人情報',
		'決める人'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of [
		'split 11',
		'df',
		'df 帽子',
		'calc 底',
		'calc 帽子 1',
		'search',
		'search 帽子',
		'choose 帽子',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出す・試す・やってみるで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join()).join();
	for (const w of [
		'形態素解析',
		'構文解析',
		'n-gram',
		'ワンホットベクトル',
		'BoW',
		'TF-IDF',
		'情報検索'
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

it('判定 1 回目の直し：語の単位・切り方・除いた語の返事・IDF の出し方・種類の数を、取り違えさせない', () => {
	const now = (i: number) => lesson.steps[i].now.map((n) => n[2]).join('');
	expect(now(1)).toContain('ここ・で・は・きもの'); // 「ここでは」を 1 語にしない
	expect(now(2)).toMatch(/前の語に付け/); // 「靴の」を、形態素解析の 1 語と思わせない
	expect(now(3)).toContain('たくさんの文'); // 1 つの文から取れる個数と、集めた時の種類を分ける
	expect(now(6)).toMatch(/÷ 出る件数.*何回かけ.*log₁₀.*0\.70/);
	const s = lesson.tr.init();
	run(s, 'df 靴');
	run(s, 'df 底');
	for (const w of ['の', 'が', 'た', 'です'])
		for (const c of [`df ${w}`, `calc ${w} 1`, `choose ${w}`, `search ${w}`])
			expect(run(s, c)).toMatch(/つなぎの語.*除いた/);
	for (const c of ['df はがれ', 'search はがれた'])
		expect(run(s, c)).toContain('元の形「はがれる」');
	expect(run(s, 'df 靴の')).toContain('1 つの語ではない');
	expect(run(s, 'df 青い')).toContain('1 回も出ない');
	expect(run(s, 'search 裏 底')).toMatch(/数えなかった語：裏/);
	// 口コミの文にある字を「1 回も出ない」と言わない
	for (const d of lesson.calc.docs)
		for (let i = 0; i < d.t.length; i++)
			for (let j = i + 1; j <= d.t.length; j++)
				if (!/[\s。]/.test(d.t.slice(i, j)))
					expect(run(s, `df ${d.t.slice(i, j)}`)).not.toContain('1 回も出ない');
});
