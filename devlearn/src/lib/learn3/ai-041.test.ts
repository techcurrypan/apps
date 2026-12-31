import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-041（AI 分野の第 110 回：答えの形を決める）の並びと、頁の中の検査・10 通を流した数、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-113.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Mail = { m: string; a: string; b?: string; n: number };
type Run = { ok: number; stop: number; man: number; bad: number };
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
		MAILS: Mail[];
		violate: (raw: string) => string[];
		differ: (mail: string, raw: string) => boolean;
		run10: (way: number, nul: boolean, chk: boolean, re: number) => Run;
		shaped: (way: number, re: number) => number;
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

const src = readFileSync('src/learn3/lessons/ai-041.js', 'utf8');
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

it('とは → JSON → 構造化出力 → スキーマ → 無い時の値 → 検査 → 形と中身 → 限界 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-041');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '答えの形を決めるとは'],
		[1, 'JSON とは'],
		[2, '構造化出力とは'],
		[3, 'JSON スキーマとは'],
		[5, '検査とやり直しとは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点を、最初のステップで言う（U-42）
});

it('形の検査：文字の数・欠け・一覧に無い品・余計な項目・前置きを見つけ、正しい答えと null は通す', () => {
	const { violate, MAILS } = lesson.calc;
	expect(violate('{"品": "ノート", "数": 2, "日": "01-08"}')).toEqual([]);
	expect(violate('{"日": null, "数": 2, "品": "ノート"}')).toEqual([]); // 並ぶ順は問わない
	expect(violate('{"品": "ペン", "数": "3 本", "日": "01-09"}').join()).toMatch(/数は整数/);
	expect(violate('{"品": "ペン", "数": 3}').join()).toMatch(/「日」が無い/);
	expect(violate('{"品": "のり", "数": 3, "日": null}').join()).toMatch(/品は、/);
	expect(violate('{"品": "ペン", "数": 3, "日": null, "備考": "急ぎ"}').join()).toMatch(
		/「備考」は、決まりに無い/
	);
	expect(violate('はい。{"品": "ペン"}')).toEqual(['JSON として読めない']);
	for (const x of ['null', '[]', '3']) expect(violate(x).length).toBe(1);
	expect(MAILS.map((x) => violate(x.a).length > 0)).toEqual([false, true, true, true, false, true]);
	for (const x of MAILS) if (x.b) expect(violate(x.b)).toEqual([]);
});

it('中身の検査：形が合格でも、メールに無い数を見つける', () => {
	const { differ, MAILS } = lesson.calc;
	expect(MAILS.map((x) => differ(x.m, x.b ?? x.a))).toEqual([
		false,
		false,
		false,
		false,
		true,
		false
	]);
});

it('10 通を流した数：文に出した数が、計算と合う', () => {
	const { run10, shaped } = lesson.calc;
	expect([shaped(1, 0), shaped(1, 1), shaped(1, 2), shaped(2, 0)]).toEqual([7, 9, 10, 10]);
	expect(say(2)).toMatch(/10 通.*7 通/);
	expect(say(5)).toMatch(/10 通のうち 3 通.*1 回.*2 通.*2 回目.*1 通/);
	for (const w of [0, 1, 2])
		for (const n of [false, true])
			for (const c of [false, true])
				for (const r of [0, 1, 2, 3]) {
					const x = run10(w, n, c, r);
					expect(x.ok + x.stop + x.man + x.bad).toBe(10);
				}
	expect(run10(0, true, true, 3).man).toBe(10);
	expect(run10(1, false, false, 3)).toEqual({ ok: 4, stop: 3, man: 0, bad: 3 });
	expect(run10(1, true, true, 2)).toEqual({ ok: 9, stop: 0, man: 0, bad: 1 });
	expect(run10(2, true, true, 2)).toEqual({ ok: 9, stop: 0, man: 0, bad: 1 }); // 形を決めても、読み違いは残る
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (w: number, n: number, c: number, r: number) =>
		Object.fromEntries(lesson.lab.results({ w, n, c, r }));
	const [p, q] = lesson.lab.preds;
	expect(see(2, 0, 1, 2)['間違って入った']).toBe('3 通');
	expect(p?.opts[p.ans]).toContain('3 通');
	expect(see(2, 1, 1, 2)['間違って入った']).toBe('1 通');
	expect(q?.opts[q.ans]).toContain('1 通');
	for (const w of [0, 1, 2])
		for (const n of [0, 1])
			for (const c of [0, 1])
				for (const r of [0, 1, 2, 3])
					for (const v of Object.values(see(w, n, c, r)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
});

it('やってみる：形の決まりを書き、違反を見つけ、伝えて直し、中身も比べると、設計書が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'list')).toMatch(/ペンを 3 本/);
	expect(run(s, 'check')).toContain('まだ');
	expect(run(s, 'rule 数 選択肢')).toMatch(bad);
	expect(run(s, 'rule 日 日付')).toMatch(bad);
	for (const c of ['rule 品 選択肢', 'rule 数 整数', 'rule 日 日付か空'])
		expect(run(s, c)).toMatch(/正しい.*理由/);
	expect(run(s, 'ask 2 伝える')).toContain('まだ');
	expect(run(s, 'check')).toMatch(/違反 4 通/);
	expect(run(s, 'ask 1 伝える')).toMatch(bad);
	expect(run(s, 'ask 2 もう一度')).toMatch(bad);
	expect(run(s, 'ask 2 人へ')).toMatch(bad);
	expect(run(s, 'compare')).toContain('まだ');
	for (const n of [2, 3, 4, 6]) expect(run(s, `ask ${n} 伝える`)).toMatch(/正しい.*理由/);
	expect(run(s, 'check')).toMatch(/違反 0 通/);
	expect(run(s, 'ask 5 人へ')).toContain('まだ');
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'compare')).toMatch(/5\..*無い/);
	expect(run(s, 'ask 5 もう一度')).toMatch(bad);
	expect(run(s, 'ask 5 人へ')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['構造化出力', 'JSON スキーマ', '検査とやり直し', '2 回', '人へ', '中身', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'rule',
		'rule 犬 整数',
		'rule 数 犬',
		'ask',
		'ask 9 伝える',
		'ask 1 犬',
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
	for (const w of ['構造化出力', 'JSON スキーマ', '検査とやり直し']) {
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
	expect(termOf('job', 'メール')).toBe('mail');
	expect(termOf('tool', 'スキーマ')).toBe('schema');
	expect(termOf('job', '頼み')).toBe('ask');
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

it('判定 1 回目の直し：直らないのは「無い時の答えを選べない形」だけ。係が見る物を、少なく言わない', () => {
	expect(lesson.steps[5]?.callout[1]).toMatch(/null も「その他」も選べない形/); // やってみるの 3・4 は 1 回で直る
	expect(say(2)).not.toMatch(/文字の数/); // 字数と読まれる
	expect(lesson.steps[1]?.now[2]?.[2]).toMatch(/3 とそのまま.*"3" のように/); // 図の値とそろえる
	expect(src).not.toMatch(/検査：\$\{b\.c \? `\$\{b\.r\} 回`/); // 「検査：0 回」は、検査をしていないと読まれる
	expect(src).toMatch(/守る API と、断る・無視する API/); // 数の大きさ・字の長さは、API で分かれる
	const q = lesson.quiz.find((x) => x.q.includes('もう人が見なくても'));
	for (const w of ['数が合わない', 'その他', '日が無い', '直らない'])
		expect(q?.opts?.[q.ans ?? 0]).toContain(w);
	const s = lesson.tr.init();
	const out = run(
		s,
		'rule 品 選択肢',
		'rule 数 整数',
		'rule 日 日付か空',
		'check',
		'ask 2 伝える',
		'ask 3 伝える',
		'ask 4 伝える',
		'ask 6 伝える',
		'compare',
		'ask 5 人へ',
		'sheet'
	);
	expect(out).toMatch(/結論：[^|]*合わない物[^|]*「その他」[^|]*日が無い物[^|]*直らない物/);
	expect(out).toMatch(/係が見るのは 3 通/);
});
