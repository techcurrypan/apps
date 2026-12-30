// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-005：機械学習の 3 つの型（全 7 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：Google「What is Machine Learning?」、Sutton と Barto の強化学習の本（第 2 版の草稿）、JDLA G検定シラバス。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-038.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const K = () => UIK;
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };
  const onTop = (L, x0, y0, z, sc, inner) => { const o = L(x0, y0, z); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} ${(L.ey[0] * sc).toFixed(4)} ${(L.ey[1] * sc).toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };
  const fz = (s) => (13.5 * K()) / Math.max(.3, s); // 板に貼る字：画面の上で 13.5px 以上になる大きさ

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-005.test.ts が確かめる） ----
  // 教師あり：気温から、サンダルの売れる数を当てる。「気温 − b」の b を、見本との外れが一番小さくなる数に決める
  const DAYS = [[20, 5], [24, 7], [28, 12], [32, 16]], BAD_DAYS = DAYS.map(([x, y]) => [x, y === 12 ? 2 : y]); // [気温, 売れた数]。BAD：12 を 2 と書き間違えた見本
  const fit = (d) => d.reduce((a, [x, y]) => a + x - y, 0) / d.length; // 外れの 2 乗の合計が一番小さい b は、「気温 − 数」の平均
  const predict = (d, x) => x - fit(d);
  const NEWT = 26, B_0 = 20, B_FIT = fit(DAYS); // B_0：学ぶ前の仮の数
  // 教師なし：客の記録。[1 年に来る回数, 1 回に払う額（千円）]
  const GUESTS = [[1, 9], [2, 10], [3, 8], [10, 3], [11, 4], [12, 2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 近い点どうしを集める：1 人目から始め、一番離れた客を次の中心に選ぶ → 近い中心へ分ける → 真ん中を取り直す、を変わらなくなるまで
  const group = (p, k) => { let c = [p[0]]; while (c.length < k) c.push(p.reduce((m, q) => (Math.min(...c.map((z) => dist(z, q))) > Math.min(...c.map((z) => dist(z, m))) ? q : m), p[0]));
    let r = []; for (let n = 0; n < 20; n++) { const z = p.map((q) => c.reduce((b, v, i) => (dist(v, q) < dist(c[b], q) ? i : b), 0)); if (z.join() === r.join()) break; r = z; c = c.map((v, i) => { const m = p.filter((_, j) => r[j] === i); return m.length ? [0, 1].map((d) => m.reduce((a, q) => a + q[d], 0) / m.length) : v; }); }
    return r; };
  const G2 = group(GUESTS, 2), G3 = group(GUESTS, 3);
  // 強化学習：倉庫のロボットが、棚へ行く 3 つの道を試す。報酬は、人が決めた「10 − 歩数」
  const ROADS = [8, 6, 4], RN = ['A', 'B', 'C'], point = (n) => 10 - n;
  const choose = (tried, f = point) => ROADS.slice(0, tried).reduce((b, n, i) => (f(n) > f(ROADS[b]) ? i : b), 0); // 試した道の中で、点が一番多い道

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    person: { k: 'person', c: C.teal, term: 'person' },
    days: { k: 'days', c: C.blue, term: 'sample' },
    cards: { k: 'cards', c: C.blue, term: 'record' },
    map: { k: 'map', c: C.orange, term: 'cluster' },
    field: { k: 'field', c: C.orange, term: 'field' },
    score: { k: 'score', c: C.orange, term: 'reward' },
    head: { k: 'head', c: C.orange, term: 'model' },
    boxes: { k: 'boxes', c: C.green, term: 'boxes' }
  };
  const at = (id) => { const q = scnPos(id); return q && q.op > .01 ? { ...OB[id], ...q, id } : null; };

  // ---- 物を描く（o.bare：自分の台を描かない） ----
  const base = (ob, w, d, o) => (o.bare ? '' : padR(ob.x, ob.y, w * ob.s, d * ob.s, C.gray, { f: 7, r: 26 * ob.s, id: ob.id }));
  // モデル：考える頭（目とアンテナのあるロボットの頭だけ。体は無い）
  function drawHead(ob, o = {}) { const { x, y, s } = ob, c = o.c || C.orange; const L = localProj(x, y, s);
    const a = L(0, 0, 104), b = L(0, 0, 124);
    return base(ob, 150, 130, o) + rprism(rrectPts(-34, -30, 68, 60, 12), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-12, -12, 24, 24, 6), 8, 12, C.gray, { topPct: 30, shadow: false }, L) +
      rprism(rrectPts(-46, -34, 92, 68, 16), 20, 84, c, { topPct: 20, shadow: false }, L) +
      onFront(L, -46, 34, 104, s, `<rect x="12" y="14" width="68" height="52" rx="12" fill="#fffdf8" ${SK}/><circle cx="32" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><circle cx="60" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><path d="M34 54h24" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`) +
      `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INKC}" stroke-width="2"/><circle cx="${b[0]}" cy="${b[1]}" r="${6 * s}" fill="${o.lit ? C.yellow : '#fffdf8'}" stroke="${INKC}" stroke-width="${1.4 * s}"/>`; }
  // 人：正解を付ける係の人（ai-184 と同じ形）
  function drawPerson(ob, oo = {}) { const { x, y, s } = ob, c = ob.c || C.teal; const L = localProj(x, y, s); const o = { shadow: false }, skin = '#f0c8a0';
    const hy = y - 116 * s, r = 23 * s;
    return base(ob, 120, 120, oo) +
      rprism(rrectPts(-19, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + rprism(rrectPts(3, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + // 脚
      rprism(rrectPts(-35, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + rprism(rrectPts(-22, -12, 44, 24, 10), 32, 58, c, { topPct: 26, ...o }, L) + rprism(rrectPts(22, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + // 腕と胴
      `<circle cx="${x}" cy="${hy}" r="${r}" fill="${skin}" stroke="${INKC}" stroke-width="${1.5 * s}"/>` +
      `<path d="M${x - r} ${hy + r * .1}C${x - r * 1.15} ${hy - r * 1.35} ${x + r * 1.15} ${hy - r * 1.35} ${x + r} ${hy + r * .1}C${x + r * .7} ${hy - r * .45} ${x + r * .1} ${hy - r * .3} ${x - r * .3} ${hy - r * .55}C${x - r * .55} ${hy - r * .3} ${x - r * .8} ${hy - r * .2} ${x - r} ${hy + r * .1}Z" fill="#4b3a2f" stroke="${INKC}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>` +
      `<circle cx="${x - r * .3}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><circle cx="${x + r * .42}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><path d="M${x - r * .15} ${hy + r * .5}q${r * .22} ${r * .2} ${r * .45} 0" fill="none" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linecap="round"/>`; }
  // 立てた板：字の表。w・h：板の大きさ、rows：板に貼る絵
  function drawBoard(ob, w, h, inner, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, w + 26, 110, o) + rprism(rrectPts(-w / 2 - 4, -22, w + 8, 44, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-w / 2, -6, w, 12, 5), 8, h, o.c || C.orange, { topPct: 28, shadow: false }, L) + onFront(L, -w / 2, 6, h + 8, s, `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="5" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${inner}`); }
  let BS = 1; // いま描いている板の大きさ。小さい板でも、字は画面の上で 12px 以上にする（Q-3）
  const tx = (x, y, w, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" style="font-size:${Math.max(o.z || 19, 17.2 / BS).toFixed(2)}px;font-weight:800;fill:${o.c || INKC}">${w}</text>`;
  const row = (y, w, c, op = .55) => `<rect x="8" y="${y}" width="${w}" height="28" rx="5" fill="${c}" opacity="${op}"/>`;
  // 見本の板：気温と、売れた数（正解）。o.n：出す行の数、o.d：中身、o.hl：光らせる行、o.col：正解の列を光らせる
  const drawDays = (ob, o = {}) => { BS = ob.s; const d = o.d || DAYS, n = o.n ?? d.length; return drawBoard(ob, 156, 142, (o.col ? `<rect x="76" y="8" width="70" height="126" rx="5" fill="${C.yellow}" opacity=".55"/>` : '') + tx(40, 27, '気温', { a: 'middle' }) + tx(110, 27, '正解', { a: 'middle', c: '#1f7a4d' }) + `<path d="M10 34H146M76 10V132" stroke="${INKC}" stroke-width="1.4"/>` + d.slice(0, n).map(([x, y], i) => (o.hl === i ? row(36 + i * 25, 140, C.yellow) : '') + tx(40, 56 + i * 25, `${x}℃`, { a: 'middle' }) + tx(110, 56 + i * 25, `${y} 足`, { a: 'middle', c: y === DAYS[i][1] ? INKC : '#c0392b' })).join(''), { ...o, c: C.blue }); };
  // 見本の板（メール）：文と、係（正解）。o.n：書いた行の数
  const MAILS = [['返したい', '返品'], ['いつ届く', '配送'], ['届かない', '配送']];
  const drawMails = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 156, 142, tx(52, 27, 'メール', { a: 'middle' }) + tx(124, 27, '正解', { a: 'middle', c: '#1f7a4d' }) + `<path d="M10 34H146M99 10V132" stroke="${INKC}" stroke-width="1.4"/>` + MAILS.slice(0, o.n ?? 3).map(([m, a], i) => tx(52, 62 + i * 31, m, { a: 'middle' }) + tx(124, 62 + i * 31, a, { a: 'middle' })).join(''), { ...o, c: C.blue }); };
  // 客の記録の束：1 枚に、来る回数と払う額だけが書いてある。正解の欄は無い
  const drawCards = (ob, o = {}) => { BS = ob.s; const L = localProj(ob.x, ob.y, ob.s), back = (y) => rprism(rrectPts(-58, y, 116, 6, 4), 8, 96, C.blue, { topPct: 30, shadow: false }, L); return base(ob, 156, 130, o) + rprism(rrectPts(-68, -44, 136, 88, 12), 0, 8, C.gray, { topPct: 10 }, L) + back(-32) + back(-16) + back(0) + onFront(L, -58, 6, 104, ob.s, `<rect x="4" y="4" width="108" height="88" rx="4" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>` + tx(58, 26, '客の記録', { a: 'middle' }) + `<path d="M10 34H106" stroke="${INKC}" stroke-width="1.4"/>` + tx(58, 56, '年 1 回', { a: 'middle' }) + tx(58, 80, '9 千円', { a: 'middle' })); };
  // 客の地図：右ほど来る回数が多く、奥ほど払う額が多い。o.n：置いた客の数、o.g：まとまりの番号、o.ring：輪の濃さ
  const GC = [C.purple, C.green, C.blue]; // まとまりの色：コンピュータが新しく作った物
  const drawMap = (ob, o = {}) => { const { x, y, s } = ob, L = localProj(x, y, s), n = o.n ?? 6, g = o.g, W = 184, D = 132; const pos = ([a, b]) => [-W / 2 + 16 + ((a - 1) / 11) * (W - 32), D / 2 - 16 - ((b - 2) / 8) * (D - 32)];
    let q = base(ob, W + 24, D + 24, o) + rprism(rrectPts(-W / 2, -D / 2, W, D, 14), 0, 12, C.orange, { topPct: 8 }, L) + onTop(L, -W / 2, -D / 2, 12, s, [1, 2, 3].map((i) => `<path d="M${(W * i) / 4} 6V${D - 6}M6 ${(D * i) / 4}H${W - 6}" stroke="${INKC}" stroke-width=".8" opacity=".25"/>`).join('') + `<path d="M10 ${D - 6}H${W - 12}M${W - 20} ${D - 11}l8 5l-8 5M6 ${D - 10}V12M1 20l5 -8l5 8" fill="none" stroke="${INKC}" stroke-width="2"/>`);
    if (g && (o.ring ?? 1) > .01) q += `<g style="opacity:${o.ring ?? 1}">` + [...new Set(g)].map((k) => { const m = GUESTS.filter((_, i) => g[i] === k).map(pos), c = [0, 1].map((d) => m.reduce((a, v) => a + v[d], 0) / m.length), r = Math.max(...m.map((v) => dist(v, c))) + 15; return onTop(L, 0, 0, 13, s, `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${GC[k]}" fill-opacity=".22" stroke="${GC[k]}" stroke-width="3.4"/>`); }).join('') + '</g>';
    return q + GUESTS.slice(0, n).map((v, i) => [pos(v), i]).sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]).map(([v, i]) => { const c = L(v[0], v[1], 20); return `<circle cx="${c[0]}" cy="${c[1]}" r="${8.5 * s}" fill="${g && (o.ring ?? 1) > .5 ? GC[g[i]] : C.yellow}" ${SK}/><circle cx="${c[0] - 2.6 * s}" cy="${c[1] - 2.6 * s}" r="${2.4 * s}" fill="#fffdf8" opacity=".9"/>`; }).join(''); };
  // 倉庫：左の入口から右の棚へ、道が 3 本。1 マスが 1 歩。o.road：いまの道、o.k：進んだ割合、o.hl：光らせる道
  const CELL = 38, ptsOf = (r) => { const y = 2 - r; return [[0, 0], [0, y], [4, y], [4, 0]].map(([a, b]) => [-84 + a * CELL, 42 - b * CELL]); };
  const along = (r, k) => { const p = ptsOf(r); let left = ROADS[r] * CELL * k; for (let i = 0; i < 3; i++) { const d = dist(p[i], p[i + 1]); if (left <= d && d > 0) return [0, 1].map((n) => lerp(p[i][n], p[i + 1][n], left / d)); left -= d; } return p[3]; };
  function drawBot(L, p, s) { const M = (x, y, z) => L(p[0] + x, p[1] + y, z), a = M(0, 0, 58), b = M(0, 0, 68); const box = (x, y, w, d, r) => rrectPts(p[0] + x, p[1] + y, w, d, r);
    return rprism(box(-15, -11, 30, 22, 6), 12, 8, C.gray, { topPct: 20, shadow: false }, L) + rprism(box(-13, -10, 26, 20, 6), 20, 18, C.blue, { topPct: 24, shadow: false }, L) + rprism(box(-11, -9, 22, 18, 5), 38, 20, C.gray, { topPct: 14, shadow: false }, L) + [-5, 5].map((x) => { const e = M(x, 9, 48); return `<circle cx="${e[0]}" cy="${e[1]}" r="${2.8 * s}" fill="${C.orange}" stroke="${INKC}" stroke-width="${s}"/>`; }).join('') + `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INKC}" stroke-width="1.6"/><circle cx="${b[0]}" cy="${b[1]}" r="${3.4 * s}" fill="${C.orange}" stroke="${INKC}" stroke-width="${s}"/>`; }
  const drawField = (ob, o = {}) => { const { x, y, s } = ob, L = localProj(x, y, s), W = 216, D = 132, p = o.road === undefined ? [-84, 42] : along(o.road, o.k ?? 1);
    const way = (r) => { const q = ptsOf(r).map(([a, b]) => `${a + W / 2} ${b + D / 2}`).join('L'); return `<path d="M${q}" fill="none" stroke="${o.hl === r ? C.orange : INKC}" stroke-width="${o.hl === r ? 6 : 2}" ${o.hl === r ? '' : 'stroke-dasharray="4 5" opacity=".55"'} stroke-linejoin="round"/>`; };
    const wall = (yy) => rprism(rrectPts(-64, yy - 4, 112, 8, 3), 12, 12, C.gray, { topPct: 14, shadow: false }, L), goal = rprism(rrectPts(76, 18, 26, 40, 4), 12, 34, C.green, { topPct: 24, shadow: false }, L);
    return base(ob, W + 20, D + 24, o) + rprism(rrectPts(-W / 2, -D / 2, W, D, 14), 0, 12, C.orange, { topPct: 8 }, L) + onTop(L, -W / 2, -D / 2, 12, s, [0, 1, 2].map((r) => [r, o.hl === r]).sort((a, b) => a[1] - b[1]).map(([r]) => way(r)).join('')) +
      wall(-15) + (p[1] < 20 ? drawBot(L, p, s) : '') + wall(23) + (p[1] >= 20 ? drawBot(L, p, s) : '') + goal; };
  // 点の表：道ごとにもらった報酬。o.n：試した道の数、o.f：点の付け方
  const drawScore = (ob, o = {}) => { BS = ob.s; const n = o.n ?? 3, f = o.f || point; return drawBoard(ob, 146, 118, RN.map((w, i) => (o.hl === i ? row(9 + i * 34, 130, C.yellow) : '') + tx(14, 31 + i * 34, `道 ${w}`) + tx(128, 31 + i * 34, i < n ? `${f(ROADS[i])} 点` : '？', { a: 'end' })).join(''), o); };
  // 靴の箱：仕入れる数だけ積む
  const drawBoxes = (ob, o = {}) => { const { x, y, s } = ob, L = localProj(x, y, s), n = Math.round(o.n ?? 10); let q = base(ob, 156, 130, o) + rprism(rrectPts(-68, -46, 136, 92, 12), 0, 8, C.gray, { topPct: 10 }, L); for (let i = 0; i < n; i++) { const lv = Math.floor(i / 6), j = i % 6; q += rprism(rrectPts(-60 + (j % 3) * 41, -36 + Math.floor(j / 3) * 38, 36, 32, 3), 8 + lv * 24, 22, C.green, { topPct: 34, shadow: false }, L); } return q; };
  const DRAW = { person: drawPerson, days: (ob, o = {}) => (o.mail ? drawMails(ob, o) : drawDays(ob, o)), cards: drawCards, map: drawMap, field: drawField, score: drawScore, head: drawHead, boxes: drawBoxes };

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).x - at(b).x);
    for (const id of ids) { const q = at(id); s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k](q, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
    return s; }
  const hump = (t, a, d) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI)); // 0 → 1 → 0
  const hop = (t, a, h = 26) => (t < a || t > a + 600 ? 0 : h * Math.sin(((t - a) / 600) * Math.PI)); // その場で 1 回はねる
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は実物で描く（B-15）：封筒・気温の札・靴の写真・点のメダル。札は物と 1 つの組にする
  const env = (q, s = .62) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-36, -4, 72, 8, 3), 0, 52, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -36, 4, 52, s, `<rect x="3" y="3" width="66" height="46" rx="3" fill="#fffdf8" ${SK}/><path d="M4 5L36 28L68 5" fill="none" ${SK}/>`); };
  const slip = (q, w, c = C.blue, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-50, -4, 100, 8, 3), 0, 50, c, { topPct: 30, shadow: false }, L) + onFront(L, -50, 4, 50, s, `<rect x="3" y="3" width="94" height="44" rx="3" fill="#fffdf8" ${SK}/>` + tx(50, 35, w, { a: 'middle', z: 27 })); };
  const photo = (q, s = .62) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-42, -4, 84, 8, 3), 0, 62, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -42, 4, 62, s, `<rect x="3" y="3" width="78" height="56" rx="3" fill="#dfe8ef" ${SK}/><path d="M14 44V20q7 6 14 4q6 12 28 13q12 2 12 9v4H14Z" fill="#e8b04a" ${SK}/><path d="M36 30l8 8m0 -9l-8 10" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>`); };
  const medal = (q) => `<circle cx="${q[0]}" cy="${q[1] - 20}" r="15" fill="${C.yellow}" ${SK}/><circle cx="${q[0]}" cy="${q[1] - 20}" r="10" fill="none" stroke="${INKC}" stroke-width="1.2"/><path d="M${q[0] - 10} ${q[1] - 7}l-3 14l8 -4l3 -7M${q[0] + 10} ${q[1] - 7}l3 14l-8 -4l-3 -7" fill="${C.red}" ${SK}/>`;
  const carry = (q, w, c, o = {}) => { const g = [q[0], q[1] - 18]; return `<g data-term="${o.term || 'input'}" style="cursor:help">${o.kind === 'mail' ? env(g) : o.kind === 'photo' ? photo(g) : o.kind === 'medal' ? medal(g) : slip(g, o.w || '26℃', c)}${say(q, w, c, 1, '')}</g>`; };
  // a から d ミリ秒で、from から to へ渡る。着いたら消える（keep：着いた所に残る）
  const send = (t, a, d, from, to, w, c, o = {}) => { const k = P(t, a, d); return t < a || (k >= 1 && !o.keep) ? '' : carry(arc(from, to, o.h || 0, k), w, c, o); };
  // 物の名前は真下（B-5）。物と 1 つの組にし、どちらに指を置いても同じ説明が出る。0.97 倍の物は台が大きいので、少し下げる
  const nm = (ob, w) => tagS(ob.x, 452, w, { op: nameIn(), dot: ob.c, size: 17 });
  const named = (s, ...list) => list.reduce((a, [ob, w]) => a.replace(`<!--${ob.id}-->`, () => nm(ob, w)), s);

  // ---- 図の中の説明：図と一緒に伸び縮みする札（窓の大きさが変わっても重ならない） ----
  // いまの動き（now の 1 つ）で出た札だけ、青い太い枠にする：ap で始まりの時刻を渡し、note がいまの動きの間かを見る（D-38・U-66）
  let BEAT = null, AT = null, NOW = 0;
  // 物の名前の札は、前の場面の物が消えてから出す（消えていく物の上に、次の物の名前を重ねない）
  const NAME_AT = 500, nameIn = () => clamp((NOW - NAME_AT) / 350);
  const ap = (t, a, d = 400) => { AT = a; return P(t, a, d); };
  const fixed = (f) => function (t) { const u = UIK; UIK = 1; NOW = t; const n = (this && this.now) || []; let i = 0; while (i < n.length - 1 && t >= n[i + 1][0]) i++; BEAT = n.length ? [n[i][0], i < n.length - 1 ? n[i + 1][0] : Infinity] : null; try { return f.call(this, t); } finally { UIK = u; BEAT = null; AT = null; } };
  function note(x, y, w, title, lines, c, op = 1) { const on = BEAT && AT !== null && AT >= BEAT[0] && AT < BEAT[1]; AT = null; if (op <= .01) return ''; const h = 40 + lines.length * 25; let s = `<g data-note="1" style="opacity:${op.toFixed(3)}"><rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" rx="12" style="fill:var(--ink);opacity:.16"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" style="fill:var(--pn);stroke:${on ? 'var(--acc)' : 'var(--ink)'};stroke-width:${on ? 3.4 : 1.6}"/><rect x="${x + 12}" y="${y + 13}" width="6" height="18" rx="3" style="fill:${c}"/>` + T(x + 26, y + 29, title, { size: 17.5, w: 800 });
    lines.forEach((ln, i) => { const [tx, col] = Array.isArray(ln) ? ln : [ln]; s += T(x + 14, y + 55 + i * 25, tx, { size: 17, w: 600, fill: col || 'var(--ink)' }); }); return s + '</g>'; }
  const link = (a, b, da, db) => line([[a.x + da * a.s, a.y + 14], [b.x - db * b.s, b.y + 14]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 * Math.min(a.op, b.op) });
  // PREP：結論 → 理由 → 具体例 → 結論（B-28・D-41）
  // 結論の札：図の一番上に出したままにし、最後の動きでもう一度青い枠にして、注意の 1 文 more を足す。a0：最初に出す時刻（図の動きが終わってから）
  const concl = (t, end, title, line1, mx = 0, more = '', a0 = B(0) + 1100) => note(20, 50, 960, '結論　' + title, [line1], C.orange, t >= end ? (ap(t, end), 1) : ap(t, a0, 400)) + (more && t >= end ? T(mx, 105, more, { size: 17, w: 700, fill: C.red, op: P(t, end, 500) }) : '');
  const reason = (t, title, line1) => note(20, 122, 960, '理由　' + title, [line1], C.teal, ap(t, B(1) + 1100, 400));
  const OUT = [70, 258]; // 客の頼みは、いつも図の左の外から来る
  const Y4 = 370, L4 = (a, b, c, d) => ({ [a]: [140, Y4, .86], [b]: [380, Y4, .86], [c]: [620, Y4, .86], [d]: [860, Y4, .86] });
  const L3 = (a, b, c) => ({ [a]: [168, 378, .97], [b]: [500, 378, .97], [c]: [832, 378, .97] });
  const N4 = [24, 264, 504, 744], N3 = [20, 352, 684]; // 下の札の左の端
  const TOP = 208; // 答え・渡す物の札：物の真上
  const Z3 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[168, 500, 832][i], 370, s]])), Z4 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[140, 380, 620, 860][i], 364, s]])); // 板は高く、床は広いので、物ごとに大きさを決める
  const num = (n) => String(Math.round(n * 10) / 10);

  // 1：3 つの型とは
  const S_WHAT = { kind: 'intro', short: '3 つの型とは', title: '機械学習の 3 つの型：学ぶ時に渡す物で分かれる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '機械学習の 3 つの型は、学ぶ時に渡す物で分かれる',
    layout: Z3(['days', .78], ['map', .92], ['field', .82]),
    metrics: { say: '正解・データ・報酬', ans: '当てる・集める・選ぶ' },
    now: [[0, '結論：渡す物で、3 つに分かれる', '機械学習の 3 つの型とは、教師あり・教師なし・強化学習です。学ぶ時に渡す物で分かれます。学び終えると、相談に合う型を選べます。'],
      [B(1), '理由：渡せる物が、仕事ごとに違うから', '売れた数なら、後で正解が分かります。客の仲間分けには、決まった正解がありません。だから、学び方も変えます。'],
      [B(2), '具体例：教師あり学習は、正解を渡す', '靴の店の例です。気温と、売れた数（正解）を渡します。すると、26℃の日に売れるサンダルの数を当てます。'],
      [B(3), '具体例：教師なし学習は、データだけ渡す', '客の来る回数と、払う額だけを渡します。正解は渡しません。すると、似た客のまとまりが見つかります。'],
      [B(4), '具体例：強化学習は、報酬を渡す', '倉庫のロボットが道を試すたびに、報酬（良さを表す点）を渡します。すると、点の多い道を選ぶようになります。'],
      [B(5), '結論：だから、先に渡せる物を聞く', '3 つの型は、渡す物で分かれます。だから、相談を受けたら、最初に「何を渡せますか」と聞きます。']],
    paras: [p('<b>結論：</b><b>機械学習の 3 つの型</b>とは、<b>教師あり学習</b>・<b>教師なし学習</b>・<b>強化学習</b>です。機械学習は、コンピュータがデータから、分け方や当て方を自分で作る技術でした。その学ぶ時に渡す物が、正解・データだけ・報酬のどれかで、型が分かれます。この回を終えると、会社の相談がどの型かと、最初に何を集めるかを言えるようになります。', 0),
      p('<b>理由：</b>渡せる物が、仕事ごとに違うからです。売れた数は、1 日が終われば正解が分かります。でも「この客は何の仲間か」には、決まった正解がありません。倉庫の一番良い道は、歩いてみるまで分かりません。', B(1)),
      p('<b>具体例：</b>靴の店で考えます。教師あり学習は、気温と売れた数から、明日売れる数を当てます。教師なし学習は、客の記録から、似た客を集めます。強化学習は、倉庫のロボットが、点の多い道を選ぶようになります。学ぶ時に入れるのが<b>渡す物</b>、学んだ後に答えとして出るのが<b>出てくる物</b>です。', B(2)),
      p('<b>結論：</b>だから、相談を受けたら、最初に「何を渡せますか」と聞きます。', B(5))],
    callout: ['試験での問われ方', '「機械学習では、必ず正解を渡す」は誤りです。正解を渡すのは教師あり学習です。教師なし学習はデータだけ、強化学習は報酬を使います。'],
    changes: [['+', '渡す物で型を分ける、という見方']],
    draw: fixed((t) => { const d = at('days'), m = at('map'), f = at('field'); if (!d || !m || !f) return scene();
      const w = t >= B(4) ? P(t, B(4), 600) : 0;
      let s = scene({ of: { days: { col: (t >= 950 && t < 1250) || (t >= B(1) && t < B(1) + 600) }, map: { g: t >= B(3) + 500 ? G2 : null, ring: P(t, B(3) + 500, 400) }, field: { road: 2, k: w, hl: w > 0 ? 2 : -1 } } });
      s = named(s, [d, '気温と売れた数'], [m, '客の地図'], [f, '倉庫のロボット']);
      if (t >= 950 && t < B(1)) s += say([d.x, TOP], '渡す物：正解', C.blue) + (t >= 1300 ? say([m.x, TOP], '渡す物：データだけ', C.blue) : '') + (t >= 1650 ? say([f.x, TOP], '渡す物：報酬', C.blue) : '');
      if (t >= B(1) && t < B(2)) s += say([d.x, TOP], '正解が分かる', C.green) + (t >= B(1) + 600 ? say([m.x, TOP], '決まった正解は無い', C.gray) : '');
      s += send(t, B(2), 500, OUT, [d.x, 268], '26℃の日は？', C.blue) + (t >= B(2) + 550 ? say([d.x, TOP], `答え：${num(predict(DAYS, NEWT))} 足`, C.green) : '');
      if (t >= B(3) && t < B(3) + 500) s += say([m.x, TOP], '近い客を集める', C.orange); if (t >= B(3) + 900) s += say([m.x, TOP], '3 人ずつの、2 つ', C.green);
      if (t >= B(4) + 650) s += say([f.x, TOP], `報酬：${point(4)} 点`, C.green);
      s += concl(t, B(5), '機械学習の 3 つの型は、学ぶ時に渡す物で分かれる', '教師あり学習　／　教師なし学習　／　強化学習', 480, '相談を受けたら、先に「何を渡せますか」と聞く', B(0) + 1200);
      s += reason(t, '渡せる物が、仕事ごとに違うから', '売れた数は、後で正解が分かる。客の仲間分けには、決まった正解が無い');
      s += note(N3[0], 470, 296, '具体例　教師あり学習', ['気温と正解を渡すと', '売れる数を当てる'], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　教師なし学習', ['データだけを渡すと', '似た客のまとまりが出る'], C.purple, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　強化学習', ['試すたびに報酬を渡すと', '点の多い道を選ぶ'], C.orange, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 2：教師あり学習
  const S_SUP = { kind: 'mech', short: '教師あり', title: '教師あり学習：正解つきの見本から、当て方を学ぶ', cam: CAM, dur: B(6) + 1500,
    aim: '教師あり学習とは、正解つきの見本から、当て方を学ぶこと',
    layout: Z3(['days', .78], ['head', .97], ['boxes', .92]),
    metrics: { say: '気温と正解', ans: '売れる数' },
    now: [[0, '結論：正解つきの見本から、当て方を学ぶ', '教師あり学習とは、正解つきの見本から、当て方を学ぶことです。「教師」は、見本に付いた正解のことです。'],
      [B(1), '理由：正解と比べると、外れが分かるから', `学ぶ前の答えは ${24 - B_0} 足、正解は ${DAYS[1][1]} 足でした。${DAYS[1][1] - 24 + B_0} 足の外れです。正解があるので、外れの大きさが分かり、直せます。`],
      [B(2), '具体例：外れが小さくなる数に決める', `この例は「気温 − ある数」で当てます。見本 ${DAYS.length} 日分の外れが一番小さくなるように、ある数を ${B_FIT} に決めました。`],
      [B(3), '具体例：明日の 26℃ を当てる', `明日は ${NEWT}℃ です。${NEWT} − ${B_FIT} で、${predict(DAYS, NEWT)} 足と答えます。見本に無い気温でも、答えが出ます。`],
      [B(4), '具体例：メールの見本に替えて、学ぶ', '係の名前を当てたい時は、見本を替えます。メールに「返品係」「配送係」の正解を付け、別のモデルに学ばせます。'],
      [B(5), '具体例：数だけでなく、種類も当てる', '新しいメール「返品したい」を、返品係と答えます。数でも種類でも、正解つきの見本から学べば、教師あり学習です。'],
      [B(6), '結論：だから、正解を集められるかを聞く', '教師あり学習は、正解から当て方を学びます。だから、始める前に、正解つきの見本を集められるかを聞きます。']],
    paras: [p('<b>結論：</b><b>教師あり学習</b>とは、正解つきの見本から、当て方を学ぶことです。先生が隣に座るのではありません。見本に付いた<b>正解</b>を「教師」と呼びます。正解は、ラベルとも呼びます。', 0),
      p(`<b>理由：</b>正解と比べると、どれだけ外れたかが分かるからです。学ぶ前の仮の数は ${B_0} でした。24℃の日を ${24 - B_0} 足と答え、正解の ${DAYS[1][1]} 足から外れます。外れが分かれば、小さくなる向きへ直せます。`, B(1)),
      p(`<b>具体例：</b>この例のモデルは「気温 − ある数」で当てます。見本 ${DAYS.length} 日分で外れ（2 乗の合計）が一番小さくなるのは、ある数が ${B_FIT} の時です。だから 26℃の日は ${predict(DAYS, NEWT)} 足と答えます。`, B(2)),
      p('<b>具体例：</b>気温で学んだモデルは、メールの係を当てられません。係を当てたい時は、「返品係」「配送係」の正解を付けたメールの見本を用意し、別のモデルに学ばせます。数を当てるのも、種類を当てるのも、正解つきの見本から学ぶので、教師あり学習です。', B(4)),
      p('<b>結論：</b>だから、始める前に、正解つきの見本を集められるかを聞きます。売れた数のように記録に残る正解と、傷の印のように人が 1 つずつ付ける正解があります。人が付ける時は、その時間と費用も見積もります。', B(6))],
    callout: ['試験での問われ方', '「教師あり学習の教師は、AI に付き添う人のこと」は誤りです。見本に付いた正解（ラベル）のことです。正解を付ける仕事は人がすることが多いので、取り違えに気をつけます。'],
    changes: [['+', '正解との外れで、当て方を直す：教師あり学習']],
    draw: fixed((t) => { const d = at('days'), h = at('head'), b = at('boxes'); if (!d || !h || !b) return scene();
      const a = [d.x + 50, 290], z = [h.x - 40, 290], y = [b.x - 20, 290], out = [h.x + 40, 290], set = t >= B(2) + 1050 || t < B(1);
      const mail = t >= B(4), n = t >= B(3) + 1000 && t < B(4) ? predict(DAYS, NEWT) : 0;
      let s = link(d, h, 92, 84) + link(h, b, 84, 92) + scene({ of: { days: { mail, n: mail ? (t < B(4) + 100 ? 0 : t < B(4) + 250 ? 1 : t < B(4) + 400 ? 2 : 3) : 4, hl: t >= B(1) && t < B(2) ? 1 : -1, col: t >= B(1) + 750 && t < B(2) }, head: { lit: (t >= 1650 && t < B(1)) || (t >= B(2) + 700 && t < B(3)) || (t >= B(3) + 450 && t < B(3) + 800) || (t >= B(4) + 950 && t < B(5)) || (t >= B(5) + 500 && t < B(5) + 800) }, boxes: { n } } });
      s = named(s, [d, mail ? '見本：メールと係' : '見本：気温と正解'], [h, mail ? '別のモデル：係を当てる' : 'モデル：当てる頭'], [b, '仕入れる靴']);
      s += send(t, 950, 650, a, z, '見本：24℃・7 足', C.blue, { w: '24℃', term: 'sample' }) + (t >= 1650 && t < B(1) ? say([h.x, TOP], '正解から学ぶ', C.orange) : '');
      if (t >= B(1) && t < B(2)) s += send(t, B(1), 400, a, z, '24℃', C.blue, { w: '24℃' }) + (t < B(1) + 450 ? '' : t < B(1) + 850 ? say([h.x, TOP], `学ぶ前の答え：${24 - B_0} 足`, C.orange) : say([h.x, TOP], `答え ${24 - B_0} 足、正解 ${DAYS[1][1]} 足：外れ ${DAYS[1][1] - 24 + B_0} 足`, C.red));
      s += send(t, B(2), 650, a, z, `見本 ${DAYS.length} 日分`, C.blue, { w: '気温', term: 'sample' }) + (t >= B(2) && t < B(4) ? say([h.x, TOP], `気温 − ${set ? B_FIT : B_0}`, C.orange) : '');
      s += send(t, B(3), 450, OUT, z, '明日の気温', C.blue, { w: '26℃' }) + send(t, B(3) + 550, 450, out, y, '答え', C.green, { w: `${predict(DAYS, NEWT)} 足`, term: 'output' }) + (t >= B(3) + 1000 && t < B(4) ? say([b.x, TOP], `答え：${predict(DAYS, NEWT)} 足`, C.green) : '');
      s += send(t, B(4) + 500, 450, a, z, 'メールと正解', C.blue, { kind: 'mail', term: 'sample' }) + (t >= B(4) + 950 && t < B(5) ? say([h.x, TOP], '係の正解から学ぶ', C.orange) : '') + send(t, B(5), 500, OUT, z, '「返品したい」', C.blue, { kind: 'mail' }) + (t >= B(5) + 550 ? say([h.x, TOP], '答え：返品係', C.green) : '');
      s += concl(t, B(6), '教師あり学習 ＝ 正解つきの見本から、当て方を学ぶこと', '「教師」＝ 見本に付いた正解（ラベル）', 480, '始める前に、正解を集められるかを聞く');
      s += reason(t, '正解と比べると、外れの大きさが分かるから', '外れが分かれば、小さくなる向きへ直せる');
      s += note(N3[0], 470, 296, '具体例　当て方を決める', ['外れが一番小さくなる数', `→ 気温 − ${B_FIT}`], C.blue, ap(t, B(2) + 1150, 400));
      s += note(N3[2], 470, 296, '具体例　26℃ の日', [`${NEWT} − ${B_FIT} ＝ ${predict(DAYS, NEWT)}`, `→ ${predict(DAYS, NEWT)} 足と答える`], C.green, ap(t, B(3) + 1150, 400));
      s += note(N3[1], 470, 296, '具体例　種類も当てる', ['メールと係の正解で学ぶ', ...(t >= B(5) + 1100 ? ['「返品したい」→ 返品係'] : [])], C.orange, t >= B(5) + 1100 ? (ap(t, B(5) + 1100, 400), 1) : ap(t, B(4) + 1100, 400));
      return s; }) };

  // 3：教師なし学習
  const S_UNS = { kind: 'mech', short: '教師なし', title: '教師なし学習：正解の無いデータから、まとまりなどを見つける', cam: CAM, dur: B(5) + 1500,
    aim: '教師なし学習とは、正解の無いデータから、まとまりなどを見つけること',
    layout: Z4(['cards', .82], ['head', .84], ['map', .84], ['person', .86]),
    metrics: { say: '客の記録', ans: '客のまとまり' },
    now: [[0, '結論：正解なしで、まとまりなどを見つける', '教師なし学習とは、正解の無いデータから、似た物のまとまりなどを見つけることです。渡すのは、客の記録だけです。'],
      [B(1), '理由：正解を決められない問いがあるから', '「この客は何の仲間か」には、決まった正解がありません。それでも、似た客が分かれば、送る案内を変えられます。'],
      [B(2), '具体例：6 人の記録を、点で置く', '6 人の客を、来る回数と払う額で、地図に置きます。右ほど多く来る客、奥ほど多く払う客です。似た客ほど近くなります。'],
      [B(3), '具体例：近い点どうしを集める', '「2 つに分けて」と人が決めました。コンピュータは近い点どうしを集め、3 人ずつの 2 つに分けました。'],
      [B(4), '具体例：意味を読むのは、人', '奥の 3 人は「たまに来て、高い靴」。手前の 3 人は「よく来て、小物」。まとまりに名前を付けるのは、人です。'],
      [B(5), '結論：だから、まとまりの意味は人が確かめる', '教師なし学習は、正解なしでまとまりなどを見つけます。正解と比べられないので、役に立つ分け方かは、人が確かめます。']],
    paras: [p('<b>結論：</b><b>教師なし学習</b>とは、正解の無いデータから、似た物の<b>まとまり</b>などを見つけることです。まとまりを作るほかに、たくさんの項目を少ない数にまとめる使い方もあります。', 0),
      p('<b>理由：</b>正解を先に決められない問いがあるからです。客に「あなたは何の仲間ですか」と聞いても、決まった答えはありません。それでも、買い方の似た客が分かれば、送る案内を変えられます。', B(1)),
      p('<b>具体例：</b>客 6 人の「1 年に来る回数」と「1 回に払う額」を、地図の点にします。いくつに分けるかは、人が 2 つと決めました。コンピュータは、近い点どうしが同じまとまりになるように分けます。結果は 3 人ずつの 2 つです。「たまに来て高い靴を買う客」「よく来て小物を買う客」と読み取って名前を付けるのは、人の仕事です。', B(2)),
      p('<b>結論：</b>だから、役に立つ分け方かは、人が確かめます。正解が無いので、教師あり学習のように「何問正しいか」では測れません。案内を変えて、本当に反応が良くなるかなどで確かめます。', B(5))],
    callout: ['似た言葉との区別', '決めた種類に「分ける」のは教師あり学習、種類を決めずに「集める」のは教師なし学習です。返品係か配送係かは前者、似た客を集めるのは後者です。'],
    changes: [['+', '近い物どうしを集める：教師なし学習']],
    draw: fixed((t) => { const c = at('cards'), h = at('head'), m = at('map'), u = at('person'); if (!c || !h || !m || !u) return scene();
      const a = [c.x + 40, 290], z = [h.x - 20, 290], q = [m.x - 20, 290];
      const n = t < B(2) + 500 ? 0 : t < B(2) + 1100 ? 1 + Math.min(5, Math.floor((t - B(2) - 500) / 100)) : 6, ring = P(t, B(3) + 550, 400);
      let s = link(c, h, 84, 84) + link(h, m, 84, 104) + link(m, u, 104, 70) + scene({ of: { map: { n, g: ring > 0 ? G2 : null, ring }, head: { lit: (t >= 1650 && t < B(1)) || (t >= B(3) + 300 && t < B(4)) } } });
      s = named(s, [c, '客の記録：正解なし'], [h, 'モデル：集める頭'], [m, '客の地図'], [u, '店の人']);
      s += send(t, 950, 650, a, z, '記録 6 人分', C.blue, { w: '1 回', term: 'record' }) + (t >= 1650 && t < B(1) ? say([h.x, 222], '似た客を探す', C.orange) : '');
      if (t >= B(1) && t < B(2)) s += say([u.x, 222], t < B(1) + 550 ? '何の仲間？' : '正解は決まっていない', t < B(1) + 550 ? C.teal : C.gray);
      s += send(t, B(2), 450, [h.x + 40, 290], q, '6 人を点に', C.blue, { w: '6 人', term: 'record' });
      if (t >= B(3) && t < B(3) + 500) s += say([u.x, 222], '「2 つに分けて」', C.teal); if (t >= B(3) + 900 && t < B(4)) s += say([m.x, 222], '3 人ずつの、2 つ', C.green);
      if (t >= B(4)) s += say([m.x, 222], 'たまに来て、高い靴', C.purple) + (t >= B(4) + 550 ? say([m.x, 256], 'よく来て、小物', C.green) : '');
      s += concl(t, B(5), '教師なし学習 ＝ 正解の無いデータから、まとまりなどを見つけること', '渡すのは、データだけ', 480, '役に立つ分け方かは、人が確かめる');
      s += reason(t, '正解を先に決められない問いがあるから', '「この客は何の仲間か」に、決まった正解は無い。それでも、似た客を知りたい');
      s += note(N4[0], 470, 232, '具体例　点で置く', ['右ほど、多く来る客', '奥ほど、多く払う客'], C.blue, ap(t, B(2) + 1200, 400));
      s += note(N4[1], 470, 232, '具体例　近い点を集める', ['分ける数は、人が決めた', '→ 3 人ずつの 2 つ'], C.orange, ap(t, B(3) + 1150, 400));
      s += note(N4[2], 470, 472, '具体例　意味を読むのは、人', ['奥の 3 人：たまに来て、高い靴', '手前の 3 人：よく来て、小物'], C.teal, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 4：強化学習
  const walk = (t, a, d) => clamp((t - a) / d);
  const S_RL = { kind: 'mech', short: '強化学習', title: '強化学習：試して、報酬が多くなる行動を学ぶ', cam: CAM, dur: B(5) + 1500,
    aim: '強化学習とは、行動を試し、報酬が多くなる行動を学ぶこと',
    layout: Z3(['head', .97], ['field', .86], ['score', .86]),
    metrics: { say: '報酬', ans: '選ぶ道' },
    now: [[0, '結論：試して、報酬が多くなる行動を学ぶ', '強化学習とは、行動を試し、報酬が多くなる行動を学ぶことです。報酬とは、行動の良さを表す点です。お金ではありません。'],
      [B(1), '理由：正しい行動を、先に教えられないから', 'どの道が良いかは、歩く前には分かりません。でも、着いた後なら、早かったかどうかを点にできます。'],
      [B(2), '具体例：道 A を試すと、2 点', `ロボットが道 A を試すと、棚まで ${ROADS[0]} 歩でした。報酬は、人が「10 − 歩数」と決めたので、${point(ROADS[0])} 点です。`],
      [B(3), '具体例：道 B と道 C も試す', `道 B は ${ROADS[1]} 歩で ${point(ROADS[1])} 点、道 C は ${ROADS[2]} 歩で ${point(ROADS[2])} 点。正しい道は教えていません。試した結果だけが、点の表に残ります。`],
      [B(4), '具体例：次からは、点の多い道を選ぶ', '点が一番多いのは道 C です。次からは、道 C を選びます。もし 2 つで試すのをやめていたら、道 C は見つかりませんでした。'],
      [B(5), '結論：だから、何に点を付けるかが大事', '強化学習は、報酬が多くなる行動を学びます。だから、してほしい事に点が付くように、報酬を決めます。']],
    paras: [p('<b>結論：</b><b>強化学習</b>とは、行動を試し、もらった<b>報酬</b>が多くなる行動を学ぶことです。報酬とは、行動の良さを表す点です。行動を選ぶ側を、エージェントと呼びます。この例では、ロボットです。', 0),
      p('<b>理由：</b>正しい行動を、先に教えられない仕事があるからです。教師あり学習なら、場面ごとに正しい行動の見本が要ります。強化学習は、正しい行動を教わらず、試した結果の点から見つけます。', B(1)),
      p(`<b>具体例：</b>倉庫の道は 3 つ。報酬は「10 − 歩数」と人が決めました。道 A は ${point(8)} 点、道 B は ${point(6)} 点、道 C は ${point(4)} 点です。次からは道 C を選びます。まだ試していない行動を試すことを<b>探索</b>、今までで一番良い行動を使うことを<b>活用</b>と呼びます。試すのを早くやめると良い道を見逃し、試し続けると遠回りが増えます。この 2 つの釣り合いを取ります。`, B(2)),
      p('<b>結論：</b>だから、何に点を付けるかが大事です。実際の仕事では、1 回の行動の点だけでなく、その後にもらえる点の合計が多くなるように学びます。', B(5))],
    callout: ['似た言葉との区別', '正解は「この場面では、これが正しい」と教える物。報酬は「いまの行動は、何点だったか」だけを伝える物です。もっと良い行動があったかどうかは、報酬だけでは分かりません。'],
    changes: [['+', '試して、点の多い行動を選ぶ：強化学習']],
    draw: fixed((t) => { const h = at('head'), f = at('field'), c = at('score'); if (!h || !f || !c) return scene();
      const w = t < B(1) ? [undefined, 0] : t < B(2) ? [undefined, 0] : t < B(3) ? [0, walk(t, B(2), 700)] : t < B(3) + 550 ? [1, walk(t, B(3), 450)] : t < B(4) ? [2, walk(t, B(3) + 600, 350)] : [2, walk(t, B(4) + 350, 550)];
      const n = t < B(2) + 1050 ? 0 : t < B(3) + 550 ? 1 : t < B(3) + 1050 ? 2 : 3, a = [f.x + 40, 290], z = [c.x - 20, 290];
      let s = link(h, f, 84, 124) + link(f, c, 124, 92) + scene({ of: { field: { road: w[0], k: w[1], hl: w[0] ?? -1 }, score: { n, hl: t >= B(4) ? 2 : -1 }, head: { lit: (t >= 950 && t < 1350) || (t >= B(4) && t < B(4) + 350) } } });
      s = named(s, [h, 'モデル：道を選ぶ頭'], [f, '倉庫：緑が目当ての棚'], [c, '点の表：もらった報酬']);
      s += send(t, 950, 400, [h.x + 40, 290], [f.x - 60, 290], '行動', C.orange, { w: '道は？', term: 'action' }) + send(t, 1450, 450, a, z, '報酬', C.green, { kind: 'medal', term: 'reward' });
      if (t >= B(1) && t < B(2)) s += say([f.x, TOP], t < B(1) + 550 ? 'どの道が良い？' : '歩く前には、分からない', t < B(1) + 550 ? C.orange : C.gray);
      const got = (x, i) => send(t, x, 330, a, z, `${point(ROADS[i])} 点`, C.green, { kind: 'medal', term: 'reward' });
      s += got(B(2) + 720, 0) + got(B(3) + 470, 1) + got(B(3) + 970, 2) + (t >= B(2) && t < B(3) ? say([f.x, TOP], `道 A：${ROADS[0]} 歩`, C.orange) : t >= B(3) && t < B(4) ? say([f.x, TOP], t < B(3) + 570 ? `道 B：${ROADS[1]} 歩` : `道 C：${ROADS[2]} 歩`, C.orange) : '');
      if (t >= B(4)) s += say([h.x, TOP], '道 C を選ぶ', C.green);
      s += concl(t, B(5), '強化学習 ＝ 行動を試し、報酬が多くなる行動を学ぶこと', '報酬 ＝ 行動の良さを表す点', 480, 'してほしい事に点が付くように、報酬を決める', B(0) + 1200);
      s += reason(t, '正しい行動を、先に教えられないから', '歩く前には、良い道が分からない。着いた後なら、早かったかを点にできる');
      s += note(N3[1], 470, 296, '具体例　道 A を試す', [`${ROADS[0]} 歩で着いた`, `10 − ${ROADS[0]} ＝ ${point(ROADS[0])} 点`], C.orange, ap(t, B(2) + 1200, 400));
      s += note(N3[2], 470, 296, '具体例　B と C も試す', [`道 B は ${point(ROADS[1])} 点、道 C は ${point(ROADS[2])} 点`, '正しい道は、教えていない'], C.green, ap(t, B(3) + 1330, 300));
      s += note(N3[0], 470, 296, '具体例　次に選ぶ道', ['点の一番多い、道 C', '良さは、試すと分かる'], C.orange, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 5：型の見分け方
  const S_PICK = { kind: 'inside', short: '型の見分け方', title: '型の見分け方：渡せる物を、順に聞く', cam: CAM, dur: B(5) + 1500,
    aim: '正解があるか、試して点を付けられるか、の順に聞くと型が分かる',
    layout: Z4(['person', .86], ['days', .74], ['map', .78], ['field', .72]),
    metrics: { say: '会社の相談', ans: '型の名前' },
    now: [[0, '結論：2 つの問いを、順に聞く', '正解があれば教師あり。無くても、試して点を付けられれば強化学習。どちらも無く、まとまりを知りたいなら教師なしです。'],
      [B(1), '理由：型で、最初に集める物が変わるから', '集める物は、正解・データだけ・試せる場所のどれかです。型を間違えると、始めてから集め直すことになります。'],
      [B(2), '具体例：写真で、傷のある靴を見つけたい', '「傷あり・傷なし」の印を、人が写真に付けられます。印が正解になるので、教師あり学習です。'],
      [B(3), '具体例：客の声を、似た物どうしに集めたい', '分ける種類は、まだ決まっていません。正解が無く、まとまりを知りたいので、教師なし学習です。'],
      [B(4), '具体例：冷房を、上手に動かしたい', '正しい強さは先に分かりません。でも、模擬の部屋で試し、快適さと電気代で点を付けられます。だから強化学習です。'],
      [B(5), '結論：だから、名前でなく渡せる物で選ぶ', '型は、正解か、試して付ける点か、の順に聞くと分かります。だから、型の名前からでなく、渡せる物から選びます。']],
    paras: [p('<b>結論：</b>順に 2 つ聞きます。(1) 正解つきの見本を集められますか。はい → <b>教師あり学習</b>。(2) 何度も試して、点を付けられますか。はい → <b>強化学習</b>。どちらも「いいえ」で、似た物のまとまりなどを知りたいなら → <b>教師なし学習</b>。', 0),
      p('<b>理由：</b>型が決まると、最初に集める物が決まるからです。教師あり学習は正解つきの見本、教師なし学習は記録、強化学習は安全に試せる場所と点の付け方です。', B(1)),
      p('<b>具体例：</b>傷のある靴の写真は、人が印を付けられるので教師あり学習。客の声を似た物どうしに集めるのは、種類が決まっていないので教師なし学習。冷房の強さは、模擬の部屋で試して点を付けられるので強化学習です。同じ「客の声」でも、「苦情か、ほめ言葉か」の印を付けるなら、教師あり学習に変わります。', B(2)),
      p('<b>結論：</b>だから、型の名前からでなく、渡せる物から選びます。書き切れる決まりなら、機械学習を使わず、「もし〜なら」の規則で足ります。', B(5))],
    callout: ['似た言葉との区別', '「生成 AI」は、文や絵などを作る AI のことで、学び方の名前ではありません。ただし、機械学習の入門の資料には、3 つの型と並べて 4 つに分ける物もあります（2026 年 12 月に確認）。'],
    changes: [['+', '渡せる物から型を選ぶ、2 つの問い']],
    draw: fixed((t) => { const u = at('person'), d = at('days'), m = at('map'), f = at('field'); if (!u || !d || !m || !f) return scene();
      const a = [u.x + 20, 290], y = 222, on = (i) => t >= B(i) && t < B(i + 1);
      let s = scene({ of: { days: { col: t >= 950 && t < 1300 }, map: { g: G2, ring: on(3) ? P(t, B(3) + 600, 300) : 0 }, field: { road: 2, k: on(4) ? walk(t, B(4) + 600, 450) : 0, hl: on(4) ? 2 : -1 } } });
      s = named(s, [u, '相談を聞く人'], [d, '教師あり学習'], [m, '教師なし学習'], [f, '強化学習']);
      if (t < B(1)) s += (t >= 950 ? say([d.x, y], '1 正解がある', C.blue) : '') + (t >= 1300 ? say([f.x, y], '2 試して点が付く', C.blue) : '') + (t >= 1650 ? say([m.x, y], 'どちらも無い', C.blue) : '');
      if (on(1)) s += say([d.x, y], '集める物：正解', C.blue) + (t >= B(1) + 350 ? say([m.x, y], '集める物：記録', C.blue) : '') + (t >= B(1) + 700 ? say([f.x, y], '用意：試せる場所', C.blue) : '');
      s += send(t, B(2), 600, a, [d.x, 270], '靴の写真', C.blue, { kind: 'photo' }) + (on(2) && t >= B(2) + 650 ? say([d.x, y], '傷の印を付けられる', C.green) : '');
      s += send(t, B(3), 600, a, [m.x, 290], '客の声', C.blue, { kind: 'mail', h: 60 }) + (on(3) && t >= B(3) + 650 ? say([m.x, y], '種類は決まっていない', C.green) : '');
      s += send(t, B(4), 600, a, [f.x, 290], '冷房の強さ', C.blue, { w: '強・弱', h: 60 }) + (on(4) && t >= B(4) + 650 ? say([f.x, y], '試して点が付く', C.green) : '');
      s += concl(t, B(5), '正解があるか → 試して点を付けられるか、の順に聞く', 'どちらも無く、まとまりを知りたい → 教師なし', 480, '型の名前からでなく、渡せる物から選ぶ', B(0) + 1250);
      s += reason(t, '型で、最初に集める物が変わるから', '型を間違えると、始めてから集め直すことになる');
      s += note(N4[1], 470, 232, '具体例　傷のある靴', ['写真に印を付けられる', '→ 教師あり学習'], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N4[2], 470, 232, '具体例　客の声を集める', ['種類は決まっていない', '→ 教師なし学習'], C.purple, ap(t, B(3) + 1100, 400));
      s += note(N4[3], 470, 232, '具体例　冷房を動かす', ['模擬の部屋で試せる', '→ 強化学習'], C.orange, ap(t, B(4) + 1150, 400));
      return s; }) };

  // 6：失敗の出方
  const BADP = predict(BAD_DAYS, NEWT), FAR = choose(3, (n) => n);
  const S_FAIL = { kind: 'fail', short: '失敗の出方', title: '失敗の出方：型ごとに、気をつける所が違う', cam: CAM, dur: B(5) + 1500,
    aim: '失敗の出方は、型ごとに違う。渡した物の間違いが、そのまま出る',
    layout: Z3(['days', .78], ['map', .92], ['field', .82]),
    metrics: { say: '正解・分ける数・報酬', ans: '学んだ結果' },
    now: [[0, '結論：型ごとに、失敗の出方が違う', '失敗の出方は、型ごとに違います。教師ありは正解、教師なしは分け方、強化学習は点の付け方に気をつけます。'],
      [B(1), '理由：渡された物だけを頼りに学ぶから', 'コンピュータは、渡された物が正しいかを自分では疑いません。だから、渡した物の間違いが、そのまま答えに出ます。'],
      [B(2), '具体例：正解を書き間違えると、答えがずれる', `28℃の日の 12 足を、2 足と書き間違えました。すると、26℃の日の答えが、${predict(DAYS, NEWT)} 足から ${num(BADP)} 足にずれます。`],
      [B(3), '具体例：何個に分けても、まとまりは出る', '同じ 6 人に「3 つに分けて」と頼むと、3 つ出ます。まとまりが出ただけでは、役に立つ分け方とは言えません。'],
      [B(4), '具体例：点の付け方で、遠回りを覚える', `報酬を「歩いた数」にすると、${ROADS[FAR]} 歩の道 ${RN[FAR]} が一番になります。よく働いたつもりの点で、遠回りを覚えました。`],
      [B(5), '結論：だから、確かめ方を型ごとに決める', '失敗の出方は、型ごとに違います。だから、使い始める前に、だれが何で確かめるかを、型に合わせて決めます。']],
    paras: [p('<b>結論：</b>失敗の出方は、型ごとに違います。教師あり学習は<b>正解の間違い</b>、教師なし学習は<b>役に立たないまとまり</b>、強化学習は<b>報酬の付け方の間違い</b>に気をつけます。', 0),
      p('<b>理由：</b>コンピュータは、渡された物を頼りに学ぶからです。この例の計算は、書き間違いも本当の正解として使います。', B(1)),
      p(`<b>具体例：</b>正解を 1 つ書き間違えただけで、引く数が ${B_FIT} から ${num(fit(BAD_DAYS))} に変わり、26℃の答えは ${num(BADP)} 足になりました。客の地図は、2 つでも 3 つでも分かれます。どちらが役に立つかは、案内を送る人が決めます。報酬を「歩いた数」にすると、点は増えますが、荷物は遅く届きます。`, B(2)),
      p('<b>結論：</b>だから、確かめ方を型ごとに決めます。教師あり学習は、学習に使っていない見本で、当たるかを見ます。教師なし学習は、使う人がまとまりを見て、仕事に役立つかを確かめます。強化学習は、まず模擬の場所で、困る行動を覚えていないかを見ます。', B(5))],
    callout: ['試験での問われ方', '「教師なし学習は正解が要らないので、人は何もしなくてよい」は誤りです。いくつに分けるか、まとまりが何を表すか、役に立つかは、人が決めて確かめます。'],
    changes: [['+', '型ごとの失敗と、確かめ方']],
    draw: fixed((t) => { const d = at('days'), m = at('map'), f = at('field'); if (!d || !m || !f) return scene();
      const bad = t >= B(2) + 300, k3 = t >= B(3) + 500, on = (i) => t >= B(i) && t < B(i + 1);
      let s = scene({ of: { days: { d: bad ? BAD_DAYS : DAYS, hl: on(2) ? 2 : -1, col: t >= 950 && t < 1300 }, map: { g: k3 ? G3 : G2, ring: t >= B(3) + 250 && !k3 ? 0 : k3 ? P(t, B(3) + 500, 300) : 1 }, field: { road: t >= B(4) ? FAR : undefined, k: walk(t, B(4) + 350, 600), hl: t >= B(4) + 350 ? FAR : -1 } } });
      s = named(s, [d, '教師あり：正解'], [m, '教師なし：まとまり'], [f, '強化学習：報酬']);
      if (t < B(1)) s += (t >= 950 ? say([d.x, TOP], '正解の間違い', C.red) : '') + (t >= 1300 ? say([m.x, TOP], '役に立たない分け方', C.red) : '') + (t >= 1650 ? say([f.x, TOP], '点の付け方', C.red) : '');
      if (on(1)) s += (t < B(1) + 550 ? say([d.x, TOP], '本当の数？', C.blue) : say([d.x, TOP], '疑わず、そのまま使う', C.orange));
      if (t >= B(2)) s += say([d.x, TOP], t < B(2) + 700 ? (bad ? '12 を 2 と書き間違えた' : '26℃ → 10 足') : `26℃ → ${num(BADP)} 足`, t >= B(2) + 700 || bad ? C.red : C.green);
      if (t >= B(3)) s += say([m.x, TOP], k3 ? '3 つ、出た' : '「3 つに分けて」', k3 ? C.orange : C.teal);
      if (t >= B(4)) s += say([f.x, TOP], t < B(4) + 950 ? '報酬 ＝ 歩いた数' : `道 ${RN[FAR]}：${ROADS[FAR]} 点で一番`, t < B(4) + 950 ? C.teal : C.red);
      s += concl(t, B(5), '失敗の出方は、型ごとに違う', '渡した物の間違いが、そのまま出る', 480, '使い始める前に、だれが何で確かめるかを決める', B(0) + 1250);
      s += reason(t, '渡された物だけを頼りに学ぶから', '渡された物が正しいかを、コンピュータは自分では疑わない');
      s += note(N3[0], 470, 296, '具体例　正解の間違い', ['12 足を 2 足と書いた', [`答えが 10 → ${num(BADP)} 足に`, C.red]], C.red, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　分ける数', ['何個でも、まとまりは出る', '役に立つかは、人が見る'], C.red, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　点の付け方', ['歩いた数を点にすると', ['遠回りの道 A を覚える', C.red]], C.red, ap(t, B(4) + 1200, 400));
      return s; }) };

  // 7：まとめ
  const MATOME = [['3 つの型', '学ぶ時に渡す物（正解・データだけ・報酬）で分かれる'],
    ['教師あり学習', '正解つきの見本から、当て方を学ぶこと'],
    ['教師なし学習', '正解の無いデータから、まとまりなどを見つけること'],
    ['強化学習', '行動を試し、報酬が多くなる行動を学ぶこと'],
    ['見分け方', '正解があるか → 試して点が付くか、の順に聞く'],
    ['失敗の出方', '正解の間違い・役に立たない分け方・点の付け方']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：機械学習の 3 つの型、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '3 つの型を、渡す物・できる事・失敗の出方で言い分けられる',
    layout: { person: [110, 440, .82], days: [346, 440, .72], map: [606, 440, .8], field: [866, 440, .73] },
    metrics: { say: '正解・データ・報酬', ans: '当てる・集める・選ぶ' },
    now: [[0, '要点 1：3 つの型', '機械学習の 3 つの型は、学ぶ時に渡す物で分かれます。正解・データだけ・報酬の 3 つです。'],
      [B(1), '要点 2：教師あり学習', '教師あり学習は、正解つきの見本から、当て方を学びます。売れる数も、係の名前も当てられます。'],
      [B(2), '要点 3：教師なし学習', '教師なし学習は、正解の無いデータから、まとまりなどを見つけます。意味を読むのは人です。'],
      [B(3), '要点 4：強化学習', '強化学習は、行動を試し、報酬が多くなる行動を学びます。報酬とは、行動の良さを表す点です。'],
      [B(4), '要点 5：見分け方', '正解があるか、試して点を付けられるか、の順に聞きます。どちらも無く、まとまりを知りたいなら教師なし学習です。'],
      [B(5), '要点 6：失敗の出方', '正解の間違い、役に立たない分け方、報酬の付け方の間違い。渡した物の間違いが、そのまま出ます。']],
    paras: [p('機械学習の 3 つの型は、渡す物で分かれます。<b>教師あり学習</b>は正解、<b>教師なし学習</b>はデータだけ、<b>強化学習</b>は報酬です。', 0),
      p('相談を受けたら、正解があるか、試して点を付けられるか、の順に聞きます。渡した物の間違いは、そのまま答えに出ます。だから、使い始める前に、型に合わせた確かめ方を決めます。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '3 つの型を、6 つの要点で説明できる']],
    draw: fixed((t) => { const u = at('person'), d = at('days'), m = at('map'), f = at('field'); if (!u || !d || !m || !f) return scene();
      const on = (i) => t >= B(i) && t < B(i + 1), y = 290, bad = t >= B(5) + 100;
      let s = scene({ of: { days: { d: bad ? BAD_DAYS : DAYS, hl: bad ? 2 : -1, col: on(1) }, map: { g: G2, ring: t < B(2) + 300 ? 0 : P(t, B(2) + 300, 400) }, field: { road: t >= B(3) ? 2 : undefined, k: walk(t, B(3) + 100, 600), hl: t >= B(3) ? 2 : -1 } } });
      s = [[u, '相談を聞く人'], [d, '教師あり'], [m, '教師なし'], [f, '強化学習']].reduce((q, [ob, w]) => q.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t < B(1)) s += (t >= 950 ? say([d.x, y], '正解', C.blue) : '') + (t >= 1250 ? say([m.x, y], 'データだけ', C.blue) : '') + (t >= 1550 ? say([f.x, y], '報酬', C.blue) : '');
      if (on(1) && t >= B(1) + 400) s += say([d.x, y], `26℃ → ${predict(DAYS, NEWT)} 足`, C.green);
      if (on(2) && t >= B(2) + 700) s += say([m.x, y], '3 人ずつの、2 つ', C.green);
      if (on(3) && t >= B(3) + 750) s += say([f.x, y], `報酬：${point(4)} 点`, C.green);
      if (on(4)) s += say([u.x + 10, y], t < B(4) + 550 ? '「正解は？」' : '「試せる？」', C.teal);
      if (t >= B(5) + 300) s += say([d.x, y], '12 を 2 と間違えた', C.red);
      s += note(20, 56, 304, '① 3 つの型', ['学ぶ時に渡す物で', '分かれる'], C.blue, ap(t, 1900, 350));
      s += note(348, 56, 304, '② 教師あり学習', ['正解つきの見本から、', '当て方を学ぶ'], C.blue, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ 教師なし学習', ['正解の無いデータから、', 'まとまりなどを見つける'], C.purple, ap(t, B(2) + 1050, 400));
      s += note(20, 158, 304, '④ 強化学習', ['行動を試し、報酬が', '多くなる行動を学ぶ'], C.orange, ap(t, B(3) + 1100, 400));
      s += note(348, 158, 304, '⑤ 見分け方', ['正解があるか', '→ 試して点が付くか'], C.teal, ap(t, B(4) + 1050, 400));
      s += note(676, 158, 304, '⑥ 失敗の出方', ['正解・分け方・点の間違い', 'が、そのまま出る'], C.red, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_WHAT, S_SUP, S_UNS, S_RL, S_PICK, S_FAIL, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[id]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });
  const TYPES = ['教師あり学習', '教師なし学習', '強化学習'];

  // ---- 試す：型と、渡す量を変えると、答えがどう変わるか ----
  const labOf = ({ k, n }) => { if (k === 0) { const m = Math.min(n, DAYS.length), d = DAYS.slice(0, m); return { give: `正解つきの見本 ${m} 日分`, inside: `気温 − ${num(fit(d))}`, ans: `26℃の日は ${num(predict(d, NEWT))} 足`, m }; }
    if (k === 1) { const p = GUESTS.slice(0, n); if (n < 2) return { give: '客の記録 1 人分', inside: '比べる客がいない', ans: 'まだ、まとまりは作れない', m: n, g: null }; const g = group(p, 2), c = [0, 1].map((j) => g.filter((x) => x === j).length); return { give: `客の記録 ${n} 人分（正解なし）`, inside: '近い客どうしを、2 つに集める', ans: `${c[0]} 人と ${c[1]} 人のまとまり`, m: n, g }; }
    const m = Math.min(n, 3), r = choose(m); return { give: `試した道 ${m} つ分の報酬`, inside: RN.slice(0, m).map((w, i) => `${w} ${point(ROADS[i])} 点`).join('・'), ans: `次は、道 ${RN[r]} を選ぶ`, m, r }; };
  const MAXN = [DAYS.length, GUESTS.length, ROADS.length];
  const lab = { title: '渡す物と量を変えて、答えがどう変わるかを確かめる', cam: CAM, layout: {},
    intro: '型を選び、渡す量を増やします。何を渡し、何が決まり、どんな答えが出るかを見比べます。',
    params: [{ k: 'k', label: '型', min: 0, max: 2, step: 1, v: 0, unit: '', show: (v) => TYPES[v] }, { k: 'n', label: '渡す量（日・人・試した道の数）', min: 1, max: 6, step: 1, v: 1, unit: '', show: (v) => `${v}` }],
    results(q) { const r = labOf(q); return [['型', TYPES[q.k]], ['渡す物', r.give, 'say'], ['中で決まる事', r.inside], ['答え', r.ans, 'ans'], ['渡せる量', q.n > MAXN[q.k] ? `この例は ${MAXN[q.k]} まで。それより増やしても同じ` : `${q.n} / ${MAXN[q.k]}`]]; },
    preds: [{ q: '強化学習で、2 つの道だけを試した。もらった点だけで選ぶと、次の道は？', opts: ['道 A', '道 B', '道 C'], ans: 1, why: '試した中で、点が多いのは道 B（4 点）。道 C はもっと良いが、まだ試していないので、良いと分かっていない。見つけるには、道 C も試す。', tryit: '型を強化学習、渡す量を 2 にする。次に 3 にして比べる' },
      { q: '教師なし学習で、客を 3 人から 6 人に増やすと、まとまりは？', opts: ['3 人の時の分け方のまま、増えた客だけが足される', '分け方が変わり、3 人と 3 人になる'], ans: 1, why: '似た客は、渡した客の中で比べて決まる。渡す客が変われば、分け方も変わる。', tryit: '型を教師なし学習にし、渡す量を 3 → 6 と動かす' }],
    draw: inked((q) => { const r = labOf(q), y = 440, link2 = line([[330, 464], [400, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }) + line([[600, 464], [680, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }); let s = link2;
      if (q.k === 0) s += thing('days', 210, y, .92, { n: r.m }) + thing('head', 500, y, 1, { lit: true }) + thing('boxes', 800, y, 1, { n: Math.round(predict(DAYS.slice(0, r.m), NEWT)) }) + namer('days', 210, 552, '見本：気温と正解') + namer('head', 500, 552, 'モデル：当てる頭') + namer('boxes', 800, 552, '答え：仕入れる靴');
      if (q.k === 1) s += thing('cards', 210, y, 1, {}) + thing('head', 500, y, 1, { lit: true }) + thing('map', 800, y, 1, { n: r.m, g: r.g }) + namer('cards', 210, 552, '客の記録：正解なし') + namer('head', 500, 552, 'モデル：集める頭') + namer('map', 800, 562, '答え：客のまとまり');
      if (q.k === 2) s += thing('score', 210, y, 1, { n: r.m, hl: r.r }) + thing('head', 500, y, 1, { lit: true }) + thing('field', 800, y, 1, { road: r.r, k: 1, hl: r.r }) + namer('score', 210, 552, '点の表：報酬') + namer('head', 500, 552, 'モデル：選ぶ頭') + namer('field', 800, 562, '答え：次に選ぶ道');
      return s + note(40, 40, 440, TYPES[q.k], [`渡す物：${r.give}`], C.blue) + note(520, 40, 440, '決まった事と、答え', [r.inside, [`→ ${r.ans}`, C.green]], C.green); }) };

  // ---- やってみる：会社の 6 つの相談を、3 つの型に分ける（この頁の中だけの模擬）。最後に、提案書に貼れる仕分け表が残る ----
  const SHORT_T = ['教師あり', '教師なし', '強化'];
  // [相談, 型, 正解はあるか, 試して点を付けられるか, 最初に集める物, 確かめ方, 決める人]
  const CASES = [['来月の問い合わせの件数を当てたい', 0, '過去 2 年の、月ごとの件数が残っている', '試さなくても、記録で確かめられる', '過去 2 年の、月ごとの件数', '学習に使っていない月で、外れの大きさを見る', '問い合わせ係の長'],
    ['客の声 3,000 件を、似た内容ごとに集めたい', 1, '分ける種類が決まっていないので、正解は付けられない', '良い行動を選ぶ仕事ではないので、点は付けない', '客の声 3,000 件（名前や電話番号は消す）', 'まとまりごとに 20 件ずつ、人が読む', '客の声の担当者'],
    ['倉庫のロボットに、早い運び方を覚えさせたい', 2, '正しい運び方は、まだだれも知らない', '模擬の倉庫で何度も試し、早さと安全に点を付けられる', '模擬の倉庫と、点の付け方', '模擬の倉庫で、ぶつからないかと早さを見る', '倉庫の安全の責任者'],
    ['靴の写真から、傷のある物を見つけたい', 0, '検査の人が、傷あり・傷なしの印を付けられる', '試さなくても、印と比べて確かめられる', '傷あり・傷なしの印を付けた写真', '学習に使っていない写真で、見逃しの数を見る', '検査の責任者'],
    ['会員を、買い方の似た仲間に分けたい', 1, 'どんな仲間がいるかは、まだ分かっていない', '良い行動を選ぶ仕事ではないので、点は付けない', '来る回数と払う額の記録（名前は消す）', '仲間ごとに案内を変え、反応の違いを見る', '売り場の企画の担当者'],
    ['冷房を、快適で電気代も少ないように動かしたい', 2, '場面ごとの正しい強さは、先に分からない', '模擬の建物で試し、快適さと電気代に点を付けられる', '模擬の建物と、点の付け方', '模擬の建物で、暑すぎる時間が無いかを見る', '建物の管理者']];
  const WHY_T = ['正解つきの見本を集められるので、教師あり学習', '正解が無く、まとまりを知りたいので、教師なし学習', '正解は先に無いが、試して点を付けられるので、強化学習'];
  const TKEY = { 教師あり: 0, 教師あり学習: 0, 教師なし: 1, 教師なし学習: 1, 強化: 2, 強化学習: 2 };
  const doneIn = (s, k) => CASES.every(([, a], i) => a !== k || s.put[i] === a), left = (s) => CASES.filter((_, i) => !(i in s.put)).length;
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '部長', req: '各部から、機械学習の相談が 6 つ来た。3 つの型に分けて、最初に何を集めるか、だれがどう確かめるかを、提案書に貼れる表にして。',
    cards: ['list', 'ask 1', 'ask 2', 'ask 3', 'put 1 教師あり', 'put 2 教師なし', 'put 3 強化', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '型の決め手になる事と、そのわけを予想してから、相談を 1 つ調べる（ask 番号）', ok: (s) => !!s.f.ask }, { t: '教師あり学習の相談 2 つと、そのわけを予想してから分ける（put 番号 教師あり）', ok: (s) => doneIn(s, 0) }, { t: '教師なし学習の相談 2 つと、そのわけを予想してから分ける（put 番号 教師なし）', ok: (s) => doneIn(s, 1) }, { t: '強化学習の相談 2 つと、そのわけを予想してから分ける（put 番号 強化）', ok: (s) => doneIn(s, 2) }, { t: '型ごとに最初に集める物と、そのわけを予想してから、仕分け表を出す（sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。list で相談を読み、ask 番号 で、渡せる物を聞く', k: 'd' }], hist: [], f: {}, put: {}, see: -1 }),
    metrics: (s) => ({ say: '相談 6 つ', ans: s && s.put ? `${CASES.length - left(s)} / ${CASES.length} を分けた` : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      if (c === 'list') return { out: [...CASES.map(([x], i) => o(`${i + 1} ${x}${!(i in s.put) ? '' : `（${SHORT_T[s.put[i]]}）`}`, 'h')), o('# 渡せる物を聞く：ask 1　分ける：put 1 教師あり', 'd')] };
      m = /^ask ([1-6])$/.exec(c);
      if (m) { const i = +m[1] - 1, [x, , q1, q2] = CASES[i]; s.see = i; s.f.ask = true; return { out: [o(`相談 ${m[1]}：${x}`, 'h'), o(`問い 1　正解つきの見本を集められる？ → ${q1}`), o(`問い 2　試して点を付けられる？ → ${q2}`), o('# 答えを読んで、型を決める。例：put 1 教師あり', 'd')] }; }
      m = /^put ([1-6]) (\S+)$/.exec(c);
      if (m) { const i = +m[1] - 1, k = TKEY[m[2]], [x, a, q1, q2] = CASES[i]; s.see = i; if (!(m[2] in TKEY)) return { out: [o('型は、教師あり・教師なし・強化 のどれか。例：put 1 教師あり', 'e')] };
        if (k !== a) return { out: [o(`違う。まだ分けていない：${x}`, 'e'), o(`理由：${k === 0 ? q1 : k === 2 ? q2 : a === 0 ? q1 : q2}`, 'h'), o(`# 次の一手：ask ${m[1]} で 2 つの問いの答えを読み、もう一度選ぶ`, 'd')] };
        s.put[i] = k; return { out: [o(`正しい：${x} → ${TYPES[k]}`, 'h'), o(`理由：${WHY_T[k]}`), o(left(s) ? `# あと ${left(s)} つ` : '# 全部分けた。sheet で仕分け表を出す', 'd')] }; }
      if (/^put/.test(c)) return { out: [o('番号は 1〜6、型は 教師あり・教師なし・強化。例：put 1 教師あり', 'e')] };
      if (/^ask/.test(c)) return { out: [o('番号は 1〜6。例：ask 1', 'e')] };
      if (c === 'sheet') { if (left(s)) return { out: [o(`まだ出せない。分けていない相談が、あと ${left(s)} つある（list で見る）`, 'e')] }; s.f.sheet = true;
        return { out: [o('機械学習の相談の仕分け表（提案書に、そのまま貼れる形）', 'h'), ...CASES.flatMap(([x, a, , , get, chk, who], i) => [o(`${i + 1} ${x} → ${TYPES[a]}`, 'h'), o(`   最初に集める物：${get}`), o(`   確かめ方：${chk}`), o(`   決める人：${who}`)]), o('# 担当や件数は例。自分の会社の物に書き替えて使う。書き切れる決まりなら、機械学習でなく規則で足りる', 'd'), o('結果：6 つの相談の型と、最初に集める物・確かめ方・決める人がそろった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { put: {}, see: -1, f: {} }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('list ／ ask 番号 ／ put 番号 型 ／ sheet ／ reset。例：put 1 教師あり')] };
      return { out: [o('使えるのは list・ask 番号・put 番号 型・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const cnt = (k) => CASES.map((c, i) => [i, s.put[i]]).filter(([, v]) => v === k).map(([i]) => `相談 ${i + 1}`), X = [140, 410, 680], id = ['days', 'map', 'field'], sz = [.86, .92, .82];
      return id.map((v, k) => thing(v, X[k], 400, sz[k], k === 1 ? { g: G2 } : k === 2 ? { road: 2, k: 1, hl: 2 } : {}) + namer(v, X[k], 482, TYPES[k])).join('') +
        note(24, 40, 772, s.see >= 0 ? `相談 ${s.see + 1}` : '会社の相談　6 つ', [s.see >= 0 ? CASES[s.see][0] : 'list で読み、ask 番号 で渡せる物を聞く'], C.teal) +
        [0, 1, 2].map((k) => note([20, 290, 560][k], 506, 240, '分けた相談', [cnt(k).join('・') || 'まだ無い'], cnt(k).length === 2 ? C.green : C.gray)).join(''); }) };

  const quiz = [{ k: 'pick', q: '機械学習の 3 つの型を分ける物は？', opts: ['使うコンピュータの大きさ', '学ぶ時に渡す物（正解・データだけ・報酬）', 'データの件数'], ans: 1, why: '正解を渡せば教師あり学習、データだけなら教師なし学習、報酬を渡せば強化学習。件数や機械の大きさでは分かれない。' },
    { k: 'pick', q: '教師あり学習の「教師」とは？', opts: ['見本に付いた正解', '横で見ている人', '答えを決める規則'], ans: 0, why: '教師は、見本に付いた正解（ラベル）のこと。正解と比べると、外れの大きさが分かり、直せる。' },
    { k: 'pick', q: '教師なし学習の例は？', opts: ['傷の印が付いた写真で、傷のある靴を当てる', '道を試し、点の多い道を選ぶ', '買い方の似た客を、種類を決めずに集める'], ans: 2, why: '正解も報酬も渡さず、データだけから、似た物のまとまりを見つけている。' },
    { k: 'pick', q: '強化学習の「報酬」とは？', opts: ['作った人に払うお金', 'この場面で正しい行動の名前', '試した行動の良さを表す点'], ans: 2, why: '報酬は点。正しい行動の名前は教えない。だから、いろいろ試して見つける。' },
    { k: 'order', q: '相談を受けてから、型を決めるまでの順に並べる', items: ['規則で書き切れない仕事かを確かめる', '正解つきの見本を集められるかを聞く', '無ければ、試して点を付けられるかを聞く', 'それも無ければ、まとまりを知りたいのかを聞く'], shuffled: ['無ければ、試して点を付けられるかを聞く', '規則で書き切れない仕事かを確かめる', 'それも無ければ、まとまりを知りたいのかを聞く', '正解つきの見本を集められるかを聞く'], why: '正しい順は、規則で足りないか → 正解 → 試して点 → まとまり。渡せる物から順に聞くと、型が決まる。' },
    { k: 'pick', q: '「苦情か、ほめ言葉か」の印を付けた客の声で、新しい声を分けたい。型は？', opts: ['教師あり学習', '教師なし学習', '強化学習'], ans: 0, why: '印が正解になる。同じ「客の声」でも、種類を決めずに集めるなら教師なし学習になる。題材でなく、渡す物で決まる。' },
    { k: 'pick', q: '倉庫のロボットの報酬を「歩いた数」にした。起きる事は？', opts: ['一番近い道を覚える', '遠回りの道を覚える', '何も学ばない'], ans: 1, why: '歩くほど点が増えるので、遠回りが一番になる。してほしい事に点が付くように、報酬を決める。' },
    { k: 'pick', q: '教師なし学習で、客が 3 つのまとまりに分かれた。次にする事は？', opts: ['まとまりが出たので、正しい分け方だと決める', '正しく答えた割合を計算する', '人がまとまりの意味を読み、仕事に役立つかを確かめる'], ans: 2, why: 'いくつに分けても、まとまりは出る。比べる正解が無いので、割合は計算できない。役に立つかは、人が確かめる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「機械学習の 3 つの型」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['機械学習には 3 つの型があります。教師あり・教師なし・強化学習。分け目は「学ぶ時に何を渡すか」です', 'なぜ分けるのか。正解がある仕事も、正解を決められない仕事も、試さないと分からない仕事もあるからです', '例えば靴の店です。売れた数を渡せば、明日の数を当てます。客の記録だけなら、似た客を集めます。点を渡せば、倉庫のロボットが良い道を選びます', 'だから、AI の相談を受けたら、型の名前より先に「何を渡せますか」と聞いてください'], shuffled: ['例えば靴の店です。売れた数を渡せば、明日の数を当てます。客の記録だけなら、似た客を集めます。点を渡せば、倉庫のロボットが良い道を選びます', 'だから、AI の相談を受けたら、型の名前より先に「何を渡せますか」と聞いてください', '機械学習には 3 つの型があります。教師あり・教師なし・強化学習。分け目は「学ぶ時に何を渡すか」です', 'なぜ分けるのか。正解がある仕事も、正解を決められない仕事も、試さないと分からない仕事もあるからです'], why: '正しい順は、3 つの型がある → なぜ分けるのか → 例えば靴の店 → だから「何を渡せますか」。結論を先に言うと、聞き手は「渡す物」に注意して例を聞ける。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「正解を付けるのは手間だ。全部、教師なし学習にすればよいのでは」。一番よい答えは？', opts: ['できません。教師なし学習は、決めた種類や数を当てる物ではないからです。傷のある靴を見つけたいなら、まず少しの写真に印を付けて試し、手間と効き目を見積もりましょう', 'できます。教師なし学習なら、正解が無くても、同じ正しさで傷のある靴を当てられるからです。印を付ける人は、すぐに減らしてかまいません', 'できません。教師なし学習は古い方法で、いまの会社ではもう使われていないからです。必ず、すべての写真に印を付けてから始めましょう'], ans: 0, why: '結論 → わけ → 次の一手の順で答える。型は手間でなく、したい事と渡せる物で決まる。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「強化学習のロボットを、明日から本物の倉庫で学ばせてよいですか」。一番よい答えは？', opts: ['はい。強化学習は、試すほど必ず良くなるからです。人は近くにいてもかまいません。ぶつかったら点を引けば、自分で覚えます', 'いいえ。学ぶ間は、良くない行動も試すからです。まず模擬の倉庫で学ばせ、ぶつからないかを確かめ、使い始めは安全の責任者に決めてもらいましょう', 'いいえ。強化学習は、ゲームにしか使えないからです。倉庫では、すべての道を人が書いた規則だけで動かしましょう'], ans: 1, why: '試して学ぶ型なので、失敗しても困らない場所で始める。だれが使い始めを決めるかも、先に言う。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const T3 = ['days', 'map', 'field'], NAME = { person: '人', days: '気温と売れた数', cards: '客の記録', map: '客の地図', field: '倉庫のロボット', score: '点の表', head: 'モデル', boxes: '仕入れる靴' };
  const Q_FIG = [[1, T3], [2, ['days', 'head', 'boxes'], (a) => ({ days: { col: a } })], [3, ['cards', 'head', 'map'], (a) => ({ map: { g: a ? G2 : null } })], [4, ['head', 'field', 'score'], (a) => ({ field: a ? { road: 2, k: 1, hl: 2 } : {}, score: { n: a ? 3 : 0 } })], [5, ['person', ...T3]], [5, ['person', ...T3]],
    [6, ['field', 'score'], (a) => ({ field: a ? { road: FAR, k: 1, hl: FAR } : {}, score: { n: a ? 3 : 0, f: (n) => n, hl: a ? FAR : -1 } })], [6, ['cards', 'map', 'person'], () => ({ map: { g: G3 } })], [7, ['person', ...T3]], [2, ['days', 'head', 'boxes']], [4, ['head', 'field', 'score'], () => ({ score: { n: 0 } })]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 4 ? [130, 370, 620, 870] : ids.length === 2 ? [320, 700] : [180, 500, 820], o = of ? of(!!ans) : {}, z = { days: .8, field: .8 };
    return ids.map((id, i) => thing(id, xs[i], 410, z[id] || .88, id === 'boxes' ? { n: 0 } : o[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '機械学習の 3 つの型', [no === 7 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ml: { t: '機械学習', m: ['機械学習'], d: 'コンピュータが、データから、分け方や当て方を自分で作る技術。' },
    model: { t: 'モデル', m: ['モデル'], d: 'データから作った、答えを出す頭。中には、答えを決めるための数が入っている。' },
    label: { t: '正解', m: ['正解'], d: '1 件ごとに付けた、正しい答え。ラベルとも言う。' },
    sample: { t: '見本', m: ['見本'], d: '学習に使う 1 件 1 件の例。この回では、気温と売れた数、メールと係の名前など。' },
    action: { t: '行動', m: ['行動'], d: 'その場面で選ぶ事。この回では、棚までの道を選ぶこと。' },
    reward: { t: '報酬', m: ['報酬'], d: '試した事の良さを表す点。お金ではなく、点の付け方は人が決める。' },
    cluster: { t: 'まとまり', m: ['まとまり'], d: '似た物どうしの集まり。右ほど多く来る客、奥ほど多く払う客。' },
    record: { t: '客の記録', m: ['客の記録'], d: '1 年に来る回数と、1 回に払う額。何の仲間かは、書いていない。' },
    sup: { t: '教師あり学習', m: ['教師あり学習'], d: '正解つきの例から、当て方を学ぶこと。' },
    uns: { t: '教師なし学習', m: ['教師なし学習'], d: '正解の無いデータから、似た物の集まりなどを見つけること。' },
    rl: { t: '強化学習', m: ['強化学習'], d: '試した結果から、報酬が多くなる動き方を学ぶこと。' },
    field: { t: '倉庫のロボット', m: ['ロボット'], d: '入口から緑の棚まで、3 つの道のどれかを選んで進む。1 マスが 1 歩。' },
    boxes: { t: '仕入れる靴', m: [], d: 'モデルが答えた数だけ用意する、サンダルの箱。' },
    person: { t: '人', m: [], d: '分ける数や点の付け方を決め、結果の意味を読む役。' },
    rule: { t: '規則', m: ['規則'], d: '人が書いた「もし〜なら〜」の決まり。書いた通りにだけ動く。' },
    sim: { t: '模擬', m: ['模擬の倉庫', '模擬の部屋', '模擬の建物'], d: '本物の代わりに、失敗しても困らないように作った場所。' },
    explore: { t: '探索と活用', m: ['探索', '活用'], d: 'まだ試していない行動を試すことと、今までで一番良い行動を使うこと。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: '学んだコンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-005', tab: '機械学習の 3 つの型', color: C.orange,
    kick: 'AI・機械学習 ・ 第 22 回 ／ 全 251 回', title: '機械学習の 3 つの型',
    goal: '会社の相談を 3 つの型に分け、最初に集める物と確かめ方を言える',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['人', C.teal], ['入力', C.blue], ['AI がしていること', C.orange], ['出力', C.green], ['新しく作ったまとまり', C.purple], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { days: DAYS, wrongDays: BAD_DAYS, fit, predict, guests: GUESTS, group, roads: ROADS, point, choose }, // 頁の中の計算（ai-005.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '3 つの型は、学ぶ時に渡す物（正解・データだけ・報酬）で分かれる。相談を受けたら、先に「何を渡せますか」と聞く' });
})();
