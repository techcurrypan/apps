// Q-11 の計算：2 枚の絵の差を、隣り合う所でまとめた塊にする（learn-standard.md 25.5）
import type { PNG } from 'pngjs';

export type Box = { x: number; y: number; w: number; h: number; cells: number };
type Img = Pick<PNG, 'width' | 'height' | 'data'>;

const CELL = 4;
/** この数のます目より近い塊は、1 つの物の中の変化とみる（画面の上で約 32px） */
const NEAR = 4;
const DIFF = 24;

/** 変わった画素をます目にし、近い物どうしをまとめる */
export function blobs(a: Img, b: Img): Box[] {
	const cols = Math.ceil(a.width / CELL),
		rows = Math.ceil(a.height / CELL),
		on = new Uint8Array(cols * rows);
	for (let y = 0; y < a.height; y++)
		for (let x = 0; x < a.width; x++) {
			const i = (y * a.width + x) * 4;
			const d =
				Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0)) +
				Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0)) +
				Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0));
			if (d > DIFF) on[Math.floor(y / CELL) * cols + Math.floor(x / CELL)] = 1;
		}
	const out: Box[] = [];
	for (let s = 0; s < on.length; s++) {
		if (!on[s]) continue;
		on[s] = 0;
		const q = [s];
		let x0 = cols,
			x1 = 0,
			y0 = rows,
			y1 = 0,
			cells = 0;
		for (let c = q.pop(); c !== undefined; c = q.pop()) {
			const cx = c % cols,
				cy = Math.floor(c / cols);
			cells++;
			x0 = Math.min(x0, cx);
			x1 = Math.max(x1, cx);
			y0 = Math.min(y0, cy);
			y1 = Math.max(y1, cy);
			for (let ny = Math.max(0, cy - NEAR); ny <= Math.min(rows - 1, cy + NEAR); ny++)
				for (let nx = Math.max(0, cx - NEAR); nx <= Math.min(cols - 1, cx + NEAR); nx++)
					if (on[ny * cols + nx]) {
						on[ny * cols + nx] = 0;
						q.push(ny * cols + nx);
					}
		}
		out.push({
			x: x0 * CELL,
			y: y0 * CELL,
			w: (x1 - x0 + 1) * CELL,
			h: (y1 - y0 + 1) * CELL,
			cells
		});
	}
	return out;
}

const GAP = CELL * NEAR;
/** 枠と枠の間が近い物は、1 つにまとめる（物と、その真下の名前の札） */
function join(list: Box[]): Box[] {
	const out = list.slice();
	for (let i = 0; i < out.length; i++)
		for (let j = i + 1; j < out.length; j++) {
			const a = out[i] as Box,
				b = out[j] as Box;
			if (
				a.x - b.x - b.w > GAP ||
				b.x - a.x - a.w > GAP ||
				a.y - b.y - b.h > GAP ||
				b.y - a.y - a.h > GAP
			)
				continue;
			const x = Math.min(a.x, b.x),
				y = Math.min(a.y, b.y);
			out[i] = {
				x,
				y,
				w: Math.max(a.x + a.w, b.x + b.w) - x,
				h: Math.max(a.y + a.h, b.y + b.h) - y,
				cells: a.cells + b.cells
			};
			out.splice(j, 1);
			i = -1;
			break;
		}
	return out;
}

const like = (a: number, b: number) => Math.abs(a - b) <= Math.max(16, 0.25 * Math.max(a, b));

/** 動いている所の数。速い物は「居た所」と「来た所」の 2 つに割れるので、同じ大きさの 2 つは 1 つと数える */
export function movingPlaces(list: Box[]): Box[] {
	const big = join(list.filter((b) => b.cells > 2));
	if (big.length === 2) {
		const [a, b] = big as [Box, Box];
		if (like(a.w, b.w) && like(a.h, b.h)) return [a];
	}
	return big;
}
