export const records = [
	{ boxes: 2, trucks: 1 },
	{ boxes: 5, trucks: 2 },
	{ boxes: 10, trucks: 3 }
];

export function dispatch(boxes: number) {
	if (!Number.isInteger(boxes) || boxes < 1 || boxes > 12)
		throw new RangeError('箱数は1〜12の整数');
	const closest = records.reduce((a, b) =>
		Math.abs(b.boxes - boxes) < Math.abs(a.boxes - boxes) ? b : a
	);
	return { sample: closest.boxes, estimate: closest.trucks, required: Math.ceil(boxes / 4) };
}

export function assess(predicted: number, trucks: number, decision: string, timeline: number[]) {
	const example = dispatch(4);
	if (predicted !== example.estimate) return 'estimate';
	if (trucks !== example.required) return 'capacity';
	if (decision !== 'check') return 'road';
	if (timeline.join() !== '0,1,2') return 'history';
	return 'pass';
}
