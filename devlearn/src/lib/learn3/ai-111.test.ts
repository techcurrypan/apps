import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-111（AI 分野の第 97 回：LLM が役立つようになるまで）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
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
		PEOPLE: { name: string; v: [number, number][] }[];
		score: (who: number) => number[];
		share: (who: number, k: number) => number[];
		BILL: { each: number; n: number; off: number; ship: number };
		bill: () => { sum: number; cut: number; all: number; skip: number };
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

const SRC = 'src/learn3/lessons/ai-111.js';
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

it('3 つの段の全体 → 1 段ずつ → 考えるモデル → 見分け方 → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-111');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '役立つ LLM とは'],
		[1, '事前学習とは'],
		[2, '指示チューニングとは'],
		[3, '報酬モデルとは'],
		[4, 'RLHF とは'],
		[5, '推論モデルとは'],
		[6, '答え方'],
		[7, '正しい答え']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/提案/); // 学ぶ理由と到達点を、最初に言う（U-42）
});

it('好みの票 → 点 → 出る割合：文に出した数が、計算と合う', () => {
	const { PEOPLE, score, share } = lesson.calc;
	for (const p of PEOPLE) for (const [a, b] of p.v) expect(a + b).toBe(10);
	expect(score(0)).toEqual([85, 40, 25]);
	for (let w = 0; w < 3; w++) for (const x of score(w)) expect(Number.isInteger(x)).toBe(true);
	expect(PEOPLE[0]?.v[0]).toEqual([8, 2]);
	expect(say(3)).toMatch(/10 人中 8 人.*20 回のうち 17 回.*85 点.*40 点/);
	expect(share(0, 0)).toEqual([30, 40, 30]);
	expect(share(0, 4)).toEqual([76, 17, 7]);
	expect(share(0, 12)[0]).toBe(99);
	expect(say(4)).toMatch(/85 点.*30%.*76%.*99%/);
	expect(share(2, 4)).toEqual([21, 9, 70]);
	expect(say(7)).toMatch(/30% から 70%/);
	for (let w = 0; w < 3; w++)
		for (let k = 0; k <= 12; k++) expect(share(w, k).reduce((a, b) => a + b)).toBe(100);
});

it('代金の問い：手順どおりなら 5,900 円、割引を忘れると 6,500 円', () => {
	expect(lesson.calc.bill()).toEqual({ sum: 6000, cut: 5400, all: 5900, skip: 6500 });
	expect(say(5)).toMatch(/6,500 円.*6,000 円.*5,400 円.*5,900 円/);
	// 研究の数には、いつの物かを付ける（B-33）
	expect(say(5)).toMatch(/2025 年.*16%.*78%/);
	expect(say(7)).toMatch(/2022 年.*41% から 21%/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (who: number, k: number) => Object.fromEntries(lesson.lab.results({ who, k }));
	const [p, q] = lesson.lab.preds;
	expect(see(0, 0)['案内つき（30 日）']).toBe('30%');
	expect(see(0, 4)['案内つき（30 日）']).toBe('76%');
	expect(p?.opts[p.ans]).toContain('上がる');
	expect(see(2, 4)['長い（60 日。誤り）']).toBe('70%');
	expect(q?.opts[q.ans]).toContain('長い');
	for (let w = 0; w < 3; w++)
		for (let k = 0; k <= 12; k += 2)
			for (const v of Object.values(see(w, k))) expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：4 つのモデルの段を当て、好みを選び、仕事に割り当てると、選定書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'guess A 指示まで')).toContain('まだ');
	expect(run(s, 'ask A')).toContain('返せます');
	expect(run(s, 'ask B')).toContain('箱も返したい');
	expect(run(s, 'ask C')).toContain('5,900');
	expect(run(s, 'ask D')).toContain('注文番号');
	expect(run(s, 'guess A ベース')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'guess A 指示まで')).toMatch(/正しい.*理由/);
	expect(run(s, 'guess B ベース')).toContain('正しい');
	expect(run(s, 'guess C 推論')).toContain('正しい');
	expect(run(s, 'guess D 好みまで')).toContain('正しい');
	expect(run(s, 'pick 1 A')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'train 4')).toContain('まだ');
	expect(run(s, 'pick 1 B')).toMatch(/正しい.*理由/);
	expect(run(s, 'pick 2 B')).toContain('正しい');
	expect(run(s, 'pick 3 A')).toContain('正しい');
	expect(run(s, 'train 12')).toMatch(/99%.*次の一手/);
	expect(run(s, 'train 0')).toMatch(/30%.*次の一手/);
	expect(run(s, 'train 4')).toMatch(/正しい.*76%/);
	expect(run(s, 'assign 2 D')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'assign 1 D')).toContain('正しい');
	expect(run(s, 'assign 2 C')).toContain('正しい');
	expect(run(s, 'assign 3 B')).toContain('正しい');
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'ベース',
		'指示',
		'好み',
		'推論',
		'選ぶ時の決まり',
		'測り方',
		'弱い所',
		'守る事',
		'決める人',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of [
		'ask',
		'ask Z',
		'guess',
		'guess A 犬',
		'pick',
		'pick 9 A',
		'pick 1 Z',
		'train',
		'train 99',
		'assign',
		'assign 9 A',
		'assign 1 Z',
		'assign 1 A',
		'assign 1 B',
		'assign 1 C',
		'assign 2 A',
		'assign 2 B',
		'assign 3 A',
		'assign 3 D',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'事前学習',
		'ベースモデル',
		'指示チューニング',
		'報酬モデル',
		'RLHF',
		'推論モデル'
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
	expect(shown.filter((l) => /Google|OpenAI|Microsoft|DeepSeek|InstructGPT/.test(l))).toEqual([]);
});

it('判定 1 回目の直し：条件をそろえ、増えた数を「変わらない」と言わない', () => {
	const s = lesson.tr.init();
	// 店の決まりは、どのモデルにも同じに渡してある（モデルが自分で知っていたのではない）
	for (const k of ['A', 'B', 'C', 'D'])
		expect(run(s, `ask ${k}`)).toMatch(/店の決まり.*30 日.*同じ/);
	expect(say(0)).toContain('渡した店の決まり');
	// 見分け方は、4 つとも同じ頼み。手順の有る無しだけで、推論モデルと決めない
	expect(src).not.toContain('12 日');
	expect(say(6)).toContain('頼まれなくても');
	expect(src).toContain('ふつうの LLM も、頼めば手順を書きます');
	expect(src).toContain('手順を見せない推論モデル');
	// 数百万は上限ではない。2022 年の論文の段に、事前学習を入れない
	expect(src).not.toContain('手本は多くても');
	expect(src).toContain('1 段目を終えた LLM に');
	run(s, 'guess A 指示まで', 'guess B ベース', 'guess C 推論', 'guess D 好みまで');
	run(s, 'pick 1 B', 'pick 2 B', 'pick 3 A');
	expect(run(s, 'train 0')).toContain('練習の前と同じ');
	for (const [k, v] of [
		[1, lesson.calc.share(0, 1)[0]],
		[2, 54],
		[3, 66]
	])
		expect(run(s, `train ${k}`)).toMatch(new RegExp(`30% から ${v}% に増えた.*次の一手`));
});
