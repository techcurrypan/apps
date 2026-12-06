// 頁の中で走らせる測り（learn-standard.md 22.4「どう測るか」）。tsx が関数に足す補助の名前で頁の中で落ちないよう、文字の JavaScript で持つ。
// 試作 learn11 も本番の組み立てた頁も、凍結した core.js の window.__s を持つので、同じ測りが両方で動く。

/** 今の図を測る：物（#svg の中の [data-hit]・[data-term] の一番外側）・字（#svg の中の text）。見えない物（不透明度 0.05 未満）は数えない。
 * 字の四角は、横は描いた幅、縦は字の大きさ（em の四角。行の高さの余白を含めない）。図の外に丸ごと出た字は図に切られて見えないので数えない（一部だけ出た字は Q-4 のはみ出し） */
export const SNAP = `(() => {
	const svg = document.querySelector('#svg');
	const sr = svg.getBoundingClientRect();
	const R = (r) => ({ x: r.left, y: r.top, w: r.width, h: r.height });
	const op = (el) => { let o = 1; for (let e = el; e && e !== svg; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity || '1'); } return o; };
	const pts = (el) => { if (el.tagName === 'polygon' || el.tagName === 'polyline') return (el.getAttribute('points') || '').trim().split(/[\\s,]+/).filter(Boolean).length / 2; if (el.tagName === 'path') return ((el.getAttribute('d') || '').match(/[MLHVCSQTAZmlhvcsqtaz]/g) || []).filter((c) => !/[Zz]/.test(c)).length; return 0; };
	const SEL = '[data-hit],[data-term]';
	const objects = [];
	for (const el of svg.querySelectorAll(SEL)) {
		if (el.parentElement && el.parentElement.closest(SEL) && svg.contains(el.parentElement.closest(SEL))) continue;
		if (op(el) < 0.05) continue;
		const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
		let p = 0; for (const s of el.querySelectorAll('polygon,path')) p = Math.max(p, pts(s));
		objects.push({ box: R(r), points: p });
	}
	const textsIn = (root) => { const rr = root.getBoundingClientRect(); const out = [];
		const opR = (el) => { let o = 1; for (let e = el; e && e !== root; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity || '1'); } return o; };
		for (const el of root.querySelectorAll('text')) {
			if (!el.textContent.trim() || opR(el) < 0.05) continue;
			const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
			if (r.right <= rr.left || r.left >= rr.right || r.bottom <= rr.top || r.top >= rr.bottom) continue;
			const m = el.getScreenCTM(); const k = m ? Math.hypot(m.a, m.b) : 1;
			const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * k * 100) / 100;
			const cy = r.top + r.height / 2;
			out.push({ box: { x: r.left, y: cy - px / 2, w: r.width, h: px }, px, s: el.textContent.trim().slice(0, 24) });
		}
		return out; };
	const texts = textsIn(svg);
	// シーケンス図（learn-standard.md 23.4）：見えている時だけ、字を別に測る（Q-3・Q-4 を当てる）
	const sq = document.querySelector('#seq');
	const sqr = sq && getComputedStyle(sq).display !== 'none' ? sq.getBoundingClientRect() : null;
	const seq = sqr && sqr.width > 1 && sqr.height > 1 ? { box: R(sqr), texts: textsIn(sq) } : undefined;
	return { svg: R(svg.getBoundingClientRect()), objects, texts, seq };
})()`;

/** Q-7：物と言葉（図の [data-term]・[data-hit] と、本文の段落の点線の言葉 .tw）に指を置き、#tip か data-d の説明が出るかを確かめる。指を置ける点が無い物（ほかの物の下）は数えない。返すのは [置いた数, 説明の出なかった物] */
export const TIPS = `(() => {
	const svg = document.querySelector('#svg');
	const out = { n: 0, bad: [] };
	const name = (el) => el.getAttribute('data-term') || el.getAttribute('data-hit') || (el.textContent || '').trim().slice(0, 20);
	const spot = (el) => { const r = el.getBoundingClientRect(); for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const x = r.left + (r.width * i) / 6, y = r.top + (r.height * j) / 6; const h = document.elementFromPoint(x, y); if (h && (h === el || el.contains(h))) return [x, y, h]; } return null; };
	const SEL = '[data-hit],[data-term]';
	const targets = [...svg.querySelectorAll(SEL)].concat([...document.querySelectorAll('#side .para .tw')], [...document.querySelectorAll('#seq [data-msg], #seq [data-lane]')]);
	for (const el of targets) {
		const s = spot(el); if (!s) continue; const [x, y, h] = s; out.n++;
		const tip0 = document.querySelector('#tip'); if (tip0) tip0.remove();
		h.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y }));
		const tip = document.querySelector('#tip');
		const d = (el.closest('[data-d]') || {}).dataset ? (el.closest('[data-d]').dataset.d || '') : '';
		if (!((tip && tip.textContent.trim()) || d.trim())) out.bad.push(name(el));
	}
	svg.dispatchEvent(new MouseEvent('mouseleave'));
	return out;
})()`;
