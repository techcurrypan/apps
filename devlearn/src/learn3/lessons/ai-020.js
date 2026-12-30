// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-020：Transformer（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：Transformer の論文（2017 年）と、言語処理の教科書（Transformer の章）。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-093.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-020.test.ts が確かめる） ----
  // 文「靴の箱が破れた。それを替えて」から、4 つの語だけを使う（つなぎの語は除いた）。クエリ・キー・バリューの数は、手で計算できるように決めた物（本物は練習で決まる）
  const W = ['靴', '箱', '破れた', 'それ'], SENT = [W];
  const QM = { 靴: [2, 0, 0, 0], 箱: [1, 0, 1, 0], 破れた: [1, 1, 0, 1], それ: [2, 1, 0, 1] }, KM = { 靴: [1, 0, 1, 0], 箱: [2, 1, 0, 1], 破れた: [0, 0, 2, 0], それ: [0, 1, 0, 1] }, VM = { 靴: [10, 0], 箱: [0, 10], 破れた: [10, 10], それ: [5, 0] };
  const Q2 = [0, 2, 3, 0], K2 = { 靴: [2, 0, 0, 1], 箱: [0, 1, 0, 2], 破れた: [1, 0, 2, 0], それ: [2, 1, 0, 0] }; // 2 つ目の見方（「それ」に何が起きたか、を探す）
  const inner = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0), soft = (v) => { const e = v.map((x) => (x === null ? 0 : Math.exp(x))), z = e.reduce((a, b) => a + b, 0); return e.map((x) => x / z); };
  const DK = 4, RT = Math.sqrt(DK), dots = (w, k = KM, q = QM[w]) => W.map((x) => inner(q, k[x])); // DK：1 つのクエリ・キーが持つ数の個数
  const divd = (w, o = {}) => dots(w, o.k, o.q).map((x, i) => (o.mask && i > W.indexOf(w) ? null : o.raw ? x : x / RT)), wts = (w, o = {}) => soft(divd(w, o)); // mask：先の語を隠す、raw：割らない
  const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2).replace('-', '−'), pv = (v, f = String) => `（${v.map(f).join('、')}）`, r2 = (v) => Number(v.toFixed(2));
  const SELF = wts('それ'), S2 = SELF.map(r2), H2 = wts('それ', { k: K2, q: Q2 }), RAW = wts('それ', { raw: true }), OPEN = wts('箱'), HIDE = wts('箱', { mask: true });
  const partV = (n) => [0, 1].map((a) => W.slice(0, n).reduce((s, w, i) => s + S2[i] * VM[w][a], 0)), MIX = partV(4); // 画面に出した 2 桁の重みで足す（見えている数だけで検算できる）
  // 位置エンコーディング：論文の式で、数が 2 つの時（sin と cos）。p は 0 から数える
  const PE = (p) => [Math.sin(p), Math.cos(p)], DOGV = [2, 1], withP = (p) => DOGV.map((x, i) => x + PE(p)[i]);

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    doc: { k: 'doc', c: C.blue, term: 'doc' },
    head: { k: 'head', c: C.orange, term: 'tool' },
    out: { k: 'tbl', c: C.green, term: 'out' },
    qv: { k: 'tbl', c: C.blue, term: 'query' },
    kv: { k: 'tbl', c: C.blue, term: 'key' },
    dot: { k: 'tbl', c: C.green, term: 'dot' },
    div: { k: 'tbl', c: C.orange, term: 'div' },
    wt: { k: 'tbl', c: C.green, term: 'wt' },
    val: { k: 'tbl', c: C.blue, term: 'val' },
    vmap: { k: 'map', c: C.green, term: 'vmap' },
    h1: { k: 'tbl', c: C.green, term: 'wt' },
    h2: { k: 'tbl', c: C.green, term: 'wt' },
    mk: { k: 'tbl', c: C.orange, term: 'mask' },
    pe: { k: 'tbl', c: C.orange, term: 'pos' },
    sum: { k: 'tbl', c: C.green, term: 'psum' }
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
    for (const id of ids) { const q = { ...at(id), ...((o.as || {})[id] || {}) }; // o.as[id]：この動きの間だけ、別の物として描く（色と説明）
      s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k](q, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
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

  const VR0 = { r: [5.2, -1, 10.4] }, VC = { 靴: [C.blue, 't'], 箱: [C.blue, 'l'], 破れた: [C.blue, 'b'], それ: [C.orange, 't'] };
  const bv = (v, f = String) => v.map(f).join('、'); // 板の表に入れる数。かっこを付けると、縦の線に重なる
  const vp = (w, v = VM[w], side) => [w, v, VC[w][0], side || VC[w][1]], sp4 = (v) => v.join(' '), wr = (v, n = 4) => W.map((w, i) => [w, i < n ? f2(v[i]) : '？']);
  const LIT = (...w) => Object.fromEntries(w.map((x) => [`0-${W.indexOf(x)}`, C.yellow])), DOC4 = { rows: [W], gap: 1.6, box: true };
  const T2 = (a, b, rows, o = {}) => ({ w: o.w || 206, cols: [[a, o.x1 || 52], [b, o.x2 || 146]], rows, ...o });

  // 1：Transformer
  const S_TF = { kind: 'intro', short: 'どんな網か', title: 'Transformer：全部の語を、一度に見くらべる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Transformer とは、文の全部の語どうしを、一度に見くらべる網',
    layout: Z3(['doc', .84], ['head', .97], ['out', .84]), metrics: { say: '文', ans: '語のつながり' },
    now: [[0, '結論：全部の語を、一度に見くらべる', 'Transformer とは、全部の語を一度に見くらべる網（計算をつないだ仕組み）です。AI を選ぶわけを、会議で話せるようになります。'],
      [B(1), '理由：順に読むと、遠い語がうすれるから', '前からあった網は、1 語ずつ順に読み、覚えを次へ渡します。文が長いと、はじめの語の覚えが、うすれやすくなります。'],
      [B(2), '具体例：「それ」が、箱を見つける', '「靴の箱が破れた。それを替えて」。離れた「箱」も直接見るので、「それ」が箱だと分かります。'],
      [B(3), '具体例：順番待ちが、要らない', `${W.length} 語を順に読むと、${W.length} 回の番待ちです。Transformer は、全部の語を同時に計算するので、1 回で済みます。`],
      [B(4), '具体例：見くらべを、重ねる', '1 回目で「それ」に箱の意味が入ります。2 回目は、それを使って、箱が破れた事まで読めます。論文では 6 段重ねました。'],
      [B(5), '結論：だから、今の文章 AI の土台', '文章を書く AI の多くが、この形です。ただし、語の数が 2 倍になると、見くらべる組は 4 倍に増えます。']],
    paras: [p('<b>結論：</b><b>Transformer</b> とは、文の全部の語どうしを、一度に見くらべる<b>網</b>です。網は、ニューラルネットワークの事で、数を掛けて足す計算を何段もつないだ仕組みです。2017 年の論文で、機械翻訳のために作られました。文が<b>渡す物</b>、語どうしのつながりが入った数の並びが<b>出てくる物</b>です。次の語を当てて文章を書く AI（<b>LLM</b>）も、この網を大きくした物が中心です。', 0),
      p('<b>理由：</b>順に読む網を、<b>RNN</b> と言います。1 つ前の語の計算が終わらないと、次の語へ進めません。遠い語へは、何回も覚えを渡して届けます。Transformer は、どの 2 語も 1 回でつなぎます。', B(1)),
      p('<b>具体例：</b>1 段の中では、語どうしを見くらべた後に、語ごとの小さな網が計算します。この組を<b>層</b>と呼びます。論文の形は、文を読む側（エンコーダ）が 6 層、文を書く側（デコーダ）が 6 層です。', B(4)),
      p('<b>結論：</b>語が 4 つなら見くらべる組は 4 × 4 ＝ 16、8 つなら 8 × 8 ＝ 64 です。長い書類をそのまま渡すと、時間と費用が急に増えるわけの 1 つです。', B(5))],
    callout: ['間違えやすい所', '「一度に」とは、答えの文を一度に全部書く、という意味ではありません。読む時の計算を、全部の語で同時に進められる、という意味です。'],
    changes: [['+', '順に読む網との違いを、番待ちの回数で言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'out'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const i1 = Math.max(0, stepN(t, B(1) + 50, 4, 230) - 1), k2 = t >= B(2) + 900, n3 = on(t, 3) ? +(t >= B(3) + 350) + (t >= B(3) + 800) : 0, n4 = on(t, 4) ? +(t >= B(4) + 350) + (t >= B(4) + 800) : 0, base0 = T2('語', '見つけた語', [['それ', (t < B(1) ? t >= 1850 : k2) ? '箱' : '？']], { w: 226, x1: 42, x2: 152 });
      const tb = on(t, 1) ? T2('いま', '靴の覚え', W.map((w, i) => [w, i <= i1 ? ['いま読む', '残る', 'うすれる', 'もっとうすい'][i] : '？']), { w: 236, x1: 42, x2: 156, hl: i1 }) : on(t, 3) ? T2('網', '番待ち', [['順に読む', n3 > 0 ? `${W.length} 回` : '？'], ['一度に', n3 > 1 ? '1 回' : '？']], { x1: 60, x2: 158, w: 214, hl: n3 - 1 }) : on(t, 4) ? T2('段', 'それの意味', [['1 段目', n4 > 0 ? '箱' : '？'], ['2 段目', n4 > 1 ? '破れた箱' : '？']], { x1: 42, x2: 152, w: 226, hl: n4 - 1 }) : { ...base0, hl: on(t, 2) && k2 ? 0 : -1 };
      const lit = on(t, 1) ? { [`0-${i1}`]: C.yellow } : on(t, 2) ? (k2 ? LIT('それ', '箱') : LIT('それ')) : {};
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 118) + scene({ of: { doc: { ...DOC4, lit }, head: { lit: (t >= 1400 && t < B(1)) || (t >= B(2) && t < B(5)) }, out: tb } }), [d, '4 つの語'], [m, on(t, 1) ? '順に読む網' : 'Transformer'], [r, on(t, 1) ? 'はじめの語の覚え' : on(t, 3) ? '1 段の番待ち' : on(t, 4) ? '重ねた見くらべ' : '語のつながり']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '全部の語', C.blue, { w: '4 語', term: 'doc' }) + send(t, 1420, 420, out, y, 'つながり', C.green, { w: '箱', term: 'out' });
      if (on(t, 1) && t >= B(1) + 1000) s += say([r.x, TOP], '遠い語ほど、うすれる', C.red);
      if (on(t, 2)) s += send(t, B(2), 430, a, z, '全部の語', C.blue, { w: '4 語', term: 'doc' }) + send(t, B(2) + 450, 430, out, y, 'それ → 箱', C.green, { w: '箱', term: 'out' }) + (t >= B(2) + 950 ? say([r.x, TOP], '離れた語も、直接見る', C.green) : '');
      if (on(t, 3) && n3 > 1) s += say([r.x, TOP], `${W.length} 回 → 1 回`, C.green);
      if (on(t, 4) && n4 > 1) s += say([r.x, TOP], '重ねると、深く読める', C.green);
      if (t >= B(5) + 200) s += say([m.x, TOP], '今の文章 AI の土台', C.green);
      s += cl(t, 'Transformer ＝ 文の全部の語どうしを、一度に見くらべる網', '網 ＝ 数を掛けて足す計算を、何段もつないだ仕組み。中の数は、練習で決まる', '語が 2 倍なら、組は 4 倍');
      s += reason(t, '1 語ずつ順に読むと、遠い語の覚えがうすれるから', '覚えを次の語へ渡していくので、文が長いほど、はじめの語が消えやすい');
      s += eg(t, 2, 'それ → 箱', ['間に「破れた」があっても', '箱を直接見る'], C.green) + eg(t, 3, '番待ちの回数', [`順に読む：${W.length} 回`, 'Transformer：1 回'], C.green) + eg(t, 4, '見くらべを重ねる', ['1 段目：それ ＝ 箱', '2 段目：破れた箱'], C.orange);
      return s; }) };

  // 2：Self-Attention
  const S_SA = { kind: 'mech', short: '見くらべる', title: 'Self-Attention：同じ文の中の、どの語をどれだけ見るか', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Self-Attention とは、同じ文の中で、どの語をどれだけ見るかを決める計算',
    layout: Z3(['doc', .84], ['head', .97], ['wt', .84]), metrics: { say: '見る語', ans: '見る割合' },
    now: [[0, '結論：同じ文の語を、割合を付けて見る', 'Self-Attention（自己注意）とは、同じ文の中で、どの語をどれだけ見るかを決める計算です。割合を、注意の重みと言います。'],
      [B(1), '理由：意味は、まわりの語で変わるから', '「靴が破れた。それを替えて」なら、「それ」は靴です。同じ語でも、まわりを見ないと、何の事かが決まりません。'],
      [B(2), '具体例：「それ」は、箱を一番見る', `手で決めた数で計算した例です。「それ」から見た重みは、箱が ${f2(SELF[1])} で一番でした。箱の意味が、「それ」に多く入ります。`],
      [B(3), '具体例：重みを全部足すと、1', `${SELF.map(f2).join(' ＋ ')} ＝ 1.00 です。1 つの語をよく見ると、ほかの語を見る分は減ります。`],
      [B(4), '具体例：どの語も、同じ事をする', `靴も、箱も、破れたも、それぞれ ${W.length} つの語を見ます。${W.length} × ${W.length} ＝ ${W.length ** 2} 組を、同時に計算します。`],
      [B(5), '結論：だから、語の意味が文に合う', '1 つの語は、（2、1）のような数の並びで表します。その並びが、文に合わせて変わります。重みだけで、答えの理由とは言えません。']],
    paras: [p('<b>結論：</b><b>Self-Attention</b> の Self は「自分」、Attention は「注意」です。見る相手が、自分と同じ文の中にある、という意味です。自分自身の語も、見る相手に入ります。', 0),
      p('<b>理由：</b>第 72 回の word2vec は、1 つの語に 1 つの数の並びしか持てませんでした。Self-Attention を通すと、同じ「それ」でも、文ごとに違う数の並びになります。', B(1)),
      p('<b>具体例：</b>ここの重みは、手で計算できるように決めた数から、次の 3 つのステップの通りに計算した物です。本物の数は、大量の文での練習で決まります。', B(2)),
      p('<b>結論：</b>重みを見ると、どの語を見たかは分かります。ただし、本物は何段も重ね、ほかの計算も通るので、重みだけで「だからこう答えた」とは説明できません。', B(5))],
    callout: ['似た言葉との区別', 'Attention（注意）には、別の文を見る形もあります。翻訳で、書いている文から元の文を見る時です。同じ文の中だけを見るのが、Self-Attention です。'],
    changes: [['+', '「それ」が何かを、注意の重みで示せる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'wt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const n = t < B(1) ? (t >= 1850 ? 4 : 0) : t < B(2) ? 0 : on(t, 2) ? (t >= B(2) + 900 ? 2 : 0) : 4, k3 = on(t, 3) ? stepN(t, B(3) + 100, 4, 250) : 0, i4 = Math.max(0, stepN(t, B(4) + 100, 4, 230) - 1), alt = on(t, 1), ALT = ['靴', '破れた', 'それ'];
      const tb = alt ? T2('文', 'それは', [['箱の文', t >= B(1) + 400 ? '箱' : '？'], ['靴の文', t >= B(1) + 850 ? '靴' : '？']], { hl: t >= B(1) + 850 ? 1 : t >= B(1) + 400 ? 0 : -1 }) : on(t, 4) ? T2('見る語', '見る相手', W.map((w, i) => [w, i <= i4 && t >= B(4) + 100 ? '4 つ' : '？']), { hl: i4 }) : T2('相手', '重み', on(t, 2) ? W.map((w, i) => [w, i === 1 && n ? f2(SELF[1]) : '？']) : wr(SELF, n), { hl: on(t, 2) && n ? 1 : on(t, 3) ? k3 - 1 : -1 });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 118) + scene({ of: { doc: alt && t >= B(1) + 550 ? { rows: [ALT], gap: 1.6, box: true, lit: { '0-0': C.yellow, '0-2': C.yellow } } : { ...DOC4, lit: alt ? LIT('箱', 'それ') : on(t, 2) ? (n ? LIT('それ', '箱') : LIT('それ')) : on(t, 4) ? LIT(W[i4]) : LIT('それ') }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || on(t, 4) }, wt: tb } }), [d, alt && t >= B(1) + 550 ? '靴が破れた、の文' : '4 つの語'], [m, '見くらべる計算'], [r, alt ? '「それ」の意味' : on(t, 4) ? '見る相手の数' : '「それ」から見た重み']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '全部の語', C.blue, { w: '4 語', term: 'doc' }) + send(t, 1420, 420, out, y, '見る割合', C.green, { w: '重み', term: 'wt' });
      if (alt && t >= B(1) + 900) s += say([r.x, TOP], '文で、意味が変わる', C.orange);
      if (on(t, 2)) s += send(t, B(2), 430, a, z, 'それ', C.blue, { w: 'それ', term: 'doc' }) + send(t, B(2) + 450, 430, out, y, '見る割合', C.green, { w: '重み', term: 'wt' }) + (n ? say([r.x, TOP], '箱を、一番見る', C.green) : '');
      if (on(t, 3) && t >= B(3) + 1000) s += say([r.x, TOP], '全部足すと 1.00', C.green);
      if (on(t, 4) && t >= B(4) + 950) s += say([r.x, TOP], `${W.length} × ${W.length} ＝ ${W.length ** 2} 組`, C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '「それ」に、箱が入る', C.green);
      s += cl(t, 'Self-Attention ＝ 同じ文の、どの語をどれだけ見るかを決める', '見る割合を「注意の重み」と言う。日本語では、自己注意', '重みだけで、答えの理由とは言えない');
      s += reason(t, '語の意味は、まわりの語で変わるから', '「それ」は、箱の文では箱、靴の文では靴。まわりを見ないと決まらない');
      s += eg(t, 2, 'それ → 箱', [`重みは ${f2(SELF[1])}`, '一番大きい'], C.green) + eg(t, 3, '合計は 1', [SELF.map((x) => f2(x).replace('0.', '.')).join(' ＋ '), '＝ 1.00'], C.green) + eg(t, 4, '全部の語で', [`${W.length} 語 × ${W.length} 語 ＝ ${W.length ** 2} 組`, '同時に計算する'], C.orange);
      return s; }) };

  // 3：クエリとキー
  const DS = dots('それ'), mulQ = (w) => QM.それ.map((x, i) => `${x}×${KM[w][i]}`).join(' ＋ ');
  const S_QK = { kind: 'mech', short: 'クエリとキー', title: 'クエリとキー：探す物と、見出しを掛け合わせる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'クエリは「何を探すか」、キーは「何を持つか」の数。掛けて足すと、合う度合いが出る',
    layout: Z3(['qv', .84], ['kv', .84], ['dot', .84]), metrics: { say: 'クエリとキー', ans: '合う点' },
    now: [[0, '結論：探す物と見出しを、照らし合わせる', 'クエリとは「何を探しているか」、キーとは「何を持っているか」を表す数の並びです。2 つが合うほど、点が高くなります。'],
      [B(1), '理由：探す時と、探される時で、役が違うから', '図書館と同じです。探したい事がクエリ、本の背の見出しがキーです。1 つの語から、役ごとの並びを作ります。'],
      [B(2), `具体例：それ × 箱 は、${DS[1]} 点`, `同じ番目どうしを掛けて、足します。${mulQ('箱')} ＝ ${DS[1]} です。よく合うので、点が高くなります。`],
      [B(3), `具体例：それ × 靴 は、${DS[0]} 点`, `${mulQ('靴')} ＝ ${DS[0]} です。1 番目しか合わないので、箱より低い点です。`],
      [B(4), '具体例：残りの語にも、点を付ける', `破れたは ${DS[2]} 点、それ自身は ${DS[3]} 点です。4 つの点がそろい、箱の ${DS[1]} 点が一番になりました。`],
      [B(5), '結論：だから、見る相手を選べる', 'クエリとキーの点が、見る割合の元になります。ここの数は、手で決めた例です。本物の数は、大量の文での練習で決まります。']],
    paras: [p('<b>結論：</b><b>クエリ</b>は「問い合わせ」、<b>キー</b>は「鍵・見出し」という意味です。どちらも、語を表す数の並びに、練習で決まる数の表を掛けて作ります。', 0),
      p('<b>理由：</b>同じ並びを両方の役に使うと、「それ」は自分とよく似た語ばかりを見てしまいます。役を分けると、「それ」が物の名前を探す、という形の違う組も結べます。', B(1)),
      p('<b>具体例：</b>同じ番目どうしを掛けて全部足す計算を、<b>内積</b>と言います。向きが似た並びほど、大きくなります。ここの数は、手で計算できるように決めた物です。論文では、1 つのクエリに 64 個の数を使います。', B(2)),
      p('<b>結論：</b>ここで出したのは、まだ割合ではなく点です。点を割合に直すのは、ステップ 5 です。', B(5))],
    callout: ['試験での問われ方', '「注意の重みは、何と何から計算するか」と問われたら、クエリとキーです。次のステップのバリューは、重みを掛けられる側です。'],
    changes: [['+', 'クエリとキーから、合う点を手で出せる']],
    draw: fixed((t) => { const q = D3('qv', 'kv', 'dot'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const show = (i) => (t < B(1) ? t >= 1850 : t < B(2) ? false : i === 1 ? t >= B(2) + 900 : i === 0 ? t >= B(3) + 900 : i === 2 ? t >= B(4) + 350 : t >= B(4) + 800), lib = on(t, 1), hi = on(t, 2) ? 1 : on(t, 3) ? 0 : on(t, 4) ? (t >= B(4) + 800 ? 3 : 2) : -1;
      let s = named(link(d, m, 118, 125) + link(m, r, 125, 118) + scene({ of: { qv: lib ? { w: 206, cols: [['客が探す事', 103]], rows: [['靴の直し方']], hl: t < B(1) + 550 ? 0 : -1 } : { w: 200, cols: [['クエリ', 100]], rows: [['それ'], [sp4(QM.それ)]], hl: hi >= 0 ? 1 : -1 }, kv: lib ? { w: 206, cols: [['本の見出し', 103]], rows: [['靴の手入れ'], ['箱の作り方'], ['町の歴史']], hl: t >= B(1) + 550 ? 0 : -1 } : T2('語', 'キー', W.map((w) => [w, sp4(KM[w])]), { hl: hi }), dot: lib ? T2('本', '合う', [['靴の本', t >= B(1) + 900 ? '○' : '？']]) : T2('相手', '点', W.map((w, i) => [w, show(i) ? String(DS[i]) : '？']), { hl: hi >= 0 && show(hi) ? hi : -1 }) } }), [d, lib ? '探したい事' : '「それ」のクエリ'], [m, lib ? '本の背' : '4 つの語のキー'], [r, lib ? '見つけた本' : '合う度合いの点']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '探す物', C.blue, { w: '問い', term: 'query' }) + send(t, 1420, 420, ...ex, '合う点', C.green, { w: '点', term: 'dot' });
      if (lib && t >= B(1) + 950) s += say([m.x, TOP], '探す側と、見出しの側', C.orange);
      for (const [k, w] of [[2, '箱'], [3, '靴']]) if (on(t, k)) s += send(t, B(k), 430, ...dx, 'それのクエリ', C.blue, { w: '問い', term: 'query' }) + send(t, B(k) + 450, 430, ...ex, '掛けて足す', C.green, { w: '点', term: 'dot' }) + (t >= B(k) + 950 ? say([r.x, TOP], `${w}は ${DS[W.indexOf(w)]} 点`, C.green) : '');
      if (on(t, 4) && t >= B(4) + 950) s += say([r.x, TOP], '一番は、箱', C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '点の高い語を、よく見る', C.green);
      s += cl(t, 'クエリ ＝ 何を探すか、キー ＝ 何を持つか、を表す数の並び', 'クエリとキーを掛けて足すと、合う度合いの点が出る', '本物の数は、練習で決まる');
      s += reason(t, '探す時と、探される時で、語の役が違うから', '図書館なら、探したい事がクエリ、本の背の見出しがキー');
      s += eg(t, 2, 'それ × 箱', [mulQ('箱').replaceAll(' ', ''), `→ ${DS[1]} 点`], C.green) + eg(t, 3, 'それ × 靴', [mulQ('靴').replaceAll(' ', ''), `→ ${DS[0]} 点`], C.green) + eg(t, 4, '残りの語', [`破れた → ${DS[2]} 点`, `それ → ${DS[3]} 点`], C.green);
      return s; }) };

  // 4：バリュー
  const VALR = W.map((w) => [w, f2(S2[W.indexOf(w)]), bv(VM[w])]), REST = [0, 1].map((a) => MIX[a] - S2[1] * VM.箱[a]);
  const S_VL = { kind: 'mech', short: 'バリュー', title: 'バリュー：重みの分だけ、中身を渡す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'バリューとは、見た相手から受け取る中身の数。重みを掛けて、全部足す',
    layout: Z3(['val', .84], ['sum', .84], ['vmap', .84]), metrics: { say: '重みと中身', ans: '新しい「それ」' },
    now: [[0, '結論：重みの分だけ、中身を受け取る', 'バリューとは、見た相手から受け取る中身を表す数の並びです。注意の重みを掛けて、全部の語の分を足します。'],
      [B(1), '理由：見つける数と、渡す中身は、別だから', '図書館で言えば、見出しで本を見つけた後、読むのは本の中身です。キーは見つけるため、バリューは渡すために使います。'],
      [B(2), '具体例：箱の中身を、たくさん受け取る', `箱の中身${pv(VM.箱)}に、重み ${f2(S2[1])} を掛けます。${pv([0, 1].map((a) => S2[1] * VM.箱[a]), f1)}が、「それ」に入ります。`],
      [B(3), '具体例：残りの 3 語も、少しずつ足す', `靴・破れた・それ自身の分は、合わせて${pv(REST, f1)}です。全部足すと、${pv(MIX, f1)}になりました。`],
      [B(4), '具体例：「それ」が、箱の近くへ動く', `はじめの「それ」は${pv(VM.それ)}でした。${pv(MIX, f1)}は、箱${pv(VM.箱)}の近くです。箱の意味が入りました。`],
      [B(5), '結論：だから、文に合った意味になる', '重みが大きい語の中身ほど、多く混ざります。重みを間違えると、違う語の中身が混ざります。']],
    paras: [p('<b>結論：</b><b>バリュー</b>は「値・中身」という意味です。クエリ・キー・バリューの 3 つは、同じ語を表す数の並びから、別々の数の表を掛けて作ります。', 0),
      p('<b>理由：</b>見つけやすい見出しと、役に立つ中身は、同じとは限りません。役を分けると、それぞれを練習で良くできます。', B(1)),
      p('<b>具体例：</b>1 番目の数は、0.10 × 10 ＋ 0.76 × 0 ＋ 0.04 × 10 ＋ 0.10 × 5 ＝ 1.9 です。2 番目の数は、0.76 × 10 ＋ 0.04 × 10 ＝ 8.0 です。ここの重みは、次のステップで計算します。', B(3)),
      p('<b>結論：</b>本物の Transformer は、混ぜた結果を、元の語を表す数の並びに足して使います。元の意味を残したまま、まわりの意味を足す形です。ここでは、混ぜる所だけを見せました。', B(5))],
    callout: ['間違えやすい所', 'バリューは、注意の重みを決める計算には入りません。重みを決めるのはクエリとキーで、その重みを掛けられるのがバリューです。'],
    changes: [['+', '重みとバリューから、新しい数の並びを手で出せる']],
    draw: fixed((t) => { const q = D3('val', 'sum', 'vmap'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const lib = on(t, 1), box = [0, 1].map((a) => S2[1] * VM.箱[a]), n = t < B(1) ? (t >= 1400 ? 3 : 0) : t < B(2) ? 0 : on(t, 2) ? +(t >= B(2) + 700) : on(t, 3) ? 1 + (t >= B(3) + 650) + (t >= B(3) + 950) : 3;
      const k = t < B(1) ? P(t, 1850, 350) : t < B(4) ? 0 : on(t, 4) ? P(t, B(4) + 200, 700) : 1, now2 = VM.それ.map((x, a) => x + (MIX[a] - x) * k), pts = [vp('靴'), vp('箱'), vp('破れた'), vp('それ', now2, k > .9 ? 'b' : 't')];
      let s = named(link(d, m, 138, 125) + link(m, r, 125, 132) + scene({ of: { val: lib ? T2('本', '見出し', [['靴の本', '靴の手入れ']], { w: 236, x1: 54, x2: 162, hl: t < B(1) + 500 ? 0 : -1 }) : { w: 262, cols: [['相手', 42], ['重み', 116], ['中身', 204]], rows: VALR, hl: on(t, 2) ? 1 : on(t, 3) ? [0, 2, 3] : -1 }, sum: lib ? { w: 206, cols: [['本の中身', 103]], rows: [[t >= B(1) + 500 ? '底の貼り方' : '？'], [t >= B(1) + 500 ? '革のみがき方' : '？']], hl: t >= B(1) + 500 ? [0, 1] : -1 } : T2('分', '中身 × 重み', [['箱', n > 0 ? bv(box, f1) : '？'], ['ほか', n > 1 ? bv(REST, f1) : '？'], ['合計', n > 2 ? bv(MIX, f1) : '？']], { w: 226, x1: 36, x2: 146, hl: on(t, 2) && n ? 0 : on(t, 3) ? n - 1 : -1 }), vmap: { ...VR0, pts, arr: [] } } }), [d, lib ? '見つけるための見出し' : '重みと、中身'], [m, lib ? '受け取る中身' : '掛けて、足す'], [r, '中身の地図']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '重みと中身', C.blue, { w: '中身', term: 'val' }) + send(t, 1420, 420, ...ex, '混ぜた中身', C.green, { w: '合計', term: 'psum' });
      if (lib && t >= B(1) + 900) s += say([m.x, TOP], '読むのは、中身', C.orange);
      if (on(t, 2)) s += send(t, B(2), 600, ...dx, '箱の中身', C.blue, { w: '中身', term: 'val' }) + (n ? say([m.x, TOP], `10 × ${f2(S2[1])} ＝ ${f1(box[1])}`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 550, ...dx, '残りの 3 語', C.blue, { w: '中身', term: 'val' }) + (n > 2 ? say([m.x, TOP], `全部で${pv(MIX, f1)}`, C.green) : '');
      if (on(t, 4) && t >= B(4) + 950) s += say([r.x, TOP], '箱の近くへ動いた', C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '箱の意味が入った', C.green);
      s += cl(t, 'バリュー ＝ 見た相手から受け取る、中身の数の並び', '注意の重みを掛けて、全部の語の分を足す', '重みを間違えると、違う中身が混ざる');
      s += reason(t, '見つけるための数と、渡す中身は、別だから', '図書館なら、見出し（キー）で見つけ、読むのは本の中身（バリュー）');
      s += eg(t, 2, '箱の分', [`${f2(S2[1])} × ${pv(VM.箱)}`, `→ ${pv(box, f1)}`], C.green) + eg(t, 3, '全部の分', [`ほかの 3 語${pv(REST, f1)}`, `合計${pv(MIX, f1)}`], C.green) + eg(t, 4, '「それ」が動く', [`${pv(VM.それ)} → ${pv(MIX, f1)}`, `箱${pv(VM.箱)}の近く`], C.green);
      return s; }) };

  // 5：Scaled Dot-Product Attention
  const DV = divd('それ'), RW = RAW.map(f2);
  const S_SD = { kind: 'mech', short: '重みの計算', title: 'Scaled Dot-Product Attention：点を割って、割合に直す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Scaled Dot-Product Attention とは、点を割って割合にし、中身を混ぜる計算',
    layout: Z3(['dot', .84], ['div', .84], ['wt', .84]), metrics: { say: '合う点', ans: '注意の重み' },
    now: [[0, '結論：点を小さく割ってから、割合にする', 'Scaled Dot-Product Attention とは、クエリとキーの点を割り、割合に直して、バリューを混ぜる計算です。'],
      [B(1), '理由：点が大きいと、1 語しか見なくなるから', `割らずに割合にすると、箱が ${RW[1]} になり、ほかはほぼ 0 です。こうなると、練習しても、数が直りにくくなります。`],
      [B(2), `具体例：点を、${RT} で割る`, `1 つのクエリは、${DK} つの数の並びです（語の数ではありません）。${RT} × ${RT} ＝ ${DK} なので、${RT} で割ります。箱の ${DS[1]} 点は、${DV[1]} です。`],
      [B(3), '具体例：割合に直す', `大きい点ほど大きく、合計が 1 になるように直します。箱は ${f2(SELF[1])}、靴は ${f2(SELF[0])} です。この計算を、ソフトマックスと言います。`],
      [B(4), '具体例：割合で、中身を混ぜる', `前のステップの通り、重みを中身に掛けて足します。「それ」は、箱に近い${pv(MIX, f1)}になりました。`],
      [B(5), '結論：だから、3 語にも目が残る', '1 つのクエリが持つ数が多いほど、点は大きくなりやすいので、大きい数で割ります。文の語の数で割るのでは、ありません。']],
    paras: [p('<b>結論：</b>Scaled は「割って大きさをそろえた」、Dot-Product は「内積」という意味です。式で書くと、softmax（クエリ × キー ÷ √d）× バリュー です。d は、1 つのクエリが持つ数の個数です。√ は平方根の印で、2 回掛けると元の数になる数の事です（√4 ＝ 2）。', 0),
      p('<b>理由：</b>重みが 1 と 0 に近づくと、数を少し動かしても答えが変わりません。どちらへ直せばよいかの手がかり（<b>勾配</b>）が、とても小さくなります。論文も、このわけで割っています。', B(1)),
      p(`<b>具体例：</b><b>ソフトマックス</b>は、約 2.718 を点の数だけ掛けた値を出し、その合計で割ります。${DV.join('・')} なら、約 2.7・20.1・1.0・2.7 で、合計は約 26.5 です。箱は 20.1 ÷ 26.5 ＝ ${f2(SELF[1])} になります。`, B(3)),
      p('<b>結論：</b>論文では、1 つのクエリが 64 個の数を持つので、8 で割りました。割る数を決めるのは、文の語の数ではなく、1 つのクエリが持つ数の個数です。', B(5))],
    callout: ['試験での問われ方', '「√d で割るのは、なぜか」と問われたら、内積が大きくなりすぎると、ソフトマックスの勾配がとても小さくなるのを防ぐため、が答えです。'],
    changes: [['+', '点 → 割る → 割合の順で、注意の重みを手で出せる']],
    draw: fixed((t) => { const q = D3('dot', 'div', 'wt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const raw = on(t, 1), n1 = t < B(1) ? (t >= 1400 ? 4 : 0) : raw ? 4 : on(t, 2) ? stepN(t, B(2) + 200, 4, 200) : 4, n2 = t < B(1) ? (t >= 1850 ? 4 : 0) : raw ? (t >= B(1) + 700 ? 4 : 0) : t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 300, 4, 180) : 4, mix = on(t, 4), mw = mix && t >= B(4) + 430; // mw：重みの表が、真ん中へ来た後
      let s = named(link(d, m, 118, 118) + link(m, r, 118, 118) + scene({ of: { dot: mix ? T2('相手', '中身', W.map((w) => [w, bv(VM[w])]), {}) : T2('相手', '点', W.map((w, i) => [w, String(DS[i])]), { hl: on(t, 2) ? n1 - 1 : -1 }), div: mw ? T2('相手', '重み', wr(SELF)) : T2('相手', raw ? 'そのまま' : `÷ ${RT}`, W.map((w, i) => [w, i < n1 ? String(raw ? DS[i] : DV[i]) : '？']), { hl: on(t, 2) ? n1 - 1 : on(t, 3) ? n2 - 1 : -1 }), wt: mix ? { w: 206, cols: [['新しい「それ」', 103]], rows: [[t >= B(4) + 700 ? pv(MIX, f1) : '？']], hl: t >= B(4) + 700 ? 0 : -1 } : { ...T2('相手', '重み', wr(raw ? RAW : SELF, n2), { hl: raw && n2 ? 1 : on(t, 3) ? n2 - 1 : -1 }) } }, as: mw ? { div: { c: C.green, term: 'wt' } } : {} }), [d, mix ? 'バリュー' : 'クエリとキーの点'], [mw ? { ...m, c: C.green } : m, mw ? '注意の重み' : raw ? '割らない点' : '割った点'], [r, mix ? '混ぜた中身' : raw ? '割らない時の重み' : '注意の重み']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '合う点', C.green, { w: '点', term: 'dot' }) + send(t, 1420, 420, ...ex, '割った点', C.orange, { w: '点', term: 'div' });
      if (raw && n2) s += say([r.x, TOP], '箱しか見ていない', C.red);
      if (on(t, 2) && n1 > 3) s += say([m.x, TOP], `${DS[1]} ÷ ${RT} ＝ ${DV[1]}`, C.orange);
      if (on(t, 3) && n2 > 3) s += say([r.x, TOP], '足すと 1.00', C.green);
      if (mix) s += send(t, B(4), 420, [r.x - 45, 290], [m.x + 45, 290], '注意の重み', C.green, { w: '重み', term: 'wt' });
      if (mix && t >= B(4) + 750) s += say([r.x, TOP], '箱に近い', C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], 'ほかの語も、少し見る', C.green);
      s += cl(t, 'Scaled Dot-Product Attention ＝ 点を割り、割合に直して、中身を混ぜる', 'Scaled ＝ 割ってそろえた、Dot-Product ＝ 掛けて足す（内積）', '語の数で割るのではない');
      s += reason(t, '点が大きいままだと、1 語しか見なくなるから', `割らないと、箱が ${RW[1]} でほかはほぼ 0。練習で、数が直りにくくなる`);
      s += eg(t, 2, `${RT} で割る`, [`クエリ 1 つに、数が ${DK} つ`, `√${DK} ＝ ${RT}。箱：${DS[1]} → ${DV[1]}`], C.orange) + eg(t, 3, '割合に直す', [`箱 ${f2(SELF[1])}、靴 ${f2(SELF[0])}`, '合計は 1.00'], C.green) + eg(t, 4, '中身を混ぜる', ['重み × バリューを足す', `→ ${pv(MIX, f1)}`], C.green);
      return s; }) };

  // 6：Multi-Head Attention
  const S_MH = { kind: 'mech', short: 'いくつもの目', title: 'Multi-Head Attention：いくつもの見方で、同時に見る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Multi-Head Attention とは、見くらべる計算を何組も並べ、違う見方を集める形',
    layout: Z3(['doc', .84], ['h1', .84], ['h2', .84]), metrics: { say: '見る語', ans: '見方ごとの重み' },
    now: [[0, '結論：いくつもの見方で、同時に見る', 'Multi-Head Attention とは、見くらべる計算を何組も並べ、違う見方を集める形です。1 組を、ヘッド（頭）と言います。'],
      [B(1), '理由：1 組だと、見方が混ざるから', '知りたい事は 1 つではありません。1 組の割合で全部を見ようとすると、平均されて、どれもぼやけます。'],
      [B(2), '具体例：1 つ目は、何の事かを見る', `1 つ目のヘッドは、「それ」から箱を ${f2(SELF[1])} で見ます。「それ」が何の事かを、つかむ見方です。`],
      [B(3), '具体例：2 つ目は、何が起きたかを見る', `2 つ目のヘッドは、別のクエリとキーを持ち、破れたを ${f2(H2[2])} で見ます。何が起きたかを、つかむ見方です。`],
      [B(4), '具体例：論文では、8 組', '論文は 8 組でした。512 個の数を 64 個ずつに分けて持つので、全体の計算の量は、1 組の時とほぼ同じです。'],
      [B(5), '結論：だから、文を多くの面から読める', '最後に、全部のヘッドの答えをつなげて、1 つにまとめます。どのヘッドが何を見るかは、練習で決まります。']],
    paras: [p('<b>結論：</b>Multi は「いくつもの」、Head は「頭」です。<b>Multi-Head Attention</b> は、ヘッドごとに、別のクエリ・キー・バリューを作ります。', 0),
      p('<b>理由：</b>1 つの重みは、合計が 1 です。箱も破れたもよく見ようとすると、半分ずつになります。ヘッドが 2 つあれば、箱をよく見る組と、破れたをよく見る組に分けられます。', B(1)),
      p('<b>具体例：</b>ここの 2 つの見方は、分かりやすいように決めた例です。本物のヘッドは、「何の事か」「何が起きたか」のように、きれいに分かれるとは限りません。', B(3)),
      p('<b>結論：</b>つなげた後に、もう 1 つ数の表を掛けて、元の長さに直します。ヘッドを増やすほど良いわけではなく、いくつにするかは、試して決めます。', B(5))],
    callout: ['間違えやすい所', 'ヘッドは、層とは違います。ヘッドは、同じ段の中で横に並べた見方です。層は、見くらべと計算の組を、縦に重ねた段です。'],
    changes: [['+', '見方を分けるわけを、2 つの重みで示せる']],
    draw: fixed((t) => { const q = D3('doc', 'h1', 'h2'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], fx = [[d.x + 45, 290], [r.x - 45, 290]];
      const one = on(t, 1), n1 = t < B(1) ? (t >= 1400 ? 4 : 0) : one ? 0 : on(t, 2) ? (t >= B(2) + 600 ? 4 : 0) : 4, n2 = t < B(1) ? (t >= 1900 ? 4 : 0) : t < B(3) ? 0 : on(t, 3) ? (t >= B(3) + 700 ? 4 : 0) : 4, pp8 = on(t, 4), k = pp8 ? stepN(t, B(4) + 200, 2, 500) : 0;
      let s = named(link(d, m, 125, 118) + link(m, r, 118, 118) + scene({ of: { doc: { ...DOC4, lit: one ? LIT('箱', '破れた') : on(t, 2) ? (n1 ? LIT('それ', '箱') : LIT('それ')) : on(t, 3) ? (n2 ? LIT('それ', '破れた') : LIT('それ')) : LIT('それ') }, h1: one ? T2('相手', '重み', [['箱', t >= B(1) + 500 ? '半分' : '？'], ['破れた', t >= B(1) + 500 ? '半分' : '？']], { hl: t >= B(1) + 500 ? [0, 1] : -1 }) : pp8 ? T2('組', '数の個数', [['1 組', k > 0 ? '512 個' : '？'], ['8 組', k > 1 ? '64 個ずつ' : '？']], { w: 214, x1: 40, x2: 146, hl: k - 1 }) : T2('相手', '重み', wr(SELF, n1), { hl: on(t, 2) && n1 ? 1 : -1 }), h2: T2('相手', '重み', wr(H2, n2), { hl: on(t, 3) && n2 ? 2 : -1 }) } }), [d, '4 つの語'], [m, one ? '1 組だけの時' : pp8 ? '1 組が持つ数' : 'ヘッド 1：何の事か'], [r, 'ヘッド 2：何が起きたか']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '全部の語', C.blue, { w: '4 語', term: 'doc' }) + send(t, 1420, 450, ...fx, '同じ 4 語', C.blue, { w: '4 語', term: 'doc' });
      if (one && t >= B(1) + 700) s += say([m.x, TOP], 'どちらも、ぼやける', C.red);
      if (on(t, 2)) s += send(t, B(2), 550, ...dx, 'それ', C.blue, { w: 'それ', term: 'doc' }) + (n1 ? say([m.x, TOP], `箱を ${f2(SELF[1])}`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 650, ...fx, 'それ', C.blue, { w: 'それ', term: 'doc' }) + (n2 ? say([r.x, TOP], `破れたを ${f2(H2[2])}`, C.green) : '');
      if (pp8 && k > 1) s += say([m.x, TOP], '64 × 8 ＝ 512', C.orange);
      if (t >= B(5) + 200) s += say([(m.x + r.x) / 2, TOP], 'つなげて、1 つにまとめる', C.green);
      s += cl(t, 'Multi-Head Attention ＝ 見くらべる計算を、何組も並べた形', '1 組をヘッド（頭）と言う。ヘッドごとに、見方が違う', '役は、人が決めない');
      s += reason(t, '1 組だけだと、いくつもの見方が混ざるから', '重みの合計は 1。箱も破れたも見ようとすると、半分ずつになってしまう');
      s += eg(t, 2, 'ヘッド 1', ['「それ」は、何の事か', `→ 箱 ${f2(SELF[1])}`], C.green) + eg(t, 3, 'ヘッド 2', ['何が起きたか', `→ 破れた ${f2(H2[2])}`], C.green) + eg(t, 4, '論文では 8 組', ['512 個を 64 個ずつに', '計算の量は、ほぼ同じ'], C.orange);
      return s; }) };

  // 7：Masked Attention
  const MKR = (n) => W.map((w, i) => [String(i + 1), ...W.map((_, j) => (i < n ? (j <= i ? '○' : '×') : '？'))]), MBAD = (n) => W.flatMap((_, i) => (i < n ? W.map((_2, j) => [i, j + 1]).filter(([a, b]) => b - 1 > a) : []));
  const S_MA = { kind: 'mech', short: '先を隠す', title: 'Masked Attention：まだ書いていない先の語を、隠す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Masked Attention とは、自分より先にある語を隠して見くらべる計算',
    layout: Z3(['doc', .84], ['mk', .84], ['wt', .84]), metrics: { say: '見る語', ans: '隠した後の重み' },
    now: [[0, '結論：先の語を、見えなくする', 'Masked Attention とは、自分より先にある語を隠して見くらべる計算です。見えるのは、自分と、前の語だけです。'],
      [B(1), '理由：次の語を当てる練習で、答えが見えるから', '文章を書く AI は、次の語を当てる練習をします。先の語が見えると、答えを見ながら解く事になり、力が付きません。'],
      [B(2), '具体例：箱は、2 語だけを見る', '2 番目の「箱」が見てよいのは、1 番目の靴と、2 番目の自分だけです。3 番目と 4 番目は、隠します。'],
      [B(3), '具体例：隠した語の重みは、0', `隠さない時、箱から見た重みは、靴も箱も破れたも ${f2(OPEN[0])} です。隠すと、靴と箱が ${f2(HIDE[0])} ずつ、先の語は 0 です。`],
      [B(4), '具体例：後ろの語ほど、多く見える', '表の 1 行が、1 つの語です。1 番目は 1 語、4 番目の「それ」は 4 語を見られます。見える所は、階段の形になります。'],
      [B(5), '結論：だから、書く AI に要る', '書く AI は、先の語がまだ無いので、隠して練習します。全文を読むために作った網（エンコーダ）では、隠しません。']],
    paras: [p('<b>結論：</b>Mask は「覆って隠す」という意味です。<b>Masked Attention</b> は、論文の Transformer では、文を書く側（デコーダ）で使われます。', 0),
      p('<b>理由：</b>練習では、正解の文が全部手元にあります。全部の語を同時に計算するので、何もしないと、先の答えまで見えます。隠せば、同時に計算しながら、正しく練習できます。練習の後に新しい文を書く時は、1 語ずつ足していきます。', B(1)),
      p('<b>具体例：</b>隠すには、割合に直す前に、先の語の点を「マイナス無限大」に替えます。ソフトマックスに入れると、ちょうど 0 になります。残りの語だけで、合計が 1 になります。', B(3)),
      p('<b>結論：</b>文を読む側（エンコーダ）は、後ろの語も見てよいので隠しません。隠すかどうかは、仕事ではなく、網の形で決まります。文章を書く AI に口コミを分けさせる時は、先の語を隠した計算のままです。', B(5))],
    callout: ['間違えやすい所', '隠すのは、秘密の語や個人情報ではありません。順番が自分より先にある語を、計算の中で見えなくする、という意味です。'],
    changes: [['+', '先の語を隠すわけと、隠した後の重みを言える']],
    draw: fixed((t) => { const q = D3('doc', 'mk', 'wt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const nm1 = t < B(1) ? (t >= 1400 ? 4 : 0) : t < B(2) ? 0 : on(t, 2) || on(t, 3) ? 0 : on(t, 4) ? stepN(t, B(4) + 100, 4, 240) : 4, two = (on(t, 2) && t >= B(2) + 700) || on(t, 3), rows = two ? W.map((_, i) => (i === 1 ? MKR(4)[1] : [String(i + 1), '？', '？', '？', '？'])) : MKR(nm1), bad = two ? [[1, 3], [1, 4]] : MBAD(nm1);
      const n = t < B(1) ? (t >= 1850 ? 4 : 0) : t < B(3) ? 0 : 4, hid = !on(t, 3) || t >= B(3) + 700, view = on(t, 2) || on(t, 3), cheat = on(t, 1);
      const words = cheat ? ['靴', '箱', t >= B(1) + 550 ? '破れた' : '？？', 'それ'] : view && t >= B(2) + 700 && (on(t, 2) || hid) ? ['靴', '箱', '？？', '？？'] : W;
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 118) + scene({ of: { doc: { rows: [words], gap: 1.6, box: true, lit: cheat ? { '0-2': C.red } : view ? { '0-1': C.yellow } : {} }, mk: { w: 226, cols: [['語', 26], ['1', 74], ['2', 114], ['3', 154], ['4', 194]], rows, bad, hl: view && two ? 1 : on(t, 4) ? nm1 - 1 : -1 }, wt: T2('相手', '重み', wr(on(t, 3) && !hid ? OPEN : HIDE, n), { hl: on(t, 3) ? (hid ? [2, 3] : -1) : -1 }) } }), [d, cheat ? '次の語を当てる問題' : view ? '「箱」から見える語' : '4 つの語'], [m, 'だれが、何番目を見るか'], [r, on(t, 3) && !hid ? '隠す前の、箱の重み' : '隠した後の、箱の重み']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '4 つの語', C.blue, { w: '4 語', term: 'doc' }) + send(t, 1420, 420, ...ex, '見てよい語だけ', C.orange, { w: '○', term: 'mask' });
      if (cheat && t >= B(1) + 700) s += say([d.x, TOP], '答えが見えている', C.red);
      if (on(t, 2)) s += send(t, B(2), 600, ...dx, '2 番目：箱', C.blue, { w: '箱', term: 'doc' }) + (two && t >= B(2) + 900 ? say([m.x, TOP], '3 と 4 は、隠す', C.red) : '');
      if (on(t, 3)) s += say([r.x, TOP], hid ? '先の語は 0' : '隠す前', hid ? C.green : C.gray);
      if (on(t, 4) && nm1 > 3) s += say([m.x, TOP], '階段の形', C.orange);
      if (t >= B(5) + 200) s += say([m.x, TOP], '前の語だけで、次を当てる', C.green);
      s += cl(t, 'Masked Attention ＝ 自分より先の語を隠して、見くらべる', '見えるのは、自分と前の語だけ。文章を書く AI で使う', '読む専用の網では、隠さない');
      s += reason(t, '次の語を当てる練習で、答えが見えてしまうから', '全部の語を同時に計算するので、隠さないと、先にある正解まで見える');
      s += eg(t, 2, '箱（2 番目）', ['1 と 2 → 見える', ['3 と 4 → 隠す', C.red]], C.orange) + eg(t, 3, '箱から見た重み', [`前：${OPEN.slice(0, 3).map(f2).join('・')}`, `後：${HIDE.slice(0, 2).map(f2).join('・')}・0`], C.green) + eg(t, 4, '見える語の数', ['1 番目 → 1 語', '4 番目 → 4 語'], C.orange);
      return s; }) };

  // 8：位置エンコーディング
  const DG = ['犬', '人', 'かむ'], DR = ['人', '犬', 'かむ'], P0 = PE(0), P1 = PE(1), pf = (v) => pv(v, f2);
  const S_PE = { kind: 'mech', short: '位置の印', title: '位置エンコーディング：何番目かを、数で足す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '位置エンコーディングとは、何番目の語かを表す数を、語を表す数の並びに足す工夫',
    layout: Z3(['doc', .84], ['pe', .84], ['sum', .84]), metrics: { say: '語と順番', ans: '順番入りの並び' },
    now: [[0, '結論：何番目かの印を、足す', '位置エンコーディングとは、何番目の語かを表す数の並びを、語を表す数の並びに足す工夫です。順番が、計算に入ります。'],
      [B(1), '理由：一度に見ると、順番が消えるから', '「犬が人をかむ」と「人が犬をかむ」は、語が同じです。順番の印が無いと、見くらべる計算では、区別できません。'],
      [B(2), '具体例：1 番目の犬に、印を足す', `犬は${pv(DOGV)}、1 番目の印は${pv(P0, (x) => String(Math.round(x)))}です。足すと、${pf(withP(0))}になります。`],
      [B(3), '具体例：2 番目の犬は、違う並びになる', `2 番目の印は${pf(P1)}です。同じ犬でも、足すと${pf(withP(1))}になり、1 番目の犬と区別できます。`],
      [B(4), '具体例：印は、波の形で決める', '論文では、サインとコサインという波から、印の数を作りました。どの番目にも、違う印が付きます。'],
      [B(5), '結論：だから、語順の違いが読める', '印の付け方は、ほかにもあります。練習で決める方法も、論文では、ほぼ同じ結果でした。']],
    paras: [p('<b>結論：</b><b>位置エンコーディング</b>のエンコーディングは、「数に直す」という意味です。1 つの印が持つ数の個数は、1 つの語を表す数の個数と同じにします（ここでは 2 個）。だから、そのまま足せます。', 0),
      p('<b>理由：</b>順に読む網は、読む順番そのものが手がかりでした。Transformer は順に読まない代わりに、順番を自分で渡す必要があります。', B(1)),
      p('<b>具体例：</b>ここでは、論文の式で、数が 2 個の時を計算しました。0 から数えた番号 p で、1 つ目が sin(p)、2 つ目が cos(p) です。本物は、ゆっくりな波から速い波までを、何百個も使います。', B(4)),
      p('<b>結論：</b>印は、語の意味を変えるためではなく、順番の手がかりを入れるための物です。最近の網には、足すのではなく、クエリとキーの向きを順番に合わせて回す方法もあります。', B(5))],
    callout: ['間違えやすい所', '位置エンコーディングは、先の語を隠す Masked Attention とは別の物です。片方は順番を教える印、もう片方は見てよい範囲を決める覆いです。'],
    changes: [['+', '順番の印が要るわけを、2 つの文で示せる']],
    draw: fixed((t) => { const q = D3('doc', 'pe', 'sum'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const n = t < B(1) ? (t >= 1850 ? 2 : 0) : t < B(2) ? 0 : on(t, 2) ? +(t >= B(2) + 900) : on(t, 3) ? 1 + (t >= B(3) + 900) : 2, wave = on(t, 4), k = wave ? stepN(t, B(4) + 100, 4, 230) : 0, same = on(t, 1), first = on(t, 2) || on(t, 3) || wave || t < B(1) || t >= B(5);
      let s = named(link(d, m, 125, 132) + link(m, r, 132, 132) + scene({ of: { doc: { rows: first && !same ? [DG, DR] : [DG, DR], gap: 1.6, box: true, lit: same ? (t >= B(1) + 300 ? { '0-0': C.red, '0-1': C.red, '1-0': C.red, '1-1': C.red } : {}) : on(t, 2) ? { '0-0': C.yellow } : on(t, 3) ? { '1-1': C.yellow } : {} }, pe: same ? { w: 206, cols: [['順番の印', 103]], rows: [['まだ無い']], bad: [[0, 0]] } : { w: 250, cols: [['番目', 31], ['印', 172]], rows: [0, 1, 2, 3].map((p) => [String(p + 1), !wave || p < k ? bv(PE(p), f2) : '？']), hl: on(t, 2) ? 0 : on(t, 3) ? 1 : wave ? k - 1 : -1 }, sum: same ? { w: 214, cols: [['犬・人・かむ', 107]], rows: [[t >= B(1) + 700 ? '同じに見える' : '？']], bad: [[0, 0]] } : { w: 250, cols: [['犬', 31], ['印を足すと', 172]], rows: [['1 番', n > 0 ? bv(withP(0), f2) : '？'], ['2 番', n > 1 ? bv(withP(1), f2) : '？']], hl: on(t, 2) && n ? 0 : on(t, 3) && n > 1 ? 1 : -1 } } }), [d, '語が同じ、2 つの文'], [m, '順番の印'], [r, same ? '印が無い時' : `犬${pv(DOGV)} ＋ 印`]);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '語', C.blue, { w: '犬', term: 'doc' }) + send(t, 1420, 420, ...ex, '印を足した語', C.green, { w: '犬', term: 'psum' });
      if (same && t >= B(1) + 750) s += say([r.x, TOP], '区別できない', C.red);
      for (const [i, w] of [[2, '1 番目の犬'], [3, '2 番目の犬']]) if (on(t, i)) s += send(t, B(i), 430, ...dx, w, C.blue, { w: '犬', term: 'doc' }) + send(t, B(i) + 450, 430, ...ex, '印を足す', C.green, { w: '犬', term: 'psum' }) + (t >= B(i) + 950 ? say([r.x, TOP], i === 2 ? '1 番目の犬' : '同じ犬でも、違う数', C.green) : '');
      if (wave && k > 3) s += say([m.x, TOP], 'どの番目も、違う印', C.orange);
      if (t >= B(5) + 200) s += say([r.x, TOP], '語順が、計算に入る', C.green);
      s += cl(t, '位置エンコーディング ＝ 何番目かを表す数を、語に足す工夫', '語を表す数の並び ＋ 順番の印 ＝ 順番入りの並び', '印が無いと、語順が分からない');
      s += reason(t, '全部の語を一度に見ると、順番の手がかりが消えるから', '「犬が人をかむ」と「人が犬をかむ」が、同じ語の集まりに見える');
      s += eg(t, 2, '1 番目の犬', [`${pv(DOGV)} ＋ （0、1）`, `→ ${pf(withP(0))}`], C.green) + eg(t, 3, '2 番目の犬', [`${pv(DOGV)} ＋ ${pf(P1)}`, `→ ${pf(withP(1))}`], C.green) + eg(t, 4, '印の決め方', ['波（サイン・コサイン）', 'どの番目も違う数'], C.orange);
      return s; }) };

  // 9：まとめ
  const MATOME = [['Transformer', '全部の語どうしを、一度に見くらべる網。今の文章 AI の土台'],
    ['Self-Attention', '同じ文の中で、どの語をどれだけ見るかを決める'],
    ['クエリ・キー・バリュー', '探す物・見出し・中身。3 つに役を分ける'],
    ['Scaled Dot-Product Attention', '点を割り、割合に直して、中身を混ぜる'],
    ['Multi-Head と Masked', '何組もの見方で見る。書く時は、先の語を隠す'],
    ['位置エンコーディング', '何番目かの印を足して、語順を入れる']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：Transformer、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: 'Transformer が語を見くらべる手順と、書く AI の土台になったわけを言える',
    layout: { doc: [128, 440, .76], dot: [384, 440, .76], wt: [636, 440, .76], pe: [874, 440, .76] },
    metrics: { say: '文', ans: '語のつながり' },
    now: [[0, '要点 1：Transformer', 'Transformer は、全部の語どうしを一度に見くらべる網です。番待ちが無く、遠い語も直接つながります。'],
      [B(1), '要点 2：Self-Attention', `Self-Attention は、同じ文のどの語をどれだけ見るかを決めます。「それ」は、箱を ${f2(SELF[1])} で見ました。`],
      [B(2), '要点 3：クエリ・キー・バリュー', 'クエリは探す物、キーは見出し、バリューは中身です。クエリとキーで点を付け、バリューを受け取ります。'],
      [B(3), '要点 4：割ってから、割合に直す', 'Scaled Dot-Product Attention の手順です。割るのは、1 語だけに偏るのを防ぐためです。'],
      [B(4), '要点 5：Multi-Head と Masked', 'Multi-Head Attention は、何組もの見方で見ます。Masked Attention は、書く練習で先の語を隠します。'],
      [B(5), '要点 6：位置エンコーディング', '位置エンコーディングは、何番目かの印を足します。一度に見るので、順番は自分で渡す必要があります。']],
    paras: [p('<b>Transformer</b> は、<b>Self-Attention</b> で語どうしを見くらべます。<b>クエリ</b>と<b>キー</b>で点を付け、<b>Scaled Dot-Product Attention</b> で割合に直し、<b>バリュー</b>を混ぜます。', 0),
      p('<b>Multi-Head Attention</b> で見方を増やし、書く時は <b>Masked Attention</b> で先を隠し、<b>位置エンコーディング</b>で順番を入れます。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '文章 AI の土台の仕組みを、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'dot', 'wt', 'pe'); if (!q) return scene(); const [d, e, b, k] = q, y = 290, mask = t >= B(4) + 550 && t < B(5), two = t >= B(4) && t < B(4) + 550;
      const nd = t < B(2) ? 0 : on(t, 2) ? stepN(t, B(2) + 100, 4, 180) : 4, nw = t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 100, 4, 180) : 4, np = t < B(5) ? 0 : stepN(t, B(5) + 100, 4, 180);
      let s = scene({ of: { doc: { ...DOC4, lit: t < B(1) ? (t >= 950 ? LIT(...W.slice(0, stepN(t, 950, 4, 180))) : {}) : on(t, 1) ? (t >= B(1) + 500 ? LIT('それ', '箱') : LIT('それ')) : {} }, dot: T2('相手', '点', W.map((w, i) => [w, i < nd ? String(DS[i]) : '？']), { hl: on(t, 2) ? nd - 1 : -1 }), wt: T2('相手', '重み', wr(two ? H2 : mask ? HIDE : SELF, nw), { hl: on(t, 3) ? nw - 1 : two ? 2 : mask ? [2, 3] : -1 }), pe: { w: 250, cols: [['番目', 31], ['印', 172]], rows: [0, 1, 2, 3].map((p) => [String(p + 1), p < np ? bv(PE(p), f2) : '？']), hl: t >= B(5) ? np - 1 : -1 } } });
      s = [[d, '4 つの語'], [e, 'クエリとキーの点'], [b, two ? '別のヘッドの重み' : mask ? '箱から見た重み' : '注意の重み'], [k, '順番の印']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 1600 && t < B(1)) s += say([d.x, y], '一度に見る', C.green);
      if (on(t, 1) && t >= B(1) + 550) s += say([d.x, y], 'それ → 箱', C.green);
      if (on(t, 2) && nd > 3) s += say([e.x, y], '箱が一番合う', C.green);
      if (on(t, 3) && nw > 3) s += say([b.x, y], '足すと 1.00', C.green);
      if (on(t, 4)) s += say([b.x, y], two ? '別の見方' : '先の語は 0', C.orange);
      if (np > 3) s += say([k.x, y], '順番が入る', C.green);
      s += note(20, 56, 304, '① Transformer', ['全部の語を、一度に', '番待ちが無い'], C.green, ap(t, 1700, 300));
      s += note(348, 56, 304, '② Self-Attention', ['同じ文の、どの語を', 'どれだけ見るか'], C.green, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ 3 つの役', ['クエリ × キー → 点', 'バリュー：渡す中身'], C.blue, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ 重みの計算', ['点を割る → 割合に直す', '→ 中身を混ぜる'], C.orange, ap(t, B(3) + 900, 400));
      s += note(348, 158, 304, '⑤ 何組も・先を隠す', ['Multi-Head：いくつもの見方', 'Masked：書く時に使う'], C.orange, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ 位置の印', ['一度に見ると順番が消える', '→ 印を足す'], C.green, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_TF, S_SA, S_QK, S_VL, S_SD, S_MH, S_MA, S_PE, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：だれが見るか・割るか・隠すかを変え、注意の重みがどう変わるかを見る ----
  const LK = (q) => { const w = W[q.w], o = { raw: q.d === 0, mask: q.m === 1 }; return { w, o, v: wts(w, o), p: divd(w, o) }; }, topOf = (v) => { const m = Math.max(...v); return W.filter((_, i) => Math.abs(v[i] - m) < 1e-9).join('・'); };
  const lab = { title: 'クエリとキーから、注意の重みを求める', cam: CAM, layout: {},
    intro: 'どの語から見るかを選び、点を 2 で割るか、先の語を隠すかを変えます。クエリとキーの点が、どんな重みになるかを見ます。',
    params: [{ k: 'w', label: '見る語', min: 0, max: 3, step: 1, v: 3, unit: '', show: (x) => W[x] }, { k: 'd', label: '点を 2 で割る', min: 0, max: 1, step: 1, v: 1, unit: '', show: (x) => (x ? '割る' : '割らない') }, { k: 'm', label: '先の語を隠す', min: 0, max: 1, step: 1, v: 0, unit: '', show: (x) => (x ? '隠す' : '隠さない') }],
    results(q) { const { w, v } = LK(q); return [['渡す物', `「${w}」のクエリ`, 'say'], ['点', dots(w).join('・')], ['一番見る語', topOf(v), 'ans'], ['その重み', f2(Math.max(...v))], ['重みの合計', f2(v.reduce((a, b) => a + b, 0))]]; },
    preds: [{ q: '「それ」から見る。点を 2 で割るのをやめると、箱の重みは？', opts: ['0.76 より小さくなる', '0.76 のまま', '0.76 より大きくなる'], ans: 2, why: `割らないと、点の差が開いたままになる。大きい点の語に割合が集まり、箱は ${f2(RAW[1])} になる。`, tryit: '見る語を「それ」、点を 2 で割るを「割らない」にする' },
      { q: '「箱」から見て、先の語を隠した。「破れた」の重みは？', opts: ['0', '0.30', '0.50'], ans: 0, why: '「破れた」は 3 番目で、2 番目の「箱」より先にある。隠すと 0 になり、靴と箱が 0.50 ずつになる。', tryit: '見る語を「箱」、先の語を「隠す」にする' }],
    draw: inked((q) => { const { w, o, v, p } = LK(q), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }), i0 = W.indexOf(w), h = p.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
      return l2(290, 392) + l2(610, 712) + thing('qv', 180, y, .84, { w: 200, cols: [['クエリ', 100]], rows: [[w], [sp4(QM[w])]], hl: 1 }) + thing('div', 500, y, .84, { w: 226, cols: [['相手', 40], ['点', 104], [o.raw ? 'そのまま' : '÷ 2', 172]], rows: W.map((x, i) => [x, String(dots(w)[i]), p[i] === null ? '隠す' : String(p[i])]), bad: h.map((i) => [i, 2]) }) + thing('wt', 820, y, .84, T2('相手', '重み', wr(v), { hl: W.map((x, i) => (Math.abs(v[i] - Math.max(...v)) < 1e-9 ? i : -1)) })) +
        namer('qv', 180, 550, `「${w}」のクエリ`) + namer('div', 500, 550, 'クエリ × キーの点') + namer('wt', 820, 550, '注意の重み') +
        note(20, 40, 470, '渡す物', [`「${w}」のクエリ${o.raw ? '。点は割らない' : '。点を 2 で割る'}`, o.mask ? (h.length ? `先の語を隠す：${h.map((i) => W[i]).join('・')}` : '最後の語なので、隠す語は無い') : '全部の語を見る'], C.blue) + note(530, 40, 450, '一番見る語', [`${topOf(v)}（重み ${f2(Math.max(...v))}）`, i0 === 0 && o.mask ? '見えるのは自分だけなので、1.00' : h.length ? '隠した語は 0。残りの語で、合計が 1' : Math.max(...v) > .8 ? '1 つの語に、偏っている' : 'ほかの語も、少し見ている'], Math.max(...v) > .8 ? C.red : C.green); }) };

  // ---- やってみる：問い合わせを読む道具を選ぶわけを、数で示す（この頁の中だけの模擬）。最後に、会議に出せる提案書が残る ----
  const man = (n) => (n >= 1e8 ? `${n / 1e8} 億` : n >= 1e4 ? `${n / 1e4} 万` : String(n)), RULE = 20000, CH = 10; // 規約の長さと、章の数（例）
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '問い合わせを読む道具を、Transformer の物に替えたい。「それ」を読めるわけと、長い規約の渡し方を、数で会議に出して。',
    cards: ['show', 'dot それ 箱', 'dot それ 靴', 'weight それ', 'mask 箱', 'cost 1000', 'cost 2000', 'choose 章ごと', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '「それ」と「箱」の点を、クエリとキーから手で計算してから確かめる（show と dot それ 箱）', ok: (s) => !!s.f.show && !!s.f.dot }, { t: '「それ」が一番見る語と、その重みを予想してから確かめる（weight それ）', ok: (s) => !!s.f.wt }, { t: '「箱」から先の語を隠すと、重みがどう変わるかを予想してから確かめる（mask 箱）', ok: (s) => !!s.f.mask }, { t: '語の数が 2 倍になると、見くらべる組が何倍になるかを予想してから比べる（cost 1000 と cost 2000）', ok: (s) => !!s.cost[1000] && !!s.cost[2000] }, { t: `${man(RULE)}語の規約の渡し方を、わけを予想してから選び、提案書を出す（choose 渡し方、sheet）`, ok: (s) => !!s.f.pick && !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で、文とクエリとキーを見る', k: 'd' }], hist: [], f: {}, cost: {}, last: null }),
    metrics: (s) => ({ say: '問い合わせの文', ans: s && s.f ? (s.f.sheet ? '提案書ができた' : s.f.pick ? '渡し方を決めた' : '渡し方を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      const no = (w) => [o(`「${w}」は、この文の 4 つの語に無い`, 'e'), o(`# 次の一手：${W.join('・')} から選ぶ`, 'd')];
      if (c === 'show') { s.f.show = true; return { out: [o('文：靴の箱が破れた。それを替えて', 'h'), ...W.map((w, i) => o(`${i + 1}　${w}　クエリ ${sp4(QM[w])}　キー ${sp4(KM[w])}`)), o('# クエリとキーの数は、手で計算できるように決めた例。本物は、練習で決まる', 'd'), o('# 次は dot それ 箱。「それ」のクエリと、「箱」のキーを掛けて足す', 'd')] }; }
      m = /^dot (\S+) (\S+)$/.exec(c);
      if (m) { const [, a, b] = m; for (const w of [a, b]) if (!W.includes(w)) return { out: no(w) }; if (a === 'それ' && b === '箱') s.f.dot = true; const v = inner(QM[a], KM[b]), best0 = Math.max(...dots(a));
        return { out: [o(`${a} × ${b} ＝ ${QM[a].map((x, i) => `${x}×${KM[b][i]}`).join(' ＋ ')} ＝ ${v} 点`, 'h'), o(v === best0 ? `理由：「${a}」のクエリと一番よく合う。4 つの語の中で、一番高い点` : v === 0 ? `理由：同じ番目に、両方とも 0 でない数が無い。「${a}」が探す物を、「${b}」は持っていない` : `理由：合う所はあるが、一番ではない。一番は ${W.filter((x, i) => dots(a)[i] === best0).join('・')} の ${best0} 点`), o(s.f.dot ? '# 次は weight それ。4 つの点を、割合に直す' : '# 次は dot それ 箱', 'd')] }; }
      if (/^dot/.test(c)) return { out: [o('dot 見る語 相手の語。例：dot それ 箱', 'e')] };
      m = /^weight (\S+)$/.exec(c);
      if (m) { const w = m[1]; if (!W.includes(w)) return { out: no(w) }; if (w === 'それ') s.f.wt = true; const v = wts(w); s.last = [w, v, false];
        return { out: [o(`「${w}」から見た重み：${W.map((x, i) => `${x} ${f2(v[i])}`).join('　')}`, 'h'), o(`途中の数：点 ${dots(w).join('・')} → 2 で割る → ${divd(w).join('・')} → 割合に直す`), o(`理由：点が一番高い「${topOf(v)}」に、割合が一番多く付いた。全部足すと、約 1 になる`), o(s.f.wt ? '# 次は mask 箱。先の語を隠した時と比べる' : '# 次は weight それ', 'd')] }; }
      if (/^weight/.test(c)) return { out: [o('weight 見る語。例：weight それ', 'e')] };
      m = /^mask (\S+)$/.exec(c);
      if (m) { const w = m[1]; if (!W.includes(w)) return { out: no(w) }; if (w === '箱') s.f.mask = true; const a = wts(w), b = wts(w, { mask: true }), h = W.slice(W.indexOf(w) + 1); s.last = [w, b, true];
        return { out: [o(`「${w}」から見た重み（先の語を隠す）：${W.map((x, i) => `${x} ${f2(b[i])}`).join('　')}`, 'h'), o(`隠す前（四捨五入した数）：${W.map((x, i) => `${x} ${f2(a[i])}`).join('　')}`), o(h.length ? `理由：「${w}」より先の ${h.join('・')} は 0 になり、残りの語だけで合計が 1 になる。文章を書く AI の練習で使う` : `理由：「${w}」は最後の語なので、先の語が無い。隠しても変わらない`), o(s.f.mask ? '# 次は cost 1000 と cost 2000。長い文の計算の量を比べる' : '# 次は mask 箱', 'd')] }; }
      if (/^mask/.test(c)) return { out: [o('mask 見る語。例：mask 箱', 'e')] };
      m = /^cost (\d+)$/.exec(c);
      if (m) { const n = Number(m[1]); if (n < 1 || n > 100000) return { out: [o('語の数は 1〜100000 で入れる。例：cost 1000', 'e')] }; s.cost[n] = true; const both = s.cost[1000] && s.cost[2000];
        return { out: [o(`${n} 語なら、見くらべる組は ${n} × ${n} ＝ ${man(n * n)}組`, 'h'), o('理由：どの語も、全部の語を見る。語が 2 倍なら、2 × 2 で 4 倍になる'), o(both ? '# 次は choose 渡し方。全部・章ごと・はじめだけ から選ぶ' : s.cost[1000] ? '# 次は cost 2000 と比べる' : '# 次は cost 1000 と比べる', 'd')] }; }
      if (/^cost/.test(c)) return { out: [o('cost 語の数。例：cost 1000', 'e')] };
      m = /^choose (\S+)$/.exec(c);
      if (m) { const w = m[1], full = RULE * RULE, part = (RULE / CH) ** 2 * CH; if (!s.cost[1000] || !s.cost[2000]) return { out: [o('まだ選べない。cost 1000 と cost 2000 で、組の増え方を見てから選ぶ', 'e')] };
        if (w === '全部') return { out: [o(`この仕事では、勧めない。${man(RULE)}語を 1 回で渡すと、${man(full)}組になる`, 'e'), o('理由：語の数 × 語の数で増える。毎回渡すと、時間と費用が大きくなる', 'h'), o('# 次の一手：問い合わせに関わる所だけを読める渡し方を選ぶ。choose 章ごと', 'd')] };
        if (w === 'はじめだけ') return { out: [o('違う。後ろの章に書いた決まりを、読まないまま答える', 'e'), o('理由：Transformer は遠い語もつなげるが、渡していない語は見られない', 'h'), o('# 次の一手：全部の章を読めて、組も減る渡し方を選ぶ。choose 章ごと', 'd')] };
        if (w !== '章ごと') return { out: [o(`「${w}」という渡し方は無い。全部・章ごと・はじめだけ から選ぶ`, 'e')] };
        s.f.pick = w; return { out: [o('正しい：章ごとに分けて渡す', 'h'), o(`理由：${CH} 章に分けると、2000 × 2000 × ${CH} ＝ ${man(part)}組。全部の ${man(full)}組の ${full / part} 分の 1`), o('気を付ける事：章をまたぐ「それ」や「前の章の通り」は、読めなくなる'), o('# 次は sheet で、会議に出す提案書にする', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 渡し方。例：choose 章ごと', 'e')] };
      if (c === 'sheet') { if (!s.f.wt) return { out: [o('まだ出せない。先に weight それ で、「それ」が見る語を確かめる', 'e')] }; if (!s.f.pick) return { out: [o('まだ出せない。先に choose で、規約の渡し方を選ぶ', 'e')] }; s.f.sheet = true;
        return { out: [o('問い合わせを読む道具の提案書（会議に、そのまま出せる形）', 'h'), o('目的：「靴の箱が破れた。それを替えて」のような問い合わせを、正しい係へ回す'), o('選ぶ物：Transformer を使った、文を読む AI'), o('わけ：全部の語を一度に見くらべるので、離れた「それ」と「箱」も、直接つながる'), o(`仕組みの例：手で決めた数で計算すると、「それ」から見た箱の重みは ${f2(SELF[1])}。本物の AI の成績ではない`), o('今の道具との違い：順に読む網は、遠い語がうすれやすい。Transformer は、遠い語も直接つなぐ'), o(`長い規約：${man(RULE)}語を ${CH} 章に分けて渡す。見くらべる組は、4 億から 4000 万に減る`), o('できない事：章をまたぐ話は読めない。渡していない決まりも知らない'), o('気を付ける事：注意の重みだけを、答えのわけとして客に説明しない'), o('確かめ方：人が答えを付けた問い合わせ 50 件で、今の道具と、回す係の正しさを比べる'), o('決める人：道具の切り替えは店長、月に 1 度の見直しは問い合わせの係'), o('# 語の数・章の数・担当は例。自分の会社の数に書き替えて使う', 'd'), o('結果：なぜその形の道具を選ぶかを、重みと組の数で説明できる提案書になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, cost: {}, last: null }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ dot 語 語 ／ weight 語 ／ mask 語 ／ cost 数 ／ choose 渡し方 ／ sheet ／ reset。例：dot それ 箱')] };
      return { out: [o('使えるのは show・dot・weight・mask・cost・choose・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const l = s.last, w = l ? l[0] : 'それ';
      return thing('doc', 140, 400, .78, { ...DOC4, lit: LIT(w, ...(l ? topOf(l[1]).split('・') : [])) }) + thing('kv', 410, 400, .78, T2('語', 'キー', W.map((x) => [x, sp4(KM[x])]))) + thing('wt', 680, 400, .78, T2('相手', '重み', l ? wr(l[1]) : wr(SELF, 0), { hl: l ? W.map((_, i) => (Math.abs(l[1][i] - Math.max(...l[1])) < 1e-9 ? i : -1)) : -1 })) +
        namer('doc', 140, 482, '問い合わせの 4 語') + namer('kv', 410, 482, '4 つの語のキー') + namer('wt', 680, 482, l ? `「${w}」の重み${l[2] ? '（隠す）' : ''}` : '注意の重み：まだ') +
        note(24, 40, 772, '店長の頼み', ['「それ」を読めるわけと、長い規約の渡し方を、数で出したい'], C.teal) +
        note(20, 506, 780, '決まった事', [[s.f.wt ? `「それ」が見る語：箱（${f2(SELF[1])}）` : '「それ」が見る語：まだ', `規約の渡し方：${s.f.pick || 'まだ'}`].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: 'Transformer とは、どういう網？', opts: ['文の全部の語どうしを、一度に見くらべる網', '文を前から 1 語ずつ読み、覚えを次へ渡す網', '画像の小さな範囲だけを、順に見ていく網'], ans: 0, why: '全部の語を同時に計算するので、番待ちが無く、遠い語も直接つながる。順に読むのは RNN。' },
    { k: 'pick', q: 'Self-Attention の「Self」は、何を指す？', opts: ['人が、自分で重みを決めること', '見る相手が、同じ文の中にあること', '自分の語だけを見て、ほかを見ないこと'], ans: 1, why: '同じ文の中の語どうしで、どれをどれだけ見るかを決める。別の文を見る形の Attention もある。' },
    { k: 'pick', q: 'クエリが（1、2）、キーが（3、1）。合う点は？', opts: ['4', '7', '5'], ans: 2, why: '同じ番目どうしを掛けて足す。1 × 3 ＋ 2 × 1 ＝ 5。' },
    { k: 'pick', q: '重みが 0.8 と 0.2、バリューが（10、0）と（0、10）。混ぜた結果は？', opts: ['（5、5）', '（8、2）', '（10、10）'], ans: 1, why: '0.8 × 10 ＝ 8、0.2 × 10 ＝ 2。重みが大きい語の中身ほど、多く混ざる。' },
    { k: 'pick', q: '1 つのクエリが、9 個の数の並びの時、Scaled Dot-Product Attention は、点を何で割る？', opts: ['3', '9', '81'], ans: 0, why: '1 つのクエリが持つ数の個数の、平方根で割る。3 × 3 ＝ 9 なので 3。文の語の数は関係ない。' },
    { k: 'pick', q: 'Multi-Head Attention で、ヘッドをいくつも並べる一番のわけは？', opts: ['文の語の数を、減らすため', '先の語を、見えなくするため', '違う見方で、同時に見るため'], ans: 2, why: '1 組だと見方が混ざって平均される。何組も並べると、別の語をよく見る組ができる。' },
    { k: 'pick', q: '5 つの語の文で、先の語を隠した。3 番目の語が見られるのは、何語？', opts: ['2 語', '3 語', '5 語'], ans: 1, why: 'Masked Attention で見えるのは、自分と前の語だけ。1・2・3 番目の 3 語。' },
    { k: 'pick', q: '位置エンコーディングを入れ忘れた。何が起きやすい？', opts: ['語順が違う文を、区別しにくくなる', '長い文が、全部消えてしまう', '重みの合計が、1 より大きくなる'], ans: 0, why: '一度に見るので、順番の手がかりが無い。「犬が人をかむ」と「人が犬をかむ」が、同じ語の集まりに見える。' },
    { k: 'order', q: '「それ」の新しい意味を作る。計算の順に並べる', items: ['語に、順番の印を足す', '「それ」のクエリと、全部の語のキーを掛けて足す', '点を割って、合計が 1 の割合に直す', '割合を、全部の語のバリューに掛ける', '全部足して、「それ」の新しい数の並びにする'], shuffled: ['点を割って、合計が 1 の割合に直す', '全部足して、「それ」の新しい数の並びにする', '語に、順番の印を足す', '割合を、全部の語のバリューに掛ける', '「それ」のクエリと、全部の語のキーを掛けて足す'], why: '順番の印 → クエリとキーの点 → 割って割合に → バリューに掛ける → 足す。割合が先に決まらないと、混ぜられない。' },
    { k: 'pick', q: '渡す文が 1000 語から 3000 語になった。見くらべる組は何倍？', opts: ['3 倍', '6 倍', '9 倍'], ans: 2, why: '語の数 × 語の数なので、3 × 3 ＝ 9 倍。長い書類を、そのまま渡さないわけの 1 つ。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「Transformer がすごいわけ」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['今の文章 AI の土台は、Transformer という網です', 'なぜなら、全部の語を一度に見くらべるので、遠い語もつながり、同時に計算できるからです', '例えば「靴の箱が破れた。それを替えて」では、「それ」が離れた箱を一番よく見ました', 'だから、長い文を読む仕事に向きます。ただし、長いほど計算が増えるので、渡す所を選びましょう'], shuffled: ['例えば「靴の箱が破れた。それを替えて」では、「それ」が離れた箱を一番よく見ました', '今の文章 AI の土台は、Transformer という網です', 'だから、長い文を読む仕事に向きます。ただし、長いほど計算が増えるので、渡す所を選びましょう', 'なぜなら、全部の語を一度に見くらべるので、遠い語もつながり、同時に計算できるからです'], why: '正しい順は、土台は Transformer → 一度に見くらべるから → 「それ」と箱の例 → だから、渡す所を選んで使う。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「規約を全部渡せば、一番正しく答えるのでは」。一番よい答えは？', opts: ['はい。長いほど必ず正しくなります。毎回、全部の書類を渡しましょう', 'いつもそうとは言えません。語が 2 倍なら組は 4 倍で、費用も増えます。関わる章だけを渡し、正しさを比べて決めましょう', 'いいえ。長い文は 1 語も読めません。規約を渡すのは、やめましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。増え方を数で言い、比べて決める形にする。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「重みを見せれば、AI が答えたわけを客に説明できますか」。一番よい答えは？', opts: ['できます。重みが大きい語が、必ず答えのわけだからです。そのまま客に見せましょう', '重みは、だれにも取り出せません。わけは「分からない」とだけ答えましょう', '重みだけでは、できません。何段も重ね、ほかの計算も通るからです。客には、元にした規約の文を見せましょう'], ans: 2, why: '重みは、どの語を見たかの手がかり。答えのわけの全部ではない。代わりに何を見せるかまで言う。' },
    { k: 'pick', role: 'qa', q: '開発の人の質問「口コミを良い・悪いに分ける時も、AI の中で、先の語は隠れていますか」。一番よい答えは？', opts: ['網の形で決まります。読む専用に作った網なら、隠しません。文章を書く AI に分けさせる時は、隠した計算のままです', 'いつも隠しません。分ける仕事を頼むと、AI の中の形が変わるからです', '隠します。口コミの個人情報を、客に見えなくするためです'], ans: 0, why: '隠すかどうかは、仕事ではなく、網の形で決まる。次の語を当てる練習をした網は、分ける仕事でも、先の語を隠して計算する。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { doc: '4 つの語', head: '見くらべる計算', out: '語のつながり', qv: 'クエリ', kv: 'キー', dot: '合う点', div: '割った点', wt: '注意の重み', val: 'バリュー', vmap: '中身の地図', h1: 'ヘッド 1', h2: 'ヘッド 2', mk: '見てよい語', pe: '順番の印', sum: '混ぜた中身' };
  const Q1 = (h, n = 2, w = 200) => ({ w, cols: [[h, w / 2]], rows: Array.from({ length: n }, () => ['？']) });
  const PLAIN = { doc: DOC4, out: Q1('つながり'), qv: Q1('クエリ'), kv: Q1('キー'), dot: Q1('点'), div: Q1('割った点'), wt: Q1('重み', 3), val: Q1('中身'), vmap: VR0, h1: Q1('重み', 3), h2: Q1('重み', 3), mk: Q1('見える語', 3), pe: Q1('印', 3), sum: Q1('合計') };
  const one = (h, ...r) => ({ w: 206, cols: [[h, 103]], rows: r.map((x) => [x]) }), WA = { wt: T2('相手', '重み', wr(SELF), { hl: 1 }) };
  const Q_FIG = [[1, ['doc', 'head', 'out'], (a) => (a ? { out: T2('語', '見つけた語', [['それ', '箱']]) } : {})], [2, ['doc', 'head', 'wt'], (a) => (a ? WA : {})],
    [3, ['qv', 'kv', 'dot'], (a) => ({ qv: one('クエリ', '1　2'), kv: one('キー', '3　1'), dot: a ? one('点', '3 ＋ 2 ＝ 5') : PLAIN.dot })], [4, ['wt', 'val', 'sum'], (a) => ({ wt: one('重み', '0.8', '0.2'), val: one('中身', '（10、0）', '（0、10）'), sum: a ? one('合計', '（8、2）') : PLAIN.sum })],
    [5, ['qv', 'div'], (a) => ({ qv: one('クエリ 1 つ', '数が 9 個'), div: a ? one('割る数', '3 × 3 ＝ 9', '→ 3') : PLAIN.div })], [6, ['h1', 'h2'], (a) => (a ? { h1: T2('相手', '重み', wr(SELF), { hl: 1 }), h2: T2('相手', '重み', wr(H2), { hl: 2 }) } : {})],
    [7, ['doc', 'mk'], (a) => ({ doc: { rows: [['1', '2', '3', '4', '5']], gap: 2, box: true, lit: a ? { '0-0': C.yellow, '0-1': C.yellow, '0-2': C.yellow } : { '0-2': C.orange } }, mk: a ? one('見える語', '1・2・3', '＝ 3 語') : PLAIN.mk })], [8, ['doc', 'pe'], (a) => ({ doc: { rows: [DG, DR], gap: 1.6, box: true }, pe: a ? { w: 250, cols: [['番目', 31], ['印', 172]], rows: [0, 1, 2].map((p) => [String(p + 1), bv(PE(p), f2)]) } : PLAIN.pe })],
    [9, ['doc', 'head', 'wt']], [1, ['doc', 'head']], [9, ['doc', 'head', 'wt']], [1, ['doc', 'head']], [2, ['doc', 'wt']], [7, ['doc', 'mk']]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 3 ? [180, 500, 820] : [310, 690], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' ? .92 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, 'Transformer', [no2 === 9 ? '見るの全部を思い出して答える' : `ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    doc: { t: '4 つの語', m: [], d: '問い合わせの文から取り出した語。つなぎの語は除いてある。' },
    tool: { t: '見くらべる計算', m: [], d: '語どうしの合う度合いを計算し、意味を混ぜる所。' },
    nums: { t: '数の並び', m: ['数の並び'], d: 'いくつかの数を、決まった順に並べた物。ベクトルとも言う。' },
    net: { t: '網', m: ['網'], d: 'ニューラルネットワーク。数を掛けて足す計算を何段もつないだ仕組みで、中の数は練習で決まる。' },
    tf: { t: 'Transformer', m: ['Transformer'], d: '文の全部の語どうしを、一度に見くらべる網。今の文章 AI の土台。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で、次に来る語を当てる練習をした、大きな網。文章を書く AI の中身。' },
    rnn: { t: 'RNN', m: ['RNN'], d: '1 語ずつ順に読み、覚えを次の語へ渡していく網。' },
    layer: { t: '層', m: ['層'], d: '見くらべと、語ごとの計算を合わせた 1 段。縦に何段も重ねる。' },
    sa: { t: 'Self-Attention', m: ['Self-Attention', '自己注意'], d: '同じ文の中で、どの語をどれだけ見るかを決める計算。' },
    out: { t: '語のつながり', m: [], d: 'その語が、文の中のどの語と結び付いたか。' },
    wt: { t: '注意の重み', m: ['注意の重み'], d: 'どの語をどれだけ見るかの割合。全部足すと 1 になる。' },
    query: { t: 'クエリ', m: ['クエリ'], d: 'その語が「何を探しているか」を表す数の並び。' },
    key: { t: 'キー', m: ['キー'], d: 'その語が「何を持っているか」を表す、見出しの数の並び。' },
    val: { t: 'バリュー', m: ['バリュー'], d: '見た相手から受け取る中身の数の並び。重みを掛けて足す。' },
    dot: { t: '合う点', m: ['内積'], d: '同じ番目どうしを掛けて、全部足した数。大きいほど、よく合う。' },
    div: { t: '割った点', m: [], d: '1 つのクエリが持つ数の個数の、平方根で割った点。大きくなりすぎるのを防ぐ。' },
    root: { t: '平方根', m: ['平方根', '√'], d: '2 回掛けると、元の数になる数。4 なら 2。' },
    sdpa: { t: 'Scaled Dot-Product Attention', m: ['Scaled Dot-Product Attention'], d: '点を割り、合計が 1 の割合に直して、中身を混ぜる計算。' },
    soft: { t: 'ソフトマックス', m: ['ソフトマックス'], d: '数の組を、大きい物ほど大きく、合計が 1 になる割合に直す計算。' },
    grad: { t: '勾配', m: ['勾配'], d: '数を、どちらへどれだけ直せばよいかの手がかり。' },
    vmap: { t: '中身の地図', m: [], d: 'バリューの 2 つの数を、横と縦の場所と見て打った図。' },
    mha: { t: 'Multi-Head Attention', m: ['Multi-Head Attention', 'Multi-Head'], d: '見くらべる計算を何組も並べ、違う見方を集める形。' },
    head: { t: 'ヘッド', m: ['ヘッド'], d: '並べた計算の 1 組。それぞれが、別のクエリ・キー・バリューを持つ。' },
    ma: { t: 'Masked Attention', m: ['Masked Attention'], d: '自分より先にある語を隠して、見くらべる計算。文を書く AI で使う。' },
    mask: { t: '見てよい語の表', m: [], d: '1 行が 1 つの語。○ は見てよい語、× は隠す語。' },
    pos: { t: '位置エンコーディング', m: ['位置エンコーディング'], d: '何番目の語かを表す数を、語を表す数の並びに足す工夫。' },
    psum: { t: '足した結果', m: [], d: '同じ番目どうしを足してできた、新しい数の並び。' },
    enc: { t: 'エンコーダ', m: ['エンコーダ'], d: '文を読む側の網。後ろの語も見てよい。' },
    dec: { t: 'デコーダ', m: ['デコーダ'], d: '文を書く側の網。先の語を隠して、次の語を当てる。' },
    w2v: { t: 'word2vec', m: ['word2vec'], d: '近くに出る語を当てる練習で、語を表す数の並びを作る方法。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-020', tab: 'Transformer', color: C.orange,
    kick: 'AI・機械学習 ・ 第 59 回 ／ 全 251 回', title: 'Transformer',
    goal: '文章 AI の土台が語を見くらべる仕組みを数で説明し、道具を選ぶ提案書を会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['文と語', C.blue], ['いま見ている語', C.yellow], ['AI がしていること', C.orange], ['出てきた点・答え', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { words: W, dots, divd, wts, mix: () => MIX, h2: () => H2, pe: PE, dog: withP, vals: VM }, // 頁の中の計算（ai-020.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'Transformer は、全部の語どうしを一度に見くらべる。クエリとキーで重みを決め、バリューを混ぜる' });
})();
