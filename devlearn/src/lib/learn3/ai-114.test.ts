import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-114（AI 分野の第 112 回：もっともらしい誤り）の並びと、頁の中の 10 の質問を流した数、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-192.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Run = { ok: number; unk: number; man: number; bad: number };
type Line = { t: string; src: number; real: string };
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
		QS: { kind: string }[];
		run10: (doc: number, idk: number, chk: number) => Run;
		RULE: Record<number, string>;
		DRAFT: Line[];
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

const src = readFileSync('src/learn3/lessons/ai-114.js', 'utf8');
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
it('とは → なぜ → 知識の期限 → 根拠の提示 → 落とし穴 → 減らす頼み方 → 人の確認 → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-114');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'ハルシネーションとは'],
		[2, '知識の期限とは'],
		[3, '根拠の提示とは'],
		[6, '人の確認とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには.*根拠（[^）]+）/); // 到達点。初めて出る言葉は、その場で説明する（U-42・U-04）
	expect(say(1)).toMatch(/75%.*26%.*24%.*22%/); // 公式の頁の数
	expect(say(7)).toMatch(/52%/);
	expect(say(7)).toMatch(/17〜33%/);
});

it('10 の質問：資料・「分からない」・照らす、を重ねると誤りが減る。文の数と合う', () => {
	const { run10, QS } = lesson.calc;
	expect(QS.length).toBe(10);
	expect(run10(0, 0, 0)).toEqual({ ok: 4, unk: 0, man: 0, bad: 6 });
	expect(run10(0, 1, 0)).toEqual({ ok: 4, unk: 3, man: 0, bad: 3 });
	expect(run10(1, 0, 0)).toEqual({ ok: 8, unk: 0, man: 0, bad: 2 });
	expect(run10(1, 1, 0)).toEqual({ ok: 8, unk: 1, man: 0, bad: 1 });
	expect(run10(1, 1, 1)).toEqual({ ok: 8, unk: 1, man: 1, bad: 0 });
	expect(run10(0, 0, 1)).toEqual(run10(0, 0, 0)); // 根拠が無いと、照らす先が無い
	expect(say(5)).toMatch(/6 つから 3 つ.*1 つになりました/);
	expect(say(7)).toMatch(/1 つ 6 分で 60 分.*1 つ 1 分で 10 分/);
});

it('案内文 8 つの中に、誤りは 3 つ：中身が違う 2 つ、元の場所が無い 1 つ', () => {
	const { DRAFT, RULE } = lesson.calc;
	expect(DRAFT.length).toBe(8);
	expect(DRAFT.flatMap((x, i) => (x.real === '合う' ? [] : [`${i + 1}${x.real}`]))).toEqual([
		'4違う',
		'5違う',
		'7無い'
	]);
	for (const x of DRAFT) expect(x.src in RULE).toBe(x.real !== '無い');
	expect(say(0)).toMatch(/8 つ.*3 つ/);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (d: number, u: number, c: number) =>
		Object.fromEntries(lesson.lab.results({ d, u, c }));
	const [p, q] = lesson.lab.preds;
	expect(see(0, 1, 0)['誤ったまま届く']).toBe('3 つ');
	expect(p?.opts[p.ans]).toContain('3 つ');
	expect(see(1, 1, 0)['誤ったまま届く']).toBe('1 つ');
	expect(q?.opts[q.ans]).toContain('1 つ');
	for (const d of [0, 1])
		for (const u of [0, 1])
			for (const c of [0, 1])
				for (const v of Object.values(see(d, u, c)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：根拠を開いて照らし、3 つの誤りを直し、だれが確かめるかを決めると、決まりの紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'list')).toMatch(/第 8 条/);
	expect(run(s, 'say 4 違う')).toContain('先に'); // 根拠を見る前に決めない
	expect(run(s, 'ask 7')).toMatch(/はい.*第 8 条.*確かめた事にならない/);
	expect(run(s, 'look 4')).toMatch(/10 日以内/);
	expect(run(s, 'say 4 合う')).toMatch(bad);
	expect(run(s, 'say 4 違う')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 7 消して聞く')).toContain('まだ');
	expect(run(s, 'look 5', 'say 5 違う')).toMatch(/正しい.*許可/);
	expect(run(s, 'look 7', 'say 7 違う')).toMatch(bad);
	expect(run(s, 'say 7 無い')).toMatch(/正しい.*理由/);
	for (const n of [1, 2, 3, 6, 8])
		expect(run(s, `look ${n}`, `say ${n} 合う`)).toMatch(/正しい.*理由/);
	expect(run(s, 'who 係')).toContain('まだ');
	expect(run(s, 'fix 7 直す')).toMatch(bad);
	expect(run(s, 'fix 4 直す', 'fix 5 直す', 'fix 7 消して聞く')).toMatch(/正しい.*理由/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'who LLM')).toMatch(bad);
	expect(run(s, 'who 社員')).toMatch(bad);
	expect(run(s, 'who 係')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['ハルシネーション', '知識の期限', '根拠の提示', '人の確認', '分からない', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'say',
		'say 1 犬',
		'say 11 合う',
		'look',
		'look 11',
		'fix',
		'fix 4 犬',
		'fix 1 直す',
		'who',
		'who 犬',
		'ask',
		'ask 1',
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
	for (const w of ['ハルシネーション', '知識の期限', '根拠の提示', '人の確認']) {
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
	expect(termOf('job', '質問')).toBe('ask');
	expect(termOf('tool', '旅費の規程')).toBe('rule');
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

it('判定 1 回目の直し：0 にならない理由は「気付かずに書く誤り」。控えた 52% を悪い例にしない。直した後は、直した文を返す', () => {
	const s8 = lesson.steps[7];
	expect(s8?.now[1]?.[2]).toMatch(/古い答え.*条件/);
	expect(src).not.toMatch(/どこにも書いていない事は、大きなモデル|控えすぎ/);
	expect(src).toMatch(/控えれば、誤りは避けられる/); // 出典の言う事を、逆にしない
	expect(say(7)).toMatch(/52%.*人が調べます/);
	expect(src).not.toContain('返事を信じました');
	expect(say(5)).not.toContain('3 つを重ねても');
	const s = lesson.tr.init();
	for (const [n, h] of ['合う', '合う', '合う', '違う', '違う', '合う', '無い', '合う'].entries())
		run(s, `look ${n + 1}`, `say ${n + 1} ${h}`);
	run(s, 'fix 4 直す', 'fix 7 消して聞く');
	expect(run(s, 'look 4')).toMatch(/10 日以内です/);
	expect(run(s, 'look 4')).not.toContain('30 日');
	expect(run(s, 'say 4 違う')).toContain('もう');
	expect(run(s, 'ask 7')).not.toContain('はい');
	expect(run(lesson.tr.init(), 'look 7')).toContain('第 6 条で終わっている');
});
