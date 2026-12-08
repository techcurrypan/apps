// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= net-101：TCP の送信と ACK（カーネルの中）—— 見せ方の型：stack。試作 learn11 の tcp.js を写して始めた（learn-standard.md 22.3） =================
(() => {
  // 物の種類と名前。置き場所はステップごとの layout で決める（画面 1000 × 600 に、関わる物だけを大きく）
  const OB = {
    app: { k: 'laptop', c: C.blue, f: 'send(fd, buf, 65536)', s: 'アプリ（ユーザー空間）' },
    smsg: { k: 'func', c: C.blue, f: 'tcp_sendmsg_locked()', s: '送るデータを skb に写す', g: 'ƒ' },
    wq: { k: 'queue', c: C.teal, f: 'sk_write_queue', s: '送信キュー（まだ送っていない）' },
    ack: { k: 'func', c: C.orange, f: 'tcp_ack()', s: 'ACK を受けて片付ける', g: '✓' },
    xmit: { k: 'func', c: C.blue, f: 'tcp_write_xmit()', s: '送るか待つかを決める', g: '?' },
    tx: { k: 'func', c: C.blue, f: 'tcp_transmit_skb()', s: 'clone してヘッダを付ける', g: 'ƒ' },
    rtx: { k: 'queue', c: C.teal, f: 'tcp_rtx_queue', s: '再送キュー（ACK 待ち）' },
    ipq: { k: 'func', c: C.gray, f: 'ip_queue_xmit()', s: 'IP ヘッダ・経路', g: 'IP' },
    fq: { k: 'queue', c: C.teal, f: 'qdisc: fq', s: '送る時刻まで待つ', clock: true },
    gro: { k: 'func', c: C.orange, f: 'napi_gro_receive()', s: 'NAPI・GRO（softirq）', g: '⇉' },
    ring: { k: 'ring', c: C.gray, f: 'ndo_start_xmit()', s: 'ドライバの送信リング' },
    nic: { k: 'nic', c: C.purple, f: 'NIC（TSO）', s: 'MSS ごとに割って送る' },
    irq: { k: 'func', c: C.red, f: 'RX 割り込み', s: 'NIC → CPU（hardirq）', g: '⚡' },
    rapp: { k: 'laptop', c: C.blue, f: 'recv()', s: '受け手のアプリ' },
    rtcp: { k: 'func', c: C.orange, f: 'tcp_rcv_established()', s: '並びを確かめ ACK を返す', g: 'ƒ' },
    rgro: { k: 'func', c: C.orange, f: 'napi_gro_receive()', s: '受け手：2 枚を 1 つに', g: '⇉' },
    rnic: { k: 'nic', c: C.purple, f: '受け手の NIC', s: 'パケットを受ける' }
  };
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const top = (id, up = 14) => { const o = at(id); return o ? objTop(o, up) : [500, 300]; }, ctr = top;
  const slot = (id, i) => { const o = at(id); return o ? localProj(o.x, o.y, o.s)(-78 + i * 52, 0, objH(o) + 10) : [500, 300]; };
  const edge = (id, dir) => { const o = at(id); const [fw, fd] = objFoot(o); return [o.x + dir[0] * (fw + fd) * .5 * ISO.ax * o.s * .9, o.y + dir[1] * (fw + fd) * .5 * ISO.ay * o.s * .9]; };
  const wire = (a = 'nic', b = 'rnic') => { const A = at(a), B = at(b); if (!A || !B) return [[0, 0], [0, 0]]; const y = Math.max(A.y, B.y) + 70; return [[A.x + 40, A.y + 30], [A.x + 40, y], [B.x - 40, y], [B.x - 40, B.y + 30]]; };
  function stage(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => { const q = scnPos(id); return q && q.op > .01; });
    for (const [a, b, kind] of o.links || []) { const A = at(a), B = at(b); if (!A || !B) continue; const op = Math.min(A.op, B.op); const dx = B.x - A.x, dy = B.y - A.y, Ln = Math.hypot(dx, dy) || 1;
      const ra = (objFoot(A)[0] + objFoot(A)[1]) * .36 * A.s, rb = (objFoot(B)[0] + objFoot(B)[1]) * .36 * B.s;
      s += line([[A.x + dx / Ln * ra, A.y + dy / Ln * ra * .6], [B.x - dx / Ln * rb, B.y - dy / Ln * rb * .6]], { c: kind === 'ack' ? C.green : 'var(--ink)', w: 1.8, op: op * .85, dash: kind === 'ack' ? '7 5' : undefined, both: kind === 'both', flow: !!o.act && (o.act === a + '>' + b || o.act === b + '>' + a), flowC: kind === 'ack' ? C.green : C.blue }); }
    s += o.floor || '';
    ids.sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id); s += drawObj(q, { op: q.op, hl: (o.hl || []).includes(id) }); }
    s += o.under || '';
    // 図が狭い時（シーケンス図と並べた 1280 × 720 など。UIK が 1.7 を超える）は、説明の札（2 段目）を強調している物だけに出す
    for (const id of ids) { const q = at(id); const nm = (o.names || {})[id]; if (q.op > .3) s += objLabel(nm ? { ...q, f: nm[0], sub: nm[1] } : q, { sub: !(o.nosub || []).includes(id) && (UIK < 1.7 || (o.hl || []).includes(id)), op: q.op, term: nm ? ({ smsg: 'kernel', rapp: 'recv' })[id] || id : id }); }
    return s; }
  const skb = (p, lab, c = C.blue, o = {}) => tok(p, lab, c, o);
  const pk = (p, c = C.blue, o = {}) => pkt(p, c, o);
  const cwl = (n, c, p) => badge(p[0], p[1], `cwnd ${n} MSS`, c, { center: true, size: 14, mono: true });
  const ctxBreak = (p, op = 1) => badge(p[0], p[1], '⚡ ここで実行の文脈が変わる', C.red, { center: true, op, size: 13 });
  const p = (h, at) => ({ h, at });
  const MSS = 1448;
  // いま荷物が通る線（learn-standard.md 23.2）：[[始まり, 終わり, 'a>b'], …] から時刻 t の物。点を流すのはこの線だけ
  const actAt = (t, xs) => { for (const [a, b, k] of xs) if (t >= a && t < b) return k; return ''; };
  const steps = [
    { kind: 'problem', short: '問題', title: 'send() はすぐ戻るのに、届くのは後', cam: [0, 0, 1000, 600], layout: { app: [190, 300], wq: [440, 420], nic: [680, 300], rapp: [880, 420] }, links: [['app', 'wq'], ['wq', 'nic']], dur: 7200,
      metrics: { cwnd: '10 MSS', wq: '0 B', flight: '0 B', rtx: '0 回', rtt: '30 ms' },
      now: [[0, 'アプリが send() で 64 KB を渡す'], [1600, 'send() は 40 µs で戻る'], [3200, 'データはキューから NIC へ進む'], [4800, '相手に届くのは約 75 ms 後']],
      paras: [p('アプリが <code>send()</code> で <span class="n">64 KB</span> を渡すと、関数は約 <span class="n">40 µs</span> で戻る。でも相手の <code>recv()</code> に全部が届くのは、RTT <span class="n">30 ms</span> の道で約 <span class="n">75 ms</span> 後になる（送れる量が少しずつ増える途中なので、3 往復目まで要る）。', 0),
        p('その間、データは<b>カーネルの中の 4 つの置き場</b>（送信キュー・再送キュー・qdisc・NIC のリング）を渡り歩き、<b>ACK</b> が返るたびに次が送られる。', 3200),
        p('このレッスンでは、1 つの <code>send()</code> を、関数とキューの単位で、線の向こうの ACK まで追う。', 4800)],
      callout: ['ポイント', '「送った」は「キューに入れた」の意味でしかない。遅さの原因は、どのキューで待っているかで分かる。'],
      changes: [['+', 'アプリが send(64 KB) を呼ぶ'], ['~', 'send() は 40 µs で戻る']],
      deep: '<p>Linux v6.12 の道筋：<code>send()</code> → <code>__sys_sendto()</code> → <code>tcp_sendmsg()</code>（ソケットを掴む）→ <code>tcp_sendmsg_locked()</code>。戻るのは skb に写し終えた時で、相手に届いた時ではない（<code>net/ipv4/tcp.c</code>）。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['app'], act: actAt(t, [[0, 1200, 'app>wq'], [3200, 4400, 'wq>nic']]) });
        const W2 = [top('nic'), [top('nic')[0] + 120, top('nic')[1] - 40], top('rapp')]; const onW = t >= 4800 && t < 6000;
        s += line(W2, { c: onW ? C.blue : 'var(--ink)', w: 1.6, dash: '6 5', op: onW ? .9 : .5, flow: onW, flowC: C.blue });
        const pos = t < 3200 ? mix(top('app'), top('wq'), P(t, 0, 1200)) : t < 4800 ? mix(top('wq'), top('nic'), P(t, 3200, 1200)) : along(W2, P(t, 4800, 1200));
        s += skb(pos, '64 KB', C.blue, { w: 56 });
        s += badge(top('app')[0], top('app')[1] - 60, 'send() は 40 µs で戻る', C.green, { center: true, op: P(t, 1600, 400), size: 14 });
        s += badge(760, top('rapp')[1] - 60, '届くのは約 75 ms 後', C.orange, { center: true, op: P(t, 4800, 400), size: 14 });
        s += badge(top('nic')[0] + 140, top('nic')[1] - 90, 'RTT 30 ms', C.gray, { center: true, op: P(t, 4800, 400), mono: true });
        if (t >= 1600 && t < 3200) s += pulse(...top('app'), t, C.green, 18, { iso: true }); return s; } },
    { kind: 'mech', short: 'skb を作る', title: 'skb を作って送信キューへ', cam: [0, 0, 1000, 600], layout: { app: [175, 230], smsg: [445, 330], wq: [800, 260, 1.15] }, links: [['app', 'smsg'], ['smsg', 'wq']], dur: 4800,
      metrics: { wq: '65,536 B' },
      now: [[0, 'データを skb に写す'], [1600, 'A・B・C を送信キューに並べる'], [3200, '満杯なら send() はここで待つ']],
      paras: [p('<code>tcp_sendmsg_locked()</code> は、アプリのデータを <b>skb</b>（ソケットバッファ）に写す。1 つの skb の大きさは、相手の受信窓（64 KB）の半分までを目安に決まり、ここでは <span class="n">22 MSS = 31,856 B</span>。', 0),
        p('64 KB は <b>A・B</b>（各 31,856 B）と <b>C</b>（1,824 B）の 3 つに分かれ、<code>sk_write_queue</code> の後ろに並ぶ。ここまで全部<b>システムコールの文脈</b>（アプリのプロセス）で動く。', 1600),
        p('送信キューが <code>sk_sndbuf</code> を超えると、<code>send()</code> はここで待たされる（ブロック）。速いアプリが遅い線に詰まるのはこの所。', 3200)],
      callout: ['知っておくと便利', 'MSS 1,448 B ＝ MTU 1,500 − IP 20 − TCP 20 − 時刻の付け足し 12。'],
      changes: [['+', 'skb A・B・C が送信キューに入った'], ['~', '送信キュー 0 → 65,536 B']],
      deep: '<p>大きさは <code>tcp_send_mss()</code> → <code>tcp_xmit_size_goal()</code> が、<code>tcp_bound_to_half_wnd()</code>（相手の窓の半分）と GSO の上限から決める（32,768 ÷ 1,448 の切り捨てで 22 MSS）。送る時の塊は、別に <code>tcp_tso_autosize()</code>（ペーシングの速さ × 約 1 ms、最低 2 MSS）で割る。skb は <code>tcp_stream_alloc_skb()</code> で作り、<code>tcp_skb_entail()</code> で送信キューの後ろに付ける。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['smsg'], act: actAt(t, [[0, 1200, 'app>smsg'], [1600, 2800, 'smsg>wq']]) });
        if (t < 1600) s += skb(mix(top('app'), top('smsg'), P(t, 0, 1200)), '64 KB', C.blue, { w: 60 });
        // A・B・C は 1 つの束で送信キューへ動き、着いてから 3 つに分かれる（同じ時に動く物は 1 つ。learn-standard.md 23.2）
        else if (t < 2800) s += skb(mix(top('smsg'), slot('wq', 1), P(t, 1600, 1200)), 'A・B・C', C.blue, { w: 72 });
        else [['A', 0], ['B', 1], ['C', 2]].forEach(([n, i]) => { s += skb(slot('wq', i), n, C.blue, { w: n === 'C' ? 30 : 44 }); });
        if (t > 2800) s += badge(top('wq')[0] - 60, top('wq')[1] - 110, 'A・B 31,856 B ・ C 1,824 B', C.teal, { center: true, mono: true, op: P(t, 2800, 400) });
        // 3200 から：送信キューが満杯（sk_sndbuf）なら、send() はアプリの所で止まって待つ
        if (t >= 3200) s += pulse(...top('wq'), t, C.orange, 18, { iso: true }) + badge(top('wq')[0], top('wq')[1] + 175, '満杯：sk_sndbuf まで', C.orange, { center: true, mono: true, op: P(t, 3200, 400) })
          + clock(top('app')[0] + 70, top('app')[1] - 70, 'send() は待つ', C.orange); return s; } },
    { kind: 'inside', short: '送るか待つか', title: '送るか待つか：cwnd が 10 MSS しか許さない', cam: [0, 0, 1000, 600], layout: { wq: [200, 250], xmit: [430, 430], tx: [800, 430] }, links: [['wq', 'xmit'], ['xmit', 'tx']], dur: 5600,
      now: [[0, 'A を覗いて 4 つの条件を見る'], [1600, 'cwnd 10 MSS より多くは出せない'], [3200, '先頭の 2 MSS を A1 に切り出す']],
      paras: [p('<code>tcp_write_xmit()</code> は送信キューの先頭（A）を<b>覗いて</b>、送ってよいかを 4 つの条件で確かめる。', 0),
        p('相手の受信窓は <span class="n">64 KB</span> 空いている。でも <b>cwnd</b>（輻輳窓）は始めは <span class="n">10 MSS = 14,480 B</span>。まだ ACK が 1 つも返っていないので、これより多くは線に出せない。', 1600),
        p('1 回に出す塊の大きさは送る速さで決まり、始めの約 <span class="n">7.7 Mbps</span> では一番小さい <span class="n">2 MSS = 2,896 B</span>。A の先頭を <code>tso_fragment()</code> で切り出して <b>A1</b> とし、A1 を送る。同じことを繰り返し、cwnd に届くまで A2〜A5 も送る（計 10 MSS）。', 3200)],
      callout: ['注意', '「帯域が太いのに遅い」の多くは、始めの cwnd と RTT で決まる。最初の 1 往復で送れるのは 14 KB 余り。'],
      changes: [['~', 'A の先頭 2 MSS を A1 に切り出した'], ['+', 'A1 を送ると決めた（A2〜A5 も続く）']],
      deep: '<p>条件：<code>tcp_snd_wnd_test()</code>（受信窓）・<code>tcp_cwnd_test()</code>（cwnd − 未 ACK）・<code>tcp_nagle_test()</code>・<code>tcp_small_queue_check()</code>（TSQ）。TSO の塊を待つかは <code>tcp_tso_should_defer()</code>。初期の cwnd は <code>TCP_INIT_CWND = 10</code>（<code>include/net/tcp.h</code>、RFC 6928）。</p><p>塊の大きさは <code>tcp_tso_segs()</code> → <code>tcp_tso_autosize()</code>：ペーシングの速さを 2<sup>10</sup> で割った量（約 1 ms 分。7.7 Mbps なら約 940 B）を MSS で割り、<code>net.ipv4.tcp_min_tso_segs</code>（既定 2）より小さければ 2 にする。RTT が 0.5 ms より短い所では足し分が付く（<code>tcp_tso_rtt_log</code>、既定 9）が、30 ms では付かない（<code>net/ipv4/tcp_output.c</code>）。</p>',
      draw(t) { const ck = [['受信窓 64 KB', 1, 1600], ['cwnd 14,480 B まで', 0, 1900], ['Nagle', 1, 2200], ['TSQ', 1, 2500]];
        let s = stage({ links: this.links, hl: ['xmit'], act: actAt(t, [[0, 1200, 'wq>xmit'], [3200, 4400, 'wq>xmit']]) });
        if (t < 3200) s += skb(mix(slot('wq', 0), top('xmit'), P(t, 0, 1200)), 'A', C.blue);
        else { s += skb(top('xmit'), 'A1', C.blue, { w: 30 }); s += skb(mix(top('xmit'), slot('wq', 0), P(t, 3200, 1200)), 'A', C.blue, { w: 40 }); }
        s += skb(slot('wq', 1), 'B', C.blue) + skb(slot('wq', 2), 'C', C.blue, { w: 30 });
        // 板は右上。大きさは画面の px（card は UIK 倍）。最後の行で、切り出した A1 の大きさを言う
        if (t >= 1600) s += card(1000 - 266 * UIK, 50 * UIK, ck.map(([n, ok, at]) => [(ok ? '✓ ' : '✕ ') + n, ok ? C.green : C.red, P(t, at, 300)]).concat([['→ A1 = 2 MSS（2,896 B）', C.blue, P(t, 3200, 400)]]), { w: 250, lh: 21, size: 14, op: P(t, 1600, 300) });
        return s; } },
    { kind: 'inside', short: 'clone', title: 'clone して下へ。元は再送キューで ACK を待つ', cam: [0, 0, 1000, 600], layout: { xmit: [150, 250], tx: [430, 320], rtx: [760, 150], ipq: [760, 450] }, links: [['xmit', 'tx'], ['tx', 'rtx'], ['tx', 'ipq']], dur: 5600,
      metrics: { wq: '51,056 B', flight: '14,480 B' },
      now: [[0, 'A1 が tcp_transmit_skb() へ'], [1600, '写しにヘッダを付けて IP へ'], [3200, '元の A1 は再送キューで待つ']],
      paras: [p('送ると決めた A1 は <code>tcp_transmit_skb()</code> に渡る。', 0),
        p('<code>tcp_transmit_skb()</code> は A1 を<b>写し（clone）</b>、写しに TCP ヘッダ（seq・ack・窓・オプション）を付けて IP 層へ渡す。', 1600),
        p('元の A1 は<b>再送キュー</b>（<code>tcp_rtx_queue</code>）へ移る。線の上で落ちても、ここから送り直せるように、ACK が返るまで消さない。写しは中身のデータを共有するので、データを 2 回写すわけではない。増えるのは skb の頭（約 240 B）だけ。', 3200)],
      callout: ['ポイント', '未 ACK（送ったが確かめられていない量）＝ 再送キューの中身。ss の unacked はここを数えている。'],
      changes: [['+', 'A1 の写しが IP 層へ'], ['~', 'A1 が送信キュー → 再送キュー']],
      deep: '<p><code>__tcp_transmit_skb()</code> が <code>skb_clone()</code> し、<code>tcp_options_write()</code> で見出しを書いて <code>icsk-&gt;icsk_af_ops-&gt;queue_xmit</code>（= <code>ip_queue_xmit()</code>）を呼ぶ。元は <code>tcp_event_new_data_sent()</code> → <code>tcp_rbtree_insert()</code> で再送キュー（赤黒木）へ。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['tx', 'rtx'], act: actAt(t, [[0, 1200, 'xmit>tx'], [1600, 2800, 'tx>ipq'], [3200, 4400, 'tx>rtx']]) });
        s += skb(t < 3200 ? mix(top('xmit'), top('tx'), P(t, 0, 1200)) : mix(top('tx'), slot('rtx', 0), P(t, 3200, 1200)), 'A1', C.blue, { w: 30 });
        if (t >= 1600) { const k = P(t, 1600, 1200); const cp = mix([top('tx')[0] + 40, top('tx')[1]], top('ipq'), k); s += skb(cp, 'A1′', C.purple, { w: 30 }); if (k < .9) s += badge(cp[0] - 110, cp[1] + 30, '写し + TCP 32 B', C.purple, { mono: true }); }
        if (t >= 4400) s += clock(slot('rtx', 0)[0] + 70, slot('rtx', 0)[1] - 50, 'ACK 待ち', C.orange); return s; } },
    { kind: 'mech', short: 'qdisc', title: 'qdisc で「送る時刻」まで待つ（ペーシング）', cam: [0, 0, 1000, 600], layout: { ipq: [170, 260], fq: [490, 320], ring: [820, 300] }, links: [['ipq', 'fq'], ['fq', 'ring']], dur: 6400,
      now: [[0, '写し A1′ が qdisc の fq に入る'], [1600, 'A1′ は時刻が来ていて、すぐリングへ'], [3200, '次の A2′ は約 3 ms 後まで待つ']],
      paras: [p('IP ヘッダ（20 B）を付けた写しは、<b>qdisc</b>（送信の待ち行列）の <code>fq</code> に入る。TCP は skb ごとに<b>送ってよい時刻</b>（EDT）を書いておき、fq はその時刻まで出さない。', 0),
        p('A1′ は最初の塊なので、時刻はもう来ている。待たずに、ドライバの送信リングへ渡る。リングは NIC が直接読む置き場。', 1600),
        p('時刻はペーシングの速さから決まる。始め（スロースタート）は <code>2 × cwnd ÷ RTT</code> ＝ 約 <span class="n">7.7 Mbps</span>。次の A2′ は 2,896 B 分あとの時刻、約 <span class="n">3 ms</span> 後を持つので、fq の中で待つ。まとめて押し出さない。', 3200)],
      callout: ['知っておくと便利', '既定の qdisc は <code>sysctl net.core.default_qdisc</code>。fq_codel の所も多い。BBR は fq のペーシングと組で使うのが基本。'],
      changes: [['+', 'IP ヘッダ 20 B'], ['~', 'A1′ はすぐリングへ、A2′ は送る時刻まで待つ']],
      deep: '<p>送ってよい時刻を書くのは TCP（<code>tp-&gt;tcp_wstamp_ns</code>。Linux 4.20 から。<code>tcp_update_skb_after_send()</code> が次の塊の時刻を進める）。fq は <code>sch_fq.c</code> の <code>fq_enqueue()</code> で skb の <code>tstamp</code> を見て、時刻まで流れごとの木に置くだけ。速さは <code>tcp_update_pacing_rate()</code>：スロースタート中は <code>tcp_pacing_ss_ratio</code>（既定 200%）、その後は <code>tcp_pacing_ca_ratio</code>（既定 120%）。計算：2 × 14,480 B ÷ 30 ms ≒ 7.7 Mbps、2,896 B ÷ 7.7 Mbps ≒ 3.0 ms。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['fq'], act: actAt(t, [[0, 1200, 'ipq>fq'], [1600, 2800, 'fq>ring'], [3200, 4400, 'ipq>fq']]) });
        if (t < 3000) s += skb(t >= 1600 ? mix(slot('fq', 1), top('ring'), P(t, 1600, 1200)) : mix(top('ipq'), slot('fq', 1), P(t, 0, 1200)), 'A1′', C.purple, { w: 30, op: 1 - P(t, 2800, 200) });
        if (t >= 3200) s += skb(mix(top('ipq'), slot('fq', 1), P(t, 3200, 1200)), 'A2′', C.purple, { w: 30 });
        if (t >= 4400) s += clock(slot('fq', 1)[0] + 40, slot('fq', 1)[1] - 90, '約 3 ms 待つ', C.orange);
        s += badge(top('ipq')[0], top('ipq')[1] - 60, '+ IP 20 B', C.teal, { center: true, op: P(t, 0, 400), mono: true }); return s; } },
    { kind: 'mech', short: 'TSO', title: 'NIC の TSO で 2 枚に割って線へ', cam: [0, 0, 1000, 600], layout: { ring: [130, 230], nic: [390, 330], rnic: [830, 300] }, links: [['ring', 'nic']], dur: 6000,
      now: [[0, 'リングから NIC へ渡す'], [1600, 'NIC が MSS ごとの 2 枚に割る'], [3200, '2 枚が線で受け手へ向かう']],
      paras: [p('ドライバは skb をリングに置き、NIC に知らせる。2,896 B の塊は線にそのままは乗らない（1 枚 1,500 B まで）。', 0),
        p('<b>TSO</b>（TCP の分割を NIC に任せる）が、塊を <span class="n">MSS 1,448 B</span> ごとの <span class="n">2 枚</span>に割り、それぞれに見出しを写して seq を進める。CPU は 1 回渡しただけ。', 1600),
        p('2 枚は約 <span class="n">1.2 µs</span>（10 Gbps）の間で続けて線に出て、受け手へ向かう。A2〜A5 も約 3 ms ずつ空けて同じように出るので、最初の 1 往復で計 <span class="n">10 枚</span>になる。', 3200)],
      callout: ['ポイント', 'tcpdump で送り手に 1,514 B より大きなパケットが見えるのは TSO のせい。線の上は 1,514 B ずつ。'],
      changes: [['+', '2 枚のパケット（5 つの塊で 10 枚）'], ['~', '塊 2,896 B → 1,514 B × 2']],
      deep: '<p>TSO が使えない時はカーネルの GSO（<code>skb_segment()</code>）が同じ割り方をする。<code>ethtool -k eth0 | grep segmentation</code> で確かめられる。</p>',
      draw(t) { const W = wire(); const onW = t >= 3200 && t < 4600;
        let s = stage({ links: this.links, hl: ['nic'], act: actAt(t, [[0, 1200, 'ring>nic']]), floor: line(W, { c: onW ? C.purple : 'var(--ink)', w: 3, head: false, op: onW ? .8 : .55, flow: onW, flowC: C.purple }) });
        s += T(W[2][0] - 80, W[1][1] + 92, '線：1 枚 1,514 B', { a: 'middle', size: 13, w: 700, fill: 'var(--mut)', halo: true });
        if (t < 1600) s += skb(mix(top('ring'), top('nic'), P(t, 0, 1200)), 'A1′', C.purple, { w: 30 });
        else if (t < 3200) for (let i = 0; i < 2; i++) s += pk(mix(top('nic'), [top('nic')[0] - 24 + i * 48, top('nic')[1] - 10], P(t, 1600, 1200)), C.purple);
        // 線の上は 2 枚をつないだ 1 つの束（「2 枚」の札）で動かし、受け手の NIC に着いてから 2 枚に戻す
        else { const go = P(t, 3200, 1250); if (go < 1) s += skb(along([[top('nic')[0], top('nic')[1] - 10], ...W, top('rnic')], go), '2 枚', C.purple, { w: 34 }); else for (let i = 0; i < 2; i++) s += pk([top('rnic')[0] - 24 + i * 48, top('rnic')[1]], C.purple, { op: .6 }); }
        if (t >= 1600) s += badge(top('nic')[0] + 40, top('nic')[1] - 80, '1,448 B × 2（seq 1・1,449）', C.purple, { op: P(t, 1600, 400), mono: true });
        if (t >= 4800) s += badge((W[1][0] + W[2][0]) / 2 + 20, W[1][1] - 40, 'A2〜A5 も 3 ms ずつ（計 10 枚）', C.gray, { center: true, op: P(t, 4800, 400), size: 13 }); return s; } },
    { kind: 'mech', short: 'GRO と ACK', title: '受け手：GRO でまとめ、ACK を返す', cam: [0, 0, 1000, 600], layout: { rnic: [170, 400], rgro: [470, 330], rtcp: [790, 250] }, links: [['rnic', 'rgro'], ['rgro', 'rtcp']], dur: 5800,
      metrics: { rtt: '30 ms' },
      now: [[0, '2 枚が届き、割り込みが上がる'], [1600, 'GRO が 1 つにまとめて TCP へ'], [3200, 'ACK（ack = 2,897）を返す']],
      paras: [p('2 枚が届くと NIC が <b>割り込み</b>（hardirq）を上げる。割り込みは短く済ませ、残りは <b>softirq</b> の <b>NAPI</b> がまとめて拾う。', 0),
        p('<b>GRO</b> は同じ流れの続きのパケットを 1 つの大きな skb にまとめ直す。2 枚が 1 つ（2,896 B）になり、TCP の処理は 2 回でなく 1 回で済む。', 1600),
        p('<code>tcp_rcv_established()</code> は並びが正しいことを確かめ、<b>ACK（ack = 2,897）</b>を作って返す。ACK は「2,897 番の前までは全部受け取った」の意味。A5 まで届くと ack = 14,481 になる。', 3200)],
      callout: ['知っておくと便利', '受け手は普通 2 枚分ごとに ACK を返す（遅延 ACK）。始めは速く返す「クイック ACK」の時期がある。'],
      changes: [['+', 'GRO で 1 つの 2,896 B'], ['+', 'ACK（ack = 2,897）が戻り道へ']],
      deep: '<p>受信：<code>napi_poll()</code> → ドライバの poll → <code>napi_gro_receive()</code> → <code>netif_receive_skb()</code> → <code>ip_rcv()</code> → <code>tcp_v4_rcv()</code> → <code>tcp_rcv_established()</code> → <code>__tcp_ack_snd_check()</code>。全て NET_RX の softirq の中。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['rgro', 'rtcp'], act: actAt(t, [[0, 1200, 'rnic>rgro'], [1600, 2800, 'rgro>rtcp']]) });
        if (t < 1600) s += skb(mix(top('rnic'), top('rgro'), P(t, 0, 1200)), '2 枚', C.purple, { w: 34 });
        else if (t < 3200) s += skb(mix(top('rgro'), top('rtcp'), P(t, 1600, 1200)), '2,896 B', C.purple, { w: 40 });
        s += badge(top('rnic')[0], top('rnic')[1] - 60, '割り込み（hardirq）', C.red, { center: true, op: 1 - P(t, 1200, 400) });
        if (t >= 200 && t < 1600) s += ctxBreak([(top('rnic')[0] + top('rgro')[0]) / 2, Math.min(top('rnic')[1], top('rgro')[1]) - 130], P(t, 200, 300) * (1 - P(t, 1300, 300)));
        if (t >= 3200) { const route = [top('rtcp'), top('rgro'), top('rnic'), [top('rnic')[0] - 60, 560], [20, 560]]; const k = P(t, 3200, 1400); s += line(partial(route, k), { c: C.green, w: 3, op: .7, dash: '8 6', head: false }); s += skb(along(route, k), 'ACK', C.green, { w: 30 }); }
        return s; } },
    { kind: 'mech', short: 'ACK を受ける', title: 'ACK を受けて片付け、続きを送る（softirq の中）', cam: [0, 0, 1000, 600], layout: { irq: [100, 450, .9], gro: [385, 460, .9], ack: [600, 360, .95], rtx: [830, 440, .9], xmit: [640, 150, .9], wq: [850, 200, .9] }, links: [['irq', 'gro'], ['gro', 'ack'], ['ack', 'rtx'], ['ack', 'xmit'], ['wq', 'xmit']], dur: 8400,
      metrics: { cwnd: '20 MSS', wq: '22,096 B', flight: '28,960 B' },
      now: [[0, 'A1 の ACK が届き softirq で処理'], [2000, 'A1 を再送キューから外す'], [3600, 'cwnd を 10 → 12 MSS に増やす'], [5200, '空いた 4 MSS 分の続きを送る'], [6800, 'A5 の ACK までで cwnd 20']],
      paras: [p('A1 の ACK が送り手の NIC に着くと、ここでも割り込み → softirq。<b>アプリの send() とは別の文脈</b>で、<code>tcp_ack()</code> が動く。', 0),
        p('<code>tcp_ack()</code> は A1 を再送キューから外し、RTT を測る。', 2000),
        p('スロースタート中は、ACK された分だけ cwnd を増やす。A1 の ACK は 2 MSS 分なので <span class="n">10 → 12 MSS</span>。', 3600),
        p('続けて <code>tcp_data_snd_check()</code> が <code>tcp_write_xmit()</code> を<b>softirq の中から</b>呼ぶ。線の上はまだ 8 MSS（A2〜A5）なので、空いた <span class="n">4 MSS</span> 分の続きを送る。ACK が送りを駆動する（ACK クロック）。', 5200),
        p('A2〜A5 の ACK でも同じことが起き、5 つの ACK で cwnd は <span class="n">20 MSS</span>、この往復で送るのは計 <span class="n">20 MSS = 28,960 B</span>。', 6800)],
      callout: ['ポイント', '同じ tcp_write_xmit() が、送る時はシステムコールから、ACK の後は softirq から呼ばれる。「アプリが止まっていても送りは進む」理由。'],
      changes: [['-', 'A1 が再送キューから消えた'], ['~', 'cwnd 10 → 12 MSS（A1 の ACK）→ 20 MSS（5 つで）'], ['+', '続きを送った（この往復で計 28,960 B）']],
      deep: '<p><code>tcp_ack()</code> → <code>tcp_clean_rtx_queue()</code>（外す・RTT の標本）→ <code>tcp_cong_control()</code>（CUBIC の <code>cubictcp_cong_avoid()</code>、スロースタートは <code>tcp_slow_start()</code>：ACK された段の数だけ cwnd を足す）。その後 <code>tcp_data_snd_check()</code> → <code>tcp_push_pending_frames()</code> → <code>tcp_write_xmit()</code>。</p>',
      draw(t) { let s = stage({ links: this.links, hl: ['ack', 'xmit', 'rtx'], nosub: UIK > 1.7 ? ['irq', 'gro', 'wq', 'xmit', 'rtx'] : ['irq', 'gro', 'wq'], act: actAt(t, [[0, 600, 'irq>gro'], [600, 1200, 'gro>ack'], [5200, 6400, 'wq>xmit']]) });
        if (t < 2000) s += skb(along([[0, 460], top('irq'), top('gro'), top('ack')], P(t, 0, 1200)), 'ACK', C.green, { w: 30, op: 1 - P(t, 1600, 300) });
        const gone = P(t, 2000, 1200); if (gone < 1) s += skb(slot('rtx', 0), 'A1', C.blue, { w: 30, op: 1 - gone, scale: 1 - .4 * gone });
        if (t >= 2000 && t < 3600) s += badge(slot('rtx', 0)[0] - 150, slot('rtx', 0)[1] + 10, '✓ ACK 済み', C.green, { center: true });
        if (t >= 5200) { const route = [slot('wq', 0), top('xmit'), [top('xmit')[0] - 300, top('xmit')[1] + 60], [-40, top('xmit')[1] + 120]]; s += skb(along(route, P(t, 5200, 1600)), '4 MSS', C.blue, { w: 40 }); }
        const cw = t >= 6800 ? ['cwnd 12 → 20 MSS', C.blue] : t >= 3600 ? ['cwnd 10 → 12 MSS', C.blue] : ['cwnd 10 MSS', C.gray];
        s += badge(top('xmit')[0] - 250, top('xmit')[1] + 60, cw[0], cw[1], { center: true, size: 14, mono: true }); return s; } },
    { kind: 'fail', short: '1 枚落ちる', title: '失敗：1 枚落ちると、再送キューから送り直す', cam: [0, 0, 1000, 600], layout: { rtx: [160, 210, .9], ack: [470, 180, .9], rtcp: [810, 180, .9], nic: [200, 445, .9], rnic: [800, 445, .9] }, links: [['ack', 'rtx'], ['rnic', 'rtcp']], dur: 8400,
      metrics: { cwnd: '16 MSS', rtx: '1 回' },
      now: [[0, '次の往復で 20 枚を送る'], [1600, '4 枚目が途中で落ちる'], [3200, '受け手が dup ACK と SACK を返す'], [4800, '再送キューの #4 を送り直す'], [6400, 'cwnd を 23 から 16 へ減らす']],
      paras: [p('次の往復で 20 枚を送る（#1〜#20）。', 0),
        p('<b>4 枚目</b>が途中で落ちた（混んだ機器のキューがあふれた）。受け手には 5 枚目以降が先に届く。', 1600),
        p('受け手は「まだ 4 枚目の前までしか揃っていない」と同じ ack の <b>重複 ACK</b> を返し、SACK で「5〜20 枚目は持っている」と知らせる。#1〜#3 の ACK で、cwnd はスロースタートのまま 20 → 23 MSS に増えている。', 3200),
        p('送り手の <code>tcp_ack()</code> は抜けを見つけ、<b>再送キューに残っていた 4 枚目</b>を送り直す（速い再送）。RTO（約 200 ms 以上）を待たない。', 4800),
        p('落ちたのは混雑の印なので、CUBIC は目当てを <span class="n">0.7 倍</span>（23 × 0.7 ≒ 16 MSS）にし、PRR で ACK ごとに少しずつ cwnd を 16 まで減らす。', 6400)],
      callout: ['注意', '再送キューが無ければ送り直せない。「ACK が来るまで消さない」設計が、落ちても届く TCP の土台。'],
      changes: [['-', '4 枚目が落ちた'], ['+', '重複 ACK と SACK'], ['~', '再送 1 回・cwnd 23 → 16 MSS']],
      deep: '<p>v6.12 の既定の喪失の見つけ方は RACK-TLP（RFC 8985、<code>net.ipv4.tcp_recovery = 1</code>）。重複 ACK 3 回を待たず、後の段が届いた時刻から「4 枚目は失われた」と決める。送り直しは <code>tcp_retransmit_skb()</code>。減らし方は <code>cubictcp_recalc_ssthresh()</code>（β = 717/1024 ≈ 0.7。23 × 717 ÷ 1024 ≒ 16）と PRR（RFC 6937。<code>tcp_cwnd_reduction()</code>）。</p>',
      draw(t) { const W = wire(); const onW = t < 1200 || (t >= 4800 && t < 6000);
        let s = stage({ links: this.links, hl: ['rtx', 'ack'], floor: line(W, { c: onW ? C.blue : 'var(--ink)', w: 3, head: false, op: onW ? .8 : .5, flow: onW, flowC: t >= 4800 ? C.red : C.blue }) }); const sq = [...W, top('rnic')];
        // 20 枚は 1 まとまりで動く（並びの間は位置で空ける）。#4 は途中の 0.45 で止まり、まとまりが行った後に落ちる
        const g = P(t, 0, 1200);
        for (let i = 0; i < 8; i++) { const gi = Math.max(0, g - i * .035); if (i === 3) { const pp = along(sq, Math.min(gi, .45)); const fall = P(t, 1600, 1200); s += pk([pp[0], pp[1] + 50 * fall], t >= 1600 ? C.red : C.blue, { op: 1 - fall * .5 }); if (t >= 1600) s += cross(pp[0] + 24, pp[1] + 50 * fall - 26, 9, C.red, { op: P(t, 1600, 300) }); } else if (gi < 1) s += pk(along(sq, gi), C.blue); }
        const back = [top('rnic'), [top('rnic')[0], 385], [top('ack')[0] + 60, 385], top('ack')];
        if (t < 1600) s += badge(top('nic')[0] + 40, top('nic')[1] + 60, '20 枚（絵は 8 枚）', C.blue, { op: P(t, 0, 400) * (1 - P(t, 1300, 300)), size: 13 });
        const gb = P(t, 3200, 1200); if (t >= 3200 && gb < .85) s += skb(along(back, gb), 'dup ACK', C.green, { w: 30 });
        if (t >= 3200) s += badge(500, 430, 'ack = 18,825 ・ SACK 20,273–43,441', C.green, { op: P(t, 3200, 400), mono: true, center: true });
        // 再送キューに残っているのは、まだ ACK の来ない #4〜#20（#1〜#3 は ACK で外れた）
        const re = P(t, 4800, 1200); s += skb(slot('rtx', 0), '#4', t >= 4800 ? C.red : C.blue, { w: 30 }); if (t >= 4800 && re < 1) s += skb(along([slot('rtx', 0), top('nic'), ...W], re), '#4 再送', C.red, { w: 30 });
        s += skb(slot('rtx', 2), '#5〜20', C.blue, { w: 40 });
        s += badge((top('ack')[0] + top('rtcp')[0]) / 2, top('ack')[1] + 40, t >= 6400 ? 'cwnd 23 → 16 MSS' : t >= 3200 ? 'cwnd 23 MSS' : 'cwnd 20 MSS', t >= 6400 ? C.red : C.gray, { center: true, mono: true, size: 14 }); return s; } },
    { kind: 'ops', short: 'ss で見る', title: '運用：ss -tin の数を図に重ねて読む', cam: [0, 0, 1000, 600], layout: { xmit: [170, 460, .9], wq: [500, 450, .9], rtx: [830, 450, .9] }, links: [], dur: 8000,
      now: [[0, 'ss -tin で接続の中の数を見る'], [1600, 'cwnd は送ってよい量の窓'], [3200, 'unacked は再送キューの数'], [4800, 'notsent は送信キューの残り'], [6400, 'retrans は送り直しの数']],
      paras: [p('現場では <code>ss -tin</code> で、1 本の接続の中の数を読む。ここでは、4 枚目を送り直して回復した後の 3 往復目を見る。図のどこを数えているかを結ぶ。', 0),
        p('<code>cwnd:16</code> は tcp_write_xmit() が見る窓。落ちた後に 23 から 16 に減った。', 1600),
        p('<code>unacked:16</code> は再送キューの中の数。残りの 22,096 B が 16 枚になって、全部が線の上か ACK 待ち。1 行目の Send-Q <span class="n">22096</span> は、ACK の来ていない分と未送信の分の合計。', 3200),
        p('<code>notsent:0</code> は送信キューにもう未送信が無いこと。', 4800),
        p('<code>retrans:0/1</code> は送り直しの数（今・合計）。<code>rtt:30.2/0.8</code> は平均と揺れ。retrans が増え続ける・cwnd が育たないなら、線の途中のキューあふれを疑う。<code>nstat -az TcpRetransSegs</code> と <code>tc -s qdisc</code> の dropped も見る。', 6400)],
      callout: ['目安', '1 分あたりの再送が送った段の 1% を超えるなら調べる。RTT の揺れ（後ろの数）が平均の半分を超えるなら、途中のキューが伸び縮みしている。'],
      changes: [['+', 'ss の数と図の置き場の対応']],
      deep: '<p>ss は <code>INET_DIAG</code>（netlink）で <code>tcp_get_info()</code> の値（<code>struct tcp_info</code>）を読む。<code>notsent</code> は <code>write_seq − snd_nxt</code>、<code>unacked</code> は <code>packets_out</code>、Send-Q は <code>write_seq − snd_una</code>（ss(8)・<code>net/ipv4/tcp_diag.c</code>）。数の確かめ：送った 65,536 B のうち 2 往復で 30 枚 = 43,440 B が届き、残り 22,096 B（16 枚）。delivered は届いた段の数。</p>',
      // 板の大きさは画面の px で決まる（card は UIK 倍）。板を上の真ん中に置き、行の端から下の置き場へ線を引く
      draw(t) { let s = stage({ links: this.links, hl: ['xmit', 'wq', 'rtx'], nosub: ['xmit', 'wq', 'rtx'] }); const k = UIK, W = 300, LH = 24, w = W * k, x0 = 500 - w / 2, y0 = 80;
        const lines = [['$ ss -tin dst 203.0.113.80', '#7fd1a8'], 'ESTAB 0 22096 10.0.0.5:51234', ' cubic rto:232 rtt:30.2/0.8', ' mss:1448 cwnd:16 ssthresh:16', ' unacked:16 retrans:0/1', ' notsent:0 delivered:30'];
        s += card(x0, y0, lines, { dark: true, w: W, lh: LH, size: 14, op: P(t, 0, 400) });
        const rowY = (row) => y0 + (row + 1) * LH * k;
        const maps = [[3, 'xmit', 1600, -1], [4, 'rtx', 3200, 1], [5, 'wq', 4800, 0], [4, 'rtx', 6400, 1]];
        maps.forEach(([row, id, a, side], i) => { const kk = P(t, a, 1200); if (kk <= 0) return; const tg = top(id, 14); const dx = i === 3 ? 24 * k : 0;
          const pts = side === 0 ? [[x0 + w * .55, rowY(row) + 6 * k], [x0 + w * .55, rowY(row) + 30 * k], [tg[0], rowY(row) + 30 * k], tg] : side < 0 ? [[x0 - 4 * k, rowY(row) - 4 * k], [tg[0], rowY(row) - 4 * k], tg] : [[x0 + w + 4 * k, rowY(row) - 4 * k - dx * .5], [tg[0] + dx, rowY(row) - 4 * k - dx * .5], [tg[0] + dx, tg[1]]];
          s += line(partial(pts, kk), { c: C.orange, w: 2.2, dash: '6 4' }); });
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：3 つの道と 4 つの置き場', cam: [0, 0, 1000, 600], layout: { wq: [150, 250, .9], xmit: [465, 230, .9], fq: [760, 250, .9], rtx: [250, 455, .9], ack: [560, 445, .9], nic: [840, 455, .9] }, links: [['wq', 'xmit'], ['xmit', 'fq'], ['fq', 'nic'], ['nic', 'ack'], ['ack', 'rtx']], dur: 8000,
      now: [[0, '送る道：送信キューから NIC へ'], [2800, 'ACK の道：NIC から tcp_ack() へ'], [5200, '落ちたら再送キューから送り直す']],
      paras: [p('<b>送る道</b>（システムコール）：send() → tcp_sendmsg_locked() → 送信キュー → tcp_write_xmit() → tcp_transmit_skb() → qdisc → NIC（TSO）→ 線。', 0),
        p('<b>ACK の道</b>（割り込み → softirq）：NIC → NAPI・GRO → tcp_ack() → 再送キューを片付け、cwnd を増やし、tcp_write_xmit() で続きを送る。', 2800),
        p('<b>落ちた時</b>：再送キューに残した元から送り直し、cwnd を減らす。送り直しも qdisc と NIC を通る。4 つの置き場（送信キュー・再送キュー・qdisc・リング）のどこで待っているかが、遅さの答え。', 5200)],
      callout: ['教えるとき', 'よくある誤解は「send() が戻った＝相手に届いた」。正しくは「カーネルの送信キューに入った」。'],
      changes: [['+', '送る道・ACK の道・送り直す道']],
      draw(t) { let s = stage({ links: this.links, hl: ['xmit', 'ack', 'wq', 'rtx', 'fq', 'nic'], nosub: Object.keys(OB), act: actAt(t, [[0, 800, 'wq>xmit'], [800, 1600, 'xmit>fq'], [1600, 2400, 'fq>nic'], [2800, 3600, 'nic>ack'], [3600, 4400, 'ack>rtx']]) });
        const send = [top('wq'), top('xmit'), top('fq'), top('nic')];
        const ackr = [top('nic'), top('ack'), top('rtx')];
        const re = [top('rtx'), [top('rtx')[0], 350], [top('fq')[0], 350], top('fq'), top('nic')];
        if (t < 2600) s += skb(along(send, P(t, 0, 2400)), 'データ', C.blue, { w: 30 });
        else if (t >= 2800 && t < 5000) s += skb(along(ackr, P(t, 2800, 1800)), 'ACK', C.green, { w: 30 });
        else if (t >= 5200) { s += line(partial(re, P(t, 5200, 1600)), { c: C.red, w: 2.2, dash: '6 4', head: false }); s += skb(along(re, P(t, 5200, 1600)), '再送', C.red, { w: 30 }); }
        return s; } }
  ];
  // ---- 試す：RTT・喪失率・初期 cwnd で 1 MB を送る時間（スロースタート → CUBIC を粗く数える） ----
  function sim(Pm) { const mss = 1448, total = 1048576; let cwnd = Pm.icw, sent = 0, rtts = 0, ss = true, ssth = 1e9; const hist = []; const lossEvery = Pm.loss > 0 ? Math.round(100 / Pm.loss) : 1e9; let cnt = 0;
    while (sent < total && rtts < 400) { const n = Math.min(Math.floor(cwnd), Math.ceil((total - sent) / mss)); let lost = false; for (let i = 0; i < n; i++) { cnt++; if (cnt % lossEvery === 0) lost = true; }
      sent += n * mss; hist.push(Math.floor(cwnd)); rtts++; if (lost) { ssth = Math.max(2, cwnd * .7); cwnd = ssth; ss = false; } else cwnd = ss && cwnd < ssth ? cwnd * 2 : cwnd + 1; }
    return { rtts, ms: rtts * Pm.rtt, hist, mbps: (total * 8 / (rtts * Pm.rtt / 1000)) / 1e6 }; }
  const lab = { title: '1 MB を送る時間は何で決まるか', cam: [0, 0, 1000, 600],
    intro: 'RTT・喪失率・初期 cwnd を動かすと、1 往復ごとの cwnd の育ち方と、1 MB が届くまでの時間が計算し直される（スロースタートは 1 往復で 2 倍、落ちたら 0.7 倍、その後は 1 往復で +1 MSS と粗く数える）。',
    params: [{ k: 'rtt', label: 'RTT', min: 5, max: 200, step: 5, v: 30, unit: ' ms' }, { k: 'loss', label: '喪失率', min: 0, max: 5, step: .5, v: 0, unit: ' %' }, { k: 'icw', label: '初期 cwnd', min: 2, max: 40, step: 1, v: 10, unit: ' MSS' }],
    results(Pm) { const r = sim(Pm); return [['往復の回数', r.rtts + ' 回'], ['1 MB が届くまで', fmt(r.ms) + ' ms'], ['平均の速さ', fmt(r.mbps) + ' Mbps'], ['最後の cwnd', r.hist[r.hist.length - 1] + ' MSS', 'cwnd'], ['RTT', Pm.rtt + ' ms', 'rtt']]; },
    preds: [{ q: '帯域が 10 倍の回線に替えたら、RTT 30 ms・喪失 0% の 1 MB は何倍速くなる？', opts: ['約 10 倍', 'ほとんど変わらない', '約 2 倍'], ans: 1, why: '1 MB の大半はスロースタートの往復の回数で決まり、帯域ではなく RTT と cwnd の育ち方が律速になる。', tryit: 'RTT を 30 → 15 ms にすると時間がほぼ半分になるのを確かめる' },
      { q: '喪失率を 0 → 1% にすると？', opts: ['少し遅くなるだけ', '往復の回数が何倍にも増える'], ans: 1, why: '落ちるたびに 0.7 倍に減り、その後は 1 往復で 1 MSS しか増えない。', tryit: '喪失率 1% と 2% で往復の回数を比べる' }],
    draw(Pm, t) { const r = sim(Pm); const x0 = 80, y0 = 80, w = 840, h = 400; const n = r.hist.length; const mx = Math.max(...r.hist, 20);
      let s = slab(40, 40, 920, 500, { r: 16 }) + T(x0, 66, `1 往復ごとの cwnd（MSS）— 全 ${n} 往復・${fmt(r.ms)} ms`, { size: 15, w: 700 });
      for (let g = 0; g <= 4; g++) { const yy = y0 + h - g * h / 4; s += line([[x0, yy], [x0 + w, yy]], { c: 'var(--ln)', w: 1, head: false }) + T(x0 - 8, yy + 4, fmt(mx * g / 4), { a: 'end', size: 11, mono: true, fill: 'var(--mut)' }); }
      const bw = Math.min(40, w / n - 2); const shown = Math.floor(clamp(t / 1600) * n + 1);
      r.hist.slice(0, shown).forEach((c, i) => { const bh = c / mx * h; const x = x0 + i * (w / n); const prev = r.hist[i - 1]; const drop = prev && c < prev; s += bar3d(x, y0 + h - bh, bw, bh, drop ? C.red : C.blue); if (n <= 24) s += T(x + bw / 2, y0 + h - bh - 5, c, { a: 'middle', size: 11, mono: true, fill: 'var(--mut)' }); });
      s += T(x0 + w, y0 + h + 24, '往復 →', { a: 'end', size: 11.5, fill: 'var(--mut)' }) + T(x0, y0 + h + 24, `RTT ${Pm.rtt} ms ・ 喪失 ${Pm.loss}% ・ 初期 cwnd ${Pm.icw}`, { size: 11.5, mono: true, fill: 'var(--mut)' });
      if (Pm.loss > 0) s += badge(x0 + 8, y0 + 14, '赤：落ちて 0.7 倍', C.red, { size: 11 }); return s; } };
  // ---- やってみる：遅い転送の原因を絞る ----
  const tr = { cam: [0, 0, 1000, 600], layout: { xmit: [160, 220], fq: [470, 300], rtx: [160, 470, .85], nic: [720, 330, .85], rnic: [900, 330, .7] }, ps: 'ops@web-1:~$', who: '配信チーム', req: '大きなファイルの配信だけ遅い。回線は空いているはず。どこで詰まっているか調べて、直せる所を直して。',
    cards: ['ss -tin dst 203.0.113.80', 'nstat -az TcpRetransSegs', 'tc -s qdisc show dev eth0', 'ethtool -k eth0 | grep segmentation', 'sysctl net.ipv4.tcp_congestion_control', 'sysctl -w net.ipv4.tcp_congestion_control=bbr', 'tc qdisc replace dev eth0 root fq'],
    refs: [['ss', 'https://man7.org/linux/man-pages/man8/ss.8.html'], ['nstat', 'https://man7.org/linux/man-pages/man8/nstat.8.html'], ['tc', 'https://man7.org/linux/man-pages/man8/tc.8.html'], ['ethtool', 'https://man7.org/linux/man-pages/man8/ethtool.8.html'], ['sysctl (ip-sysctl)', 'https://docs.kernel.org/networking/ip-sysctl.html']],
    tasks: [{ t: 'ss で cwnd と再送を見る', ok: (s) => s.f.ss }, { t: '再送の数を nstat で確かめる', ok: (s) => s.f.nstat }, { t: 'qdisc の落とした数を見る', ok: (s) => s.f.tc }, { t: '輻輳制御を BBR に、qdisc を fq にする', ok: (s) => s.f.bbr && s.f.fq }, { t: 'もう一度 ss で cwnd が育ったか確かめる', ok: (s) => s.f.ss2 }],
    init: () => ({ lines: [{ o: '# web-1 から 203.0.113.80 への 1 本の接続が遅い', k: 'd' }], hist: [], f: {}, cc: 'cubic', q: 'pfifo_fast' }),
    metrics: (s) => ({ cwnd: s.f.ss2 ? '86 MSS' : '9 MSS', rtx: s.f.ss2 ? '0 回' : '412 回', rtt: s.f.ss2 ? '31 ms' : '58 ms', wq: s.f.ss2 ? '0 B' : '4,194,304 B', flight: s.f.ss2 ? '124,528 B' : '13,032 B' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      if (/^ss -t?i?n?( dst \S+)?$|^ss -tin dst 203\.0\.113\.80$/.test(c) || c.startsWith('ss -ti')) { const fixed = s.cc === 'bbr' && s.q === 'fq'; if (fixed && s.f.bbr && s.f.fq) s.f.ss2 = true; s.f.ss = true;
        return { out: fixed ? [o('ESTAB 0 0 10.0.0.5:51298 203.0.113.80:443'), o(' bbr wscale:7,7 rto:232 rtt:31.1/1.2 mss:1448'), o(' cwnd:86 bytes_retrans:0 unacked:86 retrans:0/0'), o(' pacing_rate 33.2Mbps delivery_rate 31.9Mbps notsent:0', 'h'), o('# 繋ぎ直した新しい接続（51298）。86 × 1,448 B ÷ 31.1 ms ≒ 32 Mbps', 'd')]
          : [o('ESTAB 0 0 10.0.0.5:51234 203.0.113.80:443'), o(' cubic wscale:7,7 rto:268 rtt:58.4/22.1 mss:1448'), o(' cwnd:9 ssthresh:9 unacked:9 retrans:1/412', 'e'), o(' delivery_rate 1.8Mbps notsent:4194304', 'e'), o('# cwnd が 9 で育たず、再送が 412 回。RTT の揺れ 22.1 ms は途中のキューの伸び縮み', 'd')] }; }
      if (c.startsWith('nstat')) { s.f.nstat = true; return { out: [o('#kernel'), o('TcpRetransSegs                  1873               0.0', 'e'), o('# 起動してから送り直した段の合計（全ての接続）', 'd')] }; }
      if (c.startsWith('tc -s qdisc')) { s.f.tc = true; return { out: s.q === 'fq' ? [o('qdisc fq 8001: root refcnt 2 limit 10000p flow_limit 100p'), o(' Sent 1830426 bytes 1209 pkt (dropped 0, overlimits 0 requeues 0)', 'h'), o('# 替えた時に数は 0 から数え直し。落とした数は 0', 'd')] : [o('qdisc pfifo_fast 0: root refcnt 2 bands 3'), o(' Sent 92883321 bytes 64302 pkt (dropped 2214, overlimits 0 requeues 0)', 'e'), o(' backlog 1450Kb 981p', 'e'), o('# 手元の qdisc で 2,214 個落とし、981 個が溜まっている（上限 1,000 個の近く。bufferbloat）', 'd')] }; }
      if (c.startsWith('ethtool -k')) return { out: [o('tcp-segmentation-offload: on'), o('generic-segmentation-offload: on')] };
      if (c === 'sysctl net.ipv4.tcp_congestion_control') return { out: [o('net.ipv4.tcp_congestion_control = ' + s.cc)] };
      if (c === 'sysctl -w net.ipv4.tcp_congestion_control=bbr') { s.cc = 'bbr'; s.f.bbr = true; return { out: [o('net.ipv4.tcp_congestion_control = bbr', 'h'), o('# 新しい接続から効く。今の接続は cubic のまま（アプリが繋ぎ直すと bbr）', 'd')] }; }
      if (/^tc qdisc (replace|add) dev eth0 root fq/.test(c)) { s.q = 'fq'; s.f.fq = true; return { out: [o('# qdisc を fq にした（流れごとの公平とペーシング）', 'd')] }; }
      if (c === 'help') return { out: [o('使える命令：下の見本を押すと入る')] };
      return { out: [o('bash: ' + c.split(' ')[0] + ': この場面では使えない（help）', 'e')] }; },
    draw(s, t) { const fixed = s.f.ss2; const fq = s.q === 'fq'; let st = stage({ links: [['xmit', 'fq'], ['fq', 'nic']], hl: ['fq', 'xmit'] });
      st += badge(top('fq')[0], top('fq')[1] - 110, fq ? 'fq：ペーシングで溜めない' : 'pfifo_fast：溜まって落とす', fq ? C.green : C.red, { center: true, size: 14 });
      if (!fq) { for (let i = 0; i < 4; i++) st += skb(slot('fq', i), '', C.orange, { w: 34 }); const k = (t % 1600) / 1600; st += pk([top('fq')[0] + 120 + 60 * k, top('fq')[1] + 60 * k * k], C.red, { op: 1 - k }); }
      st += cwl(fixed ? 86 : 9, fixed ? C.green : C.red, [top('xmit')[0], top('xmit')[1] - 70]);
      const route = wire('nic', 'rnic'); const n = fixed ? 8 : 2; st += line(route, { c: 'var(--ink)', w: 3, head: false, op: .5 }); for (let i = 0; i < n; i++) st += pk(along(route, ((t / 1800) + i / n) % 1), fixed ? C.blue : C.gray);
      st += badge(top('rtx')[0], top('rtx')[1] - 80, s.cc === 'bbr' ? '輻輳制御：BBR' : '輻輳制御：CUBIC', s.cc === 'bbr' ? C.green : C.gray, { center: true, size: 13 }); return st; } };
  const quiz = [{ k: 'order', q: 'send() から線に出るまでを、通る順に並べる', items: ['tcp_sendmsg_locked()', 'tcp_write_xmit()', 'tcp_transmit_skb()', 'qdisc（fq）', 'NIC（TSO）'], shuffled: ['qdisc（fq）', 'tcp_transmit_skb()', 'NIC（TSO）', 'tcp_sendmsg_locked()', 'tcp_write_xmit()'], why: '写して送信キュー → 送るか決める → clone してヘッダ → 時刻まで待つ → 割って線へ。' },
    { k: 'hit', q: 'ACK が返るまで、送った skb の元が残っている置き場はどこ？', hits: ['wq', 'rtx', 'fq', 'nic'], ans: 'rtx', why: '再送キュー（tcp_rtx_queue）。落ちた時にここから送り直す。' },
    { k: 'pick', q: 'ACK を受けた後の tcp_write_xmit() は、どの文脈で動く？', opts: ['アプリのシステムコール', 'softirq（NET_RX）', 'カーネルスレッドの kworker'], ans: 1, why: 'ACK の処理（tcp_ack → tcp_data_snd_check）は受信の softirq の中で動き、そのまま続きを送る。' },
    { k: 'num', q: '初期 cwnd 10、MSS 1,448 B。最初の 1 往復で送れるのは何バイト？', ans: 14480, why: '10 × 1,448 = 14,480 B。' },
    { k: 'pick', q: 'ss で cwnd が育たず retrans が増え、tc -s qdisc の dropped も多い。まず疑うのは？', opts: ['相手のアプリが遅い', '手元や途中のキューのあふれ（bufferbloat）', 'DNS が遅い'], ans: 1, why: '落ちる → cwnd が 0.7 倍 → 育たない。qdisc の dropped と backlog が証拠。fq と BBR で溜めずに送る。' }];
  function drawQuiz(t, hits, a, q) { let s = stage({ nosub: Object.keys(OB) });
    hits.forEach((id) => { const o = at(id); if (!o) return; const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.blue, { f: 14, id }) + pulse(o.x, o.y, t, C.blue, 30, { iso: true }); });
    if (a && q && q.k === 'hit') { const o = at(q.ans); const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.green, { f: 22 }); } return s; }
  const TERMS = {
    app: { t: 'アプリ', m: ['アプリ'], d: 'あなたが書いて動かすプログラム。ここでは大きなファイルを配るサーバのプログラム。' },
    kernel: { t: 'カーネル', m: ['カーネル'], d: 'OS（Linux など）の中心部分。メモリやネットワークの部品を管理し、アプリに頼まれた仕事を代わりにする。' },
    syscall: { t: 'システムコール', m: ['システムコール'], d: 'アプリがカーネルに仕事を頼むための決まった窓口。send() もその 1 つ。' },
    lang: { t: 'C 言語・Python・JavaScript', m: ['C 言語', 'Python', 'JavaScript'], d: 'プログラムを書くための言葉（プログラミング言語）の名前。OS の中身は、主に最初に挙げた言葉で書かれている。' },
    func: { t: '関数', m: ['関数'], d: '名前の付いた処理のまとまり。名前の後ろの ( ) に材料（引数）を入れて呼ぶ。' },
    send: { t: 'send()', m: ['send(', 'send()'], d: '「このデータをこの接続で送って」とカーネルに頼む関数。戻ってきても、相手に届いたとは限らない。' },
    fd: { t: 'fd', m: ['fd'], d: 'ファイル記述子。カーネルが開いた接続に付ける番号札（例：3）で、アプリはこの番号で接続を指す。' },
    buf: { t: 'buf', m: ['buf'], d: 'バッファ。送りたいデータが置いてあるメモリの場所（先頭の住所）。' },
    len: { t: '65536', m: ['65536', '64 KB'], d: '送りたいデータの量（バイトの数）。65,536 バイトは 64 キロバイトと同じ。' },
    byte: { t: 'バイト（B）', m: ['B）', ' B', 'KB'], d: 'データの量の単位で、半角 1 文字ほど。その 1,024 倍をキロバイトと呼ぶ。' },
    socket: { t: 'ソケット', m: ['ソケット'], d: '通信の出入り口としてカーネルが用意する物で、1 本の接続に 1 つある。fd はこれを指す番号。' },
    tcp: { t: 'TCP', m: ['TCP'], d: '届いたかを確かめ、順番どおり・漏れなく届ける通信の決まり（プロトコル）。落ちた分はもう一度送る。' },
    packet: { t: 'パケット', m: ['パケット', '枚'], d: '線の上を流れる小分けのデータ。ここでは 1 つ最大 1,514 B。' },
    ackmsg: { t: 'ACK', m: ['ACK'], d: '受け手が「この番号の前までは全部受け取った」と返す知らせ。これが返るまで送り手は元を消さない。' },
    rtt: { t: 'RTT', m: ['RTT'], d: '往復時間で、送ってからその ACK が返ってくるまでの時間。ここでは 30 ms。' },
    time: { t: 'ms・µs', m: ['ms', 'µs'], d: 'ミリ秒は 1,000 分の 1 秒、マイクロ秒は 100 万分の 1 秒。' },
    recv: { t: 'recv()', m: ['recv()'], d: '受け手のアプリが、届いたデータを受け取る関数。' },
    skb: { t: 'skb', m: ['skb'], d: 'ソケットバッファ。カーネルの中で、データと行き先などのメモを入れて運ぶ「箱」。' },
    queue: { t: 'キュー', m: ['キュー'], d: '順番待ちの列。先に入った物から出ていく。' },
    nic: { t: 'NIC', m: ['NIC'], d: 'ネットワークの線につながる部品（ネットワークカード）。データを電気や光の信号にして送る。' },
    mss: { t: 'MSS', m: ['MSS'], d: '1 枚のパケットに入れられるデータの最大量。ここでは 1,448 B。' },
    cwnd: { t: 'cwnd', m: ['cwnd'], d: '輻輳ウィンドウ。ACK を待たずに送ってよい量の上限で、道が混まないように送り手が自分で決める。' },
    rwnd: { t: '受信窓', m: ['受信窓'], d: '受け手が「あとこれだけなら受け取れる」と知らせてくる量。' },
    clone: { t: 'clone（写し）', m: ['clone', '写し'], d: 'skb の頭だけを複製した物。中身のデータは元と共有するので、データを 2 回コピーするわけではない。' },
    header: { t: 'ヘッダ', m: ['ヘッダ'], d: 'パケットの先頭に付ける宛名書き。番号（seq）・宛先・ACK などが書いてある。' },
    seq: { t: 'seq', m: ['seq'], d: 'シーケンス番号。データの何バイト目かを表す通し番号で、受け手は並べ直しと抜けの確認に使う。' },
    ip: { t: 'IP', m: ['IP '], d: 'パケットを宛先のコンピュータまで運ぶための決まり。宛先の住所（アドレス）を先頭に書いて送る。' },
    qdisc: { t: 'qdisc', m: ['qdisc'], d: '送信の待ち行列の決まりで、どの順に・いつ線へ出すかを決める。種類によっては、流れごとに順番と送る時刻を守る。' },
    pacing: { t: 'ペーシング', m: ['ペーシング'], d: '一度にまとめて押し出さず、間隔を空けて少しずつ送ること。途中の機器があふれにくくなる。' },
    driver: { t: 'ドライバ', m: ['ドライバ'], d: 'カーネルの中で、特定の部品（ここでは NIC）を動かす担当のプログラム。' },
    tso: { t: 'TSO', m: ['TSO'], d: '大きな塊を MSS ごとに割る仕事を、CPU ではなく NIC にやらせる仕組み。' },
    irq: { t: '割り込み', m: ['割り込み', 'hardirq'], d: '部品が CPU に「用があります」と知らせて、今の仕事を中断させる仕組み。短く済ませ、残りは後回しにする。' },
    softirq: { t: 'softirq', m: ['softirq'], d: '割り込みの後回しにした仕事を、少し後にカーネルがまとめて片付ける仕組み。アプリとは別の文脈で動く。' },
    ctx: { t: '文脈', m: ['文脈'], d: '「今、誰のために・どの立場でカーネルが動いているか」。アプリに頼まれて動くのか、届いた物の後片付けで動くのか。' },
    napi: { t: 'NAPI・GRO', m: ['NAPI', 'GRO'], d: '届いたパケットをまとめて拾う仕組みと、続きのパケットを 1 つにまとめ直して処理の回数を減らす仕組み。' },
    congestion: { t: '輻輳', m: ['輻輳', '混雑'], d: '道（ネットワーク）が混んで、途中の機器の列があふれること。パケットが落ちる原因になる。' },
    rtxq: { t: '再送', m: ['再送', '送り直'], d: '落ちたパケットを、送り手が手元に残しておいた元からもう一度送ること。' },
    sack: { t: 'SACK', m: ['SACK'], d: '「抜けはあるが、この範囲は持っている」と受け手が知らせる仕組み。送り手は抜けた所だけ送り直せる。' },
    ss: { t: 'ss', m: ['ss -t', 'ss で', 'ss の'], d: '接続の中の数（cwnd・再送の数・RTT など）を見る Linux の命令。' },
    smsg: { t: 'tcp_sendmsg_locked()', m: ['tcp_sendmsg_locked'], d: 'send() で呼ばれるカーネルの関数。アプリのデータを skb にコピーして送信キューに並べる。' },
    wq: { t: 'sk_write_queue', m: ['sk_write_queue', '送信キュー'], d: 'まだ線に出していないデータの待ち行列。ソケットごとに 1 本ある。' },
    xmit: { t: 'tcp_write_xmit()', m: ['tcp_write_xmit'], d: '送信キューの先頭を見て、今送ってよいか（cwnd・受信窓など）を決める関数。' },
    tx: { t: 'tcp_transmit_skb()', m: ['tcp_transmit_skb'], d: 'skb の写しを作って TCP ヘッダを付け、IP の層へ渡す関数。' },
    rtx: { t: 'tcp_rtx_queue', m: ['tcp_rtx_queue', '再送キュー'], d: '送ったが ACK がまだ来ていないデータを、落ちた時に備えて残しておく列。' },
    ipq: { t: 'ip_queue_xmit()', m: ['ip_queue_xmit'], d: 'IP ヘッダ（宛先の住所など）を付けて、行き先を決める関数。' },
    fq: { t: 'qdisc: fq', m: ['fq'], d: '送る時刻を守って、少しずつ線へ出す待ち行列（qdisc の一種）。' },
    ring: { t: 'ndo_start_xmit()', m: ['ndo_start_xmit', 'リング'], d: 'NIC が直接読む置き場（送信の輪）にデータを置く関数。' },
    tsq: { t: 'TSQ', m: ['TSQ'], d: '1 つの接続がカーネルの中に溜めてよい送信データの量に、上限を設ける仕組み。' },
    edt: { t: 'EDT（送ってよい時刻）', m: ['EDT'], d: 'skb ごとに付ける「この時刻までは出さない」という印。送る速さを一定に保つのに使う。' },
    rsample: { t: '標本（RTT の）', m: ['標本'], d: '測った 1 回分の値。ACK が返るたびに 1 つ測れる。' },
    rack: { t: 'RACK-TLP', m: ['RACK'], d: '後から送った物の ACK が来たのに、前の物が少し待っても届かない時に落ちたとみなす見つけ方（RFC 8985）。' },
    rto: { t: 'RTO（再送の待ち時間）', m: ['RTO'], d: 'ACK が来ないまま待つ時間の上限で、過ぎると落ちたとみなしてもう一度送る。Linux では最小 200 ms。' },
    ackf: { t: 'tcp_ack()', m: ['tcp_ack()'], d: '届いた ACK を読み、再送キューから受け取られた分を消し、cwnd を増やす関数。' },
    gro: { t: 'napi_gro_receive()', m: ['napi_gro_receive'], d: '届いたパケットを拾い、続きを 1 つにまとめる関数。' },
    rtcp: { t: 'tcp_rcv_established()', m: ['tcp_rcv_established'], d: '受け手で、届いたデータの並びを確かめ、ACK を作って返す関数。' }
  };
  const TALIAS = { rapp: 'recv', rgro: 'gro', rnic: 'nic', ack: 'ackf' };
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', cam: [0, 0, 1000, 600], dur: 7200,
    layout: { app: [130, 430, .9], smsg: [380, 455, .9], nic: [630, 445, .85], rapp: [895, 462, .85] }, links: [['app', 'smsg'], ['smsg', 'nic']],
    metrics: { cwnd: '10 MSS', wq: '0 B', flight: '0 B', rtx: '0 回', rtt: '30 ms' },
    terms: ['app', 'kernel', 'syscall', 'func', 'send', 'fd', 'buf', 'len', 'byte', 'socket', 'tcp', 'packet', 'ackmsg', 'rtt', 'time', 'nic'],
    now: [[0, 'send は送ってと頼む関数'], [1600, 'fd はどの接続かの番号札'], [3200, 'buf はデータの置き場所'], [4800, '65536 は送る量（バイト）']],
    paras: [p('上の黒い札の <code>send(fd, buf, 65536)</code> は、アプリが OS に「送って」と頼む時の形。これは <b>C 言語</b>の関数の形で、OS がこの形の窓口を持つ。Python や JavaScript で書いても、最後は OS にこの形で頼むので、ここではこの形で見る。4 つの部分を左から順に見る。', 0),
      p('<b>アプリ</b>は、あなたが書くプログラム。<b>カーネル</b>は OS の中心で、ネットワークの部品を動かす係。アプリは部品に直接さわれないので、カーネルに<b>頼む</b>（システムコール）。', 1600),
      p('このレッスンは「アプリがデータを送ると、OS（Linux）の中で何が起きるか」を追う。つながるまでの 3 回のやり取りは、前のレッスン <a href="/lesson/net-005">TCP で接続する（net-005）</a> で見た。ここでは、つながった後の送信を OS の中から見る。', 3200),
      p('カーネルはデータを小分けの<b>パケット</b>にして、<b>NIC</b>（線につながる部品）から相手へ送る。相手は受け取ると <b>ACK</b>（受け取ったよ）を返す。', 4800)],
    callout: ['たとえると', 'アプリは客、カーネルは窓口の係員、send() は「この荷物を送って」という申込書。fd は伝票番号、buf は荷物の置き場所、65536 は荷物の量。'],
    changes: [['+', '登場する 4 つ：アプリ・カーネル・NIC・相手']],
    draw(t) { let s = stage({ links: this.links, hl: ['app'], names: { app: ['アプリ', 'あなたのプログラム'], smsg: ['カーネル', 'OS の中心。部品を動かす係'], nic: ['NIC', '線につながる部品'], rapp: ['相手', '受け取る側'] } });
      // 上の端の「いま：」の行（画面の上で 10〜40px）の下に置く。部分の札は 1.6 秒ごとに 1 つ（言葉 4 つ）
      s += anatomyFit(500, 74 + 36 * UIK, [['send', '#7fb2ff', '送って と頼む関数', 'send'], ['(', null], ['fd', '#f5b46b', 'どの接続か（番号札）', 'fd'], [', ', null], ['buf', '#c3a6f5', 'データの置き場所', 'buf'], [', ', null], ['65536', '#8fd6a8', '送る量（バイト）', 'len'], [')', null]], t, { center: true, step: 800, rows: [0, 0, 1, 0, 2, 0, 0, 0] });
      const W = wire('nic', 'rapp'); s += line(W, { c: 'var(--ink)', w: 3, head: false, op: .5 });
      return s; } };
  steps.unshift(INTRO);
  withNow(steps);
  // ---- シーケンス図（learn-standard.md 23.4）：図の荷物と同じ時刻・同じ色。step は言葉をそろえるステップ（0）を足した後の番号 ----
  const K = 'カーネル';
  const seq = { lanes: [['アプリ', C.blue], [K, C.teal], ['NIC', C.purple], ['受け手', C.gray]], msgs: [
    { step: 1, at: 0, from: 'アプリ', to: K, label: 'send(64 KB)', c: C.blue, d: 'send()：64 KB を送ってとカーネルに頼む' },
    { step: 1, at: 1600, from: K, to: 'アプリ', label: '戻る（40 µs）', c: C.green, d: 'send() が戻る。送信キューに入れただけで、まだ届いていない' },
    { step: 1, at: 3200, from: K, to: 'NIC', label: 'データ', c: C.blue, d: 'キューを渡ったデータが NIC へ' },
    { step: 1, at: 4800, from: 'NIC', to: '受け手', label: '約 75 ms 後', c: C.blue, d: '全部が相手に届くのは約 75 ms 後（3 往復目）' },
    { step: 2, at: 0, from: 'アプリ', to: K, label: '64 KB を写す', c: C.blue, d: 'tcp_sendmsg_locked()：アプリのデータを skb に写す' },
    { step: 2, at: 1600, from: K, to: K, label: 'A・B・C', c: C.teal, d: 'カーネルの中：A・B・C を送信キューに並べる' },
    { step: 3, at: 0, from: K, to: K, label: 'A を覗く', c: C.blue, d: 'tcp_write_xmit()：送信キューの先頭 A を見て、送ってよいかを確かめる' },
    { step: 3, at: 3200, from: K, to: K, label: 'A1 を切る', c: C.blue, d: 'A の先頭 2 MSS を A1 に切り出す' },
    { step: 4, at: 0, from: K, to: K, label: 'A1 を渡す', c: C.blue, d: 'A1 が tcp_transmit_skb() へ' },
    { step: 4, at: 1600, from: K, to: K, label: '写しを IP へ', c: C.purple, d: '写し A1′ にヘッダを付けて IP の層へ' },
    { step: 4, at: 3200, from: K, to: K, label: '元は再送キュー', c: C.blue, d: '元の A1 は再送キューで ACK を待つ' },
    { step: 5, at: 1600, from: K, to: K, label: 'リングに置く', c: C.purple, d: 'A1′ は時刻が来ているので、すぐドライバの送信リングへ（リングはまだカーネルの側）' },
    { step: 5, at: 3200, from: K, to: K, label: 'A2′ は待つ', c: C.purple, d: 'A2′ は約 3 ms 後の時刻まで fq の中で待つ' },
    { step: 6, at: 3200, from: 'NIC', to: '受け手', label: '2 枚（A1′）', c: C.purple, d: 'TSO で割った 2 枚が線で受け手へ' },
    { step: 7, at: 3200, from: '受け手', to: 'NIC', label: 'ACK 2,897', c: C.green, d: 'ACK：2,897 番の前までは全部受け取った' },
    { step: 8, at: 0, from: 'NIC', to: K, label: 'ACK（softirq）', c: C.green, d: 'A1 の ACK が割り込み → softirq で tcp_ack() へ' },
    { step: 8, at: 2000, from: K, to: K, label: 'A1 を外す', c: C.green, d: 'A1 を再送キューから外す' },
    { step: 8, at: 5200, from: K, to: 'NIC', label: '続き 4 MSS', c: C.blue, d: 'cwnd が 12 になり、空いた 4 MSS 分の続きを送る' },
    { step: 9, at: 0, from: 'NIC', to: '受け手', label: '20 枚', c: C.blue, d: '次の往復の 20 枚（#1〜#20）' },
    { step: 9, at: 1600, from: 'NIC', to: '受け手', label: '#4 落ちる', c: C.red, d: '4 枚目が途中で落ちる', lost: true },
    { step: 9, at: 3200, from: '受け手', to: 'NIC', label: 'dup ACK・SACK', c: C.green, d: '同じ ack の重複 ACK と、5〜20 枚目を持っている知らせ（SACK）' },
    { step: 9, at: 4800, from: 'NIC', to: '受け手', label: '#4 再送', c: C.red, d: '再送キューに残した 4 枚目を送り直す' },
    { step: 9, at: 6400, from: K, to: K, label: 'cwnd → 16', c: C.red, d: 'cwnd を 23 から 16 へ、PRR で少しずつ減らす' }
  ],
  // いまのステップに矢印が無い時、前の矢印を指す（運用・まとめ）
  marks: [
    { step: 10, at: 1600, msg: 22 }, { step: 10, at: 3200, msg: 10 }, { step: 10, at: 4800, msg: 5 }, { step: 10, at: 6400, msg: 21 },
    { step: 11, at: 0, msg: 2 }, { step: 11, at: 2800, msg: 15 }, { step: 11, at: 5200, msg: 21 }
  ] };
  // 後から足した矢印（並びの番号を変えないよう後ろに足す。描く順はステップと時刻で決まる）
  seq.msgs.push(
    { step: 5, at: 0, from: K, to: K, label: 'fq に入る', c: C.purple, d: '写し A1′ が qdisc の fq に入る' },
    { step: 6, at: 0, from: K, to: 'NIC', label: 'リング → NIC', c: C.purple, d: 'ドライバがリングに置き、NIC に知らせる。NIC が A1′ を読む' },
    { step: 6, at: 1600, from: 'NIC', to: 'NIC', label: '2 枚に割る', c: C.purple, d: 'TSO：2,896 B の塊を 1,448 B ずつの 2 枚に割る' },
    { step: 7, at: 0, from: '受け手', to: '受け手', label: '割り込み', c: C.red, d: '受け手の NIC が割り込みを上げ、NAPI（softirq）が拾う' },
    { step: 7, at: 1600, from: '受け手', to: '受け手', label: 'GRO で 1 つ', c: C.purple, d: 'GRO が 2 枚を 1 つにまとめて TCP へ' },
    { step: 2, at: 3200, from: K, to: 'アプリ', label: '満杯なら待つ', c: C.orange, d: '送信キューが sk_sndbuf を超えると、send() は戻らずに待つ' }
  );
  LESSONS.push({ terms: TERMS, termAlias: TALIAS, id: 'net-101', tab: 'TCP（OS の中）', color: C.blue, kick: 'ネットワーク ・ 段 3（設計と障害対応）・ 見せ方：層とキュー', title: 'OS の中の TCP（Linux カーネル）', goal: '1 つの send() を、関数・キュー・実行の文脈の単位で追い、遅さと再送の原因を図と数で読める',
    metrics: [{ k: 'cwnd', label: 'cwnd' }, { k: 'wq', label: '送信キュー' }, { k: 'flight', label: '未 ACK' }, { k: 'rtx', label: '再送' }, { k: 'rtt', label: 'RTT' }],
    legend: [['データ（skb）', C.blue], ['写し（clone）', C.purple], ['ACK', C.green], ['落ちた・再送', C.red], ['softirq', C.orange]], scene: true, steps, seq, lab, tr, quiz, drawQuiz, quizCam: [0, 0, 1000, 600], quizLayout: { wq: [170, 200, .9], xmit: [430, 170, .9], rtx: [170, 450, .9], fq: [470, 430, .9], nic: [780, 300, .9] }, note: 'send() は送信キューに入れるだけ。ACK が送りを駆動し、再送キューから送り直す' });
})();
