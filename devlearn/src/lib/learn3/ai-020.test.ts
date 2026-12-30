import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-020（AI 分野の第 59 回：Transformer）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-093.test.ts と同じ）。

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
		words: string[];
		dots: (w: string) => number[];
		divd: (w: string, o?: { mask?: boolean; raw?: boolean }) => (number | null)[];
		wts: (w: string, o?: { mask?: boolean; raw?: boolean }) => number[];
		mix: () => number[];
		h2: () => number[];
		pe: (p: number) => number[];
		dog: (p: number) => number[];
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

const SRC = 'src/learn3/lessons/ai-020.js';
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

const f2 = (v: number[]) => v.map((x) => x.toFixed(2));

it('どんな網か → 見くらべる → 3 つの役 → 重みの計算 → 並べる・隠す・位置 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-020');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'Transformer とは'],
		[1, 'Self-Attention（自己注意）とは'],
		[2, 'クエリとは'],
		[2, 'キーとは'],
		[3, 'バリューとは'],
		[4, 'Scaled Dot-Product Attention とは'],
		[5, 'Multi-Head Attention とは'],
		[6, 'Masked Attention とは'],
		[7, '位置エンコーディングとは']
	] as const)
		expect(say(i)).toContain(w);
});

it('「それ」から見た点・割った点・重み・混ぜた中身が、文に出した数と合う', () => {
	const { dots, divd, wts, mix } = lesson.calc;
	expect([...dots('それ')]).toEqual([2, 6, 0, 2]);
	expect([...divd('それ')]).toEqual([1, 3, 0, 1]);
	expect(f2(wts('それ'))).toEqual(['0.10', '0.76', '0.04', '0.10']);
	expect(f2(wts('それ', { raw: true }))[1]).toBe('0.96');
	expect(mix().map((x) => x.toFixed(1))).toEqual(['1.9', '8.0']);
	// 画面に出した 2 桁の重みを足しても、ちょうど 1.00 になる
	expect(
		f2(wts('それ'))
			.reduce((a, b) => a + Number(b), 0)
			.toFixed(2)
	).toBe('1.00');
	expect(say(2)).toMatch(/2×2 ＋ 1×1 ＋ 0×0 ＋ 1×1 ＝ 6/);
	expect(say(3)).toMatch(/（0\.0、7\.6）.*（1\.9、0\.4）.*（1\.9、8\.0）/);
	expect(say(4)).toMatch(/0\.96.*0\.76/);
});

it('2 つ目のヘッドは「破れた」を、先を隠した「箱」は靴と箱だけを見る', () => {
	const { h2, wts, words } = lesson.calc;
	expect(f2(h2())).toEqual(['0.04', '0.10', '0.76', '0.10']);
	expect(f2(wts('箱')).slice(0, 3)).toEqual(['0.30', '0.30', '0.30']);
	expect(f2(wts('箱', { mask: true }))).toEqual(['0.50', '0.50', '0.00', '0.00']);
	for (const [i, w] of words.entries())
		for (const [j, v] of wts(w, { mask: true }).entries()) expect(v > 0).toBe(j <= i);
});

it('位置の印：論文の式（数が 2 つの時）で、同じ犬でも番目で違う並びになる', () => {
	const { pe, dog } = lesson.calc;
	expect(f2(pe(0))).toEqual(['0.00', '1.00']);
	expect(f2(pe(1))).toEqual(['0.84', '0.54']);
	expect([f2(dog(0)), f2(dog(1))]).toEqual([
		['2.00', '2.00'],
		['2.84', '1.54']
	]);
	expect(say(7)).toContain('（2.84、1.54）');
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (w: number, d: number, m: number) =>
		Object.fromEntries(lesson.lab.results({ w, d, m }));
	const [p, q] = lesson.lab.preds;
	expect(see(3, 1, 0)['一番見る語']).toBe('箱');
	expect(Number(see(3, 0, 0)['その重み'])).toBeGreaterThan(0.76);
	expect(p?.opts[p.ans]).toContain('大きく');
	expect(see(1, 1, 1)['一番見る語']).toBe('靴・箱');
	expect(q?.opts[q.ans]).toBe('0');
	for (let w = 0; w < 4; w++)
		for (const d of [0, 1])
			for (const m of [0, 1]) {
				expect(see(w, d, m)['重みの合計']).toBe('1.00');
				for (const v of Object.values(see(w, d, m)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
			}
});

it('やってみる：点・重み・隠す・組の数を確かめ、渡し方を選ぶと、提案書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('先に weight');
	expect(run(s, 'choose 章ごと')).toContain('まだ');
	expect(run(s, 'show')).toContain('クエリ 2 1 0 1');
	expect(run(s, 'dot それ 箱')).toMatch(/＝ 6 点.*一番高い/);
	expect(run(s, 'dot それ 靴')).toMatch(/＝ 2 点.*一番は 箱 の 6 点/);
	expect(run(s, 'dot それ 破れた')).toMatch(/＝ 0 点.*持っていない/);
	expect(run(s, 'weight それ')).toMatch(/箱 0\.76.*2・6・0・2.*1・3・0・1/);
	expect(run(s, 'mask 箱')).toMatch(/靴 0\.50.*破れた 0\.00.*隠す前/);
	expect(run(s, 'mask それ')).toContain('変わらない');
	expect(run(s, 'cost 1000')).toContain('100 万組');
	expect(run(s, 'cost 2000')).toContain('400 万組');
	expect(run(s, 'choose 全部')).toMatch(/4 億組.*理由.*次の一手/);
	expect(run(s, 'choose はじめだけ')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose 章ごと')).toMatch(/4000 万組.*10 分の 1.*章をまたぐ/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'選ぶ物',
		'わけ',
		'本物の AI の成績ではない',
		'長い規約',
		'できない事',
		'気を付ける事',
		'確かめ方',
		'決める人'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想|手で計算/);
	for (const a of lesson.calc.words)
		for (const c of [`weight ${a}`, `mask ${a}`, ...lesson.calc.words.map((b) => `dot ${a} ${b}`)])
			expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	for (const c of [
		'dot',
		'dot 犬 箱',
		'weight',
		'weight 犬',
		'mask',
		'cost',
		'cost 0',
		'cost 999999',
		'cost 3',
		'choose',
		'choose 犬',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('判定 1 回目の直し：網・割る数・隠す・例の数の断りが、見える文にある', () => {
	expect(say(0)).toContain('網（計算をつないだ仕組み）');
	expect(src).not.toMatch(/語の数の並び|数十個より|語の並びと同じ個数/);
	expect(say(2)).toContain('手で決めた例');
	expect(say(4)).toMatch(/1 つのクエリは、4 つの数の並び.*語の数で割るのでは、ありません/);
	expect(say(6)).not.toContain('仕事の AI では、隠しません');
	expect(lesson.quiz.at(-1)?.opts?.[0]).toContain('網の形で決まります');
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'Transformer',
		'Self-Attention',
		'クエリ',
		'キー',
		'バリュー',
		'Scaled Dot-Product Attention',
		'Multi-Head Attention',
		'Masked Attention',
		'位置エンコーディング'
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
