// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// 本番とのつなぎ（learn-standard.md 22.3）。図・本文・動きに手を入れない。
// - 学習の記録：やってみるのやることを全て終えたら修了（今の本番と同じ鍵 devlearn.progress と形 { v: 1, done }）。合格で街に建つ（D-27。街は記録を読んで育つ）
// - 配色：本番の選び（devlearn.theme）で始め、配色の釦で替えたらその選びを残す
// - 上の帯：レッスンの切り替え（#lessons）の代わりに「地図へ・街へ」を出す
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
