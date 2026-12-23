import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-001（AI 分野の第 1 回：全体の地図と道筋。D-32・D-33・U-47・U-49）の並びと、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む。

type State = { f: Record<string, boolean>; last: string };
type Lesson = {
	id: string;
	steps: { short: string; title: string; kind: string; paras: { h: string }[] }[];
	lab: { results: (p: Record<string, number>) => [string, string][] };
	tr: {
		init: () => State;
		cards: string[];
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { ok: (s: State) => boolean }[];
	};
	quiz: { k: string; ans?: number; opts?: string[] }[];
};

const stub: () => string = new Proxy(() => '', { get: () => '' });
const lessons: Lesson[] = [];
const base: Record<string, unknown> = {
	LESSONS: lessons,
	Math,
	JSON,
	Object,
	Array,
	String,
	Number
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${readFileSync('src/learn3/lessons/ai-001.js', 'utf8')}\n}`, {
	ctx
});
const lesson = lessons[0] as Lesson;
const out = (cmd: string, s: State) =>
	lesson.tr
		.run(cmd, s)
		.out.map((o) => o.o)
		.join(' | ');

it('第 1 回は G 検定の「人工知能の定義」の項目（定義・4 つのレベル・AI効果・ロボットとの違い）と強い AI・弱い AI を扱う（U-63）', () => {
	expect(lesson.id).toBe('ai-001');
	const shorts = lesson.steps.map((s) => s.short);
	expect(shorts).toEqual([
		'AI とは何か',
		'4つのレベル',
		'AI効果',
		'ロボットとの違い',
		'強い・弱いAI',
		'まとめ'
	]);
	// 帯の題は 8 字以内（LS-T7）
	for (const x of shorts) expect([...x.replace(/ /g, '')].length).toBeLessThanOrEqual(8);
	expect(lesson.steps[0]?.kind).toBe('intro');
	expect(lesson.steps[0]?.paras[0]?.h).toMatch(/とは/);
});

it('やってみる：説明を読んで判定し、違うレベルでは済まず、正しいレベルで 5 つの課題が全て済む', () => {
	const s = lesson.tr.init();
	expect(out('show 1', s)).toContain('エアコン');
	for (const [i, wrong] of [4, 4, 3, 3, 4].entries())
		expect(out(`judge ${i + 1} ${wrong}`, s)).toContain('違う');
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual([false, false, false, false, false]);
	for (const [i, right] of [1, 3, 4, 2, 1].entries())
		expect(out(`judge ${i + 1} ${right}`, s)).toContain('正しい');
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual([true, true, true, true, true]);
});

it('試す：作り方でレベルが決まり、体を付けてもレベルは変わらない', () => {
	const level = (find: number, data: number, feat: number, body = 0) =>
		Object.fromEntries(lesson.lab.results({ find, data, feat, body }))['レベル'];
	expect(level(0, 0, 0)).toMatch(/^1/);
	expect(level(1, 0, 0)).toMatch(/^2/);
	expect(level(1, 1, 0)).toMatch(/^3/);
	expect(level(0, 1, 1)).toMatch(/^4/);
	expect(level(0, 0, 1)).toMatch(/^1/); // データから学ばずに、特徴量だけは学べない
	for (const [f, d, q] of [
		[0, 0, 0],
		[1, 0, 0],
		[0, 1, 0],
		[0, 1, 1]
	] as const)
		expect(level(f, d, q, 1)).toBe(level(f, d, q, 0));
});

it('思い出す：5 問以上で、答えの番号は選択肢の中にある（B-25）', () => {
	expect(lesson.quiz.length).toBeGreaterThanOrEqual(5);
	for (const q of lesson.quiz.filter((x) => x.k === 'pick'))
		expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
});

it('「見る」の 6 ステップは、合格した最低線の見本 learn13 と 1 字も違わない（D-37・U-64）', () => {
	const watch = (path: string) => {
		const s = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
		const end = s.indexOf('withNow(STEPS)');
		expect(end).toBeGreaterThan(0);
		return s.slice(s.indexOf('(() => {'), end);
	};
	expect(watch('src/learn3/lessons/ai-001.js')).toBe(
		watch('docs/prototype/learn/learn13/src/ai-001.js')
	);
});
