// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// 学習画面に足す形・札の関数（learn-standard.md 22.3）。凍結した core.js の後に読まれる。
// core.js にある名前（関数・const）を定め直さない・代入しない（scripts/build-learn3.test.ts で確かめる）。
// let の状態（PJ・LIFT・ISOK・UIK・INK・NOW・HOV）は core.js と同じ使い方だけ。

// 式の分解の札（core.js の anatomy）を、字の形によらず重ならないようにした物。
// anatomy は部分の字を tw（英数は字の大きさの 0.6 倍）で見積もった幅で並べる。手元の字は見積もりどおりでも、
// Linux の等幅の字は少し広く、隣の部分に数 px 重なる（CI の試作と比べる Q-4）。部分の字ごとに見積もった幅を
// textLength に入れて、描く幅を並べた幅に合わせる。絵は anatomy と同じ（textLength のほかは変えない）
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 同じ頁のレッスンのファイルから呼ぶ
function anatomyFit(x, y, parts, t, o = {}) {
	const unesc = (s) =>
		s
			.replace(/&lt;/g, '<')
			.replace(/&gt;/g, '>')
			.replace(/&quot;/g, '"')
			.replace(/&#39;/g, "'")
			.replace(/&amp;/g, '&');
	return anatomy(x, y, parts, t, o).replace(
		/<text ([^>]*?)class="m" style="font-size:([\d.]+)px;font-weight:800;([^"]*)">([^<]*)<\/text>/g,
		(all, pre, size, rest, txt) =>
			`<text ${pre}class="m" textLength="${tw(unesc(txt), Number(size))}" lengthAdjust="spacingAndGlyphs" style="font-size:${size}px;font-weight:800;${rest}">${txt}</text>`
	);
}

// ---- いま何が起きているか（実況。learn-standard.md 23.3）----
// ステップの now：[[始まる時のミリ秒, '文'], …]。動き 1 つに 1 つ。時刻 t までで一番新しい物を選ぶ
function nowAt(t, now) {
	let cur = null;
	for (const e of now || []) if (t >= e[0]) cur = e;
	return cur;
}
// 図の上の端（今の構図の左上。o.right なら右上）に「いま：〜」の 1 行。画面の上で 16px（UIK で寄っても引いても同じ）。替わる時に 0.3 秒で現れる
function nowLine(t, now, o = {}) {
	const e = nowAt(t, now);
	if (!e) return '';
	const k = UIK,
		sz = 16 * k,
		s = 'いま：' + e[1];
	const h = sz + 14 * k,
		w = tw(s, sz) + 26 * k,
		x = o.right ? S.cam[0] + S.cam[2] - 12 * k - w : S.cam[0] + 12 * k,
		y = S.cam[1] + 10 * k;
	const op = P(t, e[0], 300);
	return (
		`<g data-now="1" style="opacity:${op.toFixed(3)};pointer-events:none">` +
		`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" style="fill:var(--pn);stroke:var(--acc);stroke-width:${(1.6 * k).toFixed(2)}"/>` +
		`<text x="${(x + 13 * k).toFixed(1)}" y="${(y + h / 2 + sz * 0.36).toFixed(1)}" style="font-size:${sz.toFixed(2).replace(/\.?0+$/, '')}px;font-weight:800;fill:var(--ink)">${esc(s)}</text></g>`
	);
}
// 各ステップの絵の後に実況を足す（now の無いステップはそのまま）。o は nowLine に渡す（o.right：右上に置く）
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 同じ頁のレッスンのファイルから呼ぶ
function withNow(steps, o = {}) {
	for (const stp of steps) {
		if (!stp.now || !stp.now.length || stp.__now) continue;
		const d = stp.draw;
		stp.draw = function (t) {
			return d.call(this, t) + nowLine(t, this.now, o);
		};
		stp.__now = true;
	}
}

// ---- シーケンス図（learn-standard.md 23.4）----
// seq：{ lanes: ['名前' か ['名前', '色'], …], msgs: [{ from, to, label, at, step, c, d }] }
// step のステップの時刻 t の絵を、幅 w・高さ h（画面の px。1 単位 = 1px）で描く。
// 前のステップまでの矢印は薄く、いまのステップの矢印は at から 1.2 秒で伸びる。まだ起きていない矢印は出さない
const SEQ_GROW = 1200;
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から呼ぶ
function seqDraw(seq, step, t, w, h) {
	const lanes = seq.lanes.map((x) =>
		Array.isArray(x) ? { n: x[0], c: x[1] } : { n: x, c: C.gray }
	);
	// 左右の余白 24px。レーンの間 gap は、名前の札が隣と 6px 空くように札の幅を抑えるのに使う
	const gap = (w - 48) / lanes.length;
	const lx = (n) => {
		const i = lanes.findIndex((x) => x.n === n);
		return 24 + gap * (i + 0.5);
	};
	// 名前の字が隣の間に入らない時（6 レーンを狭い幅で）は、名前の札を 2 段に互い違いに置く（同じ段の札は 1 つおき）
	const stag = lanes.some((ln) => tw(ln.n, 13) + 8 > gap - 6);
	// 矢印は時の順（ステップ、その中の時刻）に上から下へ。msgs の並びの番号 i は data-msg に残す
	const order = seq.msgs
		.map((m, i) => ({ m, i }))
		.sort((a, b) => a.m.step - b.m.step || a.m.at - b.m.at || a.i - b.i);
	// only：そのステップだけの矢印（起きなかったやり取り・後の出来事の先見せ）は、後のステップに残さない
	const shown = order.filter(
		({ m }) => !(m.step > step || (m.step === step && t < m.at) || (m.only && m.step !== step))
	);
	// いまのステップで一番新しい矢印（いまの出来事）
	// 無ければ、marks（前の矢印を、このステップの時刻 at から指す）で一番新しい時刻の物（同じ時刻なら全て）。
	// marks で指した矢印は、図の荷物と同じ時計で at から 1.2 秒で伸び直す（下に薄い全体を残す）
	const cur = new Set(),
		still = new Set();
	let curI = -1,
		markAt = -1;
	for (const { m, i } of shown) if (m.step === step) curI = i;
	if (curI >= 0) cur.add(curI);
	else {
		for (const k of seq.marks || [])
			if (k.step === step && t >= k.at && seq.msgs[k.msg] && k.at > markAt) markAt = k.at;
		for (const k of seq.marks || [])
			if (k.step === step && k.at === markAt && seq.msgs[k.msg]) {
				cur.add(k.msg);
				// still：伸び直さず、その時刻からすぐ強める（図の状態の札が変わるのと同じ時）
				if (k.still) still.add(k.msg);
			}
	}
	// 下の 48px は再生の釦（もう一度・一時停止・速さ）が重なる帯なので、矢印はその上に収める。
	// 1 行は 22px 以上。全ての矢印が入らない時は、古い矢印から上へ送る（いまの矢印はいつも見える）
	const top = stag ? 80 : 50,
		avail = h - top - 56,
		rowH = Math.max(22, Math.min(44, avail / Math.max(1, seq.msgs.length))),
		cap = Math.max(1, Math.floor(avail / rowH)),
		// 指した矢印が上へ送られて見えない時は、その矢印が一番上に来る所まで戻す
		first = Math.min(
			Math.max(0, shown.length - cap),
			...shown.map(({ i }, j) => (cur.has(i) ? j : Infinity))
		),
		dy = Math.min(14, rowH * 0.4);
	let s = '';
	for (const [i, ln] of lanes.entries()) {
		const x = lx(ln.n),
			py = stag && i % 2 ? 40 : 10;
		s += `<g data-lane="${esc(ln.n)}" data-d="${esc(ln.n)}：シーケンス図の縦の線。上から下へ時間が進む" style="cursor:help">`;
		s += `<path d="M${x.toFixed(1)} ${top - 8} V${(h - 8).toFixed(1)}" style="stroke:${ln.c};stroke-width:2;stroke-dasharray:5 5;opacity:.55"/>`;
		const fw = stag ? tw(ln.n, 13) + 14 : Math.min(tw(ln.n, 13) + 20, gap - 6);
		s += `<rect x="${(x - fw / 2).toFixed(1)}" y="${py}" width="${fw.toFixed(1)}" height="26" rx="13" style="fill:color-mix(in srgb, ${ln.c} 16%, var(--pn));stroke:${ln.c};stroke-width:1.6"/>`;
		s += `<text x="${x.toFixed(1)}" y="${py + 17.7}" text-anchor="middle" style="font-size:13px;font-weight:800;fill:var(--ink)">${esc(ln.n)}</text></g>`;
	}
	shown.slice(first, first + cap).forEach(({ m, i }, row) => {
		const inStep = m.step === step,
			isCur = cur.has(i),
			marked = isCur && !inStep && !still.has(i);
		const p = inStep ? P(t, m.at, SEQ_GROW) : marked ? P(t, markAt, SEQ_GROW) : 1;
		const c = m.c || C.blue;
		const x1 = lx(m.from),
			y1 = top + row * rowH + rowH * 0.55;
		const op = isCur ? 1 : inStep ? 0.6 : 0.3;
		// lost：途中で捨てられた（相手に届かない）。0.55 の所で止まり × を付ける
		const reach = m.lost ? 0.55 : 1;
		const sw = isCur ? 3.4 : 2;
		s += `<g data-msg="${i}"${isCur ? ' data-cur="1"' : ''}${m.lost ? ' data-lost="1"' : ''} data-d="${esc(m.d || m.label)}" style="opacity:${op};cursor:help">`;
		let tx, ty, a;
		if (m.from === m.to) {
			// 自分への矢印：レーンの外側（左半分のレーンは右、右半分は左）へ出て、少し下で戻る輪。札は輪の外側
			const li = lanes.findIndex((x) => x.n === m.from),
				dir = li < lanes.length / 2 ? 1 : -1;
			const r = Math.min(34, gap * 0.42),
				yb = y1 + Math.max(8, dy);
			const pts = [
				[x1, y1],
				[x1 + dir * r, y1],
				[x1 + dir * r, yb],
				[x1, yb]
			];
			const pp = partial(pts, p);
			if (marked)
				s += `<path d="M${pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}" style="fill:none;stroke:${c};stroke-width:2;opacity:.3;stroke-linejoin:round"/>`;
			s += `<path d="M${pp.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}" style="fill:none;stroke:${c};stroke-width:${sw};stroke-linecap:round;stroke-linejoin:round"/>`;
			const e = pp[pp.length - 1],
				e0 = pp[pp.length - 2] || pts[0];
			a = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
			if (p > 0.05) s += head(e[0], e[1], a, c, 10);
			tx = x1 + dir * (r + 4);
			// 札は輪の上の辺の高さ（次の行の矢印の札と重ならない）
			ty = y1 + 2;
			s += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${dir > 0 ? 'start' : 'end'}" class="m" style="paint-order:stroke;stroke:var(--pn);stroke-width:4px;stroke-linejoin:round;font-size:${isCur ? 13.5 : 12.5}px;font-weight:800;fill:${edgeC(c)};opacity:${p.toFixed(3)}">${esc(m.label)}</text></g>`;
			return;
		}
		const x2 = lx(m.to),
			y2 = y1 + dy;
		const xe = lerp(x1, x2, p * reach),
			ye = lerp(y1, y2, p * reach);
		if (marked)
			s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${lerp(x1, x2, reach).toFixed(1)} ${lerp(y1, y2, reach).toFixed(1)}" style="fill:none;stroke:${c};stroke-width:2;opacity:.3"/>`;
		s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${xe.toFixed(1)} ${ye.toFixed(1)}" style="fill:none;stroke:${c};stroke-width:${sw};stroke-linecap:round"/>`;
		if (m.lost) {
			if (p >= 1) s += cross(xe, ye, 7, C.red, { flat: true });
		} else if (p > 0.05) s += head(xe, ye, Math.atan2(y2 - y1, x2 - x1), c, 10);
		tx = m.lost ? lerp(x1, x2, reach / 2) : (x1 + x2) / 2;
		s += `<text x="${tx.toFixed(1)}" y="${(Math.min(y1, y2) - 5).toFixed(1)}" text-anchor="middle" class="m" style="paint-order:stroke;stroke:var(--pn);stroke-width:4px;stroke-linejoin:round;font-size:${isCur ? 13.5 : 12.5}px;font-weight:800;fill:${edgeC(c)};opacity:${p.toFixed(3)}">${esc(m.label)}</text></g>`;
	});
	return s;
}

// ---- 速さ（learn-standard.md 23.1・U-49・U-68）----
// 釦に出す 1× は、core.js の速さ（S.speed）の 0.5 倍（D-40）。1 つの動きが 3.6 秒ほどになる
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から使う
const SPEED_UNIT = 0.5;
const SPEEDS = [0.25, 0.5, 1, 2, 3, 5]; // 釦に出す数。5 倍まで（U-52）
// 見る人が残した釦の数（devlearn.speed2）がこの中にあればそれ、無ければ 1
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から呼ぶ
function speedFrom(stored) {
	const v = Number(stored);
	return stored !== null && stored !== undefined && SPEEDS.includes(v) ? v : 1;
}

// ---- 1 つ動いたら止まる（B-13・U-66）----
// 動きの終わり end の手前で止めるか。core.js は 1 こまで最大 60 ミリ秒分進む（「動きを減らす」設定では 6 倍）ので、
// 次の 1 こまで end を越えうる所に来たら止める。これより短い手前しか見ないと、遅い端末で次の動きへ流れる
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から呼ぶ
function beatHalt(t, end, speed, reduced) {
	return t + 60 * speed * (reduced ? 6 : 1) >= end;
}

// ---- たとえと前提の橋（explanation-standard.md 13.2・13.3。詳しさ「はじめて」の本文に添える）----
// たとえ：ステップの analogy（text と、本物と違う所 limit）。host.js が本文の下に置く
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から呼ぶ
function analogyBox(a) {
	if (!a || !a.text) return '';
	return `<div class="callout dl-analogy"><b>たとえると</b>${esc(a.text)}<span class="dl-limit"><i>本物と違う所</i>${esc(a.limit || '')}</span></div>`;
}
// 前提の橋：レッスンの bridge（前提のレッスンごとに、ここで使う要点 1〜3 行）。言葉をそろえるステップの言葉の上に置く。
// 前提のレッスンは開けるだけで、ロックしない（L-2）
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- host.js から呼ぶ
function bridgeBox(bridge) {
	if (!bridge || !bridge.length) return '';
	const rows = bridge
		.map(
			(b) =>
				`<li><a href="/lesson/${esc(b.id)}">${esc(b.t || b.id)}</a><ul>${b.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></li>`
		)
		.join('');
	return `<div class="dl-bridge"><h4>前のレッスンから使うこと</h4><ul>${rows}</ul></div>`;
}
