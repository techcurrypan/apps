// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= net-005：TCP で接続する（段 1）—— 見せ方の型：stack。試作 learn11 の tcp.js を写して始め、物と動きを減らした（learn-standard.md 22.3・23.5） =================
// 動きは 1 つずつ（23.2）：1 つの荷物が 1.2 秒で線を渡り、0.4 秒あけて次。線の上の点は、いま荷物が通る線だけ。
// 各ステップの now（いま：〜）と、シーケンス図 seq の矢印は同じ時刻（23.3・23.4）。
(() => {
  const OB = {
    cli: { k: 'laptop', c: C.blue, f: 'クライアント', s: '頼む側（curl）' },
    srv: { k: 'block', c: C.purple, f: 'サーバー', s: '80 番で待つ', g: '80' }
  };
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const top = (id, up = 14) => { const o = at(id); return o ? objTop(o, up) : [500, 300]; };
  const L2 = { cli: [200, 400, 1.35], srv: [780, 400, 1.5] };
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
  // 状態の札の移り変わり：[[時刻, 字, 色], …] の、時刻 t までで一番新しい物
  const stAt = (t, list) => { let c = list[0]; for (const e of list) if (t >= e[0]) c = e; return c; };
  const stateAt = (id, t, list) => { const e = stAt(t, list); return state(id, e[1], e[2], e[0] > 0 ? Math.max(.35, P(t, e[0], 300)) : 1); };
  // 荷物を物の上で作る（物の上から線の始まりへ 1.2 秒）
  const make = (t, id, lab, c) => tok(mix(top(id, 30), id === 'cli' ? GO()[0] : BACK()[0], P(t, 0, 1200)), lab, c, { w: 40, size: 14, op: 1 - P(t, 1500, 200) });
  const steps = [
    { kind: 'problem', short: '問題', title: 'いきなり頼みを送らないのはなぜか', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { st: 'CLOSED', rtt: '30 ms', pk: '0 個' },
      now: [[0, 'クライアントがいきなり頼みを送る'], [1600, '相手が受け取れるかは分からない'], [3200, 'まずやり取りでつなぐ']],
      paras: [p('ブラウザでページを開くと、クライアントは「ページをください」とサーバーに頼みたい。いきなり送ってみる。', 0), p('でも、サーバーが動いているかは分からない。その<b>ポート</b>で、受け取るプログラムが待っているかも分からない。受け取る物がいなければ、頼みは消えたまま。', 1600), p('そこで TCP は、頼みの前に、3 回のパケットのやり取りで「お互いに届く」ことを確かめる。これを<b>接続</b>を作るという。', 3200)], analogy: { text: '電話をかけて、相手が出る前に話し始めても、用件は届かない。', limit: '電話は声で確かめるが、TCP は決まった印を付けたパケットで確かめる。' }, 
      callout: ['ポイント', '「つながった」は「お互いに相手へ届くと確かめた」の意味。確かめてから、頼みを送る。'],
      changes: [['+', 'クライアントがページを頼みたい']],
      draw(t) { let s = stage({ hl: ['cli'] }) + lanes(t < 1200 ? 'go' : null);
        const q = along(GO(), .55 * P(t, 0, 1200));
        if (t < 3200) s += tok(q, '頼み？', C.blue, { w: 40, size: 14, op: 1 - P(t, 2000, 600) });
        if (t >= 1600) s += badge(top('srv')[0], top('srv')[1] - 150, '受け取れるか分からない', C.red, { center: true, size: 14, op: P(t, 1600, 400) });
        if (t >= 3200) for (let i = 0; i < 3; i++) s += badge(330 + i * 170, 130, `${i + 1} 回目`, i === 1 ? C.purple : C.blue, { center: true, size: 14, op: P(t, 3200, 400) });
        return s; } },
    { kind: 'mech', short: 'SYN', title: '1 回目：SYN「つなぎたい」', cam: [0, 0, 1000, 600], layout: L2, dur: 6400,
      metrics: { st: 'SYN-SENT', pk: '1 個' },
      now: [[0, 'クライアントが SYN を作る'], [1600, 'クライアントは SYN-SENT になる'], [3200, 'SYN が線を通ってサーバーへ'], [4800, 'サーバーが SYN を受け取る']],
      paras: [p('クライアントは <b>SYN</b>（つなぎたい）の印を立てたパケットを作る。中に、<b>通し番号</b>の始まりを書く。通し番号は、送るデータに順に付ける番号。', 0), p('SYN を送り出し、返事を待つ状態になる。この状態を <b>SYN-SENT</b> という。', 1600), p('SYN は行きの線を通って、サーバーのポートへ向かう。右のシーケンス図では、左の縦の線から右へ矢印が伸びる。', 3200), p('サーバーが SYN を受け取る。', 4800)], deep: '<p>この絵では、通し番号の始まりを seq = 1000 とした（番号は例）。本物は接続ごとに決める大きな数（RFC 9293 3.4.1。2026-12-08 確認）。</p>', analogy: { text: '電話をかけて「もしもし」と呼びかけるのに当たる。', limit: '電話の呼びかけと違い、SYN は通し番号の始まりも一緒に運ぶ。' }, 
      callout: ['知っておくと便利', '通し番号の始まりは、本物では接続ごとに違う大きな数になる。前の接続で遅れて届いたパケットと、取り違えないため。'], 
      changes: [['+', 'SYN（seq = 1000）'], ['~', 'クライアント：CLOSED → SYN-SENT']],
      draw(t) { let s = stage({ hl: ['cli'] });
        if (t < 3200) s += lanes(null) + make(t, 'cli', 'SYN', C.blue);
        else s += exchange(t, [[3200, 'go', 'SYN', C.blue]]);
        s += stateAt('cli', t, [[0, 'CLOSED', C.gray], [1600, 'SYN-SENT', C.orange]]) + state('srv', 'LISTEN', C.gray);
        if (t >= 4800) s += badge(top('srv')[0], top('srv')[1] - 150, '✓ SYN を受けた', C.green, { center: true, size: 14, op: P(t, 4800, 400) });
        return s; } },
    { kind: 'mech', short: 'SYN-ACK', title: '2 回目：SYN-ACK「受け取った。こちらもつなぎたい」', cam: [0, 0, 1000, 600], layout: L2, dur: 7200,
      metrics: { pk: '2 個' },
      now: [[0, 'サーバーが SYN-ACK を作る'], [1600, 'サーバーは SYN-RECEIVED になる'], [3200, 'SYN-ACK がクライアントへ'], [4800, 'クライアントは ESTABLISHED に']],
      paras: [p('サーバーは SYN を受け取ると、<b>SYN-ACK</b> を作る。「受け取った」と「こちらもつなぎたい」を合わせたパケット。サーバー側の通し番号の始まりも書く。', 0), p('SYN-ACK を送り出し、最後の返事を待つ。この状態を <b>SYN-RECEIVED</b> という。', 1600), p('SYN-ACK が帰りの線を通って、クライアントへ向かう。', 3200), p('クライアントが受け取る。SYN-ACK は自分の SYN への返事なので、行きが届いたと分かる。それが届いたので、帰りも届くと分かる。だから、ここで <b>ESTABLISHED</b>（接続済み）になる。サーバーは帰りをまだ確かめていないので、後になる。', 4800)], deep: '<p>この絵の番号は seq = 5000・ack = 1001。SYN は番号を 1 つ使うので、次に欲しい番号は 1000 ＋ 1。ack は「次に欲しい番号」を言う書き方（RFC 9293 3.4。2026-12-08 確認）。</p>', analogy: { text: '相手が「はい、聞こえます。そちらは聞こえますか」と、答えと問いを一度に言うのに当たる。', limit: '電話と違い、答えと問いは同じパケットの印として並ぶ。' }, 
      callout: ['ポイント', 'SYN-ACK は、返事と呼びかけを 1 つにまとめた物。別々に送るより、やり取りが少なくて済む。'], 
      changes: [['+', 'SYN-ACK（seq = 5000・ack = 1001）'], ['~', 'サーバー：LISTEN → SYN-RECEIVED'], ['~', 'クライアント：SYN-SENT → ESTABLISHED']],
      draw(t) { let s = stage({ hl: ['srv'] });
        if (t < 3200) s += lanes(null) + make(t, 'srv', 'SYN-ACK', C.purple);
        else s += exchange(t, [[3200, 'back', 'SYN-ACK', C.purple]]);
        s += stateAt('cli', t, [[0, 'SYN-SENT', C.orange], [4800, 'ESTABLISHED', C.green]]);
        s += stateAt('srv', t, [[0, 'LISTEN', C.gray], [1600, 'SYN-RECEIVED', C.orange]]);
        if (t >= 1600 && t < 3200) s += badge(top('srv')[0], top('srv')[1] - 150, 'seq=5000 ack=1001', C.purple, { center: true, size: 14, mono: true, op: P(t, 1600, 400) });
        return s; } },
    { kind: 'mech', short: 'ACK', title: '3 回目：ACK で接続ができる', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { st: 'ESTABLISHED', pk: '3 個' },
      now: [[0, 'クライアントが ACK を作る'], [1600, 'ACK が線を通ってサーバーへ'], [3200, 'サーバーも ESTABLISHED になる']],
      paras: [p('クライアントは <b>ACK</b>（受け取った印）を作る。サーバーの通し番号の始まりを受け取った、という印。', 0), p('ACK が行きの線を通ってサーバーへ届く。サーバーも、自分の声が相手に届いたと分かる。', 1600), p('サーバーも <b>ESTABLISHED</b> になる。この 3 回を <b>3 ウェイ・ハンドシェイク</b>と呼ぶ。', 3200)], deep: '<p>この絵の ACK は seq = 1001・ack = 5001（サーバーの SYN の番号 5000 ＋ 1）。</p>', analogy: { text: 'こちらも「聞こえます」と答えて、やっと用件を話せるのに当たる。', limit: '電話と違い、途中の線は取っておかず、つながったと覚えているのは両端の機械だけ。' }, 
      callout: ['ポイント', '行きと帰りの両方が届くと確かめられた。クライアントは ACK を送ったら、すぐ頼みを送ってよい。'], 
      changes: [['+', 'ACK（ack = 5001）'], ['~', 'サーバー：SYN-RECEIVED → ESTABLISHED']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] });
        if (t < 1600) s += lanes(null) + make(t, 'cli', 'ACK', C.green);
        else s += exchange(t, [[1600, 'go', 'ACK', C.green]]);
        s += state('cli', 'ESTABLISHED', C.green) + stateAt('srv', t, [[0, 'SYN-RECEIVED', C.orange], [3200, 'ESTABLISHED', C.green]]);
        if (t >= 3200) s += badge(500, 560, '3 ウェイ・ハンドシェイク', C.green, { center: true, size: 14, op: P(t, 3200, 400) });
        return s; } },
    { kind: 'inside', short: '状態', title: '中身：両側の状態と、やっているのはカーネル', cam: [0, 0, 1000, 600], layout: L2, dur: 8000,
      now: [[0, 'サーバーは LISTEN で待つ'], [1600, 'SYN を受けて SYN-RECEIVED'], [3200, 'クライアントが先に ESTABLISHED'], [4800, 'ACK を受けてサーバーも'], [6400, 'curl の待ちは ESTABLISHED で終わる']],
      paras: [p('サーバーのプログラムは、ポートを開けて SYN を待つ。開けるとは、その番号で受け付けると OS に伝えること。この状態を <b>LISTEN</b> という。', 0), p('SYN を受けると SYN-ACK を返し、SYN-RECEIVED になる。', 1600), p('クライアントは SYN-ACK を受けた時に ESTABLISHED になる。サーバーより先。行きと帰りの両方を、この時に確かめ終えるため。', 3200), p('サーバーは最後の ACK を受けて ESTABLISHED。右のシーケンス図で、いまの話の矢印が濃くなる。', 4800), p('この 3 回は、アプリではなく <b>OS</b>（コンピュータの土台のソフト）がやる。やるのは、OS の中心の部分の<b>カーネル</b>。curl はカーネルに「つないで」と頼み、つながるまで待つ。curl の待ちは、クライアントが ESTABLISHED になった時に終わる。', 6400)], 
      callout: ['ポイント', 'アプリから見ると、このやり取りは「つながるまでの待ち時間」として見える。'], 
      changes: [['~', 'サーバー：LISTEN → SYN-RECEIVED → ESTABLISHED'], ['~', 'クライアント：SYN-SENT → ESTABLISHED'], ['+', 'curl の poll() はクライアントの ESTABLISHED で戻る']],
      deep: '<p>状態の名前と移り変わりは RFC 9293 3.3.2（2026-12-08 確認）。curl 8.5.0 は待たない形でつなぐ：connect() が EINPROGRESS で戻り、poll() で書ける時を待つ。書けるようになるのは、SYN-ACK を受けてクライアントが ESTABLISHED になった時（Linux の tcp_finish_connect() が待つ物を起こす）。</p>',
      draw(t) { let s = stage({ hl: ['srv'] }) + lanes(null);
        const st = [['LISTEN', 0], ['SYN-RECEIVED', 1600], ['ESTABLISHED', 4800]]; const x = top('srv')[0], y0 = 130;
        st.forEach(([n, a], i) => { const on = t >= a && (i === st.length - 1 || t < st[i + 1][1]); s += badge(x, y0 + i * 44, n, on ? (i === 2 ? C.green : C.orange) : C.gray, { center: true, size: 14, mono: true, op: t >= a ? 1 : .35 }); });
        const k = P(t, 1600, 1200) + P(t, 4800, 1200); s += `<circle cx="${x - 120}" cy="${y0 + k * 44}" r="7" style="fill:${C.orange};stroke:var(--ink);stroke-width:1.2"/>`;
        s += stateAt('cli', t, [[0, 'SYN-SENT', C.orange], [3200, 'ESTABLISHED', C.green]]);
        if (t >= 6400) s += badge(top('cli')[0], top('cli')[1] - 150, 'poll() が戻った所', C.blue, { center: true, size: 14, mono: true, op: P(t, 6400, 400) }) + pulse(...top('cli'), t, C.blue, 18, { iso: true });
        return s; } },
    { kind: 'mech', short: '頼みと答え', title: 'つながった後：頼み（GET）と答え', cam: [0, 0, 1000, 600], layout: L2, dur: 7200,
      metrics: { st: 'ESTABLISHED', pk: '7 個' },
      now: [[0, 'クライアントが GET を送る'], [1600, 'サーバーが ACK を返す'], [3200, 'サーバーがページを送る'], [4800, 'クライアントが ACK を返す']],
      paras: [p('接続ができたので、クライアントは <b>HTTP</b> の頼み「GET」（ページをください）を送る。', 0), p('サーバーは、受け取った印に ACK を返す。', 1600), p('サーバーは答えとページの中身を送る。答えの <b>200 OK</b> は「頼みどおりに返す」という印。', 3200), p('クライアントも、受け取った印に ACK を返す。データには通し番号が付くので、抜けや入れ替わりが分かる。', 4800)], deep: '<p>頼みの最初の行は GET / HTTP/1.1。答えの最初の行は HTTP/1.1 200 OK。どちらも curl 8.5.0 で記録した（2026-12-08 に確かめた）。</p>', analogy: { text: '電話がつながってから用件を話し、相手が「はい」と相づちを打つのに当たる。', limit: '電話の相づちと違い、ACK はどこまで受け取ったかを番号で言う。' }, 
      callout: ['知っておくと便利', '本物では、ACK をまとめて返したり、データと一緒に返したりすることも多い。ここでは 1 つずつ見せる。'], 
      changes: [['+', 'GET / と 200 OK'], ['+', 'それぞれに ACK']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[0, 'go', 'GET /', C.blue], [1600, 'back', 'ACK', C.green], [3200, 'back', '200 OK', C.purple], [4800, 'go', 'ACK', C.green]]);
        s += state('cli', 'ESTABLISHED', C.green) + state('srv', 'ESTABLISHED', C.green); return s; } },
    { kind: 'mech', short: '閉じる', title: '終わり：FIN で片方ずつ閉じる', cam: [0, 0, 1000, 600], layout: L2, dur: 18400,
      metrics: { st: 'CLOSED', pk: '11 個' },
      now: [[0, 'クライアントが閉じ始める'], [1600, 'FIN がサーバーへ向かう'], [3200, 'サーバーが FIN を受け取る'], [4800, 'サーバーが ACK を返す'], [6400, 'クライアントは相手の FIN を待つ'],
        [8000, 'サーバーも閉じる用意をする'], [9600, 'サーバーの FIN がクライアントへ'], [11200, 'クライアントは TIME-WAIT になる'], [12800, 'クライアントが最後の ACK を返す'], [14400, 'サーバーは CLOSED になる'], [16000, 'クライアントは待ってから CLOSED']],
      paras: [p('使い終わったら閉じる。クライアントは <b>FIN</b>（もう送る物は無い）を送る。', 0), p('FIN を受けたサーバーは、受け取った印に ACK を返す。', 3200), p('クライアントからサーバーへ送る道は閉じた。サーバーからクライアントへは、まだ送れる。', 6400), p('サーバーも送り終えたら FIN を送る。受けたクライアントは <b>TIME-WAIT</b>（しばらく待つ状態）になる。', 8000), p('クライアントが最後の ACK を返す。受けたサーバーは <b>CLOSED</b>（接続が無い）になる。', 12800), p('最後の ACK が途中で失われると、サーバーは FIN をもう一度送ってくる。クライアントは、それにもう一度 ACK を返せるよう、しばらく待つ。それから CLOSED になる。', 16000)], analogy: { text: '電話を切る時に「では失礼します」「はい、失礼します」と、両方が言ってから切るのに当たる。', limit: '電話と違い、片方が閉じても、もう片方はまだ送れる。' }, 
      callout: ['ポイント', '閉じる時は、向きごとに FIN と ACK を送る。サーバーに送る物が無ければ、ACK と FIN を 1 つにまとめることも多い。'], 
      changes: [['+', 'FIN と ACK を 2 組'], ['~', 'クライアント：FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT → CLOSED'], ['~', 'サーバー：CLOSE-WAIT → LAST-ACK → CLOSED']],
      deep: '<p>途中の状態の名前は、送った側が FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT → CLOSED、受けた側が CLOSE-WAIT → LAST-ACK → CLOSED と移る（RFC 9293 3.3.2・3.6。2026-12-08 に確かめた）。Linux は TIME-WAIT のまま 60 秒待つ（include/net/tcp.h の TCP_TIMEWAIT_LEN）。</p>', 
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[1600, 'go', 'FIN', C.orange], [4800, 'back', 'ACK', C.green], [9600, 'back', 'FIN', C.orange], [12800, 'go', 'ACK', C.green]]);
        s += stateAt('cli', t, [[-1, 'ESTABLISHED', C.green], [400, 'FIN-WAIT-1', C.orange], [6400, 'FIN-WAIT-2', C.orange], [11200, 'TIME-WAIT', C.orange], [16000, 'CLOSED', C.gray]]);
        s += stateAt('srv', t, [[-1, 'ESTABLISHED', C.green], [3200, 'CLOSE-WAIT', C.orange], [8000, 'LAST-ACK', C.orange], [14400, 'CLOSED', C.gray]]);
        if (t >= 16000) s += clock(top('cli')[0] + 110, top('cli')[1] - 160, 'しばらく待つ', C.orange);
        return s; } },
    { kind: 'fail', short: 'RST', title: '失敗：待っていないポートには RST で断られる', cam: [0, 0, 1000, 600], layout: L2, dur: 5600,
      metrics: { st: 'CLOSED', pk: '2 個' },
      now: [[0, '8081 番へ SYN を送る'], [1600, '待つ物が無いので RST が返る'], [3600, 'curl は「つながらない」と言う']],
      paras: [p('住所の後ろには、ポートの番号も付けられる。その番号を打ち間違えた。クライアントは、誰も待っていないポートへ SYN を送る。', 0), p('そのポートでは、どのプログラムも待っていない。サーバーのカーネルは <b>RST</b>（受けられない）を返す。SYN を送ってから、行って帰る時間（1 往復）ほどで届く。', 1600), p('curl はすぐにあきらめて、「つながらない」というエラーを出す。', 3600)], deep: '<p>打ったのは <code>curl http://192.0.2.80:8081/</code>。出る行は <code>curl: (7) Failed to connect to 192.0.2.80 port 8081 after 0 ms: Couldn\'t connect to server</code>（curl 8.5.0。2026-12-08 確認）。after の後は待った時間。同じ機械の中の網で記録したので 0 ms で、RTT 30 ms の網なら約 30 ms。宛先は例に使ってよい住所 192.0.2.80 に置き換えた。</p>', 
      callout: ['次の一手', '「Couldn\'t connect」（つなげない）がすぐ出たら、そのポートで待つ物がいない。番号の打ち間違いか、サーバーのプログラムが止まっているか。両方を確かめる。'],
      changes: [['+', 'SYN（8081 番へ）'], ['+', 'RST']],
      draw(t) { let s = stage({ hl: ['srv'] }) + exchange(t, [[0, 'go', 'SYN :8081', C.blue], [1600, 'back', 'RST', C.red]]);
        s += state('srv', '8081 番：待つ物なし', C.red, Math.max(.35, P(t, 1200, 300))) + stateAt('cli', t, [[0, 'SYN-SENT', C.orange], [3600, 'CLOSED', C.red]]);
        if (t >= 3600) s += cross(top('cli')[0] + 90, top('cli')[1] - 40, 12, C.red) + badge(500, 560, 'Couldn\'t connect', C.red, { center: true, size: 14, mono: true, op: P(t, 3600, 400) });
        return s; } },
    { kind: 'fail', short: '返事が無い', title: '失敗：SYN が途中で捨てられると、送り直して待つ', cam: [0, 0, 1000, 600], layout: L2, dur: 8800,
      metrics: { st: 'SYN-SENT', pk: '2 個' },
      now: [[0, 'クライアントが SYN を送る'], [1600, '途中で SYN が捨てられる'], [4000, '待ってから SYN を送り直す'], [5600, 'また捨てられ、返事が無い'], [7200, 'クライアントはまだ待つ']],
      paras: [p('サーバーの手前に<b>ファイアウォール</b>がある。決まりに合わないパケットを捨てる関所だ。これが SYN を黙って捨てる設定になっていた。クライアントは SYN を送る。', 0), p('SYN は途中で捨てられる。RST も返らない。', 1600), p('クライアントのカーネルは、少し待ってから SYN を<b>送り直す</b>。送り直すたびに、次に待つ時間はおよそ倍になる。', 4000), p('送り直した SYN も捨てられる。', 5600), p('何度か送り直しても返事が無ければ、あきらめる。RST の時と違って、しばらく待たされる。', 7200)], 
      callout: ['次の一手', 'すぐ断られる（RST）なら、待つプログラムがいない（ポート違いか、止まっている）。長く待たされるなら、途中で SYN が捨てられているか、相手まで届く道が無い。'],
      changes: [['+', 'SYN の送り直し'], ['~', 'クライアントは SYN-SENT のまま待つ']],
      deep: '<p>送り直す回数は <code>net.ipv4.tcp_syn_retries</code>（既定 6）。待ちは <code>net.ipv4.tcp_syn_linear_timeouts</code>（既定 4）の回数だけ約 1 秒のまま延びず、その後は倍になる：1, 1, 1, 1, 1, 2, 4… 秒（docs.kernel.org の ip-sysctl の説明。2026-12-08 確認。この設定は Linux 6.5 から（コミット ccce324d、2023-05）。それより古い Linux では最初から倍に延びる）。同じ網の中で相手の電源が切れている時は、宛先の機械が見つからず「No route to host」で早く終わることもある。</p>',
      draw(t) { let s = stage({ hl: ['cli'] }); const lost = (a) => { if (t < a) return ''; const q = along(GO(), .55 * P(t, a, 1200)); const fall = P(t, a + 1600, 1200); return tok([q[0], q[1] + 60 * fall], 'SYN', C.blue, { w: 40, size: 14, op: 1 - fall }) + (t >= a + 1600 ? cross(q[0] + 30, q[1] - 30, 9, C.red, { op: 1 - P(t, a + 2800, 400) }) : ''); };
        const act = (t < 1200 || (t >= 4000 && t < 5200)) ? 'go' : null; s += lanes(act) + lost(0) + lost(4000);
        // クライアントは返事を待ち続ける（輪が広がり続ける）
        s += state('srv', '80 番：待っている', C.green) + state('cli', 'SYN-SENT', C.orange) + pulse(...top('cli'), t, C.orange, 18, { iso: true });
        if (t >= 7200) s += clock(top('cli')[0] + 110, top('cli')[1] - 160, 'まだ待つ', C.orange) + badge(500, 560, '返事が無い：送り直して待つ', C.orange, { center: true, size: 14, op: P(t, 7200, 400) });
        return s; } },
    { kind: 'cost', short: '1 往復', title: '代償：つなぐだけで 1 往復かかる', cam: [0, 0, 1000, 600], layout: L2, dur: 8000,
      metrics: { rtt: '30 ms' },
      now: [[0, 'SYN を送る'], [1600, 'SYN-ACK が返り、1 往復'], [3200, 'やっと頼みを送れる'], [4800, '答えが返る'], [6400, '答えが届くのは 2 往復の後']],
      paras: [p('SYN を送ってから SYN-ACK が返るまでが 1 往復。この時間を <b>RTT</b> という。', 0), p('頼み（GET）は、その後にやっと送れる。', 3200), p('答えが届くのは、つなぐ 1 往復と、頼んで答える 1 往復の後。遠いサーバーほど、待ちは長い。', 6400)], deep: '<p>RTT が 30 ms なら、答えが届くのは早くても 60 ms 後。遠いサーバー（RTT 200 ms）なら 400 ms（計算：2 × RTT。サーバーの処理の時間は 0 とした）。</p>', 
      callout: ['解決', '一度作った接続を閉じずに（FIN を送らずに）、次の頼みも同じ接続で送る。これを<b>使い回す</b>という。2 回目からはつなぐ 1 往復が要らない。'],
      changes: [['+', 'つなぐ 1 往復 ＋ 頼む 1 往復']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + lanes(null); const x0 = 230, y = 150, w = 540;
        s += R(x0, y - 16, w, 32, { fill: 'var(--pn)', stroke: 'var(--ln)', r: 10 });
        s += R(x0, y - 16, w / 4 * (P(t, 0, 1200) + P(t, 1600, 1200)), 32, { fill: face(C.orange, 45), stroke: C.orange, r: 10 }) + T(x0 + w / 4, y + 5, 'つなぐ 30 ms', { a: 'middle', size: 14, w: 800, op: P(t, 600, 400) });
        if (t >= 3200) s += R(x0 + w / 2, y - 16, w / 4 * (P(t, 3200, 1200) + P(t, 4800, 1200)), 32, { fill: face(C.blue, 45), stroke: C.blue, r: 10 }) + T(x0 + w * .75, y + 5, '頼んで答える 30 ms', { a: 'middle', size: 14, w: 800, op: P(t, 3800, 400) });
        if (t >= 6400) s += badge(x0 + w, y + 50, '合計 60 ms', C.red, { center: true, size: 14, mono: true, op: P(t, 6400, 400) });
        return s; } },
    { kind: 'ops', short: 'curl -v', title: '実際には：curl -v の行と図を結ぶ', cam: [0, 0, 1000, 600], layout: { cli: [160, 440, 0.85], srv: [790, 440, 0.9] }, dur: 7200,
      metrics: { st: 'ESTABLISHED', pk: '7 個' },
      now: [[0, 'Trying は SYN を送った所'], [1600, 'Connected は ACK を送った所'], [3200, '> の行は送った頼み'], [4800, '< の行は届いた答え']],
      paras: [p('端末で curl に <b>-v</b> を付けて打つと、やり取りの様子が出る。「Trying」の行は SYN を送った所。', 0), p('「Connected to」の行は、クライアントが ESTABLISHED になった所。SYN-ACK を受けて、3 回目の ACK を送った時。', 1600), p('「&gt;」で始まる行は、送った頼み。', 3200), p('「&lt;」で始まる行は、届いた答え。どちらも、できた接続の上を流れる。', 4800)], deep: '<p>打ったのは <code>curl -v http://192.0.2.80/</code>（curl 8.5.0）。出る行は <code>* Trying 192.0.2.80:80...</code> と <code>* Connected to 192.0.2.80 (192.0.2.80) port 80</code>、続いて <code>&gt; GET / HTTP/1.1</code> と <code>&lt; HTTP/1.1 200 OK</code>（2026-12-08 確認）。</p>', 
      callout: ['目安', 'Trying の後で長く止まるなら、SYN に返事が無い。すぐ Couldn\'t connect なら、RST で断られた（待つプログラムがいない）。'],
      changes: [['+', 'curl -v の行と、SYN・3 回・頼み・答えの対応']],
      // 板の大きさは画面の px で決まる（card は UIK 倍）。板を上の真ん中に置き、行の左端からクライアント、右端からサーバーへ線を引く
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }); const k = UIK, W = 372, LH = 22, w = W * k, x0 = 500 - w / 2, y0 = 85;
        const lines = [['$ curl -v http://192.0.2.80/', '#7fd1a8'], '*   Trying 192.0.2.80:80...', '* Connected to 192.0.2.80 (192.0.2.80) port 80', '> GET / HTTP/1.1', '< HTTP/1.1 200 OK'];
        s += card(x0, y0, lines, { dark: true, w: W, lh: LH, size: 13, op: P(t, 0, 400) });
        const rowY = (row) => y0 + 9 * k + (row + 1) * LH * k - 9 * k;
        const maps = [[1, 'cli', 0, C.blue], [2, 'cli', 1600, C.green], [3, 'cli', 3200, C.blue], [4, 'srv', 4800, C.purple]];
        maps.forEach(([row, id, a, c], i) => { const kk = P(t, a, 1200); if (kk > 0) { const left = id === 'cli'; const pt = [left ? x0 - 4 * k : x0 + w + 4 * k, rowY(row)]; const tg0 = top(id, 12), tg = [tg0[0] + (i < 2 ? -12 : 12) * k, tg0[1]]; s += line(partial([pt, [tg[0], pt[1]], tg], kk), { c, w: 2.2, dash: '6 4' }); } });
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：3 回でつなぎ、送り、FIN と ACK で閉じる', cam: [0, 0, 1000, 600], layout: L2, dur: 13200,
      now: [[0, 'つなぐ：SYN を送る'], [1600, 'つなぐ：SYN-ACK が返る'], [3200, 'つなぐ：ACK を送る'], [4800, '送る：頼み（GET）'], [6400, '受けた側は ACK を返す'],
        [8000, '送る：答え（ページ）'], [9600, '閉じる：FIN を送る'], [11200, '閉じる：相手は ACK を返す']],
      paras: [p('<b>つなぐ</b>：SYN → SYN-ACK → ACK の 3 回で、行きと帰りの両方が届くと確かめる。通し番号も合わせる。', 0), p('<b>送る</b>：頼みと答えには通し番号が付き、受け取った側は ACK を返す。', 4800), p('<b>閉じる</b>：FIN と ACK で片方ずつ閉じる。待っていないポートは RST で断る。SYN が捨てられると、送り直して待つ。', 9600)], 
      callout: ['教えるとき', 'よくある誤解は「ページのアドレスを開くと、すぐ頼みが届く」。正しくは「まずつないで、その後で頼む」。遅さの 1 往復分はここにある。'], 
      changes: [['+', 'つなぐ・送る・閉じる']],
      draw(t) { let s = stage({ hl: ['cli', 'srv'] }) + exchange(t, [[0, 'go', 'SYN', C.blue], [1600, 'back', 'SYN-ACK', C.purple], [3200, 'go', 'ACK', C.green], [4800, 'go', 'GET /', C.blue], [6400, 'back', 'ACK', C.green],
          [8000, 'back', '200 OK', C.purple], [9600, 'go', 'FIN', C.orange], [11200, 'back', 'ACK', C.green]]);
        const ph = stAt(t, [[0, 'つなぐ', C.blue], [4800, '送る', C.green], [9600, '閉じる', C.orange]]);
        s += badge(500, 560, ph[1], ph[2], { center: true, size: 14, op: ph[0] > 0 ? P(t, ph[0], 300) : 1 }); return s; } }
  ];
  withNow(steps);
  // ---- シーケンス図（23.4）：図の荷物と同じ時刻・同じ色 ----
  const LN = [['クライアント', C.blue], ['サーバー', C.purple]];
  const m = (step, at, from, label, c, d, o = {}) => ({ step, at, from: from === 'c' ? 'クライアント' : 'サーバー', to: from === 'c' ? 'サーバー' : 'クライアント', label, c, d, ...o });
  // step は言葉をそろえるステップ（0）を足した後の番号
  const seq = { lanes: LN, msgs: [
    m(1, 0, 'c', '頼み？', C.blue, 'いきなり送った頼み。相手が受け取れるかは分からない（実際には送らない）', { lost: true, only: true }),
    m(2, 3200, 'c', 'SYN', C.blue, 'SYN：seq = 1000。つなぎたい。通し番号は 1000 から'),
    m(3, 3200, 's', 'SYN-ACK', C.purple, 'SYN-ACK：seq = 5000・ack = 1001。1000 番まで受け取った。こちらは 5000 から'),
    m(4, 1600, 'c', 'ACK', C.green, 'ACK：ack = 5001。5000 番まで受け取った。ここで接続ができる'),
    m(6, 0, 'c', 'GET /', C.blue, 'GET /：ページをください（HTTP の頼み）'),
    m(6, 1600, 's', 'ACK', C.green, 'ACK：頼みを受け取った'),
    m(6, 3200, 's', '200 OK', C.purple, '200 OK：ページを送る'),
    m(6, 4800, 'c', 'ACK', C.green, 'ACK：ページを受け取った'),
    m(7, 1600, 'c', 'FIN', C.orange, 'FIN：こちらから送る物はもう無い'),
    m(7, 4800, 's', 'ACK', C.green, 'ACK：FIN を受け取った'),
    m(7, 9600, 's', 'FIN', C.orange, 'FIN：サーバーも送り終えた'),
    m(7, 12800, 'c', 'ACK', C.green, 'ACK：FIN を受け取った。閉じる'),
    m(8, 0, 'c', 'SYN :8081', C.blue, '8081 番へ SYN：つなぎたい', { only: true }),
    m(8, 1600, 's', 'RST', C.red, 'RST：8081 番では誰も待っていない。受けられない', { only: true }),
    m(9, 0, 'c', 'SYN', C.blue, 'SYN：途中で捨てられ、サーバーに届かない', { lost: true, only: true }),
    m(9, 4000, 'c', 'SYN（再送）', C.blue, '送り直した SYN：これも途中で捨てられる', { lost: true, only: true })
  ],
  // いまのステップに矢印が無い時、前の矢印を指す（まとめ・状態・代償・実際には）
  marks: [
    { step: 5, at: 1600, msg: 1, still: true }, { step: 5, at: 3200, msg: 2, still: true }, { step: 5, at: 4800, msg: 3, still: true }, { step: 5, at: 6400, msg: 2, still: true },
    { step: 10, at: 0, msg: 1 }, { step: 10, at: 1600, msg: 2 }, { step: 10, at: 3200, msg: 4 }, { step: 10, at: 4800, msg: 6 },
    { step: 11, at: 0, msg: 1 }, { step: 11, at: 1600, msg: 3 }, { step: 11, at: 3200, msg: 4 }, { step: 11, at: 4800, msg: 6 },
    { step: 12, at: 0, msg: 1 }, { step: 12, at: 1600, msg: 2 }, { step: 12, at: 3200, msg: 3 }, { step: 12, at: 4800, msg: 4 }, { step: 12, at: 6400, msg: 5 },
    { step: 12, at: 8000, msg: 6 }, { step: 12, at: 9600, msg: 8 }, { step: 12, at: 11200, msg: 9 }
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
    port: { t: 'ポート', m: ['ポート'], d: '1 台のコンピュータの中で、どのプログラム宛てかを見分ける番号。http:// は 80 番、https:// は 443 番。' },
    tcp: { t: 'TCP', m: ['TCP'], d: 'データを漏れなく、順番どおりに届けるための通信の決まり。届いたかを確かめながら送る。' },
    http: { t: 'HTTP', m: ['HTTP', 'http://'], d: 'Web のページを頼んで受け取る時の決まり。TCP の接続を使って話す。' },
    packet: { t: 'パケット', m: ['パケット'], d: '線の上を流れる、小分けにしたデータの 1 つ。先頭に宛先や番号が書いてある。' },
    conn: { t: '接続', m: ['接続'], d: '2 台が、お互いに届くと確かめ合い、それを両側で覚えている状態。途中の道を取っておくわけではない。' },
    seqd: { t: 'シーケンス図', m: ['シーケンス図'], d: '登場する物を縦の線、やり取りを横の矢印で描き、上から下へ時間が進む図。' },
    syn: { t: 'SYN', m: ['SYN'], d: '「つなぎたい」という印。接続を始める側が、最初のパケットに立てる。' },
    seqno: { t: '通し番号（seq）', m: ['通し番号', 'seq ='], d: '送るデータに、先頭から順に付ける番号。受け手は、並べ直しと抜けの確かめに使う。' },
    synsent: { t: 'SYN-SENT', m: ['SYN-SENT'], d: 'SYN を送って、返事を待っている状態。' },
    synack: { t: 'SYN-ACK', m: ['SYN-ACK'], d: 'SYN への返事。「受け取った」と「こちらもつなぎたい」を 1 つにし、サーバー側の通し番号の始まりも運ぶ。' },
    synrcv: { t: 'SYN-RECEIVED', m: ['SYN-RECEIVED'], d: 'SYN を受けて返事を送り、最後の知らせを待っている状態。' },
    ackmsg: { t: 'ACK', m: ['ACK', 'ack ='], d: '受け手が「この番号の前までは受け取った」と返す知らせ。' },
    estab: { t: 'ESTABLISHED', m: ['ESTABLISHED'], d: '接続ができて、データを送り合える状態。' },
    hs: { t: '3 ウェイ・ハンドシェイク', m: ['3 ウェイ・ハンドシェイク'], d: 'SYN・SYN-ACK・ACK の 3 回のやり取りで接続を作る手順。' },
    listen: { t: 'LISTEN', m: ['LISTEN'], d: 'サーバーがポートを開けて、SYN が来るのを待っている状態。' },
    kernel: { t: 'カーネル', m: ['カーネル'], d: 'OS の中心の部分。ネットワークの部品を動かし、アプリに頼まれた仕事を代わりにする。' },
    connect: { t: 'connect()', m: ['connect()'], d: 'アプリがカーネルに「この相手とつないで」と頼む関数。普通は 3 回が終わるまで待つが、curl の待たない形ではすぐ戻り poll() で待つ。' },
    get: { t: 'GET', m: ['GET'], d: 'HTTP で「このページをください」と頼む時の言い方。' },
    fin: { t: 'FIN', m: ['FIN'], d: '「こちらから送るデータはもう無い」という印。閉じる側が立てる。' },
    rst: { t: 'RST', m: ['RST'], d: '「その接続は受けられない」と断るパケット。待つプログラムの無いポートに SYN が来ると返る。' },
    retry: { t: '送り直し', m: ['送り直'], d: '返事が来ない時に、同じパケットをもう一度送ること。' },
    rtt: { t: 'RTT', m: ['RTT'], d: 'パケットを送ってから、その返事が戻るまでの時間（往復の時間）。' },
    ms: { t: 'ms', m: ['ms'], d: 'ミリ秒。1,000 分の 1 秒。' },
    reuse: { t: '使い回し', m: ['使い回'], d: '一度作った接続を閉じずに、次の頼みにも使うこと。つなぐやり取りを省ける。' },
    verbose: { t: '-v', m: ['-v'], d: 'curl に、やり取りの途中の様子も表示させる指定。' },
    closed: { t: 'CLOSED', m: ['CLOSED'], d: '接続が無い状態。つなぐ前と、閉じ終えた後。' },
    ok200: { t: '200 OK', m: ['200 OK'], d: 'HTTP の答えの印の 1 つ。「頼みどおりに返す」の意味。' },
    os: { t: 'OS', m: ['OS'], d: 'コンピュータの土台のソフト。Linux や Windows など、アプリの頼みを受けて機械を動かす。' },
    app: { t: 'アプリ', m: ['アプリ'], d: '人が使う目的のために動くプログラム。' },
    fw1: { t: 'FIN-WAIT-1', m: ['FIN-WAIT-1'], d: 'FIN を送って、その ACK を待っている状態。' },
    fw2: { t: 'FIN-WAIT-2', m: ['FIN-WAIT-2'], d: '自分の FIN に ACK が来て、相手の FIN を待っている状態。' },
    cw: { t: 'CLOSE-WAIT', m: ['CLOSE-WAIT'], d: '相手の FIN を受けた。自分のアプリが閉じるのを待っている状態。' },
    la: { t: 'LAST-ACK', m: ['LAST-ACK'], d: '自分も FIN を送り、最後の ACK を待っている状態。' },
    tw: { t: 'TIME-WAIT', m: ['TIME-WAIT'], d: '相手の FIN に最後の ACK を返し、しばらく待つ状態。ACK が失われ、相手が FIN をもう一度送った時に答えるため。' },
    fwall: { t: 'ファイアウォール', m: ['ファイアウォール'], d: '決まりに合わないパケットを通さずに捨てる、網の関所。' },
    poll: { t: 'poll()', m: ['poll()'], d: 'アプリがカーネルに「この接続で何か起きるまで待たせて」と頼む関数。' }
  };
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', cam: [0, 0, 1000, 600], dur: 7200, layout: { cli: [200, 430, 1.15], srv: [780, 430, 1.25] },
    metrics: { st: 'CLOSED', rtt: '30 ms', pk: '0 個' },
    terms: ['app', 'browser', 'client', 'server', 'net', 'terminal', 'command', 'curl', 'ip', 'port', 'tcp', 'http', 'packet', 'conn', 'seqd'],
    now: [[0, 'curl は取ってくるコマンド'], [1600, 'http:// はやり取りの決まり'], [3200, '192.0.2.80 は相手の住所'], [4800, '/ は欲しいページ']],
    paras: [p('図の上の黒い札は、端末で打つ<b>コマンド</b>の形。ブラウザも中で同じことをするので、この形で接続の始まりを見る。左から順に、部分ごとに見る。', 0), p('<b>クライアント</b>は頼む側のコンピュータ。<b>サーバー</b>は頼まれて答える側のコンピュータ。どちらも<b>ネットワーク</b>でつながっている。', 1600), p('黒い札の数字の並びは、サーバーの <b>IP アドレス</b>。どの機械かを見分ける番号。', 3200), p('<b>TCP</b> では、データを送る前に、3 回の<b>パケット</b>のやり取りで<b>接続</b>を作る。図の右の<b>シーケンス図</b>は、そのやり取りを上から下へ時間の順に描く。', 4800)], deep: '<p>例の住所 192.0.2.80 は、説明に使ってよいと決められた範囲 192.0.2.0/24 の 1 つ（RFC 5737。2026-12-08 確認）。</p>', 
    callout: ['たとえると', '電話では、用件の前に「聞こえますか」「聞こえます。そちらは？」「聞こえます」と確かめる。確かめてから用件（データ）を話す。'], 
    changes: [['+', '登場する 2 台：クライアントとサーバー']],
    draw(t) { let s = stage({ hl: t >= 1600 && t < 3200 ? ['cli', 'srv'] : t >= 3200 && t < 4800 ? ['srv'] : ['cli'] }) + lanes(null);
      // 上の端の「いま：」の行（画面の上で 10〜40px）の下に置く
      s += anatomyFit(500, 74 + 36 * UIK, [['curl ', '#7fb2ff', '取ってくるコマンド'], ['http://', '#f5b46b', 'やり取りの決まり'], ['192.0.2.80', '#c3a6f5', '相手の住所（IP アドレス）'], ['/', '#8fd6a8', '欲しいページ']], t, { center: true, step: 1600, rows: [0, 1, 0, 1] });
      return s; } };
  steps.unshift(INTRO);
  withNow([INTRO]);
  LESSONS.push({ terms: TERMS, termAlias: { cli: 'client', srv: 'server' }, id: 'net-005', bridge: [{ id: 'net-003', t: '経路を選ぶ', lines: ['前のレッスンで、パケットが道すじ（経路）をたどって相手に届くのを見た。', 'ここでは、届いたかを両側でどう確かめるかを見る。'] }], tab: 'TCP（接続）', color: C.blue, kick: 'ネットワーク ・ 段 1（はじめの一歩）・ 見せ方：やり取りとシーケンス図', title: 'TCP で接続する', goal: '3 回のやり取りで TCP の接続ができる流れを、図とシーケンス図で並べて言える',
    metrics: [{ k: 'st', label: '接続' }, { k: 'rtt', label: 'RTT' }, { k: 'pk', label: 'パケット' }],
    legend: [['頼み・SYN', C.blue], ['サーバーから', C.purple], ['ACK', C.green], ['FIN', C.orange], ['断る・失敗', C.red]], scene: true, steps, seq, lab, tr, quiz, drawQuiz, quizCam: [0, 0, 1000, 600], quizLayout: L2, note: 'SYN → SYN-ACK → ACK の 3 回でつないでから頼む。待っていないポートは RST' });
})();
