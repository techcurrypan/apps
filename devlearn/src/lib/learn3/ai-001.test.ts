import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-001（AI 分野の見本。D-32）の数が、頁の中の計算と本文・やってみる・試すで一致するかを確かめる。
// core.js の描く関数は数に関わらないので、空の文字列を返す物で置き換えて読み込む。

type State = { f: Record<string, boolean>; fixed: boolean };
type Lesson = {
	id: string;
	steps: { short: string }[];
	lab: { results: (p: { addR: number; addD: number }) => string[][] };
	tr: {
		init: () => State;
		cards: string[];
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { ok: (s: State) => boolean }[];
	};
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

it('言葉（とは）→ なぜ → 動作 → まとめの順（検査 44・45）', () => {
	expect(lesson.id).toBe('ai-001');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'言葉',
		'なぜ',
		'入力と出力',
		'特徴',
		'学習',
		'推論',
		'誤り',
		'人に回す',
		'学び直し',
		'コード',
		'まとめ'
	]);
});

it('やってみる：誤分類を見つけ、見本を足して直し、回帰試験までの数', () => {
	const s = lesson.tr.init();
	const [n1, w1, add, w2, n2] = lesson.tr.cards as [string, string, string, string, string];
	expect(out(n1, s)).toContain('予約係 0  配送係 2 | 答え：配送係');
	expect(out(w1, s)).toContain('予約係 2  配送係 4 | 答え：配送係');
	expect(out(add, s)).toContain(
		'予約：予約係 3  配送係 0 | 配送：予約係 1  配送係 2 | 届け：予約係 1  配送係 2'
	);
	expect(out(w2, s)).toContain('予約係 5  配送係 4 | 答え：予約係');
	expect(out(n2, s)).toContain('予約係 1  配送係 2 | 答え：配送係');
	expect(lesson.tr.tasks.map((t) => t.ok(s))).toEqual([true, true, true, true]);
});

it('試す：見本を足した数と、予想の答えが合う', () => {
	const row = (addR: number, addD: number) =>
		Object.fromEntries(lesson.lab.results({ addR, addD }));
	expect(row(0, 0)['試験の正解']).toBe('3 / 4');
	// 1 件足すと誤分類の文は直るが、同点だった「予約の配送」が予約係に傾く（直すと別の所が変わる）
	expect(row(1, 0)['点数表「配送」']).toBe('予約係 1・配送係 2');
	expect(row(1, 0)['試験の正解']).toBe('3 / 4');
	expect(row(1, 3)['点数表「届け」']).toBe('予約係 1・配送係 5');
});
