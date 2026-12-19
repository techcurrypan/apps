import { describe, expect, it } from 'vitest';
import { assess, dispatch } from './dispatch';

describe('みなと町の配車', () => {
	it('記録の中で一番近い例と、積載条件による必要台数を分ける', () => {
		expect(dispatch(4)).toEqual({ sample: 5, estimate: 2, required: 1 });
		expect(dispatch(7)).toEqual({ sample: 5, estimate: 2, required: 2 });
		expect(dispatch(8)).toEqual({ sample: 10, estimate: 3, required: 2 });
	});
	it('全操作範囲で過去の例を参照し、積める最少台数を出す', () => {
		for (let n = 1; n <= 12; n++) {
			const d = dispatch(n);
			expect(Math.abs(d.sample - n)).toBe(Math.min(...[2, 5, 10].map((v) => Math.abs(n - v))));
			expect(d.required * 4).toBeGreaterThanOrEqual(n);
			expect((d.required - 1) * 4).toBeLessThan(n);
		}
		for (const n of [0, 13, 2.5, NaN]) expect(() => dispatch(n)).toThrow(RangeError);
	});
	it('例からの予測・出発の判断・歴史をすべて理解したときだけ合格', () => {
		expect(assess(2, 1, 'check', [0, 1, 2])).toBe('pass');
		expect(assess(1, 1, 'check', [0, 1, 2])).toBe('estimate');
		expect(assess(2, 2, 'check', [0, 1, 2])).toBe('capacity');
		expect(assess(2, 1, 'go', [0, 1, 2])).toBe('road');
		expect(assess(2, 1, 'check', [1, 0, 2])).toBe('history');
		expect(assess(2, 1, 'check', [])).toBe('history');
	});
});
