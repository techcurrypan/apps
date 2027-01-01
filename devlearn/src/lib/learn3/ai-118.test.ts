import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-118（AI 分野の第 119 回：意味で探す）の並びと、頁の中の全件比較・HNSW の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-117.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Q = { n: number; w: string; p: [number, number] };
type Found = { u: number[]; path: number[]; l: number[]; top: number[]; n: number };
type Sum = { hit: number; of: number; avg: number };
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
		DOCS: { i: number; d: string; p: [number, number] }[];
		QS: Q[];
		NEED: number[];
		ALL: number[];
		UPF: number[];
		EU: Record<number, number[]>;
		EL: Record<number, number[]>;
		full: (q: Q, k: number) => number[];
		hnsw: (q: Q, k: number, ef: number) => Found;
		hits: (q: Q, k: number, ef: number) => number;
		sum8: (ef: number, k?: number) => Sum;
		pct: (r: Sum) => number;
		mul: (n: number) => number;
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

const src = readFileSync('src/learn3/lessons/ai-118.js', 'utf8');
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
const { DOCS, QS, NEED, ALL, UPF, EU, EL, full, hnsw, hits, sum8, pct, mul } = lesson.calc;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const beat = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
const q = (n: number) => QS[n - 1] as Q;
const name = (i: number | undefined) => DOCS[i ?? -1]?.d ?? '';
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('ベクトル検索とは → 上位 k 件 → 全件比較 → HNSW → 進み方 → 取りこぼし → 候補の数 → 使い分け → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-118');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'ベクトル検索とは'],
		[1, '上位 k 件とは'],
		[2, '全件比較とは'],
		[3, 'HNSW とは'],
		[4, 'HNSW は、上の階で'],
		[5, '取りこぼしとは'],
		[6, '候補の数とは'],
		[7, '全件比較で始め']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('資料の地図：30 の資料、8 問。「お盆」の字は題に無い。どの階も、全部の資料が線でつながる', () => {
	expect([DOCS.length, QS.length, UPF.length]).toEqual([30, 8, 6]);
	expect(DOCS.filter((d) => d.d.includes('お盆'))).toEqual([]);
	expect(new Set(DOCS.map((d) => d.d)).size).toBe(30);
	for (const [ids, E] of [
		[ALL, EL],
		[UPF, EU]
	] as const) {
		const seen = new Set<number>([ids[0] as number]);
		for (const a of seen) for (const b of E[a] ?? []) seen.add(b);
		expect(seen.size).toBe(ids.length);
	}
});

it('全件比較：近い順と件数が、文と合う', () => {
	expect(name(full(q(1), 1)[0])).toBe('夏季休業の知らせ');
	expect(full(q(2), 3).map(name)).toEqual(['会社に戻らず帰る時', '外出の届け', '勤務時間の記録']);
	const need = (k: number) => full(q(2), k).filter((i) => NEED.includes(i)).length;
	expect([need(1), need(3), need(10)]).toEqual([1, 2, 2]); // k が 1 だと足りない、3 でそろう、10 だと 8 件余る
	expect(beat(1, 4)).toContain('8 件');
	expect(full(q(4), 3).map(name)).toContain('迷惑メールの対応');
	expect([mul(1e4), mul(1e6)]).toEqual([7_680_000, 768_000_000]);
	expect(say(2)).toMatch(/768 万回.*7 億 6,800 万回/);
});

it('HNSW の進み方：3 歩で着き、11 の資料で、全件比較と同じ 3 件', () => {
	const r = hnsw(q(4), 3, 3);
	expect(r.path.map(name)).toEqual([
		'始業と終業の時刻',
		'出張の規程',
		'機械の点検表',
		'パスワードの変更'
	]);
	expect(lesson.steps[4]?.paras.map((x) => x.h).join('')).toContain(
		'「出張の規程」「機械の点検表」「パスワードの変更」の順'
	);
	expect([r.n, hits(q(4), 3, 3)]).toEqual([11, 3]);
	expect(say(4)).toMatch(
		/3 歩で「パスワードの変更」.*比べた資料は 11 です（両方の階で比べた 2 つは、1 回と数えます）/
	);
	// 1 歩ごとに、質問へ近づく（遠くなる方へは進まない）
	const d = (i: number) =>
		Math.hypot((DOCS[i]?.p[0] ?? 0) - (q(4)?.p[0] ?? 0), (DOCS[i]?.p[1] ?? 0) - (q(4)?.p[1] ?? 0));
	for (let i = 1; i < r.path.length; i++)
		expect(d(r.path[i] as number)).toBeLessThan(d(r.path[i - 1] as number));
});

it('取りこぼしと候補の数：文に出る数が、計算と合う', () => {
	const r = hnsw(q(2), 3, 3);
	expect([r.n, hits(q(2), 3, 3), name(r.top[0])]).toEqual([9, 0, '異音がした時']);
	expect([hnsw(q(2), 3, 6).n, hits(q(2), 3, 6)]).toEqual([20, 3]);
	expect([3, 6, 12].map((e) => sum8(e).hit)).toEqual([20, 23, 24]);
	expect([3, 6, 12].map((e) => pct(sum8(e)))).toEqual([83, 96, 100]);
	expect([3, 6, 12].map((e) => sum8(e).avg.toFixed(1))).toEqual(['9.6', '14.5', '18.9']);
	expect(say(5)).toMatch(/20 件、83%/);
	expect(say(6)).toMatch(/9\.6.*83%.*14\.5.*23 件、96%.*18\.9.*24 件/);
	// 回り道：候補 6 では「機械の点検表」「倉庫の使い方」からの道も調べた
	expect(hnsw(q(2), 3, 6).l.map(name)).toEqual(
		expect.arrayContaining(['機械の点検表', '倉庫の使い方'])
	);
	// 候補を増やして、見つけた数が減る質問は無い
	for (const x of QS) expect(hits(x, 3, 12)).toBeGreaterThanOrEqual(hits(x, 3, 3));
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (m: number, e: number, k: number, n: number) =>
		Object.fromEntries(lesson.lab.results({ m, e, k, q: n }));
	const [a, b] = lesson.lab.preds;
	expect(see(1, 0, 3, 2)['見つけた数']).toBe('3 件中 0 件');
	expect(a?.opts[a.ans]).toBe('3 件中 0 件');
	expect([see(1, 1, 3, 2)['見つけた数'], see(1, 1, 3, 2)['比べた資料']]).toEqual([
		'3 件中 3 件',
		'20'
	]);
	expect(b?.opts[b.ans]).toMatch(/3 件とも見つかり.*20/);
	for (const m of [0, 1])
		for (const e of [0, 1, 2])
			for (const k of [1, 2, 3, 4, 5])
				for (let n = 1; n <= 8; n++) {
					const r = see(m, e, k, n);
					for (const v of Object.values(r)) expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
					if (!m) expect(r['見つけた数']).toBe(`${k} 件中 ${k} 件`);
					expect(lesson.calc.labWhy({ m, e, k, q: n }).join('')).not.toMatch(/NaN|undefined/);
				}
});

it('やってみる：全件比較を物差しに、取りこぼしを測り、候補の数を決めると、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of ['hnsw 2 3', 'why 2 近道', 'test 3', 'pick 6', 'sheet'])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'full 2')).toMatch(/勤務時間の記録.*30/);
	expect(run(s, 'hnsw 2 3')).toMatch(/異音がした時.*0 件/);
	expect(run(s, 'why 2 モデル')).toMatch(bad);
	expect(run(s, 'why 2 近道')).toMatch(/正しい.*理由/);
	expect(run(s, 'test 3')).toMatch(/83%.*届かない/);
	expect(run(s, 'test 6')).toMatch(/96%.*95% 以上/);
	expect(run(s, 'test 12')).toMatch(/100%/);
	expect(run(s, 'pick 3')).toMatch(bad);
	expect(run(s, 'pick 12')).toMatch(bad);
	expect(run(s, 'pick 6')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of ['全件比較', 'HNSW', '候補の数は 6', '83%', '96%', '見落とす', '測り直す', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'full',
		'full 9',
		'full 1',
		'hnsw',
		'hnsw 9 3',
		'hnsw 3 12',
		'why',
		'why 3 近道',
		'test',
		'pick',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of ['ベクトル検索', '全件比較', 'HNSW', '取りこぼし', '上位 k 件']) {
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
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Faiss|pgvector|Postgres|Elastic|Cloudflare|Vectorize|Qdrant|Pinecone|Milvus|MongoDB/i.test(
				l
			)
		)
	).toEqual([]);
});

it('物の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある。次の回の番号が目次と合う', () => {
	const { termOf, TERM_OF, NM } = lesson.calc;
	expect(termOf('net', '下の階')).toBe('lowf');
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
	expect(cur.lessons.find((l) => l.id === 'ai-123')?.n).toBe(125); // リランカーの回
	expect(cur.lessons.find((l) => l.id === 'ai-118')?.n).toBe(119);
});

it('資料をつなぐ線は、明るい配色でも暗い配色でも見える色で描く', () => {
	const src = readFileSync('src/learn3/lessons/ai-118.js', 'utf8');
	expect(src).toContain("ln(pt(a), pt(b), 'var(--ink)'");
});

it('判定 1 回目の直し：再現率は「全件比較と同じ物が出た割合」と言い、比べた数の数え方と、実際に使った候補の数を見せる', () => {
	const src = readFileSync('src/learn3/lessons/ai-118.js', 'utf8');
	// 「正しい 3 件」は、答えに要る資料と取り違える。全件比較の 3 件と言う
	expect(src).not.toMatch(/正しい (上位 )?3 件|正しい資料の 96%/);
	// 上と下の階の両方にある資料は 1 回と数える（図の点の数と、比べた数が違うわけ）
	expect(src).toMatch(/両方の階で比べた 2 つは、1 回と数えます/);
	// 下の階には全部の資料があるので、「両方の階にある」のは上の階の 6 つ全部。2 つなのは「両方の階で比べた」資料（判定 2 回目）
	expect(src).not.toMatch(/両方の階に(ある|あり)/);
	const q = lesson.calc.QS[3] as Q;
	const r = lesson.calc.hnsw(q, 3, 3);
	expect(r.u.length + r.l.length - r.u.filter((i) => r.l.includes(i)).length).toBe(r.n);
	// 候補の数は k より小さくできない。k が上回った時は、実際に使った数を出す
	expect(lesson.calc.labWhy({ m: 1, e: 0, k: 5, q: 2 }).join('')).toContain('5 で探した');
	expect(lesson.calc.labWhy({ m: 1, e: 0, k: 3, q: 2 }).join('')).not.toContain('で探した');
});
