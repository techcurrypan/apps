// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-093：言葉を数の並びにする（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：word2vec の 2 つの論文と作者の手引き、fastText の論文、言語処理の教科書（語の埋め込み）。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-092.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-093.test.ts が確かめる） ----
  // 靴の店の 8 つの文（「の」「が」のような、つなぎの語は除いた）。この 8 文で、本当に word2vec の練習をする：スキップグラム ＋ ネガティブサンプリング（はずれ 2 つ）
  const SENT = ['靴 値段 高い', '靴 価格 高い', '箱 値段 安い', '箱 価格 安い', '靴 底 はがれる', '靴 裏 はがれる', '箱 底 破れる', '箱 裏 破れる'].map((x) => x.split(' '));
  const VOC = [...new Set(SENT.flat())], EP = 300, NEG = 2, sig = (x) => 1 / (1 + Math.exp(-x)), ix = (w) => VOC.indexOf(w);
  const PAIRS = SENT.flatMap((s) => s.flatMap((w, i) => s.filter((_, j) => j !== i).map((c) => [ix(w), ix(c)]))); // （真ん中の語、まわりの語）
  // 練習の記録：HIST[周]＝語ごとの 2 つの数と、相手側の 2 つの数。初めの場所は、番号だけで決める（意味と関係ない）。はずれの語も、決まった順に選ぶ
  const HIST = (() => { const U = VOC.map((_, i) => [Math.cos(i * 2.4) * 1.5, Math.sin(i * 2.4) * 1.5]), O = VOC.map(() => [0, 0]), copy = () => ({ u: U.map((v) => [...v]), o: O.map((v) => [...v]) }), h = [copy()], near = VOC.map((_, i) => PAIRS.filter((x) => x[0] === i).map((x) => x[1])); let k = 0;
    for (let e = 0; e < EP; e++) { for (const [w, c] of PAIRS) { const bad = []; while (bad.length < NEG) { k = (k + 7) % VOC.length; if (!near[w].includes(k) && k !== w) bad.push(k); k = (k + 1) % VOC.length; }
      const g = [0, 0]; for (const [x, y] of [[c, 1], ...bad.map((b) => [b, 0])]) { const d = (sig(U[w][0] * O[x][0] + U[w][1] * O[x][1]) - y) * .1; for (const a of [0, 1]) { g[a] += d * O[x][a]; O[x][a] -= d * U[w][a]; } } U[w][0] -= g[0]; U[w][1] -= g[1]; } h.push(copy()); } return h; })();
  const pos = (w, e = 100) => HIST[e].u[ix(w)], gap2 = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), dist = (a, b, e = 100) => gap2(pos(a, e), pos(b, e));
  const score = (w, c, e = 100) => { const u = pos(w, e), o = HIST[e].o[ix(c)]; return sig(u[0] * o[0] + u[1] * o[1]); };
  const nears = (w, e = 100) => VOC.filter((x) => x !== w).map((x) => [x, dist(w, x, e)]).sort((a, b) => a[1] - b[1]);
  // 人の語の 2 つの数は、足し算と引き算を手で確かめるために決めた数（練習で作った物ではない）
  const PPL = { 王: [9, 2], 女王: [8, 7], 男: [3, 1], 女: [3, 6], 父: [5, 1], 母: [5, 6] };
  const calc3 = (a, b, c) => [0, 1].map((i) => PPL[a][i] - PPL[b][i] + PPL[c][i]);
  const best = (a, b, c) => { const v = calc3(a, b, c); return Object.keys(PPL).filter((w) => ![a, b, c].includes(w)).map((w) => [w, gap2(PPL[w], v)]).sort((x, y) => x[1] - y[1]); }; // 使った 3 語は除く
  const gram3 = (w) => { const s = `<${w}>`; return Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3)); }, same = (a, b) => gram3(a).filter((x) => gram3(b).includes(x));
  const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2).replace('-', '−'), pv = (v, f = String) => `（${v.map(f).join('、')}）`, HOT = ['底', '裏', '値段'], hot = (w) => HOT.map((x) => +(x === w)), hd = (a, b) => f2(gap2(hot(a), hot(b)));
  const D0 = (a, b) => f1(dist(a, b, 0)), D1 = (a, b) => f1(dist(a, b)), KING = calc3('王', '男', '女'), SN = gram3('スニーカー'), SNZ = gram3('スニーカーズ'), SP = gram3('スピーカー');

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    doc: { k: 'doc', c: C.blue, term: 'doc' },
    head: { k: 'head', c: C.orange, term: 'tool' },
    map: { k: 'map', c: C.green, term: 'map' },
    hot: { k: 'tbl', c: C.blue, term: 'hot' },
    vec: { k: 'tbl', c: C.green, term: 'vec' },
    dst: { k: 'tbl', c: C.green, term: 'dst' },
    ppl: { k: 'tbl', c: C.blue, term: 'ppl' },
    sum: { k: 'tbl', c: C.orange, term: 'sum' },
    pmap: { k: 'map', c: C.green, term: 'pmap' },
    hole: { k: 'tbl', c: C.green, term: 'hole' },
    ques: { k: 'tbl', c: C.green, term: 'ques' },
    cand: { k: 'tbl', c: C.blue, term: 'cand' },
    sc: { k: 'tbl', c: C.green, term: 'score' },
    g1: { k: 'tbl', c: C.blue, term: 'gram' },
    g2: { k: 'tbl', c: C.green, term: 'gram' }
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
  // 立てた板：字の表。w・h：板の大きさ、rows：板に貼る絵
  function drawBoard(ob, w, h, inner, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, w + 26, 110, o) + rprism(rrectPts(-w / 2 - 4, -22, w + 8, 44, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-w / 2, -6, w, 12, 5), 8, h, o.c || C.orange, { topPct: 28, shadow: false }, L) + onFront(L, -w / 2, 6, h + 8, s, `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="5" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${inner}`); }
  let BS = 1; // いま描いている板の大きさ。小さい板でも、字は画面の上で 12px 以上にする（Q-3）
  const tx = (x, y, w, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" style="font-size:${Math.max(o.z || 19, 17.2 / BS).toFixed(2)}px;font-weight:800;fill:${o.c || INKC}">${w}</text>`;
  const row = (y, w, c, op = .55) => `<rect x="8" y="${y}" width="${w}" height="28" rx="5" fill="${c}" opacity="${op}"/>`;
  // 表：cols＝[見出し, 真ん中の x]、rows＝[[字, …], …]。hl：光らせる行、hc：光らせる列、bad・good：赤・緑の字の [行, 列]
  const drawTbl = (ob, w, cols, rows, o = {}) => { BS = ob.s; const mid = cols.slice(1).map((c, i) => (c[1] + cols[i][1]) / 2), edge = [6, ...mid, w - 6];
    return drawBoard(ob, w, 142, (o.hc >= 0 ? `<rect x="${edge[o.hc] + 2}" y="8" width="${edge[o.hc + 1] - edge[o.hc] - 4}" height="126" rx="5" fill="${o.hcc || C.yellow}" opacity=".5"/>` : '') + [].concat(o.hl ?? []).map((i) => (i >= 0 ? row(36 + i * 25, w - 16, C.yellow) : '')).join('') +
      cols.map(([h, x], i) => tx(x, 27, h, { a: 'middle', c: INKC })).join('') + `<path d="M10 34H${w - 10}${mid.map((x) => `M${x} 10V132`).join('')}" stroke="${INKC}" stroke-width="1.4"/>` +
      rows.map((r, i) => r.map((v, j) => tx(cols[j][1], 57 + i * 25, v, { a: 'middle', c: (o.bad || []).some(([a, b]) => a === i && b === j) ? '#c0392b' : (o.good || []).some(([a, b]) => a === i && b === j) ? '#1f7a4d' : INKC })).join('')).join('') + (o.over || ''), { ...o, c: o.c || C.blue }); };
  // 文の板：o.rows＝[[語, …], …]。o.gap：語の間の開き（0〜1）、o.lit＝{ '行-語の番号': 色 }：光らせる語、o.box：語を枠で囲む、o.win＝[はじめ, 数]：1 行目に、動く枠
  const drawDoc = (ob, o = {}) => { BS = ob.s; const g = 5 * (o.gap || 0), rows = o.rows || [SENT[0]], n1 = rows[0].join('').length, z = Math.max(20, 17 / BS, rows.length > 1 ? 0 : Math.min(28, (214 - 5 * Math.max(1, o.gap || 0) * (rows[0].length - 1)) / n1)), y0 = rows.length > 2 ? 40 : rows.length > 1 ? 55 : 80; let s = '';
    rows.forEach((r, i) => { const len = r.reduce((n, w) => n + w.length * z, 0) + g * (r.length - 1), y = y0 + i * 40; let x = Math.max(6, (236 - len) / 2); const xs = [];
      r.forEach((w, j) => { const ww = w.length * z, c = (o.lit || {})[`${i}-${j}`]; xs.push([x, x + ww]); s += (c || (o.box && g > 1) ? `<rect x="${x - 1.5}" y="${y - z}" width="${ww + 3}" height="${z * 1.35}" rx="4" fill="${c || C.blue}" opacity="${c ? .55 : .18}"/>` : '') + tx(x, y, w, { z }); x += ww + g; });
      if (i === 0 && o.win) { const [a, n] = o.win, at2 = (v, e) => { const k = Math.min(Math.floor(v), xs.length - 1), m = Math.min(k + 1, xs.length - 1); return xs[k][e] + (xs[m][e] - xs[k][e]) * (v - k); }; s += `<rect x="${at2(a, 0) - 3}" y="${y - z - 4}" width="${at2(a + n - 1, 1) - at2(a, 0) + 6}" height="${z * 1.35 + 8}" rx="6" fill="none" stroke="${C.orange}" stroke-width="4"/>`; } });
    return drawBoard(ob, 236, 142, s, { ...o, c: C.blue }); };
  // 字の表：o.cols＝[[見出し, 真ん中の x], …]、o.rows＝[[字, …], …]、o.w：板の幅
  const drawT = (ob, o = {}) => drawTbl(ob, o.w || 200, o.cols || [['語', 100]], o.rows || [], { ...o, c: ob.c });
  // 地図の板：語を、2 つの数の場所に打つ。o.pts＝[[語, [横, 縦], 色, 字の置き方（l 左・r 右・t 上・b 下）], …]、o.r＝[横の真ん中, 縦の下, 1 目もりの大きさ]、o.arr＝[[から, まで, 伸びた割合, 色], …]
  const drawMap = (ob, o = {}) => { BS = ob.s; const z = Math.max(19, 17.2 / BS), [cx, y0, u] = o.r || [0, -.75, 22], at2 = (v) => [118 + (v[0] - cx) * u, 134 - (v[1] - y0) * u];
    const dot = ([w, v, c, side = 'r']) => { const [x, y] = at2(v), wd = side === 'l' ? [-10, 7, 'end'] : side === 't' ? [0, -11, 'middle'] : side === 'b' ? [0, z + 7, 'middle'] : [10, 7, 'start']; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="${c || C.blue}" stroke="${INKC}" stroke-width="1.6"/>` + tx(x + wd[0], y + wd[1], w, { a: wd[2], z }); };
    const ar = ([p1, p2, k, c]) => { if (k <= 0) return ''; const a = at2(p1), e = at2(p2), b = [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[0] - a[0]) / L2, (b[1] - a[1]) / L2], q = [b[0] - n[0] * 11, b[1] - n[1] * 11]; return `<path d="M${a[0]} ${a[1]}L${q[0]} ${q[1]}" stroke="${c}" stroke-width="4" fill="none"/><path d="M${b[0]} ${b[1]}L${q[0] - n[1] * 6} ${q[1] + n[0] * 6}L${q[0] + n[1] * 6} ${q[1] - n[0] * 6}Z" fill="${c}" stroke="${INKC}" stroke-width="1"/>`; };
    return drawBoard(ob, 236, 142, `<path d="M12 12V130H224" fill="none" stroke="${INKC}" stroke-width="1.6"/><path d="${[1, 2, 3, 4].map((i) => `M12 ${130 - i * 26}H224M${12 + i * 42} 12V130`).join('')}" stroke="${INKC}" stroke-width=".6" opacity=".25"/>` + (o.arr || []).map(ar).join('') + (o.pts || []).map(dot).join(''), { ...o, c: C.green }); };
  const DRAW = { doc: drawDoc, head: drawHead, tbl: drawT, map: drawMap };

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).x - at(b).x);
    for (const id of ids) { const q = at(id); s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k](q, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
    return s; }
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は、字の札で描く（B-15）。札は物と 1 つの組にする
  const slip = (q, w, c = C.blue, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-50, -4, 100, 8, 3), 0, 50, c, { topPct: 30, shadow: false }, L) + onFront(L, -50, 4, 50, s, `<rect x="3" y="3" width="94" height="44" rx="3" fill="#fffdf8" ${SK}/>` + tx(50, 35, w, { a: 'middle', z: 27 })); };
  const carry = (q, w, c, o = {}) => { const g = [q[0], q[1] - 18]; return `<g data-term="${o.term || 'input'}" style="cursor:help">${slip(g, o.w || '', c)}${say(q, w, c, 1, '')}</g>`; };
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
  const N3 = [20, 352, 684]; // 下の札の左の端
  const TOP = 208; // 答え・渡す物の札：物の真上
  const Z3 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[168, 500, 832][i], 370, s]])); // 板は高く、床は広いので、物ごとに大きさを決める

  const on = (t, i) => t >= B(i) && t < B(i + 1);
  const D3 = (...ids) => ids.map((id) => at(id)).reduce((a, q) => (a && q ? [...a, q] : null), []);
  // 結論の札：注意の 1 文は、1 行目の終わりのすぐ後ろに置く
  const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 9.6 : 17), 0);
  const cl = (t, title, line1, more, a0) => concl(t, B(5), title, line1, 34 + wide(line1) + 40, more, a0);
  const eg = (t, i, title, lines, c) => note(N3[i - 2], 470, 296, '具体例　' + title, lines, c, ap(t, B(i) + 1100, 400));
  const ends = (q) => ({ a: [q[0].x + 50, 290], z: [q[1].x - 60, 290], out: [q[1].x + 60, 290], y: [q[2].x - 40, 290] });
  const upto = (n, rows) => rows.map((r, i) => (i < n ? r : [r[0], ...r.slice(1).map(() => '？')])); // n 行目まで数を出す
  const stepN = (t, a, n, d = 300) => Math.max(0, Math.min(n, Math.floor((t - a) / d) + 1)); // a から d ミリ秒ごとに 1 行ずつ

  const PM = { r: [5.7, -.4, 15.5] }, WC = { 底: [C.orange, 'l'], 裏: [C.yellow, 'r'], 値段: [C.blue, 'l'], 価格: [C.teal, 'r'], 王: [C.blue, 'r'], 男: [C.blue, 'l'], 女: [C.blue, 'l'], 女王: [C.green, 'l'], 父: [C.blue, 'r'], 母: [C.blue, 'b'] };
  const pt = (w, e = 100, side) => [w, pos(w, e), WC[w][0], side || WC[w][1]], pp = (w, side) => [w, PPL[w], WC[w][0], side || WC[w][1]];
  const ep = (t, a, d = 850) => Math.round(100 * P(t, a, d)); // 練習の周：a から d ミリ秒で、0 周から 100 周まで進む（場所は、本当の記録）

  // 1：単語埋め込み
  const S_IN = { kind: 'intro', short: '単語埋め込み', title: '単語埋め込み：意味の近い語を、近い数の並びにする', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '単語埋め込みとは、意味の近い語を、近い数の並びで表すこと',
    layout: Z3(['doc', .8], ['head', .97], ['map', .84]), metrics: { say: '語', ans: '語の数の並び' },
    now: [[0, '結論：語を、近さの分かる数にする', '単語埋め込みとは、意味の近い語を、近い数の並びで表すことです。学び終えると、言いかえも見つける検索を提案できます。'],
      [B(1), '理由：語の一致では、言いかえが漏れるから', '「底」で探すと、「裏がめくれた」は漏れます。字が違うので、コンピュータには、関係の無い語に見えるからです。'],
      [B(2), '具体例：「底」を 2 つの数にする', `「底」を${pv(pos('底'), f2)}という 2 つの数で表します。横と縦の数と見れば、地図の上の 1 か所になります。`],
      [B(3), '具体例：「裏」は、すぐ近く', `「裏」は${pv(pos('裏'), f2)}です。「底」との距離は、約 ${D1('底', '裏')} です。近いので、似た使い方の語だと計算で分かります。`],
      [B(4), '具体例：「値段」は、遠い', `「値段」は${pv(pos('値段'), f2)}です。「底」との距離は、約 ${D1('底', '値段')} です。似ていない語は、離れた場所にあります。`],
      [B(5), '結論：だから、言いかえも探せる', '近い語も足して探せば、言いかえが見つかります。近い語が同じ意味とは限らないので、足す前に人が確かめます。']],
    paras: [p('<b>結論：</b><b>単語埋め込み</b>とは、語を<b>数の並び</b>（ベクトル）に置きかえ、似た使い方の語が近くに来るようにすることです。できた並びそのものも、単語埋め込みと呼びます。道具に入れる語が<b>渡す物</b>、できた数の並びが<b>出てくる物</b>です。この回を終えると、言いかえを足す表を作り、わけを付けて会議に出せます。', 0),
      p('<b>理由：</b>前の回の検索は、同じ語があるかだけを見ました。「裏がめくれた」は「底がはがれた」と似た困り事でも、点は 0 でした。', B(1)),
      p('<b>具体例：</b>ここの数は、靴の店の短い文 8 つを使い、この頁の中で本当に練習して作りました（作り方はステップ 4）。本物は、もっと大量の文を使い、数も数百個あります。2 つにしたのは、地図に描いて見るためです。距離は、第 24 回のユークリッド距離です。', B(2)),
      p('<b>結論：</b>近さは、「似た文の中に出る」という意味の近さです。同じ意味とは限りません。「高い」と「安い」のような反対の語も、近くに来ます。', B(5))],
    callout: ['間違えやすい所', '「近くにある語は、同じ意味の語」は誤りです。「高い」と「安い」は、同じような文に出るので、反対の意味でも近くなります。'],
    changes: [['+', '字が違う語どうしの近さを、計算できる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'map'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), ws = ['底', '裏', '値段'];
      const n = t < B(1) ? (t >= 1850 ? 1 : 0) : t < B(2) ? 0 : on(t, 2) ? +(t >= B(2) + 900) : on(t, 3) ? 1 + (t >= B(3) + 900) : on(t, 4) ? 2 + (t >= B(4) + 900) : 3, i = on(t, 3) ? 1 : on(t, 4) ? 2 : 0;
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 132) + scene({ of: { doc: on(t, 1) ? { rows: [['裏', 'が', 'めくれ', 'た']], gap: 1.6, box: true, lit: { '0-0': C.red } } : { rows: ws.map((w) => [w]), box: true, gap: 2, lit: t < B(5) && t >= 900 ? { [`${i}-0`]: C.yellow } : {} }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || on(t, 3) || on(t, 4) }, map: { pts: ws.slice(0, n).map((w) => pt(w)) } } }), [d, on(t, 1) ? '客の口コミ' : '3 つの語'], [m, '数の並びにする道具'], [r, '語の地図']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '語', C.blue, { w: '底', term: 'doc' }) + send(t, 1420, 420, out, y, '数の並び', C.green, { w: '数', term: 'vec' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '「底」で探す' : '「底」が無い → 0 点', t < B(1) + 550 ? C.blue : C.red);
      for (const [k, w] of [[2, '底'], [3, '裏'], [4, '値段']]) if (on(t, k)) s += send(t, B(k), 430, a, z, '語', C.blue, { w, term: 'doc' }) + send(t, B(k) + 450, 430, out, y, pv(pos(w), f2), C.green, { w: '数', term: 'vec' }) + (t >= B(k) + 950 ? say([r.x, TOP], k === 2 ? '地図の 1 か所' : `底との距離 ${D1('底', w)}`, k === 4 ? C.blue : C.green) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '底の近くに、裏', C.green);
      s += cl(t, '単語埋め込み ＝ 意味の近い語を、近い数の並びで表すこと', '数の並びは、地図の上の場所と見られる', '近い語が、同じ意味とは限らない');
      s += reason(t, '語の一致だけでは、言いかえが漏れるから', '「底」で探すと、「裏がめくれた」は 0 点。字が違うと、関係の無い語に見える');
      s += eg(t, 2, '底', ['2 つの数で表す', `→ ${pv(pos('底'), f2)}`], C.orange) + eg(t, 3, '裏', [`→ ${pv(pos('裏'), f2)}`, `底との距離は、約 ${D1('底', '裏')}`], C.green) + eg(t, 4, '値段', [`→ ${pv(pos('値段'), f2)}`, `底との距離は、約 ${D1('底', '値段')}`], C.blue);
      return s; }) };

  // 2：分散表現
  const HR = HOT.map((w) => [w, hot(w).join(' ')]), VR = HOT.map((w) => [w, ...pos(w).map(f2)]);
  const S_DR = { kind: 'mech', short: '分散表現', title: '分散表現：意味を、いくつもの数に分けて持つ', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '分散表現とは、1 つの語の意味を、いくつもの数に分けて持たせる表し方',
    layout: Z3(['hot', .84], ['vec', .84], ['dst', .84]), metrics: { say: '二つの表し方', ans: '語と語の距離' },
    now: [[0, '結論：意味を、いくつもの数に分ける', '分散表現とは、1 つの語の意味を、いくつもの数に分けて持たせる表し方です。単語埋め込みは、語を分散表現にします。'],
      [B(1), '理由：1 か所だけ 1 では、近さが入らないから', 'ワンホットベクトルは、1 か所だけが 1 で、残りが 0 です。1 の場所は語ごとに違うだけで、似ているかは入りません。'],
      [B(2), '具体例：ワンホットは、どれも同じ距離', `「底」と「裏」も、「底」と「値段」も、距離は ${hd('底', '裏')} です。どの 2 語を比べても、同じになります。`],
      [B(3), '具体例：分散表現は、距離に差が付く', `「底」と「裏」は約 ${D1('底', '裏')}、「底」と「値段」は約 ${D1('底', '値段')} です。使い方の近さが、距離に出ました。`],
      [B(4), '具体例：並びが、短くて済む', '1 万語なら、ワンホットは 1 万個の数が要ります。分散表現は、語が増えても、数百個ほどの数で表すのがふつうです。'],
      [B(5), '結論：だから、並び全体で比べる', '意味は、全部の数に分かれて入っています。「1 番目の数は値段の話」のようには、ふつう読めません。']],
    paras: [p('<b>結論：</b><b>分散表現</b>の「分散」は、意味がいくつもの数に散らばっている、という意味です。1 か所だけに意味を持たせる<b>ワンホットベクトル</b>と、対になる考え方です。', 0),
      p('<b>理由：</b>ワンホットの距離は、どの 2 語でも、違う場所が 2 つです。1 × 1 ＋ 1 × 1 ＝ 2 で、2 回かけると 2 になる数は、約 1.41 です。', B(1)),
      p('<b>具体例：</b>ここでは、語が 3 つだけの一覧で比べました。語が 1 万になると、ワンホットは 1 万個の並びで、そのうち 9,999 個が 0 です。word2vec の論文では、300 個や 640 個の並びなどが試されました。', B(4)),
      p('<b>結論：</b>数の 1 つずつに名前は付いていません。わけの説明が要る仕事では、「この数が大きいから」ではなく、「この語と近いから」と、近い語を見せて説明します。', B(5))],
    callout: ['似た言葉との区別', '分散表現は、表し方の名前です。単語埋め込みは、語をその形に置きかえる事や、できた並びを指します。試験では、ほぼ同じ意味で使われることもあります。'],
    changes: [['+', '1 か所だけ 1 の並びとの違いを、距離で示せる']],
    draw: fixed((t) => { const q = D3('hot', 'vec', 'dst'); if (!q) return scene(); const [d, m, r] = q;
      const h1 = t < B(1) ? false : on(t, 1) ? t >= B(1) + 0 : true, nh = t < B(1) ? 3 : on(t, 1) ? stepN(t, B(1) + 100, 3, 250) : 3, nv = t < B(1) ? stepN(t, 950, 3, 250) : 3, a1 = t < B(2) ? 0 : on(t, 2) ? stepN(t, B(2) + 300, 2, 400) : 2, a2 = t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 300, 2, 400) : 2;
      const big = t >= B(4) && t < B(5), rows = [['底と裏', a1 > 0 ? hd('底', '裏') : '？', a2 > 0 ? D1('底', '裏') : '？'], ['底と値段', a1 > 1 ? hd('底', '値段') : '？', a2 > 1 ? D1('底', '値段') : '？']];
      let s = named(link(d, m, 125, 132) + link(m, r, 132, 138) + scene({ of: { hot: { w: 200, cols: [['語', 48], ['並び', 138]], rows: h1 ? upto(nh, HR) : HR, hl: on(t, 1) ? nh - 1 : on(t, 2) ? (a1 < 2 ? [0, 1] : [0, 2]) : -1 }, vec: { w: 236, cols: [['語', 42], ['数 1', 112], ['数 2', 188]], rows: upto(nv, VR), hl: t < B(1) && t >= 950 ? nv - 1 : on(t, 3) ? (a2 < 2 ? [0, 1] : [0, 2]) : -1 }, dst: big ? { w: 246, cols: [['1 万語なら', 74], ['数の個数', 186]], rows: [['ワンホット', '1 万'], ['分散表現', t >= B(4) + 550 ? '数百' : '？']], hl: t >= B(4) + 550 ? 1 : 0 } : { w: 262, cols: [['組', 50], ['ワンホット', 142], ['分散', 226]], rows, hc: on(t, 2) ? 1 : on(t, 3) ? 2 : -1 } } }), [d, 'ワンホットベクトル'], [m, '分散表現'], [r, big ? '要る数の個数' : '語と語の距離']);
      if (t >= 1750 && t < B(1)) s += say([m.x, TOP], '2 つの数に、分けて持つ', C.green);
      if (on(t, 1) && t >= B(1) + 850) s += say([d.x, TOP], '1 の場所が違うだけ', C.red);
      if (on(t, 2) && a1 > 1) s += say([r.x, TOP], 'どれも同じ距離', C.red);
      if (on(t, 3) && a2 > 1) s += say([r.x, TOP], '差が付いた', C.green);
      if (big && t >= B(4) + 550) s += say([r.x, TOP], '1 万個 → 数百個', C.green);
      if (t >= B(5) + 200) s += say([m.x, TOP], '1 つの数だけを読まない', C.red);
      s += cl(t, '分散表現 ＝ 1 つの語の意味を、いくつもの数に分けて持たせる', '反対の考え方が、1 か所だけ 1 のワンホットベクトル', '1 つの数だけを見ても、意味は読めない');
      s += reason(t, '1 か所だけ 1 の並びには、近さが入らないから', '1 の場所が、語ごとに違うだけ。似た語かどうかは、どこにも書かれていない');
      s += eg(t, 2, 'ワンホットの距離', [`底と裏 → ${hd('底', '裏')}`, [`底と値段 → ${hd('底', '値段')}（同じ）`, C.red]], C.red) + eg(t, 3, '分散表現の距離', [`底と裏 → 約 ${D1('底', '裏')}`, `底と値段 → 約 ${D1('底', '値段')}`], C.green) + eg(t, 4, '並びの長さ', ['ワンホット：1 万個', '分散表現：数百個ほど'], C.green);
      return s; }) };

  // 3：語の足し算と引き算
  const PR = ['王', '男', '女', '女王'].map((w) => [w, ...PPL[w].map(String)]), MID = [0, 1].map((i) => PPL.王[i] - PPL.男[i]), BK = best('王', '男', '女')[0];
  const S_CAL = { kind: 'mech', short: '語の計算', title: '語の足し算と引き算：王 − 男 ＋ 女 は、女王に近い', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '語を数の並びにすると、語と語の関係を、足し算と引き算で計算できる',
    layout: Z3(['ppl', .84], ['sum', .84], ['pmap', .84]), metrics: { say: '王・男・女', ans: '近くにある語' },
    now: [[0, '結論：語の関係を、計算できる', '語を数の並びにすると、足し算と引き算ができます。「王 − 男 ＋ 女」を計算すると、「女王」の近くになります。'],
      [B(1), '理由：同じ関係は、似た向きの差になるから', '「男」から「女」への向きと、「王」から「女王」への向きは、似ています。だから、差を足すと、王が女王の近くへ動きます。'],
      [B(2), '具体例：王から、男を引く', `王${pv(PPL.王)}から男${pv(PPL.男)}を引くと、${pv(MID)}です。1 番目どうし、2 番目どうしを引きます。`],
      [B(3), '具体例：女を足す', `${pv(MID)}に女${pv(PPL.女)}を足すと、${pv(KING)}です。地図に、この場所を打ちます。`],
      [B(4), '具体例：一番近い語は、女王', `女王は${pv(PPL.女王)}で、距離は ${f1(BK[1])} です。使った 3 語を除いて探すと、一番近いのは女王です。`],
      [B(5), '結論：だから、関係を調べられる', '国と首都のような関係も試せます。ただし、「この仕事は男」のような文の偏りも、いっしょに写るので、確かめて使います。']],
    paras: [p('<b>結論：</b>「男に対する女は、王に対する何か」という問いを、引き算と足し算で解きます。こうした問いを、<b>類推</b>の問題と言います。', 0),
      p('<b>理由：</b>大量の文で作った並びでは、男と女の違いが、似た向きの差として、いろいろな語の間に現れます。人が教えた決まりではなく、文での使われ方から出てきた物です。', B(1)),
      p('<b>具体例：</b>人の語の数は、手で計算できるように決めた物で、練習で作った物ではありません。使った 3 語を除くのは、本物の並びでは、「王」がそのまま一番近くなることが多いからです。', B(4)),
      p('<b>結論：</b>いつもうまくいくわけではありません。国と首都・動詞の形のような関係は得意で、ほかの関係は外れやすいことが分かっています。文にある男女や人種の思い込みも写るので、人を選ぶ仕事には、そのまま使いません。', B(5))],
    callout: ['間違えやすい所', '「王 − 男 ＋ 女 は、ちょうど女王になる」は誤りです。計算した場所の近くを、使った 3 語を除いて探すと、女王が見つかる、という意味です。'],
    changes: [['+', '語と語の関係を、手で計算して確かめられる']],
    draw: fixed((t) => { const q = D3('ppl', 'sum', 'pmap'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const n2 = t < B(1) ? +(t >= 1400) * 2 : on(t, 1) ? 0 : on(t, 2) ? +(t >= B(2) + 700) : 2, all = ['男', '女', '王', '女王'].map((w) => pp(w)), star = ['計算', KING, C.orange, 'r'], show = (t < B(1) && t >= 1850) || (on(t, 3) && t >= B(3) + 1000) || t >= B(4);
      const arr = on(t, 1) ? [[PPL.男, PPL.女, P(t, B(1) + 50, 400), C.orange], [PPL.王, PPL.女王, P(t, B(1) + 600, 400), C.orange]] : on(t, 4) ? [[KING, PPL.女王, P(t, B(4) + 150, 400), C.green]] : [];
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 132) + scene({ of: { ppl: { w: 200, cols: [['語', 45], ['数 1', 106], ['数 2', 164]], rows: PR, hl: on(t, 2) ? [0, 1] : on(t, 3) ? 2 : on(t, 4) ? 3 : -1 }, sum: { w: 206, cols: [['計算', 56], ['並び', 146]], rows: [['王', pv(PPL.王)], ['− 男', n2 > 0 ? pv(MID) : '？'], ['＋ 女', (t < B(1) ? n2 > 1 : on(t, 3) ? t >= B(3) + 500 : t >= B(4)) ? pv(KING) : '？']], hl: on(t, 2) ? (n2 ? 1 : 0) : on(t, 3) ? 2 : -1 }, pmap: { ...PM, pts: [...all, ...(show ? [star] : [])], arr } } }), [d, '人の語の、2 つの数'], [m, '引いて、足す'], [r, '語の地図']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '王・男・女', C.blue, { w: '3 語', term: 'ppl' }) + send(t, 1420, 420, ...ex, '計算した場所', C.orange, { w: '場所', term: 'sum' });
      if (on(t, 1) && t >= B(1) + 1050) s += say([r.x, TOP], '向きが、似ている', C.orange);
      if (on(t, 2)) s += send(t, B(2), 600, ...dx, '王と男', C.blue, { w: '2 語', term: 'ppl' }) + (n2 ? say([m.x, TOP], '9 − 3 と 2 − 1', C.orange) : '');
      if (on(t, 3)) s += send(t, B(3), 450, ...dx, '女', C.blue, { w: '女', term: 'ppl' }) + send(t, B(3) + 530, 450, ...ex, pv(KING), C.orange, { w: '場所', term: 'sum' }) + (t >= B(3) + 1030 ? say([r.x, TOP], '地図に打った', C.orange) : '');
      if (on(t, 4) && t >= B(4) + 600) s += say([r.x, TOP], `女王まで ${f1(BK[1])}`, C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '近い語を、確かめる', C.red);
      s += cl(t, '語と語の関係を、足し算と引き算で計算できる', '王 − 男 ＋ 女 → 女王の近く。国 → 首都のような関係も試せる', '文の偏りも、いっしょに写る');
      s += reason(t, '同じ関係は、似た向きの差になるから', '男 → 女 の向きと、王 → 女王 の向きが似ている。差を足せば、同じ向きに動く');
      s += eg(t, 2, '王 − 男', [`${pv(PPL.王)} − ${pv(PPL.男)}`, `→ ${pv(MID)}`], C.orange) + eg(t, 3, '＋ 女', [`${pv(MID)} ＋ ${pv(PPL.女)}`, `→ ${pv(KING)}`], C.orange) + eg(t, 4, '近い語', [`女王${pv(PPL.女王)}`, `→ 距離 ${f1(BK[1])} で、一番近い`], C.green);
      return s; }) };

  // 4：word2vec
  const S_W2V = { kind: 'mech', short: 'word2vec', title: 'word2vec：近くに出る語を当てる練習で、並びを作る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'word2vec とは、近くに出る語を当てる練習で、語の並びを作る方法',
    layout: Z3(['doc', .84], ['head', .97], ['map', .84]), metrics: { say: '店の文', ans: '動いた語の場所' },
    now: [[0, '結論：近くの語を当てて、並びを作る', 'word2vec とは、近くに出る語を当てる練習をくり返して、語の数の並びを作る方法です。2013 年に論文が出ました。'],
      [B(1), '理由：似た語は、似た語に囲まれるから', '「値段」と「価格」は、どちらも「靴」と「高い」に囲まれています。同じまわりを当てる練習が、2 語を同じ方へ動かします。'],
      [B(2), '具体例：練習の前は、意味と関係ない', `初めの場所は、意味を見ずに決めます。「値段」は「価格」と ${D0('値段', '価格')}、「底」と ${D0('値段', '底')} で、「底」の方が近い所にあります。`],
      [B(3), '具体例：100 周で、値段と価格が近づく', `店の文 8 つを、この頁の中で 100 周練習しました。「値段」と「価格」の距離は、${D0('値段', '価格')} から ${D1('値段', '価格')} に縮みました。`],
      [B(4), '具体例：底は、裏に近づき、値段から離れる', `「底」と「裏」は、${D0('底', '裏')} から ${D1('底', '裏')} に縮みました。「底」と「値段」は、${D0('底', '値段')} から ${D1('底', '値段')} に離れました。`],
      [B(5), '結論：だから、文さえあれば作れる', '人が正解を付けなくても、近くの語が正解になります。ただし、1 つの語に並びは 1 つなので、「紙」と「髪」を「かみ」と書くと混ざります。']],
    paras: [p('<b>結論：</b><b>word2vec</b> は、当てる事そのものが目的ではありません。うまく当てられるように直した後の、語ごとの数の並びを取り出して使います。', 0),
      p('<b>理由：</b>正解は、文の中にもう書いてあります。だから、人が 1 件ずつ正解を付けなくても、大量の文で練習できます。', B(1)),
      p('<b>具体例：</b>使った文は、「靴・値段・高い」「靴・価格・高い」「箱・値段・安い」「箱・価格・安い」「靴・底・はがれる」「靴・裏・はがれる」「箱・底・破れる」「箱・裏・破れる」の 8 つです。乱数を使わないので、何度やっても同じ数になります。', B(3)),
      p('<b>結論：</b>やり方は 2 つあります。次のステップの CBOW と、その次のスキップグラムです。文によって意味が変わる語を分けるには、前後の文に合わせて並びを変える仕組みが要ります。', B(5))],
    callout: ['試験での問われ方', '「word2vec は、語の意味を人が 1 つずつ書いて作る」は誤りです。文の中で近くに出る語を当てる練習から、自動で作ります。'],
    changes: [['+', '自社の文から、語の並びを作るわけを説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'map'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), so = t >= B(4) && t < B(5), e = t < B(1) ? ep(t, 1450, 350) : t < B(3) ? 0 : on(t, 3) ? ep(t, B(3) + 150) : so ? ep(t, B(4) + 150) : 100;
      const pts = t < B(1) || on(t, 1) || on(t, 3) ? [pt('値段', e), pt('価格', e)] : on(t, 2) ? [pt('値段', 0, 'b'), pt('価格', 0), pt('底', 0, 't')] : so ? [pt('値段', e, 'b'), pt('底', e, 't'), pt('裏', e)] : ['値段', '価格', '底', '裏'].map((w) => pt(w));
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 132) + scene({ of: { doc: { rows: so ? [SENT[4], SENT[5]] : [SENT[0], SENT[1]], gap: 1.6, box: true, lit: on(t, 1) ? (t < B(1) + 550 ? { '0-1': C.yellow, '1-1': C.yellow } : { '0-0': C.yellow, '0-2': C.yellow, '1-0': C.yellow, '1-2': C.yellow }) : {} }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 3) || so }, map: { pts } } }), [d, '店の文'], [m, '近くの語を当てる AI'], [r, t < B(5) && !on(t, 1) && !on(t, 2) ? `${e} 周した地図` : t >= B(5) ? '100 周した地図' : '練習の前の地図']);
      s += send(t, 950, 420, a, z, '文', C.blue, { w: '文', term: 'doc' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '値段と価格' : 'まわりの語が同じ', t < B(1) + 550 ? C.blue : C.green);
      if (on(t, 2)) s += say([r.x, TOP], t < B(2) + 550 ? `値段と価格 ${D0('値段', '価格')}` : `値段と底 ${D0('値段', '底')}`, t < B(2) + 550 ? C.blue : C.red);
      if (on(t, 3) && t >= B(3) + 1030) s += say([r.x, TOP], `${D0('値段', '価格')} → ${D1('値段', '価格')}`, C.green);
      if (so && t >= B(4) + 1030) s += say([r.x, TOP], `底と裏 ${D0('底', '裏')} → ${D1('底', '裏')}`, C.green);
      if (t >= B(5) + 200) s += say([m.x, TOP], '正解は、文の中にある', C.green);
      s += cl(t, 'word2vec ＝ 近くに出る語を当てる練習で、語の並びを作る方法', '人が正解を付けなくても、文があれば作れる', '1 つの語に、並びは 1 つだけ');
      s += reason(t, '似た語は、似た語に囲まれるから', '値段も価格も、「靴」と「高い」の間に出る。同じまわりを当てるので、同じ方へ動く');
      s += eg(t, 2, '練習の前', [`値段と価格 → ${D0('値段', '価格')}`, [`値段と底 → ${D0('値段', '底')}（近い）`, C.red]], C.red) + eg(t, 3, '値段と価格', ['8 つの文を、100 周', `→ ${D0('値段', '価格')} から ${D1('値段', '価格')} へ`], C.green) + eg(t, 4, '底と裏', [`→ ${D0('底', '裏')} から ${D1('底', '裏')} へ`, `値段とは ${D0('底', '値段')} から ${D1('底', '値段')} へ`], C.green);
      return s; }) };

  // 5：CBOW
  const HOLE = SENT.filter((x) => x[0] === '靴' && x[2] === '高い').map((x) => x[1]);
  const S_CB = { kind: 'mech', short: 'CBOW', title: 'CBOW：まわりの語から、真ん中の語を当てる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'CBOW とは、まわりの語から、真ん中の語を当てる練習のやり方',
    layout: Z3(['doc', .84], ['head', .97], ['hole', .84]), metrics: { say: 'まわりの語', ans: '真ん中の語' },
    now: [[0, '結論：まわりから、真ん中を当てる', 'CBOW とは、word2vec の練習のやり方の 1 つです。まわりの語を見て、真ん中に入る語を当てます。'],
      [B(1), '理由：当てる問題が少なく、速いから', 'まわりの語を 1 つにまとめて、1 回で当てます。文の 1 か所につき問題は 1 つなので、大量の文でも速く終わります。'],
      [B(2), '具体例：真ん中を隠す', '「靴・値段・高い」の、真ん中の語を隠します。AI に見せるのは、「靴」と「高い」の 2 語です。'],
      [B(3), '具体例：2 語の並びを、1 つにまとめる', '「靴」と「高い」の数の並びを、平均して 1 つにします。語の順番は使いません。袋に入れて数える BoW と同じ考えです。'],
      [B(4), '具体例：入るのは、値段か価格', `店の文では、この穴に「${HOLE.join('」と「')}」が入ります。同じ穴を当てる練習なので、2 語の並びは近づきます。`],
      [B(5), '結論：だから、速く作りたい時に選ぶ', 'よく出る語が多い、大量の文に向きます。まれな語を大事にしたい時は、次のスキップグラムと比べて選びます。']],
    paras: [p('<b>結論：</b><b>CBOW</b> は Continuous Bag-of-Words の略です。語の順番を使わないので、第 71 回の <b>BoW</b>（語の袋）の名が付いています。', 0),
      p('<b>理由：</b>まわりが何語あっても、平均して 1 つにするので、当てる計算は 1 回です。word2vec を作った人たちの手引きでも、CBOW は速い方とされています。', B(1)),
      p('<b>具体例：</b>どこまでを「まわり」と見るかは、人が決めます。手引きでは、CBOW は前後 5 語ほどが目安です。この図では、短い文なので前後 1 語です。', B(3)),
      p('<b>結論：</b>まれな語は、平均の中で目立たなくなり、練習も少ししかできません。', B(5))],
    callout: ['試験での問われ方', 'CBOW は「まわり → 真ん中」、スキップグラムは「真ん中 → まわり」です。向きを入れかえた選択肢に気を付けます。'],
    changes: [['+', '真ん中を当てる練習のやり方を、図で説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'hole'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const hid = t < B(1) ? t >= 900 : on(t, 2) ? t >= B(2) + 400 : t >= B(1), n = t < B(1) ? +(t >= 1850) : t < B(4) ? 0 : on(t, 4) ? stepN(t, B(4) + 550, 2, 350) : 2;
      const lit = on(t, 2) && t >= B(2) + 800 || on(t, 3) ? { '0-0': C.yellow, '0-2': C.yellow } : {};
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 118) + scene({ of: { doc: { rows: [['靴', hid ? '？？' : '値段', '高い']], gap: 2, box: true, lit }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 1) || on(t, 3) || on(t, 4) }, hole: { w: 200, cols: [['？？ に入る語', 100]], rows: HOLE.map((w, i) => [i < n ? w : '？']), hl: on(t, 4) && n ? n - 1 : -1 } } }), [d, '真ん中を隠した文'], [m, '真ん中を当てる AI'], [r, '当たりの語']);
      if (t < B(1)) s += send(t, 950, 420, a, z, 'まわりの語', C.blue, { w: '2 語', term: 'doc' }) + send(t, 1420, 420, out, y, '真ん中の語', C.green, { w: '値段', term: 'hole' });
      if (on(t, 1)) s += send(t, B(1), 700, a, z, '2 語をまとめて', C.blue, { w: '2 語', term: 'doc' }) + (t >= B(1) + 750 ? say([m.x, TOP], '1 か所で、1 問だけ', C.green) : '');
      if (on(t, 2) && t >= B(2) + 800) s += say([d.x, TOP], '見せるのは、2 語', C.blue);
      if (on(t, 3)) s += send(t, B(3), 700, a, z, '靴 と 高い', C.blue, { w: '2 語', term: 'doc' }) + (t >= B(3) + 750 ? say([m.x, TOP], '平均して、1 つに', C.orange) : '');
      if (on(t, 4)) s += send(t, B(4), 500, out, y, '入る語', C.green, { w: '当たり', term: 'hole' }) + (t >= B(4) + 950 ? say([r.x, TOP], '同じ穴 → 近づく', C.green) : '');
      if (t >= B(5) + 200) s += say([m.x, TOP], '速い', C.green);
      s += cl(t, 'CBOW ＝ まわりの語から、真ん中の語を当てる', 'word2vec の、2 つのやり方の 1 つ', 'まれな語は、苦手');
      s += reason(t, '当てる問題が少なく、速いから', 'まわりの語を平均して 1 つにまとめ、1 回で当てる。大量の文でも速く終わる');
      s += eg(t, 2, '真ん中を隠す', ['靴・？？・高い', '見せるのは 2 語'], C.blue) + eg(t, 3, 'まとめる', ['靴と高いの並びを平均', '順番は使わない'], C.orange) + eg(t, 4, '当たりの語', [HOLE.join('・'), '同じ穴なので、近づく'], C.green);
      return s; }) };

  // 6：スキップグラム
  const QS = [['値段 → 靴'], ['値段 → 高い']];
  const S_SG = { kind: 'mech', short: 'スキップグラム', title: 'スキップグラム：真ん中の語から、まわりの語を当てる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'スキップグラムとは、真ん中の語から、まわりの語を当てる練習のやり方',
    layout: Z3(['doc', .84], ['head', .97], ['ques', .84]), metrics: { say: '真ん中の語', ans: 'まわりの語' },
    now: [[0, '結論：真ん中から、まわりを当てる', 'スキップグラムとは、CBOW と逆向きのやり方です。真ん中の語を見て、まわりの語を 1 つずつ当てます。'],
      [B(1), '理由：1 語から、問題がたくさんできるから', 'まわりの語の数だけ、問題ができます。文に少ししか出ない、まれな語でも、練習の回数を増やせます。'],
      [B(2), '具体例：真ん中だけを見せる', '「靴・値段・高い」で、見せるのは「値段」だけです。まわりの「靴」と「高い」を隠します。'],
      [B(3), '具体例：2 つの問題ができる', '「値段 → 靴」と「値段 → 高い」です。CBOW なら 1 問だった所から、2 問できました。'],
      [B(4), '具体例：見る幅を広げると、増える', '前後 5 語ずつをまわりと見れば、1 語から最大 10 問です。どこまで見るかは、人が決めます。'],
      [B(5), '結論：だから、まれな語が多い時に選ぶ', '専門の語や商品名を大事にしたい時に向きます。問題が増える分、CBOW より時間がかかります。']],
    paras: [p('<b>結論：</b><b>スキップグラム</b>（Skip-gram）は、すぐ隣だけでなく、少し離れた語も当てます。前の回の n-gram は続いて並ぶ語のまとまりで、別の物です。', 0),
      p('<b>理由：</b>CBOW は、まわりを平均して 1 問にします。スキップグラムは平均せず、相手の語ごとに 1 問ずつにします。', B(1)),
      p(`<b>具体例：</b>3 語の文で、3 つの語を順に真ん中と見て、残りの 2 語を当てると、1 つの文から 6 問です。ステップ 4 の地図は、8 つの文の ${PAIRS.length} 問を、100 周練習した物です。`, B(3)),
      p('<b>結論：</b>word2vec を作った人たちの手引きでも、スキップグラムは遅いが、まれな語に強いとされています。見る幅の目安は、前後 10 語ほどです。どちらが良いかは、自分の文で両方を作って比べます。この頁の「やってみる」では、前後 2 語までを見ます。', B(5))],
    callout: ['似た言葉との区別', 'n-gram は、続いて並ぶ n 個の語のまとまり。スキップグラムは、真ん中の語からまわりの語を当てる練習のやり方。名前は似ていますが、別の物です。'],
    changes: [['+', '2 つのやり方を、文の量と、まれな語で選べる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'ques'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), wide5 = t >= B(4) && t < B(5);
      const hid = t < B(1) ? t >= 900 : on(t, 1) ? true : on(t, 2) ? t >= B(2) + 400 : t < B(3) + 550 && t >= B(3), h2 = hid || (on(t, 3) && t < B(3) + 1000), n = t < B(1) ? 2 * (t >= 1850) : on(t, 1) ? stepN(t, B(1) + 200, 2, 400) : t < B(3) ? 0 : on(t, 3) ? +(t >= B(3) + 550) + (t >= B(3) + 1000) : 2;
      const five = [['●', '●', '●', '●', '●'], ['真ん中'], ['●', '●', '●', '●', '●']], k5 = wide5 ? stepN(t, B(4) + 100, 10, 85) : 0, lit5 = Object.fromEntries(Array.from({ length: k5 }, (_, i) => [i < 5 ? `0-${i}` : `2-${i - 5}`, C.yellow]));
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 118) + scene({ of: { doc: wide5 ? { rows: five, gap: 1, box: true, lit: { ...lit5, '1-0': C.orange } } : { rows: [[hid ? '？' : '靴', '値段', h2 ? '？？' : '高い']], gap: 2, box: true, lit: { '0-1': C.yellow } }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 1) || on(t, 3) }, ques: wide5 ? { w: 200, cols: [['見る幅', 58], ['問題', 146]], rows: [['前後 1', '2 問'], ['前後 5', k5 === 10 ? '10 問' : '？']], hl: k5 === 10 ? 1 : 0 } : { w: 200, cols: [['当てる問題', 100]], rows: QS.map((x, i) => (i < n ? x : ['？'])), hl: on(t, 3) && n ? n - 1 : -1 } } }), [d, wide5 ? '前の 5 語と、後の 5 語' : h2 ? '真ん中だけを見せた文' : '店の文'], [m, 'まわりを当てる AI'], [r, wide5 ? '1 語からの問題の数' : '1 語からできる問題']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '真ん中の語', C.blue, { w: '値段', term: 'doc' }) + send(t, 1420, 420, out, y, 'まわりの語', C.green, { w: '2 語', term: 'ques' });
      if (on(t, 1) && t >= B(1) + 700) s += say([r.x, TOP], '1 語から、2 問', C.green);
      if (on(t, 2) && t >= B(2) + 500) s += say([d.x, TOP], '見せるのは、1 語', C.blue);
      if (on(t, 3)) s += send(t, B(3), 500, out, y, '1 問目', C.green, { w: '靴', term: 'ques' }) + send(t, B(3) + 560, 420, out, y, '2 問目', C.green, { w: '高い', term: 'ques' });
      if (wide5 && k5 === 10) s += say([r.x, TOP], '最大 10 問', C.green);
      if (t >= B(5) + 200) s += say([m.x, TOP], 'まれな語に強い', C.green);
      s += cl(t, 'スキップグラム ＝ 真ん中の語から、まわりの語を当てる', 'word2vec の、もう 1 つのやり方。CBOW と逆向き', 'CBOW より、時間がかかる');
      s += reason(t, '1 語から、問題がたくさんできるから', 'まわりの語ごとに 1 問ずつ。少ししか出ない語でも、練習の回数を増やせる');
      s += eg(t, 2, '真ん中だけ', ['？・値段・？？', '見せるのは 1 語'], C.blue) + eg(t, 3, '2 つの問題', QS.map((x) => x[0]), C.green) + eg(t, 4, '見る幅', ['前後 1 語 → 2 問', '前後 5 語 → 最大 10 問'], C.orange);
      return s; }) };

  // 7：ネガティブサンプリング
  const SC = (w, e) => f2(score('底', w, e));
  const S_NS = { kind: 'inside', short: 'はずれを選ぶ', title: 'ネガティブサンプリング：はずれを数個だけ選んで、見分ける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'ネガティブサンプリングとは、はずれの語を数個だけ選んで練習する工夫',
    layout: Z3(['cand', .84], ['head', .97], ['sc', .84]), metrics: { say: '正解とはずれ', ans: '近くに出る点' },
    now: [[0, '結論：はずれを、数個だけ選ぶ', 'ネガティブサンプリングとは、正解の語と、選んだ数個のはずれの語とを、見分ける練習に替える工夫です。'],
      [B(1), '理由：全部の語を比べると、重いから', 'まわりの語を当てるには、全部の語に点を付けて比べます。1 万語あれば、1 問ごとに 1 万回の計算が要ります。'],
      [B(2), '具体例：1 万回が、6 回になる', '正解 1 つと、選んだはずれ 5 つだけに点を付けます。1 問の計算は、6 回で済みます。'],
      [B(3), '具体例：正解の点を、1 に近づける', `「底」の近くに「靴」は出ます。100 周の練習で、点は ${SC('靴', 0)} から ${SC('靴', 100)} に上がりました。1 が「近くに出る」です。`],
      [B(4), '具体例：はずれの点を、0 に近づける', `「底」の近くに「値段」は出ません。点は ${SC('値段', 0)} から ${SC('値段', 100)} に下がりました。0 が「近くに出ない」です。`],
      [B(5), '結論：だから、大量の文でも練習できる', '論文の目安では、はずれの数は、文が少ないと 5〜20 個、多いと 2〜5 個です。多く選ぶほど、時間がかかります。']],
    paras: [p('<b>結論：</b>ネガティブは「はずれ」、サンプリングは「選び出す」という意味です。<b>ネガティブサンプリング</b>は、「どの語か」を当てる問題を、「近くに出るか、出ないか」を見分ける問題に替えます。', 0),
      p('<b>理由：</b>正解だけで練習すると、どの語にも高い点を付ければ済んでしまいます。はずれも見せるので、似ていない語が離れます。', B(1)),
      p('<b>具体例：</b>この頁の練習では、語が 10 個だけなので、はずれは 2 つずつにしました。点は、2 つの並びを掛けて足し、0 から 1 の間に直した物です。当てられる側の語には、地図に出した並びとは別の並びを使います。だから、地図の数を掛けても、この点にはなりません。', B(3)),
      p('<b>結論：</b>本物では、よく出る語ほど、はずれに選ばれやすくします。5〜20 個、2〜5 個という目安は、2013 年の論文の実験での物です。自分の文では、試して決めます。', B(5))],
    callout: ['間違えやすい所', '「ネガティブ」は、悪い意味の言葉のことではありません。「その語の近くに出なかった語」という、はずれの見本のことです。'],
    changes: [['+', '計算を減らす工夫と、はずれの数の目安を言える']],
    draw: fixed((t) => { const q = D3('cand', 'head', 'sc'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), few = t >= B(2) && t < B(3), all = on(t, 1);
      const cnt = all ? ['1', '10', '100', '1,000', '1 万'][Math.max(0, stepN(t, B(1) + 100, 5, 180) - 1)] : '', k1 = t < B(1) ? t >= 1850 : t >= B(3) + 900, k0 = t < B(1) ? t >= 1850 : t >= B(4) + 900;
      const e1 = on(t, 3) ? ep(t, B(3) + 450, 450) : 100, e0 = on(t, 4) ? ep(t, B(4) + 450, 450) : 100;
      const cand = all ? { w: 200, cols: [['点を付ける語', 100]], rows: [['靴'], ['値段'], ['価格'], ['…']], hl: stepN(t, B(1) + 100, 4, 220) - 1 } : few ? { w: 200, cols: [['点を付ける語', 100]], rows: [['正解 1 つ'], [t >= B(2) + 500 ? 'はずれ 5 つ' : '？']], hl: t >= B(2) + 500 ? 1 : 0 } : { w: 216, cols: [['底の相手', 62], ['印', 164]], rows: [['靴', '正解'], ['値段', 'はずれ']], hl: on(t, 3) ? 0 : on(t, 4) ? 1 : -1, bad: [[1, 1]] };
      const sc = all || few ? { w: 200, cols: [['1 問の計算', 100]], rows: [[all ? `${cnt} 回` : t >= B(2) + 800 ? '6 回' : '？']], hl: 0 } : { w: 246, cols: [['相手', 48], ['練習前', 130], [e1 < 100 || e0 < 100 ? '練習中' : '練習後', 206]], rows: [['靴', SC('靴', 0), k1 || on(t, 3) && t >= B(3) + 450 ? SC('靴', e1) : '？'], ['値段', SC('値段', 0), k0 || on(t, 4) && t >= B(4) + 450 ? SC('値段', e0) : '？']], hl: on(t, 3) ? 0 : on(t, 4) ? 1 : -1 };
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 132) + scene({ of: { cand, head: { lit: (t >= 1400 && t < B(1)) || all || few || on(t, 3) || on(t, 4) }, sc } }), [d, all || few ? '点を付ける語' : '正解とはずれ'], [m, '見分ける AI'], [r, all || few ? '1 問の計算の数' : '近くに出る点']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '正解とはずれ', C.blue, { w: '2 語', term: 'cand' }) + send(t, 1420, 420, out, y, '点', C.green, { w: '点', term: 'score' });
      if (all && t >= B(1) + 1000) s += say([r.x, TOP], '1 問ごとに、1 万回', C.red);
      if (few && t >= B(2) + 800) s += say([r.x, TOP], '1 万回 → 6 回', C.green);
      if (on(t, 3)) s += send(t, B(3), 420, a, z, '正解：靴', C.blue, { w: '靴', term: 'cand' }) + (t >= B(3) + 950 ? say([r.x, TOP], '1 に近づいた', C.green) : '');
      if (on(t, 4)) s += send(t, B(4), 420, a, z, 'はずれ：値段', C.red, { w: '値段', term: 'cand' }) + (t >= B(4) + 950 ? say([r.x, TOP], '0 に近づいた', C.green) : '');
      if (t >= B(5) + 200) s += say([m.x, TOP], '数個だけで、見分ける', C.green);
      s += cl(t, 'ネガティブサンプリング ＝ はずれを数個だけ選んで、見分ける', '「どの語か」ではなく、「近くに出るか、出ないか」の練習にする', 'はずれの数は、試して決める');
      s += reason(t, '全部の語を比べると、重いから', '1 万語あれば、1 問ごとに 1 万回の計算。文が多いと、時間がかかりすぎる');
      s += eg(t, 2, '6 回で済む', ['正解 1 ＋ はずれ 5', '→ 1 万回が、6 回に'], C.green) + eg(t, 3, '正解：靴', [`${SC('靴', 0)} → ${SC('靴', 100)}`, '近くに出る：1 へ'], C.green) + eg(t, 4, 'はずれ：値段', [`${SC('値段', 0)} → ${SC('値段', 100)}`, '近くに出ない：0 へ'], C.red);
      return s; }) };

  // 8：fastText
  const G2 = (g, n = g.length) => [0, 2, 4].map((i) => [0, 1].map((j) => (g[i + j] ? (i + j < n ? g[i + j] : '？') : ''))), cells = (g, o) => g.map((x, i) => (o.includes(x) ? [i >> 1, i % 2] : null)).filter(Boolean), GC = [['3 字ずつ', 58], ['', 150]], CH = [...'<スニーカー>'];
  const S_FT = { kind: 'mech', short: 'fastText', title: 'fastText：語を字の並びに分け、知らない語も表す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'fastText とは、語を短い字の並びに分け、その数の並びを足して表す方法',
    layout: Z3(['doc', .84], ['g1', .84], ['g2', .84]), metrics: { say: '新しい語', ans: '新しい語の並び' },
    now: [[0, '結論：語を、字の並びの足し算で表す', 'fastText とは、語を短い字の並びに分け、それぞれの数の並びを足して、語を表す方法です。word2vec を広げた物です。'],
      [B(1), '理由：知らない語には、並びが無いから', 'word2vec が持つのは、練習の文に出た語だけです。新しい商品名や書き間違いには、数の並びがありません。'],
      [B(2), `具体例：スニーカーは、${SN.length} つに分かれる`, `前後に印 < と > を付け、3 字の枠を 1 字ずつずらします。「<スニ」「スニー」「ニーカ」など、${SN.length} つです。`],
      [B(3), `具体例：スニーカーズは、${same('スニーカーズ', 'スニーカー').length} つが同じ`, `練習に無い「スニーカーズ」は ${SNZ.length} つに分かれ、${same('スニーカーズ', 'スニーカー').length} つがスニーカーと同じです。その数の並びを足して、語を表せます。`],
      [B(4), `具体例：スピーカーも、${same('スピーカー', 'スニーカー').length} つが同じ`, `「スピーカー」も、「ーカー」「カー>」の ${same('スピーカー', 'スニーカー').length} つが同じです。字が似ると、意味が違っても、少し近くなることがあります。`],
      [B(5), '結論：だから、新しい語が多い仕事に向く', '商品名・専門の語・書き間違いが多い時に試します。知らない語の近い語は、使う前に人が見て確かめます。']],
    paras: [p('<b>結論：</b><b>fastText</b> は、スキップグラムの考えはそのままで、語の並びを「中の字の並びを足した物」に替えました。2016 年に論文が出ました。', 0),
      p('<b>理由：</b>word2vec は、「スニーカー」と「スニーカーズ」を、まったく別の語として扱います。字の並びを分け合えば、少ししか出ない語も、似た形の語から学べます。', B(1)),
      p('<b>具体例：</b>論文では、3 字から 6 字までの並びを全部使い、語そのものも 1 つとして足します。ここでは、見やすいように 3 字だけを数えました。印 < と > は、語の初めと終わりを区別するために付けます。', B(2)),
      p('<b>結論：</b>「底」と「裏」のように、同じ字の無い語は、字の形からは近づきません。word2vec と同じく、文での使われ方から近づきます。', B(5))],
    callout: ['試験での問われ方', '「fastText の特長は？」と問われたら、語を部分の字の並び（n-gram）に分けるので、練習に無かった語の並びも作れる、が答えです。'],
    changes: [['+', '新しい商品名や書き間違いの扱い方を選べる']],
    draw: fixed((t) => { const q = D3('doc', 'g1', 'g2'); if (!q) return scene(); const [d, m, r] = q, sp = t >= B(4) && t < B(5), ex = [[m.x + 45, 290], [r.x - 45, 290]], dx = [[d.x + 45, 290], [m.x - 45, 290]];
      const n1 = t < B(1) ? 5 * (t >= 1400) : on(t, 1) ? 0 : on(t, 2) ? stepN(t, B(2) + 100, 5, 210) : 5, win = on(t, 2) ? [Math.max(0, n1 - 1), 3] : null, n2 = t < B(1) ? 6 * (t >= 1850) : t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 500, 6, 90) : sp ? stepN(t, B(4) + 500, 5, 100) : 6, g = sp ? SP : SNZ;
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 125) + scene({ of: { doc: { rows: on(t, 2) ? [CH] : on(t, 1) ? [['スニーカーズ']] : [['スニーカー'], [sp ? 'スピーカー' : 'スニーカーズ']], gap: on(t, 2) ? 1 : 0, box: on(t, 2), win, lit: on(t, 1) ? { '0-0': C.red } : {} }, g1: on(t, 1) ? { w: 200, cols: [['練習に出た語', 100]], rows: [['スニーカー'], ['靴'], ['底']] } : { w: 206, cols: GC, rows: G2(SN, n1), hl: -1, good: n2 >= g.length && t >= B(3) ? cells(SN, g) : [] }, g2: on(t, 1) ? { w: 200, cols: [['数の並び', 100]], rows: [[t >= B(1) + 700 ? '無い' : '？']], bad: [[0, 0]] } : { w: 206, cols: GC, rows: G2(g, n2), good: n2 >= g.length ? cells(g, SN) : [] } } }), [d, on(t, 1) ? '新しい語' : '語'], [m, on(t, 1) ? 'word2vec が持つ語' : 'スニーカーの字の並び'], [r, on(t, 1) ? '新しい語の数の並び' : sp ? 'スピーカーの字の並び' : 'スニーカーズの字の並び']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '分けた字', C.blue, { w: '3 字', term: 'gram' }) + send(t, 1420, 420, ...ex, '同じ字の並び', C.green, { w: '3 字', term: 'gram' });
      if (on(t, 1)) s += send(t, B(1), 600, ...dx, '新しい語', C.red, { w: '？', term: 'doc' }) + (t >= B(1) + 700 ? say([r.x, TOP], '練習に無い語', C.red) : '');
      if (on(t, 2) && n1 === 5 && t >= B(2) + 1050) s += say([m.x, TOP], `字の並びが ${SN.length} つ`, C.green);
      if (on(t, 3)) s += send(t, B(3), 450, ...ex, '同じ並びを使う', C.green, { w: '3 字', term: 'gram' }) + (t >= B(3) + 1040 ? say([r.x, TOP], `${SNZ.length} つのうち ${same('スニーカーズ', 'スニーカー').length} つが同じ`, C.green) : '');
      if (sp) s += send(t, B(4), 450, ...ex, '同じ並びを使う', C.orange, { w: '3 字', term: 'gram' }) + (t >= B(4) + 1000 ? say([r.x, TOP], '意味は違うのに、2 つ同じ', C.red) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '知らない語も表せる', C.green);
      s += cl(t, 'fastText ＝ 語を短い字の並びに分け、その数の並びを足して表す', '練習に無かった語も、中の字の並びから作れる', '字が似ると、意味が違っても近づく');
      s += reason(t, '知らない語には、数の並びが無いから', 'word2vec が持つのは、練習に出た語だけ。新しい商品名や書き間違いは、表せない');
      s += eg(t, 2, 'スニーカー', ['<スニ　スニー　ニーカ', `ーカー　カー>　の ${SN.length} つ`], C.blue) + eg(t, 3, 'スニーカーズ', [`${SNZ.length} つのうち ${same('スニーカーズ', 'スニーカー').length} つが同じ`, '→ 数の並びを作れる'], C.green) + eg(t, 4, 'スピーカー', [`${same('スピーカー', 'スニーカー').length} つが同じ`, ['→ 意味は違うのに近づく', C.red]], C.red);
      return s; }) };

  // 9：まとめ
  const MATOME = [['単語埋め込みと分散表現', '語を、近さの分かる数の並びにする。意味は、いくつもの数に分かれて入る'],
    ['語の計算', '王 − 男 ＋ 女 は、女王の近くになる。文の偏りも写る'],
    ['word2vec', '近くに出る語を当てる練習で、文から語の並びを作る'],
    ['CBOW とスキップグラム', 'CBOW はまわり → 真ん中で速い。スキップグラムは逆で、まれな語に強い'],
    ['ネガティブサンプリング', 'はずれを数個だけ選んで見分け、計算を減らす'],
    ['fastText', '語を字の並びに分けて足す。練習に無い語も表せる']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：言葉を数の並びにする、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '語を数の並びにするわけと、作り方と、選び方を言える',
    layout: { map: [128, 440, .76], doc: [384, 440, .76], sc: [636, 440, .74], g2: [874, 440, .76] },
    metrics: { say: '店の文', ans: '語の数の並び' },
    now: [[0, '要点 1：単語埋め込みと分散表現', '単語埋め込みは、意味の近い語を近い数の並びにすることです。意味をいくつもの数に分ける表し方を、分散表現と言います。'],
      [B(1), '要点 2：語の計算', '「王 − 男 ＋ 女」は、「女王」の近くになります。語の関係を計算できますが、文の偏りも写ります。'],
      [B(2), '要点 3：word2vec', 'word2vec は、近くに出る語を当てる練習で、文から語の並びを作ります。値段と価格が、近づきました。'],
      [B(3), '要点 4：CBOW とスキップグラム', 'CBOW は、まわりから真ん中を当てて、速い方法です。スキップグラムは逆向きで、まれな語に強い方法です。'],
      [B(4), '要点 5：ネガティブサンプリング', 'ネガティブサンプリングは、はずれを数個だけ選んで見分けます。全部の語を比べないので、計算が減ります。'],
      [B(5), '要点 6：fastText', 'fastText は、語を字の並びに分けて足します。練習に無い語も表せますが、字が似た別の語も近づきます。']],
    paras: [p('<b>単語埋め込み</b>は、語を<b>分散表現</b>にして、近さを計算できるようにします。足し算と引き算で、語の関係も調べられます。', 0),
      p('作り方の代表が <b>word2vec</b> です。<b>CBOW</b> か<b>スキップグラム</b>で近くの語を当て、<b>ネガティブサンプリング</b>で計算を減らします。知らない語が多い時は、<b>fastText</b> を試します。', B(2))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '言いかえに強い検索のわけと作り方を、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('map', 'doc', 'sc', 'g2'); if (!q) return scene(); const [d, e, b, k] = q, y = 290, king = t >= B(1) && t < B(2), w2 = t >= B(2) && t < B(3), cb = t >= B(3) && t < B(3) + 550;
      const map = king ? { ...PM, pts: [...['男', '女', '王', '女王'].map((w) => pp(w)), ...(t >= B(1) + 600 ? [['計算', KING, C.orange, 'r']] : [])], arr: [[PPL.男, PPL.女, P(t, B(1) + 100, 400), C.orange]] } : { pts: w2 ? ['値段', '価格'].map((w) => pt(w, ep(t, B(2) + 50, 700))) : ['底', '裏', '値段'].slice(0, t < B(1) ? stepN(t, 950, 3, 250) : 3).map((w) => pt(w)) };
      let s = scene({ of: { map, doc: { rows: [t < B(3) ? SENT[0] : cb ? ['靴', '？？', '高い'] : t < B(4) ? ['？', '値段', '？？'] : SENT[0]], gap: 2, box: true, lit: t >= B(3) && t < B(4) ? (cb ? { '0-0': C.yellow, '0-2': C.yellow } : { '0-1': C.yellow }) : {} }, sc: { w: 206, cols: [['相手', 52], ['点', 144]], rows: [['靴', t >= B(4) + 200 ? SC('靴', 100) : '？'], ['値段', t >= B(4) + 550 ? SC('値段', 100) : '？']], hl: on(t, 4) ? (t < B(4) + 550 ? 0 : 1) : -1 }, g2: { w: 206, cols: GC, rows: G2(SNZ, t < B(5) ? 0 : stepN(t, B(5) + 50, 6, 110)), good: t >= B(5) + 700 ? cells(SNZ, SN) : [] } } });
      s = [[d, king ? '人の語の地図' : '語の地図'], [e, '店の文'], [b, '底の相手と、点'], [k, '字の並び']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 1500 && t < B(1)) s += say([d.x, y], '底の近くに、裏', C.green);
      if (king && t >= B(1) + 650) s += say([d.x, y], '女王の近く', C.green);
      if (w2 && t >= B(2) + 780) s += say([d.x, y], '近づいた', C.green);
      if (on(t, 3)) s += say([e.x, y], cb ? 'まわり → 真ん中' : '真ん中 → まわり', C.orange);
      if (on(t, 4) && t >= B(4) + 600) s += say([b.x, y], '1 と 0 に分かれた', C.green);
      if (t >= B(5) + 750) s += say([k.x, y], '4 つが同じ', C.green);
      s += note(20, 56, 304, '① 単語埋め込み', ['近い語を、近い数に', '分散表現：数に分けて持つ'], C.green, ap(t, 1700, 300));
      s += note(348, 56, 304, '② 語の計算', ['王 − 男 ＋ 女 → 女王', '文の偏りも、写る'], C.orange, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ word2vec', ['近くの語を当てる練習で', '文から、並びを作る'], C.orange, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ 2 つのやり方', ['CBOW：速い', 'スキップグラム：まれな語'], C.orange, ap(t, B(3) + 900, 400));
      s += note(348, 158, 304, '⑤ はずれを選ぶ', ['ネガティブサンプリング', '→ 計算が減る'], C.green, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ fastText', ['字の並びに分けて表す', '知らない語も表せる'], C.green, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_IN, S_DR, S_CAL, S_W2V, S_CB, S_SG, S_NS, S_FT, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：3 つの語を選び、引いて足した場所の近くにある語を探す ----
  const PW = Object.keys(PPL), PK = (q) => [PW[q.a], PW[q.b], PW[q.c]], eq = (a, b) => Math.abs(a - b) < 1e-9, firsts = (r) => r.filter((x) => eq(x[1], r[0][1])).map((x) => x[0]).join('・');
  const lab = { title: '王 − 男 ＋ 女 を計算し、近い語を探す', cam: CAM, layout: {},
    intro: '3 つの語を選んで、「1 つ目 − 2 つ目 ＋ 3 つ目」を計算します。計算した場所の近くに、どの語があるかを見ます。使った語は、答えから除きます。',
    params: [['a', '1 つ目の語', 0], ['b', '引く語', 2], ['c', '足す語', 3]].map(([k, label, v]) => ({ k, label, min: 0, max: 5, step: 1, v, unit: '', show: (x) => PW[x] })),
    results(q) { const w = PK(q), r = best(...w), v = calc3(...w); return [['渡す物', `${w[0]} − ${w[1]} ＋ ${w[2]}`, 'say'], ['計算した場所', pv(v, (x) => String(x).replace('-', '−'))], ['一番近い語', firsts(r), 'ans'], ['その語との距離', f1(r[0][1])], ['次に近い語との距離', f1((r.find((x) => !eq(x[1], r[0][1])) || r[0])[1])]]; },
    preds: [{ q: '「父 − 男 ＋ 女」を計算した。一番近い語は？', opts: ['王', '母', '女王'], ans: 1, why: '父（5、1）から男（3、1）を引いて、女（3、6）を足すと（5、6）。母の場所と同じになる。男から女への向きを、父に足した形。', tryit: '1 つ目を父、引く語を男、足す語を女にする' },
      { q: '「女王 − 女 ＋ 男」と、向きを逆にした。一番近い語は？', opts: ['王', '母', '父'], ans: 0, why: '女王（8、7）から女（3、6）を引いて、男（3、1）を足すと（8、2）。王（9、2）との距離は 1.0 で、一番近い。引く語と足す語を入れかえると、逆向きに動く。', tryit: '1 つ目を女王、引く語を女、足す語を男にする' }],
    draw: inked((q) => { const w = PK(q), v = calc3(...w), r = best(...w), out = v[0] < 0 || v[0] > 10.5 || v[1] < 0 || v[1] > 8, y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }), n1 = (x) => String(x).replace('-', '−'), mid = [0, 1].map((i) => PPL[w[0]][i] - PPL[w[1]][i]);
      return l2(275, 385) + l2(615, 715) + thing('ppl', 180, y, .84, { w: 206, cols: [['語', 45], ['数 1', 110], ['数 2', 168]], rows: w.map((x) => [x, ...PPL[x].map(String)]) }) + thing('sum', 500, y, .84, { w: 214, cols: [['計算', 58], ['並び', 152]], rows: [[w[0], pv(PPL[w[0]])], [`− ${w[1]}`, pv(mid, n1)], [`＋ ${w[2]}`, pv(v, n1)]], hl: 2 }) + thing('pmap', 820, y, .84, { ...PM, pts: [...[...new Set([...w, r[0][0]])].map((x) => pp(x)), ...(out ? [] : [['計', v, C.orange, 'b']])] }) +
        namer('ppl', 180, 550, '選んだ語') + namer('sum', 500, 550, '引いて、足す') + namer('pmap', 820, 550, '語の地図') +
        note(20, 40, 470, '渡す物', [`${w[0]} − ${w[1]} ＋ ${w[2]}`, w[1] === w[2] ? '同じ語を引いて足すので、動かない' : `${w[1]} → ${w[2]} の、差の向きを足す`], C.blue) + note(530, 40, 450, '一番近い語', [`${firsts(r)}（距離 ${f1(r[0][1])}）`, out ? '計算した場所は、地図の外' : r[0][1] > 3 ? '遠いので、当てにしない' : '「計」が、計算した場所'], r[0][1] > 3 ? C.red : C.green); }) };

  // ---- やってみる：言いかえを足して、口コミの検索を直す（この頁の中だけの模擬）。最後に、会議に出せる決め書が残る ----
  const REV = [['靴の底がはがれた', 1], ['裏がめくれた', 1], ['靴の底が厚い', 0], ['値段が高い', 0], ['箱の裏が破れた', 0]]; // 1：先に読みたい、靴の底の困り事
  const hits = (ws) => REV.map((r, i) => (ws.some((w) => r[0].includes(w)) ? i : -1)).filter((i) => i >= 0), good = (h) => h.filter((i) => REV[i][1]).length;
  // 漏れた困り事は、出した番号から求める（決めた文を返すと、見つけた物を「漏れた」と言ってしまう）
  const why = (ws, h) => { const miss = REV.filter((x, i) => x[1] && !h.includes(i)).map((x) => `「${x[0]}」`), mix = h.length > good(h); return miss.length ? `理由：違う語で書いた${miss.join('と')}が漏れた` : `理由：${ws.length > 1 ? '言いかえで' : ''}漏れは無くなった。${mix ? '代わりに、違う話も出るので、人が読んで分ける' : '違う話も出ていない'}`; };
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '「底」で探すと、「裏がめくれた」が漏れる。言いかえとして足す語を、わけを付けて決めたい。会議に出せる決め書にして。',
    cards: ['show', 'pairs 5', 'train 0', 'train 100', 'near 底', 'near 高い', 'choose 裏', 'search 底', 'search 底 裏', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '5 番の文から、スキップグラムの問題が何問できるかと、そのわけを予想してから確かめる。まわりは前後 2 語まで（show と pairs 5）', ok: (s) => !!s.f.show && !!s.f.pairs }, { t: '練習 0 周と 100 周で、「底」と「裏」の距離がどう変わるかを予想してから比べる（train 0 と train 100）', ok: (s) => !!s.seen[0] && !!s.seen[100] }, { t: '「底」に一番近い語と、「高い」に一番近い語を予想してから調べる（near 語 を 2 回）', ok: (s) => !!s.nr['底'] && !!s.nr['高い'] }, { t: '言いかえに足す語と、そのわけを予想してから選ぶ（choose 語）', ok: (s) => !!s.f.pick }, { t: '足す前と後で、出る口コミの数を予想してから比べ、決め書を出す（search 底、search 底 裏、sheet）', ok: (s) => !!s.f.s1 && !!s.f.s2 && !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で、練習に使う文を見る', k: 'd' }], hist: [], f: {}, seen: {}, nr: {}, ep: null, last: null }),
    metrics: (s) => ({ say: '店の文', ans: s && s.f ? (s.f.sheet ? '決め書ができた' : s.f.pick ? '足す語を決めた' : '足す語を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      const no = (w) => [o(`「${w}」は、練習の文に出ていないので、数の並びが無い`, 'e'), o('理由：word2vec は、練習に出た語の並びしか持たない。知らない語には fastText を試す', 'h'), o(`# 次の一手：${VOC.join('・')} から選ぶ。例：near 底`, 'd')];
      if (c === 'show') { s.f.show = true; return { out: [o('練習に使う、店の文（つなぎの語は除いた）', 'h'), ...SENT.map((x, i) => o(`${i + 1}　${x.join('・')}`)), o('# 次は pairs 5 で、5 番の文から問題を作る', 'd')] }; }
      m = /^pairs (\d+)$/.exec(c);
      if (m) { const n = Number(m[1]); if (n < 1 || n > SENT.length) return { out: [o(`文は 1〜${SENT.length} 番。例：pairs 5`, 'e')] }; s.f.pairs = true; const x = SENT[n - 1], ps = x.flatMap((w, i) => x.filter((_, j) => j !== i).map((v) => `${w} → ${v}`));
        return { out: [o(`${n} 番の文から、スキップグラムの問題が ${ps.length} 問`, 'h'), o(ps.join('　')), o('理由：この練習では、前後 2 語までをまわりと見る。3 つの語を順に真ん中にし、残りの 2 語を当てる。3 × 2 ＝ 6'), o('# 次は train 0。練習の前の地図を見る', 'd')] }; }
      if (/^pairs/.test(c)) return { out: [o('pairs 文の番号。例：pairs 5', 'e')] };
      m = /^train (\d+)$/.exec(c);
      if (m) { const n = Number(m[1]); if (n > EP) return { out: [o(`練習は 0〜${EP} 周まで。例：train 100`, 'e')] }; s.ep = n; s.seen[n] = true; s.last = null;
        return { out: [o(`${n} 周、練習した（${PAIRS.length} 問 × ${n} 周。はずれは ${NEG} つずつ）`, 'h'), o(`底と裏の距離 ${f1(dist('底', '裏', n))}　値段と価格 ${f1(dist('値段', '価格', n))}　底と値段 ${f1(dist('底', '値段', n))}`), o(n === 0 ? '理由：初めの場所は、意味を見ずに決めた。近くても、似ているわけではない' : n < 10 ? '理由：練習が少ないので、まだ動いている途中' : '理由：まわりの語が同じ語は、同じ方へ動かされて近づいた。はずれとして選ばれた語は、離れた'), o(n === 0 ? '# 次は train 100 で、距離がどう変わるかを比べる' : '# 次は near 底 で、近い語を調べる', 'd')] }; }
      if (/^train/.test(c)) return { out: [o('train 周の数。例：train 100', 'e')] };
      m = /^near (\S+)$/.exec(c);
      if (m) { const w = m[1]; if (!VOC.includes(w)) return { out: no(w) }; if (s.ep === null) return { out: [o('まだ調べられない。train 100 で、先に練習する', 'e')] }; const r = nears(w, s.ep).slice(0, 3); s.last = [w, r];
        if (s.ep < 10) return { out: [o(`${s.ep} 周の地図で「${w}」に近い語：${r.map(([x, d]) => `${x} ${f1(d)}`).join('　')}`, 'h'), o('理由：練習がほとんど無いので、この近さは意味を表していない', 'e'), o('# 次の一手：train 100 で練習してから、もう一度調べる', 'd')] };
        s.nr[w] = true; return { out: [o(`${s.ep} 周の地図で「${w}」に近い語：${r.map(([x, d]) => `${x} ${f1(d)}`).join('　')}`, 'h'), o(['高い', '安い'].includes(w) ? '理由：「高い」と「安い」は反対の意味。でも、同じ「値段」「価格」といっしょに出るので、近くなる' : `理由：「${w}」と似たまわりに出る語ほど、近くなる。距離が大きい語は、似ていない`), o(s.nr['底'] && s.nr['高い'] ? '# 次は choose 語 で、「底」の言いかえに足す語を選ぶ' : s.nr['底'] ? '# 次は near 高い。近い語が、いつも同じ意味かを見る' : '# 次は near 底 で、「底」に近い語を調べる', 'd')] }; }
      if (/^near/.test(c)) return { out: [o('near 語。例：near 底', 'e')] };
      m = /^choose (\S+)$/.exec(c);
      if (m) { const w = m[1]; if (!VOC.includes(w)) return { out: no(w) }; if (!s.nr['底']) return { out: [o('まだ選べない。near 底 で、近い語を調べてから選ぶ', 'e')] };
        if (w === '底') return { out: [o('違う。「底」は、もう探している語', 'e'), o('# 次の一手：「底」と近い、別の語を選ぶ', 'd')] };
        if (w !== '裏') return { out: [o(`違う。「${w}」は、「底」の言いかえではない`, 'e'), o(`理由：100 周の地図での距離は ${D1('底', w)}。${['はがれる', '破れる', '靴', '箱'].includes(w) ? '「底」といっしょに出る語で、代わりに入る語ではない' : '「底」とは、まわりに出る語が違う'}`, 'h'), o('# 次の一手：距離が一番小さく、「靴の〇〇がはがれた」の〇〇に入る語を選ぶ', 'd')] };
        s.f.pick = w; return { out: [o('正しい：言いかえに「裏」を足す', 'h'), o(`理由：100 周の地図で「底」に一番近く（距離 約 ${D1('底', '裏')}）、「靴の裏がはがれた」と、代わりに入れても通じる`), o('# 次は search 底 と search 底 裏 で、足す前と後を比べる', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 語。例：choose 裏', 'e')] };
      m = /^search (.+)$/.exec(c);
      if (m) { const ws = [...new Set(m[1].split(' '))], h = hits(ws); if (ws.length === 1 && ws[0] === '底') s.f.s1 = true; if (ws.length === 2 && ws.includes('底') && ws.includes('裏')) s.f.s2 = true;
        if (!h.length) return { out: [o(`「${ws.join('・')}」が入った口コミは 0 件`, 'e'), o('理由：同じ語が無いと出てこない。言いかえを足して探す', 'h'), o('# 次の一手：search 底 裏', 'd')] };
        return { out: [o(`「${ws.join('・')}」で ${h.length} 件`, 'h'), ...h.map((i) => o(`${i + 1}　${REV[i][0]}　${REV[i][1] ? '← 靴の底の困り事' : '（違う話）'}`)), o(`靴の底の困り事 ${good(REV.map((_, i) => i))} 件のうち、${good(h)} 件を見つけた。出した ${h.length} 件のうち、正しいのは ${good(h)} 件`), o(why(ws, h)), o(s.f.s1 && s.f.s2 ? (s.f.pick ? '# 次は sheet で、会議に出す決め書にする' : '# 次は choose 語 で、足す語を決める') : s.f.s1 ? '# 次は search 底 裏 で、足した後を見る' : '# 次は search 底 で、足す前を見る', 'd')] }; }
      if (/^search/.test(c)) return { out: [o('search 語 語。例：search 底 裏', 'e')] };
      if (c === 'sheet') { if (!s.f.pick) return { out: [o('まだ出せない。先に choose で、足す語を選ぶ', 'e')] }; if (!s.f.s1 || !s.f.s2) return { out: [o('まだ出せない。先に search 底 と search 底 裏 で、前と後を比べる', 'e')] }; s.f.sheet = true; const a = hits(['底']), b = hits(['底', '裏']);
        return { out: [o('言いかえに強い検索の決め書（会議に、そのまま出せる形）', 'h'), o('目的：「裏がめくれた」のような、言いかえた困り事も、毎朝先に読む'), o('作り方：word2vec で、店の文から語の並びを作る。まれな語も大事なので、スキップグラムを選び、ネガティブサンプリングで計算を減らす'), o(`足す語：「底」に「裏」。わけ：距離が約 ${D1('底', '裏')} で一番近く、代わりに入れても通じる`), o(`効き目：見つけた困り事 ${good(a)} 件 → ${good(b)} 件（全 2 件）。出る口コミは ${a.length} 件 → ${b.length} 件に増え、違う話も混ざる`), o('気を付ける事：「高い」と「安い」のように、反対の語も近くなる。足す語は、必ず人が見て決める'), o('知らない語：新しい商品名や書き間違いは、fastText と比べて選ぶ'), o('個人情報：名前・電話番号・注文番号は、練習に使う前に消す'), o('確かめ方：人が印を付けた口コミ 50 件で、見つけた割合と、出した物の正しさを、足す前と後で比べる'), o('決める人：足す語は店長、月に 1 度の見直しは口コミの係'), o('# 件数や担当は例。自分の会社の数に書き替えて使う', 'd'), o('結果：なぜその語を足すかを、距離と、前と後の数で説明できる決め書になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, seen: {}, nr: {}, ep: null, last: null }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ pairs 番号 ／ train 周 ／ near 語 ／ choose 語 ／ search 語 語 ／ sheet ／ reset。例：near 底')] };
      return { out: [o('使えるのは show・pairs・train・near・choose・search・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const e = s.ep, w4 = ['底', '裏', '値段', '価格'], near = s.last;
      return thing('doc', 140, 400, .78, { rows: [SENT[4], SENT[5]], gap: 1.6, box: true, lit: s.f.pick ? { '0-1': C.yellow, '1-1': C.yellow } : {} }) + thing('map', 410, 400, .78, { pts: e === null ? [] : w4.map((w) => { const v = pos(w, e).map((x, i) => Math.max(i ? -.5 : -4, Math.min(i ? 4.6 : 4, x))); return [w, v, WC[w][0], e < 10 ? { 底: 't', 裏: 'r', 値段: 'l', 価格: 'b' }[w] : WC[w][1]]; }) }) + thing('dst', 680, 400, .78, { w: 214, cols: [[near ? `${near[0]} に` : '近い語', 65], ['距離', 160]], rows: near ? near[1].map(([w, d]) => [w, f1(d)]) : [['？', '？']], hl: near ? 0 : -1 }) +
        namer('doc', 140, 482, '店の文（5・6 番）') + namer('map', 410, 482, e === null ? '語の地図：まだ' : `${e} 周した地図`) + namer('dst', 680, 482, '近い語') +
        note(24, 40, 772, '店長の頼み', ['「底」で探すと、「裏がめくれた」が漏れる。足す語を決めたい'], C.teal) +
        note(20, 506, 780, '決まった事', [[s.f.pick ? `足す語：${s.f.pick}` : '足す語：まだ', `前と後の比べ：${s.f.s1 && s.f.s2 ? '済み' : 'まだ'}`].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '単語埋め込みとは、どういう物？', opts: ['文の中に、別の文を埋めて隠すこと', '意味の近い語を、近い数の並びで表すこと', '語を、五十音の番号に置きかえること'], ans: 1, why: '似た使い方の語が、近い数の並びになる。だから、字が違う語どうしの近さを計算できる。' },
    { k: 'pick', q: '分散表現と、ワンホットベクトルの違いは？', opts: ['分散表現は、1 か所だけが 1 になる', '分散表現は、語が増えると、必ず同じ数だけ長くなる', '分散表現は、意味をいくつもの数に分けて持ち、近さが距離に出る'], ans: 2, why: 'ワンホットは 1 か所だけが 1 で、どの 2 語も同じ距離。分散表現は、近い語ほど距離が小さい。' },
    { k: 'pick', q: '国（2、1）、首都（2、5）、別の国（7、2）。「首都 − 国 ＋ 別の国」の場所は？', opts: ['（7、6）', '（11、8）', '（−3、4）'], ans: 0, why: '1 番目は 2 − 2 ＋ 7 ＝ 7、2 番目は 5 − 1 ＋ 2 ＝ 6。この近くに、別の国の首都があるかを見る。' },
    { k: 'pick', q: 'word2vec は、何をくり返して語の並びを作る？', opts: ['人が、語の意味を 1 つずつ書く', '文の中で、近くに出る語を当てる', '辞書の説明の長さを数える'], ans: 1, why: '近くの語を当てる練習で並びを直していく。正解は文の中にあるので、人が付けなくてよい。' },
    { k: 'pick', q: '「犬・が・走る」の「犬」と「走る」から、真ん中の「が」を当てる練習。どちらのやり方？', opts: ['CBOW', 'スキップグラム', 'fastText'], ans: 0, why: 'まわりから真ん中を当てるのが CBOW。スキップグラムは、真ん中からまわりを当てる。' },
    { k: 'pick', q: 'スキップグラムで、前後 2 語ずつをまわりと見る。文の中ほどの 1 語から、問題は何問できる？', opts: ['1 問', '2 問', '4 問'], ans: 2, why: '前の 2 語と後の 2 語で、2 ＋ 2 ＝ 4 問。CBOW なら、4 語をまとめて 1 問になる。' },
    { k: 'pick', q: 'ネガティブサンプリングを使う、いちばんのわけは？', opts: ['悪い意味の語を、文から消すため', '全部の語と比べずに済み、計算が減るため', '人が、正解を付けやすくするため'], ans: 1, why: '正解と、選んだ数個のはずれだけを見分ける。1 万語全部に点を付ける計算が要らなくなる。' },
    { k: 'pick', q: '練習に 1 回も出なかった商品名も、数の並びで表したい。選ぶのは？', opts: ['fastText', 'word2vec', 'ワンホットベクトル'], ans: 0, why: 'fastText は、語を字の並びに分けて足すので、知らない語でも並びを作れる。ただし、字が似た別の語も近づく。' },
    { k: 'order', q: '店の文から、言いかえの表を作る。順に並べる', items: ['何のために使うかを決める', '名前や電話番号を消し、文を語に分ける', 'word2vec で、近くの語を当てる練習をする', '「底」に近い語を、距離の小さい順に出す', '人が見て、足す語を決め、前と後を比べる'], shuffled: ['word2vec で、近くの語を当てる練習をする', '人が見て、足す語を決め、前と後を比べる', '何のために使うかを決める', '「底」に近い語を、距離の小さい順に出す', '名前や電話番号を消し、文を語に分ける'], why: '正しい順は、目的 → 消して分ける → 練習 → 近い語 → 人が決めて比べる。近い語をそのまま足すと、反対の意味の語も混ざる。' },
    { k: 'pick', q: 'word2vec で「高い」に近い語を探すと、「安い」が一番に出た。なぜ？', opts: ['計算が壊れているから', '「安い」の方が、字の数が多いから', '反対の意味でも、同じような文の中に出るから'], ans: 2, why: '近さは、まわりに出る語が似ているかで決まる。「値段が高い」「値段が安い」のように、同じまわりに出るので近くなる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「言いかえに強い検索」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['言いかえに強い検索には、語を数の並びにする方法が効きます', 'なぜなら、似た文に出る語が近い数になり、字が違っても近さを計算できるからです', '例えば靴の店です。「底」に一番近い語は「裏」で、「裏がめくれた」も見つかりました', 'だから、近い語の候補は機械が出し、足す語は人が決める形で始めましょう'], shuffled: ['例えば靴の店です。「底」に一番近い語は「裏」で、「裏がめくれた」も見つかりました', 'だから、近い語の候補は機械が出し、足す語は人が決める形で始めましょう', 'なぜなら、似た文に出る語が近い数になり、字が違っても近さを計算できるからです', '言いかえに強い検索には、語を数の並びにする方法が効きます'], why: '正しい順は、数の並びが効く → 近さを計算できるから → 靴の店の例 → だから、候補は機械、決めるのは人。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「近い語を全部、自動で足せば、人は要らないのでは」。一番よい答えは？', opts: ['はい。近い語は、必ず同じ意味だからです。確かめる人を減らして、全部の語を自動で足しましょう', '人の確かめは要ります。「高い」と「安い」のような反対の語も近くなるからです。候補は機械が出し、足す語は人が決めましょう', 'いいえ。近い語には、意味が 1 つも無いからです。機械は使わず、言いかえは人が全部思い出して書きましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。機械に任せる所と、人が決める所を分けて言う。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「来月出る新しい商品名も、この仕組みで探せますか」。一番よい答えは？', opts: ['はい。word2vec は、世の中の全部の語を知っています。新しい商品名も、何もしなくても探せます', '分かりません。新しい語の事は、だれにも決められないからです。商品が出てから 1 年待ちましょう', '今の word2vec では、できません。練習に出た語しか持たないからです。新しい文で練習し直すか、fastText と比べましょう'], ans: 2, why: 'できない事を先に言い、わけと、選べる手を 2 つ示す。次に何をすればよいかが、現場に伝わる。' },
    { k: 'pick', role: 'qa', q: '人事の人の質問「社員の紹介文の近さで、昇進の候補を選べますか」。一番よい答えは？', opts: ['お勧めしません。文にある男女などの思い込みも、近さに写るからです。人を選ぶ所には使わず、紹介文を探す手伝いから始めましょう', 'はい。数で計算するので、思い込みは入りません。近い順に上から選べば、だれが見ても公平です', 'はい。数の個数を増やせば、思い込みは全部消えます。なるべく長い並びにして、その順で決めましょう'], ans: 0, why: '文の偏りは、語の並びにも写る。数で計算したから公平、とは言えない。使ってよい所も合わせて言う。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { doc: '店の文', head: '練習する AI', map: '語の地図', hot: 'ワンホット', vec: '分散表現', dst: '語と語の距離', ppl: '語の 2 つの数', sum: '引いて、足す', pmap: '語の地図', hole: '当たりの語', ques: '当てる問題', cand: '正解とはずれ', sc: '近くに出る点', g1: '字の並び', g2: '新しい語の並び' };
  const Q1 = (h, n = 2, w = 200) => ({ w, cols: [[h, w / 2]], rows: Array.from({ length: n }, () => ['？']) });
  const PLAIN = { doc: { rows: [SENT[0], SENT[1]], gap: 1.6, box: true }, map: {}, hot: Q1('並び', 3), vec: Q1('並び', 3), dst: Q1('距離'), ppl: Q1('数', 3), sum: Q1('計算', 3), pmap: PM, hole: Q1('？？ に入る語'), ques: Q1('当てる問題'), cand: Q1('点を付ける語'), sc: Q1('点'), g1: Q1('3 字ずつ', 3), g2: Q1('3 字ずつ', 3) };
  const M4 = { pts: ['底', '裏', '値段', '価格'].map((w) => pt(w)) }, CTY = [['国', '2', '1'], ['首都', '2', '5'], ['別の国', '7', '2']], CY = { w: 214, cols: [['語', 52], ['数 1', 122], ['数 2', 180]], rows: CTY };
  const Q_FIG = [[1, ['doc', 'map'], (a) => (a ? { map: M4 } : {})], [2, ['hot', 'vec', 'dst'], (a) => (a ? { hot: { w: 200, cols: [['語', 48], ['並び', 138]], rows: HR }, vec: { w: 236, cols: [['語', 42], ['数 1', 112], ['数 2', 188]], rows: VR }, dst: { w: 262, cols: [['組', 50], ['ワンホット', 142], ['分散', 226]], rows: [['底と裏', hd('底', '裏'), D1('底', '裏')], ['底と値段', hd('底', '値段'), D1('底', '値段')]] } } : {})],
    [3, ['ppl', 'sum'], (a) => ({ ppl: CY, sum: a ? { w: 214, cols: [['計算', 64], ['並び', 158]], rows: [['首都', '（2、5）'], ['− 国', '（0、4）'], ['＋ 別の国', '（7、6）']], hl: 2 } : PLAIN.sum })], [4, ['doc', 'head', 'map'], (a) => (a ? { map: M4 } : {})],
    [5, ['doc', 'head'], () => ({ doc: { rows: [['犬', '？', '走る']], gap: 2, box: true, lit: { '0-0': C.yellow, '0-2': C.yellow } } })], [6, ['doc', 'ques'], (a) => ({ doc: { rows: [['●', '●', '真ん中', '●', '●']], gap: 2, box: true, lit: a ? { '0-0': C.yellow, '0-1': C.yellow, '0-3': C.yellow, '0-4': C.yellow } : { '0-2': C.orange } }, ques: a ? { w: 200, cols: [['当てる問題', 100]], rows: [['前 2 ＋ 後 2'], ['＝ 4 問']] } : PLAIN.ques })],
    [7, ['cand', 'head', 'sc'], (a) => (a ? { cand: { w: 200, cols: [['点を付ける語', 100]], rows: [['正解 1 つ'], ['はずれ 数個']] }, sc: { w: 200, cols: [['1 問の計算', 100]], rows: [['数回']] } } : {})], [8, ['doc', 'g2'], (a) => ({ doc: { rows: [['スニーカーズ']] }, g2: a ? { w: 206, cols: GC, rows: G2(SNZ), good: cells(SNZ, SN) } : PLAIN.g2 })],
    [9, ['doc', 'head', 'map']], [1, ['doc', 'map'], () => ({ doc: { rows: [SENT[0], SENT[2]], gap: 1.6, box: true } })], [9, ['doc', 'head', 'map']], [1, ['doc', 'map']], [8, ['doc', 'g2'], () => ({ doc: { rows: [['新商品']] } })], [3, ['ppl', 'pmap']]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 3 ? [180, 500, 820] : [310, 690], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' ? .92 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '言葉を数の並びにする', [no2 === 9 ? '見るの全部を思い出して答える' : `ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    doc: { t: '店の文', m: [], d: '靴の店の短い文。この回のために作った 8 つで、つなぎの語は除いてある。' },
    tool: { t: '練習する AI', m: [], d: '語を数の並びに直したり、近くの語を当てる練習をしたりするプログラム。' },
    nums: { t: '数の並び', m: ['数の並び'], d: 'いくつかの数を、決まった順に並べた物。ベクトルとも言う。' },
    emb: { t: '単語埋め込み', m: ['単語埋め込み'], d: '意味の近い語を、近い数の並びで表すこと。できた並びも、こう呼ぶ。' },
    dr: { t: '分散表現', m: ['分散表現'], d: '1 つの語の意味を、いくつもの数に分けて持たせる表し方。' },
    hot: { t: 'ワンホットベクトル', m: ['ワンホットベクトル', 'ワンホット'], d: '1 か所だけが 1 で、残りが 0 の数の並び。' },
    map: { t: '語の地図', m: [], d: '語の 2 つの数を、横と縦の場所と見て打った図。近くの点ほど、似た使い方の語。' },
    pmap: { t: '人の語の地図', m: [], d: '王・女王・男・女の 2 つの数を、横と縦の場所と見て打った図。数は、この例のために決めた物。' },
    vec: { t: '語の 2 つの数', m: [], d: '語を表す数の並び。ここでは 2 つだが、本物は数百個ほどある。' },
    dst: { t: '語と語の距離', m: [], d: '2 つの語の場所が、どれだけ離れているか。小さいほど似た使い方の語。' },
    ppl: { t: '人の語の、2 つの数', m: [], d: '足し算と引き算を手で確かめるために決めた数。練習で作った物ではない。' },
    sum: { t: '引いて、足す', m: [], d: '1 番目どうし、2 番目どうしで、引き算と足し算をする。' },
    ana: { t: '類推', m: ['類推'], d: '「男に対する女は、王に対する何か」のように、同じ関係の相手を当てること。' },
    w2v: { t: 'word2vec', m: ['word2vec'], d: '近くに出る語を当てる練習をくり返して、語の数の並びを作る方法。' },
    cbow: { t: 'CBOW', m: ['CBOW'], d: 'まわりの語から、真ん中の語を当てる練習のやり方。速い。' },
    skip: { t: 'スキップグラム', m: ['スキップグラム'], d: '真ん中の語から、まわりの語を当てる練習のやり方。まれな語に強い。' },
    hole: { t: '当たりの語', m: [], d: '隠した真ん中に入る語。店の文で、実際にそこに出る語が当たり。' },
    ques: { t: '当てる問題', m: [], d: '真ん中の語を見て、まわりの語を 1 つ当てる問題。' },
    neg: { t: 'ネガティブサンプリング', m: ['ネガティブサンプリング'], d: '正解と、選んだ数個のはずれの語とを見分ける練習にして、計算を減らす工夫。' },
    cand: { t: '正解とはずれ', m: [], d: '近くに出る語が正解、近くに出ない語から選んだ物がはずれ。' },
    score: { t: '近くに出る点', m: [], d: '2 つの語が近くに出そうな度合い。1 に近いほど出そう、0 に近いほど出なさそう。' },
    ft: { t: 'fastText', m: ['fastText'], d: '語を短い字の並びに分け、その数の並びを足して語を表す方法。' },
    gram: { t: '3 字ずつの並び', m: [], d: '語の前後に印 < と > を付け、3 字の枠を 1 字ずつずらして取り出した物。' },
    bow: { t: 'BoW', m: ['BoW'], d: '1 つの文書を、どの語が何回出たかだけで表す方法。順番は捨てる。' },
    ngram: { t: 'n-gram', m: ['n-gram'], d: '続けて並ぶ n 個の語や字を、1 つのまとまりにした物。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-093', tab: '言葉を数の並びにする', color: C.orange,
    kick: 'AI・機械学習 ・ 第 72 回 ／ 全 251 回', title: '言葉を数の並びにする',
    goal: '語を数の並びにするわけと作り方を説明し、言いかえに強い検索の決め書を会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['文と語', C.blue], ['いま見ている語', C.yellow], ['AI がしていること', C.orange], ['出てきた並び・答え', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { sent: SENT, voc: VOC, pairs: PAIRS, dist, score, nears, ppl: PPL, calc3, best, gram3, same, hd }, // 頁の中の計算（ai-093.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '語を数の並びにすると、字が違う語の近さを計算できる。近い語が同じ意味とは限らないので、人が決める' });
})();
