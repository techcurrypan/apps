export type Digit = 0 | 1;
export type Example = { label: Digit; pixels: number[] };
export type Model = [number[], number[]];

// 5列×7行。上から順に、塗ったマスを1で表す。
const grid = (...rows: string[]) => rows.join('').split('').map(Number);
export const examples: Example[] = [
	{ label: 0, pixels: grid('01110', '10001', '10001', '10001', '10001', '10001', '01110') },
	{ label: 0, pixels: grid('00100', '01010', '01010', '01010', '01010', '01010', '00100') },
	{ label: 1, pixels: grid('00100', '01100', '00100', '00100', '00100', '00100', '01110') },
	{ label: 1, pixels: grid('00100', '00100', '00100', '00100', '00100', '00100', '00100') }
];
export const unknown = grid('01110', '10001', '10001', '10001', '10001', '01010', '00100');
export const one = grid('00100', '01100', '10100', '00100', '00100', '00100', '11111');

export function train(data: Example[]): Model {
	function mean(label: Digit) {
		const group = data.filter((e) => e.label === label);
		if (!group.length) throw new RangeError('0と1の見本がそれぞれ必要です');
		return Array.from(
			{ length: 35 },
			(_, i) => group.reduce((sum, e) => sum + e.pixels[i], 0) / group.length
		);
	}
	return [mean(0), mean(1)];
}
export function predict(
	model: Model,
	pixels: number[]
): { label: Digit | null; distances: [number, number] } {
	const distance = (pattern: number[]) =>
		pattern.reduce((sum, v, i) => sum + (pixels[i] - v) ** 2, 0);
	const zero = distance(model[0]),
		unit = distance(model[1]);
	// 見本が3枚のときに生じる 1/3 の丸め誤差を吸収する。4枚の実験で最小の差は1/9以上。
	const tied = Math.abs(zero - unit) < 1e-10;
	return { label: tied ? null : zero < unit ? 0 : 1, distances: [zero, unit] };
}
