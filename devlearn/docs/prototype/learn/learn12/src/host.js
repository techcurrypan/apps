// ================= host.js（D-29 の見本）：初めは 0.5 倍・1 回動いたら止まる・動きを選んで動かす・シーケンス図を図の右に =================
(() => {
  const X = window.__s; if (!X) return;
  const S = X.S, $ = (q) => document.querySelector(q);
  const root = document.documentElement; root.classList.add('dl-host');
  // 速さ：初めは 0.5 倍
  S.speed = 0.5; if ($('#speed')) $('#speed').textContent = '0.5×';

  // ---- 1 回動いたら止まる。▶ で初めから、番号の釦でその動きから ----
  const step = () => X.L().steps[S.step];
  const endT = () => (step().dur || 5000) + 300;
  let stopAt = null, seenStep = -1, seenMode = '';
  const pauseBtn = $('#pause');
  const label = () => { if (pauseBtn) pauseBtn.textContent = S.playing ? '❚❚ 一時停止' : S.t >= endT() - 1 ? '▶ 再生' : '▶ 続きを再生'; };
  // 釦の押し下げは core.js の onclick より先に受ける（同じ要素の capture は先に動く）
  pauseBtn.addEventListener('click', () => { if (S.mode !== 'watch') return; if (!S.playing && S.t >= endT() - 1) S.t = 0; stopAt = endT(); }, true);
  $('#replay').addEventListener('click', () => { stopAt = endT(); }, true);
  // 動きの番号の釦（各ステップの now から作る）
  const bar = document.createElement('div'); bar.className = 'dl-host-ph'; bar.setAttribute('aria-label', '動きを選んで動かす');
  $('.sctl').prepend(bar);
  function buildBar() { const st = step(); const ph = (S.mode === 'watch' && st.now) || [];
    bar.innerHTML = ph.length > 1 ? '<span>動き</span>' + ph.map((p, i) => `<button type="button" class="hov up" data-i="${i}" data-d="${p[1].replace(/"/g, '&quot;')}">${i + 1}</button>`).join('') : '';
    bar.querySelectorAll('button').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; S.t = ph[i][0]; stopAt = i + 1 < ph.length ? ph[i + 1][0] : endT(); S.playing = true; label(); })); }
  function markBar() { const ph = step().now || []; let cur = 0; ph.forEach((p, i) => { if (S.t >= p[0]) cur = i; }); bar.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === cur)); }

  // ---- シーケンス図の枠 ----
  const stage = $('.stage');
  const seq = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  seq.id = 'seq'; seq.setAttribute('viewBox', '0 0 400 600'); seq.setAttribute('preserveAspectRatio', 'xMidYMid meet'); seq.setAttribute('role', 'img'); seq.setAttribute('aria-label', 'シーケンス図');
  stage.appendChild(seq);
  let last = '';
  function tick() {
    if (S.step !== seenStep || S.mode !== seenMode) { seenStep = S.step; seenMode = S.mode; stopAt = S.mode === 'watch' ? endT() : null; buildBar(); label(); }
    if (S.mode === 'watch' && S.playing && stopAt != null && S.t >= stopAt) { S.t = stopAt; S.playing = false; label(); }
    if (S.mode === 'watch') markBar();
    const l = X.L(), st = S.mode === 'watch' ? step() : null;
    const on = !!(st && st.seq);
    root.classList.toggle('dl-seq', on);
    if (on) { const html = seqDraw(l.seqLanes, st.seq, S.t, { colors: l.seqColors, state: typeof st.seqState === 'function' ? st.seqState(S.t) : st.seqState, stateC: st.seqStateC }); if (html !== last) { seq.innerHTML = html; last = html; } }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
