import { describe, expect, it } from 'vitest';
import {
	annotations,
	coverageEdges,
	textIssues,
	coverage,
	diffBox,
	catchUpMs,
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
	Q4_insetPx: 1,
	Q4_textOutside: 0,
	Q5_motionPixelRatio: 0.001,
	Q5_loopRestartExtraMs: 500,
	Q6_roundedRatio: 0.95,
	Q6_roundedMinPoints: 8,
	Q7_tipMs: 300,
	Q8_pixelDiffRatio: 0.005,
	Q8_channelTolerance: 16,
	seqSceneWidthRatio: 0.62,
	playSpeedDefault: 0.5,
	measureSpeed: 1,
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
	it('内側に縮めると、接するだけ・小数の丸めの重なりは数えない（本当の重なりは数える）', () => {
		const touch = [
			{ box: box(0, 0, 48, 40), px: 30 },
			{ box: box(47.25, 0, 60, 40), px: 30 }
		];
		expect(overlapArea(touch)).toBeCloseTo(30);
		expect(overlapArea(touch, 1)).toBe(0);
		const real = [
			{ box: box(0, 0, 48, 40), px: 30 },
			{ box: box(40, 0, 60, 40), px: 30 }
		];
		expect(overlapArea(real, 1)).toBe(228);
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

describe('diffBox（Q-8 が落ちた時の手がかり）', () => {
	// 3×2 の絵。違うのは (1,0) と (2,1)
	const px = (v: number[]) => new Uint8Array(v.flatMap((x) => [x, x, x, 255]));
	const a = px([0, 0, 0, 0, 0, 0]);
	const b = px([0, 90, 0, 0, 0, 90]);
	it('tol より違う画素を囲む四角（画素の数も）', () => {
		expect(diffBox(a, b, 3, 16)).toEqual({ x: 1, y: 0, w: 2, h: 2, n: 2 });
	});
	it('違いが無ければ null', () => {
		expect(diffBox(a, a, 3, 16)).toBeNull();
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

describe('シーケンス図のあるレッスン（learn-standard.md 23.4）', () => {
	it('Q-1 の線に seqSceneWidthRatio の 2 乗を掛ける（seq の無いレッスンは今のまま）', () => {
		const proto = stepMetrics(snap({ objects: [{ box: box(0, 0, 10, 10), points: 8 }] }), 8);
		const prod = stepMetrics(snap({ objects: [{ box: box(0, 0, 6.3, 10), points: 8 }] }), 8);
		const q1 = (seq: boolean) =>
			judgeStep(prod, proto, LIM, { seq }).find((v) => v.q === 'Q-1')?.ok;
		expect(q1(false)).toBe(false);
		expect(q1(true)).toBe(true);
		const tiny = stepMetrics(snap({ objects: [{ box: box(0, 0, 3, 10), points: 8 }] }), 8);
		expect(judgeStep(tiny, proto, LIM, { seq: true }).find((v) => v.q === 'Q-1')?.ok).toBe(false);
	});
	it('シーケンス図の字にも Q-3（一番小さい字）と Q-4（重なり・はみ出し）を当てる。字の中央の値は図の字だけ', () => {
		const base = snap();
		const m0 = stepMetrics(base, 8);
		const m = stepMetrics(
			{
				...base,
				seq: {
					box: box(200, 0, 100, 100),
					texts: [
						{ box: box(210, 10, 30, 11), px: 11 },
						{ box: box(212, 12, 30, 11), px: 11 },
						{ box: box(290, 50, 30, 12), px: 12 }
					]
				}
			},
			8,
			1
		);
		expect(m.minText).toBe(11);
		expect(m.medianText).toBe(m0.medianText);
		expect(m.overlap).toBeGreaterThan(m0.overlap);
		expect(m.outside).toBe(m0.outside + 1);
	});
});

describe('textIssues（落ちた時の手がかり）', () => {
	const t = (s: string, x: number, px = 13) => ({ box: { x, y: 0, w: 20, h: px }, px, s });
	it('小さい字・重なる字の組・はみ出す字の名前を出す', () => {
		const r = textIssues(
			{
				svg: { x: 0, y: 0, w: 100, h: 100 },
				objects: [],
				texts: [t('a', 0, 11), t('b', 10), t('c', 95)]
			},
			12
		);
		expect(r['Q-3']).toBe('「a」11px');
		expect(r['Q-4']).toContain('「a」×「b」');
		expect(r['Q-4o']).toBe('「c」');
	});
});

describe('annotations（CI の注記）', () => {
	it('改行を %0A にし、長いと分ける', () => {
		const a = annotations('比べる', ['x\ty', '50%'], 4000, 9);
		expect(a).toEqual(['::error title=比べる 1::x\ty%0A50%25']);
		expect(annotations('比べる', ['aaaa', 'bbbb', 'cccc'], 9, 9)).toHaveLength(2);
		expect(annotations('比べる', ['aaaa', 'bbbb', 'cccc'], 4, 2)).toHaveLength(2);
	});
});

describe('coverageEdges（Q-2 の四角の端を決めている物）', () => {
	it('図の大きさと、左・右・上・下の端の物を図の中の px で出す', () => {
		const s: Snap = {
			svg: box(10, 100, 1000, 600),
			objects: [{ box: box(500, 110, 300, 200), points: 8 }],
			texts: [
				{ box: box(40, 300, 60, 14), px: 12, s: 'main.js' },
				{ box: box(700, 650, 320, 14), px: 12, s: 'd = null' }
			]
		};
		expect(coverageEdges(s)).toBe(
			'図 1000×600 左 30 「main.js」 右 1000 「d = null」 上 10 物 下 564 「d = null」'
		);
	});
	it('図の外の物は数えない（coverage と同じ）', () => {
		const s: Snap = {
			svg: box(0, 0, 100, 100),
			objects: [{ box: box(10, 10, 20, 20), points: 8 }],
			texts: [{ box: box(500, 500, 10, 10), px: 12, s: '外' }]
		};
		expect(coverageEdges(s)).toBe('図 100×100 左 10 物 右 30 物 上 10 物 下 30 物');
	});
});

describe('annotations の種類', () => {
	it('notice を選ぶと ::notice で出す（公開を止めない試しの測り）', () => {
		expect(annotations('試し', ['a'], 4000, 9, 'notice')).toEqual(['::notice title=試し 1::a']);
	});
});

describe('catchUpMs（Q-8：本番と試作のステップの時刻を同じコマの数にそろえる）', () => {
	it('S.t が目標に届いていなければ、届くまでのコマ（16 ミリ秒）の分だけ進める', () => {
		expect(catchUpMs(2592, 2600)).toBe(16);
		expect(catchUpMs(2560, 2600)).toBe(48);
	});
	it('届いていれば進めない', () => {
		expect(catchUpMs(2608, 2600)).toBe(0);
		expect(catchUpMs(2600, 2600)).toBe(0);
	});
	it('進めた後は、どちらの頁も同じ時刻になる', () => {
		for (const st of [2592, 2608]) expect(st + catchUpMs(st, 2600)).toBe(2608);
	});
});
