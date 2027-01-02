import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-122（AI 分野の第 124 回：言葉で探す・両方で探す）の並びと、頁の中の探し方（言葉＝BM25・意味・両方＝RRF）の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-194.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Q = [string, string, Record<string, number>, number, number, number];
type Hit = { i: number; j: number; t: string; n: number; a?: number; b?: number };
type Run = { r: { q: string; at: number; ok: boolean; kd: number }[]; all: number; hit: number };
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
		RUN: [Run, Run, Run];
		RAW: [Run, Run, Run];
		byWord: (q: Q, even?: boolean) => Hit[];
		byMean: (q: Q) => Hit[];
		byBoth: (q: Q, even?: boolean, k?: number) => Hit[];
		rr: (r: number, k?: number) => number;
		place: (L: Hit[], q: Q) => number;
		test: (w: number, k?: number, even?: boolean) => Run;
		kindHit: (w: number, m: number) => number;
		idf: (w: string) => number;
		tf: (f: number, len?: number) => number;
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
		metrics: (s: State) => { ans: string };
		tasks: { t: string; ok: (s: State) => boolean }[];
	};
	terms: Record<string, unknown>;
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[]; why?: string }[];
};

const src = readFileSync('src/learn3/lessons/ai-122.js', 'utf8');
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
const { QS, RUN, RAW, byWord, byMean, byBoth, rr, place, test, kindHit, idf, tf } = lesson.calc;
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

const ask = (n: number) => QS[n] as Q;

it('2 つの探し方 → キーワード検索 → BM25 → 得意と苦手 → ハイブリッド検索 → 順位の統合 → 限界 → 進め方 → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-122');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '言葉で探すとは'],
		[1, 'キーワード検索とは'],
		[2, 'BM25 とは'],
		[4, 'ハイブリッド検索とは'],
		[5, '順位の統合 (RRF) とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('言葉 6 問・意味 6 問・両方 9 問。外れる質問の種類が逆になる。本文の数と合う', () => {
	expect(RUN.map((r) => r.hit)).toEqual([6, 6, 9]);
	expect([0, 1, 2].map((w) => [0, 1, 2].map((m) => kindHit(w, m)))).toEqual([
		[4, 0, 2],
		[0, 4, 2],
		[3, 4, 2]
	]);
	expect(beat(3, 0)).toMatch(/正しい文が 1 位なら「当たり」.*6 問ずつ/);
	expect(beat(3, 2)).toMatch(/4 問です。言葉は 4 問とも当たり、意味は 0 問/);
	expect(beat(3, 3)).toMatch(/4 問です。言葉は 0 問、意味は 4 問とも/);
	expect(beat(3, 4)).toMatch(/2 問は.*2 問とも/);
	expect(beat(4, 4)).toMatch(/6 問だった.*9 問.*1 問だけ/);
	expect([1, 2, 3].map((k) => test(2, k).hit)).toEqual([9, 10, 10]);
	expect(beat(6, 4)).toMatch(/9 問.*10 問/);
});

it('本文の例は、計算の結果そのもの（F-202・返品・保証・E-05）', () => {
	const at = (n: number) =>
		[byWord(ask(n)), byMean(ask(n)), byBoth(ask(n))].map((L) => place(L, ask(n)));
	expect(at(0)).toEqual([1, 2, 1]); // F-202：言葉 1 位・意味 2 位 → 1 位
	expect(byMean(ask(0))[0]?.t).toContain('F-210');
	expect(byWord(ask(0)).length).toBe(1); // 「F-202」を引くと 1 つだけ。「値段」の語はどの文にも無い
	expect(byWord(ask(6)).length).toBe(0); // 返品：言葉は何も出ない
	expect(byMean(ask(6))[0]?.t).toContain('返品は');
	expect(at(8)).toEqual([1, 1, 1]);
	expect(at(2)).toEqual([1, 4, 2]); // E-05：両方にすると 2 位に下がる
	const [a, b] = byBoth(ask(2));
	expect([a?.t.slice(0, 4), a?.a, a?.b, b?.t.slice(0, 4), b?.a, b?.b]).toEqual([
		'E-04',
		2,
		1,
		'E-05',
		1,
		4
	]);
	expect(beat(6, 2)).toMatch(/言葉で 1 位、意味で 4 位.*2 位/);
	for (const x of [a, b]) expect(beat(6, 3)).toContain((x?.n ?? 0).toFixed(4));
	// 同じ点で順が決まらない所を、例に使わない
	for (const q of QS)
		for (const L of [byMean(q), byBoth(q)]) {
			const top = L.slice(0, 2).map((x) => x.n.toFixed(9));
			expect(new Set(top).size).toBe(top.length);
		}
});

it('BM25 と RRF の数：珍しい語ほど重い・回数はすぐ伸びない・長い文は割り引く・1 ÷（60 ＋ 順位）', () => {
	expect([idf('F-202'), idf('時')].map((x) => x.toFixed(2))).toEqual(['2.43', '1.33']);
	expect(beat(2, 2)).toMatch(/2\.43 と 1\.33/);
	expect([tf(1), tf(2), tf(10)].map((x) => x.toFixed(2))).toEqual(['1.00', '1.38', '1.96']);
	expect(beat(2, 3)).toMatch(/1\.00.*1\.38.*1\.96/);
	expect(beat(2, 4)).toContain(tf(1, 0.5).toFixed(2));
	expect(beat(2, 4)).toContain(tf(1, 2).toFixed(2));
	expect([rr(1), rr(2), rr(1) + rr(2)].map((x) => x.toFixed(4))).toEqual([
		'0.0164',
		'0.0161',
		'0.0325'
	]);
	expect(beat(5, 3)).toMatch(/0\.0164 ＋ 0\.0161 で、0\.0325/);
	for (const k of [1, 10, 60, 200])
		expect(QS.filter((q) => place(byBoth(q, true, k), q) === 1).length).toBe(9); // くわしく読むの「どれでも同じ」
});

it('字の形をそろえないと、大きい字の番号 2 問が外れる（4 → 6 問）', () => {
	expect(RAW.map((r) => r.hit)).toEqual([4, 6, 7]);
	expect(beat(7, 3)).toMatch(/4 問から 6 問/);
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (w: number, k: number, e = 1) => Object.fromEntries(lesson.lab.results({ w, k, e }));
	const [a, b] = lesson.lab.preds;
	expect(see(0, 1)['当たり']).toBe('10 問中 6 問');
	expect(see(1, 1)['当たり']).toBe('10 問中 6 問');
	expect(see(1, 1)['番号・言い換え・そのほか']).toBe('0/4・4/4・2/2');
	expect(a?.opts[a.ans]).toMatch(/6 問のまま/);
	expect(see(2, 1)['当たり']).toBe('10 問中 9 問');
	expect(see(2, 2)['当たり']).toBe('10 問中 10 問');
	expect(b?.opts[b.ans]).toMatch(/9 問。1 問だけ/);
	for (const w of [0, 1, 2])
		for (const k of [1, 2, 3])
			for (const e of [0, 1]) {
				for (const v of Object.values(see(w, k, e)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
				expect(lesson.calc.labWhy({ w, k, e }).length).toBe(2); // 札が板に重ならない
			}
});

it('やってみる：聞く → 測る → 字の形 → 意味 → 両方 → わけ → 渡す数 → 選ぶ、の順に進むと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of [
		'ask 返品',
		'test 言葉',
		'fix 字の形',
		'test 意味',
		'test 両方',
		'why E-05',
		'top 2',
		'pick 両方',
		'sheet'
	])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'ask 番号')).toMatch(/言葉の 1 位：（何も出ない）.*意味の 1 位：フィルター F-210/);
	expect(run(s, 'ask 返品')).toMatch(/何も出ない.*意味の 1 位：返品は/);
	expect(run(s, 'test 言葉')).toMatch(/10 問中 4 問.*番号 2\/4.*言い換え 0\/4/);
	expect(run(s, 'test 意味')).toContain('まだ');
	expect(run(s, 'fix 文の長さ')).toMatch(bad);
	// 直した後に同じ事を聞くと、直った答えが出る（判定 1 の不合格）
	expect(run(s, 'fix 字の形')).toMatch(/正しい.*4 問 → 6 問/);
	expect(run(s, 'ask 番号')).toMatch(
		/言葉の 1 位：フィルター F-220.*意味の 1 位：フィルター F-210/
	);
	expect(lesson.tr.metrics(s).ans).toBe('言葉の方');
	expect(run(s, 'test 両方')).toContain('まだ');
	expect(run(s, 'test 意味')).toContain('10 問中 6 問');
	expect(run(s, 'test 両方')).toContain('10 問中 9 問');
	expect(run(s, 'why e-05')).toMatch(
		/E-04 の文：言葉 2 位・意味 1 位.*0\.0325.*E-05 の文：言葉 1 位・意味 4 位.*0\.0320/
	);
	for (const c of ['top 1', 'top 3']) expect(run(s, c)).toMatch(bad);
	expect(run(s, 'top 2')).toMatch(/正しい.*10 問中 10 問/);
	for (const c of ['pick 言葉', 'pick 意味']) expect(run(s, c)).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'pick 両方')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	// 4 問から 10 問は、字の形をそろえた分も入る。紙の結論で、そう言う
	expect(sheet).toMatch(/結論：番号の字の形をそろえ、.*両方で探し.*4 問から 10 問/);
	expect(sheet).toMatch(/今 4 問.*言葉 6 問.*意味 6 問.*両方 9 問/);
	for (const w of ['結論', '4 問から 10 問', '6 問', '9 問', '30 問', '手間', '残る心配', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of ['ask', 'test', 'fix', 'why', 'top', 'pick', 'list', 'foo', 'help', 'reset'])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	expect(run(s, 'test 言葉')).toContain('まだ'); // はじめに戻る
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of ['BM25', 'キーワード検索', 'ハイブリッド検索', '順位の統合 (RRF)']) {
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
	expect(cur.lessons.find((l) => l.id === 'ai-122')?.n).toBe(124);
});

it('判定 1 の不合格：「うるさい時は？」は「時」で 4 つ出る。点の板を「順位」と呼ばない', () => {
	expect(beat(1, 3)).toMatch(/「時」で 4 つ/);
	expect(beat(1, 3)).not.toMatch(/何も出ません/);

	expect(src).toContain("'2 つの点': 'pts'");
	expect(src).toMatch(/N_RR = names\(M3\(\[TW, MJ, '足す物'\], \[PZ, MJ, '物差し'\]/);
	expect(src).not.toMatch(/意味の 1 位'[^\n]{0,60}TW, JOIN/);
});
