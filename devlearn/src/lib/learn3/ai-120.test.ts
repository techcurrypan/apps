import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-120（AI 分野の第 121 回：資料を取り込む）の並びと、頁の中の取り込み（表・見出し・重複・OCR）の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-119.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Row = { s: string; v: number[]; c: string; pg: number; r: string };
type Opt = { t?: number; h?: number; d?: number; o?: number };
type Q = { n: number; w: string; k: string[]; a: number[] };
type Lesson = {
	id: string;
	steps: {
		short: string;
		aim: string;
		layout: Record<string, number[]>;
		now: [number, string, string][];
		paras: { h: string }[];
		metrics: Record<string, string>;
	}[];
	calc: {
		QS: Q[];
		MIS: number;
		CONF: number;
		build: (o?: Opt) => Row[];
		find: (S: Row[], q: Q, k?: number) => Row[];
		cand: (S: Row[], q: Q) => number[];
		ans: (S: Row[], q: Q) => { ok: boolean; s: string };
		labWhy: (p: Record<string, number>) => string[];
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

const src = readFileSync('src/learn3/lessons/ai-120.js', 'utf8');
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
const { QS, MIS, CONF, build, find, cand, ans } = lesson.calc;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const beat = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
const q = (n: number) => QS[n - 1] as Q;
const top = (o: Opt, n: number) => find(build(o), q(n)).map((x) => x.s);
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('取り込みとは → 取り出し → OCR → 表 → 見出しと頁 → 重複 → 道の選び方 → 答えの確かめ → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-120');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '資料の取り込みとは'],
		[1, '文字の取り出しとは'],
		[2, 'OCR とは'],
		[3, '表の扱いで大事なのは'],
		[4, '見出しと頁を残すとは'],
		[5, '重複の除去とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('直すほど、答えの候補が 4 → 2 → 1 と減る。見出しまで直すと 7,000 円に決まる', () => {
	expect(cand(build({ d: 1 }), q(1))).toEqual([3000, 12000, 7000, 20000]);
	expect(cand(build({ t: 1, d: 1 }), q(1))).toEqual([3000, 7000]);
	expect(cand(build({ t: 1, h: 1, d: 1 }), q(1))).toEqual([7000]);
	expect(beat(4, 2)).toContain('3,000 円と 7,000 円の 2 つ');
	expect(beat(4, 3)).toContain('7,000 円の 1 つ');
	expect(cand(build({ h: 1, d: 1 }), q(1))).toEqual([7000, 20000]); // 表だけ崩れたまま
	expect(beat(3, 2)).toContain('候補は 2 つ');
});

it('重複：同じ PDF が 3 か所だと日当の文が 3 件並び、宿泊が出ない。1 つにすると両方出る', () => {
	expect(new Set(top({ t: 1, h: 1 }, 2)).size).toBe(1);
	expect(ans(build({ t: 1, h: 1 }), q(2)).ok).toBe(false);
	expect(top({ t: 1, h: 1, d: 1 }, 2).slice(0, 2)).toEqual([
		'国内出張　課長の日当：3,000 円',
		'国内出張　課長の宿泊：12,000 円'
	]);
	expect(ans(build({ t: 1, h: 1, d: 1 }), q(2)).ok).toBe(true);
	expect(beat(5, 2)).toContain('日当の文が 3 件');
	expect(beat(5, 3)).toMatch(/3,000 円.*12,000 円/);
});

it('OCR：読み違いを直さないと、見出しまで直しても、違う金額が答えになる', () => {
	expect(MIS).toBe(1000);
	expect(ans(build({ t: 1, h: 1, d: 1, o: 1 }), q(1))).toMatchObject({ ok: false, s: '1,000 円' });
	expect(beat(2, 4)).toContain('7,000 を、1,000');
	expect(beat(2, 4)).toContain(`${CONF}`);
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (t: number, h: number, d: number, n: number) =>
		Object.fromEntries(lesson.lab.results({ t, h, d, q: n }));
	const [a, b] = lesson.lab.preds;
	expect(see(1, 0, 0, 1)['答え']).toBe('決められない');
	expect(lesson.calc.ans(build({ t: 1 }), q(1)).s).toContain('3,000 か 7,000');
	expect(a?.opts[a.ans]).toContain('3,000 円と 7,000 円の 2 つ');
	expect(see(1, 1, 0, 2)).toMatchObject({ 答え: '日当だけ', 文の種類: '3 件中 1 種類' });
	expect(b?.opts[b.ans]).toContain('宿泊が出ない');
	expect(see(1, 1, 1, 1)['答え']).toBe('7,000 円');
	expect(see(1, 1, 1, 2)['答え']).toBe('日当と宿泊');
	for (const t of [0, 1])
		for (const h of [0, 1])
			for (const d of [0, 1])
				for (const n of [1, 2]) {
					for (const v of Object.values(see(t, h, d, n)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
					const w = lesson.calc.labWhy({ t, h, d, q: n });
					expect(w.length).toBeGreaterThan(0);
					expect(w.length).toBeLessThanOrEqual(3); // 札が板に重ならない
				}
});

it('やってみる：質問 → 8 頁を読む → 数を直す → 表 → 見出し → 重複 → 確かめ、の順に進むと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of ['read 8 OCR', 'fix 課長 7000', 'table 見出し', 'head 付ける', 'dedup 中身'])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'check')).toContain('まだ');
	expect(run(s, 'ask 1')).toMatch(/決められない.*0 字のまま/);
	expect(run(s, 'read 8 取り出し')).toMatch(bad);
	expect(run(s, 'read 8 OCR')).toMatch(/正しい.*1,000 20,000.*0.58.*理由/);
	expect(run(s, 'fix 課長 1000')).toMatch(bad);
	expect(run(s, 'fix 課長 7,000')).toMatch(/正しい.*理由.*3 件の外にも.*7,000 20,000.*4 つの数/);
	expect(run(s, 'table 行だけ')).toMatch(bad);
	expect(run(s, 'table 見出し')).toMatch(
		/正しい.*3 件の外にも、同じだけ合う文：課長の日当：7,000 円.*3,000 か 7,000.*理由/
	);
	expect(run(s, 'head 外す')).toMatch(bad);
	expect(run(s, 'dedup 中身')).toContain('まだ');
	expect(run(s, 'head 付ける')).toMatch(/正しい.*答え：7,000 円.*理由/);
	expect(run(s, 'ask 2')).toContain('日当だけ');
	expect(run(s, 'dedup 名前')).toMatch(bad);
	expect(run(s, 'dedup 中身')).toMatch(/正しい.*12,000 円.*日当と宿泊/);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'check')).toMatch(
		/直す前（8 頁は 0 字）：決められない（3,000 か 12,000）.*4 つの数.*3,000 か 7,000.*付けた後：7,000 円.*全部直した後：3,000 円 と 12,000 円/
	);
	const sheet = run(s, 'sheet');
	for (const w of [
		'結論',
		'0 字',
		'OCR',
		'見出し',
		'同じ中身',
		'8 頁',
		'10 頁',
		'持ち主',
		'読み違い',
		'例'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'ask',
		'ask 9',
		'read',
		'fix',
		'table',
		'head',
		'dedup',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	expect(run(s, 'check')).toContain('まだ'); // はじめに戻る
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of ['文字の取り出し', '表の扱い', 'OCR', '見出しと頁', '重複の除去']) {
		expect(seen).toContain(w);
		expect(asked).toContain(w);
	}
});

it('思い出す：答えの番号は選択肢の中にあり、片寄らない。talk と qa がある（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	for (const x of picks) expect((x.opts?.[x.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((x) => x.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((x) => x.role === 'talk')).toBe(true);
	expect(lesson.quiz.filter((x) => x.role === 'qa').length).toBeGreaterThanOrEqual(2);
});

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。会社や道具の名前を出さない', () => {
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
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Faiss|pgvector|Postgres|Elastic|Cloudflare|Vectorize|Qdrant|Pinecone|Milvus|MongoDB|Azure|hnswlib|pypdf|pdfplumber|Tesseract|Unstructured|Adobe/i.test(
				l
			)
		)
	).toEqual([]);
});

it('物の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある。次の回の番号が目次と合う', () => {
	const { termOf, TERM_OF, NM } = lesson.calc;
	expect(termOf('db', '探す道具')).toBe('seek');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	expect(NM.length).toBe(8);
	for (const st of NM) {
		expect(st.length).toBe(6);
		for (const names of st) {
			expect(new Set(names).size).toBe(names.length);
			for (const w of names.slice(0, -1)) expect(Object.keys(TERM_OF)).toContain(w);
		}
	}
	const cur = JSON.parse(readFileSync('docs/ai-curriculum.json', 'utf8')) as {
		lessons: { n: number; id: string }[];
	};
	expect(cur.lessons.find((l) => l.id === 'ai-120')?.n).toBe(121);
});

it('判定 1 回目の直し：同じ頁が「取れる」と「0 字」の両方にならない。章の名前・直す前の数・読み違いの言い分がそろう', () => {
	expect(beat(0, 3)).toMatch(/国内出張.*課長 3,000 12,000/); // 海外の 8 頁は、絵で 0 字
	expect(beat(0, 3)).not.toContain('7,000');
	expect(beat(6, 2)).toContain('見出しは後で付けます');
	expect(beat(7, 2)).toMatch(/数だけ直した.*4 つ/);
	expect(cand(build({ o: 1 }), q(1))).toEqual([3000, 12000, 1000, 20000]); // 読んだだけだと、7,000 はまだ出ない
	expect(src).not.toContain("['読み違い', v(2, 'LLM')]");
	expect(src).not.toContain('違う文の数');
	expect(src).toContain("['数だけ', `${K0.length} つ`]"); // 何も直していない時は 2 つ。4 つは、数だけ直した時
	expect(src).not.toContain('見出し 無し');
	expect(lesson.calc.ans(build({ o: 0 }), q(1)).s).toContain('3,000 か 12,000'); // 8 頁が 0 字の時は、国内の 2 つだけ
});
