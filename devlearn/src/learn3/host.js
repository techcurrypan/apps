// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// 本番とのつなぎ（learn-standard.md 22.3）。図・本文・動きに手を入れない。
// - 学習の記録：やってみるのやることを全て終えたら修了（今の本番と同じ鍵 devlearn.progress と形 { v: 1, done }）。合格で街に建つ（D-27。街は記録を読んで育つ）
// - 配色：本番の選び（devlearn.theme）で始め、配色の釦で替えたらその選びを残す。
//   何も選んでいなければ明（D-36・U-57・U-59。端末の暗い設定に従わない）
// - 上の帯：レッスンの切り替え（#lessons）の代わりに「地図へ・街へ」を出す
// - 第 23 章で許した物：速さ（1× は core.js の 0.5 倍。初めは 1×。U-68・見る人ごとに残す）・いまの段落を強める・シーケンス図の置き場と毎こまの描き直し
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
	if (theme !== 'system') root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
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

	// 速さ（23.1・U-49・U-68）：釦の 1× は、core.js の速さ（S.speed）の SPEED_UNIT（0.5）倍。初めは 1×
	// 釦は 1 → 2 → 3 → 5 → 0.25 → 0.5 → 1 と巡り、替えたら残す（core.js の巡りは 1 → 2 → 0.5 なので、釦の onclick をここで置き換える）
	// 鍵は devlearn.speed2：前の devlearn.speed は 1 ＝ 元の速さの数なので、読まない
	const SPEED_KEY = 'devlearn.speed2';
	const X0 = window.__s;
	const speedBtn = document.querySelector('#speed');
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	if (X0) {
		// core.js は、端末が「動きを減らす」設定（prefers-reduced-motion）だと、見るの時刻を 6 倍で進める。
		// 1 つ動くごとに止まる画面では速すぎて追えないので、見るの間だけ 6 で割って打ち消す（U-68）
		let rate = X0.S.speed;
		Object.defineProperty(X0.S, 'speed', {
			get: () => (X0.S.mode === 'watch' && reduced.matches ? rate / 6 : rate),
			set: (v) => {
				rate = v;
			}
		});
		let shown = speedFrom(read(SPEED_KEY));
		const setSpeed = () => {
			X0.S.speed = shown * SPEED_UNIT;
			if (speedBtn) speedBtn.textContent = shown + '×';
		};
		setSpeed();
		if (speedBtn)
			speedBtn.onclick = () => {
				shown = SPEEDS[(SPEEDS.indexOf(shown) + 1) % SPEEDS.length];
				setSpeed();
				write(SPEED_KEY, String(shown));
			};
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

	// ---- 1 つ動いたら止まる（D-38・U-66。learn-standard.md 26.4）----
	// レッスンの beat が true の時だけ。now の 1 つが 1 つの動き。動いている間は図だけ、止まったら右に短い文（now の 3 つ目）を出し、
	// 押すまで次へ進まない。最初へ戻るくり返しはしない。もう一度は、いまの動きだけ。
	// #auto は、止めずに流して動きを測る検査（scripts/parity）のためだけにある
	const AUTO = /auto/.test(location.hash);
	const GUIDE_KEY = 'dl11.guide';
	const pauseBtn = document.querySelector('#pause');
	const replayBtn = document.querySelector('#replay');
	const beatOn = (X) => !AUTO && X.S.mode === 'watch' && !!X.L().beat;
	const beatStep = (X) => X.L().steps[X.S.step];
	const beatEnd = (s, i) => (i < s.now.length - 1 ? s.now[i + 1][0] - 1 : s.dur);
	const beatNow = (X) => {
		const now = beatStep(X).now;
		let i = 0;
		while (i < now.length - 1 && X.S.t >= now[i + 1][0]) i++;
		return i;
	};
	const beatDone = (X) => !X.S.playing && X.S.t >= beatEnd(beatStep(X), beatNow(X)) - 1;
	function beatPlay(X, i) {
		X.S.t = beatStep(X).now[i][0];
		X.S.playing = true;
	}
	function beatNext(X) {
		const s = beatStep(X),
			i = beatNow(X);
		if (!beatDone(X)) {
			// 動いている途中で押したら、その動きの終わりまで飛ぶ（次へは進まない）
			X.S.t = beatEnd(s, i);
			X.S.playing = false;
		} else if (i < s.now.length - 1) beatPlay(X, i + 1);
		else if (X.S.step < X.L().steps.length - 1) X.go(X.S.step + 1);
		else X.setMode('lab');
	}
	function beatBack(X) {
		const i = beatNow(X);
		if (i > 0) {
			X.S.t = beatEnd(beatStep(X), i - 1);
			X.S.playing = false;
		} else if (X.S.step > 0) X.go(X.S.step - 1);
	}
	function beatBuild(X, body) {
		const s = beatStep(X);
		body.dataset.dlBeat = '';
		body.classList.add('dl-host-beat');
		const more = document.createElement('details');
		more.className = 'dl-more';
		more.innerHTML = '<summary>くわしく読む</summary>';
		for (const el of [...body.querySelectorAll('.para, .chg, .terms')]) more.appendChild(el);
		const card = document.createElement('div');
		card.className = 'dl-beat';
		card.setAttribute('aria-live', 'polite');
		body.querySelector('h2').after(card);
		body.appendChild(more);
		const dots = s.now
			.map(
				(n, i) =>
					`<button type="button" data-beat="${i}" aria-label="動き ${i + 1}">${i + 1}</button>`
			)
			.join('');
		card.innerHTML = `<div class="dl-beat-dots">${dots}</div><div class="dl-beat-text"></div>`;
		for (const b of card.querySelectorAll('[data-beat]'))
			b.onclick = () => beatPlay(X, Number(b.dataset.beat));
		const keys = document.querySelector('#side .keys');
		if (keys) keys.textContent = '← → 動き ・ R もう一度 ・ Space 次の動き';
		const nx = document.querySelector('#nx'),
			bk = document.querySelector('#bk');
		nx.dataset.last = nx.innerHTML;
		nx.onclick = () => beatNext(X);
		bk.onclick = () => beatBack(X);
	}
	function beatGuide(X, g) {
		// 案内が出ている間は動かさない。使い方は 1 枚にまとめる
		X.S.t = 0;
		X.S.playing = false;
		if (g.dataset.dlBeat) return;
		g.dataset.dlBeat = '1';
		g.innerHTML =
			'<div><h3>1 つ動くたびに、止まります</h3><p>① 左の図が 1 つ動く<br>② 止まったら、右の短い文を読む<br>③ 右下の青い釦を押すと、次が動く</p><div class="gn"><button class="next" type="button" style="flex:0 0 160px"><span>始める</span><span>→</span></button></div></div>';
		const b = g.querySelector('button');
		b.onclick = () => {
			g.remove();
			write(GUIDE_KEY, '1');
			beatPlay(X, 0);
		};
		b.focus();
	}
	function beatTick(X) {
		if (!beatOn(X)) return;
		const body = document.querySelector('#side .sbody');
		if (!body) return;
		if (body.dataset.dlBeat === undefined) beatBuild(X, body);
		const g = document.querySelector('.guide');
		if (g) return beatGuide(X, g);
		const s = beatStep(X),
			i = beatNow(X);
		if (X.S.playing && beatHalt(X.S.t, beatEnd(s, i), X.S.speed, reduced.matches)) {
			X.S.t = beatEnd(s, i);
			X.S.playing = false;
		}
		const done = beatDone(X),
			lastBeat = i === s.now.length - 1,
			state = `${i}:${done}:${X.S.playing}`;
		if (body.dataset.dlBeat === state) return;
		body.dataset.dlBeat = state;
		body.classList.toggle('dl-host-moving', !done);
		const [, line, say] = s.now[i];
		body.querySelector('.dl-beat-text').innerHTML = done
			? `<b>${esc(line)}</b><p>${esc(say || '')}</p>`
			: '<span class="dl-look">← 図を見てください</span>';
		for (const b of body.querySelectorAll('[data-beat]')) {
			const n = Number(b.dataset.beat);
			b.className = n === i ? 'on' : n < i ? 'did' : '';
		}
		const call = body.querySelector('.callout');
		if (call) call.hidden = !(done && lastBeat);
		const nx = document.querySelector('#nx');
		nx.classList.toggle('dl-wait', !done);
		if (done && lastBeat) nx.innerHTML = nx.dataset.last;
		else
			nx.innerHTML = `<span><small>動き ${i + 1} / ${s.now.length}</small>${done ? '次の動きを見る' : '動いています'}</span><span>${done ? '→' : ''}</span>`;
		document.querySelector('#bk').disabled = i === 0 && X.S.step === 0;
		pauseBtn.textContent = X.S.playing ? '❚❚ 一時停止' : done ? '▶ 次の動き' : '▶ 再生';
	}
	if (X0 && pauseBtn && replayBtn) {
		const corePause = pauseBtn.onclick,
			coreReplay = replayBtn.onclick;
		pauseBtn.onclick = () => (beatOn(X0) && beatDone(X0) ? beatNext(X0) : corePause());
		replayBtn.onclick = () => (beatOn(X0) ? beatPlay(X0, beatNow(X0)) : coreReplay());
		addEventListener(
			'keydown',
			(e) => {
				if (!X0.LESSONS.length || !beatOn(X0)) return;
				if (e.target.closest && e.target.closest('input,textarea,summary,a,.guide')) return;
				if (e.key === 'ArrowRight') beatNext(X0);
				else if (e.key === 'ArrowLeft') beatBack(X0);
				else return;
				e.preventDefault();
				e.stopImmediatePropagation();
			},
			true
		);
	}

	// レッスンの最後のまとめ（U-67・D-39）：思い出すを全部答えた後の結果の画面に、matome（[言葉, 1 文] の並び）を出す
	function matomeTick(X, l) {
		if (X.S.mode !== 'quiz' || !l.matome || X.S.q < l.quiz.length) return;
		const body = document.querySelector('#side .sbody');
		if (!body || body.querySelector('.dl-matome')) return;
		const box = document.createElement('div');
		box.className = 'callout';
		box.innerHTML = `<b>この回のまとめ</b><ol class="dl-matome">${l.matome.map(([t, d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('')}</ol>`;
		body.querySelector('h2').after(box);
	}

	// 結果の画面の「次のレッスン」：1 枚の頁にレッスンは 1 本で、同じ回へ戻ってしまう。地図で選ぶ釦に替える
	function nextTick(X) {
		if (X.S.mode !== 'quiz' || X.S.q < X.L().quiz.length) return;
		const nx = document.querySelector('#nx');
		if (X.LESSONS.length === 1 && nx && !nx.dataset.dlNext) {
			nx.dataset.dlNext = '1';
			nx.innerHTML = '<span><small>次のレッスン</small>地図で選ぶ</span><span>→</span>';
			nx.onclick = () => (location.href = '/map');
		}
	}

	function tick() {
		const X = window.__s;
		if (X && X.LESSONS.length) {
			beatTick(X);
			matomeTick(X, X.L());
			nextTick(X);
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
