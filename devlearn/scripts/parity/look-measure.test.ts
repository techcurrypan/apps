import { describe, expect, it } from 'vitest';
import { blobs, movingPlaces } from './look-measure.ts';

const W = 400,
	H = 200;
const img = (...rects: [number, number, number, number][]) => {
	const data = Buffer.alloc(W * H * 4, 255);
	for (const [x, y, w, h] of rects)
		for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) data[(j * W + i) * 4] = 0;
	return { width: W, height: H, data };
};

describe('Q-11：同時に動く所を数える（learn-standard.md 25.5）', () => {
	it('同じ絵なら 0、1 か所だけ変われば 1', () => {
		expect(movingPlaces(blobs(img(), img()))).toHaveLength(0);
		expect(movingPlaces(blobs(img(), img([40, 40, 40, 40])))).toHaveLength(1);
	});
	it('離れた 2 か所で、大きさの違う物が変われば 2', () => {
		expect(movingPlaces(blobs(img(), img([10, 10, 30, 30], [250, 60, 120, 100])))).toHaveLength(2);
	});
	it('速く動く 1 つの物は、居た所と来た所に割れても 1 つと数える', () => {
		expect(movingPlaces(blobs(img([10, 60, 40, 40]), img([200, 60, 40, 40])))).toHaveLength(1);
	});
	it('近い所の変化は、1 つの物の中の変化とみる', () => {
		expect(blobs(img(), img([40, 40, 20, 20], [72, 40, 20, 20]))).toHaveLength(1);
	});
});
