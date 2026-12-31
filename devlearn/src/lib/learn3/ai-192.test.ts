import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-192（AI 分野の第 111 回：画像や書類を読ませる）の並びと、頁の中の検算・10 枚を流した数、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-041.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Bill = { c: string; d: string; a: number; b: number; tax: number; tot: number };
type Run = { ok: number; man: number; bad: number };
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
		BILLS: Bill[];
		read: (i: number, size: number) => Bill;
		sums: (x: Bill) => string[];
		differ: (x: Bill, i: number) => string[];
		run10: (size: number, chk: boolean, led: boolean) => Run;
		tiles: (w: number, h: number) => number;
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

const src = readFileSync('src/learn3/lessons/ai-192.js', 'utf8');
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
const NO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

it('とは → 画像の入力 → 帳票 → 読み違い → 図表 → 検算 → 検算の外 → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-192');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '画像や書類を読ませるとは'],
		[1, '画像の入力とは'],
		[2, '帳票の読み取りとは'],
		[3, '読み違いとは'],
		[4, '図表の読み違いとは'],
		[5, '検算とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点を、最初のステップで言う（U-42）
});

it('検算：紙の 1〜9 枚目は計算が合い、10 枚目は紙の方が間違い。読み違えた数は、合わなくなる', () => {
	const { BILLS, read, sums } = lesson.calc;
	expect(BILLS.length).toBe(10);
	expect(NO.filter((n) => sums(BILLS[n - 1] as Bill).length)).toEqual([10]);
	expect(NO.filter((n) => sums(read(n, 1)).length)).toEqual([2, 4, 6, 10]);
	expect(read(2, 1).tot).toBe(17000);
	expect(read(4, 1).a).toBe(8000);
	expect(read(6, 1).tax).toBe(150);
	// 端数の処理は会社ごとに違うので、税の 1 円の違いは許す
	expect(sums({ c: 'x', d: '1/01', a: 105, b: 0, tax: 10, tot: 115 })).toEqual([]);
	expect(sums({ c: 'x', d: '1/01', a: 105, b: 0, tax: 11, tot: 116 })).toEqual([]);
});

it('控えと比べる：検算に出ない、会社の名前と日付の読み違いが見つかる', () => {
	const { read, sums, differ } = lesson.calc;
	expect(NO.filter((n) => differ(read(n, 1), n).length)).toEqual([7, 9]);
	for (const n of [7, 9]) expect(sums(read(n, 1))).toEqual([]);
	expect(say(6)).toMatch(/読み違いは 5 枚、紙の間違いは 1 枚.*検算で 4 枚、控えで 2 枚/);
});

it('画像の大きさ：升目の数と、読み違いの枚数が、文と合う', () => {
	const { tiles, read, BILLS, run10 } = lesson.calc;
	expect([tiles(500, 700), tiles(1000, 1400), tiles(1600, 2240)]).toEqual([450, 1800, 4640]);
	const miss = (z: number) =>
		NO.filter((n) => JSON.stringify(read(n, z)) !== JSON.stringify(BILLS[n - 1])).length;
	expect([miss(0), miss(1), miss(2)]).toEqual([8, 5, 2]);
	expect(say(1)).toMatch(/幅 500.*8 枚/);
	expect(say(1)).toMatch(/幅 1,600.*2 枚.*450 から 4,640/);
	expect((4640 * 300) / 1e6).toBeCloseTo(1.392, 3); // 約 1.4 円。1 万枚で約 1.4 万円
	expect(say(7)).toMatch(/4,640.*300 円.*約 1\.4 円.*約 1\.4 万円/);
	expect(run10(1, false, false)).toEqual({ ok: 4, man: 0, bad: 6 });
	expect(run10(1, true, false)).toEqual({ ok: 4, man: 4, bad: 2 });
	expect(run10(1, true, true)).toEqual({ ok: 4, man: 6, bad: 0 });
	expect(run10(2, true, true)).toEqual({ ok: 7, man: 3, bad: 0 });
	expect(say(7)).toMatch(/50 分.*6 枚.*18 分/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (z: number, c: number, l: number) =>
		Object.fromEntries(lesson.lab.results({ z, c, l }));
	const [p, q] = lesson.lab.preds;
	expect(see(1, 1, 0)['間違ったまま通る']).toBe('2 枚');
	expect(p?.opts[p.ans]).toContain('2 枚');
	expect(see(2, 1, 1)['人が見る']).toBe('3 枚');
	expect(q?.opts[q.ans]).toContain('3 枚');
	for (const z of [0, 1, 2])
		for (const c of [0, 1])
			for (const l of [0, 1])
				for (const v of Object.values(see(z, c, l)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：式を決め、検算し、紙を見て手を選び、控えと比べると、手順書が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'list')).toMatch(/17,000/);
	expect(run(s, 'sum')).toContain('まだ');
	expect(run(s, 'rule 合計 明細だけ')).toMatch(bad);
	expect(run(s, 'rule 税 合計の10%')).toMatch(bad);
	for (const c of ['rule 税 明細の10%', 'rule 合計 明細+税'])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	expect(run(s, 'match')).toContain('まだ');
	expect(run(s, 'sum')).toMatch(/合わない 4 枚/);
	expect(run(s, 'act 2 直す')).toContain('先に'); // 紙を見る前に決めない
	expect(run(s, 'look 2')).toMatch(/11,000/);
	expect(run(s, 'act 2 聞く')).toMatch(bad);
	for (const n of [2, 4, 6]) expect(run(s, `look ${n}`, `act ${n} 直す`)).toMatch(/正しい.*理由/);
	expect(run(s, 'look 10', 'act 10 直す')).toMatch(bad);
	expect(run(s, 'act 10 聞く')).toMatch(/正しい.*理由/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'match')).toMatch(/7\..*違う.*9\..*違う/);
	for (const n of [7, 9]) expect(run(s, `look ${n}`, `act ${n} 直す`)).toMatch(/正しい.*理由/);
	expect(run(s, 'act 1 直す')).toMatch(bad);
	const sheet = run(s, 'sheet');
	for (const w of [
		'画像の入力',
		'帳票の読み取り',
		'図表の読み違い',
		'検算',
		'控え',
		'人が見る',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'rule',
		'rule 犬 明細+税',
		'rule 税 犬',
		'look',
		'look 11',
		'act',
		'act 9 犬',
		'act 11 直す',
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
	for (const w of ['画像の入力', '帳票の読み取り', '図表の読み違い', '検算']) {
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
	expect(termOf('job', '請求書')).toBe('bill');
	expect(termOf('tool', '注文の控え')).toBe('ledger');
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

it('判定 1 回目の不合格を直した：初出の検算、1 枚の升目、OCR は字も取り出す、頼みと渡し方、素通りの例、PDF', () => {
	const { calc, lab, tr } = lesson;
	// 1-6：「検算」は、初めて出た所で意味を言う
	expect(say(0)).toMatch(/検算（[^）]+計算し直す事）/);
	// 2-3・2-4：升目の数は、1 枚の数と分かる
	expect(src).not.toMatch(/T2\('幅 (500|1,600)', '10 枚で', \[\['升目'/);
	expect(say(1)).toMatch(/1 枚の升目は 450 から 4,640/);
	// 2 のくわしく読む：スキャンしただけの PDF に、文字が別に渡るとは言わない
	expect(src).not.toContain('紙をスキャンした書類（PDF など）も');
	expect(src).toContain('紙をスキャンしただけの PDF');
	// 3-2：OCR は「合計」の字も取り出す
	expect(say(2)).not.toContain('数が並ぶだけ');
	expect(src).not.toContain("q2('11,000　1,000', '6,000　4,000')");
	// 9-1：升目に分けるのは、頼みの文に書く事ではない
	expect(src).toContain("['渡す画像', '渡し方', '読んだ結果']");
	expect(calc.TERM_OF['渡し方']).toBe('image');
	// 7 のくわしく読む：検算を通る例は、本当に通る（明細 1 と 2 の入れ替え、1 行と税と合計がそろって小さい）
	const b = calc.BILLS[0] as Bill;
	expect(calc.sums({ ...b, a: b.b, b: b.a })).toEqual([]);
	expect(calc.sums({ ...b, b: 0, tax: b.a / 10, tot: b.a + b.a / 10 })).toEqual([]);
	expect(calc.sums({ ...b, b: 0, tot: b.a + b.tax })).not.toEqual([]);
	expect(src).toContain('明細 1 と明細 2 を入れ替えて');
	// 試す：札の文は、その大きさで本当に残る読み違いだけを言う
	const draw = (lab as unknown as { note2: (q: Record<string, number>) => string[] }).note2;
	expect(draw({ z: 2, c: 1, l: 0 }).join()).toMatch(/^(?!.*日付).*名前/);
	expect(draw({ z: 1, c: 1, l: 0 }).join()).toContain('名前と日付');
	expect(draw({ z: 2, c: 0, l: 1 }).join()).not.toContain('日付');
	// やってみる：直した後は「読んだ値」と呼ばない。読み違えた欄は、必ず板に出る
	const s = tr.init();
	for (const c of ['rule 税 明細の10%', 'rule 合計 明細+税', 'sum', 'look 4']) tr.run(c, s);
	const see = (tr as unknown as { seen: (s: State) => { keys: string[]; name: string } }).seen;
	expect(see(s)).toMatchObject({ name: '読んだ値' });
	expect(see(s).keys).toContain('a');
	tr.run('act 4 直す', s);
	expect(see(s).name).toBe('直した値');
	expect(tr.run('list', s).out[0]?.o).toContain('直した');
	const again = (tr.run('look 4', s).out ?? []).map((x) => x.o).join();
	expect(again).toContain('直した値は、紙の通り');
	expect(again).not.toContain('読んだ値は、紙の通り');
	tr.run('look 6', s);
	expect(see(s).keys).toContain('tax');
});
