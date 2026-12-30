import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-095（AI 分野の第 75 回：言葉の仕事を見分ける）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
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
		over: (c: string[], r: string[]) => { hit: number; p: number; r: number; f: number };
		REVIEWS: [string, string][];
		EN: Record<'ref' | 'near' | 'far' | 'not', string[]>;
		JOBS: { name: string; cands: { w: string[]; ok: boolean }[]; ref: string[] }[];
		scoreOf: (job: number, cand: number) => number;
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

const SRC = 'src/learn3/lessons/ai-095.js';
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

const pct = (x: number) => Math.round(x * 100);

it('4 つの仕事 → 1 つずつ → 作り方 → 測り方 → 見分け方 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-095');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '言葉の仕事とは'],
		[1, '感情分析とは'],
		[2, '機械翻訳とは'],
		[3, '質問応答とは'],
		[4, '文書要約とは'],
		[5, '作り方は'],
		[6, '測り方は'],
		[7, '出てくる物']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/提案/); // 学ぶ理由と到達点を、最初に言う（U-42）
});

it('語の重なり：訳・答え・要約の数が、文に出した数と合う', () => {
	const { over, EN } = lesson.calc;
	expect([over(EN.near, EN.ref).hit, EN.near.length]).toEqual([5, 6]);
	expect(pct(over(EN.near, EN.ref).p)).toBe(83);
	expect(pct(over(EN.far, EN.ref).p)).toBe(50);
	expect(pct(over(EN.not, EN.ref).p)).toBe(86);
	expect(say(2)).toMatch(/6 語.*5 語.*83%/);
	expect(say(6)).toMatch(/50%.*86%/);
	const qa = over(['30', '日'], ['30', '日', 'まで']);
	expect([pct(qa.p), pct(qa.r), pct(qa.f)]).toEqual([100, 67, 80]);
	expect(say(3)).toContain('80%');
	// 同じ語をくり返しても、点は増えない（人の訳にある数まで）
	expect(over(['the', 'the', 'the'], ['the', 'cat']).hit).toBe(1);
});

it('感情分析：10 件の例で、全体は 90%、悪い口コミは 4 件のうち 3 件', () => {
	const R = lesson.calc.REVIEWS;
	expect(R.length).toBe(10);
	expect(R.filter(([a, b]) => a === b).length).toBe(9);
	expect(R.filter(([a]) => a === '悪い').length).toBe(4);
	expect(R.filter(([a, b]) => a === '悪い' && b === '悪い').length).toBe(3);
	expect(say(1)).toMatch(/90%.*4 件のうち 3 件/);
	expect(12 / 20).toBe(0.6);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (j: number, c: number) => Object.fromEntries(lesson.lab.results({ j, c }));
	const [p, q] = lesson.lab.preds;
	expect(see(1, 2)['語の重なり']).toBe('86%');
	expect(see(1, 0)['語の重なり']).toBe('83%');
	expect(see(1, 2)['人が見ると']).toContain('違う');
	expect(p?.opts[p.ans]).toContain('高い');
	expect(see(3, 1)['人が見ると']).toContain('合う');
	expect(see(3, 1)['語の重なり']).toBe('50%');
	expect(q?.opts[q.ans]).toContain('低い');
	for (let j = 0; j < 4; j++)
		for (let c = 0; c < 3; c++)
			for (const v of Object.values(see(j, c))) expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：5 つの依頼を分け、訳を選び、測り方を決めると、仕分け表が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'list')).toMatch(/1.*2.*3.*4.*5/);
	expect(run(s, 'sort 1 文書要約')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'sort 1 感情分析')).toMatch(/正しい.*理由/);
	expect(run(s, 'sort 2 機械翻訳')).toContain('正しい');
	expect(run(s, 'sort 3 質問応答')).toContain('正しい');
	expect(run(s, 'sort 4 文書要約')).toContain('正しい');
	expect(run(s, 'sort 5 感情分析')).toMatch(/半分.*理由.*次の一手/);
	expect(run(s, 'sort 5 感情分析＋機械翻訳')).toMatch(/正しい.*順/);
	expect(run(s, 'pick A')).toContain('まだ');
	expect(run(s, 'score A')).toContain('67%');
	expect(run(s, 'score B')).toContain('80%');
	expect(run(s, 'pick B')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'pick A')).toMatch(/正しい.*理由/);
	expect(run(s, 'measure 1 語の重なり')).toMatch(/違う.*理由/);
	expect(run(s, 'measure 4 合った割合')).toMatch(/違う.*理由/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'measure 1 合った割合')).toContain('正しい');
	expect(run(s, 'measure 4 語の重なり')).toContain('正しい');
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'感情分析',
		'機械翻訳',
		'質問応答',
		'文書要約',
		'測り方',
		'守る事',
		'決める人',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of [
		'sort',
		'sort 9 感情分析',
		'sort 1 犬',
		'sort 1 感情分析＋機械翻訳',
		'score',
		'score C',
		'pick',
		'measure',
		'measure 2 合った割合',
		'measure 3 合った割合',
		'measure 5 語の重なり',
		'measure 1 犬',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'感情分析',
		'機械翻訳',
		'質問応答',
		'文書要約',
		'対訳',
		'抽出型',
		'生成型',
		'BLEU',
		'ROUGE'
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

it('判定 1 回目の直し：頁の中の数・例・札が、互いに食い違わない', () => {
	// 感情分析：初めに数える札は、AI の付けた札（良い 7・悪い 3）
	const ai = (w: string) => lesson.calc.REVIEWS.filter((r) => r[1] === w).length;
	expect([ai('良い'), ai('悪い')]).toEqual([7, 3]);
	expect(src).toContain('急ぐのは、${');
	expect(src).not.toContain("'4 件' : '？'");
	// BLEU・ROUGE は、右の短い文だけを読んでも分かる（B-20・B-31）
	expect(say(6)).toMatch(/AI の訳.*BLEU/);
	expect(say(4)).toMatch(/人の要約.*ROUGE/);
	// F 値：2 つの割合が何を何で割った数かを言う
	expect(say(3)).toMatch(/AI の 2 語.*正解の 3 語.*F 値/);
	// 判定 2 回目：点を付ける答えは、前の動きの「30 日まで」とは別の AI の答えだと断る
	expect(say(3)).toMatch(/別の AI は「30 日」/);
	expect(src).toContain('下：別の AI の答え');
	expect((2 * 2) / (2 + 3)).toBe(0.8);
	// 札は、気持ちの札だけが感情分析
	expect(say(7)).toContain('気持ちの札なら感情分析');
	expect(lesson.steps[7]?.callout[1]).toContain('話題');
	// 試す：決めた札に無い答えは、よい答えとしない
	const see = Object.fromEntries(lesson.lab.results({ j: 0, c: 1 }));
	expect(see['人が見ると']).toContain('決めた札に無い');
	// やってみる：依頼 2 は社内の係が読む訳。仕分け表に、見逃しを残す
	const s = lesson.tr.init();
	const all = [
		...['1 感情分析', '2 機械翻訳', '3 質問応答', '4 文書要約'].map((x) => `sort ${x}`),
		...['sort 5 機械翻訳＋感情分析', 'score A', 'score B', 'pick A'],
		...['measure 1 合った割合', 'measure 4 語の重なり', 'sheet']
	];
	expect(run(s, ...all)).toMatch(/1\. 感情分析[^|]*見逃し.*5\. 機械翻訳[^|]*見逃し/);
	expect(lesson.tr.tasks[3]?.t).not.toContain('客に見せて');
});
