// 試作と比べるテスト Q-1〜Q-8（learn-standard.md 第 22.4。D-28）の、測った物から数を出す純粋な関数。
// 線は docs/prototype/learn/limits.json（凍結）。ここでは線を持たず、渡された線で判定する。

export type Box = { x: number; y: number; w: number; h: number };
/** 図の中の物（#svg の中の [data-hit]・[data-term] の一番外側）。points は中の多角形の点の数の一番大きい物 */
export type Obj = { box: Box; points: number };
/** 図の中の字。px は画面の上の字の大きさ */
/** s は字の中身（落ちた時に名前を出すため。測りには使わない） */
export type Txt = { box: Box; px: number; s?: string };
/** 1 つのステップを、落ち着いた時に測った物 */
/** seq：シーケンス図（learn-standard.md 23.4）が見えている時の、その四角と字。Q-3（一番小さい字）と Q-4 を当てる */
export type Snap = { svg: Box; objects: Obj[]; texts: Txt[]; seq?: { box: Box; texts: Txt[] } };

export type Limits = {
	viewports: [number, number][];
	settleMs: number;
	Q1_objectAreaRatio: number;
	Q2_coverageRatio: number;
	Q3_minTextPx: number;
	Q3_medianTextPxTolerance: number;
	Q4_textOverlapPx2: number;
	/** 字の四角を各辺この px だけ内側に縮めてから重なりを測る（接するだけ・小数の丸めを数えない） */
	Q4_insetPx: number;
	Q4_textOutside: number;
	Q5_motionPixelRatio: number;
	Q5_loopRestartExtraMs: number;
	Q6_roundedRatio: number;
	Q6_roundedMinPoints: number;
	Q7_tipMs: number;
	Q8_pixelDiffRatio: number;
	Q8_channelTolerance: number;
	/** シーケンス図を図の右に並べるレッスンは、Q-1 の線にこの比の 2 乗を掛ける（D-29） */
	seqSceneWidthRatio: number;
	/** 初めの再生の速さ（23.1） */
	playSpeedDefault: number;
	/** 測る時の速さ。試作も本番もこの速さにそろえる（23.1） */
	measureSpeed: number;
	types: Record<string, string>;
	samples: Record<string, string>;
};

export function median(xs: number[]): number {
	if (xs.length === 0) return 0;
	const s = [...xs].sort((a, b) => a - b);
	const m = Math.floor(s.length / 2);
	return s.length % 2 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
}

const area = (b: Box) => Math.max(0, b.w) * Math.max(0, b.h);

function inter(a: Box, b: Box): Box {
	const x = Math.max(a.x, b.x);
	const y = Math.max(a.y, b.y);
	return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
}

/** Q-2：物と字を囲む四角（図の中に切る）の面積 ÷ 図の面積 */
export function coverage(s: Snap): number {
	const bs = [...s.objects.map((o) => o.box), ...s.texts.map((t) => t.box)]
		.map((b) => inter(b, s.svg))
		.filter((b) => b.w > 0 && b.h > 0);
	if (bs.length === 0 || area(s.svg) === 0) return 0;
	const x0 = Math.min(...bs.map((b) => b.x));
	const y0 = Math.min(...bs.map((b) => b.y));
	const x1 = Math.max(...bs.map((b) => b.x + b.w));
	const y1 = Math.max(...bs.map((b) => b.y + b.h));
	return ((x1 - x0) * (y1 - y0)) / area(s.svg);
}

/** Q-2 の四角の 4 つの端を決めている物（落ちた時の手がかり。図の中の px）。字は中身、物は「物」と出す */
export function coverageEdges(s: Snap): string {
	const bs = [
		...s.objects.map((o) => ({ n: '物', b: inter(o.box, s.svg) })),
		...s.texts.map((t) => ({ n: `「${t.s ?? '?'}」`, b: inter(t.box, s.svg) }))
	].filter((x) => x.b.w > 0 && x.b.h > 0);
	const f = Math.round;
	const head = `図 ${f(s.svg.w)}×${f(s.svg.h)}`;
	if (bs.length === 0) return head;
	const pick = (k: (b: Box) => number, min: boolean) =>
		bs.reduce((a, c) => ((min ? k(c.b) < k(a.b) : k(c.b) > k(a.b)) ? c : a));
	const L = pick((b) => b.x, true);
	const R = pick((b) => b.x + b.w, false);
	const U = pick((b) => b.y, true);
	const D = pick((b) => b.y + b.h, false);
	return `${head} 左 ${f(L.b.x - s.svg.x)} ${L.n} 右 ${f(R.b.x + R.b.w - s.svg.x)} ${R.n} 上 ${f(U.b.y - s.svg.y)} ${U.n} 下 ${f(D.b.y + D.b.h - s.svg.y)} ${D.n}`;
}

const shrink = (b: Box, d: number): Box => ({
	x: b.x + d,
	y: b.y + d,
	w: b.w - 2 * d,
	h: b.h - 2 * d
});

/** Q-4：字どうしが重なる面積の和（2 つずつ）。inset：各辺この px だけ内側に縮めてから測る */
export function overlapArea(ts: Txt[], inset = 0): number {
	let sum = 0;
	for (let i = 0; i < ts.length; i++)
		for (let j = i + 1; j < ts.length; j++) {
			const a = ts[i];
			const b = ts[j];
			if (!a || !b) continue;
			const r = inter(shrink(a.box, inset), shrink(b.box, inset));
			if (r.w > 0 && r.h > 0) sum += r.w * r.h;
		}
	return sum;
}

/** Q-4：図の外へ出る字の数（0.5px までは丸めの差として外に出ていない） */
export function outsideCount(ts: Txt[], svg: Box, eps = 0.5): number {
	return ts.filter(
		(t) =>
			t.box.x < svg.x - eps ||
			t.box.y < svg.y - eps ||
			t.box.x + t.box.w > svg.x + svg.w + eps ||
			t.box.y + t.box.h > svg.y + svg.h + eps
	).length;
}

/** Q-6：点が minPoints 以上の多角形を持つ物の割合。物が無ければ 1（比べる物が無い） */
export function roundedRatio(objs: Obj[], minPoints: number): number {
	if (objs.length === 0) return 1;
	return objs.filter((o) => o.points >= minPoints).length / objs.length;
}

/** Q-5・Q-8：RGBA の画素の並び 2 つで、どれかの色が tol より違う画素の割合。大きさが違えば 1 */
export function pixelDiffRatio(a: Uint8Array, b: Uint8Array, tol: number): number {
	if (a.length !== b.length || a.length === 0) return 1;
	let diff = 0;
	const n = a.length / 4;
	for (let i = 0; i < a.length; i += 4) {
		if (
			Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > tol ||
			Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0)) > tol ||
			Math.abs((a[i + 2] ?? 0) - (b[i + 2] ?? 0)) > tol ||
			Math.abs((a[i + 3] ?? 0) - (b[i + 3] ?? 0)) > tol
		)
			diff++;
	}
	return diff / n;
}

/** Q-8 が落ちた時の手がかり：色が tol より違う画素を囲む四角（画素）と、その数。w は絵の幅。違いが無ければ null */
export function diffBox(
	a: Uint8Array,
	b: Uint8Array,
	w: number,
	tol: number
): { x: number; y: number; w: number; h: number; n: number } | null {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -1;
	let y1 = -1;
	let n = 0;
	for (let i = 0; i < Math.min(a.length, b.length); i += 4) {
		let d = false;
		for (let c = 0; c < 4; c++) if (Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)) > tol) d = true;
		if (!d) continue;
		const k = i / 4;
		const x = k % w;
		const y = Math.floor(k / w);
		n++;
		x0 = Math.min(x0, x);
		y0 = Math.min(y0, y);
		x1 = Math.max(x1, x);
		y1 = Math.max(y1, y);
	}
	return n ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n } : null;
}

/** Q-8：落ち着くまで進めた後、ステップの時刻（S.t）が target に届いていなければ、届くまでのコマの分（ミリ秒）。
 * S.t はコマ（frameMs）ごとに増えるので、go の時刻とコマの位相がずれると 1 コマ違う（2592 と 2608）。届くまで進めて両方をそろえる */
export function catchUpMs(st: number, target: number, frameMs = 16): number {
	return st >= target ? 0 : Math.ceil((target - st) / frameMs) * frameMs;
}

/** 1 つのステップの数（Q-1〜Q-4・Q-6） */
export type StepMetrics = {
	objectArea: number;
	coverage: number;
	minText: number;
	medianText: number;
	overlap: number;
	outside: number;
	rounded: number;
};

/** シーケンス図の字は、一番小さい字（Q-3）・重なり・はみ出し（Q-4）に入れる。字の大きさの中央の値（Q-3m）は試作の図と比べる物なので #svg の字だけ */
export function stepMetrics(s: Snap, minPoints: number, inset = 0): StepMetrics {
	const px = s.texts.map((t) => t.px);
	const all = px.concat((s.seq?.texts ?? []).map((t) => t.px));
	return {
		objectArea: median(s.objects.map((o) => area(o.box))),
		coverage: coverage(s),
		minText: all.length ? Math.min(...all) : Infinity,
		medianText: median(px),
		overlap: overlapArea(s.texts, inset) + (s.seq ? overlapArea(s.seq.texts, inset) : 0),
		outside: outsideCount(s.texts, s.svg) + (s.seq ? outsideCount(s.seq.texts, s.seq.box) : 0),
		rounded: roundedRatio(s.objects, minPoints)
	};
}

/** 型の比べる相手：試作の同じ型の全ステップの中央の値 */
export function medianMetrics(ms: StepMetrics[]): StepMetrics {
	const pick = (k: keyof StepMetrics) => median(ms.map((m) => m[k]));
	return {
		objectArea: pick('objectArea'),
		coverage: pick('coverage'),
		minText: pick('minText'),
		medianText: pick('medianText'),
		overlap: pick('overlap'),
		outside: pick('outside'),
		rounded: pick('rounded')
	};
}

/** 4 つの型に無い型の比べる相手：4 つの型の値のうち一番小さい物（limits.json の otherTypes） */
export function minMetrics(ms: StepMetrics[]): StepMetrics {
	const pick = (k: keyof StepMetrics) => Math.min(...ms.map((m) => m[k]));
	return {
		objectArea: pick('objectArea'),
		coverage: pick('coverage'),
		minText: pick('minText'),
		medianText: pick('medianText'),
		overlap: pick('overlap'),
		outside: pick('outside'),
		rounded: pick('rounded')
	};
}

export type Verdict = { q: string; prod: number; proto: number; ok: boolean };

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** 本番の 1 ステップを、比べる相手（試作の同じステップ、または型の中央の値）と比べる（Q-1〜Q-4・Q-6）。
 * seq：シーケンス図を図の右に並べるレッスン。図が seqSceneWidthRatio の幅になるので、Q-1 の線にその 2 乗を掛ける（23.4） */
export function judgeStep(
	prod: StepMetrics,
	proto: StepMetrics,
	L: Limits,
	o: { seq?: boolean } = {}
): Verdict[] {
	const q1 = L.Q1_objectAreaRatio * (o.seq ? L.seqSceneWidthRatio ** 2 : 1);
	const v = (q: string, p: number, t: number, ok: boolean): Verdict => ({
		q,
		prod: r3(p),
		proto: r3(t),
		ok
	});
	return [
		v('Q-1', prod.objectArea, proto.objectArea, prod.objectArea >= proto.objectArea * q1),
		v('Q-2', prod.coverage, proto.coverage, prod.coverage >= proto.coverage * L.Q2_coverageRatio),
		v('Q-3', prod.minText, L.Q3_minTextPx, prod.minText >= L.Q3_minTextPx),
		v(
			'Q-3m',
			prod.medianText,
			proto.medianText,
			prod.medianText >= proto.medianText - L.Q3_medianTextPxTolerance
		),
		v('Q-4', prod.overlap, L.Q4_textOverlapPx2, prod.overlap <= L.Q4_textOverlapPx2),
		v('Q-4o', prod.outside, L.Q4_textOutside, prod.outside <= L.Q4_textOutside),
		v('Q-6', prod.rounded, proto.rounded, prod.rounded >= proto.rounded * L.Q6_roundedRatio)
	];
}

/** Q-2 の全ステップの中央の値 */
export function judgeCoverageMedian(prod: StepMetrics[], proto: StepMetrics[], L: Limits): Verdict {
	const p = median(prod.map((m) => m.coverage));
	const t = median(proto.map((m) => m.coverage));
	return { q: 'Q-2m', prod: r3(p), proto: r3(t), ok: p >= t * L.Q2_coverageRatio };
}

/** 落ちた時に直す手がかり：12px 未満の字・重なる字の組・はみ出す字の名前 */
export function textIssues(
	s: Snap,
	minPx: number,
	inset = 0
): { 'Q-3': string; 'Q-4': string; 'Q-4o': string } {
	const n = (t: Txt) => `「${t.s ?? '?'}」`;
	const small = s.texts.filter((t) => t.px < minPx).map((t) => `${n(t)}${t.px}px`);
	const pairs: string[] = [];
	for (let i = 0; i < s.texts.length; i++)
		for (let j = i + 1; j < s.texts.length; j++) {
			const a = s.texts[i];
			const b = s.texts[j];
			if (!a || !b) continue;
			const r = inter(shrink(a.box, inset), shrink(b.box, inset));
			if (r.w > 0 && r.h > 0) pairs.push(`${n(a)}×${n(b)} ${Math.round(r.w * r.h)}px²`);
		}
	if (s.seq) {
		const st = s.seq.texts;
		small.push(...st.filter((t) => t.px < minPx).map((t) => `シーケンス図${n(t)}${t.px}px`));
		for (let i = 0; i < st.length; i++)
			for (let j = i + 1; j < st.length; j++) {
				const a = st[i];
				const b = st[j];
				if (!a || !b) continue;
				const r = inter(shrink(a.box, inset), shrink(b.box, inset));
				if (r.w > 0 && r.h > 0)
					pairs.push(`シーケンス図${n(a)}×${n(b)} ${Math.round(r.w * r.h)}px²`);
			}
	}
	const svg = s.svg;
	const cut = s.texts
		.filter(
			(t) =>
				t.box.x < svg.x - 0.5 ||
				t.box.y < svg.y - 0.5 ||
				t.box.x + t.box.w > svg.x + svg.w + 0.5 ||
				t.box.y + t.box.h > svg.y + svg.h + 0.5
		)
		.map(n);
	return { 'Q-3': small.join(' '), 'Q-4': pairs.join(' '), 'Q-4o': cut.join(' ') };
}

/** GitHub Actions の ::error 注記。1 件 per 字まで・max 件まで。改行は %0A（Actions の記録は読めなくても、注記は読める） */
export function annotations(
	title: string,
	lines: string[],
	per = 4000,
	max = 9,
	level: 'error' | 'notice' = 'error'
): string[] {
	const out: string[] = [];
	let cur = '';
	for (const l of lines) {
		if (cur && cur.length + l.length + 1 > per) {
			out.push(cur);
			cur = '';
		}
		cur += (cur ? '\n' : '') + l;
	}
	if (cur) out.push(cur);
	return out
		.slice(0, max)
		.map(
			(c, i) =>
				`::${level} title=${title} ${i + 1}::${c.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`
		);
}
