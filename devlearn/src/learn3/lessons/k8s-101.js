// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= k8s-101：Kubernetes の制御ループ —— 見せ方の型：cluster。試作 learn11 の k8s.js を写して始めた（learn-standard.md 22.3） =================
(() => {
  const p = (h, at) => ({ h, at });
  // 物の種類。置き場所はステップごとの layout（画面 1000 × 600）
  const OB = {
    kubectl: { k: 'laptop', c: C.gray, f: 'kubectl', s: 'あなたの端末' },
    api: { k: 'hex', c: C.teal, r: 66, h: 54, f: 'kube-apiserver', s: 'ただ 1 つの入口' },
    etcd: { k: 'db', c: C.purple, r: 58, h: 86, f: 'etcd', s: '望む状態の帳簿' },
    sched: { k: 'block', c: C.blue, f: 'kube-scheduler', s: '置くノードを決める' },
    ctrl: { k: 'block', c: C.blue, f: 'controller-manager', s: '数を合わせ続ける' },
    n1: { k: 'platform', w: 380, d: 270, h: 14, c: C.green, f: 'node-1', node: true, cpu: 3.8 },
    n2: { k: 'platform', w: 380, d: 270, h: 14, c: C.green, f: 'node-2', node: true, cpu: 0.5 },
    n3: { k: 'platform', w: 380, d: 270, h: 14, c: C.green, f: 'node-3', node: true, cpu: 1.0 }
  };
  const NW = 380, ND = 270, PLH = 14;
  const SLOTS = [[-80, 80], [80, -80], [-80, -80], [80, 80]];
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const pos = (id) => { const o = at(id); return o ? [o.x, o.y] : [-500, -500]; };
  const top = (id, up = 18) => { const o = at(id); return o ? objTop(o, up) : [-500, -500]; };
  const slot = (n, i) => { const b = at(n); if (!b) return [-500, -500]; return localProj(b.x, b.y, b.s)(SLOTS[i][0], SLOTS[i][1], PLH); };
  const nsc = (n) => (at(n) ? at(n).s : 1);
  const KL = (n) => { const b = at(n); if (!b) return [-500, -500]; return localProj(b.x, b.y, b.s)(-NW / 2 + 40, -ND / 2 + 40, PLH); };
  const nfront = (n) => { const b = at(n); return localProj(b.x, b.y, b.s)(NW / 2, ND / 2, PLH); };
  const TRAY = (i) => { const e = pos('etcd'); return [e[0] - 70 + i * 70, e[1] + 120]; };
  const ST = { run: [C.green, '動いている'], ready: [C.green, 'Ready'], pend: [C.blue, '置き場が決まった'], create: [C.orange, '起動中'], dead: [C.red, '落ちた'], gray: [C.gray, ''], unk: [C.gray, '見えない'], obj: [C.purple, 'nodeName なし'] };
  function pod(c, name, st, o = {}) { const sc = o.s ?? 1; const r = (o.r || 56) * sc; const [col, lab] = ST[st] || ST.run; const dashed = st === 'pend' || st === 'unk' || st === 'obj'; const [sx, sy] = c;
    const h = dashed ? 3 : (o.h ?? (r > 22 ? 54 : 14)) * sc; const k = INK ? UIK : 1;
    let s = `<g style="opacity:${o.op ?? 1};cursor:help" data-term="pod">` + hexPrism(sx, sy, r, h, col, { s: 1, dash: dashed ? `${6 * k} ${4 * k}` : undefined, topPct: dashed ? 8 : st === 'gray' ? 14 : 26, shadow: !dashed, sw: dashed ? 2 : undefined });
    if (name) s += T(sx, sy - h + 5 * k, name, { a: 'middle', size: r > 30 ? 13 : 11, w: 800, mono: true, halo: true });
    const lb = o.label ?? lab; if (r > 22 && lb) s += T(sx, sy + r * .6 + 18 * k, lb, { a: 'middle', size: 12.5, w: 800, fill: edgeC(col), halo: true });
    if (st === 'dead') s += cross(sx + 22 * k, sy - h - 16 * k, 8 * k, C.red, { flat: true });
    return s + '</g>'; }
  function loopIcon(x, y, t, c, r = 14, spin = true) { const a = spin ? (t / 900) % (2 * Math.PI) : 0; const k = INK ? UIK : 1; r *= k;
    return `<g transform="rotate(${(a * 180 / Math.PI).toFixed(1)} ${x} ${y})"><path d="M${x + r} ${y}A${r} ${r} 0 1 1 ${x} ${y - r}" style="fill:none;stroke:${c};stroke-width:${3 * k};stroke-linecap:round"/>${head(x, y - r, 0, c, 8 * k)}</g>`; }
  // CPU 要求の札。名前の札の下に置くと図の下で切れる時（小さい窓。札は画面の上で同じ大きさなので図の中では大きくなる）は、
  // 台が 1 つで右に余地があれば名前の札の右に並べ、そうでなければ台の手前の角の上に置く（隣の台の札と重ならない）
  // 等幅の札の幅（英数字は 0.6 字、かな・漢字は 1 字）。tw は等幅でない字の幅なので、札の端を決める時はこちら
  const monoW = (txt, sz) => [...txt].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e7f ? sz : sz * .6), 0);
  function cpuTag(id, fl, txt, o) { const k = UIK; const R = S.cam[0] + S.cam[2] - 8 * k;
    // tag() は札の左を「真ん中 − tw の幅 / 2」に置く。字の右の端（左 ＋ 26 ＋ 等幅の字の幅）が図の右の端を越えないように左を寄せる
    const left = (cx) => ({ x: Math.min(cx - (tw(txt, 12 * k) + 32 * k) / 2, R - 26 * k - monoW(txt, 12 * k)), o: { ...o, left: true } });
    if (fl[1] + 72 * k <= S.cam[1] + S.cam[3]) { const L = left(fl[0]); return tag(L.x, fl[1] + 58 * k, txt, L.o); }
    const many = ['n1', 'n2', 'n3'].filter((n) => { const q = scnPos(n); return q && q.op > .3; }).length > 1;
    const wn = tw(OB[id].f, 15 * k) + 32 * k, sx = fl[0] + wn / 2 + 8 * k;
    if (many || sx + 26 * k + monoW(txt, 12 * k) > R) { const L = left(fl[0]); return tag(L.x, fl[1] - 8 * k, txt, L.o); }
    return tag(sx, fl[1] + 26 * k, txt, { ...o, left: true }); }
  function base(o = {}) { const hl = o.hl || []; const t = o.t || 0; let s = ''; const k = UIK; const ids = Object.keys(OB).filter((id) => { const q = scnPos(id); return q && q.op > .01; });
    for (const [a, b, kind] of o.links || []) { const A = at(a), B = at(b); if (!A || !B) continue; const op = Math.min(A.op, B.op); const dx = B.x - A.x, dy = B.y - A.y, Ln = Math.hypot(dx, dy) || 1;
      const ra = (A.node ? 150 : 95) * A.s, rb = (B.node ? 150 : 100) * B.s; s += line([[A.x + dx / Ln * ra, A.y + dy / Ln * ra * .6], [B.x - dx / Ln * rb, B.y - dy / Ln * rb * .6]], { c: kind === 'watch' ? 'var(--mut)' : 'var(--ink)', w: 1.8, op: op * .85, dash: kind === 'watch' ? '6 5' : undefined, both: kind === 'both', flow: o.act === undefined || (!!o.act && ((o.act[0] === a && o.act[1] === b) || (o.act[0] === b && o.act[1] === a))), flowC: kind === 'watch' ? C.purple : C.blue }); }
    const nodes = ids.filter((id) => OB[id].node), others = ids.filter((id) => !OB[id].node).sort((a, b) => at(a).y - at(b).y);
    for (const id of nodes) { const q = at(id); const nr = (o.notReady || []).includes(id); s += `<g style="opacity:${q.op}">` + prism(rectPts(-NW / 2, -ND / 2, NW, ND), 0, PLH, nr ? C.gray : hl.includes(id) ? C.blue : C.green, { topPct: nr ? 22 : 8, dash: nr ? `${8 * k} ${6 * k}` : undefined }, localProj(q.x, q.y, q.s)) + '</g>'; }
    if (at('n1')) s += pod(slot('n1', 0), 'batch-1', 'gray', { label: 'CPU 1.9', s: nsc('n1'), op: at('n1').op }) + pod(slot('n1', 1), 'batch-2', 'gray', { label: 'CPU 1.9', s: nsc('n1'), op: at('n1').op });
    for (const id of others) { const q = at(id); s += drawObj(q, { op: q.op, hl: hl.includes(id) }); }
    if (at('ctrl') && at('ctrl').op > .5) { const q = top('ctrl', 30); s += loopIcon(q[0] + 70, q[1], t, hl.includes('ctrl') ? C.blue : C.gray, 14, hl.includes('ctrl')); }
    if (at('sched') && at('sched').op > .5) { const q = top('sched', 30); s += loopIcon(q[0] + 70, q[1], t, hl.includes('sched') ? C.blue : C.gray, 14, hl.includes('sched')); }
    s += o.under || '';
    for (const id of others) { const q = at(id); const nm = (o.names || {})[id]; if (q.op > .3) s += objLabel(nm ? { ...q, f: nm[0], sub: nm[1] } : q, { sub: UIK < 1.7 || hl.includes(id), op: q.op, term: id }); }
    for (const id of nodes) { const q = at(id); if (q.op < .3) continue; const nr = (o.notReady || []).includes(id); const fl = nfront(id); const cpu = OB[id].cpu + (o.cpuAdd?.[id] || 0);
      s += tag(fl[0], fl[1] + 26 * k, OB[id].f, { size: 15, dot: nr ? C.red : C.green, op: q.op, term: 'node' }) + (o.noCpu ? '' : cpuTag(id, fl, `CPU 要求 ${cpu.toFixed(2).replace(/0$/, '')} / 4`, { size: 12, dot: cpu > 3.6 ? C.red : C.teal, op: q.op, sw: 1.2 }));
      const kq = KL(id); if (!o.noCpu) s += badge(kq[0], kq[1] - 8 * k, 'kubelet', hl.includes('k' + id) ? C.blue : C.gray, { center: true, size: 12.5, op: q.op });
      if (nr) s += badge(fl[0] - 100 * k, fl[1] + 26 * k, 'NotReady', C.red, { size: 12.5, center: true }); }
    return s; }
  const tray = (names, t0 = 0, t = 1e9, o = {}) => names.map((n, i) => (n ? pod(TRAY(i), '', 'obj', { r: 24, label: '', op: P(t, t0 + i * 250, 300) }) : '')).join('') + (names.some(Boolean) && o.label !== false ? T(TRAY(1)[0], TRAY(1)[1] + 46, '置き場未定の Pod', { a: 'middle', size: 12.5, w: 800, fill: C.purple, halo: true, op: P(t, t0, 300) }) : '');
  const fly = (pts, t, a, d) => along(pts, P(t, a, d));
  // 図の名前の札をシーケンス図のレーンと同じ短い名前にする（物の多いステップ。説明の行は出さない）
  const SHORT = { etcd: ['etcd', ''], api: ['API', ''], ctrl: ['controller', ''], sched: ['scheduler', ''] };
  const toSlot = (n, i, from = TRAY(0)) => { const s2 = slot(n, i); return [from, [(from[0] + s2[0]) / 2, Math.min(from[1], s2[1]) - 80], s2]; };
  const START = [['n2', 0, 'web-a'], ['n3', 0, 'web-b'], ['n2', 1, 'web-c']];
  const startPods = (st = 'ready', skip = '') => START.filter((x) => x[2] !== skip && at(x[0])).map(([n, i, name]) => pod(slot(n, i), name, st, { s: nsc(n) })).join('');
  const doc = (pt, lab, c = C.blue) => tok(pt, lab, c, { w: 34 });
  const scoreBadge = (n, txt, c, op) => { const q = top(n, 0); return badge(q[0], Math.min(q[1] - 150 * nsc(n), KL(n)[1] - 28 * UIK), txt, c, { center: true, size: 14, op }); };
  const pk3 = (pts, k, c = C.blue) => pkt(along(pts, k), c);
  const top2 = (n, i) => [slot(n, i)[0], slot(n, i)[1] - 50];
  // 23.2：同じ時に動く物は 1 つ（1.2 秒で動き、0.4 秒空けて次。now の時刻 0・1600・3200…）。線の上の点は、いま通っている線だけ（base の act）
  const steps = [
    { kind: 'problem', short: '問題', title: 'Pod が 1 つ消えた。誰が戻したのか', cam: [0, 0, 1000, 600], layout: { etcd: [170, 150, .55], api: [500, 115, .6], ctrl: [830, 150, .62], sched: [500, 285, .5], n2: [250, 422, .66], n3: [750, 422, .66] }, links: [['etcd', 'api', 'both'], ['api', 'ctrl', 'watch'], ['api', 'sched', 'watch']], dur: 8000,
      metrics: { want: '3', ready: '3', rs: '0 回', bo: '—' },
      now: [[0, 'node-2 の web-a が追い出される'], [1600, '数を見る係が足りないと気づく'], [3200, '数を見る係が Pod の紙を書く'], [4800, '置き場を決める係が node-3 を選ぶ'], [6400, 'web-d が動き、元の数に戻る']],
      paras: [p('web を 3 つ動かしている。そのうち node-2 の web-a が、ノードのメモリ不足で追い出されて消えた。', 0), p('誰も命令していないのに、少し後には新しい Pod が動き出す。メモリ不足の node-2 を避けて、node-3 で。数は元に戻る。数を見比べる係と、置き場を決める係が動いた。中身は後のステップで見る。', 4800), p('このレッスンで答える問い：<b>紙はどこにあり、誰が見比べ、誰が置き場を決め、誰が起こしたのか。</b>', 6400)], analogy: { text: '店の棚から商品が売れても、店員が気づいて補充するのに当たる。', limit: '店員は同じ商品を棚に戻すが、本物は消えた Pod を戻さず、新しい Pod を作る。' }, 
      callout: ['ポイント', 'Kubernetes に「Pod を作れ」と命令する人はいない。<b>望む状態</b>を書くと、いくつもの<b>ループ</b>（係）が、それぞれ今と比べて差を埋める。命令を出すだけのやり方では、後で消えた時に誰も戻さない。'], 
      changes: [['-', 'web-a が消えた'], ['+', 'web-d が node-3 で動き出した']],
      draw(t) { let s = base({ t, links: this.links, hl: t >= 1600 && t < 4800 ? ['ctrl'] : t >= 4800 && t < 6400 ? ['sched'] : [], act: t >= 1600 && t < 2800 ? ['api', 'ctrl'] : t >= 3200 && t < 4400 ? ['ctrl', 'api'] : t >= 4800 && t < 6000 ? ['api', 'sched'] : null, cpuAdd: { n2: t < 1200 ? .5 : .25, n3: t >= 6000 ? .5 : .25 } });
        s += pod(slot('n3', 0), 'web-b', 'ready', { s: nsc('n3') }) + pod(slot('n2', 1), 'web-c', 'ready', { s: nsc('n2') });
        s += pod(slot('n2', 0), 'web-a', 'dead', { s: nsc('n2'), op: 1 - P(t, 0, 1200) });
        if (t >= 1600 && t < 3200) s += pulse(...top('ctrl', 0), t, C.blue, 30, { iso: true });
        if (t >= 3200 && t < 4400) s += doc(fly([top('ctrl'), top('api')], t, 3200, 1200), 'Pod', C.purple);
        if (t >= 4400 && t < 4800) s += pod(TRAY(0), '', 'obj', { r: 24 });
        if (t >= 4800) { const kk = P(t, 4800, 1200); const done = t >= 6000; s += pod(along(toSlot('n3', 1), kk), done ? 'web-d' : '', t >= 6400 ? 'ready' : done ? 'create' : 'pend', { s: lerp(.45, nsc('n3'), kk), label: done ? undefined : '' }); }
        if (t >= 6400) s += pulse(...slot('n3', 1), t, C.green, 40, { iso: true });
        return s; } },
    { kind: 'mech', short: 'apply', title: 'kubectl apply：望む状態を帳簿に書くだけ', cam: [0, 0, 1000, 600], layout: { kubectl: [150, 330], api: [480, 300], etcd: [820, 300] }, links: [['kubectl', 'api'], ['api', 'etcd', 'both']], dur: 6800,
      metrics: { want: '3', ready: '0', rs: '0 回', bo: '—' },
      now: [[0, 'kubectl が web.yaml を受付へ送る'], [1600, '受付が送った人と中身を確かめる'], [3200, '受付が etcd に書く'], [4800, '「書けた」の返事が kubectl へ']],
      paras: [p('kubectl apply は、YAML の紙を <b>kube-apiserver</b>（受付）に送る。', 0), p('apiserver は、送った人がしてよい人か、中身が決まりに合うかを順に確かめる。', 1600), p('通れば <b>etcd</b>（帳簿）に書き、返事を返す。ここで kubectl は終わる。<b>まだ、どこでも何も動いていない。</b>', 3200)], analogy: { text: '店長がメモを事務所の受付に出し、台帳に書いてもらうのに当たる。', limit: '本物の受付は、出した人と中身を、決まった順に機械で確かめる。' }, 
      callout: ['よくある誤解', '「apply が成功した」は「Pod が動いた」ではない。apply が約束するのは「帳簿に書けた」だけ。'], 
      changes: [['+', 'etcd に Deployment「web・replicas 3」が入った']],
      deep: '<p>紙は HTTP で送られる（サーバー側 apply なら <code>PATCH</code>）。認可は RBAC で決まる。etcd のキーは <code>/registry/deployments/default/web</code>、返事は <code>201 Created</code>。動いたかは <code>kubectl rollout status</code> で待って確かめる。</p><p>apiserver は etcd に直接さわるただ 1 つの部品。ほかの部品はみな apiserver の API を読み書きし、<b>watch</b>（変化の知らせを流し続ける長い接続）で変化を受け取る。書くたびに <code>resourceVersion</code> が上がり、同時に書いた時は古い版の書き込みが 409 Conflict で負ける。</p>', 
      draw(t) { let s = base({ t, links: this.links, hl: t < 1600 ? ['kubectl'] : t < 3200 ? ['api'] : t < 4800 ? ['etcd'] : ['kubectl'], act: t < 1200 || (t > 4800 && t < 6000) ? ['kubectl', 'api'] : t > 3200 && t < 4400 ? ['api', 'etcd'] : null });
        if (t < 1200) s += doc(fly([top('kubectl'), top('api')], t, 0, 1200), 'web.yaml');
        [['認証', -110, 1600], ['認可', 0, 2000], ['受付制御', 120, 2400]].forEach(([n, dx, a]) => { if (t > a) s += badge(pos('api')[0] + dx, pos('api')[1] - 170, (t > a + 350 ? '✓ ' : '') + n, t > a + 350 ? C.green : C.gray, { center: true, size: 13.5, op: P(t, a, 250) }); });
        if (t > 3200 && t < 4400) s += doc(fly([top('api'), top('etcd')], t, 3200, 1200), 'web.yaml');
        if (t >= 4400) s += badge(Math.min(pos('etcd')[0], 1000 - 190), pos('etcd')[1] + 150, '/registry/deployments/default/web', C.purple, { center: true, mono: true, op: P(t, 4400, 300) });
        if (t > 4800 && t < 6000) s += doc(fly([top('api'), top('kubectl')], t, 4800, 1200), '201 Created', C.green);
        if (t > 5800) s += badge(pos('kubectl')[0] + 40, pos('kubectl')[1] - 170, 'deployment.apps/web created', C.green, { center: true, mono: true, op: P(t, 5800, 300) });
        return s; } },
    { kind: 'mech', short: '数を合わせる', title: 'controller が差を見つけて Pod の紙を作る', cam: [0, 0, 1000, 600], layout: { etcd: [170, 360, .85], api: [490, 300, .9], ctrl: [820, 250, .9] }, links: [['api', 'etcd', 'both'], ['api', 'ctrl', 'watch']], dur: 7200,
      metrics: { want: '3', ready: '0', rs: '0 回', bo: '—' },
      now: [[0, '観る：Deployment の係が watch で知る'], [1600, '動く：ReplicaSet web-7d9f を作る'], [3200, '比べる：望む 3・今 0'], [4800, '動く：Pod の紙を 3 枚書く']],
      paras: [p('<b>controller-manager</b> の中で、たくさんのループが回っている。どれも同じ形：<b>観る</b>（watch）→ 比べる → 動く。', 0), p('まず Deployment の係が web.yaml を見て、<b>ReplicaSet</b> という紙を作る。Pod の数を受け持つ係の紙だ。', 1600), p('次に ReplicaSet の係が「望む 3・今 0」と見て、Pod の<b>紙</b>を書く。この時は、どこで動くかをまだ誰も決めていない。', 3200)], analogy: { text: '店員が台帳を見て「棚に 3 つ足りない」と気づき、補充の伝票を書くのに当たる。', limit: '店員は時々台帳を見に行くが、本物の係は台帳が変わるたびに知らせを受ける。' }, 
      callout: ['ポイント', 'controller は Pod を起こさない。作るのは API の上の紙だけ。置き場を決めるのも起こすのも、別の係の仕事。'], 
      changes: [['+', 'ReplicaSet web-7d9f'], ['+', 'Pod の紙 3 枚（置き場未定）']],
      deep: '<p>最初に動くのは Deployment の係で、web に対応する ReplicaSet <code>web-7d9f</code> を作る。Pod の紙の <code>nodeName</code> は空のまま。</p><p>ReplicaSet controller は ownerReferences で「自分の子」を数え、<code>replicas − 今の数</code> だけ作る（一度に作る数は 1, 2, 4… と倍に増やす slow start）。差が負なら消す。Informer が watch の結果を手元に写して持つので、ループは毎回 apiserver に全件を聞きに行かない。</p>', 
      draw(t) { const ph = t < 1600 ? 0 : t < 3200 ? 2 : t < 4800 ? 1 : 2; let s = base({ t, links: this.links, hl: ['ctrl'], act: t < 1200 ? ['api', 'ctrl'] : t > 1600 && t < 2800 ? ['ctrl', 'api'] : null });
        if (t < 1200) s += pk3([top('api'), top('ctrl')], P(t, 0, 1200));
        ['観る', '比べる', '動く'].forEach((w, i) => { const on = ph === i; s += badge(pos('ctrl')[0] - 100 + i * 95, pos('ctrl')[1] + 170, w, on ? C.blue : C.gray, { size: 14, op: on ? 1 : .6 }); });
        if (t > 1600 && t < 2800) s += doc(fly([top('ctrl'), top('api')], t, 1600, 1200), 'RS web-7d9f', C.teal);
        if (t > 3200) s += badge(pos('ctrl')[0] - 40, pos('ctrl')[1] - 180, 'want 3 ・ have 0', C.orange, { center: true, mono: true, size: 14, op: P(t, 3200, 300) }) + (t < 4400 ? pulse(pos('ctrl')[0], pos('ctrl')[1] - 40, t, C.orange, 40, { iso: true }) : '');
        // 3 枚の紙は 1 束（1 つの動き）で controller → API → 置き場未定の棚
        if (t > 4800 && t < 6000) s += doc(fly([top('ctrl'), top('api')], t, 4800, 1200), 'Pod × 3', C.purple);
        s += tray(['a', 'b', 'c'].map((x) => (t >= 6000 ? x : '')), 6000, t);
        return s; } },
    { kind: 'inside', short: '置き場', title: 'scheduler：ふるいにかけ、点を付け、結ぶ', cam: [0, 0, 1000, 600], layout: { etcd: [130, 140, .5], api: [400, 130, .55], sched: [720, 130, .7], n1: [175, 440, .55], n2: [500, 445, .55], n3: [825, 440, .55] }, links: [['etcd', 'api', 'both'], ['api', 'sched', 'watch']], dur: 10400,
      metrics: { want: '3', ready: '0', rs: '0 回', bo: '—' },
      now: [[0, 'scheduler が置き場未定の Pod を知る'], [1600, 'ふるい：node-1 は CPU の予約が満杯'], [3200, '点を付ける：node-2 が高い'], [4800, 'web-a を node-2 に結ぶ'], [6400, 'web-b は点で node-3 に結ぶ'], [8000, 'web-c は node-2 に結ぶ']],
      paras: [p('<b>kube-scheduler</b> は、置き場の決まっていない Pod を watch で知る。まず<b>ふるい</b>にかけて、入らないノードを外す。node-1 は、計算の力（<b>CPU</b>）の予約がもう埋まっているので外れる。実際に使っている量は見ない。', 0), p('残ったノードに、置きやすさの<b>点</b>を付ける。予約の空きが多いほど点が高い。点の高い方に決める。scheduler がするのは、Pod の紙に置き場を書くことだけ。これを「結ぶ」という。', 3200), p('次の Pod は node-3 へ。同じ web の Pod は、別々のノードに分けると点が上がる。1 台が止まっても、全部は消えないため。', 6400), p('最後の Pod は node-2 へ。scheduler は起こさない。<b>紙に置き場を書いただけ</b>。', 8000)], 
      callout: ['知っておくと便利', 'kubectl describe で Pod を詳しく見ると、「入るノードが無い」と出ることがある。これは、このふるいの結果そのもの。'], 
      changes: [['~', 'Pod の nodeName：空 → node-2・node-3・node-2'], ['+', 'Events：Scheduled']],
      deep: '<p>web-a の要求 CPU は 0.25。node-1 は 3.8 + 0.25 &gt; 4 で外れる。ふるいは Filter、点は Score、置き場を書くのは bind（Pod の nodeName を API に書く）。<code>kubectl describe pod</code> の Events に「0/3 nodes are available: 1 Insufficient cpu…」と出る。</p><p>処理は scheduling framework の拡張点で組まれる：PreFilter → Filter（NodeResourcesFit・NodeAffinity・TaintToleration…）→ PostFilter（入らなければ優先度の低い Pod を押し出す preemption）→ Score（NodeResourcesBalancedAllocation・PodTopologySpread…）→ Reserve → Permit → Bind。判断に使うのは実際の使用量ではなく <b>requests</b>。</p>', 
      draw(t) { const placed = [t >= 6000, t >= 7600, t >= 9200]; let s = base({ t, links: this.links, hl: ['sched'], act: t < 1200 ? ['api', 'sched'] : null, cpuAdd: { n2: (placed[0] ? .25 : 0) + (placed[2] ? .25 : 0), n3: placed[1] ? .25 : 0 } });
        s += tray([t < 4800 ? 'a' : '', t < 6400 ? 'b' : '', t < 8000 ? 'c' : ''], 0, 1e9, { label: UIK < 1.7 });
        if (t < 1200) s += pulse(TRAY(1)[0], TRAY(1)[1], t, C.purple, 30, { iso: true });
        if (t >= 1600) s += `<g style="opacity:${P(t, 1600, 400)}">${cross(pos('n1')[0], pos('n1')[1] - 10, 50, C.red, { flat: true })}</g>` + scoreBadge('n1', 'CPU 不足', C.red, P(t, 1600, 400));
        const sc = t < 6400 ? ['点 81', '点 74', 0] : t < 8000 ? ['点 66', '点 79', 1] : ['点 72', '点 63', 0];
        if (t >= 3200) s += scoreBadge('n2', '✓ ' + sc[0], sc[2] === 0 ? C.green : C.gray, P(t, 3200, 300)) + scoreBadge('n3', '✓ ' + sc[1], sc[2] === 1 ? C.green : C.gray, P(t, 3200, 300));
        [['n2', 0, 'web-a', 4800], ['n3', 0, 'web-b', 6400], ['n2', 1, 'web-c', 8000]].forEach(([n, i, name, a], j) => { if (t >= a) { const kk = P(t, a, 1200); s += pod(along(toSlot(n, i, TRAY(j)), kk), kk > .98 ? name : '', 'pend', { s: lerp(.45, nsc(n), kk) }); } });
        return s; } },
    { kind: 'inside', short: 'kubelet', title: 'kubelet：自分のノードに来た Pod を起こす', cam: [0, 0, 1000, 600], layout: { api: [800, 125, .7], n2: [790, 405, .86] }, links: [['api', 'n2', 'watch']], dur: 9600,
      metrics: { want: '3', ready: '3', rs: '0 回', bo: '—' },
      now: [[0, 'kubelet が自分宛ての Pod に気づく'], [1600, '① 入れ物を作り IP アドレスをもらう'], [3200, '② イメージを取る'], [4800, '③ コンテナを起こす'], [6400, '④ 準備の検査が通る'], [8000, '⑤ API に Ready と書き戻す']],
      paras: [p('各ノードの <b>kubelet</b> は、自分のノードに置かれた Pod を watch している。置き場は決めない。気づくと、コンテナを起こす係に頼む。', 0), p('① Pod の入れ物を作り、IP アドレス（網の上の住所の番号）をもらう。② <b>イメージ</b>を取る。③ コンテナを起こす。', 1600), p('起きても、すぐ客は来ない。④ 準備ができたかの検査に通って初めて <b>Ready</b> になり、客を受けてよくなる。kubelet はこの状態を apiserver に書き戻す。', 6400)], 
      callout: ['注意', '「動いている」と「Ready」は別。Ready でない Pod には、客は送られない。'], 
      changes: [['~', 'web-a：Pending → ContainerCreating → Running → Ready'], ['+', 'Pod の IP 10.244.1.7']],
      deep: '<p>kubelet はコンテナランタイム（containerd）に <b>CRI</b> で頼む。① sandbox を作る（<b>CNI</b> が IP <code>10.244.1.7</code> を配る）② イメージ <code>nginx:1.27</code> を取る ③ コンテナを起こす。ここまでの状態は <code>ContainerCreating</code>。④ <b>readiness probe</b>（<code>GET /healthz</code>）が通ると Ready になり、Service の行き先に加わる。</p><p>kubelet は syncPod の中で、RunPodSandbox（pause コンテナとネットワーク名前空間）→ PullImage → CreateContainer → StartContainer を CRI の gRPC で呼ぶ。startupProbe が通るまで liveness/readiness は始まらない。状態は Pod の <code>status.conditions</code>（PodScheduled・Initialized・ContainersReady・Ready）に書かれる。</p>', 
      draw(t) { let s = base({ t, links: this.links, hl: ['kn2'], act: t < 1200 ? ['api', 'n2'] : t > 8000 && t < 9200 ? ['n2', 'api'] : null, cpuAdd: { n2: .5 } }); s += pod(slot('n2', 1), 'web-c', 'ready', { s: nsc('n2') });
        const stg = t < 1600 ? 0 : t < 4800 ? 1 : t < 8000 ? 3 : 4;
        const st = ['pend', 'create', 'create', 'run', 'ready'][stg]; const lab = ['Pending', 'ContainerCreating', 'ContainerCreating', 'Running（まだ Ready でない）', 'Ready'][stg];
        s += pod(slot('n2', 0), 'web-a', st, { label: lab, s: nsc('n2') });
        if (t < 1200) s += pulse(...KL('n2'), t, C.blue, 20, { iso: true });
        const items = ['① sandbox と IP 10.244.1.7', '② イメージ nginx:1.27', '③ コンテナを起こす', '④ readiness GET /healthz', '⑤ API に Ready と書く'];
        const rowsK = items.map((x, i) => { const a = 1600 * (i + 1); const done = t > a + 1200, now = t > a && !done; return [(done ? '✓ ' : now ? '▶ ' : '・ ') + x, done ? C.green : now ? C.blue : 'var(--dim)']; });
        s += card(20, 70, [['kubelet がすること', 'var(--mut)']].concat(rowsK), { w: 270, lh: 23, size: 14 });
        if (t > 6400 && t < 7600) s += pk3([top2('n2', 0), [slot('n2', 0)[0] + 120, slot('n2', 0)[1] - 140]], P(t, 6400, 1200), C.green);
        if (t > 8000) s += badge(KL('n2')[0] + 60, KL('n2')[1] - 60, 'status を apiserver へ', C.green, { center: true, op: P(t, 8000, 300) });
        return s; } },
    { kind: 'fail', short: 'OOMKilled', title: '失敗：メモリ上限で殺され、待ち時間が倍に伸びる', cam: [0, 0, 1000, 600], layout: { n2: [600, 400, .9], api: [895, 120, .72] }, links: [['api', 'n2', 'watch']], dur: 14400,
      metrics: { want: '3', ready: '2', rs: '2 回', bo: '40 s' },
      now: [[0, 'web-c のメモリが上限に届く'], [1600, 'web-c が止められる（OOMKilled）'], [3200, 'kubelet がすぐ起こし直す'], [4800, 'web-c がまた動き出す'], [6400, 'また上限に届いて落ちる'],
        [8000, '今度は少し待つ'], [9600, '待ってから起こし直す'], [11200, 'また落ちる'], [12800, 'CrashLoopBackOff：待ちは倍に']],
      paras: [p('web-c には、使ってよいメモリの<b>上限</b>がある。上限を超えて使おうとし、空きを作れないと、中のアプリはその場で止められる。', 0), p('この終わり方を <b>OOMKilled</b>（メモリが足りずに止められた）という。', 1600), p('kubelet は、同じ Pod の中でコンテナを起こし直す。別のノードには移さない。最初はすぐ起こす。', 3200), p('でも上限は同じなので、また上限に届いて落ちる。', 4800), p('次からは、起こす前に待つ。落ちるたびに、待ち時間を倍に延ばしていく。', 8000), p('この待っている状態を <b>CrashLoopBackOff</b> という。直すのは「上限を上げる」か「使う量を減らす」。起こし直すだけでは直らない。', 12800)], 
      callout: ['注意', 'CrashLoopBackOff は原因ではなく、「待っている」という状態の名前。原因は、前に落ちた時の記録にある。'], 
      changes: [['~', 'web-c：Running → OOMKilled（137）→ 起こし直し × 2'], ['~', '待ち時間 0（すぐ）→ 10 → 20 s']],
      deep: '<p>web-c の <code>limits.memory</code> は 256 Mi。超えると cgroup の中でカーネルの OOM killer がプロセスを殺す。終了コードは 137（128 + 9：SIGKILL）。kubelet は restartPolicy: Always で起こし直す。1 回目はすぐ起こし、2 回目からは待つ。待ちは 10 → 20 → 40 → 80 → 160 → 300 s（上限 5 分）。起こし直した回数は <code>kubectl get pod</code> の RESTARTS（再起動の回数）に出る。原因は describe の Last State と <code>logs --previous</code> で見る。</p><p>上限は cgroup v2 の <code>memory.max</code> に書かれる。超えるとカーネルが cgroup 内で oom_kill を起こす（ノード全体の OOM とは別）。待ち時間は 10 s から倍になり 300 s で止まり、10 分間問題なく動けば元に戻る（Kubernetes の Pod のライフサイクルの説明。2026-12-08 確認）。終了コード 137 は「外から SIGKILL」なので、上限が原因かは Reason: OOMKilled で見分ける。</p>', 
      draw(t) { let s = base({ t, links: this.links, hl: ['kn2'], cpuAdd: { n2: .5 }, names: { api: ['API', ''] } }); s += pod(slot('n2', 0), 'web-a', 'ready', { s: nsc('n2') });
        // 上がる区間（1.2 秒）：[始まり, 何回目の起こし直しか]。上がり切ると落ちる
        const cyc = [[0, 0], [4800, 1], [9600, 2]]; let st = 'run', mem = 120, lab = 'Running';
        cyc.forEach(([a, i]) => { if (t >= a) { mem = lerp(120, 256, Lin(t, a + (i ? 400 : 0), 1200)); if (t >= a + 1600) { st = 'dead'; lab = 'OOMKilled ・ exit 137'; } else { st = 'run'; lab = `Running（起こし直し ${i} 回）`; } } });
        const waitAt = [[3200, 0], [8000, 10], [12800, 20]]; let wait = null; for (const [a, w] of waitAt) if (t >= a && (a === 12800 || t < a + 1600)) wait = [a, w];
        if (t >= 12800) { st = 'dead'; lab = 'CrashLoopBackOff'; mem = 0; } else if (wait) { st = 'dead'; lab = wait[1] ? '待っている' : '落ちた'; mem = 0; }
        // kubelet → API の書き戻し（シーケンス図の矢印と同じ時刻）
        for (const a of [1600, 6400, 11200, 12800]) if (t >= a && t < a + 1200) s += pk3([KL('n2'), top('api')], P(t, a, 1200));
        const c = slot('n2', 1); s += pod(c, 'web-c', st, { label: lab, s: nsc('n2') }); const k = UIK;
        for (const a of [1600, 6400, 11200]) if (t >= a && t < a + 1200) s += pulse(c[0], c[1], t, C.red, 30, { iso: true });
        const bx = c[0] - 60 * k, by = c[1] - 54 * nsc('n2') - 64 * k; if (!wait && t < 12800) s += R(bx, by, 120 * k, 10 * k, { r: 5 * k, fill: 'var(--ln)', stroke: 'var(--ink)', sw: k }) + R(bx, by, 120 * k * mem / 256, 10 * k, { r: 5 * k, fill: mem > 240 ? C.red : C.orange, stroke: 'none' }) + T(c[0], by - 8 * k, `メモリ ${Math.round(mem)} / 256 Mi`, { a: 'middle', size: 12.5, w: 800, mono: true, halo: true });
        if (wait) s += clock(c[0] - 40 * k, c[1] - 80 * k, wait[1] ? `${wait[1]} s 待つ` : 'すぐ起こす', wait[1] >= 20 ? C.red : C.orange);
        const X0 = 20, Y = 80; s += card(X0, Y, [['起こし直すまでの待ち（秒）', 'var(--mut)'], [''], [''], ['上限 300 s・10 分無事で戻る', 'var(--dim)']], { w: 250, lh: 26, size: 13.5 });
        const waits = [10, 20, 40, 80, 160, 300]; const tot = waits.reduce((a, b) => a + b, 0); let x = X0 + 14 * k; const ww0 = 222 * k;
        // 待ちの帯：いま待っている区間を赤く、済んだ区間をだいだい、まだの区間を薄く
        waits.forEach((w, i) => { const ww = ww0 * w / tot; const shown = i < 2 && t >= waitAt[i + 1][0]; const cur = !!wait && wait[1] === w; s += bar3d(x, Y + 42 * k, ww - 4 * k, 28 * k, cur ? C.red : shown ? C.orange : C.gray, { op: shown ? 1 : .3, dx: 5 * k }); if (ww > 24 * k) s += T(x + ww / 2, Y + 61 * k, w, { a: 'middle', size: 12.5, mono: true, w: 800, fill: shown ? 'var(--ink)' : 'var(--dim)' }); x += ww; });
        return s; } },
    { kind: 'fail', short: 'ノードが消える', title: '失敗：ノードが黙ると、待ってから別の所で作り直す', cam: [0, 0, 1000, 600], layout: { etcd: [130, 135, .5], api: [350, 125, .55], ctrl: [610, 125, .56], sched: [865, 130, .48], n2: [240, 422, .66], n3: [760, 422, .66] }, links: [['etcd', 'api', 'both'], ['api', 'ctrl', 'watch']], dur: 14400,
      metrics: { want: '3', ready: '3', rs: '0 回', bo: '—' },
      now: [[0, 'node-3 の電源が落ち、Lease が止まる'], [1600, '知らせの無い時間を数える'], [3200, '決まった時間に届き、NotReady にする'], [4800, 'web-b はしばらく残って待つ'], [6400, '時間切れで web-b を追い出す'], [8000, 'controller が Pod の紙を作る'], [9600, 'scheduler が web-e を node-2 に'], [11200, 'kubelet が web-e を起こす'], [12800, 'web-e が Ready になる']],
      paras: [p('node-3 の kubelet は、何秒かごとに <b>Lease</b>（生きている印）を書く。電源が落ちると、それが止まる。', 0), p('controller-manager の中の、ノードを見張る係が、知らせの無い時間を数える。', 1600), p('知らせの無い時間が決まった長さを超えると、node-3 を <b>NotReady</b>（使えない）にする。そして「近寄るな」の印 <b>taint</b> を付ける。', 3200), p('Pod は、この印にしばらく耐える。すぐ消すと、一時的な切断でも作り直してしまうため。', 4800), p('待ちが過ぎると、web-b は追い出される。', 6400), p('ReplicaSet の係が「足りない」と見て、Pod の紙を作る。', 8000), p('scheduler が node-2 に置き、node-2 の kubelet が起こす。', 9600), p('web-e が Ready になり、数が元に戻る。', 12800)], deep: '<p>数える時間は node-monitor-grace-period（既定 50 s。v1.32 から。v1.31 までは 40 s）。付く taint は <code>node.kubernetes.io/unreachable:NoExecute</code> で、Pod は既定で 300 s 耐える（tolerationSeconds）。作り直しまでは 50 s ＋ 300 s ＋ 起こす時間で、約 6 分。</p>', 
      callout: ['代償', '設定を変えない時の値（既定）のままだと、NotReady まで待ち、さらに耐える時間を待つ。ノードが止まってから作り直しまで、合わせて<b>約 6 分</b>。速くしたいなら、耐える時間を短くする。ただし短すぎると、一時的な切断でも動いてしまう。'], 
      changes: [['~', 'node-3：Ready → NotReady'], ['-', 'web-b を追い出した'], ['+', 'web-e を node-2 に作った']],
      draw(t) { const nr = t >= 3200; let s = base({ t, names: SHORT, links: this.links, hl: t >= 1600 && t < 4800 ? ['ctrl'] : t >= 6400 && t < 9600 ? ['ctrl'] : t >= 9600 && t < 11200 ? ['sched'] : t >= 11200 ? ['kn2'] : [], act: t >= 3200 && t < 4400 ? ['ctrl', 'api'] : t >= 8000 && t < 9200 ? ['ctrl', 'api'] : null, notReady: nr ? ['n3'] : [], cpuAdd: { n2: .5 + (t >= 10800 ? .25 : 0), n3: t < 7600 ? .25 : 0 } });
        s += pod(slot('n2', 0), 'web-a', 'ready', { s: nsc('n2') }) + pod(slot('n2', 1), 'web-c', 'ready', { s: nsc('n2') });
        // Lease：kubelet から API へ向かう点が、途中で止まって消える
        const k3 = KL('n3'), a3 = top('api', 0); if (t < 1200) s += pkt(mix(k3, a3, .5 * P(t, 0, 1200)), C.green, { op: 1 - P(t, 900, 300) }); if (t >= 900) { const q = mix(k3, a3, .5); s += `<g style="opacity:${P(t, 900, 300)}">${cross(q[0], q[1], 8 * UIK, C.red, { flat: true })}</g>`; }
        const n3 = pos('n3');
        if (t >= 1600 && t < 3200) s += clock(n3[0] - 80, n3[1] - 150, `知らせなし ${Math.round(lerp(0, 50, Lin(t, 1600, 1200)))} s`, C.red);
        if (nr) s += badge(n3[0], n3[1] - 175, 'taint unreachable:NoExecute', C.red, { center: true, mono: true, op: P(t, 3200, 300) });
        if (t < 7600) s += pod(slot('n3', 0), 'web-b', nr ? 'unk' : 'ready', { s: nsc('n3'), op: t >= 6400 ? 1 - P(t, 6400, 1200) : 1 });
        if (t >= 4800 && t < 6400) s += clock(n3[0] - 80, n3[1] - 130, `耐える ${Math.round(lerp(0, 300, Lin(t, 4800, 1200)))} / 300 s`, C.orange);
        if (t >= 8000 && t < 9600) s += pod(TRAY(1), '', 'obj', { r: 24, op: P(t, 8000, 1200) }) + badge(pos('ctrl')[0] - 170, pos('ctrl')[1] + 95, 'want 3 ・ have 2', C.orange, { center: true, mono: true, op: P(t, 8000, 300) });
        if (t >= 9600) { const kk = P(t, 9600, 1200); s += pod(along(toSlot('n2', 2, TRAY(1)), kk), kk > .98 ? 'web-e' : '', t >= 11200 ? (t >= 12800 ? 'ready' : 'create') : 'pend', { s: lerp(.45, nsc('n2'), kk) }); }
        return s; } },
    { kind: 'ops', short: 'describe', title: '運用：describe の Events を、出した部品に結ぶ', cam: [0, 0, 1000, 600], layout: { api: [560, 120, .55], sched: [840, 130, .6], n2: [700, 395, .8] }, links: [], dur: 9600,
      metrics: { want: '3', ready: '2', rs: '2 回', bo: '40 s' },
      now: [[0, 'Scheduled は scheduler が出した'], [1600, 'Pulling は kubelet が出した'], [3200, 'Created も kubelet'], [4800, 'Started も kubelet'], [6400, 'BackOff も kubelet が出した'], [8000, '原因は Last State：OOMKilled']],
      paras: [p('kubectl describe で Pod を詳しく見ると、<b>Events</b> が出る。<b>どの部品が</b>何をしたかの記録だ。各行の From（出した者）の欄に、部品の名前がある。それを見ると、図のどこで起きたかが分かる。Scheduled は scheduler が出した。', 0), p('Pulling・Created・Started は、node-2 の kubelet が出した。順に、イメージを取る・コンテナを作った・起こした、の意味。', 1600), p('BackOff も kubelet。待ち時間を延ばして起こし直している。', 6400), p('原因は Events ではなく、その上の <b>Last State</b>（前に止まった時の様子）にある。ここに OOMKilled とあれば、上限の問題だと分かる。', 8000)], deep: '<p>打つのは <code>kubectl describe pod web-c</code>。Last State は <code>Terminated ・ Reason: OOMKilled ・ Exit Code: 137</code>。前のログは <code>kubectl logs web-c --previous</code>。ふるいの理由（Pending）や、イメージ・ボリューム・CNI の問題（ContainerCreating）も Events に出る。</p>', 
      callout: ['目安', '状態が Pending（置き場が未定）のまま → scheduler の Events を見る。ContainerCreating（起こしている途中）のまま → kubelet を見る。起こし直しを繰り返す → Last State と、前に落ちたコンテナが出した記録（ログ）を見る。'], 
      changes: [['+', 'Events と部品の対応']],
      draw(t) { let s = base({ t, links: this.links, hl: t < 1600 ? ['sched'] : ['kn2'], cpuAdd: { n2: .5 } }); s += pod(slot('n2', 0), 'web-a', 'ready', { s: nsc('n2'), label: '' }) + pod(slot('n2', 1), 'web-c', 'dead', { label: 'CrashLoopBackOff', s: nsc('n2') });
        const rows = [['Last State: Terminated', C.red, 8000], ['  Reason:    OOMKilled', C.red, 8000, 'pod'], ['  Exit Code: 137', C.red, 8000], ['Events:', '#9aa3b2', 0], ['Scheduled  default-scheduler', '#9fd3a8', 0, 'sched'], ['Pulling    kubelet', '#9fd3a8', 1600, 'k'], ['Created    kubelet', '#9fd3a8', 3200, 'k'], ['Started    kubelet', '#9fd3a8', 4800, 'k'], ['BackOff    kubelet', '#f2a7a7', 6400, 'k']];
        const X = 20, Y = 84, k = UIK; s += card(X, Y, rows.map(([a, c, at]) => [a, c, P(t, at, 300)]), { dark: true, w: 290, lh: 28, size: 14 });
        // 線は、いまの行の 1 本だけを伸ばし（1.2 秒）、前の行の線は薄く残す
        rows.forEach(([a, c, at, tgt], i) => { if (tgt && t >= at) { const to = tgt === 'sched' ? top('sched', 0) : tgt === 'k' ? KL('n2') : slot('n2', 1); const y = Y + (9 + (i + 1) * 28 - 9) * k; const later = rows.some((r, j) => j !== i && r[3] && r[2] > at && t >= r[2]); s += line(partial([[X + 290 * k, y], to], P(t, at, 1200)), { c: c === '#f2a7a7' || c === C.red ? C.red : C.orange, w: 2, dash: '5 4', op: later ? .35 : 1 }); } });
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：3 つのループが差を埋め続ける', cam: [0, 0, 1000, 600], layout: { kubectl: [90, 135, .5], api: [350, 130, .55], etcd: [170, 262, .42], ctrl: [830, 125, .55], sched: [610, 262, .45], n2: [250, 440, .6], n3: [750, 440, .6] }, links: [['kubectl', 'api'], ['api', 'etcd', 'both'], ['api', 'ctrl', 'watch'], ['api', 'sched', 'watch']], dur: 8000,
      now: [[0, '書く：kubectl が受付に渡す'], [1600, '回る 1：controller が数を合わせる'], [3200, '回る 2：scheduler が置き場を決める'], [4800, '回る 3：kubelet が起こして見張る']],
      paras: [p('<b>書く</b>：kubectl → apiserver → etcd。望む状態を帳簿に書くだけ。', 0), p('<b>回る</b>：3 つのループ。controller は数を合わせる。scheduler は置き場を決める。kubelet は起こして見張る。どれも受付（apiserver）を watch で観て、比べて、差だけ動く。', 1600), p('<b>落ちたら</b>：コンテナは、kubelet が待ちを延ばしつつ起こし直す。ノードが黙ったら、待ってから追い出し、別のノードで作り直す。', 4800)], deep: '<p>ノードは 50 s（v1.32 から）で NotReady、300 s で追い出し、ReplicaSet が作り直す。</p>', 
      callout: ['教えるとき', '「誰が命令したか」ではなく「どのループが差を見たか」で考えると、障害の Events が読める。'],
      changes: [['+', '書く・回る・落ちたら']],
      draw(t) { const hl = t < 1600 ? ['kubectl', 'api', 'etcd'] : t < 3200 ? ['ctrl'] : t < 4800 ? ['sched'] : ['kn2', 'kn3']; let s = base({ t, links: this.links, hl, names: { kubectl: [OB.kubectl.f, ''], etcd: [OB.etcd.f, ''], api: [OB.api.f, ''], sched: [OB.sched.f, ''] }, act: t < 1200 ? ['kubectl', 'api'] : t >= 1600 && t < 2800 ? ['api', 'ctrl'] : t >= 3200 && t < 4400 ? ['api', 'sched'] : null, cpuAdd: { n2: .5, n3: .25 } }); s += startPods();
        if (t < 1600) s += doc(fly([top('kubectl'), top('api')], t, 0, 1200), 'web.yaml', C.green);
        [['ctrl', '数を合わせる', 1600, 0, -60], ['sched', '置き場を決める', 3200, 180, 40]].forEach(([id, w, a, dx, dy]) => { const q = top(id, 0); if (t >= a) s += badge(q[0] + dx, q[1] + dy, w, C.blue, { center: true, size: 13.5, op: P(t, a, 400) }); });
        // kubelet の札（強調で青）の左に回る印。「起こして見張る」は実況と kubelet の札の説明が言う（札を足すと狭い図で重なる）
        ['n2', 'n3'].forEach((id) => { const q = KL(id); s += `<g style="opacity:${P(t, 4800, 400)}">` + loopIcon(q[0] - 56 * UIK, q[1] - 8 * UIK, t, C.blue, 12, t >= 4800) + '</g>'; });
        return s; } }
  ];
  // ---- 試す ----
  function plan(Pm) { const cap = Math.floor(2048 / Pm.lim); const sched = Math.min(Pm.rep, Pm.nodes * cap); const pend = Pm.rep - sched; const oom = Pm.peak > Pm.lim;
    let tt = 0, b = 10, n = 0; if (oom) while (true) { tt += 15; if (tt > 600) break; n++; tt += b; b = Math.min(300, b * 2); }
    return { cap, sched, pend, oom, per: n, total: n * sched }; }
  const lab = { title: '置ける数と、落ち続けるかを決めるもの', cam: [0, 0, 1000, 600],
    intro: 'ノード 1 台に web 用の空き 2 Gi（2,048 Mi）がある。Pod 1 つの requests = limits を決め、アプリが使うメモリの山を動かす。置けない Pod は Pending、山が上限を超える Pod は OOMKilled を繰り返す（10 分で数える）。',
    params: [{ k: 'rep', label: 'replicas', min: 1, max: 12, step: 1, v: 4, unit: '' }, { k: 'lim', label: 'メモリ上限（1 Pod）', min: 128, max: 1024, step: 64, v: 256, unit: ' Mi' }, { k: 'peak', label: 'アプリの山', min: 100, max: 900, step: 50, v: 300, unit: ' Mi' }, { k: 'nodes', label: 'ノードの数', min: 2, max: 4, step: 1, v: 3, unit: ' 台' }],
    results(Pm) { const r = plan(Pm); return [['置けた Pod', r.sched + ' 個'], ['Ready で居続ける', (r.oom ? 0 : r.sched) + ' 個', 'ready'], ['Pending', r.pend + ' 個'], ['1 Pod の 10 分の落ちた回数', r.per + ' 回'], ['全体の再起動（10 分）', r.total + ' 回', 'rs'], ['1 台に置ける数', r.cap + ' 個'], ['望む数', Pm.rep + '', 'want']]; },
    preds: [{ q: '上限 256 Mi・山 300 Mi のまま、replicas を 4 → 8 にすると？', opts: ['再起動が止まる', '再起動の合計が倍になる', '変わらない'], ans: 1, why: 'どの Pod も同じ上限で落ちる。数を増やしても 1 つ当たりの足りなさは直らない。', tryit: '上限を 320 Mi 以上にして 0 回になるのを見る' },
      { q: '上限 1024 Mi・ノード 3 台・replicas 8 だと Pending は？', opts: ['0 個', '2 個', '5 個'], ans: 1, why: '1 台に 2,048 ÷ 1,024 = 2 個、3 台で 6 個。残り 2 個は置き場がない。', tryit: 'ノードを 4 台にして Pending が 0 になるのを見る' }],
    draw(Pm, t) { const r = plan(Pm); const N = Pm.nodes; const gap = 16, X0 = 40, W = (920 - gap * (N - 1)) / N, Y0 = 200, H = 370; let s = '';
      s += slab(20, 20, 960, 160, { r: 16 }) + T(40, 50, `Pod 1 つ：上限 ${Pm.lim} Mi ・ 山 ${Pm.peak} Mi`, { size: 16, w: 800 });
      s += T(40, 74, r.oom ? `山が上限を ${Pm.peak - Pm.lim} Mi 超える → どの Pod も OOMKilled を繰り返す` : `山は上限に ${Pm.lim - Pm.peak} Mi 余る → 落ちない`, { size: 13, w: 700, fill: r.oom ? C.red : C.green });
      s += T(40, 104, 'Pending（置き場がない）', { size: 12, w: 700, fill: r.pend ? C.purple : 'var(--dim)' });
      for (let i = 0; i < r.pend; i++) s += pod([58 + i * 40, 140], '', 'obj', { r: 16 });
      if (!r.pend) s += T(40, 144, 'なし', { size: 12, fill: 'var(--dim)' });
      let idx = 0; const cnt = (n) => Math.floor(r.sched / N) + (n < r.sched % N ? 1 : 0);
      for (let n = 0; n < N; n++) { const x = X0 + n * (W + gap); const here = cnt(n); s += slab(x, Y0, W, H, { r: 16 }) + T(x + 14, Y0 + 26, `node-${n + 1}`, { size: 14, w: 800, mono: true });
        const used = here * Pm.lim; s += R(x + 14, Y0 + 40, W - 28, 8, { r: 4, fill: 'var(--ln)', stroke: 'none' }) + R(x + 14, Y0 + 40, (W - 28) * used / 2048, 8, { r: 4, fill: C.teal, stroke: 'none' }) + T(x + 14, Y0 + 64, `メモリ ${used} / 2048 Mi`, { size: 11, mono: true, fill: 'var(--mut)' });
        const cols = Math.max(1, Math.floor((W - 20) / 64)); for (let j = 0; j < here; j++) { const cx = x + 44 + (j % cols) * 64, cy = Y0 + 120 + Math.floor(j / cols) * 70; const ph = ((t + (idx + j) * 530) % 2600) / 2600; const st = r.oom ? (ph < .55 ? 'run' : ph < .7 ? 'dead' : 'create') : 'ready';
          s += pod([cx, cy], 'w' + (idx + j + 1), st, { r: 26, label: '' }); }
        idx += here; }
      return s; } };
  // ---- やってみる ----
  const PODN = ['checkout-6c9f8-x2kq', 'checkout-6c9f8-p7tw', 'checkout-6c9f8-m4zd'];
  const tr = { cam: [0, 0, 1000, 600], layout: { n2: [290, 370, .7], n3: [720, 370, .7] }, ps: 'ops@admin:~$', who: '決済チーム', req: 'checkout の Pod が何度も再起動していて、時々 502 が出る。原因を見つけて直して。',
    cards: ['kubectl get pods -l app=checkout', 'kubectl describe pod ' + PODN[0], 'kubectl logs ' + PODN[0] + ' --previous', 'kubectl top pod -l app=checkout', 'kubectl set resources deploy/checkout --requests=memory=512Mi --limits=memory=512Mi', 'kubectl rollout status deploy/checkout', 'kubectl get events --sort-by=.lastTimestamp'],
    refs: [['kubectl', 'https://kubernetes.io/docs/reference/kubectl/'], ['Pod の一生', 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/'], ['リソース', 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'], ['kube-controller-manager（node-monitor-grace-period）', 'https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/'], ['v1.32 の変更（PR #126287）', 'https://github.com/kubernetes/kubernetes/pull/126287']],
    tasks: [{ t: 'Pod の状態を見る', ok: (s) => s.f.get }, { t: '落ちた理由を describe で見る', ok: (s) => s.f.desc }, { t: '落ちる直前のログを見る', ok: (s) => s.f.logs }, { t: 'メモリの上限を上げる', ok: (s) => s.f.set }, { t: '入れ替えが終わり、全部 Running か確かめる', ok: (s) => s.f.get2 }],
    init: () => ({ lines: [{ o: '# 本番クラスタ。checkout は replicas 3、上限 256Mi', k: 'd' }], hist: [], f: {}, fixed: false, rolled: false }),
    metrics: (s) => ({ want: '3', ready: s.rolled ? '3' : '1', rs: s.rolled ? '0 回' : '14 回', bo: s.rolled ? '—' : '160 s' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      if (/^kubectl get (pods?|po)( -l app=checkout)?( -o wide)?$/.test(c)) { s.f.get = true; if (s.rolled) { s.f.get2 = true; return { out: [o('NAME                        READY   STATUS    RESTARTS   AGE'), ...['5b7d2-q9vn', '5b7d2-k3xs', '5b7d2-w8hd'].map((n) => o(`checkout-${n}          1/1     Running   0          ${40 + n.length}s`, 'h'))] }; }
        return { out: [o('NAME                        READY   STATUS             RESTARTS        AGE'), o(PODN[0] + '   0/1     CrashLoopBackOff   5 (82s ago)     12m', 'e'), o(PODN[1] + '   1/1     Running            4 (3m ago)      12m'), o(PODN[2] + '   0/1     OOMKilled          5 (9s ago)      12m', 'e')] }; }
      if (c.startsWith('kubectl describe pod')) { s.f.desc = true; return { out: [o('Limits:    memory: ' + (s.fixed ? '512Mi' : '256Mi')), o('Last State:  Terminated', 'e'), o('  Reason:     OOMKilled', 'e'), o('  Exit Code:  137', 'e'), o('Events:'), o('  Normal   Pulled   kubelet  Container image "shop/checkout:2.4.1" already present'), o('  Warning  BackOff  kubelet  Back-off restarting failed container checkout', 'e'), o('# 上限 256Mi で殺されている（137 = 128 + SIGKILL 9）', 'd')] }; }
      if (c.startsWith('kubectl logs')) { if (!/--previous|-p\b/.test(c)) return { out: [o('INFO starting checkout 2.4.1'), o('# 今のコンテナは起きたばかり。落ちる前を見るには --previous', 'd')] }; s.f.logs = true; return { out: [o('INFO cache warmup: loading 180000 price rows'), o('INFO cache warmup: 61% (heap 231MiB)'), o('INFO cache warmup: 88% (heap 252MiB)'), o('# ここで途切れている：起動時の読み込みで上限に届く', 'd')] }; }
      if (c.startsWith('kubectl top pod')) return { out: [o('NAME                        CPU(cores)   MEMORY(bytes)'), o(PODN[1] + '   210m         249Mi', 'e'), o('# 動いている Pod も上限ぎりぎり', 'd')] };
      if (/^kubectl set resources (deploy|deployment)\/checkout .*--limits=memory=(\d+)(Mi|Gi)/.test(c)) { const m = c.match(/--limits=memory=(\d+)(Mi|Gi)/); const mi = +m[1] * (m[2] === 'Gi' ? 1024 : 1); if (mi < 320) return { out: [o('deployment.apps/checkout resource requirements updated'), o('# ' + mi + 'Mi では起動時の山（約 300Mi）に足りない', 'e')] }; s.fixed = true; s.f.set = true; return { out: [o('deployment.apps/checkout resource requirements updated', 'h'), o('# 新しい ReplicaSet が作られ、1 つずつ入れ替わる', 'd')] }; }
      if (c.startsWith('kubectl rollout status')) { if (!s.fixed) return { out: [o('Waiting for deployment "checkout" rollout to finish: 1 of 3 updated replicas are available...', 'e'), o('# 上限を直していないので終わらない', 'd')] }; s.rolled = true; return { out: [o('Waiting for deployment "checkout" rollout to finish: 1 of 3 updated replicas are available...'), o('Waiting for deployment "checkout" rollout to finish: 2 of 3 updated replicas are available...'), o('deployment "checkout" successfully rolled out', 'h')] }; }
      if (c.startsWith('kubectl get events')) return { out: [o('LAST SEEN  TYPE     REASON    OBJECT                     MESSAGE'), o('9s         Warning  BackOff   pod/' + PODN[0] + '  Back-off restarting failed container', 'e'), o('2m         Normal   Killing   pod/' + PODN[2] + '  Container checkout ...', 'e')] };
      if (c === 'help') return { out: [o('使える命令：下の見本を押すと入る')] };
      return { out: [o('この場面では使えない命令（help）', 'e')] }; },
    draw(s, t) { let st = base({ t, hl: s.rolled ? [] : ['kn2', 'kn3'], cpuAdd: { n2: .5, n3: .25 } });
      const posn = [['n2', 0], ['n3', 0], ['n2', 1]];
      posn.forEach(([n, i], j) => { if (s.rolled) { st += pod(slot(n, i), 'new-' + (j + 1), 'ready', { s: nsc(n) }); return; } const ph = ((t + j * 900) % 3000) / 3000; const state = j === 1 ? (ph < .8 ? 'run' : 'dead') : ph < .45 ? 'create' : ph < .6 ? 'run' : 'dead'; st += pod(slot(n, i), 'chk-' + (j + 1), state, { s: nsc(n), label: state === 'dead' ? 'OOMKilled' : state === 'create' ? '待って起こす' : 'Running' }); });
      st += badge(500, 80, s.rolled ? '上限 512 Mi ・ 新しい ReplicaSet' : '上限 256 Mi ・ 起動時に約 300 Mi 使う', s.rolled ? C.green : C.red, { center: true, size: 14 });
      if (s.fixed && !s.rolled) st += badge(500, 120, '入れ替え待ち：rollout status で見届ける', C.orange, { center: true, size: 13 });
      return st; } };
  const quiz = [{ k: 'order', q: 'kubectl apply から、コンテナが動くまでを順に並べる', items: ['apiserver が etcd に書く', 'ReplicaSet のループが Pod の紙を作る', 'scheduler が置くノードを決める', 'kubelet がコンテナを起こす', 'readiness が通り Ready になる'], shuffled: ['kubelet がコンテナを起こす', 'scheduler が置くノードを決める', 'readiness が通り Ready になる', 'apiserver が etcd に書く', 'ReplicaSet のループが Pod の紙を作る'], why: '書く → 紙を作る → 置き場を決める → 起こす → Ready。どれも別の部品の別のループ。' },
    { k: 'hit', q: 'Pod をどのノードに置くか決める部品はどれ？', hits: ['api', 'etcd', 'sched', 'ctrl'], ans: 'sched', why: 'kube-scheduler。ふるい（Filter）と点（Score）で決め、nodeName を書く（bind）だけをする。' },
    { k: 'pick', q: 'Last State が Terminated・Exit Code 137。意味は？', opts: ['アプリが 137 を返して終わった', '外から SIGKILL で殺された（128 + 9）。Reason が OOMKilled なら上限', 'イメージが見つからない'], ans: 1, why: '128 + シグナル番号。9 は SIGKILL。Reason: OOMKilled なら cgroup のメモリ上限。' },
    { k: 'num', q: 'CrashLoopBackOff の待ちが 10 → 20 → 40 s と来た。次は何秒？', ans: 80, why: '倍に延びる。上限は 300 s。' },
    { k: 'pick', q: 'ノードが電源ごと落ちた。そこにあった Pod を別のノードで作り直すのは？', opts: ['落ちたノードの kubelet', 'taint で追い出された後、ReplicaSet のループ', 'scheduler が自分で気づいて動かす'], ans: 1, why: 'kubelet は落ちている。node controller が NotReady と taint、300 s 後に追い出し、ReplicaSet が足りない分を作り、scheduler が置き場を決める。' }];
  function drawQuiz(t, hits, a, q) { let s = base({ t, links: [['kubectl', 'api'], ['api', 'etcd', 'both'], ['api', 'sched', 'watch'], ['api', 'ctrl', 'watch']] });
    hits.forEach((id) => { const o = at(id); if (!o) return; const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 80) * o.s, (fd + 80) * o.s, C.blue, { f: 14, id }) + pulse(o.x, o.y, t, C.blue, 34, { iso: true }); });
    if (a && q && q.k === 'hit') { const o = at(q.ans); const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 80) * o.s, (fd + 80) * o.s, C.green, { f: 24 }); } return s; }
  const TERMS = {
    server: { t: 'サーバ', m: ['サーバ', 'マシン'], d: 'ネットワークの向こうで、頼まれた仕事をし続けるコンピュータ。' },
    container: { t: 'コンテナ', m: ['コンテナ'], d: 'アプリと、それが動くのに要る物（ライブラリなど）をひとまとめにして、どのサーバでも同じように動かせるようにした箱。' },
    pod: { t: 'Pod', m: ['Pod'], d: 'Kubernetes が動かす最小の単位で、中に 1 つ（時に複数）のコンテナが入る。図では六角の柱。' },
    node: { t: 'ノード', m: ['ノード', 'node-'], d: 'Pod を実際に動かすサーバ 1 台。図では緑の台。' },
    cluster: { t: 'クラスタ', m: ['クラスタ'], d: '何台ものノードと、それをまとめて管理する部品の集まり。' },
    k8s: { t: 'Kubernetes', m: ['Kubernetes'], d: 'たくさんのサーバの上で、コンテナを決めた数だけ動かし続けてくれる仕組み。落ちたら勝手に戻す。' },
    kubectl: { t: 'kubectl', m: ['kubectl'], d: 'Kubernetes に命令を送るための道具（コマンド）。あなたの端末で打つ。' },
    yaml: { t: 'YAML（web.yaml）', m: ['YAML', 'web.yaml'], d: '設定を書くための書き方の一つ。ここでは Deployment の紙に「web を 3 つ動かしたい」と書いたファイル。' },
    apply: { t: 'apply', m: ['apply'], d: '「この紙に書いた通りの状態にして」という kubectl の命令。' },
    desired: { t: '望む状態', m: ['望む状態'], d: '「こうなっていてほしい」という目標（例：web が 3 つ）。今の状態とずれていたら、Kubernetes が直す。' },
    deploy: { t: 'Deployment', m: ['Deployment'], d: '「このアプリを何個動かすか・どう入れ替えるか」を書く設定の種類。' },
    replicas: { t: 'replicas', m: ['replicas', '望む数'], d: '同じ Pod をいくつ動かすかの数。ここでは 3。' },
    rs: { t: 'ReplicaSet', m: ['ReplicaSet'], d: 'Pod の数を replicas に合わせ続ける係の設定。Deployment の係が作る。' },
    api: { t: 'kube-apiserver', m: ['apiserver'], d: 'Kubernetes のただ 1 つの受付。命令も状態の読み書きも、全部ここを通る。' },
    etcd: { t: 'etcd', m: ['etcd'], d: '望む状態と今の状態を記録しておく帳簿（データベース）。apiserver だけが直接さわる。' },
    sched: { t: 'kube-scheduler', m: ['scheduler'], d: '置き場所が決まっていない Pod を見つけて、どのノードで動かすかを決める係。' },
    ctrl: { t: 'controller-manager', m: ['controller-manager', 'controller'], d: '「望む数」と「今の数」を比べ続け、足りなければ Pod の紙を作る係（制御ループの集まり）。' },
    kubelet: { t: 'kubelet', m: ['kubelet'], d: '各ノードにいる係。自分のノードに来た Pod のコンテナを起こし、見張り、状態を報告する。' },
    loop: { t: '制御ループ', m: ['ループ'], d: '「観る → 比べる → 差を埋める」を繰り返し続ける仕組み。Kubernetes の部品はみなこの形。' },
    watch: { t: 'watch', m: ['watch'], d: '「変わったらすぐ知らせて」と頼んでおく仕組み。部品は apiserver に頼み、知らせが来たら動く。' },
    cpu: { t: 'CPU 要求', m: ['CPU', '要求', 'requests'], d: '「この Pod は計算の力をこれだけ使う」という予約。scheduler はこの合計で入るかを判断する。' },
    mem: { t: 'メモリ上限（limits）', m: ['メモリ上限', 'メモリの上限', 'limits', '上限 256'], d: '「このコンテナはメモリをここまでしか使ってはいけない」という線。超えると強制的に止められる。' },
    mib: { t: 'Mi・Gi', m: ['Mi', 'Gi'], d: 'メモリの量の単位で、読みはメビとギビ。1 メビは 1,048,576 バイト、1 ギビはその 1,024 倍。' },
    oom: { t: 'OOMKilled', m: ['OOMKilled', 'OOM'], d: 'メモリ不足（Out Of Memory）で、カーネルにプロセスを強制終了された状態。' },
    exitcode: { t: '終了コード', m: ['終了コード', 'exit', 'Exit Code'], d: 'プロセスが終わる時に残す番号。0 は正常、137 は外から強制終了（SIGKILL）された印。' },
    backoff: { t: 'CrashLoopBackOff', m: ['CrashLoopBackOff', 'BackOff', '再試行'], d: '落ちては起こし直すのを繰り返しているので、次に起こすまで待っている状態の名前。原因ではない。' },
    ready: { t: 'Ready', m: ['Ready'], d: '起動して、検査を決めていればそれにも通り、客を受けてよい状態。' },
    probe: { t: 'readiness probe', m: ['readiness probe', 'readiness', 'probe'], d: 'kubelet が「客を受けられるか」を定期的に確かめる検査（例：GET /healthz）。' },
    image: { t: 'イメージ', m: ['イメージ', 'nginx'], d: 'コンテナの元になる、アプリ一式を固めたファイル。ここから起動する。' },
    taint: { t: 'taint', m: ['taint'], d: 'ノードに付ける「近寄るな」の印。NotReady のノードには自動で付き、Pod が追い出される。' },
    notready: { t: 'NotReady', m: ['NotReady'], d: 'ノードが Pod を受けられないと見なされた状態。知らせが途絶えた時のほか、kubelet が不調を伝えた時も出る。' },
    events: { t: 'Events', m: ['Events', 'describe'], d: 'どの部品が何をしたかの記録。kubectl の「詳しく見る」命令で読める。' },
    runtime: { t: 'containerd', m: ['containerd', 'コンテナランタイム'], d: 'ノードの上でコンテナを実際に起こす係。kubelet から頼まれて動く。' },
    cri: { t: 'CRI', m: ['CRI'], d: 'kubelet がコンテナを起こす係に頼む時の決まった話し方。' },
    cni: { t: 'CNI', m: ['CNI'], d: 'Pod に IP アドレスを配り、ネットワークにつなぐ係の決まり。' },
    kernel: { t: 'カーネル', m: ['カーネル'], d: 'OS の中心の部分。メモリや CPU を配り、決まりを破ったプロセスを止める。' },
    cgroup: { t: 'cgroup', m: ['cgroup'], d: 'プロセスの組ごとに、使えるメモリや CPU の上限を決めるカーネルの仕組み。' },
    oomk: { t: 'OOM killer', m: ['OOM killer'], d: 'メモリが上限を超えた時に、プロセスを選んで止めるカーネルの係。' },
    lease: { t: 'Lease', m: ['Lease'], d: 'kubelet が数秒ごとに書き直す「生きている」印。止まるとノードが黙ったと分かる。' },
    restart: { t: '再起動（RESTARTS）', m: ['再起動'], d: 'コンテナが落ちた後、kubelet が起こし直した回数。' },
    n1: { t: 'node-1', m: [], d: 'ノード（サーバ）1 台目。重いバッチ処理で CPU がほぼ埋まっている。' },
    n2: { t: 'node-2', m: [], d: 'ノード（サーバ）2 台目。' }, n3: { t: 'node-3', m: [], d: 'ノード（サーバ）3 台目。' }
  };
  const TALIAS = {};
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', cam: [0, 0, 1000, 600], dur: 7200,
    layout: { kubectl: [150, 430, .9], api: [460, 440, .85], n2: [790, 440, .62] }, links: [['kubectl', 'api'], ['api', 'n2']],
    metrics: { want: '3', ready: '3', rs: '0 回', bo: '—' },
    terms: ['server', 'container', 'pod', 'node', 'cluster', 'k8s', 'kubectl', 'apply', 'yaml', 'deploy', 'desired', 'replicas'],
    now: [[0, 'kubectl は命令を送る道具'], [1600, 'apply は書いた通りにして'], [3200, '-f はファイルから読む'], [4800, 'web.yaml は望む状態の紙']],
    paras: [p('このレッスンは、サーバの上でアプリを動かし続ける仕組み Kubernetes の中身を追う。あなたは<b>望む状態</b>を紙（YAML）に書き、上の黒い札の<b>コマンド</b>で渡すだけ。毎日打つ形なので、最初に部分ごとの意味をそろえる。', 0), p('アプリは<b>コンテナ</b>という箱に入れて動かす。', 1600), p('Kubernetes はコンテナを <b>Pod</b>（図の六角の柱）という単位で扱う。Pod は<b>ノード</b>（サーバ・緑の台）の上で動く。どこで動かすかは Kubernetes が決める。', 3200), p('図の真ん中の、平たく大きな六角の台が Kubernetes の受付。Pod の細い柱とは別の物。右の台がノードで、上に Pod が乗っている。', 4800)], deep: '<p>打つ形は <code>kubectl apply -f web.yaml</code>。-f は「このファイルから読む」の意味。web.yaml には <code>replicas: 3</code>（web を 3 つ）と書く。</p>', 
    callout: ['たとえると', 'あなたは店長。YAML は「棚に商品を 3 つ並べておいて」というメモ。Kubernetes は店員たちで、減ったら補充し、棚が壊れたら別の棚に並べ直す。'], 
    changes: [['+', '登場する物：kubectl・Kubernetes の受付・ノード・Pod']],
    draw(t) { let s = base({ t, links: this.links, hl: ['api'], noCpu: true, names: { api: ['Kubernetes の受付', 'kube-apiserver'], kubectl: ['kubectl', '命令を送る道具'] } }); s += pod(slot('n2', 0), 'Pod', 'ready', { s: nsc('n2'), label: '' }) + pod(slot('n2', 1), 'Pod', 'ready', { s: nsc('n2'), label: '' }) + pod(slot('n2', 3), 'Pod', 'ready', { s: nsc('n2'), label: '' });
      // 上の端の「いま：」の行（画面の上で 10〜40px）の下に置く。部分の札は 1.6 秒ごとに 1 つ
      s += anatomyFit(500, 80 + 36 * UIK, [['kubectl', '#9aa3b2', '命令を送る道具', 'kubectl'], [' ', null], ['apply', '#7fb2ff', '書いた通りにして', 'apply'], [' ', null], ['-f', '#f5b46b', 'ファイルから読む'], [' ', null], ['web.yaml', '#8fd6a8', '望む状態を書いた紙', 'yaml']], t, { center: true, step: 800, rows: [0, 0, 1, 0, 2, 0, 0] });
      return s; } };
  steps.unshift(INTRO);
  withNow(steps);
  // シーケンス図（learn-standard.md 23.4）。step は言葉のステップを足した後の番号、at は now の時刻
  const LN = { kubectl: ['kubectl', C.gray], api: ['API', C.teal], etcd: ['etcd', C.purple], ctrl: ['controller', C.blue], sched: ['scheduler', C.blue], kl: ['kubelet', C.green], kl3: ['kubelet', C.green] };
  const m = (from, to, label, step, at, d) => ({ from: LN[from][0], to: LN[to][0], label, step, at, c: LN[from][1], d });
  const seq = { lanes: [...new Map(Object.values(LN).map((x) => [x[0], x])).values()], msgs: [
    { ...m('kl', 'api', 'web-a 追い出し', 1, 0, 'node-2 の kubelet が web-a を追い出し、API に書く'), only: true }, { ...m('api', 'ctrl', 'watch', 1, 1600, 'controller が watch で知り、望む 3・今 2 の差を見つける'), only: true }, { ...m('ctrl', 'api', 'Pod を作る', 1, 3200, 'controller が差の 1 つ分、Pod の紙を API に書く'), only: true }, { ...m('sched', 'api', 'bind web-d', 1, 4800, 'scheduler が web-d の置き場を node-3 と書く'), only: true }, { ...m('kl3', 'api', 'Ready（n3）', 1, 6400, 'node-3 の kubelet が web-d を起こし、Ready と書く'), only: true },
    m('kubectl', 'api', 'apply', 2, 0, 'kubectl が web.yaml を HTTP で送る'), m('api', 'api', '認証・認可', 2, 1600, 'API の中で、認証・認可・受付制御を通す'), m('api', 'etcd', '書く', 2, 3200, 'API が望む状態を etcd に書く'), m('api', 'kubectl', '201 Created', 2, 4800, '書けたという返事。まだ何も動いていない'),
    m('api', 'ctrl', 'watch', 3, 0, 'controller は watch で変化の知らせを受ける'), m('ctrl', 'api', 'ReplicaSet', 3, 1600, 'Deployment の controller が ReplicaSet を書く'), m('ctrl', 'ctrl', '比べる 3:0', 3, 3200, 'ReplicaSet の controller が、望む 3・今 0 と比べる'), m('ctrl', 'api', 'Pod × 3', 3, 4800, '望む 3・今 0 の差だけ、Pod の紙を書く'),
    m('api', 'sched', 'watch', 4, 0, 'scheduler は watch で置き場未定の Pod を知る'), m('sched', 'sched', 'ふるい', 4, 1600, 'CPU が足りない node-1 を外す'), m('sched', 'api', 'bind web-a', 4, 4800, 'web-a の nodeName を node-2 と書く'), m('sched', 'api', 'bind web-b', 4, 6400, 'web-b の nodeName を node-3 と書く'), m('sched', 'api', 'bind web-c', 4, 8000, 'web-c の nodeName を node-2 と書く'),
    m('api', 'kl', 'watch', 5, 0, 'kubelet は watch で自分宛ての Pod を知る'), m('kl', 'kl', '① sandbox', 5, 1600, 'sandbox を作り、CNI から IP をもらう'), m('kl', 'kl', '② イメージ', 5, 3200, 'イメージ nginx:1.27 を取る'), m('kl', 'kl', '③ 起こす', 5, 4800, 'コンテナを起こす（Running）'), m('kl', 'kl', '④ probe', 5, 6400, 'readiness probe（GET /healthz）が通る'), m('kl', 'api', 'Ready', 5, 8000, 'kubelet が起こした Pod の状態を書き戻す'),
    m('kl', 'api', 'OOMKilled', 6, 1600, 'kubelet が、上限で殺されたと書く'), m('kl', 'kl', 'すぐ起こす', 6, 3200, '1 回目は待たずに起こし直す'), m('kl', 'kl', '起こし直す', 6, 4800, 'web-c がまた動き出す（1 回目）'), m('kl', 'api', 'OOMKilled 2', 6, 6400, '起こし直したが、また上限で殺された'), m('kl', 'kl', '10 s 待つ', 6, 8000, '2 回目からは待つ。初めは 10 s'), m('kl', 'kl', '起こし直す 2', 6, 9600, '10 s 待ってから起こし直す（2 回目）'), m('kl', 'api', 'OOMKilled 3', 6, 11200, '3 回目も上限で殺された'), m('kl', 'api', 'BackOff', 6, 12800, 'CrashLoopBackOff：次は倍の 20 s 待つ'),
    { ...m('kl3', 'api', 'Lease（n3）', 7, 0, '数秒ごとの生きている印。電源が落ちて届かない'), lost: true }, m('ctrl', 'ctrl', '数える 50 s', 7, 1600, 'node controller が、知らせの無い時間を数える'), m('ctrl', 'api', 'NotReady', 7, 3200, '50 s に届き、node-3 を NotReady にし taint を付ける'), m('ctrl', 'ctrl', '耐えて待つ', 7, 4800, 'web-b が taint に耐える時間を待つ（既定 300 s）'), m('ctrl', 'api', '追い出す', 7, 6400, '300 s 耐えても戻らないので web-b を追い出す'), m('ctrl', 'api', 'Pod を作る', 7, 8000, 'ReplicaSet の controller が Pod の紙を作り直す'), m('sched', 'api', 'bind web-e', 7, 9600, '作り直した Pod を node-2 に結ぶ'), m('kl', 'kl', '起こす（n2）', 7, 11200, 'node-2 の kubelet が web-e を起こす'), m('kl', 'api', 'Ready（n2）', 7, 12800, 'web-e が Ready になったと書き戻す')
  ], marks: [] };
  // 運用（8）とまとめ（9）：いまのステップに矢印が無いので、前の矢印を指す。番号は名前から引く
  const mi = (step, label) => seq.msgs.findIndex((x) => x.step === step && x.label === label);
  seq.marks = [
    { step: 8, at: 0, msg: mi(4, 'bind web-c') }, { step: 8, at: 1600, msg: mi(5, '② イメージ') }, { step: 8, at: 3200, msg: mi(5, '③ 起こす') }, { step: 8, at: 4800, msg: mi(5, '③ 起こす') }, { step: 8, at: 6400, msg: mi(6, 'BackOff') }, { step: 8, at: 8000, msg: mi(6, 'OOMKilled') },
    { step: 9, at: 0, msg: mi(2, 'apply') }, { step: 9, at: 1600, msg: mi(3, 'Pod × 3') }, { step: 9, at: 3200, msg: mi(4, 'bind web-a') }, { step: 9, at: 4800, msg: mi(5, 'Ready') }
  ];
  LESSONS.push({ terms: TERMS, termAlias: TALIAS, id: 'k8s-101', bridge: [{ id: 'ctr-001', t: 'イメージから動かす', lines: ['前のレッスンで、イメージ（アプリを固めた元の型）からコンテナを 1 つ動かした。', 'ここでは、たくさんのコンテナを動かし続ける仕組みを見る。'] }], tab: 'Kubernetes（制御ループ）', color: C.teal, kick: 'コンテナ基盤 ・ 段 2（仕組み）・ 見せ方：クラスタと制御ループ', title: 'Pod が落ちても戻るのはなぜか',
    goal: '望む状態・3 つのループ・待ち時間の伸び方で、Pod の起動と復旧を説明し、Events から原因の部品を当てられる',
    metrics: [{ k: 'want', label: '望む数' }, { k: 'ready', label: 'Ready' }, { k: 'rs', label: '再起動' }, { k: 'bo', label: '次の再試行' }],
    legend: [['Ready', C.green], ['起動中', C.orange], ['落ちた', C.red], ['置き場未定の紙', C.purple], ['他の Pod', C.gray]], scene: true, steps, seq, lab, tr, quiz, drawQuiz, quizCam: [0, 0, 1000, 600], quizLayout: { kubectl: [120, 330, .72], api: [330, 190, .72], etcd: [560, 330, .72], sched: [770, 180, .72], ctrl: [860, 430, .66] }, note: 'Kubernetes は命令でなく、望む状態と今の差を 3 つのループが埋め続ける' });
})();
