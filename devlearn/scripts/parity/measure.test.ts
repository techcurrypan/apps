import { describe, expect, it } from 'vitest';
import {
	coverage,
	median,
	overlapArea,
	outsideCount,
	pixelDiffRatio,
	roundedRatio,
	stepMetrics,
	judgeStep,
	type Limits,
	type Snap
} from './measure.ts';

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

const LIM: Limits = {
	viewports: [[1440, 900]],
	settleMs: 2600,
	Q1_objectAreaRatio: 0.95,
	Q2_coverageRatio: 0.95,
	Q3_minTextPx: 12,
	Q3_medianTextPxTolerance: 0.5,
	Q4_textOverlapPx2: 2,
	Q4_textOutside: 0,
	Q5_motionPixelRatio: 0.001,
	Q5_loopRestartExtraMs: 500,
	Q6_roundedRatio: 0.95,
	Q6_roundedMinPoints: 8,
	Q7_tipMs: 300,
	Q8_pixelDiffRatio: 0.005,
	Q8_channelTolerance: 16,
	types: { stack: 'tcp' },
	samples: { tcp: 'net-101' }
};

const snap = (o: Partial<Snap> = {}): Snap => ({
	svg: box(0, 0, 100, 100),
	objects: [
		{ box: box(10, 10, 20, 20), points: 12 },
		{ box: box(50, 50, 10, 10), points: 4 }
	],
	texts: [{ box: box(10, 40, 30, 14), px: 14 }],
	...o
});

describe('median', () => {
	it('奇数・偶数・空', () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
		expect(median([])).toBe(0);
	});
});

describe('coverage（Q-2）', () => {
	it('物と字を囲む四角 ÷ 図の面積。図の外は切る', () => {
		expect(coverage(snap())).toBeCloseTo((50 * 50) / 10000);
		expect(coverage(snap({ objects: [{ box: box(-50, -50, 300, 300), points: 0 }] }))).toBe(1);
		expect(coverage(snap({ objects: [], texts: [] }))).toBe(0);
	});
});

describe('overlapArea・outsideCount（Q-4）', () => {
	it('字どうしの重なりの面積の和', () => {
		const t = [
			{ box: box(0, 0, 10, 10), px: 13 },
			{ box: box(5, 5, 10, 10), px: 13 },
			{ box: box(40, 40, 5, 5), px: 13 }
		];
		expect(overlapArea(t)).toBe(25);
	});
	it('図の外へ出る字を数える（0.5px までは外に出ていない）', () => {
		const t = [
			{ box: box(-0.4, 0, 10, 10), px: 13 },
			{ box: box(95, 0, 10, 10), px: 13 }
		];
		expect(outsideCount(t, box(0, 0, 100, 100))).toBe(1);
	});
});

describe('roundedRatio（Q-6）', () => {
	it('点が 8 つ以上の物の割合。物が無ければ 1', () => {
		expect(roundedRatio(snap().objects, 8)).toBe(0.5);
		expect(roundedRatio([], 8)).toBe(1);
	});
});

describe('pixelDiffRatio（Q-8）', () => {
	it('どれかの色が tol より違う画素の割合', () => {
		const a = new Uint8Array([0, 0, 0, 255, 100, 100, 100, 255]);
		const b = new Uint8Array([10, 0, 0, 255, 100, 140, 100, 255]);
		expect(pixelDiffRatio(a, b, 16)).toBe(0.5);
		expect(pixelDiffRatio(a, a, 16)).toBe(0);
	});
	it('大きさが違えば全て違う', () => {
		expect(pixelDiffRatio(new Uint8Array(8), new Uint8Array(4), 16)).toBe(1);
	});
});

describe('judgeStep', () => {
	it('試作と同じなら全て通る', () => {
		const m = stepMetrics(snap(), 8);
		const r = judgeStep(m, m, LIM);
		expect(r.filter((x) => !x.ok)).toEqual([]);
	});
	it('物が小さい・図が狭い・字が小さい・重なる・角が四角なら落ちる', () => {
		const proto = stepMetrics(snap(), 8);
		const prod = stepMetrics(
			snap({
				objects: [
					{ box: box(10, 10, 10, 10), points: 4 },
					{ box: box(20, 20, 5, 5), points: 4 }
				],
				texts: [
					{ box: box(10, 22, 30, 11), px: 11 },
					{ box: box(12, 24, 30, 11), px: 11 }
				]
			}),
			8
		);
		const bad = judgeStep(prod, proto, LIM)
			.filter((x) => !x.ok)
			.map((x) => x.q);
		expect(bad).toEqual(['Q-1', 'Q-2', 'Q-3', 'Q-3m', 'Q-4', 'Q-6']);
	});
});
