// src/learn3/ext.js の形の関数を、凍結した core.js と一緒に node:vm で読んで確かめる（learn-standard.md 22.3）
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 頁の DOM の代わり（core.js が読み込みの時に触る物を、何でも受け流す） */
const stub = (): unknown =>
	new Proxy(function () {}, {
		get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : stub()),
		apply: () => stub(),
		set: () => true
	});

type Fns = {
	anatomy: (...a: unknown[]) => string;
	anatomyFit: (...a: unknown[]) => string;
	tw: (s: string, size: number) => number;
};

function load(): Fns {
	const ctx: Record<string, unknown> = {
		console,
		document: stub(),
		window: stub(),
		localStorage: stub(),
		matchMedia: stub(),
		location: stub(),
		getComputedStyle: stub(),
		addEventListener() {},
		requestAnimationFrame() {},
		performance: { now: () => 0 }
	};
	vm.createContext(ctx);
	vm.runInContext(
		readFileSync('docs/prototype/learn/learn11-src/core.js', 'utf8') +
			'\n' +
			readFileSync('src/learn3/ext.js', 'utf8') +
			'\n;globalThis.__f = { anatomy, anatomyFit, tw };',
		ctx
	);
	return ctx.__f as Fns;
}

describe('anatomyFit（式の分解の字の幅を、字の形によらず並べた幅に合わせる）', () => {
	const f = load();
	const parts = [
		['send', '#7fb2ff', '送ってと頼む関数', 'send'],
		['(', null],
		['fd', '#f5b46b', 'どの接続か', 'fd'],
		['平均 ', '#f5b46b', '足して割る', 'mean']
	];
	it('部分の字ごとに、tw で見積もった幅を textLength に入れる（隣どうしが重ならない）', () => {
		const s = f.anatomyFit(500, 74, parts, 1e9, { center: true });
		const lens = [
			...s.matchAll(/class="m" textLength="([\d.]+)" lengthAdjust="spacingAndGlyphs"/g)
		].map((m) => Number(m[1]));
		expect(lens).toEqual([f.tw('send', 30), f.tw('(', 30), f.tw('fd', 30), f.tw('平均 ', 30)]);
	});
	it('textLength のほかは anatomy と同じ絵', () => {
		const a = f.anatomy(500, 74, parts, 1e9, { center: true, size: 34 });
		const b = f.anatomyFit(500, 74, parts, 1e9, { center: true, size: 34 });
		expect(b.replace(/ textLength="[\d.]+" lengthAdjust="spacingAndGlyphs"/g, '')).toBe(a);
	});
});
