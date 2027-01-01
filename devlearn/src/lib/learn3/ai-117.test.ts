import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-117（AI 分野の第 118 回：埋め込みモデルを選ぶ）の並びと、頁の中の当たり外れ・費用の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-116.test.ts と同じ）。

type State = { f: Record<string, unknown> };
type Cfg = { tag: boolean; cut: boolean };
type Model = { n: string; ja: boolean; en: boolean; max: number; dim: number; price: number };
type Q = { n: number; w: string; need: string; pos: number };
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
		QS: Q[];
		MODELS: Record<'甲' | '乙', Model>;
		RAW: Cfg;
		BEST: Cfg;
		miss: (m: Model, c: Cfg, q: Q) => string;
		good: (m: Model, c: Cfg) => number[];
		fee: (m: Model) => number;
		mb: (m: Model) => number;
		lost: (m: Model, c: Cfg) => number;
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

const src = readFileSync('src/learn3/lessons/ai-117.js', 'utf8');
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

it('選ぶとは → 日本語対応 → 最大の長さ → 接頭辞 → 費用 → 作り直し → 測り比べ → 決め方 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-117');
	expect(lesson.steps.length).toBe(9);
	for (const [i, w] of [
		[0, '埋め込みモデルを選ぶとは'],
		[1, '日本語対応とは'],
		[2, '最大の長さとは'],
		[3, '接頭辞とは'],
		[4, '費用'],
		[5, '作り直しの費用とは'],
		[6, '測り比べとは'],
		[7, '決め方']
	] as const)
		expect(say(i)).toContain(w);
	expect(say(0)).toMatch(/この回の終わりには/); // 到達点
});

it('当たり外れ：文に出る数が、頁の中の計算と合う', () => {
	const { MODELS, RAW, BEST, good, QS, miss } = lesson.calc;
	const n = (m: '甲' | '乙', tag: boolean, cut: boolean) => good(MODELS[m], { tag, cut }).length;
	expect([n('甲', false, false), n('乙', false, false)]).toEqual([3, 6]);
	expect([n('甲', true, false), n('乙', true, false)]).toEqual([4, 7]);
	expect([n('甲', true, true), n('乙', true, true)]).toEqual([6, 7]);
	expect(say(6)).toMatch(/3 問.*6 問.*4 問.*7 問.*6 問.*7 問/);
	// どの言葉で外れるか：甲は言い回しと長さ、乙は英語の資料
	expect(QS.map((q) => miss(MODELS.甲, RAW, q))).toEqual([
		'',
		'',
		'ja',
		'ja',
		'long',
		'long',
		'tag',
		''
	]);
	expect(QS.map((q) => miss(MODELS.乙, BEST, q)).filter(Boolean)).toEqual(['en']);
});

it('費用：1 万頁の料金、しまう量、外れの手間が、計算と合う', () => {
	const { MODELS, fee, mb, lost, BEST } = lesson.calc;
	expect([fee(MODELS.甲).toFixed(2), fee(MODELS.乙).toFixed(2)]).toEqual(['0.16', '1.04']);
	expect(say(4)).toMatch(/0\.16 ドル.*1\.04 ドル/);
	expect([Math.round(mb(MODELS.甲)), Math.round(mb(MODELS.乙))]).toEqual([41, 31]);
	expect(say(4)).toMatch(/41 MB.*31 MB/);
	expect([lost(MODELS.甲, BEST), lost(MODELS.乙, BEST)]).toEqual([25, 12.5]);
	expect(say(4)).toMatch(/25 件.*12 件/);
});

it('試す：予想の答えが、動かした結果と合う。わけの文が、外れたわけと食い違わない', () => {
	const see = (m: number, p: number, c: number, q: number) =>
		Object.fromEntries(lesson.lab.results({ m, p, c, q }));
	const [a, b] = lesson.lab.preds;
	expect(see(0, 0, 0, 1)['8 問で正しい']).toBe('3 問');
	expect(see(0, 1, 1, 1)['8 問で正しい']).toBe('6 問');
	expect(see(1, 1, 1, 1)['8 問で正しい']).toBe('7 問');
	expect(a?.opts[a.ans]).toMatch(/3 問.*6 問/);
	expect(b?.opts[b.ans]).toMatch(/7 問/);
	const { miss, MODELS, QS, labWhy } = lesson.calc;
	const key: Record<string, RegExp> = { ja: /言い回し/, long: /長さ/, tag: /目印/, en: /英語/ };
	for (const m of [0, 1])
		for (const p of [0, 1])
			for (const c of [0, 1])
				for (let q = 1; q <= 8; q++) {
					const r = see(m, p, c, q),
						x = miss(MODELS[m ? '乙' : '甲'], { tag: !!p, cut: !!c }, QS[q - 1] as Q);
					expect(r['この質問']).toBe(x ? '外れ' : '当たり');
					if (x) expect(labWhy({ m, p, c, q }).join('')).toMatch(key[x] as RegExp);
					for (const v of Object.values(r)) expect(v).not.toMatch(/NaN|undefined|Infinity|^$/);
				}
});

it('やってみる：条件を見て、測り、外れたわけを当て、直して測り直し、選ぶと、提案の紙が出る', () => {
	const bad = /違う.*理由.*次の一手/;
	const s = lesson.tr.init();
	expect(run(s, 'test 甲')).toContain('まだ');
	expect(run(s, 'sheet')).toContain('まだ');
	expect(run(s, 'card 甲')).toMatch(/512/);
	expect(run(s, 'card 乙')).toMatch(/8,192/);
	expect(run(s, 'pick 乙')).toContain('まだ');
	expect(run(s, 'test 甲')).toMatch(/3 問/);
	expect(run(s, 'test 乙')).toMatch(/6 問/);
	expect(run(s, 'why 3 長さ')).toMatch(bad);
	expect(run(s, 'why 3 言語')).toMatch(/正しい.*理由/);
	expect(run(s, 'why 5 長さ')).toMatch(/正しい.*理由/);
	expect(run(s, 'why 7 目印')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 次元')).toMatch(bad);
	expect(run(s, 'fix 目印')).toMatch(/正しい.*理由/);
	expect(run(s, 'fix 分ける')).toMatch(/正しい.*理由/);
	expect(run(s, 'test 甲')).toMatch(/6 問/);
	expect(run(s, 'test 乙')).toMatch(/7 問/);
	expect(run(s, 'cost')).toMatch(/0\.16.*1\.04/);
	expect(run(s, 'pick 甲')).toMatch(bad);
	expect(run(s, 'pick 乙')).toMatch(/正しい.*理由/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'日本語',
		'最大の長さ',
		'目印',
		'作り直し',
		'7 問',
		'6 問',
		'1.04',
		'例',
		'英語'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((x) => x.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const x of lesson.tr.tasks) expect(x.t).toMatch(/予想/);
	for (const c of [
		'card',
		'card 犬',
		'test',
		'why',
		'why 9 長さ',
		'why 1 長さ',
		'why 3',
		'fix',
		'fix 犬',
		'pick',
		'list',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('判定 1 回目の直し：途中で測った数を図も使う。説明の無い「替えやすさ」と、順の合わない文を出さない', () => {
	const s = lesson.tr.init();
	for (const c of [
		'card 甲',
		'card 乙',
		'test 甲',
		'test 乙',
		'why 3 言語',
		'why 5 長さ',
		'why 7 目印',
		'fix 目印'
	])
		run(s, c);
	expect([s.f['n甲'], s.f['n乙']]).toEqual([3, 6]); // 直しただけでは、測った数は変わらない
	expect(run(s, 'test 甲')).toContain('4 問');
	run(s, 'test 乙');
	expect([s.f['n甲'], s.f['n乙']]).toEqual([4, 7]);
	expect(src).not.toMatch(/替えやすさ|手間の小さい順/);
});

it('教える言葉は、「見る」と「試す〜思い出す」の両方に、目次の言葉で出る（B-31・検査 74・75）', () => {
	const seen = lesson.steps.map((s, i) => say(i) + s.aim).join();
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join() + (q.why ?? '')).join();
	for (const w of ['日本語対応', '最大の長さ', '質問用と文書用の接頭辞', '作り直しの費用']) {
		expect(seen).toContain(w);
		expect(asked).toContain(w);
	}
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
		shown.filter((l) =>
			/Google|OpenAI|Microsoft|Anthropic|Gemini|Claude|GPT|Copilot|Dify|Llama|Gemma|EXAONE|Mistral|Meta|Promptfoo|Bedrock|Voyage|Cohere|Ruri|E5|MongoDB/.test(
				l
			)
		)
	).toEqual([]);
});

it('物の名前から引く説明は、全て言葉の表にあり、名前ごとに決めてある（名前と説明が食い違わない）', () => {
	const { termOf, TERM_OF, NM } = lesson.calc;
	expect(termOf('kou', '甲：多言語用')).toBe('kou');
	for (const t of Object.values(TERM_OF)) expect(Object.keys(lesson.terms)).toContain(t);
	expect(NM.length).toBe(8);
	for (const st of NM) {
		expect(st.length).toBe(6);
		for (const names of st) {
			expect(new Set(names).size).toBe(names.length);
			for (const w of names.slice(0, -1)) expect(Object.keys(TERM_OF)).toContain(w);
		}
	}
});
