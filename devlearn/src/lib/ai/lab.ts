// 検証点 (4, 8) は更新式に含めない。3点目だけ記録のずれを入れられる。
export function train(steps: number, rate: number, offset: number) {
	let weight = 0;
	for (let i = 0; i < steps; i++) {
		const gradient = (2 / 3) * (14 * (weight - 2) - 3 * offset);
		weight -= rate * gradient;
	}
	const d = weight - 2;
	const loss = (d ** 2 + (2 * d) ** 2 + (3 * d - offset) ** 2) / 3;
	return { weight, loss, validation: (4 * weight - 8) ** 2 };
}

export function runLab(kind: string, x: number): number[] {
	if (!Number.isInteger(x) || x < 0 || x > 100) {
		throw new RangeError('x must be an integer in [0, 100]');
	}

	switch (kind) {
		case 'fit': {
			const ts = [1, 2, 3];
			const ys = [2, 4, 6];
			const w = x / 25;
			const pred = w * 4;
			let mse = 0;
			let deriv = 0;
			for (let i = 0; i < ts.length; i++) {
				const err = ys[i] - w * ts[i];
				mse += err * err;
				deriv += 2 * err * -ts[i];
			}
			mse /= ts.length;
			deriv /= ts.length;
			return [w, pred, mse, deriv];
		}
		case 'classify': {
			const scores = [95, 80, 65, 55, 40, 20];
			const labels = [1, 0, 1, 1, 0, 0];
			let tp = 0;
			let fp = 0;
			let fn = 0;
			let tn = 0;
			for (let i = 0; i < scores.length; i++) {
				const pred = scores[i] >= x ? 1 : 0;
				const label = labels[i];
				if (pred === 1 && label === 1) tp++;
				else if (pred === 1 && label === 0) fp++;
				else if (pred === 0 && label === 1) fn++;
				else tn++;
			}
			return [tp, fp, fn, tn];
		}
		case 'attention': {
			const scores = [1, x / 25, 2];
			const values = [2, 8, 5];
			const max = Math.max(...scores);
			const exps = scores.map((s) => Math.exp(s - max));
			const sum = exps.reduce((a, b) => a + b, 0);
			const weights = exps.map((e) => e / sum);
			const weighted = weights.reduce((acc, w, i) => acc + w * values[i], 0);
			return [weights[0], weights[1], weights[2], weighted];
		}
		case 'search': {
			const relevant = new Set([1, 3, 5]);
			const k = 1 + Math.floor(x / 20);
			let rel = 0;
			for (let i = 1; i <= k; i++) {
				if (relevant.has(i)) rel++;
			}
			return [k, rel, rel / k, rel / 3];
		}
		case 'serve': {
			const capacity = 60;
			const demand = x;
			const processed = Math.min(demand, capacity);
			const wait = Math.max(0, demand - capacity) * 10;
			return [demand, processed, wait, wait / capacity];
		}
		default:
			throw new RangeError(`unknown kind: ${kind}`);
	}
}
