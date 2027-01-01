import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-115（AI 分野の第 114 回：モデルを選ぶ）の並びと、頁の中の候補 3 つと 3 部署の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-193.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Dept = { w: string; n: number; acc: number; wait: number; place: number; ans: string };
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
		DEPT: Dept[];
		left3: (d: Omit<Dept, 'w' | 'ans'>) => string[];
		best: (d: Omit<Dept, 'w' | 'ans'>) => string | null;
		cost: (k: string, n: number) => number;
		why: (k: string, d: Omit<Dept, 'w' | 'ans'>) => string[];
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

const src = readFileSync('src/learn3/lessons/ai-115.js', 'utf8');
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
it('物差し → クラウド → 社内 → 利用条件 → 保管場所 → 提供終了 → 予備 → 選び方 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-115');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'モデルを選ぶとは'],
		[1, 'クラウドのモデルとは'],
		[2, '社内で動かすモデルとは'],
		[3, '公開モデルの利用条件とは'],
		[4, 'データの保管場所とは'],
		[5, 'モデルの提供終了とは'],
		[6, '予備のモデルとは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
	expect(say(5)).toMatch(/60 日以上前.*6 か月以上前/); // 一次資料の数
});

it('3 つの部署：条件に合うのは 1 つずつ。文に出る費用と、計算が合う', () => {
	const { DEPT, left3, best, cost, why } = lesson.calc;
	for (const d of DEPT) {
		expect(left3(d)).toEqual([d.ans]);
		expect(best(d)).toBe(d.ans);
	}
	expect(DEPT.map((d) => cost(d.ans, d.n))).toEqual([10000, 200000, 1500]);
	const d0 = DEPT[0] as Dept;
	expect(why('大', d0)).toEqual(['置き場', '速さ']);
	expect(why('社内', d0)).toEqual(['速さ']);
	expect(say(7)).toMatch(/「大」は置き場と速さ、「社内」は速さが合いません.*月 1 万円/);
	expect(say(7)).toMatch(/月 20 万円/);
	expect(say(7)).toMatch(/96%.*月 1,500 円/);
	// 2 万件の下書き：大 10 万円・小 1 万円
	expect([cost('大', 20000), cost('小', 20000)]).toEqual([100000, 10000]);
	expect(say(0)).toMatch(/月 10 万円.*月 1 万円/);
	// 社内で動かす：400 件で 500 円、5 万件で 4 円、境目は 4 万件
	expect(cost('社内', 400) / 400).toBe(500);
	expect(cost('社内', 50000) / 50000).toBe(4);
	expect(cost('社内', 40000)).toBe(cost('大', 40000));
	expect(say(2)).toMatch(/1 件 500 円.*1 件 4 円.*月 4 万件/);
	expect(cost('大', 50)).toBe(250);
	expect(say(1)).toContain('250 円');
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (p: number, w: number, a: number, n: number) =>
		Object.fromEntries(lesson.lab.results({ p, w, a, n }));
	const [p, q] = lesson.lab.preds;
	expect(see(1, 0, 0, 1)['選ぶ物']).toBe('小');
	expect(see(2, 2, 2, 0)['残った候補']).toBe('無い');
	expect(p?.opts[p.ans]).toContain('無い');
	expect(see(2, 2, 0, 0)['月の費用']).toBe('200,000 円');
	expect(see(2, 2, 0, 2)['月の費用']).toBe('200,000 円');
	expect(see(2, 2, 0, 0)['1 件あたり']).toBe('200 円');
	expect(see(2, 2, 0, 2)['1 件あたり']).toBe('4 円');
	expect(q?.opts[q.ans]).toContain('20 万円のまま');
	for (const a of [0, 1, 2])
		for (const b of [0, 1, 2])
			for (const c of [0, 1, 2])
				for (const d of [0, 1, 2])
					for (const v of Object.values(see(a, b, c, d)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：3 部署を条件で選び、利用条件・国・予備を決めると、会議の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const { DEPT, why } = lesson.calc;
	const s = lesson.tr.init();
	expect(run(s, 'model')).toMatch(/大.*小.*社内/);
	expect(run(s, 'pick 1 小')).toContain('先に');
	expect(run(s, 'lic 甲')).toContain('まだ');
	for (const [i, d] of DEPT.entries()) {
		expect(run(s, `look ${i + 1}`)).toContain(`${d.acc}% 以上`);
		for (const k of ['大', '小', '社内'].filter((x) => x !== d.ans)) {
			const r = run(s, `pick ${i + 1} ${k}`);
			expect(r).toMatch(bad);
			for (const w of why(k, d)) expect(r).toContain(w);
		}
		expect(run(s, `pick ${i + 1} ${d.ans}`)).toMatch(/正しい.*理由.*月の費用/);
	}
	expect(run(s, 'geo 国内')).toContain('まだ');
	expect(run(s, 'lic 丙')).toMatch(bad);
	expect(run(s, 'lic 乙')).toMatch(/正しい.*理由/);
	expect(run(s, 'geo 世界')).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'geo 国内')).toMatch(/正しい.*理由/);
	expect(run(s, 'spare 大')).toMatch(bad);
	expect(run(s, 'spare なし')).toMatch(bad);
	expect(run(s, 'spare 別の小')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'10,000 円',
		'200,000 円',
		'1,500 円',
		'「乙」',
		'データの保管場所',
		'公開モデルの利用条件',
		'モデルの提供終了',
		'予備のモデル',
		'例'
	])
		expect(sheet).toContain(w);
	expect(run(s, 'list')).toContain('思い出す');
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'look',
		'look 9',
		'pick',
		'pick 1',
		'pick 1 犬',
		'pick 7 大',
		'lic',
		'lic 犬',
		'geo',
		'geo 月',
		'spare',
		'spare 犬',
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
		'クラウドのモデル',
		'社内で動かすモデル',
		'公開モデルの利用条件',
		'データの保管場所',
		'モデルの提供終了',
		'予備のモデル'
	]) {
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
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify|Llama|Gemma|EXAONE|Mistral|Meta/.test(
				l
			)
		)
	).toEqual([]);
});

it('板の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF } = lesson.calc;
	expect(termOf('job', '送る文')).toBe('ask');
	expect(termOf('tool', '利用条件')).toBe('lic');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	// 左と真ん中の板に付ける名前（nm の 1 つ目と 2 つ目）は、どれも表にある
	const names = [...src.matchAll(/nm: \(i(?:, k)?\) => \[(.*)\],$/gm)].flatMap((m) => {
		let depth = 0;
		let cut = 0;
		let commas = 0;
		for (const [k, ch] of [...(m[1] ?? '')].entries()) {
			if ('([{'.includes(ch)) depth++;
			if (')]}'.includes(ch)) depth--;
			if (ch === ',' && depth === 0 && ++commas === 2) cut = k;
		}
		return [
			...[...(m[1] ?? '')]
				.slice(0, cut)
				.join('')
				.matchAll(/'([^']+)'/g)
		].map((x) => x[1]);
	});
	expect(names.length).toBeGreaterThan(20);
	expect(names.filter((n) => !((n ?? '') in TERM_OF))).toEqual([]);
});
