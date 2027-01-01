import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-042（AI 分野の第 116 回：RAG とは）の並びと、頁の中の検索と採点の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-046.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Cfg = { rag: boolean; old: boolean; none: boolean; syn: boolean };
type Q = { n: number; w: string; want: string };
type Reply = { a: string; src: string; ok: boolean; kind: string };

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
		DOCS: { n: string; old?: boolean }[];
		find: (q: Q, c: Cfg) => { d: { n: string }; p: number }[];
		reply: (q: Q, c: Cfg) => Reply;
		good: (c: Cfg) => number[];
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

const src = readFileSync('src/learn3/lessons/ai-042.js', 'utf8');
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
const cfg = (o: Partial<Cfg> = {}): Cfg => ({
	rag: true,
	old: true,
	none: false,
	syn: false,
	...o
});

it('RAG とは → 検索 → 生成 → 出典 → 学習との違い → 外れるわけ → 向く仕事 → 始め方 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-042');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'RAG とは'],
		[1, '検索とは'],
		[2, '生成とは'],
		[3, '出典とは'],
		[4, '学習']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
	expect(say(0)).toContain('検索拡張生成'); // E資格の範囲の言葉
});

it('8 問の検索と答え：直すたびに正しい答えが増え、文に出る数と合う', () => {
	const { QS, DOCS, find, reply, good } = lesson.calc;
	const q = (n: number) => QS[n - 1] as Q;
	expect(QS.length).toBe(8);
	expect(DOCS.length).toBe(7);
	expect(good(cfg({ rag: false }))).toEqual([]);
	expect(good(cfg())).toEqual([2, 3, 4, 5, 8]);
	expect(good(cfg({ old: false })).length).toBe(6);
	expect(good(cfg({ old: false, none: true })).length).toBe(7);
	expect(good(cfg({ old: false, none: true, syn: true })).length).toBe(8);
	// 検索の点：「結婚」「休み」の 2 語で、就業規程 2 点、祝い金と食堂は 1 点
	expect(find(q(1), cfg({ old: false })).map((x) => [x.d.n, x.p])).toEqual([
		['就業規程（2026 年版）', 2],
		['祝い金の案内', 1],
		['食堂の案内', 1]
	]);
	expect(find(q(6), cfg())).toEqual([]);
	// 外れたわけ：1 は資料、6 は検索、7 は生成
	expect([1, 6, 7].map((n) => reply(q(n), cfg()).kind)).toEqual(['資料', '検索', '生成']);
	expect(reply(q(1), cfg()).a).toContain('5 日');
	expect(reply(q(1), cfg({ old: false })).a).toContain('7 日');
	expect(reply(q(1), cfg({ old: false })).src).toContain('第 18 条');
	expect(say(0)).toMatch(/5 日.*7 日/);
	expect(say(1)).toMatch(/2 点.*0 点/);
	expect(say(7)).toMatch(/5 問.*8 問/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (u: number, o: number, n: number, s: number, q: number) =>
		Object.fromEntries(lesson.lab.results({ u, o, n, s, q }));
	const [p, q] = lesson.lab.preds;
	expect(see(0, 0, 0, 0, 1)['8 問で正しい']).toBe('0 問');
	expect(see(1, 0, 0, 0, 1)['8 問で正しい']).toBe('5 問');
	expect(see(1, 1, 0, 0, 1)['8 問で正しい']).toBe('6 問');
	expect(see(1, 1, 1, 1, 1)['8 問で正しい']).toBe('8 問');
	expect(p?.opts[p.ans]).toMatch(/0 問.*5 問/);
	expect(q?.opts[q.ans]).toMatch(/古い/);
	for (const a of [0, 1])
		for (const b of [0, 1])
			for (const c of [0, 1])
				for (const d of [0, 1])
					for (let n = 1; n <= 8; n++)
						for (const v of Object.values(see(a, b, c, d, n)))
							expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：資料の有る無しを比べ、外れたわけを分け、直して測り直すと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'test')).toContain('まだ');
	expect(run(s, 'why 1 資料')).toContain('まだ');
	expect(run(s, 'ask 2')).toMatch(/資料なし/);
	expect(run(s, 'rag 2')).toMatch(/3 万円.*祝い金の案内/);
	expect(run(s, 'find 2')).toMatch(/2 点/);
	expect(run(s, 'fix 古い版')).toContain('まだ');
	expect(run(s, 'test')).toMatch(/5 問/);
	expect(run(s, 'why 1 検索')).toMatch(bad);
	expect(run(s, 'why 1 資料')).toMatch(/正しい.*理由/);
	expect(run(s, 'why 6 生成')).toMatch(bad);
	expect(run(s, 'why 6 検索')).toMatch(/正しい.*理由/);
	expect(run(s, 'why 7 資料')).toMatch(bad);
	expect(run(s, 'why 7 生成')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 学習')).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'fix 古い版')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 無い')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 言い換え')).toMatch(/正しい.*理由/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'test')).toMatch(/8 問/);
	const sheet = run(s, 'sheet');
	for (const w of ['RAG', '検索', '生成', '出典', '学習', '8 問', '見てよい', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'ask',
		'ask 9',
		'rag',
		'rag 9',
		'find 0',
		'find 6',
		'why',
		'why 2 資料',
		'why 1 犬',
		'fix',
		'fix 犬',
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
	for (const w of ['RAG', '検索', '生成', '出典', '学習との違い']) {
		expect(seen).toContain(w);
		expect(asked).toContain(w);
	}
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
	expect(termOf('shelf', '資料の棚')).toBe('shelf');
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

it('判定 1 回目の直しを戻さない：検索は文の一部だけを返す・資料に無い事を「有りません」と言い切らない・論文の言い過ぎ', () => {
	const src = readFileSync('src/learn3/lessons/ai-042.js', 'utf8');
	for (const w of [
		'60 頁',
		'長い規程がそのまま',
		'有りません',
		'どの試験でも',
		'比べる仕事',
		'データベース'
	])
		expect(src).not.toContain(w);
});
