// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// 本番とのつなぎ（learn-standard.md 22.3）。図・本文・動きに手を入れない。
// - 学習の記録：やってみるのやることを全て終えたら修了（今の本番と同じ鍵 devlearn.progress と形 { v: 1, done }）。合格で街に建つ（D-27。街は記録を読んで育つ）
// - 配色：本番の選び（devlearn.theme）で始め、配色の釦で替えたらその選びを残す
// - 上の帯：レッスンの切り替え（#lessons）の代わりに「地図へ・街へ」を出す
// - 第 23 章で許した物：初めの速さ（0.5 倍・見る人ごとに残す）・いまの段落を強める・シーケンス図の置き場と毎こまの描き直し
(() => {
	const PROGRESS_KEY = 'devlearn.progress';
	const THEME_KEY = 'devlearn.theme';
	const root = document.documentElement;
	root.classList.add('dl-host');
	const onLesson = /^\/lesson\//.test(location.pathname);
	const read = (k) => {
		try {
			return localStorage.getItem(k);
		} catch {
			return null;
		}
	};
	const write = (k, v) => {
		try {
			localStorage.setItem(k, v);
		} catch {
			/* 残せなくても、この画面の間は効く */
		}
	};

	// 配色
	const theme = read(THEME_KEY);
	if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
	new MutationObserver(() => {
		const t = root.dataset.theme;
		if (t === 'light' || t === 'dark') write(THEME_KEY, t);
	}).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

	// 上の帯
	const nav = document.createElement('nav');
	nav.className = 'dl-host-nav';
	nav.setAttribute('aria-label', '行き先');
	nav.innerHTML = '<a href="/map">地図へ</a><a href="/town">街へ</a>';
	const lessons = document.querySelector('#lessons');
	if (lessons) lessons.after(nav);
	const logo = document.querySelector('.logo');
	if (logo) {
		const small = logo.querySelector('small');
		if (small) small.textContent = '';
		logo.setAttribute('role', 'link');
		logo.addEventListener('click', () => (location.href = '/'));
	}

	// 初めの速さ（23.1）：残した速さか 0.5 倍。速さの釦（core.js の巡り）で替えたら残す
	const SPEED_KEY = 'devlearn.speed';
	const X0 = window.__s;
	const speedBtn = document.querySelector('#speed');
	if (X0) {
		X0.S.speed = speedFrom(read(SPEED_KEY));
		if (speedBtn) speedBtn.textContent = X0.S.speed + '×';
		if (speedBtn) speedBtn.addEventListener('click', () => write(SPEED_KEY, String(X0.S.speed)));
	}

	// シーケンス図（23.4）：#svg の右（携帯の幅では下）に #seq を置き、毎こま描き直す。見るの時だけ出す
	const NS = 'http://www.w3.org/2000/svg';
	let seqEl = null;
	function seqTip(e) {
		const g = e.target.closest && e.target.closest('[data-d]');
		let tip = document.querySelector('#tip');
		if (!g) {
			if (tip) tip.remove();
			return;
		}
		const stage = document.querySelector('#stage');
		if (!tip) {
			tip = document.createElement('div');
			tip.id = 'tip';
			tip.className = 'tip';
			stage.appendChild(tip);
		}
		const lab = g.querySelector('text');
		tip.innerHTML = `<b>${esc(lab ? lab.textContent : '')}</b>${esc(g.dataset.d)}`;
		const r = stage.getBoundingClientRect();
		tip.style.left = Math.min(r.width - 320, Math.max(8, e.clientX - r.left + 12)) + 'px';
		tip.style.top = Math.min(r.height - 120, Math.max(8, e.clientY - r.top + 12)) + 'px';
	}
	function seqTick(X, l) {
		const on = !!(l && l.seq) && X.S.mode === 'watch';
		root.classList.toggle('dl-host-seqon', on);
		if (!on) return;
		if (!seqEl) {
			seqEl = document.createElementNS(NS, 'svg');
			seqEl.id = 'seq';
			seqEl.setAttribute('role', 'img');
			seqEl.setAttribute('aria-label', 'シーケンス図');
			seqEl.addEventListener('mousemove', seqTip);
			seqEl.addEventListener('click', seqTip);
			seqEl.addEventListener('mouseleave', () => {
				const tip = document.querySelector('#tip');
				if (tip) tip.remove();
			});
			document.querySelector('#stage').appendChild(seqEl);
		}
		const r = seqEl.getBoundingClientRect();
		if (r.width < 1 || r.height < 1) return;
		seqEl.setAttribute('viewBox', `0 0 ${r.width.toFixed(1)} ${r.height.toFixed(1)}`);
		seqEl.innerHTML = seqDraw(l.seq, X.S.step, X.S.t, r.width, r.height);
	}

	// いまの段落だけを強め、もう過ぎた段落を薄くする（23.3）。core.js の seen・now の印から決める
	function paraTick(X) {
		if (X.S.mode !== 'watch') return;
		for (const el of document.querySelectorAll('#side .para'))
			el.classList.toggle(
				'dl-host-dim',
				el.classList.contains('seen') && !el.classList.contains('now')
			);
	}

	// たとえ（本文の下）と前提の橋（言葉をそろえるステップの言葉の上）を添える（explanation-standard.md 13.2・13.3・plan.md 10-B 手順 5）。
	// core.js はステップごとに #side を作り直すので、無ければ足す
	function sideTick(X, l) {
		if (X.S.mode !== 'watch') return;
		const body = document.querySelector('#side .sbody');
		if (!body || body.dataset.dlStep === `${l.id}:${X.S.step}`) return;
		body.dataset.dlStep = `${l.id}:${X.S.step}`;
		const s = l.steps[X.S.step];
		const a = analogyBox(s.analogy);
		const paras = body.querySelectorAll('.para');
		if (a && paras.length) paras[paras.length - 1].insertAdjacentHTML('afterend', a);
		const b = s.kind === 'intro' ? bridgeBox(l.bridge) : '';
		const terms = body.querySelector('.terms');
		if (b)
			(terms || body.querySelector('h2')).insertAdjacentHTML(terms ? 'beforebegin' : 'afterend', b);
	}

	function tick() {
		const X = window.__s;
		if (X && X.LESSONS.length) {
			seqTick(X, X.L());
			paraTick(X);
			sideTick(X, X.L());
		}
		requestAnimationFrame(tick);
	}
	requestAnimationFrame(tick);

	// 学習の記録（やってみるのやることを全て終えたら修了）
	let recorded = false;
	function check() {
		const X = window.__s;
		if (!X || recorded || !onLesson) return;
		const l = X.L();
		if (!l || !l.tr || !X.S.tryst) return;
		if (!l.tr.tasks.every((t) => t.ok(X.S.tryst))) return;
		let p = { v: 1, done: [] };
		try {
			const x = JSON.parse(read(PROGRESS_KEY) || 'null');
			if (x && Array.isArray(x.done))
				p = { v: 1, done: x.done.filter((d) => typeof d === 'string') };
		} catch {
			/* 読めない記録は空から */
		}
		if (!p.done.includes(l.id)) p.done.push(l.id);
		write(PROGRESS_KEY, JSON.stringify(p));
		recorded = true;
	}
	addEventListener('keydown', () => setTimeout(check, 0), true);
	addEventListener('load', () => {
		const l = window.__s && window.__s.L();
		if (l && onLesson) document.title = `${l.title} — devlearn`;
	});
})();
