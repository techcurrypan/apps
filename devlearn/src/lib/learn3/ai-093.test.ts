import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-093（AI 分野の第 72 回：言葉を数の並びにする）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-092.test.ts と同じ）。

type State = { f: Record<string, unknown> };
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
		sent: string[][];
		voc: string[];
		pairs: number[][];
		dist: (a: string, b: string, e?: number) => number;
		score: (w: string, c: string, e?: number) => number;
		nears: (w: string, e?: number) => [string, number][];
		ppl: Record<string, [number, number]>;
		calc3: (a: string, b: string, c: string) => number[];
		best: (a: string, b: string, c: string) => [string, number][];
		gram3: (w: string) => string[];
		same: (a: string, b: string) => string[];
		hd: (a: string, b: string) => string;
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
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[] }[];
};

const SRC = 'src/learn3/lessons/ai-093.js';
const src = readFileSync(SRC, 'utf8');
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

it('近い数にする → 表し方 → 計算 → 作り方 → はずれ → 知らない語 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-093');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'単語埋め込み',
		'分散表現',
		'語の計算',
		'word2vec',
		'CBOW',
		'スキップグラム',
		'はずれを選ぶ',
		'fastText',
		'まとめ'
	]);
	for (const [i, w] of [
		[0, '単語埋め込みとは'],
		[1, '分散表現とは'],
		[3, 'word2vec とは'],
		[4, 'CBOW とは'],
		[5, 'スキップグラムとは'],
		[6, 'ネガティブサンプリングとは'],
		[7, 'fastText とは']
	] as const)
		expect(say(i)).toContain(w);
});

it('頁の中の練習：8 つの文 48 問を 100 周すると、値段と価格・底と裏が近づき、値段と底が離れる', () => {
	const { sent, voc, pairs, dist, score, nears } = lesson.calc;
	expect([sent.length, voc.length, pairs.length]).toEqual([8, 10, 48]);
	const d = (a: string, b: string, e: number) => dist(a, b, e).toFixed(1);
	expect([d('値段', '価格', 0), d('値段', '価格', 100)]).toEqual(['2.0', '0.1']);
	expect([d('底', '裏', 0), d('底', '裏', 100)]).toEqual(['2.0', '0.1']);
	expect([d('値段', '底', 0), d('値段', '底', 100)]).toEqual(['0.8', '4.0']);
	for (const w of ['2.0', '0.1', '0.8', '4.0']) expect(say(3)).toContain(w);
	expect(nears('底')[0]?.[0]).toBe('裏');
	expect(nears('値段')[0]?.[0]).toBe('価格');
	expect(nears('高い')[0]?.[0]).toBe('安い'); // 反対の意味の語も近くなる
	expect(score('底', '靴', 0)).toBe(0.5);
	expect(score('底', '靴').toFixed(2)).toBe('0.98');
	expect(score('底', '値段').toFixed(2)).toBe('0.00');
	expect(say(6)).toMatch(/0\.50 から 0\.98.*0\.50 から 0\.00/);
	// 正解・はずれの説明が、店の文と合う（底は靴の近くに出て、値段の近くには出ない）
	expect(sent.some((s) => s.includes('底') && s.includes('靴'))).toBe(true);
	expect(sent.some((s) => s.includes('底') && s.includes('値段'))).toBe(false);
});

it('ワンホットはどの 2 語も同じ距離', () => {
	// 図・札・本文に出す値そのもの（3 つの数を全部使って測る）
	const { hd } = lesson.calc;
	expect([hd('底', '裏'), hd('底', '値段'), hd('裏', '値段')]).toEqual(['1.41', '1.41', '1.41']);
	expect(say(1)).toContain('1.41');
});

it('王 − 男 ＋ 女 は（9、7）で、使った 3 語を除くと女王が一番近い。向きの近さで比べても同じ', () => {
	const { calc3, best, ppl } = lesson.calc;
	expect([...calc3('王', '男', '女')]).toEqual([9, 7]);
	expect(best('王', '男', '女')[0]).toEqual(['女王', 1]);
	expect(best('父', '男', '女')[0]).toEqual(['母', 0]);
	expect(best('女王', '女', '男')[0]).toEqual(['王', 1]);
	const [x = 0, y = 0] = calc3('王', '男', '女');
	const cos = (w: string) => {
		const [a, b] = ppl[w] ?? [0, 0];
		return (a * x + b * y) / Math.hypot(a, b) / Math.hypot(x, y);
	};
	const rest = Object.keys(ppl).filter((w) => !['王', '男', '女'].includes(w));
	expect(rest.sort((a, b) => cos(b) - cos(a))[0]).toBe('女王');
	for (const w of ['（6、1）', '（9、7）', '（8、7）', '1.0']) expect(say(2)).toContain(w);
});

it('fastText の字の並び：スニーカー 5・スニーカーズ 6（4 つ同じ）・スピーカー 5（2 つ同じ）', () => {
	const { gram3, same } = lesson.calc;
	expect([...gram3('スニーカー')]).toEqual(['<スニ', 'スニー', 'ニーカ', 'ーカー', 'カー>']);
	expect(gram3('スニーカーズ').length).toBe(6);
	expect(same('スニーカーズ', 'スニーカー').length).toBe(4);
	expect([...same('スピーカー', 'スニーカー')]).toEqual(['ーカー', 'カー>']);
	for (const w of ['5 つに分かれる', '4 つが同じ', '2 つが同じ'])
		expect(lesson.steps[7]?.now.map((n) => n[1]).join()).toContain(w);
});

it('試す：予想の答えが、動かした結果と合う。どこに動かしても、数が壊れない', () => {
	const see = (a: number, b: number, c: number) =>
		Object.fromEntries(lesson.lab.results({ a, b, c }))['一番近い語'] ?? '';
	expect(see(0, 2, 3)).toBe('女王');
	const [p, q] = lesson.lab.preds;
	expect(p?.opts[p.ans]).toBe(see(4, 2, 3));
	expect(q?.opts[q.ans]).toBe(see(1, 3, 2));
	for (let a = 0; a < 6; a++)
		for (let b = 0; b < 6; b++)
			for (let c = 0; c < 6; c++)
				for (const [, v] of lesson.lab.results({ a, b, c }))
					expect(v).not.toMatch(/NaN|undefined|Infinity|-|^$/);
});

it('やってみる：練習して近い語を調べ、足す語を選び、前と後を比べると、決め書が出る。誤りにはわけを返す', () => {
	const s = lesson.tr.init();
	expect(run(s, 'near 底')).toContain('まだ');
	expect(run(s, 'show')).toContain('靴・底・はがれる');
	expect(run(s, 'pairs 5')).toMatch(/6 問.*底 → 靴/);
	expect(run(s, 'train 0')).toMatch(/底と裏の距離 2\.0.*底と値段 0\.8/);
	expect(run(s, 'near 底')).toMatch(/値段 0\.8.*意味を表していない/);
	expect(lesson.tr.tasks[2]?.ok(s)).toBe(false);
	expect(run(s, 'choose 裏')).toContain('まだ');
	expect(run(s, 'train 100')).toMatch(/底と裏の距離 0\.1.*底と値段 4\.0/);
	expect(run(s, 'near 底')).toContain('裏 0.1');
	expect(run(s, 'near 高い')).toMatch(/安い.*反対/);
	expect(run(s, 'choose はがれる')).toMatch(/違う.*いっしょに出る.*次の一手/);
	expect(run(s, 'choose 値段')).toMatch(/違う.*理由.*次の一手/);
	expect(run(s, 'near スニーカーズ')).toMatch(/並びが無い.*fastText/);
	expect(run(s, 'sheet')).toContain('先に choose');
	expect(run(s, 'choose 裏')).toContain('正しい');
	expect(run(s, 'sheet')).toContain('先に search');
	expect(run(s, 'search 底')).toMatch(/2 件.*2 件のうち、1 件/);
	expect(run(s, 'search 底 裏')).toMatch(/4 件.*2 件のうち、2 件.*4 件のうち、正しいのは 2 件/);
	const sheet = run(s, 'sheet');
	for (const w of [
		'目的',
		'作り方',
		'足す語',
		'効き目',
		'反対の語',
		'fastText',
		'個人情報',
		'確かめ方',
		'決める人'
	])
		expect(sheet).toContain(w);
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual(lesson.tr.tasks.map(() => true));
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const w of lesson.calc.voc)
		for (const e of [0, 5, 100, 300]) {
			run(s, `train ${e}`);
			expect(run(s, `near ${w}`)).not.toMatch(/NaN|undefined|Infinity/);
		}
	for (const c of [
		'pairs 9',
		'pairs',
		'train 999',
		'train',
		'near 帽子',
		'near',
		'choose 帽子',
		'choose 底',
		'search 帽子',
		'search',
		'foo',
		'help',
		'reset'
	])
		expect(run(s, c)).not.toMatch(/NaN|undefined|Infinity/);
});

it('search の理由は、本当に漏れた口コミだけを挙げる。pairs は、見る幅を言う。点は、地図とは別の並びを使うと断る', () => {
	const REV = ['靴の底がはがれた', '裏がめくれた'];
	for (const q of [
		'裏',
		'めくれた',
		'底',
		'値段',
		'裏 値段',
		'底 裏',
		'が',
		'靴',
		'はがれた めくれた'
	]) {
		const out = run(lesson.tr.init(), `search ${q}`);
		const [found = '', why = ''] = out.split('理由：');
		expect(why).not.toBe('');
		for (const r of REV) expect(why.includes(r)).toBe(!found.includes(r));
	}
	expect(run(lesson.tr.init(), 'pairs 5')).toContain('前後 2 語まで');
	expect(lesson.tr.tasks[0]?.t).toContain('前後 2 語まで');
	expect(src).toContain('地図に出した並びとは別の並び');
	expect(src).toContain('${w[1]} → ${w[2]} の、差の向きを足す');
});

it('教える言葉は、思い出す・試す・やってみるで使って答えさせる（B-31）', () => {
	const asked = lesson.quiz.map((q) => q.q + (q.opts ?? []).join()).join();
	for (const w of [
		'単語埋め込み',
		'分散表現',
		'word2vec',
		'CBOW',
		'スキップグラム',
		'ネガティブサンプリング',
		'fastText'
	])
		expect(asked).toContain(w);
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

it('右の短い文は 70 字まで。同じステップの物は同じ高さ。指標に結果を先に出さない。会社の名前を出さない', () => {
	for (const s of lesson.steps) {
		for (const n of s.now) {
			expect(n[2].length > 70 ? n[2] : '').toBe('');
			expect(n[1].length > 30 ? n[1] : '').toBe('');
		}
		expect(s.aim.length).toBeLessThanOrEqual(50);
		expect(s.short.length).toBeLessThanOrEqual(8);
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
		for (const v of Object.values(s.metrics)) expect(v).not.toMatch(/\d/);
	}
	const shown = src.split('\n').filter((l) => !l.trim().startsWith('//'));
	expect(shown.filter((l) => /Google|OpenAI|Microsoft|scikit/.test(l))).toEqual([]);
});
