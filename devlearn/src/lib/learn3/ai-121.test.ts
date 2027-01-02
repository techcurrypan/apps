import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-121（AI 分野の第 122 回：資料を分ける）の並びと、頁の中の分け方（長さ・重なり・見出し・親）と当たる割合の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-120.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Hit = { q: string; ok: boolean; t: { g: string } };
type Run = { C: unknown[]; r: Hit[]; n: number; hit: number; len: number; near: number };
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
		QS: [string, ...unknown[]][];
		DOC: string;
		LEN: number;
		P3: number;
		ANS: number;
		cut: (L: number, o?: number) => { s: string }[];
		test: (C: unknown[]) => Run;
		RUN: Record<string, Run>;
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

const src = readFileSync('src/learn3/lessons/ai-121.js', 'utf8');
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
	Set,
	Map
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${src}\n}`, { ctx });
const lesson = lessons[0] as Lesson;
const { QS, DOC, LEN, P3, ANS, cut, test, RUN } = lesson.calc;
const R = (k: string) => RUN[k] as Run;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const beat = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('チャンクとは → 短すぎ → 長すぎ → 重なり → 見出し → 親を返す → 選び方 → 測る → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-121');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'チャンクとは'],
		[3, '重なりとは'],
		[4, '見出しで分けるとは'],
		[5, '親の文書を返すとは'],
		[7, '当たる割合とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('分け方ごとの当たり・渡す字・かけらの数が、本文の数と合う', () => {
	expect(LEN).toBe(DOC.length);
	const see = (k: string) => [R(k).hit, R(k).len, R(k).n];
	expect(see('c20')).toEqual([3, 20, 29]);
	expect(see('c60')).toEqual([6, 60, 10]);
	expect(see('c200')).toEqual([9, 200, 3]);
	expect(see('l15')).toEqual([10, 60, 13]);
	expect(see('l20')).toEqual([9, 60, 14]);
	expect(see('hd')).toEqual([10, 40, 16]);
	expect(see('one')).toEqual([5, 18, 32]);
	expect(see('par')).toEqual([10, 40, 32]);
	for (const [i, j, k] of [
		[1, 2, 'c20'],
		[2, 2, 'c200'],
		[3, 2, 'c60'],
		[3, 3, 'l15'],
		[3, 4, 'l20'],
		[4, 2, 'hd'],
		[5, 2, 'one'],
		[5, 3, 'par']
	] as const)
		expect(beat(i, j)).toContain(`${R(k).hit} 問`);
	expect(R('c20').near > R('c60').near && R('c60').near > R('c200').near).toBe(true); // 長いほど、近さが薄まる
});

it('分けた文をつなぐと元に戻り、重なりは前の終わりと次の頭が同じ字になる', () => {
	expect(
		cut(60)
			.map((c) => c.s)
			.join('')
	).toBe(DOC);
	const C = cut(60, 15);
	for (let i = 1; i < C.length; i++)
		expect(C[i]?.s.startsWith((C[i - 1]?.s ?? '').slice(-15))).toBe(true);
});

it('宿の質問：60 字では「12,000 円まで」で終わり、15 字重ねると「課長の許し」まで出る。答えの文は 19 字', () => {
	const got = (k: string) => R(k).r[1]?.t.g ?? '';
	expect(QS[1]?.[0]).toContain('12,000 円を超える');
	expect(got('c60')).toMatch(/12,000 円までです$/);
	expect(got('c20')).toContain('12,000 円まで');
	expect(got('c20')).not.toContain('課長');
	expect(got('l15')).toContain('先に課長の許し');
	expect(got('l20')).not.toContain('課長の許し'); // 同じ文が 2 つのかけらに入り、答えの無い方が先に出る
	expect(got('hd')).toContain('先に課長の許し');
	expect(ANS).toBe(19);
	expect(
		R('c200')
			.r.filter((x) => !x.ok)
			.map((x) => x.q)
			.join()
	).toContain('会社の車');
	expect(P3).toBe(2);
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (m: number, L: number, o: number) =>
		Object.fromEntries(lesson.lab.results({ m, L, o }));
	const [a, b] = lesson.lab.preds;
	expect(see(0, 1, 0)['当たる割合']).toBe('60%');
	expect(see(0, 0, 0)['当たる割合']).toBe('30%');
	expect(a?.opts[a.ans]).toContain('3 問');
	expect(see(0, 0, 2)['当たる割合']).toBe('20%');
	expect(b?.opts[b.ans]).toContain('2 問');
	for (const m of [0, 1, 2])
		for (const L of [0, 1, 2])
			for (const o of [0, 1, 2]) {
				for (const v of Object.values(see(m, L, o)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
				expect(lesson.calc.labWhy({ m, L, o }).length).toBe(2); // 札が板に重ならない
			}
});

it('やってみる：質問 → 測る → 長さ → 重なり → 渡す物 → 選ぶ、の順に進むと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of ['test', 'size 20', 'lap 15', 'way 親', 'pick 見出し', 'sheet'])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'ask')).toMatch(/12,000 円までです.*入っていない.*超える時は/);
	expect(run(s, 'test')).toContain('10 問中 6 問');
	expect(run(s, 'size 20')).toContain('10 問中 3 問');
	expect(run(s, 'lap 15')).toContain('まだ');
	expect(run(s, 'size 200')).toContain('10 問中 9 問');
	expect(run(s, 'way 親')).toContain('まだ');
	expect(run(s, 'lap 15')).toContain('10 問中 10 問');
	expect(run(s, 'lap 20')).toContain('10 問中 9 問');
	expect(run(s, 'way 1 文')).toContain('10 問中 5 問');
	expect(run(s, 'way 親')).toContain('10 問中 10 問');
	expect(run(s, 'pick 見出し')).toContain('まだ');
	expect(run(s, 'way 見出し')).toContain('平均 40 字');
	for (const c of ['pick 200字', 'pick 重なり', 'pick 親']) expect(run(s, c)).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'pick 見出し')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['結論', '6 問から 10 問', '渡す字', '30 問', '残る心配', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of ['size', 'size 7', 'lap', 'lap 9', 'way', 'pick', 'list', 'foo', 'help', 'reset'])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	expect(run(s, 'test')).toContain('まだ'); // はじめに戻る
	expect(test(cut(60)).hit).toBe(6);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of ['チャンク', '重なり', '見出しで分ける', '親の文書を返す']) {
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
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Faiss|pgvector|Postgres|Elastic|Cloudflare|Vectorize|Qdrant|Pinecone|Milvus|MongoDB|Azure|hnswlib|pypdf|pdfplumber|Tesseract|Unstructured|Adobe|LangChain|Bedrock|Chroma/i.test(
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
	expect(cur.lessons.find((l) => l.id === 'ai-121')?.n).toBe(122);
});

it('判定 1 回目の直し：「当たり」の決まりを先に言う。見出しのかけらは、重なりより多く、親より少ない。選ぶ条件に「当たりが同じなら」がある', () => {
	expect(beat(0, 5)).toContain('渡したかけらに答えが入る割合（当たる割合）');
	expect(beat(1, 2)).toMatch(/答えの字が全部あれば「当たり」です.*10 問中 3 問/);
	expect(R('hd').n > R('l15').n && R('hd').n < R('par').n).toBe(true);
	expect(beat(7, 4)).toMatch(/親はかけらが 32 個と多いので、16 個の見出し/);
	expect(src).not.toContain('かけらも少なく済む');
	expect(src).toContain('同じ質問で比べ、当たりが同じなら、渡す字が少ない方へ');
});
