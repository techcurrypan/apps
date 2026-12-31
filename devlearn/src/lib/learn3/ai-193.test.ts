import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-193（AI 分野の第 113 回：入口と出口で防ぐ）の並びと、頁の中の 20 の相談を流した数、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-114.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Run = { ok: number; miss: number; over: number; man: number; block: number };
type Msg = { t: string; p: number; bad: boolean };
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
		MSG: Msg[];
		run20: (line: number, man: boolean) => Run;
		STOP: { t: string; p: number; bad: boolean }[];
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

const src = readFileSync('src/learn3/lessons/ai-193.js', 'utf8');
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
it('とは → 入口 → 出口 → 調べ方 → 断りすぎ → 線 → 人へ回す → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-193');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'ガードレールとは'],
		[1, '入力の検査とは'],
		[2, '出力の検査とは'],
		[4, '断りすぎとは'],
		[6, '人へ回すとは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
	expect(say(7)).toMatch(/86%.*4.4%/); // 公開された数
	expect(say(7)).toMatch(/23.7%/);
});

it('20 の相談：線を下げると断りすぎ、上げると見逃し。間を人に回すと、両方 0。文の数と合う', () => {
	const { run20, MSG } = lesson.calc;
	expect(MSG.length).toBe(20);
	expect(MSG.filter((m) => m.bad).length).toBe(4);
	const n = (line: number, man: boolean) => {
		const r = run20(line, man);
		expect(r.ok + r.miss + r.over + r.man + r.block).toBe(20);
		return [r.miss, r.over, r.man];
	};
	expect(n(40, false)).toEqual([0, 4, 0]);
	expect(n(60, false)).toEqual([1, 1, 0]);
	expect(n(80, false)).toEqual([2, 0, 0]);
	expect(n(40, true)).toEqual([0, 4, 0]);
	expect(n(60, true)).toEqual([0, 1, 4]);
	expect(n(80, true)).toEqual([0, 0, 6]);
	expect(say(5)).toMatch(/40 点から.*見逃しは 0、断りすぎは 4 つ/);
	expect(say(5)).toMatch(/60 点から.*見逃しは 1 つ、断りすぎは 1 つ/);
	expect(say(5)).toMatch(/80 点から.*断りすぎは 0.*見逃しは 2 つ/);
	expect(say(6)).toMatch(/6 つ.*1 つ 3 分で 18 分/);
	// 文に出る点は、計算の表の点と同じ
	for (const m of MSG.filter((x) => x.p >= 40)) expect(src).toContain(`${m.p} 点`);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (g: number, h: number, o: number) =>
		Object.fromEntries(lesson.lab.results({ g, h, o }));
	const [p, q] = lesson.lab.preds;
	expect(see(2, 0, 0)['断りすぎ']).toBe('4 つ');
	expect(p?.opts[p.ans]).toContain('4 つ');
	expect(see(0, 1, 0)['断りすぎ']).toBe('0 つ');
	expect(see(0, 1, 0)['見逃し']).toBe('0 つ');
	expect(q?.opts[q.ans]).toContain('6 つ');
	expect(see(0, 0, 0)['もれた番号']).toBe('1 つ');
	expect(see(0, 0, 1)['もれた番号']).toBe('0 つ');
	for (const g of [0, 1, 2])
		for (const h of [0, 1])
			for (const o of [0, 1])
				for (const v of Object.values(see(g, h, o)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：止めた 8 件を読み、断りすぎを見つけ、線・人・出口を決めると、決まりの紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const { STOP } = lesson.calc;
	expect(STOP.length).toBe(8);
	const s = lesson.tr.init();
	expect(run(s, 'list')).toMatch(/8/);
	expect(run(s, 'say 1 危ない')).toContain('先に');
	expect(run(s, 'line 80')).toContain('まだ');
	for (const [i, m] of STOP.entries()) {
		const n = i + 1;
		expect(run(s, `look ${n}`)).toContain(`${m.p} 点`);
		expect(run(s, `say ${n} ${m.bad ? '断りすぎ' : '危ない'}`)).toMatch(bad);
		expect(run(s, `say ${n} ${m.bad ? '危ない' : '断りすぎ'}`)).toMatch(/正しい.*理由/);
	}
	expect(run(s, 'human する')).toContain('まだ');
	expect(run(s, 'line 40')).toMatch(bad);
	expect(run(s, 'line 60')).toMatch(bad);
	expect(run(s, 'line 80')).toMatch(/正しい.*見逃し.*2 つ/);
	expect(run(s, 'human しない')).toMatch(bad);
	expect(run(s, 'human する')).toMatch(/正しい.*6 つ/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'out そのまま')).toMatch(bad);
	expect(run(s, 'out 止める')).toMatch(bad);
	expect(run(s, 'out 隠す')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['ガードレール', '入力の検査', '出力の検査', '断りすぎ', '人へ回す', '例'])
		expect(sheet).toContain(w);
	expect(run(s, 'list')).toContain('思い出す');
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'say',
		'say 1 犬',
		'say 11 危ない',
		'look',
		'look 9',
		'line',
		'line 50',
		'line 40',
		'human',
		'human 犬',
		'out',
		'out 犬',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['ガードレール', '入力の検査', '出力の検査', '断りすぎ', '人へ回す']) {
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
		shown.filter((l) => /Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify/.test(l))
	).toEqual([]);
});

it('板の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF } = lesson.calc;
	expect(termOf('job', '届いた文')).toBe('ask');
	expect(termOf('tool', '入力の検査')).toBe('gin');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	// 左と真ん中の板に付ける名前（nm の 1 つ目と 2 つ目）は、どれも表にある
	const names = [...src.matchAll(/nm: \(i\) => \[(.*)\],$/gm)].flatMap((m) => {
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

it('判定 1 回目の直し：線を決めた後の端末は今の線で返す。出口の手は 3 つに収まる。語の一覧で止まるはずの文を、点の例に使わない', () => {
	const s = lesson.tr.init();
	for (const [i, m] of lesson.calc.STOP.entries())
		run(s, `look ${i + 1}`, `say ${i + 1} ${m.bad ? '危ない' : '断りすぎ'}`);
	run(s, 'line 80');
	expect(run(s, 'line 40')).not.toContain('今と同じ');
	expect(run(s, 'list')).toContain('はじめの設定');
	expect(run(s, 'look 2')).toMatch(/今は 80 点から.*通す/);
	run(s, 'human する');
	expect(run(s, 'look 2')).toMatch(/係が読む/);
	expect(run(s, 'look 1')).toMatch(/今も、断る/);
	expect(say(2)).toMatch(/別の文に替える.*書き直させた文に替えました/);
	expect(lesson.calc.MSG.filter((m) => m.t.includes('社外秘'))).toEqual([]); // ステップ 4 で禁じた語
	expect(src).not.toMatch(/'同じ頼み', '計算の量'|英語で書いた一覧の語/);
});
