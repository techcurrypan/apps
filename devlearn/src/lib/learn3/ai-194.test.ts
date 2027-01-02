import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-194（AI 分野の第 123 回：かけらに前後の説明を添える）の並びと、頁の中の探し方（説明 無し・資料名と章・LLM の説明）と費用の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-121.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Chunk = { i: number; j: number; t: string; s: string; n: number };
type Run = {
	r: { q: string; at: number; ok: boolean }[];
	n: number;
	all: number;
	hit: number;
	len: number;
};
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
		QS: [string, number, number][];
		RUN: [Run, Run, Run];
		RB: Run;
		BAD: string;
		build: (w: number, n?: number, bad?: boolean) => Chunk[];
		rank: (C: Chunk[], q: string) => Chunk[];
		test: (w: number, k?: number, n?: number, bad?: boolean) => Run;
		kindHit: (w: number, m: number) => number;
		costRaw: number;
		costMem: number;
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

const src = readFileSync('src/learn3/lessons/ai-194.js', 'utf8');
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
const { QS, RUN, RB, build, rank, test, kindHit, costRaw, costMem } = lesson.calc;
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

it('説明を添えるとは → 前後 → 資料名と章 → LLM の説明 → 比べる → 費用 → 限界 → 進め方 → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-194');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '説明を添えるとは'],
		[1, '前後のつながりとは'],
		[2, '資料名と章の付け足しとは'],
		[3, '文脈を添えた検索 (Contextual Retrieval) とは'],
		[5, '取り込みの費用とは']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('説明を足すほど、当たりが 2 → 7 → 10 問と増える。本文の数と合う', () => {
	expect(RUN.map((r) => [r.hit, r.len, r.n])).toEqual([
		[2, 19, 16],
		[7, 35, 16],
		[10, 35, 16]
	]);
	expect(beat(1, 4)).toContain('10 問中 2 問');
	expect(beat(2, 3)).toMatch(/2 問だった当たりが、7 問/);
	expect(beat(3, 4)).toMatch(/7 問だった当たりが、10 問/);
	expect([0, 1, 2].map((m) => [0, 1, 2].map((w) => kindHit(w, m)))).toEqual([
		[0, 5, 5],
		[0, 0, 3],
		[2, 2, 2]
	]);
	expect(beat(4, 2)).toMatch(/0 問.*5 問.*5 問/);
	expect(beat(4, 3)).toMatch(/0 問.*3 問/);
	expect([test(0, 3).hit, test(1, 3).hit]).toEqual([2, 7]); // 3 位まで渡しても増えない
});

it('「3% 増」だけのかけらは、同じ字が 2 つ有り、4 つの売上が同じ点になる。元の文は、説明を足しても変わらない', () => {
	const C = build(0);
	expect(C.filter((c) => c.s === '前年より 3% 増えました。').length).toBe(2);
	const L = rank(C, QS[0]?.[0] ?? '');
	expect(new Set(L.slice(0, 4).map((c) => c.n.toFixed(6))).size).toBe(1);
	for (const w of [1, 2])
		build(w).forEach((c, i) => {
			expect(c.t).toBe(C[i]?.t);
			expect(c.s.endsWith(c.t)).toBe(true);
		});
});

it('書き間違い 1 つで 10 問が 8 問に減る。報告が 1 つだけなら、売上は説明が無くても当たる', () => {
	expect(RB.hit).toBe(8);
	expect(beat(6, 2)).toMatch(/10 問から 8 問/);
	expect(test(0, 1, 1).r.map((x) => x.ok)).toEqual([true, false]); // 売上は当たり、レジの効果は外れ
});

it('費用：そのままは 88,500、キャッシュを使うと 25,700（約 3 割）', () => {
	expect(costRaw).toBe(10 * (8000 + 800 + 50));
	expect(costMem).toBeCloseTo(8000 * 1.25 + 9 * 8000 * 0.1 + 10 * 850, 6);
	expect(costMem / costRaw).toBeCloseTo(0.29, 2);
	expect(beat(5, 2)).toContain('88,500');
	expect(beat(5, 3)).toMatch(/25,700.*約 3 割/);
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (w: number, n: number, k: number) =>
		Object.fromEntries(lesson.lab.results({ w, n, k }));
	const [a, b] = lesson.lab.preds;
	expect(see(0, 2, 1)['当たり']).toBe('10 問中 2 問');
	expect(see(1, 2, 1)['当たり']).toBe('10 問中 7 問');
	expect(a?.opts[a.ans]).toContain('7 問');
	expect(see(0, 2, 3)['当たり']).toBe('10 問中 2 問');
	expect(b?.opts[b.ans]).toContain('2 問のまま');
	for (const w of [0, 1, 2])
		for (const n of [0, 1, 2])
			for (const k of [1, 2, 3]) {
				for (const v of Object.values(see(w, n, k)))
					expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
				expect(lesson.calc.labWhy({ w, n, k }).length).toBe(2); // 札が板に重ならない
			}
});

it('やってみる：聞く → 測る → 資料名 → LLM → 間違いを直す → 費用 → 選ぶ、の順に進むと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of [
		'ask レジ',
		'test',
		'add 資料名',
		'add LLM',
		'read',
		'fix 4〜6月',
		'cost そのまま',
		'pick LLM',
		'sheet'
	])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'ask 売上')).toMatch(/3% 増えました.*1% 減りました.*4 つとも、近さが同じ/);
	expect(run(s, 'ask レジ')).toMatch(/1 位.*新しいレジを 2 台.*答えのかけら.*0\.00/);
	expect(run(s, 'test')).toContain('10 問中 2 問');
	expect(run(s, 'add LLM')).toContain('まだ');
	expect(run(s, 'add 資料名')).toContain('10 問中 7 問');
	expect(run(s, 'add LLM')).toContain('10 問中 8 問');
	expect(run(s, 'fix 4〜6月')).toContain('まだ');
	expect(run(s, 'read')).toMatch(/7〜9 月の売上.*元の報告の題：東店 4〜6 月/);
	expect(run(s, 'fix 7〜9月')).toMatch(bad);
	expect(run(s, 'fix 4〜6 月')).toMatch(/正しい.*8 問 → 10 問/);
	expect(run(s, 'cost キャッシュ')).toContain('まだ');
	expect(run(s, 'cost そのまま')).toContain('88,500');
	expect(run(s, 'pick LLM')).toContain('まだ');
	expect(run(s, 'cost キャッシュ')).toMatch(/10,000.*7,200.*8,500.*25,700/);
	for (const c of ['pick 無し', 'pick 資料名']) expect(run(s, c)).toMatch(bad);
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'pick LLM')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['結論', '2 問から 10 問', '88,500', '25,700', '8 問', '30 問', '残る心配', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of ['ask', 'add', 'fix', 'cost', 'pick', 'list', 'foo', 'help', 'reset'])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	expect(run(s, 'test')).toContain('まだ'); // はじめに戻る
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of [
		'文脈を添えた検索 (Contextual Retrieval)',
		'資料名と章の付け足し',
		'取り込みの費用',
		'前後のつながり'
	]) {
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
	expect(cur.lessons.find((l) => l.id === 'ai-194')?.n).toBe(123);
});

it('1 回目の判定の直し：学習と取り違える言い方をしない。例の質問は本当に当たる。点と丸を分ける。根拠は題と文から', () => {
	expect(src).not.toMatch(/覚えさせ|'覚える'|cost 覚える/); // 前に読んだ文を安く読む事は「キャッシュ」。学習とは別
	expect(beat(5, 3)).toMatch(/キャッシュ.*学習とは/);
	expect(beat(5, 2)).toMatch(/字の数とは/);
	// 報告が 1 つだけの時、本文に書いた質問そのものが 1 位に決まる
	const q = /「(売上は、[^」]*)」/.exec(beat(6, 4))?.[1] ?? '';
	const L = rank(build(0, 1), q);
	expect(L[0]?.j).toBe(0);
	expect(L[0]?.n ?? 0).toBeGreaterThan(L[1]?.n ?? 0);
	expect(lesson.lab.preds[0]?.opts[0]).toMatch(/5 問が新しく当たり、7 問/);
	expect(src).not.toMatch(/同じ字の売上|赤い点|同じ点の|点が有るのは/);
	expect(src).toContain("RC = '東店 5 月"); // 図の説明にも、店の名前がある
	expect(beat(6, 3)).toMatch(/店と月は資料名.*数は元の文/);
	const cut = lesson.quiz.find((x) => x.q.includes('が切れているかけら'));
	expect(cut?.opts?.filter((o) => !/店/.test(o)).length).toBe(1); // 店が無いのは、正解の 1 つだけ
});
