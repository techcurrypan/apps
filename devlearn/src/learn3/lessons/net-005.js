// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= net-005：TCP で接続する（段 1）—— 見せ方の型：stack。試作 learn11 の tcp.js を写して始め、物と動きを減らした（learn-standard.md 22.3・23.5） =================
// 動きは 1 つずつ（23.2）：1 つの荷物が 1.2 秒で線を渡り、0.4 秒あけて次。線の上の点は、いま荷物が通る線だけ。
// 各ステップの now（いま：〜）と、シーケンス図 seq の矢印は同じ時刻（23.3・23.4）。
(() => {
  const OB = {
    cli: { k: 'laptop', c: C.blue, f: 'クライアント', s: '頼む側（curl）' },
    srv: { k: 'block', c: C.purple, f: 'サーバー', s: '192.0.2.80 の 80 番で待つ', g: '80' }
  };
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const top = (id, up = 14) => { const o = at(id); return o ? objTop(o, up) : [500, 300]; };
  const L2 = { cli: [190, 420, 1.35], srv: [810, 420, 1.5] };
  // 行きの線（クライアント → サーバー）と帰りの線（サーバー → クライアント）
  const GO = () => { const a = at('cli'), b = at('srv'); return a && b ? [[a.x + 120, a.y - 150], [b.x - 120, b.y - 150]] : [[0, 0], [0, 0]]; };
  const BACK = () => { const a = at('cli'), b = at('srv'); return a && b ? [[b.x - 120, b.y - 80], [a.x + 120, a.y - 80]] : [[0, 0], [0, 0]]; };
  function stage(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => { const q = scnPos(id); return q && q.op > .01; });
    ids.sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id); s += drawObj(q, { op: q.op, hl: (o.hl || []).includes(id) }); }
    for (const id of ids) { const q = at(id); if (q.op > .3) s += objLabel(q, { sub: true, op: q.op, term: id }); }
    return s; }
  // 2 本の線。いま荷物が通る線だけ色を付け、点を流す（23.2）
  function lanes(active) {
    return line(GO(), { c: active === 'go' ? C.blue : 'var(--ink)', w: 2.2, op: active === 'go' ? .9 : .3, flow: active === 'go', flowC: C.blue }) +
      line(BACK(), { c: active === 'back' ? C.green : 'var(--ink)', w: 2.2, op: active === 'back' ? .9 : .3, flow: active === 'back', flowC: C.green, dash: '7 5' });
  }
  // やり取りの並び ev：[始まる時刻, 'go' か 'back', 札, 色]。1 つの荷物が 1.2 秒で渡り、着いたら 0.3 秒で消える
  function exchange(t, ev, o = {}) { let act = null, s = '';
    for (const [a, dir, lab, c] of ev) { if (t < a) continue; const k = P(t, a, 1200); if (k < 1) act = dir; const op = 1 - P(t, a + 1200, 300); if (op <= 0) continue;
      s += tok(along(dir === 'go' ? GO() : BACK(), k), lab, c, { w: 40, op, size: 14 }); }
    return (o.noLanes ? '' : lanes(act)) + s; }
  // 物の上の状態の札
  const state = (id, txt, c, op = 1) => { const p = top(id, 0); return badge(p[0], p[1] - 92, txt, c, { center: true, size: 14, mono: true, op }); };
  const p = (h, at) => ({ h, at });
  const steps = [
    { kind: 'problem', short: '問題', title: 'いきなり頼みを送らないのはなぜか', cam: [0, 0, 1000, 600], layout: L2, dur: 5200,
      metrics: { st: 'CLOSED', rtt: '30 ms', pk: '0 個' },
      now: [[0, 'クライアントがページを頼みたい'], [1600, '相手が待っているかは分からない'], [3200, 'まず 3 回のやり取りでつなぐ']],
      paras: [p('ブラウザで <code>http://192.0.2.80/</code> を開くと、クライアントは「ページをください」とサーバーに頼みたい。', 0),
        p('でも、いきなり頼みを送っても、サーバーが動いているか・その<b>ポート</b>で待っているかは分からない。届かなければ、頼みは消えたまま。', 1600),
        p('そこで TCP は、頼みを送る前に、3 回のパケットのやり取りで「お互いに届く」ことを確かめる。これを<b>接続</b>を作るという。', 3200)],
      callout: ['ポイント', '「つながった」は「お互いに相手へ届くと確かめた」の意味。確かめてから、頼みを送る。'],
      changes: [['+', 'クライアントがページを頼みたい']],
      draw(t) { let s = stage({ hl: ['cli'] }) + lanes(t >= 1600 && t < 2800 ? 'go' : null);
        if (t < 1600) s += tok(along(GO(), .5 * P(t, 200, 1200)), '頼み', C.blue, { w: 40, size: 14 });
        else if (t < 3200) s += tok(along(GO(), .5), '頼み', C.blue, { w: 40, size: 14, op: 1 - P(t, 1600, 400) }) + badge(along(GO(), .5)[0], along(GO(), .5)[1] - 70, '届くか分からない', C.red, { center: true, size: 14, op: P(t, 1600, 400) });
        else for (let i = 0; i < 3; i++) s += badge(330 + i * 170, 130, `${i + 1} 回目`, i === 1 ? C.purple : C.blue, { center: true, size: 14, op: P(t, 3200 + i * 500, 400) });
        s += pulse(...top('cli'), t, C.blue, 18, { iso: true }); return s; } },
    { kind: 'mech', short: 'SYN', title: '1 回目：SYN「つなぎたい」', cam: [0, 0, 1000, 600], layout: L2, dur: 5200,
      metrics: { st: 'SYN-SENT', pk: '1 個' },
      now: [[0, 'クライアントが SYN を作る'], [1600, 'SYN が線を通ってサーバーへ'], [3600, 'サーバーが SYN を受け取る']],
      paras: [p('クライアントは <b>SYN</b>（つなぎたい）の印を立てたパケットを作る。中に自分の<b>通し番号</b>の始まり <span class="n">seq = 1000</span> を書く（番号は例）。', 0),
        p('SYN は行きの線を通って、サーバーの 80 番のポートへ向かう。右のシーケンス図では、左の縦の線から右の縦の線へ矢印が伸びる。', 1600),
        p('サーバーが SYN を受け取る。クライアントは返事を待つ状態（<b>SYN-SENT</b>）のまま。', 3600)],
      callout: ['知っておくと便利', '通し番号の始まりは、本物では毎回ちがう大きな数になる。ここでは見やすく 1000 にした。'],
      changes: [['+', 'SYN（seq = 1000）'], ['~', 'クライアント：CLOSED → SYN-SENT']],
      draw(t) { let s = stage({ hl: ['cli'] });
        if (t < 1600) s += lanes(null) + tok(mix(top('cli', 30), GO()[0], P(t, 200, 1200)), 'SYN', C.blue, { w: 40, size: 14 });
        else s += exchange(t, [[1600, 'go', 'SYN', C.blue]]);
        s += state('cli', t < 1200 ? 'CLOSED' : 'SYN-SENT', t < 1200 ? C.gray : C.orange);
        s += state('srv', 'LISTEN', C.gray);
        if (t > 3600) s += badge(top('srv')[0], top('srv')[1] - 150, '✓ SYN を受けた', C.green, { center: true, size: 14, op: P(t, 3600, 400) });
        return s; } },
    { kind: 'mech', short: 'SYN-ACK', title: '2 回目：SYN-ACK「受け取った。こちらもつなぎたい」', cam: [0, 0, 1000, 600], layout: L2, dur: 5200,
      metrics: { pk: '2 個' },
      now: [[0, 'サーバーが SYN-ACK を作る'], [1600, 'SYN-ACK がクライアントへ'], [3600, 'クライアントが受け取る']],
      paras: [p('サーバーは SYN を受け取ると、<b>SYN-ACK</b> を作る。「受け取った（ACK）」と「こちらもつなぎたい（SYN）」を 1 つにしたパケット。', 0),
        p('中の <span class="n">ack = 1001</span> は「1000 番まで受け取った。次は 1001 番をください」の意味。サーバーも自分の通し番号の始まり <span class="n">seq = 5000</span> を書く。', 1600),
        p('クライアントが受け取る。これで、クライアントは「自分の声が届き、相手の声も届く」と分かった。', 3600)],
      callout: ['ポイント', 'ack の数は「受け取った番号 ＋ 1」。次に欲しい番号を言う書き方。'],
      changes: [['+', 'SYN-ACK（seq = 5000・ack = 1001）'], ['~', 'サーバー：LISTEN → SYN-RECEIVED']],
      draw(t) { let s = stage({ hl: ['srv'] });
        if (t < 1600) s += lanes(null) + tok(mix(top('srv', 30), BACK()[0], P(t, 200, 1200)), 'SYN-ACK', C.purple, { w: 40, size: 14 });
        else s += exchange(t, [[1600, 'back', 'SYN-ACK', C.purple]]);
        s += state('cli', 'SYN-SENT', C.orange);
        s += state('srv', t < 1200 ? 'LISTEN' : 'SYN-RECEIVED', t < 1200 ? C.gray : C.orange);
        if (t > 3600) s += badge(top('cli')[0], top('cli')[1] - 150, '✓ SYN-ACK を受けた', C.green, { center: true, size: 14, op: P(t, 3600, 400) });
        return s; } },
    { kind: 'mech', short: 'ACK', title: '3 回目：ACK で接続ができる', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { st: 'ESTABLISHED', pk: '3 個' },
      now: [[0, 'クライアントが ACK を作る'], [1600, 'ACK がサーバーへ'], [3600, '両方が ESTABLISHED になる']],
      paras: [p('クライアントは <b>ACK</b>（<span class="n">ack = 5001</span>）を作る。サーバーの番号 5000 を受け取ったという印。クライアントはここで接続済みになる。', 0),
        p('ACK が行きの線を通ってサーバーへ届く。サーバーも「自分の声が相手に届いた」と分かる。', 1600),
        p('両方が <b>ESTABLISHED</b>（接続済み）になる。この 3 回を <b>3 ウェイ・ハンドシェイク</b>と呼ぶ。', 3600)],
      callout: ['ポイント', '3 回で、行き（クライアント → サーバー）と帰り（サーバー → クライアント）の両方が届くと、両方が確かめられる。'],
      changes: [['+', 'ACK（ack = 5001）'], ['~', '両方：ESTABLISHED']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] });
        if (t < 1600) s += lanes(null) + tok(mix(top('cli', 30), GO()[0], P(t, 200, 1200)), 'ACK', C.green, { w: 40, size: 14 });
        else s += exchange(t, [[1600, 'go', 'ACK', C.green]]);
        s += state('cli', t < 1200 ? 'SYN-SENT' : 'ESTABLISHED', t < 1200 ? C.orange : C.green);
        s += state('srv', t < 3600 ? 'SYN-RECEIVED' : 'ESTABLISHED', t < 3600 ? C.orange : C.green);
        if (t > 3600) s += badge(500, 560, '3 ウェイ・ハンドシェイク：SYN → SYN-ACK → ACK', C.green, { center: true, size: 14, op: P(t, 3600, 400) });
        return s; } },
    { kind: 'inside', short: '状態', title: '中身：両側の状態と、やっているのはカーネル', cam: [0, 0, 1000, 600], layout: L2, dur: 6000,
      now: [[0, 'サーバーは LISTEN で待つ'], [1600, 'SYN を受けて SYN-RECEIVED'], [3200, 'ACK を受けて ESTABLISHED'], [4800, 'curl の connect() がここで戻る']],
      paras: [p('サーバーは 80 番のポートを開けて、SYN が来るのを待っている。この状態を <b>LISTEN</b> という。', 0),
        p('SYN を受けると SYN-ACK を返し、最後の ACK を待つ <b>SYN-RECEIVED</b> になる。', 1600),
        p('ACK を受けると ESTABLISHED。クライアントは SYN-SENT から、SYN-ACK を受けた時に ESTABLISHED になっている。', 3200),
        p('この 3 回は、アプリではなく OS の<b>カーネル</b>がやる。curl は <code>connect()</code> でカーネルに「つないで」と頼み、3 回が終わると戻ってくる。', 4800)],
      callout: ['ポイント', 'アプリから見ると、3 回のやり取りは connect() の中の待ち時間として見える。'],
      changes: [['~', 'サーバー：LISTEN → SYN-RECEIVED → ESTABLISHED'], ['+', 'connect() が戻る']],
      draw(t) { let s = stage({ hl: ['srv'] }) + lanes(null);
        const st = [['LISTEN', 0], ['SYN-RECEIVED', 1600], ['ESTABLISHED', 3200]]; const x = top('srv')[0], y0 = 130;
        st.forEach(([n, a], i) => { const on = t >= a && (i === st.length - 1 || t < st[i + 1][1]); s += badge(x, y0 + i * 44, n, on ? (i === 2 ? C.green : C.orange) : C.gray, { center: true, size: 14, mono: true, op: t >= a ? 1 : .35 }); });
        const k = P(t, 1600, 1200) + P(t, 3200, 1200); s += `<circle cx="${x - 120}" cy="${y0 + k * 44}" r="7" style="fill:${C.orange};stroke:var(--ink);stroke-width:1.2"/>`;
        s += state('cli', t < 3200 ? 'SYN-SENT' : 'ESTABLISHED', t < 3200 ? C.orange : C.green);
        if (t > 4800) s += badge(top('cli')[0], top('cli')[1] - 150, 'connect() が戻る', C.blue, { center: true, size: 14, mono: true, op: P(t, 4800, 400) }) + pulse(...top('cli'), t, C.blue, 18, { iso: true });
        return s; } },
    { kind: 'mech', short: '頼みと答え', title: 'つながった後：頼み（GET）と答え', cam: [0, 0, 1000, 600], layout: L2, dur: 7200,
      metrics: { st: 'ESTABLISHED', pk: '7 個' },
      now: [[0, 'クライアントが GET を送る'], [1600, 'サーバーが ACK を返す'], [3200, 'サーバーがページを送る'], [4800, 'クライアントが ACK を返す']],
      paras: [p('接続ができたので、クライアントは <b>HTTP</b> の頼み <code>GET /</code>（ページをください）を送る。', 0),
        p('サーバーは受け取った印に ACK を返す。', 1600),
        p('サーバーはページ（<code>HTTP/1.1 200 OK</code> と中身）を送る。', 3200),
        p('クライアントも受け取った印に ACK を返す。データには通し番号が付いているので、抜けや順番の入れ替わりが分かる。', 4800)],
      callout: ['知っておくと便利', '本物では、ACK は 1 つずつでなく、まとめて返したり、データと一緒に返したりすることも多い。ここでは 1 つずつ見せる。'],
      changes: [['+', 'GET / と 200 OK'], ['+', 'それぞれに ACK']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[0, 'go', 'GET /', C.blue], [1600, 'back', 'ACK', C.green], [3200, 'back', '200 OK', C.purple], [4800, 'go', 'ACK', C.green]]);
        s += state('cli', 'ESTABLISHED', C.green) + state('srv', 'ESTABLISHED', C.green); return s; } },
    { kind: 'mech', short: '閉じる', title: '終わり：FIN で片方ずつ閉じる', cam: [0, 0, 1000, 600], layout: L2, dur: 7200,
      metrics: { st: 'CLOSED', pk: '11 個' },
      now: [[0, 'クライアントが FIN を送る'], [1600, 'サーバーが ACK を返す'], [3200, 'サーバーも FIN を送る'], [4800, 'クライアントが ACK を返す']],
      paras: [p('使い終わったら閉じる。クライアントは <b>FIN</b>（こちらから送る物はもう無い）を送る。', 0),
        p('サーバーは受け取った印に ACK を返す。ここでは、まだサーバーから送ることはできる。', 1600),
        p('サーバーも送り終えたら FIN を送る。', 3200),
        p('クライアントが ACK を返して終わり。閉じる時は、行きと帰りを 1 本ずつ閉じるので 4 回になる。', 4800)],
      callout: ['ポイント', 'つなぐ時は 3 回、閉じる時は 4 回。閉じる時は、相手がまだ送る物を持っているかもしれないから。'],
      changes: [['+', 'FIN と ACK を 2 組'], ['~', '両方：ESTABLISHED → 閉じた']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[0, 'go', 'FIN', C.orange], [1600, 'back', 'ACK', C.green], [3200, 'back', 'FIN', C.orange], [4800, 'go', 'ACK', C.green]]);
        s += state('cli', t < 6000 ? 'ESTABLISHED' : 'CLOSED', t < 6000 ? C.green : C.gray) + state('srv', t < 4400 ? 'ESTABLISHED' : 'CLOSED', t < 4400 ? C.green : C.gray); return s; } },
    { kind: 'fail', short: 'RST', title: '失敗：待っていないポートには RST で断られる', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { st: 'CLOSED', pk: '2 個' },
      now: [[0, '8081 番へ SYN を送る'], [1600, '待つ物が無いので RST が返る'], [3600, 'curl は「つながらない」と言う']],
      paras: [p('ポートを間違えて <code>curl http://192.0.2.80:8081/</code> と打った。クライアントは 8081 番へ SYN を送る。', 0),
        p('サーバーの 8081 番では、どのプログラムも待っていない。サーバーのカーネルは <b>RST</b>（受けられない）を返す。', 1600),
        p('curl はすぐにあきらめて <code>curl: (7) Failed to connect to 192.0.2.80 port 8081 after 0 ms: Couldn\'t connect to server</code> と出す。', 3600)],
      callout: ['次の一手', '「Couldn\'t connect」がすぐ出たら、相手は動いているがポートが違う。打ったポートと、サーバーが待つポートを比べる。'],
      changes: [['+', 'SYN（8081 番へ）'], ['+', 'RST']],
      draw(t) { let s = stage({ hl: ['srv'] }) + exchange(t, [[0, 'go', 'SYN :8081', C.blue], [1600, 'back', 'RST', C.red]]);
        s += state('srv', '8081 番：待つ物なし', C.red, P(t, 1200, 400)) + state('cli', t < 3600 ? 'SYN-SENT' : 'CLOSED', t < 3600 ? C.orange : C.red);
        if (t > 3600) s += cross(top('cli')[0] + 90, top('cli')[1] - 40, 12, C.red) + badge(500, 560, 'curl: (7) Couldn\'t connect to server', C.red, { center: true, size: 14, mono: true, op: P(t, 3600, 400) });
        return s; } },
    { kind: 'fail', short: '返事が無い', title: '失敗：相手が止まっていると、送り直して待つ', cam: [0, 0, 1000, 600], layout: L2, dur: 6000,
      metrics: { st: 'SYN-SENT', pk: '3 個' },
      now: [[0, 'SYN を送るが返事が無い'], [2000, '待ってから SYN を送り直す'], [4000, 'それでも返事が無い']],
      paras: [p('サーバーの電源が切れている時は、SYN は途中で消え、RST も返らない。', 0),
        p('クライアントのカーネルは少し待ってから SYN を<b>送り直す</b>。待つ時間は、送り直すたびに長くなる。', 2000),
        p('決まった回数だけ送り直しても返事が無ければ、あきらめる。RST の時と違って、すぐにはエラーにならず、しばらく待たされる。', 4000)],
      callout: ['次の一手', 'すぐ断られる（RST）ならポート違い、長く待たされるなら相手が止まっているか、途中で SYN が捨てられている。'],
      changes: [['+', 'SYN の送り直し'], ['~', 'クライアントは SYN-SENT のまま待つ']],
      deep: '<p>送り直す回数は <code>net.ipv4.tcp_syn_retries</code>（既定 6）で決まる（Linux の ip-sysctl の説明）。</p>',
      draw(t) { let s = stage({ hl: ['cli'] }); const lost = (a) => { const k = P(t, a, 1200); if (t < a) return ''; const q = along(GO(), Math.min(k, .55)); const fall = P(t, a + 700, 500); return tok([q[0], q[1] + 60 * fall], 'SYN', C.blue, { w: 40, size: 14, op: 1 - fall }) + (fall > .3 ? cross(q[0] + 30, q[1] - 30, 9, C.red, { op: 1 - P(t, a + 1500, 300) }) : ''); };
        const act = (t < 1200 || (t >= 2000 && t < 3200)) ? 'go' : null; s += lanes(act) + lost(0) + lost(2000);
        s += state('srv', '止まっている', C.gray) + state('cli', 'SYN-SENT', C.orange);
        if (t > 4000) s += clock(top('cli')[0] + 110, top('cli')[1] - 160, 'まだ待つ', C.orange) + badge(500, 560, '返事が無い：送り直して待つ', C.orange, { center: true, size: 14, op: P(t, 4000, 400) });
        return s; } },
    { kind: 'cost', short: '1 往復', title: '代償：つなぐだけで 1 往復かかる', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { rtt: '30 ms' },
      now: [[0, 'SYN から SYN-ACK まで 1 往復'], [1600, 'やっと頼みを送れる'], [3200, '答えが届くのは 2 往復の後']],
      paras: [p('SYN を送ってから SYN-ACK が返るまでが 1 往復（<b>RTT</b>）。RTT が <span class="n">30 ms</span> なら 30 ms かかる。', 0),
        p('頼み（GET）は、その後にやっと送れる。', 1600),
        p('答えが届くのは、つなぐ 1 往復と、頼んで答える 1 往復の後。早くても <span class="n">60 ms</span>。遠いサーバー（RTT 200 ms）なら 400 ms。', 3200)],
      callout: ['解決', '一度作った接続を閉じずに次の頼みにも<b>使い回す</b>と、2 回目からはつなぐ 1 往復が要らない。'],
      changes: [['+', 'つなぐ 1 往復 ＋ 頼む 1 往復']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + lanes(null); const x0 = 230, y = 150, w = 540;
        s += R(x0, y - 16, w, 32, { fill: 'var(--pn)', stroke: 'var(--ln)', r: 10 });
        s += R(x0, y - 16, w / 2 * P(t, 0, 1200), 32, { fill: face(C.orange, 45), stroke: C.orange, r: 10 }) + T(x0 + w / 4, y + 5, 'つなぐ 30 ms', { a: 'middle', size: 14, w: 800, op: P(t, 600, 400) });
        if (t > 1600) s += R(x0 + w / 2, y - 16, w / 2 * P(t, 1600, 1200), 32, { fill: face(C.blue, 45), stroke: C.blue, r: 10 }) + T(x0 + w * .75, y + 5, '頼んで答える 30 ms', { a: 'middle', size: 14, w: 800, op: P(t, 2200, 400) });
        if (t > 3200) s += badge(x0 + w, y + 50, '合計 60 ms', C.red, { center: true, size: 14, mono: true, op: P(t, 3200, 400) });
        return s; } },
    { kind: 'ops', short: 'curl -v', title: '実際には：curl -v の行と図を結ぶ', cam: [0, 0, 1000, 600], layout: { cli: [150, 455, 0.85], srv: [780, 455, 0.9] }, dur: 5600,
      metrics: { st: 'ESTABLISHED', pk: '7 個' },
      now: [[0, 'Trying は SYN を送った所'], [1600, 'Connected は 3 回が終わった所'], [3200, '> は頼み、< は答え']],
      paras: [p('端末で <code>curl -v http://192.0.2.80/</code> と打つと、やり取りの様子が出る（<b>-v</b>）。<code>Trying 192.0.2.80:80...</code> は SYN を送った所。', 0),
        p('<code>Connected to 192.0.2.80 (192.0.2.80) port 80</code> は、3 回のやり取りが終わって ESTABLISHED になった所。', 1600),
        p('<code>&gt;</code> で始まる行は送った頼み、<code>&lt;</code> で始まる行は届いた答え。どちらも、できた接続の上を流れる。', 3200)],
      callout: ['目安', 'Trying の後で長く止まるなら、SYN に返事が無い。すぐ Couldn\'t connect なら RST で断られた。'],
      changes: [['+', 'curl -v の行と、SYN・3 回・頼み・答えの対応']],
      // 板の大きさは画面の px で決まる（card は UIK 倍）。板を上の真ん中に置き、行の左端からクライアント、右端からサーバーへ線を引く
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }); const k = UIK, W = 310, LH = 22, w = W * k, x0 = 500 - w / 2, y0 = 85;
        const lines = [['$ curl -v http://192.0.2.80/', '#7fd1a8'], '*   Trying 192.0.2.80:80...', '* Connected to 192.0.2.80 port 80', '> GET / HTTP/1.1', '< HTTP/1.1 200 OK'];
        s += card(x0, y0, lines, { dark: true, w: W, lh: LH, size: 13, op: P(t, 0, 400) });
        const rowY = (row) => y0 + 9 * k + (row + 1) * LH * k - 9 * k;
        const maps = [[1, 'cli', 0, C.blue], [2, 'srv', 1600, C.green], [3, 'cli', 3200, C.blue], [4, 'srv', 3200, C.purple]];
        maps.forEach(([row, id, a, c], i) => { const kk = P(t, a + (i === 3 ? 600 : 0), 1000); if (kk > 0) { const left = id === 'cli'; const pt = [left ? x0 - 4 * k : x0 + w + 4 * k, rowY(row)]; const tg0 = top(id, 12), tg = [tg0[0] + (i < 2 ? -12 : 12) * k, tg0[1]]; s += line(partial([pt, [tg[0], pt[1]], tg], kk), { c, w: 2.2, dash: '6 4' }); } });
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：3 回でつなぎ、送り、4 回で閉じる', cam: [0, 0, 1000, 600], layout: L2, dur: 6400,
      now: [[0, 'SYN・SYN-ACK・ACK でつなぐ'], [2000, '頼みと答えにも ACK'], [4000, 'FIN と ACK を 2 組で閉じる']],
      paras: [p('<b>つなぐ</b>：SYN → SYN-ACK → ACK の 3 回で、行きと帰りの両方が届くと確かめ、通し番号を合わせる。', 0),
        p('<b>送る</b>：頼みと答えには通し番号が付き、受け取った側は ACK を返す。', 2000),
        p('<b>閉じる</b>：FIN と ACK を 2 組。待っていないポートは RST、止まった相手は返事が無く送り直し。', 4000)],
      callout: ['教えるとき', 'よくある誤解は「URL を開くとすぐ頼みが届く」。正しくは「まず 3 回でつなぎ、その後で頼む」。遅さの 1 往復分はここにある。'],
      changes: [['+', 'つなぐ・送る・閉じる']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[0, 'go', 'SYN', C.blue], [2000, 'go', 'GET /', C.blue], [4000, 'go', 'FIN', C.orange]]);
        s += state('cli', t < 4000 ? 'ESTABLISHED' : 'CLOSED', t < 4000 ? C.green : C.gray); return s; } }
  ];
  withNow(steps);
  // ---- シーケンス図（23.4）：図の荷物と同じ時刻・同じ色 ----
  const LN = [['クライアント', C.blue], ['サーバー', C.purple]];
  const m = (step, at, from, label, c, d) => ({ step, at, from: from === 'c' ? 'クライアント' : 'サーバー', to: from === 'c' ? 'サーバー' : 'クライアント', label, c, d });
  // step は言葉をそろえるステップ（0）を足した後の番号
  const seq = { lanes: LN, msgs: [
    m(2, 1600, 'c', 'SYN seq=1000', C.blue, 'SYN：つなぎたい。通し番号は 1000 から'),
    m(3, 1600, 's', 'SYN-ACK', C.purple, 'SYN-ACK：1000 番まで受け取った（ack = 1001）。こちらは 5000 から'),
    m(4, 1600, 'c', 'ACK 5001', C.green, 'ACK：5000 番まで受け取った。ここで接続ができる'),
    m(6, 0, 'c', 'GET /', C.blue, 'GET /：ページをください（HTTP の頼み）'),
    m(6, 1600, 's', 'ACK', C.green, 'ACK：頼みを受け取った'),
    m(6, 3200, 's', '200 OK', C.purple, '200 OK：ページを送る'),
    m(6, 4800, 'c', 'ACK', C.green, 'ACK：ページを受け取った'),
    m(7, 0, 'c', 'FIN', C.orange, 'FIN：こちらから送る物はもう無い'),
    m(7, 1600, 's', 'ACK', C.green, 'ACK：FIN を受け取った'),
    m(7, 3200, 's', 'FIN', C.orange, 'FIN：サーバーも送り終えた'),
    m(7, 4800, 'c', 'ACK', C.green, 'ACK：FIN を受け取った。閉じる')
  ] };
  // ---- 試す：RTT と頼む回数で、接続を使い回すかどうかの時間 ----
  const total = (Pm, reuse) => (reuse ? Pm.rtt + Pm.n * Pm.rtt : Pm.n * 2 * Pm.rtt);
  const lab = { title: '接続を使い回すと、どれだけ速いか', cam: [0, 0, 1000, 600],
    intro: 'RTT と頼む回数を動かすと、毎回つなぐ時（つなぐ 1 往復 ＋ 頼む 1 往復）と、1 回つないで使い回す時（つなぐ 1 往復 ＋ 頼む回数 × 1 往復）の時間が計算し直される。',
    params: [{ k: 'rtt', label: 'RTT', min: 10, max: 200, step: 10, v: 30, unit: ' ms' }, { k: 'n', label: '頼む回数', min: 1, max: 10, step: 1, v: 4, unit: ' 回' }],
    results(Pm) { return [['毎回つなぐ', fmt(total(Pm, false)) + ' ms'], ['使い回す', fmt(total(Pm, true)) + ' ms'], ['違い', fmt(total(Pm, false) - total(Pm, true)) + ' ms'], ['RTT', Pm.rtt + ' ms', 'rtt']]; },
    preds: [{ q: 'RTT 100 ms で 10 回頼む。使い回すと何 ms 速くなる？', opts: ['約 100 ms', '約 900 ms', '変わらない'], ans: 1, why: '毎回つなぐと 10 × 2 × 100 = 2,000 ms、使い回すと 100 + 10 × 100 = 1,100 ms。つなぐ 1 往復が 9 回減る。', tryit: 'RTT を 100、頼む回数を 10 にして確かめる' },
      { q: '頼む回数が 1 回なら、使い回す得は？', opts: ['無い', '半分になる'], ans: 0, why: '1 回目は必ずつなぐ。得をするのは 2 回目から。', tryit: '頼む回数を 1 にして違いが 0 になるのを見る' }],
    draw(Pm, t) { const x0 = 120, w = 760; const mx = total(Pm, false); let s = slab(40, 60, 920, 470, { r: 16 }) + T(x0, 110, `${Pm.n} 回頼む（RTT ${Pm.rtt} ms）`, { size: 16, w: 800 });
      const row = (y, reuse, name) => { let x = x0; s += T(x0, y - 16, name + '：' + fmt(total(Pm, reuse)) + ' ms', { size: 14, w: 700 }); const segs = []; if (reuse) segs.push(['つなぐ', C.orange]); for (let i = 0; i < Pm.n; i++) { if (!reuse) segs.push(['つなぐ', C.orange]); segs.push(['頼む', C.blue]); }
        const shown = Math.floor(clamp(t / 1800) * segs.length + 1); segs.slice(0, shown).forEach(([, c]) => { const ww = Pm.rtt / mx * w; s += bar3d(x, y, Math.max(2, ww - 2), 40, c, { dx: 6, dy: 4 }); x += ww; }); };
      row(200, false, '毎回つなぐ'); row(340, true, '使い回す');
      s += badge(x0 + 10, 450, 'だいだい：つなぐ 1 往復', C.orange, { size: 13 }) + badge(x0 + 250, 450, '青：頼んで答える 1 往復', C.blue, { size: 13 }); return s; } };
  // ---- やってみる：つながらない原因をポートで絞る（出力は記録した本物。tools-real/recorded/net-007-http.json） ----
  const tr = { cam: [0, 0, 1000, 600], layout: L2, ps: 'learner@client:~$', who: '店のサイトの係', req: 'http://192.0.2.80:8081/ でページが開けないと言われた。何が起きているかを確かめて、開ける宛先を見つけて。',
    cards: ['curl http://192.0.2.80:8081/', 'curl -v http://192.0.2.80/'],
    refs: [['curl', 'https://curl.se/docs/manpage.html'], ['TCP（RFC 9293）', 'https://www.rfc-editor.org/rfc/rfc9293']],
    tasks: [{ t: '8081 番で試して、断られるのを見る', ok: (s) => s.f.rst }, { t: '-v を付けて 80 番につなぎ、Connected の行を見る', ok: (s) => s.f.ok }],
    init: () => ({ lines: [{ o: '# クライアントから 192.0.2.80 のページを取る', k: 'd' }], hist: [], f: {} }),
    metrics: (s) => ({ st: s.f.ok ? 'ESTABLISHED' : s.f.rst ? 'CLOSED' : '—', pk: s.f.ok ? '7 個' : s.f.rst ? '2 個' : '0 個', rtt: '—' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      if (c === 'curl http://192.0.2.80:8081/' || c === 'curl -v http://192.0.2.80:8081/') { s.f.rst = true; return { out: [o('curl: (7) Failed to connect to 192.0.2.80 port 8081 after 0 ms: Couldn\'t connect to server', 'e'), o('# SYN に RST が返った：8081 番では誰も待っていない', 'd')] }; }
      if (c === 'curl -v http://192.0.2.80/') { s.f.ok = true; return { out: ['*   Trying 192.0.2.80:80...', '* Connected to 192.0.2.80 (192.0.2.80) port 80', '> GET / HTTP/1.1', '> Host: 192.0.2.80', '> User-Agent: curl/8.5.0', '> Accept: */*', '> ', '< HTTP/1.1 200 OK', '< Server: yorozu-web/1.0', '< Date: Tue, 10 Nov 2026 00:05:00 GMT', '< Content-Type: text/html; charset=utf-8', '< Cache-Control: no-cache', '< Content-Length: 51', '< ', '<!doctype html>', '<title>shop</title>', '<p>welcome</p>', '* Connection #0 to host 192.0.2.80 left intact'].map((x) => o(x, /Connected/.test(x) ? 'h' : undefined)).concat([o('# Connected の行：3 回のやり取りが終わった。80 番なら開ける', 'd')]) }; }
      if (c === 'help') return { out: [o('使える命令：下の見本を押すと入る')] };
      return { out: [o('bash: ' + c.split(' ')[0] + ': この場面では使えない（help）', 'e')] }; },
    draw(s, t) { let st = stage({ hl: ['srv'] }); if (s.f.ok) { st += exchange(t % 6400, [[0, 'go', 'SYN', C.blue], [1600, 'back', 'SYN-ACK', C.purple], [3200, 'go', 'ACK', C.green]]) + state('srv', '80 番：待っている', C.green); }
      else if (s.f.rst) st += exchange(t % 4800, [[0, 'go', 'SYN :8081', C.blue], [1600, 'back', 'RST', C.red]]) + state('srv', '8081 番：待つ物なし', C.red);
      else st += lanes(null) + state('srv', '？', C.gray); return st; } };
  const quiz = [{ k: 'order', q: '接続を作る 3 回を、起きる順に並べる', items: ['SYN', 'SYN-ACK', 'ACK'], shuffled: ['ACK', 'SYN', 'SYN-ACK'], why: 'つなぎたい（SYN）→ 受け取った・こちらも（SYN-ACK）→ 受け取った（ACK）。' },
    { k: 'hit', q: 'SYN-ACK を送るのはどちら？', hits: ['cli', 'srv'], ans: 'srv', why: 'SYN を受け取ったサーバーが、返事として SYN-ACK を送る。' },
    { k: 'pick', q: 'curl が「Couldn\'t connect to server」をすぐ出した。何が返った？', opts: ['SYN-ACK', 'RST', '何も返らない'], ans: 1, why: '待っていないポートに SYN が来ると、カーネルが RST で断る。何も返らない時は、送り直してしばらく待たされる。' },
    { k: 'num', q: 'RTT 30 ms。新しくつないでページを 1 回頼むと、答えが届くのは早くて何 ms 後？', ans: 60, why: 'つなぐ 1 往復（30 ms）＋ 頼んで答える 1 往復（30 ms）= 60 ms。' },
    { k: 'pick', q: 'curl -v の「Connected to 192.0.2.80 port 80」は、どこまで終わった印？', opts: ['SYN を送った所', '3 回のやり取りが終わった所', 'ページを受け取った所'], ans: 1, why: 'Trying が SYN を送った所、Connected が 3 回が終わって ESTABLISHED になった所。' }];
  function drawQuiz(t, hits, a, q) { let s = stage({}) + lanes(null);
    hits.forEach((id) => { const o = at(id); if (!o) return; const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.blue, { f: 14, id }) + pulse(o.x, o.y, t, C.blue, 30, { iso: true }); });
    if (a && q && q.k === 'hit') { const o = at(q.ans); const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.green, { f: 22 }); } return s; }
  const TERMS = {
    browser: { t: 'ブラウザ', m: ['ブラウザ'], d: 'Web のページを見るためのアプリ。Chrome や Edge など。' },
    client: { t: 'クライアント', m: ['クライアント'], d: '仕事を頼む側のコンピュータやアプリ。ここでは手元の PC で動く curl。' },
    server: { t: 'サーバー', m: ['サーバー'], d: '頼みを待っていて、答えを返す側のコンピュータ。' },
    net: { t: 'ネットワーク', m: ['ネットワーク'], d: 'コンピュータどうしを線や電波でつなぎ、データをやり取りできるようにした物。' },
    terminal: { t: '端末', m: ['端末'], d: '文字で命令を打ち、結果を文字で受け取る画面。' },
    command: { t: 'コマンド', m: ['コマンド'], d: '端末に打つ 1 行の命令。何を・どうするかを書く。' },
    curl: { t: 'curl', m: ['curl'], d: '宛先を渡すと、その相手につないでデータを取ってくるコマンド。' },
    ip: { t: 'IP アドレス', m: ['IP アドレス'], d: 'ネットワークの上でコンピュータを見分ける番号。住所の役目をする。' },
    port: { t: 'ポート', m: ['ポート'], d: '1 台のコンピュータの中で、どのプログラム宛てかを見分ける番号。Web は普通 80 番。' },
    tcp: { t: 'TCP', m: ['TCP'], d: 'データを漏れなく、順番どおりに届けるための通信の決まり。届いたかを確かめながら送る。' },
    http: { t: 'HTTP', m: ['HTTP', 'http://'], d: 'Web のページを頼んで受け取る時の決まり。TCP の接続の上で話す。' },
    packet: { t: 'パケット', m: ['パケット'], d: '線の上を流れる、小分けにしたデータの 1 つ。先頭に宛先や番号が書いてある。' },
    conn: { t: '接続', m: ['接続'], d: '2 台の間で、お互いに届くと確かめ合ったやり取りの道。TCP はこれを作ってからデータを送る。' },
    seqd: { t: 'シーケンス図', m: ['シーケンス図'], d: '登場する物を縦の線、やり取りを横の矢印で描き、上から下へ時間が進む図。' },
    syn: { t: 'SYN', m: ['SYN'], d: '「つなぎたい」という印。接続を始める側が、最初のパケットに立てる。' },
    seqno: { t: '通し番号（seq）', m: ['通し番号', 'seq ='], d: 'データの何バイト目かを表す番号。受け手は、並べ直しと抜けの確かめに使う。' },
    synsent: { t: 'SYN-SENT', m: ['SYN-SENT'], d: 'SYN を送って、返事を待っている状態。' },
    synack: { t: 'SYN-ACK', m: ['SYN-ACK'], d: 'SYN への返事。「受け取った」と「こちらもつなぎたい」を 1 つにしたパケット。' },
    synrcv: { t: 'SYN-RECEIVED', m: ['SYN-RECEIVED'], d: 'SYN を受けて返事を送り、最後の知らせを待っている状態。' },
    ackmsg: { t: 'ACK', m: ['ACK', 'ack ='], d: '受け手が「この番号の前までは受け取った」と返す知らせ。' },
    estab: { t: 'ESTABLISHED', m: ['ESTABLISHED'], d: '接続ができて、データを送り合える状態。' },
    hs: { t: '3 ウェイ・ハンドシェイク', m: ['3 ウェイ・ハンドシェイク'], d: 'SYN・SYN-ACK・ACK の 3 回のやり取りで接続を作る手順。' },
    listen: { t: 'LISTEN', m: ['LISTEN'], d: 'サーバーがポートを開けて、SYN が来るのを待っている状態。' },
    kernel: { t: 'カーネル', m: ['カーネル'], d: 'OS の中心の部分。ネットワークの部品を動かし、アプリに頼まれた仕事を代わりにする。' },
    connect: { t: 'connect()', m: ['connect()'], d: 'アプリがカーネルに「この相手とつないで」と頼む関数。3 回のやり取りが終わると戻る。' },
    get: { t: 'GET', m: ['GET'], d: 'HTTP で「このページをください」と頼む時の言い方。' },
    fin: { t: 'FIN', m: ['FIN'], d: '「こちらから送るデータはもう無い」という印。閉じる側が立てる。' },
    rst: { t: 'RST', m: ['RST'], d: '「その接続は受けられない」と断るパケット。待つプログラムの無いポートに SYN が来ると返る。' },
    retry: { t: '送り直し', m: ['送り直'], d: '返事が来ない時に、同じパケットをもう一度送ること。' },
    rtt: { t: 'RTT', m: ['RTT'], d: 'パケットを送ってから、その返事が戻るまでの時間（往復の時間）。' },
    ms: { t: 'ms', m: ['ms'], d: 'ミリ秒。1,000 分の 1 秒。' },
    reuse: { t: '使い回し', m: ['使い回'], d: '一度作った接続を閉じずに、次の頼みにも使うこと。つなぐやり取りを省ける。' },
    verbose: { t: '-v', m: ['-v'], d: 'curl に、やり取りの途中の様子も表示させる指定。' }
  };
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', cam: [0, 0, 1000, 600], dur: 7000, layout: L2,
    metrics: { st: 'CLOSED', rtt: '30 ms', pk: '0 個' },
    terms: ['browser', 'client', 'server', 'net', 'terminal', 'command', 'curl', 'ip', 'port', 'tcp', 'http', 'packet', 'conn', 'seqd'],
    paras: [p('このレッスンは「ブラウザや curl が、サーバーとつながるまでに何をするか」を追う。まず登場する物と言葉をそろえる。', 0),
      p('<b>クライアント</b>は頼む側のコンピュータ、<b>サーバー</b>は頼まれて答える側のコンピュータ。2 台は<b>ネットワーク</b>でつながっている。', 1500),
      p('上の黒い札は、端末で打つ<b>コマンド</b>の形。ブラウザも中で同じことをするため、この形で接続の始まりを見る。左から順に 4 つの部分を見てほしい。', 3000),
      p('<b>TCP</b> では、データを送る前に、3 回の<b>パケット</b>のやり取りで<b>接続</b>を作る。右の<b>シーケンス図</b>は、そのやり取りを上から下へ時間の順に描く。', 4600)],
    callout: ['たとえると', '電話で用件を話す前に「もしもし、聞こえますか」「聞こえます。そちらは？」「聞こえます」と 3 回確かめるのと同じ。確かめてから用件（データ）を話す。'],
    changes: [['+', '登場する 2 台：クライアントとサーバー']],
    draw(t) { let s = stage({ hl: ['cli'] });
      s += anatomyFit(500, 74, [['curl', '#7fb2ff', '取ってくるコマンド'], [' ', null], ['http://', '#f5b46b', 'やり取りの決まり'], ['192.0.2.80', '#c3a6f5', '相手の住所（IP アドレス）'], ['/', '#8fd6a8', '欲しいページ']], t, { center: true, step: 600, rows: [0, 0, 1, 0, 1] });
      s += pulse(...top('cli'), t, C.blue, 18, { iso: true });
      if (t > 4600) s += exchange((t - 4600) % 4800, [[0, 'go', 'SYN', C.blue], [1600, 'back', 'SYN-ACK', C.purple], [3200, 'go', 'ACK', C.green]]); else s += lanes(null);
      return s; } };
  steps.unshift(INTRO);
  LESSONS.push({ terms: TERMS, termAlias: { cli: 'client', srv: 'server' }, id: 'net-005', tab: 'TCP（接続）', color: C.blue, kick: 'ネットワーク ・ 段 1（はじめの一歩）・ 見せ方：やり取りとシーケンス図', title: 'TCP で接続する', goal: '3 回のやり取りで TCP の接続ができる流れを、図とシーケンス図で並べて言える',
    metrics: [{ k: 'st', label: '接続' }, { k: 'rtt', label: 'RTT' }, { k: 'pk', label: 'パケット' }],
    legend: [['頼み・SYN', C.blue], ['サーバーから', C.purple], ['ACK', C.green], ['FIN', C.orange], ['断る・失敗', C.red]], scene: true, steps, seq, lab, tr, quiz, drawQuiz, quizCam: [0, 0, 1000, 600], quizLayout: L2, note: 'SYN → SYN-ACK → ACK の 3 回でつないでから頼む。待っていないポートは RST' });
})();
