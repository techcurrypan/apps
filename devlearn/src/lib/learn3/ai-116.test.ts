import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-116（AI 分野の第 117 回：埋め込みとは）の並びと、頁の中の近さの計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-042.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type V2 = [number, number];
type Cfg = { word: boolean; dim: number; norm: boolean };
type Q = { n: number; w: string; v: V2; want: string };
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
		QS: Q[];
		DOCS: { n: string; v: V2 }[];
		PICS: { n: string; v: V2 }[];
		PARTS: V2[];
		NOT: V2[];
		labWhy: (p: Record<string, number>) => string[];
		cos: (a: V2, b: V2) => number;
		dot: (a: V2, b: V2) => number;
		unit: (a: V2) => V2;
		rank: (q: Q, c: Cfg) => { d: { n: string }; p: number }[];
		pick: (q: Q, c: Cfg) => string;
		good: (c: Cfg) => number[];
		gb: (dim: number, n: number) => number;
		NM: string[][][];
		termOf: (id: string, name: string) => string;
		TERM_OF: Record<string, string>;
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
	terms: Record<string, unknown>;
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[]; why?: string }[];
};

const src = readFileSync('src/learn3/lessons/ai-116.js', 'utf8');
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
const WORD: Cfg = { word: true, dim: 2, norm: true };
const MEAN: Cfg = { word: false, dim: 2, norm: true };

it('とは → 近さ → モデル → 次元数 → 正規化 → 言い換え → 絵と文 → 注意 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-116');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '埋め込みとは'],
		[1, 'コサイン類似度'],
		[2, '埋め込みモデルとは'],
		[3, '次元数とは'],
		[4, '正規化とは'],
		[5, '言い換えとは'],
		[6, '絵と文を同じ地図に置く埋め込みとは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('近さ：文に出る数が、数の並びから計算した数と合う', () => {
	const { QS, DOCS, PICS, cos, dot, unit, rank, gb } = lesson.calc;
	const q1 = QS[0] as Q;
	const two = (x: number) => x.toFixed(2);
	expect(rank(q1, MEAN).map((x) => [x.d.n, two(x.p)])).toEqual([
		['結婚の休み', '0.97'],
		['食堂の案内', '0.71'],
		['名刺の頼み方', '-0.51']
	]);
	expect(say(1)).toMatch(/0\.97.*0\.71.*−0\.51/);
	// 正規化：(4, 3) は長さ 5 なので、(0.8, 0.6)。そろえないと、食堂が一番になる
	expect(unit([4, 3])).toEqual([0.8, 0.6]);
	expect(DOCS.slice(0, 2).map((d) => dot(q1.v, d.v))).toEqual([63, 120]);
	expect(say(4)).toMatch(/63.*120/);
	// 長さが 1 なら、掛けて足すだけで、コサイン類似度と同じ
	for (const d of DOCS) expect(dot(unit(q1.v), unit(d.v))).toBeCloseTo(cos(q1.v, d.v), 10);
	// しまう量：100 万の文、1 つの数は 4 バイト
	expect(Math.round(gb(3072, 1e6))).toBe(12);
	expect(Math.round(gb(768, 1e6))).toBe(3);
	expect(say(3)).toMatch(/12 GB.*3 GB/);
	// 絵と文：赤い傘の文に、一番近いのは傘の写真
	expect(PICS.map((p) => two(cos([1, 0], p.v)))).toEqual(['0.60', '0.28', '0.00']);
	expect(say(6)).toMatch(/0\.60/);
});

it('5 問の検索：言葉では 2 問、意味では 5 問。正規化や次元数を外すと減る', () => {
	const { QS, good, rank, pick } = lesson.calc;
	expect(good(WORD)).toEqual([2, 5]);
	expect(good(MEAN)).toEqual([1, 2, 3, 4, 5]);
	expect(good({ ...MEAN, norm: false })).toEqual([2, 3, 4]);
	expect(good({ ...MEAN, dim: 1 })).toEqual([3]);
	expect(pick(QS[0] as Q, { ...MEAN, dim: 1 })).toBe('');
	// 資料に無い事を聞いても、一番近い物は出る。0.9 の線で分けられる
	const top = QS.map((q) => rank(q, MEAN)[0]?.p ?? 0);
	expect(top[5]?.toFixed(2)).toBe('0.86');
	for (const p of top.slice(0, 5)) expect(p).toBeGreaterThan(0.9);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (w: number, d: number, n: number, q: number) =>
		Object.fromEntries(lesson.lab.results({ w, d, n, q }));
	const [p, q] = lesson.lab.preds;
	expect(see(0, 2, 1, 1)['5 問で正しい']).toBe('2 問');
	expect(see(1, 2, 1, 1)['5 問で正しい']).toBe('5 問');
	expect(see(1, 2, 0, 1)['5 問で正しい']).toBe('3 問');
	expect(see(1, 1, 1, 1)['5 問で正しい']).toBe('1 問');
	expect(p?.opts[p.ans]).toMatch(/2 問.*5 問/);
	expect(q?.opts[q.ans]).toMatch(/3 問/);
	for (const a of [0, 1])
		for (const b of [1, 2])
			for (const c of [0, 1])
				for (let n = 1; n <= 5; n++)
					for (const v of Object.values(see(a, b, c, n)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：近い順を当て、言葉と意味で測り、正規化で直し、線を決めると、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'test 意味')).toContain('まだ');
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'embed 1')).toMatch(/12.*5.*13/);
	expect(run(s, 'near 1')).toMatch(/結婚の休み.*0\.97.*食堂の案内.*0\.71.*名刺の頼み方.*−0\.51/);
	expect(run(s, 'test 言葉')).toMatch(/2 問/);
	expect(run(s, 'test 意味')).toMatch(/3 問/);
	expect(run(s, 'fix 次元')).toMatch(bad);
	expect(run(s, 'fix モデル')).toMatch(bad);
	expect(run(s, 'line 0.9')).toContain('まだ');
	expect(run(s, 'fix 正規化')).toMatch(/正しい.*理由/);
	expect(run(s, 'test 意味')).toMatch(/5 問/);
	expect(run(s, 'near 6')).toMatch(/0\.86/);
	expect(run(s, 'line 0.5')).toMatch(bad);
	expect(run(s, 'line 0.99')).toMatch(bad);
	expect(run(s, 'line 0.9')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['埋め込み', '言い換え', '正規化', '5 問', '2 問', '社外秘', '0.9', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'embed',
		'embed 9',
		'near',
		'near 0',
		'test',
		'test 犬',
		'fix',
		'fix 犬',
		'line',
		'line 犬',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of [
		'埋め込み',
		'埋め込みモデル',
		'次元数',
		'正規化',
		'言い換え',
		'絵と文を同じ地図に置く埋め込み'
	]) {
		expect(seen).toContain(w);
		expect(asked).toContain(w);
	}
});

it('思い出す：答えの番号は選択肢の中にあり、片寄らない。talk と qa がある（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	for (const q of picks) expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((q) => q.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((q) => q.role === 'talk')).toBe(true);
	expect(lesson.quiz.filter((q) => q.role === 'qa').length).toBeGreaterThanOrEqual(2);
});

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。会社の名前を出さない', () => {
	for (const s of lesson.steps) {
		for (const n of s.now) {
			expect(n[2].length > 70 ? n[2] : '').toBe('');
			expect(n[1].length > 30 ? n[1] : '').toBe('');
		}
		expect(s.aim.length > 50 ? s.aim : '').toBe('');
		expect(s.short.length > 8 ? s.short : '').toBe('');
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(
		shown.filter((l) =>
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify|Llama|Gemma|EXAONE|Mistral|Meta|Promptfoo|Bedrock/.test(
				l
			)
		)
	).toEqual([]);
});

it('物の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF, NM } = lesson.calc;
	expect(termOf('emb', '埋め込みモデル')).toBe('model');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	expect(NM.length).toBe(8);
	for (const st of NM) {
		expect(st.length).toBe(6);
		for (const names of st) {
			expect(new Set(names).size).toBe(names.length);
			for (const w of names.slice(0, -1)) expect(Object.keys(TERM_OF)).toContain(w);
		}
	}
});

it('苦手な物：1 字違いの品番も、反対の事を言う文も、ほぼ同じ点になる（図の 0.99）', () => {
	const { PARTS, NOT, cos } = lesson.calc;
	const [q, a, b] = PARTS as [V2, V2, V2];
	const [yes, no] = NOT as [V2, V2];
	for (const x of [cos(q, a), cos(q, b), cos(yes, no)]) expect(x.toFixed(2)).toBe('0.99');
});

it('試す：外れたわけの文が、選んだ資料と食い違わない（判定 1 回目）', () => {
	const see = (p: Record<string, number>) => Object.fromEntries(lesson.lab.results(p));
	for (const w of [0, 1])
		for (const d of [1, 2])
			for (const n of [0, 1])
				for (let q = 1; q <= 5; q++) {
					const p = { w, d, n, q },
						r = see(p),
						why = lesson.calc.labWhy(p).join('');
					expect(why.includes('選べない')).toBe(w === 1 && r['選んだ資料'] === '選べない');
					if (w === 1 && r['選んだ資料'] !== '選べない' && r['選んだ資料'] !== r['正しい資料'])
						expect(why).toMatch(/長い矢印.*正規化/);
				}
});

it('判定 1 回目の直し：矢印の長さと数の個数を混ぜない。例の数は地図と同じ。答えは資料にある', () => {
	expect(src).not.toMatch(/並びの長さ|長い並び|短い並び|並びは長さ|短く切/);
	expect(src).not.toContain('ランチは何時');
	const { DOCS, unit } = lesson.calc;
	const [m, , c] = DOCS.map((d) => unit(d.v).map((x) => x.toFixed(1))) as [
		string[],
		string[],
		string[]
	];
	expect([m[1], c[1]]).toEqual(['0.6', '0.6']); // 縦の数だけでは、区別できない
	expect([m[0], c[0]]).toEqual(['0.8', '-0.8']);
	expect(say(3)).toMatch(/0\.6.*0\.8.*−0\.8/);
	expect(lesson.steps[6]?.callout.join('')).toMatch(/文だけ.*写真を渡せません/);
});

it('試す：矢印が長いだけで当たった時は、「意味が近い」と言わない（判定 2 回目）', () => {
	const why = (d: number, n: number, q: number) => lesson.calc.labWhy({ w: 1, d, n, q }).join('');
	for (const q of [2, 4]) expect(why(1, 0, q)).toMatch(/長い矢印.*たまたま.*正規化/);
	for (const q of [1, 2, 3, 4, 5]) expect(why(2, 1, q)).toBe('意味が、一番近い');
	expect(why(1, 0, 3)).toBe('意味が、一番近い');
});
