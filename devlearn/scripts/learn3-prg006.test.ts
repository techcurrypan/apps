// prg-006 のやってみる：このブラウザの JavaScript で走らせ、出力が Node.js の対話（node -i、v24.19.0）と同じか
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const stub = (): unknown =>
	new Proxy(function () {}, {
		get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : stub()),
		apply: () => stub(),
		set: () => true
	});

type Line = { o: string; k?: string };
type St = {
	f: Record<string, boolean>;
	vars: Record<string, string>;
	objs: Record<string, { ref: number; vals: string[] }>;
};
type Tr = { init: () => St; run: (c: string, s: St) => { out: Line[] } };

function lesson(): { tr: Tr; steps: unknown[] } {
	const ctx: Record<string, unknown> = {
		console,
		structuredClone,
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
		[
			readFileSync('docs/prototype/learn/learn11-src/core.js', 'utf8'),
			readFileSync('src/learn3/ext.js', 'utf8'),
			readFileSync('src/learn3/lessons/prg-006.js', 'utf8'),
			';globalThis.__l = LESSONS.find((l) => l.id === "prg-006");'
		].join('\n'),
		ctx
	);
	return ctx.__l as { tr: Tr; steps: unknown[] };
}

describe('prg-006 のやってみる', () => {
	const { tr, steps } = lesson();
	const s = tr.init();
	const say = (c: string) => tr.run(c, s).out.map((l) => l.o);

	it('12 ステップ（言葉をそろえる ＋ 11）', () => expect(steps).toHaveLength(12));
	it('出力と誤りの文が node -i と同じ', () => {
		expect(say('let a = [1, 2]')).toEqual(['undefined']);
		expect(say('let b = a')).toEqual(['undefined']);
		expect(say('b.push(3)')).toEqual(['3']);
		expect(say('console.log(a)')).toEqual(['[ 1, 2, 3 ]', 'undefined']);
		expect(say('let b = 1')).toEqual([
			"Uncaught SyntaxError: Identifier 'b' has already been declared"
		]);
		expect(say('zz')).toEqual(['Uncaught ReferenceError: zz is not defined']);
		expect(say('a === b')).toEqual(['true']);
		expect(say('structuredClone(a) === a')).toEqual(['false']);
	});
	it('図は本物の値から：同じ配列を指す名前は同じ物で、参照は 2', () => {
		expect(s.vars.a).toBe(s.vars.b);
		expect(s.objs[s.vars.a ?? '']?.ref).toBe(2);
		expect(s.f.alias && s.f.seen && s.f.is).toBe(true);
	});
	it('写しを直しても a は変わらない（やることの 4・5）', () => {
		expect(say('b = [...a]')).toEqual(['[ 1, 2, 3 ]']);
		expect(say('b.push(4)')).toEqual(['4']);
		expect(say('a')).toEqual(['[ 1, 2, 3 ]']);
		expect(s.vars.a).not.toBe(s.vars.b);
		expect(s.f.copy && s.f.safe).toBe(true);
	});
	it('繰り返し・関数・頁に触る形は走らせない', () => {
		expect(say('while (true) {}')[0]).toContain('使えない形');
		expect(say('document.body')[0]).toContain('使えない形');
	});
});
