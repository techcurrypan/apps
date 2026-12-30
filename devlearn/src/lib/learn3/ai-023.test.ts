import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-023（AI 分野の第 74 回：次の語を当て続ける）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-020.test.ts と同じ）。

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
		next: (w: string, T?: number) => [string, number][];
		count: (w: string) => [string, number][];
		ten: (start: string[], T: number, g?: number) => [string, number][];
		ppl: (ps: number[]) => number;
		fits: (n: number) => number;
		OLDP: number[];
		NEWP: number[];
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

const SRC = 'src/learn3/lessons/ai-023.js';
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

const pcs = (v: [string, number][]) => v.map(([w, p]) => `${w}${Math.round(p * 100)}`);

it('LLM とは → トークン → 当てる練習 → 書き方 → 温度 → 枠 → 迷い → 頼み方 → 大きさの例 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-023');
	expect(lesson.steps.length).toBe(10);
	for (const [i, w] of [
		[0, '大規模言語モデル（LLM）とは'],
		[1, 'トークンとは'],
		[2, 'Next token prediction とは'],
		[3, '自己回帰の生成とは'],
		[3, '文章生成と言います'],
		[4, '温度とは'],
		[5, '文脈の長さとは'],
		[6, 'パープレキシティとは'],
		[7, 'プロンプトベース学習とは'],
		[8, 'PaLM とは']
	] as const)
		expect(say(i)).toContain(w);
});

it('10 通の返事を数えた割合と、温度で変えた割合が、文に出した数と合う', () => {
	const { next, count } = lesson.calc;
	expect(JSON.stringify(count('新しい'))).toBe('[["箱",7],["靴",2],["ひも",1]]');
	expect(pcs(next('新しい'))).toEqual(['箱70', '靴20', 'ひも10']);
	expect(pcs(next('を'))).toEqual(['送り80', '渡し20']);
	expect(pcs(next('新しい', 0.5))).toEqual(['箱91', '靴7', 'ひも2']);
	expect(pcs(next('新しい', 2))).toEqual(['箱52', '靴28', 'ひも20']);
	expect(pcs(next('新しい', 0))).toEqual(['箱100', '靴0', 'ひも0']);
	expect(say(4)).toMatch(/70% から 91%.*2%.*52%.*28%.*20%/);
	expect((0.49 + 0.04 + 0.01).toFixed(2)).toBe('0.54');
});

it('10 回頼む：温度 0 は 1 種類。温度を上げると種類が減らない。同じ番号なら同じ結果', () => {
	const { ten } = lesson.calc;
	for (const g of [1, 2, 3, 4, 5]) {
		const kinds = [0, 0.5, 1, 1.5, 2].map((T) => ten(['新しい'], T, g).length);
		expect(kinds[0]).toBe(1);
		for (let i = 1; i < kinds.length; i++)
			expect(kinds[i], `${g} 番 ${kinds.join('・')}`).toBeGreaterThanOrEqual(kinds[i - 1] ?? 0);
		expect(kinds[4]).toBeGreaterThan(kinds[1] ?? 9);
		expect(ten(['新しい'], 2, g)).toEqual(ten(['新しい'], 2, g));
		for (const T of [0, 0.5, 1, 1.5, 2])
			expect(ten(['新しい'], T, g).reduce((a, x) => a + x[1], 0)).toBe(10);
	}
	expect(say(4)).toContain(`温度 2 では ${ten(['新しい'], 2).length} 種類`);
});

it('パープレキシティは 4 と 2。やりとりは 5 件でちょうど上限', () => {
	const { ppl, fits, OLDP, NEWP } = lesson.calc;
	expect([ppl(OLDP), ppl(NEWP)]).toEqual([4, 2]);
	expect(ppl([1 / 9, 1])).toBeCloseTo(3);
	expect([fits(5), fits(6)]).toEqual([8000, 8400]);
	expect(say(6)).toMatch(/1\/16.*パープレキシティは 4.*2 × 2 ＝ 4 なので 2 です/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (t: number, s: number, g: number) =>
		Object.fromEntries(lesson.lab.results({ t, s, g }));
	const [p, q] = lesson.lab.preds;
	expect(see(0, 0, 3)['返事の種類']).toBe('1 種類');
	expect(p?.opts[p.ans]).toBe('1 種類');
	expect(see(4, 0, 1)['一番の語']).toBe('箱 52%');
	expect(q?.opts[q.ans]).toContain('小さく');
	for (let t = 0; t < 5; t++)
		for (let s = 0; s < 3; s++)
			for (let g = 1; g < 6; g++)
				for (const v of Object.values(see(t, s, g)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：割合・ばらつき・枠・迷いを確かめ、温度を選ぶと、設定書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'sheet')).toContain('先に fit');
	expect(run(s, 'choose 返事 0')).toContain('まだ');
	expect(run(s, 'next 新しい')).toMatch(/箱 70%.*箱 7 回/);
	expect(run(s, 'next 犬')).toMatch(/出てこない.*理由.*次の一手/);
	expect(run(s, 'next 。')).toContain('終わりの印');
	expect(run(s, 'ask 0')).toMatch(/1 種類.*10 通\s新しい箱を送ります。/);
	expect(run(s, 'ask 2')).toContain(`${lesson.calc.ten(['新しい'], 2).length} 種類`);
	expect(run(s, 'ask 3')).toContain('から選ぶ');
	expect(run(s, 'fit 4')).toContain('あと 1 件');
	expect(run(s, 'fit 5')).toContain('ちょうど入る');
	expect(run(s, 'fit 6')).toContain('400 超える');
	expect(run(s, 'ppl A')).toMatch(/1\/8 × 1\/2 ＝ 1\/16 → パープレキシティ 4/);
	expect(run(s, 'ppl B')).toMatch(/1\/4 → パープレキシティ 2.*B の方が小さい/);
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose 返事 2')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'choose 案出し 0')).toContain('低い');
	expect(run(s, 'choose 案出し 1.5')).toContain('正しい');
	expect(run(s, 'choose 返事 0')).toMatch(/正しい.*理由.*気を付ける/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'仕組み',
		'温度：0',
		'やりとり 5 件',
		'頼む文',
		'できない事',
		'モデルの比べ方',
		'守る事',
		'決める人'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想|手で計算/);
	for (const c of [
		'next',
		'next ます',
		'next ひも',
		'ask',
		'ask 1',
		'ask 0.5',
		'ask 1.5',
		'ask .',
		'fit',
		'fit 0',
		'fit 1000',
		'fit 9999',
		'ppl',
		'ppl C',
		'choose',
		'choose 犬 1',
		'choose 返事 9',
		'choose 返事 0.5',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'大規模言語モデル（LLM）',
		'PaLM',
		'Next token prediction',
		'自己回帰の生成',
		'文章生成',
		'パープレキシティ',
		'プロンプトベース学習',
		'トークン',
		'文脈の長さ',
		'温度'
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

it('判定 1 回目の直し：模型と本物の違い・当てる力の例・見本の残り方・大きさと文の割合が、正しい', () => {
	expect(src).not.toMatch(/練習だけをくり返して|決まった計算の量なら|前の見本を使えません/);
	expect(say(3)).toMatch(/この模型は直前の 1 語だけ、本物の LLM は前の文の全部/);
	expect(say(6)).toMatch(/どちらも正解を一番にしました.*6 割と 9 割/);
	expect(lesson.steps[7]?.callout[1]).toContain('新しい会話を始めた時');
	// まとめの動き 4 は、温度と一緒に割合も変わる。動き 2 の枠は、文脈の長さのステップと同じ 4 つ分
	expect(src).toContain("bars(T > 1 ? next('新しい', T) : NEW");
	expect(src).toContain('{ win: [0, 4] }');
});
