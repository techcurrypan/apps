import { describe, it, expect } from 'vitest';
import { runLab } from './lab';
import { train } from './lab';

it('一歩ずつ調整し、学習に使わない点でも確かめる', () => {
	const start = train(0, 0.1, 0);
	expect(start.weight).toBe(0);
	expect(train(1, 0.1, 0).weight).toBeCloseTo(56 / 30);
	expect(train(10, 0.1, 0).validation).toBeLessThan(1e-12);
	expect(train(10, 0.25, 0).loss).toBeGreaterThan(start.loss);
	const noisy = train(8, 0.1, 3);
	expect(noisy.loss).toBeLessThan(train(1, 0.1, 3).loss);
	expect(noisy.validation).toBeGreaterThan(train(1, 0.1, 3).validation);
});

const kinds = ['fit', 'classify', 'attention', 'search', 'serve'] as const;

describe('runLab invalid input', () => {
	it.each([-1, 101, 1.5, NaN, Infinity, -Infinity])('throws RangeError for x=%s', (x) => {
		for (const kind of kinds) expect(() => runLab(kind, x)).toThrow(RangeError);
	});

	it('throws RangeError for unknown kind', () => {
		expect(() => runLab('unknown', 50)).toThrow(RangeError);
	});
});

it('直線が3点を通るとき誤差と微分はともに0になる', () => {
	expect(runLab('fit', 50)).toEqual([2, 8, 0, 0]);
});
it('境界の判定は同点を含む', () => {
	expect(runLab('classify', 55)).toEqual([3, 1, 0, 2]);
	expect(runLab('classify', 56)).toEqual([2, 1, 1, 2]);
});
it('中央と右が同点のとき注意の重みも等しい', () => {
	const [a, b, c] = runLab('attention', 50);
	expect(b).toBeCloseTo(c);
	expect(b / a).toBeCloseTo(Math.E);
});
it('検索の上位5件で全件を回収し、6件目で適合率が落ちる', () => {
	expect(runLab('search', 80)).toEqual([5, 3, 0.6, 1]);
	expect(runLab('search', 100)).toEqual([6, 3, 0.5, 1]);
});
it('毎秒の処理量と10秒後の滞留を混同しない', () => {
	expect(runLab('serve', 60)).toEqual([60, 60, 0, 0]);
	expect(runLab('serve', 70)).toEqual([70, 60, 100, 100 / 60]);
});
it('全操作域で再現でき、誤差、件数、重みと流量が整合する', () => {
	for (let x = 0; x <= 100; x++) {
		for (const kind of kinds) {
			const values = runLab(kind, x);
			expect(values).toEqual(runLab(kind, x));
			expect(values.every(Number.isFinite)).toBe(true);
		}
		const [w, y, mse, slope] = runLab('fit', x);
		expect(y).toBeCloseTo((4 * x) / 25);
		expect(mse).toBeCloseTo((14 / 3) * (w - 2) ** 2);
		expect(slope).toBeCloseTo((28 / 3) * (w - 2));
		const [tp, fp, fn, tn] = runLab('classify', x);
		expect([tp + fn, fp + tn]).toEqual([3, 3]);
		const [a, b, c, out] = runLab('attention', x);
		expect(a + b + c).toBeCloseTo(1);
		expect(out).toBeCloseTo(2 * a + 8 * b + 5 * c);
		const [k, h, p, r] = runLab('search', x);
		expect(h).toBe(Math.ceil(k / 2));
		expect(p * k).toBeCloseTo(h);
		expect(r * 3).toBeCloseTo(h);
		const [demand, processed, queue, delay] = runLab('serve', x);
		expect(processed * 10 + queue).toBe(demand * 10);
		expect(delay * 60).toBeCloseTo(queue);
	}
});
