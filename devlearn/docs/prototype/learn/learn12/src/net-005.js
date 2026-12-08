// ================= net-005：TCP で接続する（3 ウェイハンドシェイク）—— 見せ方の型：stack ＋ シーケンス図（D-29 の見本） =================
// 試作 learn11 の tcp.js の形を写して始め、物と動きを減らした。同じ時に動く物は 1 つ。各ステップに実況（now）とシーケンス図（seq）。
(() => {
  const OB = {
    cli: { k: 'laptop', c: C.blue, f: 'クライアント', s: 'あなたの PC（つなぎに行く側）' },
    net: { k: 'ring', c: C.gray, f: 'インターネット', s: '途中の道' },
    srv: { k: 'block', c: C.purple, f: 'サーバー', s: 'Web サイトの機械（待っている側）', g: 'WEB' }
  };
  const TERMID = { cli: 'client', srv: 'server', net: 'inet' };
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const top = (id, up = 22) => { const o = at(id); return o ? objTop(o, up) : [500, 300]; };
  const LAY = { cli: [255, 330, 1.25], net: [500, 385, .85], srv: [745, 330, 1.25] };
  const CAM = [90, 10, 820, 560];
  const MOVE = 1800;                                   // 1 つの動きの長さ（1 倍で）
  const COL = { syn: C.blue, synack: C.orange, ack: C.green, data: C.teal };
  const pathCS = () => [top('cli'), [500, 180], top('srv')];
  const pathSC = () => pathCS().slice().reverse();
  function wire(o = {}) { const A = at('cli'), N = at('net'), B = at('srv'); if (!A || !N || !B) return '';
    const pts = [[A.x + 70, A.y + 22], [N.x, N.y + 18], [B.x - 70, B.y + 22]];
    return line(pts, { c: o.c || 'var(--ink)', w: 3, head: false, op: o.op ?? .55, dash: o.dash, flow: !!o.flow, flowC: o.flowC }); }
  function scene(o = {}) { let s = wire({ flow: o.flow, flowC: o.flowC, c: o.wireC });
    const ids = Object.keys(OB).filter((id) => { const q = scnPos(id); return q && q.op > .01; }).sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id); s += drawObj(q, { op: q.op, hl: (o.hl || []).includes(id) }); }
    for (const id of ids) { const q = at(id); if (q.op > .3) s += objLabel(q, { sub: true, op: q.op, term: TERMID[id] }); }
    return s; }
  // 1 つの荷物が、ある時刻から MOVE ミリ秒で道を通る。通っている間だけ道に点が流れる
  function move(t, t0, path, lab, c, o = {}) { if (t < t0) return ''; const k = Lin(t, t0, MOVE); if (k >= 1 && !o.stay) return '';
    if (o.lost && k > .5) { const q = along(path, .5); const f = clamp((k - .5) * 4); return tok([q[0], q[1] + 40 * f], lab, C.red, { w: 96, size: 16, op: 1 - f * .8 }) + cross(q[0], q[1] - 46, 22, C.red); }
    return tok(along(path, k), lab, c, { w: 96, size: 16 }); }
  const moving = (t, ...t0s) => t0s.some((t0) => t >= t0 && t < t0 + MOVE);
  const state = (id, txt, c, op = 1) => { const p = top(id, 150); return badge(p[0], p[1], txt, c, { center: true, size: 14, op, flat: true }); };
  const p = (h, at) => ({ h, at });
  const base = (o = {}) => ({ kind: 'mech', cam: CAM, layout: LAY, ...o });
  const S1 = { from: 0, to: 1, label: 'SYN', sub: '番号 100 から', c: COL.syn, d: 'SYN：つなぎたい。番号は 100 から数える' };
  const S2 = { from: 1, to: 0, label: 'SYN-ACK', sub: '101 待ってる・こちらは 300 から', c: COL.synack, d: 'SYN-ACK：受け取った（次は 101 番）。こちらは 300 から' };
  const S3 = { from: 0, to: 1, label: 'ACK', sub: '301 待ってる', c: COL.ack, d: 'ACK：受け取った（次は 301 番）。接続できた' };
  const past = (m) => ({ ...m, at: null });

  const steps = [
    { kind: 'problem', short: 'とは', title: '3 ウェイハンドシェイクとは：データを送る前の 3 回の合図', ...base(), dur: 7600, terms: [],
      metrics: { state: 'まだつないでいない', count: '0 回', rtt: '30 ms' },
      now: [[0, '1 回目：クライアントが「つなぎたい」'], [2000, '2 回目：サーバーが「いいよ。こちらもつなぎたい」'], [4000, '3 回目：クライアントが「了解」'], [6000, 'これで話せる状態（接続）になった']],
      seq: [{ from: 0, to: 1, label: '1 回目', sub: '「つなぎたい」', at: 0, c: COL.syn, d: '1 回目：つなぎたい' }, { from: 1, to: 0, label: '2 回目', sub: '「いいよ。こちらも」', at: 2000, c: COL.synack, d: '2 回目：いいよ。こちらもつなぎたい' }, { from: 0, to: 1, label: '3 回目', sub: '「了解」', at: 4000, c: COL.ack, d: '3 回目：了解' }],
      seqState: (t) => (t > 5800 ? '話せる状態（接続）' : ''), seqStateC: C.green,
      paras: [p('<b>3 ウェイハンドシェイク</b>は、インターネットでデータを送る前に、2 台のコンピュータが<b>短い合図を 3 回</b>やり取りして、「話せる状態」を作る手順。ブラウザで Web の頁を開く時も、最初に必ず行われている。', 0),
        p('1 回目は送る側の「つなぎたい」、2 回目は相手の「いいよ。こちらもつなぎたい」、3 回目は送る側の「了解」。この 3 回で、お互いに声が届くことを確かめ合う。', 2000),
        p('なぜ要るのか。ネットワークの向こうの相手は見えないので、いきなり送っても、相手がいるのか、ちゃんと届いたのかが分からない。先に確かめておけば、その後のデータを安心して送れる。', 6000)],
      callout: ['たとえると', '電話で、いきなり用件を話さずに「もしもし」「はい、聞こえます。そちらは？」「聞こえます。では話します」と確かめてから話すのと同じ。'],
      changes: [['+', '全体の流れ：つなぎたい → いいよ・こちらも → 了解 → 話せる']],
      draw(t) { let s = scene({ flow: moving(t, 0, 2000, 4000), flowC: t < 2000 ? COL.syn : t < 4000 ? COL.synack : COL.ack, wireC: t > 5800 ? C.green : undefined }) + nowLine(t, this.now);
        s += move(t, 0, pathCS(), '1 回目', COL.syn) + move(t, 2000, pathSC(), '2 回目', COL.synack) + move(t, 4000, pathCS(), '3 回目', COL.ack);
        if (t > 6000) s += state('cli', '話せる', C.green, P(t, 6000, 400)) + state('srv', '話せる', C.green, P(t, 6000, 400));
        return s; } },
    { short: 'SYN', title: '1 回目：SYN「つなぎたい。番号は 100 から」', ...base(), dur: 4400,
      metrics: { state: 'SYN を送った', count: '1 回', rtt: '30 ms' },
      now: [[0, 'クライアントが SYN を送る'], [2200, 'サーバーが受け取り、番号 100 を覚える']],
      seq: [{ ...S1, at: 0 }],
      paras: [p('クライアントは最初に <b>SYN</b> という小さなパケットを送る。中身は「つなぎたい」と「番号は 100 から数える」の 2 つだけ。', 0),
        p('サーバーは、決まった<b>ポート</b>（Web なら 80 番か 443 番）で待ち受けている。SYN を受け取ると、クライアントの番号 100 を覚える。', 2200)],
      callout: ['なぜ番号？', '後で届くデータに 101・102…と番号を振り、抜けや順番の入れ替わりに気づくため。数え始めは毎回違う数になる（ここでは分かりやすく 100）。'],
      changes: [['+', 'クライアント → サーバー：SYN（100 から）']],
      draw(t) { let s = scene({ flow: moving(t, 0), flowC: COL.syn }) + nowLine(t, this.now);
        s += state('srv', '待ち受け中（ポート 80）', C.gray, t < 2200 ? 1 : 0);
        s += move(t, 0, pathCS(), 'SYN', COL.syn);
        if (t > 2200) s += state('srv', '100 から、と覚えた', C.blue, P(t, 2200, 400));
        return s; } },
    { short: 'SYN-ACK', title: '2 回目：SYN-ACK「聞こえた。こちらは 300 から」', ...base(), dur: 4400,
      metrics: { state: 'SYN-ACK が届いた', count: '2 回', rtt: '30 ms' },
      now: [[0, 'サーバーが SYN-ACK を返す'], [2200, 'クライアントが受け取る：相手がいると分かった']],
      seq: [past(S1), { ...S2, at: 0 }],
      paras: [p('サーバーは <b>SYN-ACK</b> を返す。1 つのパケットに 2 つの意味がある：「あなたの SYN を受け取った。次は 101 番を待ってる」（<b>ACK</b>）と、「私も番号をそろえたい。300 から」（SYN）。', 0),
        p('クライアントは受け取って、サーバーが本当にいて、自分の声が届いたと分かる。', 2200)],
      callout: ['ACK の数の読み方', '「101 を待ってる」は「100 番まで受け取った」という意味。ACK は、次に欲しい番号で返事をする。'],
      changes: [['+', 'サーバー → クライアント：SYN-ACK（101 待ってる・300 から）']],
      draw(t) { let s = scene({ flow: moving(t, 0), flowC: COL.synack }) + nowLine(t, this.now);
        s += move(t, 0, pathSC(), 'SYN-ACK', COL.synack);
        if (t > 2200) s += state('cli', 'サーバーがいる！', C.orange, P(t, 2200, 400));
        return s; } },
    { short: 'ACK', title: '3 回目：ACK「聞こえた。では始めよう」', ...base(), dur: 4600,
      metrics: { state: '接続できた（ESTABLISHED）', count: '3 回', rtt: '30 ms' },
      now: [[0, 'クライアントが ACK を送る'], [2200, 'サーバーが受け取り、接続ができた']],
      seq: [past(S1), past(S2), { ...S3, at: 0 }], seqState: (t) => (t > 2200 ? '接続できた（ESTABLISHED）' : ''), seqStateC: C.green,
      paras: [p('最後にクライアントが <b>ACK</b> を送る：「あなたの SYN も受け取った。次は 301 番を待ってる」。', 0),
        p('サーバーが受け取ると、両方が「<b>接続</b>できた」状態になる。ここまでで 3 回。お互いに聞こえることと、両方の番号の数え始めがそろった。', 2200)],
      callout: ['なぜ 2 回では足りない？', '2 回目までだと、サーバーは「自分の SYN-ACK がクライアントに届いたか」を知らない。3 回目の ACK でそれが分かる。'],
      changes: [['+', 'クライアント → サーバー：ACK（301 待ってる）'], ['~', '両方が「接続できた」']],
      draw(t) { const ok = t > 2200; let s = scene({ flow: moving(t, 0), flowC: COL.ack, wireC: ok ? C.green : undefined }) + nowLine(t, this.now);
        s += move(t, 0, pathCS(), 'ACK', COL.ack);
        if (ok) s += state('cli', '接続できた', C.green, P(t, 2200, 400)) + state('srv', '接続できた', C.green, P(t, 2200, 400));
        return s; } },
    { short: 'データ', title: 'やっとデータ：送ると ACK が返る', ...base(), dur: 6400,
      metrics: { state: 'ESTABLISHED', count: '5 回', rtt: '30 ms' },
      now: [[0, 'クライアントがデータ（頁をください）を送る'], [2200, 'サーバーが受け取って、ACK を返す'], [4400, 'クライアントが受け取る：届いたと分かる']],
      seq: [past(S1), past(S2), past(S3), { from: 0, to: 1, label: 'データ', sub: '101〜140 番（GET /）', at: 0, c: COL.data, d: 'データ：40 バイト。番号は 101〜140' }, { from: 1, to: 0, label: 'ACK', sub: '141 待ってる', at: 2200, c: COL.ack, d: 'ACK：140 番まで届いた。次は 141 番' }],
      seqState: '接続できた（ESTABLISHED）', seqStateC: C.green,
      paras: [p('接続ができたら、データを送る。たとえばブラウザの「頁をください」（GET /）の 40 バイト。番号は 101 番から 140 番。', 0),
        p('サーバーは受け取ると <b>ACK</b> を返す：「140 番まで届いた。次は 141 番を待ってる」。', 2200),
        p('クライアントは ACK を見て、データが届いたと分かる。ACK が来なければ、もう一度送る（次のステップ）。', 4400)],
      changes: [['+', 'データ（101〜140 番）と、ACK（141 待ってる）']],
      draw(t) { let s = scene({ flow: moving(t, 0, 2200), flowC: t < 2200 ? COL.data : COL.ack, wireC: C.green }) + nowLine(t, this.now);
        s += move(t, 0, pathCS(), 'データ', COL.data) + move(t, 2200, pathSC(), 'ACK', COL.ack);
        if (t > 4400) s += state('cli', '届いたと分かった', C.green, P(t, 4400, 400));
        return s; } },
    { kind: 'fail', short: '落ちたら', title: 'SYN が途中で落ちたら：待って、もう一度', ...base(), dur: 7600,
      metrics: { state: '返事を待っている', count: '2 回', rtt: '30 ms' },
      now: [[0, 'クライアントが SYN を送る'], [1100, '途中で落ちる（サーバーに届かない）'], [2600, 'クライアントは返事を待つ（1 秒）'], [4600, '返事が無いので、もう一度 SYN を送る'], [6600, '今度は届いた']],
      seq: [{ ...S1, at: 0, lost: true, d: 'SYN：途中で落ちて届かなかった' }, { ...S1, label: 'SYN（2 回目）', sub: '1 秒待ってから', at: 4600, d: 'SYN の送り直し' }],
      paras: [p('道の途中でパケットが落ちることがある（混んだ道で捨てられる）。SYN が落ちると、サーバーは何も知らない。', 0),
        p('クライアントは返事（SYN-ACK）を決まった時間だけ待つ。来なければ、もう一度 SYN を送る。待つ時間は、送り直すたびに長くなる（1 秒、2 秒、4 秒…）。', 2600),
        p('今度は届いた。ここから先は、さっきと同じ 3 回のやり取りになる。', 6600)],
      callout: ['ポイント', 'TCP が「確実に届ける」と言われるのは、返事を確かめ、来なければ送り直すから。'],
      changes: [['-', '1 回目の SYN は落ちた'], ['+', '1 秒待って、SYN を送り直した']],
      deep: '<p>最初に待つ時間（再送の時間切れ）は 1 秒が目安で、送り直すたびに 2 倍に延ばす（RFC 6298）。</p>',
      draw(t) { let s = scene({ flow: moving(t, 4600), flowC: COL.syn }) + nowLine(t, this.now);
        s += move(t, 0, pathCS(), 'SYN', COL.syn, { lost: true });
        if (t > 2600 && t < 4600) { const q = top('cli', 150); s += clock(q[0], q[1], '待つ 1 秒', C.orange); }
        s += move(t, 4600, pathCS(), 'SYN', COL.syn);
        if (t > 6600) s += state('srv', '100 から、と覚えた', C.blue, P(t, 6600, 400));
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：3 回で、聞こえることと番号をそろえる', ...base(), dur: 8000,
      metrics: { state: 'ESTABLISHED', count: '4 回', rtt: '30 ms' },
      now: [[0, 'SYN：つなぎたい・100 から'], [2000, 'SYN-ACK：聞こえた・300 から'], [4000, 'ACK：聞こえた。接続できた'], [6000, 'ここからデータを送る']],
      seq: [{ ...S1, at: 0 }, { ...S2, at: 2000 }, { ...S3, at: 4000 }, { from: 0, to: 1, label: 'データ', sub: '101 番から', at: 6000, c: COL.data, d: 'データ' }],
      seqState: (t) => (t > 5800 ? '接続できた（ESTABLISHED）' : ''), seqStateC: C.green,
      paras: [p('<b>SYN</b> → <b>SYN-ACK</b> → <b>ACK</b> の 3 回で、お互いに聞こえることと、両方の番号の数え始めがそろう。', 0),
        p('その後のデータには番号が振られ、ACK で届いたことを確かめ、来なければ送り直す。', 4000),
        p('次のレッスンでは、終わる時のやり取り（FIN）と、たくさんのデータを速く送る工夫を見る。', 6000)],
      changes: [['+', 'SYN → SYN-ACK → ACK → データ']],
      draw(t) { let s = scene({ flow: moving(t, 0, 2000, 4000, 6000), flowC: t < 2000 ? COL.syn : t < 4000 ? COL.synack : t < 6000 ? COL.ack : COL.data, wireC: t > 5800 ? C.green : undefined }) + nowLine(t, this.now);
        s += move(t, 0, pathCS(), 'SYN', COL.syn) + move(t, 2000, pathSC(), 'SYN-ACK', COL.synack) + move(t, 4000, pathCS(), 'ACK', COL.ack) + move(t, 6000, pathCS(), 'データ', COL.data);
        return s; } }
  ];

  // ---- 試す：往復の時間（RTT）と、落ちた SYN の数で、接続にかかる時間がどう変わるか ----
  function sim(Pm) { const wait = [1000, 2000, 4000].slice(0, Pm.loss).reduce((a, b) => a + b, 0); const start = wait + Pm.rtt; return { start, first: start + Pm.rtt, wait }; }
  const lab = { title: '接続にかかる時間は何で決まるか', cam: [0, 0, 1000, 600],
    intro: '往復の時間（RTT）と、途中で落ちた SYN の数を変えると、データを送り始められるまでの時間が計算し直される（落ちるたびに 1 秒・2 秒・4 秒と待ってから送り直す）。',
    params: [{ k: 'rtt', label: '往復の時間（RTT）', min: 5, max: 300, step: 5, v: 30, unit: ' ms' }, { k: 'loss', label: '落ちた SYN の数', min: 0, max: 3, step: 1, v: 0, unit: ' 回' }],
    results(Pm) { const r = sim(Pm); return [['データを送り始めるまで', fmt(r.start) + ' ms'], ['最初の返事が届くまで', fmt(r.first) + ' ms'], ['送り直しで待った時間', fmt(r.wait) + ' ms'], ['往復の時間', Pm.rtt + ' ms', 'rtt']]; },
    preds: [{ q: '往復の時間が 30 ms から 300 ms（遠い国のサーバー）になると、データを送り始めるまでは？', opts: ['ほぼ同じ', '約 10 倍かかる', '約 2 倍'], ans: 1, why: '3 回のやり取りは往復 1 回分を必ず待つので、往復の時間に比べて延びる。', tryit: '往復の時間を 300 にして、送り始めるまでを見る' },
      { q: 'SYN が 1 回落ちると？', opts: ['数 ms 遅れる', '1 秒ほど遅れる'], ans: 1, why: '返事を 1 秒待ってから送り直すので、往復の時間より待ち時間の方がずっと大きい。', tryit: '落ちた SYN の数を 1 にする' }],
    draw(Pm, t) { const r = sim(Pm); const x0 = 230, x1 = 770, y0 = 110, H = 420, tot = Math.max(r.first, 1); const Y = (ms) => y0 + H * ms / tot; const k = clamp(t / 2400);
      let s = slab(60, 40, 880, 530, { r: 16 }) + T(500, 76, `時間は上から下へ（全部で ${fmt(r.first)} ms）`, { a: 'middle', size: 15, w: 700 });
      [[x0, 'クライアント', C.blue], [x1, 'サーバー', C.purple]].forEach(([x, n, c]) => { s += line([[x, y0 - 6], [x, y0 + H + 6]], { c: 'var(--dim)', w: 1.6, head: false, dash: '6 6', k: 1 }) + badge(x, y0 - 24, n, c, { center: true, size: 13, k: 1 }); });
      let tm = 0; const arrows = []; for (let i = 0; i < Pm.loss; i++) { arrows.push([0, 1, 'SYN（落ちた）', C.red, tm, true]); tm += [1000, 2000, 4000][i]; }
      arrows.push([0, 1, 'SYN', C.blue, tm]); arrows.push([1, 0, 'SYN-ACK', C.orange, tm + Pm.rtt / 2]); arrows.push([0, 1, 'ACK ＋ データ', C.green, tm + Pm.rtt]); arrows.push([1, 0, '返事', C.teal, tm + Pm.rtt * 1.5]);
      arrows.forEach(([a, b, n, c, ms, lost], i) => { if (k * arrows.length < i) return; const xa = a ? x1 : x0, xb = b ? x1 : x0, ya = Y(ms), yb = lost ? Y(ms + 150) : Y(ms + Pm.rtt / 2); const xe = lost ? (xa + xb) / 2 : xb;
        s += line([[xa, ya], [xe, yb]], { c, w: 2.6, head: !lost, k: 1 }) + T((xa + xe) / 2, (ya + yb) / 2 - 8, n, { a: 'middle', size: 13, w: 800, fill: edgeC(c), halo: true }); if (lost) s += cross(xe, yb, 9, C.red); });
      s += T(x0 - 20, Y(r.start) + 4, `送り始め ${fmt(r.start)} ms`, { a: 'end', size: 12.5, w: 700, fill: C.green });
      return s; } };

  // ---- やってみる：端末の模擬 ----
  const tr = { cam: CAM, layout: LAY, ps: 'you@pc:~$', who: '先輩', req: '練習用のサーバー 192.0.2.10 に頁を頼んで、接続ができる所を自分の目で確かめてみて。',
    cards: ['ss -ltn', 'curl -v http://192.0.2.10/', 'ss -tan'],
    refs: [['ss', 'https://man7.org/linux/man-pages/man8/ss.8.html'], ['curl', 'https://curl.se/docs/manpage.html']],
    tasks: [{ t: 'サーバーが 80 番で待ち受けているかを ss -ltn で見る（サーバーの上で打った想定）', ok: (s) => s.f.listen }, { t: 'curl -v で頁を頼み、Connected の行を見つける', ok: (s) => s.f.curl }, { t: 'ss -tan で、接続の跡を見る', ok: (s) => s.f.tw }],
    init: () => ({ lines: [{ o: '# 192.0.2.10 は練習用のサーバー（この画面の中だけの模擬）', k: 'd' }], hist: [], f: {} }),
    metrics: (s) => ({ state: s.f.tw ? 'TIME-WAIT' : s.f.curl ? 'ESTABLISHED → 閉じた' : '未接続', count: s.f.curl ? '3 回 ＋ データ' : '0 回', rtt: '30 ms' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      if (/^ss -l?tn$|^ss -ltn$/.test(c)) { s.f.listen = true; return { out: [o('State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port'), o('LISTEN  0       511     0.0.0.0:80          0.0.0.0:*', 'h'), o('# 80 番（Web）で待ち受けている。SYN が来るのを待つ', 'd')] }; }
      if (/^curl -v http:\/\/192\.0\.2\.10\/?$/.test(c)) { s.f.curl = true; return { out: [o('*   Trying 192.0.2.10:80...'), o('* Connected to 192.0.2.10 (192.0.2.10) port 80', 'h'), o('# ↑ この行が出た時、SYN → SYN-ACK → ACK の 3 回は終わっている', 'd'), o('> GET / HTTP/1.1'), o('> Host: 192.0.2.10'), o('>'), o('< HTTP/1.1 200 OK'), o('< Content-Type: text/html'), o('<'), o('<p>練習用の頁</p>')] }; }
      if (/^ss -tan$/.test(c)) { if (!s.f.curl) return { out: [o('State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port'), o('# まだ接続の跡が無い。先に curl を打つ', 'd')] }; s.f.tw = true;
        return { out: [o('State      Recv-Q  Send-Q  Local Address:Port  Peer Address:Port'), o('TIME-WAIT  0       0       10.0.0.5:51234      192.0.2.10:80', 'h'), o('# curl は頁を受け取って接続を閉じた。閉じた側は少しの間 TIME-WAIT で待つ（閉じ方は次のレッスン）', 'd')] }; }
      if (c === 'help') return { out: [o('使える命令：下の見本を押すと入る')] };
      return { out: [o('bash: ' + c.split(' ')[0] + ': この場面では使えない（help）', 'e')] }; },
    draw(s, t) { let st = scene({ wireC: s.f.curl ? C.green : undefined });
      st += state('srv', s.f.listen ? '待ち受け中（80 番）' : 'サーバー（192.0.2.10）', s.f.listen ? C.blue : C.gray);
      if (s.f.curl) st += state('cli', s.f.tw ? 'TIME-WAIT（閉じた後）' : '接続できた', s.f.tw ? C.gray : C.green);
      return st; } };

  // ---- 思い出す ----
  const quiz = [{ k: 'order', q: 'つながるまでのやり取りを、起きる順に並べる', items: ['SYN', 'SYN-ACK', 'ACK'], shuffled: ['ACK', 'SYN', 'SYN-ACK'], why: 'つなぎたい（SYN）→ 聞こえた・こちらも（SYN-ACK）→ 聞こえた（ACK）。' },
    { k: 'hit', q: 'SYN-ACK を送るのはどちら？', hits: ['cli', 'srv'], ans: 'srv', why: 'SYN を受け取ったサーバーが、受け取った印（ACK）と自分の番号（SYN）を 1 つにして返す。' },
    { k: 'num', q: 'クライアントの SYN は「番号 100 から」。サーバーの SYN-ACK の ACK は、何番を待っている？', ans: 101, why: '100 番まで受け取ったので、次に欲しい 101 番で返事をする。' },
    { k: 'pick', q: 'なぜ 2 回では足りない？', opts: ['速くするため', 'サーバーが、自分の SYN-ACK が届いたかを知るため', '番号を 3 つ使うため'], ans: 1, why: '3 回目の ACK で、サーバーは自分の声が届いたと分かる。これでお互いに確かめ合える。' },
    { k: 'pick', q: 'SYN が途中で落ちたら、クライアントはどうする？', opts: ['すぐ諦める', '返事を待ち、来なければもう一度 SYN を送る', 'サーバーが気づいて送ってくる'], ans: 1, why: 'サーバーは落ちた SYN を知らない。クライアントが待ってから送り直す（待つ時間は 1 秒、2 秒…と延びる）。' }];
  function drawQuiz(t, hits) { let s = scene();
    hits.forEach((id) => { const o = at(id); if (!o) return; const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.blue, { f: 14, id }) + pulse(o.x, o.y, t, C.blue, 30, { iso: true }); });
    return s; }

  const TERMS = {
    net: { t: 'ネットワーク', m: ['ネットワーク'], d: 'コンピュータどうしを線や電波でつないで、データをやり取りできるようにした物。' },
    client: { t: 'クライアント', m: ['クライアント'], d: 'つなぎに行く側。ここではブラウザの動く、あなたの PC。' },
    server: { t: 'サーバー', m: ['サーバー'], d: 'つなぎに来るのを待っている側。ここでは Web サイトの頁を返す機械。' },
    inet: { t: 'インターネット', m: ['インターネット'], d: '世界中のネットワークをつないだ大きな網。途中には道を選ぶ機械（ルーター）がたくさんある。' },
    data: { t: 'データ', m: ['データ'], d: '送りたい中身。文字・画像・頁など、全ては数（バイト）の並び。' },
    packet: { t: 'パケット', m: ['パケット'], d: 'ネットワークで運ぶデータの小分け。宛先や番号を書いた見出しと、中身でできている。' },
    tcp: { t: 'TCP', m: ['TCP'], d: 'データを抜けなく順番どおりに届けるための約束事。届いたかを ACK で確かめ、来なければ送り直す。' },
    conn: { t: '接続', m: ['接続'], d: '2 台が「やり取りできる」と確かめ合った状態。TCP はデータを送る前に接続を作る。' },
    hs: { t: '3 ウェイハンドシェイク', m: ['3 ウェイハンドシェイク'], d: 'TCP が接続を作る時の 3 回のやり取り：SYN → SYN-ACK → ACK。' },
    syn: { t: 'SYN', m: ['SYN'], d: '「つなぎたい。番号はここから数える」という印の付いたパケット。接続の 1 回目。' },
    synack: { t: 'SYN-ACK', m: ['SYN-ACK'], d: '「受け取った（ACK）」と「こちらの番号はここから（SYN）」を 1 つにしたパケット。接続の 2 回目。' },
    ack: { t: 'ACK', m: ['ACK'], d: '「ここまで届いた。次はこの番号を待ってる」という返事。' },
    seqno: { t: '番号', m: ['番号'], d: 'TCP がデータの 1 バイトずつに振る通し番号（シーケンス番号）。抜けや順番の入れ替わりに気づくために使う。' },
    port: { t: 'ポート', m: ['ポート'], d: '1 台の機械の中で、どのプログラムあてかを分ける番号。Web は 80 番（暗号化なら 443 番）。' }
  };
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', ...base(), dur: 5600,
    metrics: { state: 'まだつないでいない', count: '0 回', rtt: '30 ms' },
    terms: ['net', 'client', 'server', 'inet', 'data', 'packet', 'tcp', 'conn', 'hs', 'syn', 'ack', 'seqno', 'port'],
    now: [[0, '登場する 2 台と、間の道を見ている'], [3000, 'パケットが道を通って届く']],
    seq: [], seqState: 'まだ何も送っていない', seqStateC: C.gray,
    paras: [p('ここからは 1 回ずつの動作を見る。その前に、登場する物と言葉をそろえる。', 0),
      p('左の<b>クライアント</b>（あなたの PC）が、右の<b>サーバー</b>（Web サイトの機械）につなぎに行く。間には<b>インターネット</b>の道がある。', 1500),
      p('データは小分けの<b>パケット</b>になって道を通る。右の<b>シーケンス図</b>は、2 台のやり取りを上から下へ時間の順に書いた物。図の荷物と同じ時に、同じ色の矢印が伸びる。', 3000)],
    callout: ['見方', '各ステップは 1 回動いたら止まる。右下の ▶ で初めから、番号の釦（1・2・3…）でその動きから見直せる。速さは 0.5 倍から。図の物や点線の言葉に指を置くと説明が出る。'],
    changes: [['+', '登場する物：クライアント・インターネット・サーバー']],
    draw(t) { let s = scene({ flow: moving(t, 3000), flowC: COL.data }) + nowLine(t, this.now); s += move(t, 3000, pathCS(), 'パケット', COL.data); return s; } };
  steps.splice(1, 0, INTRO);   // とは → 言葉 → 動作の順

  LESSONS.push({ terms: TERMS, termAlias: { cli: 'client', srv: 'server', net: 'inet' }, id: 'net-005', tab: 'TCP の接続', color: C.blue,
    kick: 'ネットワーク ・ 段 1（はじめて）・ 見せ方：やり取りの順（シーケンス図つき）', title: 'TCP で接続する：3 ウェイハンドシェイク',
    goal: 'データを送る前の 3 回のやり取り（SYN・SYN-ACK・ACK）を図とシーケンス図で追い、なぜ 3 回なのかを説明できる',
    metrics: [{ k: 'state', label: '接続の状態' }, { k: 'count', label: 'やり取りの数' }, { k: 'rtt', label: '往復の時間' }],
    legend: [['SYN', COL.syn], ['SYN-ACK', COL.synack], ['ACK', COL.ack], ['データ', COL.data]],
    scene: true, steps, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: LAY,
    seqLanes: ['クライアント', 'サーバー'], seqColors: [C.blue, C.purple],
    note: '送る前に 3 回で確かめる。ACK で届いたと分かり、来なければ送り直す' });
})();
