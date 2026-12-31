import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-112（AI 分野の第 102 回：トークンと料金）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-023.test.ts と同じ）。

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
		PRICE: { in: number; out: number; hit: number };
		item: (o?: object) => { inp: number; out: number; inU: number; outU: number; all: number };
		month: (o?: object) => number;
		talk: (n: number) => { inp: number; out: number; month: number };
		WIN: { max: number; rule: number; talk: number; out: number; part: number };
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

const SRC = 'src/learn3/lessons/ai-112.js';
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

it('料金の形 → 数える → 入力と出力 → 考えた分 → 長さの上限 → キャッシュ → 見積もり → ずれ → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-112');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'LLM の料金とは'],
		[1, 'トークンとは'],
		[2, '入力の料金とは'],
		[3, '考えた分の料金とは'],
		[4, 'コンテキストウィンドウとは'],
		[5, 'キャッシュとは'],
		[6, '月額の見積もりとは'],
		[7, 'ずれ']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/会議/); // 学ぶ理由と到達点を、最初に言う（U-42）
});

it('1 件の料金 → 月額：文に出した数が、計算と合う', () => {
	const { PRICE, item, month, talk, WIN } = lesson.calc;
	expect(PRICE.out / PRICE.in).toBe(5);
	expect(PRICE.in / PRICE.hit).toBe(10);
	expect(item()).toEqual({ inp: 3000, out: 1000, inU: 900000, outU: 1500000, all: 2400000 });
	expect(month()).toBe(36000);
	expect(say(0)).toMatch(
		/3,000 トークン.*0.9 円.*1,000 トークン.*1.5 円.*2.4 円.*15,000 件.*36,000 円/
	);
	expect(item({ think: 0 }).outU).toBe(450000);
	expect(say(2)).toMatch(/300 円.*1,500 円.*0.9 円.*0.45 円/);
	expect(say(3)).toMatch(/0.45 円.*700.*1.5 円/);
	expect(month({ cache: 1 })).toBe(25875);
	expect(month({ cache: 1, think: 350 })).toBe(18000);
	expect(say(5)).toMatch(/0.75 円.*0.075 円/);
	expect(say(6)).toMatch(/36,000 円.*25,875 円.*18,000 円/);
	expect(talk(1).month).toBe(36000);
	expect(talk(3)).toEqual({ inp: 11400, out: 3000, month: 118800 });
	expect(say(7)).toMatch(/46,800 円.*72,000 円.*118,800 円/);
	// 長さの上限：考えと答えの分も入れると、はみ出す
	expect(WIN.rule + WIN.talk).toBeLessThanOrEqual(WIN.max);
	expect(WIN.rule + WIN.talk + WIN.out).toBeGreaterThan(WIN.max);
	expect(WIN.part + WIN.talk + WIN.out).toBeLessThanOrEqual(WIN.max);
	expect(say(4)).toMatch(/16 万.*22 万/);
	// 公式の頁から取った数には、いつの物かを付ける（B-33）
	expect(say(1)).toMatch(/2026 年.*3 割/);
	expect(say(7)).toMatch(/2027 年 1 月/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (think: number, ans: number, cache: number) =>
		Object.fromEntries(lesson.lab.results({ think, ans, cache }));
	expect(see(700, 300, 0)['1 か月']).toBe('36,000 円');
	expect(see(0, 300, 0)['1 か月']).toBe('20,250 円');
	expect(see(700, 300, 1)['1 か月']).toBe('25,875 円');
	expect(see(700, 300, 1)['出力（1 件）']).toBe(see(700, 300, 0)['出力（1 件）']);
	const [p, q] = lesson.lab.preds;
	expect(p?.opts[p.ans]).toContain('20,250');
	expect(q?.opts[q.ans]).toBe('入力の料金だけ');
	for (let k = 0; k <= 1400; k += 350)
		for (let a = 100; a <= 700; a += 200)
			for (const c of [0, 1])
				for (const v of Object.values(see(k, a, c)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：数えて、入力と出力に分け、月額を出し、減らす手を選ぶと、見積書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'side 1 入力')).toContain('まだ');
	expect(run(s, 'count 1')).toContain('2,500');
	for (const i of [2, 3, 4]) run(s, `count ${i}`);
	expect(run(s, 'side 3 入力')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'month 36000')).toContain('まだ');
	for (const c of ['side 1 入力', 'side 2 入力', 'side 3 出力', 'side 4 出力'])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	expect(run(s, 'fit 1 入る')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'fit 1 入らない')).toMatch(/正しい.*22 万/);
	expect(run(s, 'fit 2 入る')).toMatch(/正しい.*17 万/);
	for (const [v, w] of [
		[20250, '考えた分'],
		[1200, '30 日'],
		[18000, '出力の単価'],
		[99, '違う']
	])
		expect(run(s, `month ${v}`)).toMatch(new RegExp(`違う.*${w === '違う' ? '' : w}.*次の一手`));
	expect(run(s, 'cut A')).toContain('まだ');
	expect(run(s, 'month 36,000')).toMatch(/正しい.*36,000 円/);
	expect(run(s, 'cut C')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'cut D')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'cut A')).toMatch(/正しい.*25,875 円/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'cut B')).toMatch(/正しい.*18,000 円/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'前提',
		'単価',
		'確かめた日',
		'36,000 円',
		'18,000 円',
		'長さの上限',
		'ずれ',
		'上限の額',
		'測り直し',
		'決める人',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of [
		'count',
		'count 9',
		'side',
		'side 9 入力',
		'side 1 犬',
		'fit',
		'fit 9 入る',
		'month',
		'month 0',
		'month abc',
		'cut',
		'cut Z',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['トークン', 'コンテキストウィンドウ', '入力', '出力', '考えた分', 'キャッシュ'])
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
	expect(
		shown.filter((l) => /Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT/.test(l))
	).toEqual([]);
});

it('判定 1 回目の直し：見積書は 1 つの仕事の数でそろえ、計算は LLM にさせない', () => {
	const s = lesson.tr.init();
	expect(run(s, 'count 1')).toContain('数えた平均');
	for (const c of ['count 3', 'count 4']) expect(run(s, c)).toContain('返ってきた記録');
	run(s, 'count 2', 'side 1 入力', 'side 2 入力', 'side 3 出力');
	expect(run(s, 'side 4 出力')).toContain('別の仕事');
	run(s, 'fit 1 入らない', 'fit 2 入る', 'month 36000');
	expect(run(s, 'list')).toContain('1 つも渡さない');
	run(s, 'cut A', 'cut B');
	const sheet = run(s, 'sheet');
	expect(sheet).toMatch(/長さの上限：1 件は 4,000 トークン/);
	expect(sheet).not.toMatch(/17 万|22 万/);
	// 件数と単価から月額を出すのは、人の計算（ステップ 7・8 に LLM を置かない）
	for (const i of [6, 7])
		expect(Object.keys(lesson.steps[i]?.layout ?? {})).toEqual(['doc', 'unit', 'nxt']);
	// 3 倍になるわけは 3 回答えるから。渡し直しは、その上に足される分
	expect(lesson.calc.month() * 3).toBe(108000);
	expect(say(7)).toMatch(/3 回答えると、3 倍の 108,000 円.*渡し直す.*118,800 円/);
});
