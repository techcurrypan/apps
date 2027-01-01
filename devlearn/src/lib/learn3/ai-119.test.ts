import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-119（AI 分野の第 120 回：ベクトルをしまう場所）の並びと、頁の中の絞り込み・更新・削除の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-118.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Row = { id: number; n: string; t: string; who: string; doc: string; p: [number, number] };
type Q = { n: number; w: string; p: [number, number] };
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
		ROWS: Row[];
		NEW1: Row;
		QS: Q[];
		find: (R: Row[], q: Q, k?: number, mode?: string, who?: string) => Row[];
		isOld: (r: Row) => boolean;
		RA: Row[];
		RU: Row[];
		RD: Row[];
		TOP3: Row[];
		A3: Row[];
		B3: Row[];
		CAR: Row[];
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

const src = readFileSync('src/learn3/lessons/ai-119.js', 'utf8');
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
const { ROWS, NEW1, QS, find, isOld, RA, RU, RD, TOP3, A3, B3, CAR } = lesson.calc;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const beat = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
const q = (n: number) => QS[n - 1] as Q;
const nm = (R: Row[]) => R.map((r) => r.n);
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('ベクトルデータベースとは → 索引 → メタデータ → 絞り込み → 絞る順 → 更新 → 削除 → 確かめ → まとめ（B-19）', () => {
	expect(lesson.id).toBe('ai-119');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, 'ベクトルデータベースとは'],
		[1, '索引とは'],
		[2, 'メタデータとは'],
		[3, '絞り込みとは'],
		[4, '先に絞るとは'],
		[5, '更新とは'],
		[6, '削除とは'],
		[7, '更新と削除の後は']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('絞り込み：絞らないと役員の文が 2 件、後で絞ると 1 件だけ、先に絞ると 3 件', () => {
	expect(ROWS.length).toBe(8);
	expect(TOP3.filter((r) => r.who === '役員').length).toBe(2);
	expect(beat(3, 2)).toContain('上位 3 件のうち 2 件');
	expect(nm(A3)).toEqual(['日当']);
	expect(beat(4, 2)).toContain('日当の 1 件だけ');
	expect(nm(B3)).toEqual(['日当', '宿泊', '領収書']);
	expect(beat(3, 3)).toContain('日当・宿泊・領収書の 3 件');
	expect(ROWS.filter((r) => r.who === '全社').length).toBe(6);
	expect(beat(4, 3)).toContain('「全社」の 6 つ');
	expect(ROWS.filter((r) => r.doc === '旅費規程').length).toBe(3);
	expect(nm(CAR)).toEqual(['社用車']);
});

it('更新と削除：足すだけだと古い 2,000 円が 1 番目、上書きで 3,000 円だけ、3 番は消すまで残る', () => {
	const f = (R: Row[], n: number) => find(R, q(n), 3, 'before');
	expect([ROWS.length, RA.length, RU.length, RD.length]).toEqual([8, 9, 8, 7]);
	expect(
		f(RA, 1)
			.slice(0, 2)
			.map((r) => r.t)
	).toEqual(['日当は 2,000 円', NEW1.t]);
	expect(beat(5, 2)).toContain('1 番目に出たのは、古い「2,000 円」');
	expect(RU.filter((r) => r.n === '日当').map((r) => r.t)).toEqual(['日当は 3,000 円']);
	expect(f(RU, 2)[0]?.n).toBe('領収書'); // 上書きだけでは残る
	for (const n of [1, 2]) expect(f(RD, n).filter(isOld)).toEqual([]);
	expect(beat(6, 4)).toContain('7 つ');
	expect(beat(7, 4)).toMatch(/8 つ、上書きしても 8 つ、1 つ消して 7 つ.*9 つ/);
});

it('試す：予想の答えが、動かした結果と合う。どの組でも壊れない', () => {
	const see = (u: number, d: number, f: number, n: number) =>
		Object.fromEntries(lesson.lab.results({ u, d, f, q: n }));
	const [a, b] = lesson.lab.preds;
	expect(see(1, 0, 0, 1)['1 番目の文']).toBe('日当は 2,000 円');
	expect(a?.opts[a.ans]).toBe('日当は 2,000 円');
	expect(see(2, 0, 2, 1)['古い文']).toBe('1 件');
	expect(b?.opts[b.ans]).toBe('1 件');
	for (const n of [1, 2]) {
		const r = see(2, 1, 2, n);
		expect([r['古い文'], r['見せない文']]).toEqual(['0 件', '0 件']);
		expect(lesson.calc.labWhy({ u: 2, d: 1, f: 2, q: n }).join()).toContain('合格');
	}
	for (const u of [0, 1, 2])
		for (const d of [0, 1])
			for (const f of [0, 1, 2])
				for (const n of [1, 2]) {
					for (const v of Object.values(see(u, d, f, n)))
						expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
					const w = lesson.calc.labWhy({ u, d, f, q: n });
					expect(w.length).toBeLessThanOrEqual(3); // 札が棚に重ならない
				}
});

it('やってみる：絞る → 上書き → 消す → 直後と待った後の確かめ、の順に進むと、手順の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	for (const c of ['filter 先', 'put 上書き', 'del 3', 'wait', 'check', 'sheet'])
		expect(run(s, c)).toContain('まだ');
	expect(run(s, 'ask 1')).toMatch(/2,000 円.*役員だけ.*役員だけ/);
	expect(run(s, 'filter 後')).toMatch(bad);
	expect(run(s, 'filter 先')).toMatch(/正しい.*理由/);
	expect(run(s, 'put 足す')).toMatch(bad);
	expect(run(s, 'put 上書き')).toMatch(/正しい.*8 つ.*理由/);
	expect(run(s, 'del 3')).toContain('まだ');
	expect(run(s, 'ask 2')).toMatch(/領収書は 5 日で出す（古い文）.*まだ検索に届いていない/);
	expect(run(s, 'del 元だけ')).toMatch(bad);
	expect(run(s, 'del 1')).toMatch(bad);
	expect(run(s, 'del 3')).toMatch(/正しい.*7 つ.*理由/);
	expect(run(s, 'check')).toMatch(/直後.*2,000 円.*古い文：質問 1 は 2 件、質問 2 は 1 件.*wait/);
	expect(run(s, 'sheet')).toContain('まだ');
	run(s, 'wait');
	expect(run(s, 'check')).toMatch(/3,000 円.*質問 1 は 0 件、質問 2 は 0 件.*7 つ.*sheet/);
	expect(run(s, 'count')).toContain('7 つ');
	const sheet = run(s, 'sheet');
	for (const w of ['上書き', '消し', '0 件', '札', '番号', '先に絞', '持ち主', '付け間違い', '例'])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'ask',
		'ask 9',
		'filter',
		'filter 先',
		'put',
		'put 足す',
		'del',
		'del 99',
		'wait',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
	expect(run(s, 'check')).toContain('まだ'); // はじめに戻る
});

it('やってみる：待ってから確かめても、途中で何度待っても、行き止まりにならない', () => {
	const s = lesson.tr.init();
	for (const c of ['ask 1', 'filter 先', 'put 上書き', 'wait', 'ask 2', 'del 3', 'wait']) run(s, c);
	expect(run(s, 'check')).toMatch(/0 件.*sheet/);
	expect(run(s, 'sheet')).toContain('結論');
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((x) => x.q + (x.opts ?? []).join() + (x.why ?? '')).join();
	for (const w of ['ベクトルデータベース', '索引', 'メタデータ', '絞り込み', '更新', '削除']) {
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
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Faiss|pgvector|Postgres|Elastic|Cloudflare|Vectorize|Qdrant|Pinecone|Milvus|MongoDB|Azure|hnswlib/i.test(
				l
			)
		)
	).toEqual([]);
});

it('物の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある。次の回の番号が目次と合う', () => {
	const { termOf, TERM_OF, NM } = lesson.calc;
	expect(termOf('job', '本の索引')).toBe('book');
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
	expect(cur.lessons.find((l) => l.id === 'ai-119')?.n).toBe(120);
});

it('判定 1 回目の直し：直後の古い文は計算どおり 2 件、待った後は 0 件。更新は札も入れ直す。並べる問いの理由が、問いに合う', () => {
	const old = (R: Row[]) => find(R, q(1), 3, 'before').filter(isOld);
	expect(nm(old(ROWS))).toEqual(['日当', '領収書']);
	expect(beat(7, 2)).toMatch(/上書きと 3 番の削除の直後.*「2,000 円」と「領収書」の 2 件/);
	expect(old(RD)).toEqual([]);
	expect(beat(7, 3)).toContain('領収書の条は消えました');
	expect(beat(5, 0)).toContain('文・並び・札');
	expect(lesson.quiz[0]?.why).toContain('全部を先に消すと');
});
