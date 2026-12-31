import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-040（AI 分野の第 107 回：LLM に API で質問する）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-112.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Burst = { pass: number; rej: number; man: number; min: number };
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
		LIM: { req: number; tok: number; long: number };
		burst: (r: number, l: number, mode: number) => Burst;
		SPD: { first: number; per: number; n: number };
		whole: () => number;
		USE: { one: number; cap: number };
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

const SRC = 'src/learn3/lessons/ai-040.js';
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

it('API とは → 頼みと返事 → 鍵 → 鍵の置き場 → 上限 → 送り直し → 少しずつ → 止まった時 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-040');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'Web API とは'],
		[1, '返事'],
		[2, 'API キーとは'],
		[3, '環境変数とは'],
		[4, 'レート制限とは'],
		[5, '再試行とは'],
		[6, 'ストリーミングとは'],
		[7, '止まった時']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/自社の仕事/); // 学ぶ理由と到達点を、最初に言う（U-42）
});

it('上限と送り直し：文に出した数が、計算と合う', () => {
	const { LIM, burst, SPD, whole } = lesson.calc;
	expect(LIM).toEqual({ req: 60, tok: 100000, long: 5000 });
	expect(burst(50, 60, 0)).toEqual({ pass: 50, rej: 0, man: 0, min: 1 });
	expect(burst(300, 60, 0)).toEqual({ pass: 60, rej: 240, man: 240, min: 1 });
	expect(say(4)).toMatch(/50 件.*300 件.*60 件.*240 件/);
	// 長い文：1 件 5,000 トークン × 30 件は、10 万の上限を超える
	expect(LIM.tok / LIM.long).toBe(20);
	expect(say(4)).toMatch(/5,000.*30 件.*20 件/);
	// 待たずに送り直すと、断られる回数だけが増える。待つと通る
	expect(burst(120, 60, 1)).toEqual({ pass: 60, rej: 240, man: 60, min: 1 });
	expect(burst(120, 60, 2)).toEqual({ pass: 120, rej: 60, man: 0, min: 2 });
	expect(burst(300, 60, 2)).toEqual({ pass: 240, rej: 600, man: 60, min: 4 });
	expect(say(5)).toMatch(/20 秒.*1 秒.*2 秒.*4 秒.*401/);
	expect(SPD.first + SPD.n / SPD.per).toBe(whole());
	expect(whole()).toBe(6.5);
	expect(say(6)).toMatch(/300 トークン.*6.5 秒.*0.5 秒/);
	expect(say(7)).toMatch(/30 秒/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (r: number, l: number, m: number) =>
		Object.fromEntries(lesson.lab.results({ r, l, m }));
	const [p, q] = lesson.lab.preds;
	expect(see(120, 60, 1)['通った']).toBe('60 件');
	expect(p?.opts[p.ans]).toContain('60 件');
	expect(see(120, 60, 2)['通った']).toBe('120 件');
	expect(q?.opts[q.ans]).toContain('120 件');
	for (let r = 60; r <= 300; r += 60)
		for (const l of [60, 120])
			for (const m of [0, 1, 2]) {
				const b = lesson.calc.burst(r, l, m);
				expect(b.pass + b.man).toBe(r);
				for (const v of Object.values(see(r, l, m)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
			}
});

it('やってみる：鍵の漏れを直し、番号で分け、待つ秒を決めると、運用の決まりが出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	const bad = /違う.*理由.*次の一手/;
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'fix B')).toContain('まだ');
	expect(run(s, 'find 3')).toMatch(bad);
	expect(run(s, 'find 1')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix A')).toMatch(bad);
	expect(run(s, 'fix D')).toMatch(bad);
	expect(run(s, 'fix C')).toContain('まだ'); // 止めて作り直すのが先
	expect(run(s, 'fix B')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix C')).toMatch(/正しい.*理由/);
	expect(run(s, 'wait 1 20')).toContain('まだ');
	expect(run(s, 'sort 401 待つ')).toMatch(bad);
	for (const c of ['sort 400 直す', 'sort 401 直す', 'sort 429 待つ', 'sort 503 待つ'])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	expect(run(s, 'wait 1 0')).toMatch(bad);
	expect(run(s, 'wait 1 20')).toMatch(/正しい.*200/);
	expect(run(s, 'wait 2 1 1 1')).toMatch(bad);
	expect(run(s, 'wait 2 1 2 4')).toMatch(/正しい/);
	expect(run(s, 'stream 2 使う')).toMatch(bad);
	expect(run(s, 'stream 1 使う')).toMatch(/正しい/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'stream 2 使わない')).toMatch(/正しい/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'環境変数',
		'もれた時',
		'401',
		'429',
		'1 秒、2 秒、4 秒',
		'30 秒',
		'人に回す',
		'記録',
		'上限の額',
		'試し',
		'決める人',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const c of [
		'find',
		'find 9',
		'fix',
		'fix Z',
		'sort',
		'sort 200 待つ',
		'sort 401 犬',
		'wait',
		'wait 9 1',
		'wait 2 1',
		'stream',
		'stream 9 使う',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、思い出すで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['Web API', 'API キー', '環境変数', 'レート制限', '再試行', 'ストリーミング'])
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

it('判定 1 回目の直し：決まりの紙の数と仕事の分け方が、「見る」の説明と合う', () => {
	const { LIM, USE, burst } = lesson.calc;
	expect(USE.cap).toBeLessThanOrEqual(LIM.req);
	expect(USE.cap * USE.one).toBeLessThanOrEqual(LIM.tok);
	const s = lesson.tr.init();
	const steps =
		'find 1,fix B,fix C,sort 400 直す,sort 401 直す,sort 429 待つ,sort 503 待つ,wait 1 20,wait 2 1 2 4,stream 1 使う,stream 2 使わない';
	run(s, ...steps.split(','));
	const sheet = run(s, 'sheet');
	expect(sheet).toMatch(/3,300 トークン.*25 件で 82,500.*25 件まで/);
	expect(sheet).toMatch(/仕事 1：客の画面.*仕事 2：.*人が読み/);
	expect(sheet).toMatch(/仕事 1 はストリーミング。仕事 2 は、全部できてから/);
	expect(sheet).toMatch(/429 か 400/);
	expect(burst(300, 60, 1).rej).toBe(960); // 試すの札：待たない時と待つ時を、並べて言う
	expect(burst(300, 60, 2).rej).toBeLessThan(960);
	expect(src).not.toContain('少ない回数で済む');
});

it('判定 1 回目の直し：返事は、頼んだプログラムへ戻る。来ない返事は、札にしない。サーバは初出で言う', () => {
	expect(src).not.toMatch(/答え無し|秒、無し/);
	for (const w of ["'返事', '頼み', '返事', 'r'", "'返事', '頼み', '200', 'r'", "'鍵', '200', 'r'"])
		expect(src).toContain(w);
	expect(say(3)).toMatch(/サーバ（[^）]*コンピュータ）/);
});
