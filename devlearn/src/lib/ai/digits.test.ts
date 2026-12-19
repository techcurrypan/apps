import { expect, it } from 'vitest';
import { examples, unknown, one, train, predict } from './digits';

it('正解の数字ごとに、各マスが塗られた割合を学ぶ', () => {
	const model = train(examples);
	for (const label of [0, 1] as const) {
		expect(model[label]).toHaveLength(35);
		expect(model[label]).toContain(0.5);
		expect(model[label]).toContain(1);
		expect(model[label]).toContain(0);
		expect(model[label]).toEqual(
			examples[label * 2].pixels.map((v, i) => (v + examples[label * 2 + 1].pixels[i]) / 2)
		);
	}
});
it('学習に使っていない2枚を正しく区別できる', () => {
	const model = train(examples);
	for (const [expected, pixels] of [unknown, one].entries()) {
		expect(examples.some((e) => e.pixels.join() === pixels.join())).toBe(false);
		expect(predict(model, pixels).label).toBe(expected);
	}
});
it('正解を逆にして学び直したときだけ予測が逆転する', () => {
	const before = train(examples);
	const changed = examples.map((e) => ({
		...e,
		label: e.label === 1 ? (0 as const) : (1 as const)
	}));
	expect(predict(before, unknown).label).toBe(0);
	expect(predict(train(changed), unknown).label).toBe(1);
	expect(predict(before, unknown).label).toBe(0);
});
it('差の二乗を合計し、同点を保留する', () => {
	const a = Array(35).fill(0),
		b = [...a];
	b[0] = 0.5;
	expect(predict([a, b], a)).toEqual({ label: 0, distances: [0, 0.25] });
	expect(predict([b, b], a).label).toBeNull();
	expect(() => train(examples.slice(0, 2))).toThrow(RangeError);
});
it('見本を3対1に分けてもずれが両方7なら保留する', () => {
	const data = structuredClone(examples);
	data[2].label = 0;
	data[0].pixels[30] = 1;
	const input = [...one];
	input[1] = 1;
	const result = predict(train(data), input);
	for (const distance of result.distances) expect(distance).toBeCloseTo(7, 10);
	expect(result.label).toBeNull();
});
