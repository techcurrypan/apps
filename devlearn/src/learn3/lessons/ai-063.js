// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-063：距離と近さ（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：scikit-learn の手引き（近傍法・距離・kd-tree・次元の呪い）、近似最近傍（HNSW）の論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-031.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-063.test.ts が確かめる） ----
  // 靴の店の客。[運動靴を買った数, 革靴を買った数]。NOW_C：いま店に来た客
  const NOW_C = [4, 2], CUST = { A: [7, 5], B: [12, 6], C: [9, 2] };
  const gaps = (a, b) => a.map((x, i) => Math.abs(x - b[i]));
  const lp = (a, b, k) => gaps(a, b).reduce((s, g) => s + g ** k, 0) ** (1 / k); // k＝1 マンハッタン距離、2 ユークリッド距離
  const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b)); // コサイン類似度：1 に近いほど、向きがそろう
  const WAYS = ['ユークリッド距離', 'マンハッタン距離', 'Lp 距離（p は 4）', 'コサイン類似度'];
  const byWay = (w, a, b) => (w === 3 ? cos(a, b) : lp(a, b, [2, 1, 4][w]));
  // 一番近い客。同じ近さなら、全員の名前を返す
  const nearest = (w, q) => { const v = Object.entries(CUST).map(([k, c]) => [k, byWay(w, q, c)]), m = (w === 3 ? Math.max : Math.min)(...v.map((x) => x[1])); return v.filter((x) => Math.abs(x[1] - m) < 1e-9).map((x) => x[0]); };
  // マハラノビス距離：ふだんの 8 日の [注文の数, 送った数] の散らばり方で割った遠さ
  const DAYS8 = [[1, 1], [2, 3], [3, 2], [4, 5], [5, 4], [6, 6], [7, 8], [8, 7]], DAY_D = [8, 8], DAY_E = [7, 3];
  const mid = (d) => [0, 1].map((i) => d.reduce((s, r) => s + r[i], 0) / d.length);
  const mahal = (d, q) => { const m = mid(d), c = (i, j) => d.reduce((s, r) => s + (r[i] - m[i]) * (r[j] - m[j]), 0) / d.length, a = c(0, 0), b = c(0, 1), e = c(1, 1), x = q[0] - m[0], y = q[1] - m[1]; return Math.sqrt((e * x * x - 2 * b * x * y + a * y * y) / (a * e - b * b)); };
  // k 近傍法：[運動靴, 革靴, 次に買った靴（0 運動靴・1 革靴）]
  const PAST = [[5, 5, 1], [4, 3, 0], [7, 3, 0], [2, 2, 0], [3, 6, 1], [9, 6, 1], [10, 5, 1], [11, 7, 1]], NEW_K = [5, 4];
  const ranked = (q) => [...PAST].sort((a, b) => lp(a.slice(0, 2), q, 2) - lp(b.slice(0, 2), q, 2));
  const votes = (k, q = NEW_K) => { const r = ranked(q).slice(0, k), n = r.filter((x) => x[2]).length; return { run: k - n, lea: n, ans: n > k - n ? '革靴' : '運動靴' }; };
  // 速く探す：横の真ん中で 2 つ、次に縦の真ん中で 2 つに分けた、2 人ずつの 4 つの区画。exact：近いかもしれない隣の区画も見る（kd-tree）。見ない物が近似
  const TREE = (() => { const s = [...PAST].sort((a, b) => a[0] - b[0]), half = (g) => { const v = [...g].sort((a, b) => a[1] - b[1]); return { cut: (v[1][1] + v[2][1]) / 2, lo: v.slice(0, 2), hi: v.slice(2) }; }; return { cut: (s[3][0] + s[4][0]) / 2, left: half(s.slice(0, 4)), right: half(s.slice(4)) }; })();
  const NEW_T = [8, 5];
  const search = (q, exact) => { let n = 0, d = Infinity, who = null; const look = (c) => c.forEach((r) => { n++; const v = lp(r.slice(0, 2), q, 2); if (v < d) { d = v; who = r; } });
    const side = (h) => { const [a, b] = q[1] < h.cut ? [h.lo, h.hi] : [h.hi, h.lo]; look(a); if (exact && Math.abs(q[1] - h.cut) < d) look(b); };
    const [a, b] = q[0] < TREE.cut ? [TREE.left, TREE.right] : [TREE.right, TREE.left]; side(a); if (exact && Math.abs(q[0] - TREE.cut) < d) side(b); return { n, d, who }; };
  // 次元の呪い：決まった式で散らした 40 人。一番近い人の遠さが、一番遠い人の何 % か
  const dot = (i, j) => { let x = (i * 374761393 + j * 668265263) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const curse = (n) => { const v = (i) => Array.from({ length: n }, (_, j) => dot(i + 1, j + 1)), q = v(99), s = Array.from({ length: 40 }, (_, i) => lp(v(i), q, 2)); return Math.round((Math.min(...s) / Math.max(...s)) * 100); };
  const DIMS = [2, 10, 100, 1000], CURSE = DIMS.map(curse);

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    tbl: { k: 'tbl', c: C.blue, term: 'nums' },
    map: { k: 'map', c: C.blue, term: 'map' },
    dist: { k: 'score', c: C.green, term: 'dist' },
    days: { k: 'days', c: C.blue, term: 'usual' },
    daymap: { k: 'map', c: C.blue, term: 'usual' },
    kmap: { k: 'map', c: C.blue, term: 'past' },
    head: { k: 'head', c: C.orange, term: 'knn' },
    vote: { k: 'score', c: C.green, term: 'vote' },
    tree: { k: 'map', c: C.blue, term: 'kd' },
    count: { k: 'score', c: C.green, term: 'times' },
    items: { k: 'items', c: C.blue, term: 'item' },
    curse: { k: 'curse', c: C.green, term: 'curse' }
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
  // 表：cols＝[見出し, 真ん中の x]、rows＝[[字, …], …]。hl：光らせる行、hc：光らせる列、bad：赤い字の [行, 列]
  const drawTbl = (ob, w, cols, rows, o = {}) => { BS = ob.s; const mid = cols.slice(1).map((c, i) => (c[1] + cols[i][1]) / 2), edge = [6, ...mid, w - 6];
    return drawBoard(ob, w, 142, (o.hc >= 0 ? `<rect x="${edge[o.hc] + 2}" y="8" width="${edge[o.hc + 1] - edge[o.hc] - 4}" height="126" rx="5" fill="${o.hcc || C.yellow}" opacity=".5"/>` : '') + [].concat(o.hl ?? []).map((i) => (i >= 0 ? row(36 + i * 25, w - 16, C.yellow) : '')).join('') +
      cols.map(([h, x], i) => tx(x, 27, h, { a: 'middle', c: h === '返品' ? '#1f7a4d' : INKC })).join('') + `<path d="M10 34H${w - 10}${mid.map((x) => `M${x} 10V132`).join('')}" stroke="${INKC}" stroke-width="1.4"/>` +
      rows.map((r, i) => r.map((v, j) => tx(cols[j][1], 57 + i * 25, v, { a: 'middle', c: (o.bad || []).some(([a, b]) => a === i && b === j) ? '#c0392b' : INKC })).join('')).join('') + (o.over || ''), { ...o, c: o.c || C.blue }); };
  const RED = '#c0392b', GRN = '#1f7a4d', num = (n) => String(Math.round(n * 10) / 10), nu2 = (n) => n.toFixed(2);
  // 客の表：名前と、買った数。o.n：入っている行、o.hl：光らせる行
  const PEOPLE = [['今', ...NOW_C], ['A', ...CUST.A], ['B', ...CUST.B], ['C', ...CUST.C]];
  const drawPeople = (ob, o = {}) => drawTbl(ob, 200, [['客', 30], ['運動靴', 91], ['革靴', 163]], PEOPLE.slice(0, o.n ?? 4).map((r) => r.map(String)), o);
  // 地図：客を点で置く。横が 1 つ目の数、縦が 2 つ目の数。o.pts＝[[x, y, 字, 色], …]（字が無い時は小さい点、◆ は新しい客）、o.under：点の下に描く絵
  const U = 16, px = (x) => 12 + x * U, py = (y) => 131 - y * U;
  const pt = (x, y, w, c = C.blue) => (w === '◆' ? `<path d="M${px(x)} ${py(y) - 9.5}l9 9.5l-9 9.5l-9 -9.5Z" fill="${c}" ${SK}/>` : w ? `<circle cx="${px(x)}" cy="${py(y)}" r="13" fill="${c}" ${SK}/><circle cx="${px(x)}" cy="${py(y)}" r="10.5" fill="#fffdf8"/>` + tx(px(x), py(y) + 7.5, w, { a: 'middle', z: 18 }) : `<circle cx="${px(x)}" cy="${py(y)}" r="6.5" fill="${c}" ${SK}/>`);
  const ln = (a, b, c, w = 3, dash = '') => `<path d="M${px(a[0])} ${py(a[1])}L${px(b[0])} ${py(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  const drawMap = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 236, 142, `<path d="M12 10V131H226" fill="none" stroke="${INKC}" stroke-width="2"/>` + (o.under || '') + (o.pts || []).map((r) => pt(...r)).join('') + (o.over || ''), { ...o, c: C.blue }); };
  // 途中まで伸びる線（k＝0〜1）
  const grow = (a, b, k, c, w, dash) => (k <= 0 ? '' : ln(a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], c, w, dash));
  const CPT = (hot = '', n = 4) => PEOPLE.slice(0, n).map(([w, x, y]) => [x, y, w, w === '今' ? C.orange : hot.includes(w) ? C.green : C.blue]);
  // ふだんの 8 日の表（はじめの 2 日だけ見せる）
  const drawDays = (ob, o = {}) => drawTbl(ob, 200, [['日', 30], ['注文', 91], ['送った', 160]], [...DAYS8.slice(0, 2).map((r, i) => [String(i + 1), ...r.map(String)]), ...[['D', ...DAY_D], ['E', ...DAY_E]].slice(0, o.n ?? 2).map((r) => r.map(String))], o);
  // 次に買った靴で色を分けた点：青＝運動靴、黄＝革靴
  const KPT = (lit = []) => PAST.map((r) => [r[0], r[1], '', r[2] ? C.yellow : C.blue]).concat(lit);
  // 項目の表：1 人についての項目が増える。o.d：項目の数
  const drawItems = (ob, o = {}) => drawTbl(ob, 200, [['項目', 62], ['今の客', 150]], (o.d ?? 2) <= 2 ? [['運動靴', '4'], ['革靴', '2']] : [['運動靴', '4'], ['革靴', '2'], ['天気', '晴れ'], ['ほか', `${(o.d - 3).toLocaleString('en-US')} 個`]], o);
  // 項目の数と、近い人の遠さの割合。o.n：出した行の数
  const drawCurse = (ob, o = {}) => drawTbl(ob, 200, [['項目の数', 60], ['近÷遠', 150]], DIMS.map((d, i) => [d.toLocaleString('en-US'), i < (o.n ?? 4) ? `${CURSE[i]}%` : '？']), { ...o, c: C.green });
  // 結果の板：rows＝[[名前, 字, 色], …]
  const drawScore = (ob, o = {}) => { BS = ob.s; const r = o.rows || [], w = 170; return drawBoard(ob, w, 142, tx(w / 2, 28, o.t || '遠さ', { a: 'middle' }) + `<path d="M10 38H${w - 10}" stroke="${INKC}" stroke-width="1.4"/>` + r.map(([a, b, c], i) => tx(12, 75 + i * 29.5, a) + tx(w - 12, 75 + i * 29.5, b, { a: 'end', c: c || INKC })).join(''), { ...o, c: C.green }); };
  const DRAW = { tbl: drawPeople, map: drawMap, score: drawScore, days: drawDays, head: drawHead, items: drawItems, curse: drawCurse };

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
  const { A: PA, B: PB, C: PC } = CUST, T0 = [NOW_C[0], NOW_C[1]], E2 = (c) => num(lp(T0, c, 2)), E1 = (c) => num(lp(T0, c, 1)), CS = (c) => nu2(cos(T0, c));
  const F3 = [['tbl', .78], ['map', .8], ['dist', .78]];
  // 表・地図・遠さの板の 3 つを、いつも同じ名前で並べる
  const trio = (q, of, w = '遠さ') => { const [d, m, r] = q; return named(link(d, m, 107, 125) + link(m, r, 125, 92) + scene({ of }), [d, '客の表：買った数'], [m, '地図：横 運動靴・縦 革靴'], [r, w]); };
  const ends = (q) => ({ a: [q[0].x + 50, 290], z: [q[1].x - 60, 290], out: [q[1].x + 60, 290], y: [q[2].x - 30, 290] });

  // 1：距離とは
  const S_NEAR = { kind: 'intro', short: '近さ', title: '距離：似ているとは、数の並びが近いこと', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '似ているとは、2 つの数の並びが近いこと',
    layout: Z3(...F3), metrics: { say: '客の買った数', ans: '一番似た客' },
    now: [[0, '結論：似ているとは、数の並びが近いこと', '距離とは、2 つの物の数の並びが、どれだけ離れているかを表す数です。学び終えると、仕事に合う測り方を選べます。'],
      [B(1), '理由：数にすれば、計算で比べられるから', '「好みが似ている」は、そのままでは計算できません。買った数にすると、引き算で比べられます。'],
      [B(2), '具体例：客の 2 つの数を、1 つの点に置く', 'いまの客は、運動靴を 4 足、革靴を 2 足買いました。この数の並びは、地図の 1 つの点になります。'],
      [B(3), '具体例：3 人の客までの線を引く', 'A・B・C の点まで、線を引きます。短い線ほど、いまの客と買い方が似ています。'],
      [B(4), '具体例：一番近いのは A', `線の長さは、A が ${E2(PA)} で一番短くなりました。A が気に入った靴を、いまの客にもすすめられます。`],
      [B(5), '結論：だから、測り方を先に決める', '似ているとは、数の並びが近いことです。測り方を替えると、一番近い客も替わります。だから、先に決めます。']],
    paras: [p('<b>結論：</b>似ているとは、2 つの物の<b>数の並び</b>が近いことです。どれだけ離れているかを表す数を、<b>距離</b>と言います。この回を終えると、仕事の目的に合う測り方を選び、そのわけを会議で説明できるようになります。', 0),
      p('<b>理由：</b>コンピュータは、「好みが似ている」をそのままでは計算できないからです。買った数のように数で表すと、引き算で比べられます。計算に入れる 1 つ 1 つの欄を、<b>項目</b>と呼びます。学ぶ時や聞く時に入れるのが<b>渡す物</b>、答えとして出るのが<b>出てくる物</b>です。', B(1)),
      p(`<b>具体例：</b>靴の店に、いま来た客がいます。運動靴 4 足、革靴 2 足なので、数の並びは（4、2）です。A は（7、5）で、まっすぐ測ると ${E2(PA)} 離れています。3 人の中で一番近いので、A が気に入った靴をすすめます。`, B(2)),
      p('<b>結論：</b>だから、「似た物を探す AI」を作る前に、何の数を並べ、どう測るかを決めます。', B(5))],
    callout: ['試験での問われ方', '「距離が大きいほど、似ている」は誤りです。距離は、小さいほど似ています。後で出てくる「類似度」は逆で、大きいほど似ています。'],
    changes: [['+', '「似ている」を、計算できる形にする道']],
    draw: fixed((t) => { const q = D3('tbl', 'map', 'dist'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const all = t >= B(4) + 650, L3 = [[PA, 0], [PB, 300], [PC, 600]].map(([c, k]) => grow(T0, c, t >= B(3) ? P(t, B(3) + k, 280) : 0, INKC)).join('');
      const one = t < B(2) ? grow(T0, PA, P(t, 950, 500), C.orange, 4) : '';
      let s = trio(q, { tbl: { hl: on(t, 1) ? [0, 1] : on(t, 2) ? 0 : -1 }, map: { pts: CPT(all ? 'A' : ''), under: one + L3 + (all ? ln(T0, PA, C.green, 5) : '') + (on(t, 2) && t >= B(2) + 650 ? `<circle cx="${px(4)}" cy="${py(2)}" r="19" fill="${C.yellow}"/>` : '') }, dist: { t: t < B(4) ? '数の差' : '遠さ', rows: all ? [['A', E2(PA), GRN], ['B', E2(PB)], ['C', E2(PC)]] : t >= B(4) ? [['A', '？'], ['B', '？'], ['C', '？']] : t >= B(1) + 500 ? [['運動靴', String(gaps(T0, PA)[0])], ['革靴', String(gaps(T0, PA)[1])]] : [['運動靴', '？'], ['革靴', '？']] } }, '今の客からの遠さ');
      if (t >= 1450 && t < B(1)) s += say([m.x, TOP], 'この長さが、距離', C.orange);
      if (on(t, 1) && t >= B(1) + 550) s += say([d.x, TOP], '引き算できる', C.green);
      s += send(t, B(2), 600, a, z, '今の客', C.blue, { w: '4、2', term: 'nums' }) + (on(t, 2) && t >= B(2) + 650 ? say([m.x, TOP], '1 つの点になった', C.orange) : '');
      if (on(t, 3) && t >= B(3) + 900) s += say([m.x, TOP], '短いほど、似ている', C.orange);
      s += send(t, B(4), 600, out, y, '線の長さ', C.green, { w: '長さ', term: 'dist' }) + (all ? say([r.x, TOP], '一番近いのは A', C.green) : '');
      s += concl(t, B(5), '似ているとは、2 つの数の並びが近いこと', '距離 ＝ どれだけ離れているかを表す数', 480, '測り方を替えると、一番近い客も替わる');
      s += reason(t, '数にすれば、計算で比べられるから', '「好みが似ている」は、そのままでは計算できない。買った数なら、引き算できる');
      s += note(N3[0], 470, 296, '具体例　数の並び', ['いまの客は 4 と 2', '→ 地図の 1 つの点'], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　線を引く', ['3 人までの線を比べる', '短いほど、似ている'], C.orange, ap(t, B(3) + 1120, 400));
      s += note(N3[2], 470, 296, '具体例　一番近い客', [`A が ${E2(PA)} で一番近い`, '→ A の好きな靴をすすめる'], C.green, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 2：ユークリッド距離
  const S_EUC = { kind: 'mech', short: 'ユークリッド', title: 'ユークリッド距離：まっすぐ測った長さ', cam: CAM, dur: B(5) + 1500,
    aim: 'ユークリッド距離とは、2 つの点をまっすぐ結んだ長さ',
    layout: Z3(...F3), metrics: { say: '数の並び', ans: 'まっすぐの長さ' },
    now: [[0, '結論：2 つの点を、まっすぐ結んだ長さ', 'ユークリッド距離とは、2 つの点をまっすぐ結んだ長さです。定規で測る長さと同じです。'],
      [B(1), '理由：見た目の近さと、同じになるから', '地図の上で近く見える物が、近いと出ます。計算では、横の差と縦の差を、それぞれ二乗してから足します。'],
      [B(2), `具体例：A までは ${E2(PA)}`, `横の差は 3、縦の差も 3 です。3×3 と 3×3 を足すと 18。同じ数を 2 回かけて 18 になるのは、約 ${E2(PA)} です。`],
      [B(3), `具体例：C は ${E2(PC)}、B は ${E2(PB)}`, `C は、横の差が 5、縦の差が 0 なので ${E2(PC)} です。B は ${E2(PB)} でした。一番近い客は、A です。`],
      [B(4), '具体例：単位が違うと、大きい数が勝つ', '使ったお金も項目に足すと、3 足の差より、3000 円の差の方がずっと大きく出ます。足数の違いが、答えに効かなくなります。'],
      [B(5), '結論：だから、値の幅をそろえて測る', 'ユークリッド距離は、まっすぐ測った長さです。単位が混ざる時は、どの項目も同じくらいの幅の数に直してから測ります。']],
    paras: [p('<b>結論：</b><b>ユークリッド距離</b>とは、2 つの点をまっすぐ結んだ長さです。いちばんよく使われる測り方です。', 0),
      p('<b>理由：</b>地図の上の見た目の近さと、同じになるからです。項目ごとの差を二乗して足し、最後に<b>平方根</b>で元の大きさに戻します。平方根とは、2 回かけると元の数になる数です。二乗するので、どれか 1 つの項目の大きな差が、強く効きます。', B(1)),
      p(`<b>具体例：</b>いまの客（4、2）と A（7、5）は、差が 3 と 3 です。9＋9＝18 の平方根で、約 ${E2(PA)} になります。項目が 3 つ、4 つに増えても、足す数が増えるだけで、計算は同じです。`, B(2)),
      p('<b>結論：</b>だから、足数と円のように単位が違う時は、先に値の幅をそろえます。例えば、どの項目も、一番小さい値が 0、一番大きい値が 1 になるように直します。', B(5))],
    callout: ['試験での問われ方', '（1、2）と（4、6）のユークリッド距離は、差が 3 と 4 なので、9＋16＝25 の平方根（2 回かけると 25 になる数）で、5 です。数を入れて計算する問題が出ます。'],
    changes: [['+', '地図の上の近さを、1 つの数で出す計算']],
    draw: fixed((t) => { const q = D3('tbl', 'map', 'dist'); if (!q) return scene(); const [, m, r] = q, { a, z, out, y } = ends(q);
      const cor = [PA[0], T0[1]], rows = t < B(2) + 1000 ? [['A', '？'], ['B', '？'], ['C', '？']] : t < B(3) + 950 ? [['A', E2(PA)], ['B', '？'], ['C', '？']] : on(t, 4) && t >= B(4) + 600 ? [['足の差', '3'], ['円の差', '3000', RED]] : [['A', E2(PA), GRN], ['B', E2(PB)], ['C', E2(PC)]];
      let s = trio(q, { tbl: { hl: on(t, 2) ? [0, 1] : on(t, 3) ? [0, 2, 3] : -1 }, map: { pts: CPT(t >= B(3) + 950 ? 'A' : ''), under: (t >= B(1) && t < B(3) ? grow(T0, cor, P(t, B(1), 400), C.blue, 3, '2 6') + grow(cor, PA, P(t, B(1) + 400, 400), C.blue, 3, '2 6') : '') + grow(T0, PA, P(t, 950, 600), C.orange, 4) + (t >= B(3) ? grow(T0, PC, P(t, B(3), 300), INKC) + grow(T0, PB, P(t, B(3) + 300, 300), INKC) : '') }, dist: { t: on(t, 4) && t >= B(4) + 600 ? '単位が違う' : '遠さ', rows } }, 'まっすぐの長さ');
      if (t >= 1550 && t < B(1)) s += say([m.x, TOP], '定規で測る長さ', C.orange);
      if (on(t, 1) && t >= B(1) + 850) s += say([m.x, TOP], '横の差と、縦の差', C.blue);
      if (on(t, 2)) s += say([m.x, TOP], '横 3、縦 3', C.blue) + send(t, B(2) + 400, 550, out, y, '計算した長さ', C.green, { w: E2(PA), term: 'dist' });
      if (on(t, 3)) s += send(t, B(3) + 600, 340, out, y, '計算した長さ', C.green, { w: '2 つ', term: 'dist' }) + (t >= B(3) + 950 ? say([r.x, TOP], '一番近いのは A', C.green) : '');
      if (on(t, 4)) s += send(t, B(4), 550, a, z, '使ったお金', C.red, { w: '3000 円', term: 'item' }) + (t >= B(4) + 650 ? say([r.x, TOP], '足の差が、消える', C.red) : '');
      s += concl(t, B(5), 'ユークリッド距離 ＝ 2 つの点を、まっすぐ結んだ長さ', '定規で測る長さと同じ。いちばんよく使う', 480, '単位が混ざる時は、値の幅をそろえる');
      s += reason(t, '見た目の近さと、同じになるから', '横の差と縦の差を、それぞれ二乗して足す。最後に、元の大きさに戻す');
      s += note(N3[0], 470, 296, '具体例　A まで', ['3×3 ＋ 3×3 ＝ 18', `→ 約 ${E2(PA)}`], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　一番近い客', [`A ${E2(PA)}　C ${E2(PC)}　B ${E2(PB)}`, ['→ A が一番近い', C.green]], C.green, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　単位が違う', ['足の差 3、円の差 3000', ['→ お金だけで決まる', C.red]], C.red, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 3：マンハッタン距離と Lp 距離
  const S_MAN = { kind: 'mech', short: 'マンハッタン', title: 'マンハッタン距離：縦と横の道のりを足した長さ', cam: CAM, dur: B(5) + 1500,
    aim: 'マンハッタン距離とは、項目ごとの差を、そのまま足した数',
    layout: Z3(...F3), metrics: { say: '数の並び', ans: '縦と横の道のり' },
    now: [[0, '結論：縦と横の道のりを、足した長さ', 'マンハッタン距離とは、項目ごとの差を、そのまま足した数です。碁盤の目の道を、横と縦に歩く長さと同じです。'],
      [B(1), '理由：1 つの大きな差に、振られにくいから', '差を二乗しないので、どれか 1 つの項目の差だけが、強く効くことがありません。どの差も、同じ重さで足します。'],
      [B(2), `具体例：A は 3 と 3 で、${E1(PA)}`, `A までは、横に 3、縦に 3 歩きます。足すと ${E1(PA)} です。まっすぐの ${E2(PA)} より、長くなりました。`],
      [B(3), `具体例：C は 5 と 0 で、${E1(PC)}`, `C までは、横に 5、縦に 0 で ${E1(PC)} です。まっすぐ測った時は A でしたが、今度は C が一番近い客です。`],
      [B(4), '具体例：Lp 距離は、2 つをまとめた形', 'Lp 距離とは、差を p 乗して足し、元の大きさに戻す測り方です。p が 1 ならマンハッタン、2 ならユークリッド距離です。'],
      [B(5), '結論：だから、大きな差の扱いで選ぶ', 'マンハッタン距離は、差をそのまま足した数です。1 つの大きな差を強く見たい時は、ユークリッド距離を選びます。']],
    paras: [p('<b>結論：</b><b>マンハッタン距離</b>とは、項目ごとの差を、そのまま足した数です。碁盤の目の道を歩く長さと同じで、斜めには進めません。', 0),
      p('<b>理由：</b>差を二乗しないので、1 つの項目だけが大きく違っても、答えが振られにくいからです。ユークリッド距離では、差の 5 は 25 として効きます。マンハッタン距離では、5 のままです。', B(1)),
      p(`<b>具体例：</b>A は差が 3 と 3 で ${E1(PA)}、C は 5 と 0 で ${E1(PC)} です。C は 1 つの項目だけが大きく違うので、まっすぐ測ると A より遠く、道のりでは A より近くなります。`, B(3)),
      p(`<b>具体例：</b><b>Lp 距離</b>は、差を p 乗（p 回かける）して足し、最後に元の大きさに戻します。p を大きくするほど、一番大きな差だけで決まる形に近づきます。A までは、p が 1 で ${num(lp(T0, PA, 1))}、2 で ${num(lp(T0, PA, 2))}、4 で ${num(lp(T0, PA, 4))} です。`, B(4)),
      p('<b>結論：</b>だから、1 つの大きな差を強く見たいか、どの差も同じ重さで見たいかで選びます。', B(5))],
    callout: ['試験での問われ方', '「Lp 距離で p を 1 にした物は、ユークリッド距離」は誤りです。p が 1 でマンハッタン距離、2 でユークリッド距離です。'],
    changes: [['+', '測り方を替えると、一番近い客が替わること']],
    draw: fixed((t) => { const q = D3('tbl', 'map', 'dist'); if (!q) return scene(); const [, m, r] = q, { out, y } = ends(q);
      const cor = [PA[0], T0[1]], lpOn = on(t, 4) && t >= B(4) + 100, n = t < B(4) + 300 ? 0 : t < B(4) + 600 ? 1 : t < B(4) + 900 ? 2 : 3;
      const rows = lpOn ? [1, 2, 4].map((k, i) => [`p が ${k}`, i < n ? num(lp(T0, PA, k)) : '？']) : t < B(2) + 1000 ? [['A', '？'], ['B', '？'], ['C', '？']] : t < B(3) + 950 ? [['A', E1(PA)], ['B', '？'], ['C', '？']] : [['A', E1(PA)], ['B', E1(PB)], ['C', E1(PC), GRN]];
      const way = t < B(3) || on(t, 4) ? grow(T0, cor, P(t, 950, 350), C.orange, 4) + grow(cor, PA, P(t, 1300, 350), C.orange, 4) : '';
      let s = trio(q, { tbl: { hl: on(t, 2) ? [0, 1] : on(t, 3) ? [0, 3] : -1 }, map: { pts: CPT(t >= B(3) + 950 && !on(t, 4) ? 'C' : ''), under: way + (on(t, 4) ? grow(T0, PA, P(t, B(4) + 300, 300), C.blue, 4) : '') + (on(t, 3) || t >= B(5) ? grow(T0, PC, P(t, B(3), 500), C.orange, 4) : '') }, dist: { t: lpOn ? 'A まで' : '遠さ', rows } }, lpOn ? 'A までの Lp 距離' : '縦と横の道のり');
      if (t >= 1650 && t < B(1)) s += say([m.x, TOP], '横に歩き、縦に歩く', C.orange);
      if (on(t, 1)) s += say([m.x, TOP], '二乗しない', C.orange);
      if (on(t, 2)) s += say([m.x, TOP], '横 3、縦 3', C.orange) + send(t, B(2) + 400, 550, out, y, '足した長さ', C.green, { w: `3＋3`, term: 'dist' });
      if (on(t, 3)) s += (t >= B(3) + 500 ? say([m.x, TOP], '横 5、縦 0', C.orange) : '') + send(t, B(3) + 520, 420, out, y, '足した長さ', C.green, { w: '5＋0', term: 'dist' }) + (t >= B(3) + 950 ? say([r.x, TOP], '今度は C が近い', C.green) : '');
      if (on(t, 4) && t >= B(4) + 950) s += say([r.x, TOP], 'p で、遠さが変わる', C.orange);
      s += concl(t, B(5), 'マンハッタン距離 ＝ 項目ごとの差を、そのまま足した数', '碁盤の目の道を、横と縦に歩く長さと同じ', 480, '大きな差を強く見るかどうかで、選ぶ');
      s += reason(t, '1 つの大きな差に、振られにくいから', '差を二乗しない。どの項目の差も、同じ重さで足す');
      s += note(N3[0], 470, 296, '具体例　A まで', ['横 3 ＋ 縦 3', `→ ${E1(PA)}`], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　C まで', ['横 5 ＋ 縦 0', [`→ ${E1(PC)} で、一番近い`, C.green]], C.green, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　Lp 距離', ['p が 1：マンハッタン', 'p が 2：ユークリッド'], C.orange, ap(t, B(4) + 1130, 400));
      return s; }) };

  // 4：コサイン類似度
  const S_COS = { kind: 'mech', short: 'コサイン', title: 'コサイン類似度：向きが、どれだけそろうか', cam: CAM, dur: B(5) + 1500,
    aim: 'コサイン類似度とは、2 つの数の並びの向きが、どれだけそろうか',
    layout: Z3(...F3), metrics: { say: '数の並び', ans: '向きのそろい方' },
    now: [[0, '結論：向きが、どれだけそろうかを見る', 'コサイン類似度とは、2 つの数の並びの向きが、どれだけそろうかを表す数です。1 に近いほど、似ています。'],
      [B(1), '理由：量を除いて、割合を比べたいから', 'たくさん買う客と、少し買う客でも、好みの割合が同じことがあります。向きだけを見ると、買った量の違いは消えます。'],
      [B(2), '具体例：B は、向きがぴったり同じ', `いまの客は 4 足と 2 足、B は 12 足と 6 足です。どちらも 2 対 1 なので向きが同じになり、${CS(PB)} です。`],
      [B(3), `具体例：A は ${CS(PA)}、C は ${CS(PC)}`, '距離では一番遠かった B が、今度は一番似た客です。距離と逆で、数が大きいほど似ている事に気をつけます。'],
      [B(4), '具体例：量を見たい時は、使わない', '「たくさん買う客」を探すのに使うと、合わせて 6 足の客と 18 足の客が、同じに見えます。この時は、距離で測ります。'],
      [B(5), '結論：だから、好みの割合を比べる時に使う', 'コサイン類似度は、向きのそろい方です。言葉や文を数の並びに直して、意味の近さを比べる時にも、よく使われます。']],
    paras: [p('<b>結論：</b><b>コサイン類似度</b>とは、2 つの数の並びの向きが、どれだけそろうかを表す数です。同じ向きなら 1、直角なら 0、反対向きなら −1 になります。', 0),
      p('<b>理由：</b>量の違いを除いて、割合だけを比べたい時があるからです。地図の左下の角から、2 人の点へ矢印を引きます。矢印の長さは量、向きは割合を表します。', B(1)),
      p(`<b>具体例：</b>B は（12、6）で、いまの客（4、2）のちょうど 3 倍です。割合が同じなので ${CS(PB)}。A は ${CS(PA)}、C は ${CS(PC)} です。買った数はどれも 0 以上なので、この例の値は、0 より小さくなりません。`, B(2)),
      p('<b>結論：</b>だから、好みの割合や、文の意味のように、向きに意味がある物に使います。買った量そのものを比べたい時は、距離を使います。', B(5))],
    callout: ['似た言葉との区別', '「距離」は小さいほど似ています。「類似度」は大きいほど似ています。並べ替える時に向きを間違えると、一番似ていない物が先頭に来ます。'],
    changes: [['+', '量の違う客どうしの、好みを比べる道']],
    draw: fixed((t) => { const q = D3('tbl', 'map', 'dist'); if (!q) return scene(); const [d, m, r] = q, { out, y } = ends(q), O = [0, 0];
      const rows = t < B(2) + 1000 ? [['A', '？'], ['B', '？'], ['C', '？']] : t < B(3) + 950 ? [['A', '？'], ['B', CS(PB), GRN], ['C', '？']] : [['A', CS(PA)], ['B', CS(PB), GRN], ['C', CS(PC)]];
      let s = trio(q, { tbl: { hl: on(t, 2) || (on(t, 4) && t >= B(4) + 100) ? [0, 2] : on(t, 3) ? [1, 3] : -1 }, map: { pts: CPT(t >= B(2) + 1000 ? 'B' : ''), under: (t >= B(2) ? grow(O, PB, P(t, B(2), 500), C.green, 4) : '') + grow(O, PA, t >= B(3) ? P(t, B(3), 250) : P(t, 1450, 400), INKC) + (t >= B(3) ? grow(O, PC, P(t, B(3) + 250, 250), INKC) : '') + grow(O, T0, P(t, 950, 400), C.orange, 5) }, dist: { t: '向き', rows } }, '向きのそろい方');
      if (t >= 1850 && t < B(1)) s += say([m.x, TOP], '矢印の向きを比べる', C.orange);
      if (on(t, 1)) s += say([m.x, TOP], t < B(1) + 500 ? '長さ：買った量' : '向き：好みの割合', C.orange);
      if (on(t, 2)) s += (t >= B(2) + 500 ? say([m.x, TOP], 'どちらも 2 対 1', C.green) : '') + send(t, B(2) + 520, 450, out, y, '向きのそろい方', C.green, { w: CS(PB), term: 'cos' });
      if (on(t, 3)) s += send(t, B(3) + 520, 420, out, y, '向きのそろい方', C.green, { w: '2 つ', term: 'cos' }) + (t >= B(3) + 950 ? say([r.x, TOP], '一番似た客は B', C.green) : '');
      if (on(t, 4) && t >= B(4) + 100) s += say([d.x, TOP], '6 足と、18 足', C.red) + (t >= B(4) + 600 ? say([r.x, TOP], '同じに見える', C.red) : '');
      s += concl(t, B(5), 'コサイン類似度 ＝ 2 つの数の並びの向きが、どれだけそろうか', '1 に近いほど似ている。距離とは逆', 480, '好みの割合や、文の意味を比べる時に使う', B(0) + 1200);
      s += reason(t, '量の違いを除いて、割合を比べたいから', '矢印の長さは買った量、向きは好みの割合。向きだけを見る');
      s += note(N3[0], 470, 296, '具体例　B', ['4 対 2 と、12 対 6', [`→ 同じ向きで ${CS(PB)}`, C.green]], C.green, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　A と C', [`A ${CS(PA)}　C ${CS(PC)}`, '大きいほど、似ている'], C.blue, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　向かない時', ['たくさん買う客を探す', ['→ 量の違いが消える', C.red]], C.red, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 5：マハラノビス距離
  const MU = mid(DAYS8), M_L = (d) => num(lp(MU, d, 2)), M_H = (d) => num(mahal(DAYS8, d));
  const DPT = (n, hot = '') => DAYS8.slice(0, n).map((r) => [...r, '', C.blue]).concat(hot.includes('D') ? [[...DAY_D, 'D', C.green]] : [], hot.includes('E') ? [[...DAY_E, 'E', C.red]] : []);
  const S_MAH = { kind: 'inside', short: 'マハラノビス', title: 'マハラノビス距離：ふだんの散らばり方で測る', cam: CAM, dur: B(5) + 1500,
    aim: 'マハラノビス距離とは、ふだんの散らばり方を考えに入れて測る距離',
    layout: Z3(['days', .78], ['daymap', .8], ['dist', .78]), metrics: { say: '注文と送った数', ans: 'いつもとの違い' },
    now: [[0, '結論：ふだんの散らばり方で測る', 'マハラノビス距離とは、ふだんのデータの散らばり方を考えに入れて、中心からどれだけ外れたかを測る距離です。'],
      [B(1), '理由：2 つの数が、いっしょに増えるから', '注文が多い日は、送った数も多くなります。だから、同じ長さのずれでも、いつもの向きか、めずらしい向きかで意味が違います。'],
      [B(2), '具体例：D の日は、忙しいだけ', `D の日は、注文 8、送った数 8 でした。中心からの長さは ${M_L(DAY_D)} と遠いのに、いつもの向きなので ${M_H(DAY_D)} です。`],
      [B(3), '具体例：E の日は、何かがおかしい', `E の日は、注文 7 なのに、送った数は 3 です。長さは ${M_L(DAY_E)} と近いのに、めずらしい向きなので ${M_H(DAY_E)} と出ます。`],
      [B(4), '具体例：値の大きい日を、人が調べる', `${M_H(DAY_E)} の E の日を人が調べると、4 件の送り忘れが見つかりました。長さで測ると、忙しいだけの D を先に疑うところでした。`],
      [B(5), '結論：だから、いつもと違う物を探す時に使う', 'マハラノビス距離は、ふだんの散らばり方で測ります。ふだんのデータが少ないと、散らばり方を正しくつかめません。']],
    paras: [p('<b>結論：</b><b>マハラノビス距離</b>とは、ふだんのデータの散らばり方を考えに入れて、中心からどれだけ外れたかを測る距離です。', 0),
      p('<b>理由：</b>項目どうしが、いっしょに増えたり減ったりするからです。いつもの向きへのずれは小さく、めずらしい向きへのずれは大きく数えます。項目ごとの幅の違いも、ここでそろえます。', B(1)),
      p(`<b>具体例：</b>ふだんの 8 日の中心は、注文 ${num(MU[0])}、送った数 ${num(MU[1])} です。D の日は長さ ${M_L(DAY_D)} で値は ${M_H(DAY_D)}、E の日は長さ ${M_L(DAY_E)} で値は ${M_H(DAY_E)} でした。長さでは D が遠く、マハラノビス距離では E が遠くなります。工場の機械の故障の前ぶれを探す時も、同じ考え方を使います。`, B(3)),
      p('<b>結論：</b>だから、いつもと違う物を見つけたい時に使います。ふだんの日に変な日が混ざっていると、散らばり方がずれるので、先に除きます。', B(5))],
    callout: ['似た言葉との区別', 'ユークリッド距離は、どの向きのずれも同じ重さで測ります。マハラノビス距離は、ふだんめったに動かない向きのずれを、重く測ります。'],
    changes: [['+', '「いつもと違う」を、数で見つける道']],
    draw: fixed((t) => { const q = D3('days', 'daymap', 'dist'); if (!q) return scene(); const [d, m, r] = q, a = [d.x + 50, 290], z = [m.x - 60, 290], out = [m.x + 60, 290], y = [r.x - 30, 290];
      const n = t < 950 ? 0 : Math.min(8, 1 + Math.floor((t - 950) / 80)), hot = (t >= B(2) + 450 ? 'D' : '') + (t >= B(3) + 450 ? 'E' : '');
      const cen = t >= 1600 ? `<path d="M${px(MU[0]) - 8} ${py(MU[1])}h16M${px(MU[0])} ${py(MU[1]) - 8}v16" stroke="${C.orange}" stroke-width="4" stroke-linecap="round"/>` : '';
      const band = t >= B(1) ? grow([.6, .6], [7.9, 7.9], P(t, B(1), 600), '#f3d9a8', 38) : '';
      const lines = (t >= B(2) + 450 ? grow(MU, DAY_D, P(t, B(2) + 450, 250), C.green) : '') + (t >= B(3) + 450 ? grow(MU, DAY_E, P(t, B(3) + 450, 250), C.red) : '');
      const rows = [['D', t < B(2) + 1080 ? '？' : M_H(DAY_D), GRN], ['E', t < B(3) + 1080 ? '？' : M_H(DAY_E), t < B(3) + 1080 ? INKC : RED]]; if (t < B(2) + 1080) rows[0].pop();
      let s = link(d, m, 107, 125) + link(m, r, 125, 92) + scene({ of: { days: { n: t < B(2) ? 0 : t < B(3) ? 1 : 2, hl: on(t, 2) ? 2 : on(t, 3) || on(t, 4) ? 3 : -1 }, daymap: { under: band + lines, pts: DPT(n, hot), over: cen }, dist: { t: '外れ具合', rows } } });
      s = named(s, [d, '毎日の表'], [m, '地図：横 注文・縦 送った'], [r, 'マハラノビス距離']);
      if (t >= 1600 && t < B(1)) s += say([m.x, TOP], '＋ が、ふだんの中心', C.orange);
      if (on(t, 1) && t >= B(1) + 650) s += say([m.x, TOP], '帯が、いつもの向き', C.orange);
      if (on(t, 2)) s += send(t, B(2), 440, a, z, 'D の日', C.blue, { w: '8、8', term: 'nums' }) + (t >= B(2) + 700 ? say([m.x, TOP], `長さは ${M_L(DAY_D)}`, C.green) : '') + send(t, B(2) + 720, 350, out, y, '外れ具合', C.green, { w: M_H(DAY_D), term: 'mah' });
      if (on(t, 3)) s += send(t, B(3), 440, a, z, 'E の日', C.blue, { w: '7、3', term: 'nums' }) + (t >= B(3) + 700 ? say([m.x, TOP], `長さは ${M_L(DAY_E)}`, C.red) : '') + send(t, B(3) + 720, 350, out, y, '外れ具合', C.red, { w: M_H(DAY_E), term: 'mah' });
      if (on(t, 4)) s += say([r.x, TOP], 'E を調べる', C.red) + (t >= B(4) + 550 ? say([d.x, TOP], '4 件の送り忘れ', C.red) : '');
      s += concl(t, B(5), 'マハラノビス距離 ＝ ふだんの散らばり方を考えに入れて測る距離', 'いつもの向きのずれは軽く、めずらしい向きは重く', 480, 'いつもと違う物を探す時に使う', B(0) + 1200);
      s += reason(t, '2 つの数が、いっしょに増えるから', '同じ長さのずれでも、いつもの向きか、めずらしい向きかで意味が違う');
      s += note(N3[0], 470, 296, '具体例　D の日', [`長さ ${M_L(DAY_D)} → 値は ${M_H(DAY_D)}`, '忙しいだけ'], C.green, ap(t, B(2) + 1130, 400));
      s += note(N3[1], 470, 296, '具体例　E の日', [`長さ ${M_L(DAY_E)} → 値は ${M_H(DAY_E)}`, ['いつもと違う', C.red]], C.red, ap(t, B(3) + 1130, 400));
      s += note(N3[2], 470, 296, '具体例　人が調べる', ['値の大きい日から見る', '→ 送り忘れを見つけた'], C.orange, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 6：k 近傍法
  const VK = (k) => votes(k), NEAR = ranked(NEW_K), ROWK = (k) => (k ? [['運動靴', `${VK(k).run} 人`, VK(k).ans === '運動靴' ? GRN : INKC], ['革靴', `${VK(k).lea} 人`, VK(k).ans === '革靴' ? GRN : INKC]] : [['運動靴', '？'], ['革靴', '？']]);
  const KNEW = [...NEW_K, '◆', C.orange];
  const S_KNN = { kind: 'mech', short: 'k 近傍法', title: 'k 近傍法：近い k 件の多数決で決める', cam: CAM, dur: B(5) + 1500,
    aim: 'k 近傍法とは、近い k 件の多数決で、答えを決める方法',
    layout: Z3(['kmap', .8], ['head', .97], ['vote', .78]), metrics: { say: '新しい客の数', ans: '次に買う靴' },
    now: [[0, '結論：近い k 件の、多数決で決める', 'k 近傍法とは、新しい物に近い k 件を見つけ、その多数決で答えを決める方法です。k は、見る件数です。'],
      [B(1), '理由：近い物は、答えも似やすいから', '買い方が似た客は、次に買う靴も似やすいと考えます。規則は作らず、過去の客を残しておき、聞かれた時に探します。'],
      [B(2), `具体例：k が 1 なら、${VK(1).ans}`, '一番近い 1 人が次に買ったのは、革靴でした。1 人だけを見ると、たまたま近くにいた客に、答えが振られます。'],
      [B(3), `具体例：k が 3 なら、${VK(3).ans}`, `近い 3 人に広げると、運動靴が ${VK(3).run} 人、革靴が ${VK(3).lea} 人です。多数決で、答えは運動靴に変わりました。`],
      [B(4), `具体例：k が 8 なら、いつも${VK(8).ans}`, `過去の客は 8 人なので、全員を見ることになります。革靴が ${VK(8).lea} 人なので、どんな客が来ても、答えは革靴です。`],
      [B(5), '結論：だから、k は検証データで選ぶ', 'k 近傍法は、近い k 件の多数決です。k は小さすぎても大きすぎても外れるので、検証データで比べて選びます。']],
    paras: [p('<b>結論：</b><b>k 近傍法</b>とは、新しい物に近い k 件を見つけ、その多数決で答えを決める方法です。k は、見る件数を表す数です。', 0),
      p('<b>理由：</b>近い物は、答えも似やすいからです。前もって規則を学ぶのではなく、次に買った靴が分かっている過去の客を、正解つきの見本としてそのまま残します。「この 3 人に近いから」と、わけを見せられます。', B(1)),
      p(`<b>具体例：</b>新しい客に近い順に見ると、k が 1 なら革靴、3 なら運動靴、8 なら革靴です。k が小さいと、たまたまの 1 件に振られます。大きすぎると、元から多い方の答えばかりになります。答えが 2 つの時は、k を奇数にすると同点になりません。`, B(2)),
      p('<b>結論：</b>だから、いくつかの k を試し、学ばせていない<b>検証データ</b>で一番よく当たる k を選びます。数を当てる時は、多数決の代わりに平均を使います。', B(5))],
    callout: ['似た言葉との区別', 'k 近傍法は、正解つきの見本を使って、答えを当てます。名前の似た「k-means 法」は、正解なしで、似た物をまとまりに分ける方法です。k は、まとまりの数を表します。'],
    changes: [['+', '近い物の多数決で、答えを当てる道']],
    draw: fixed((t) => { const q = D3('kmap', 'head', 'vote'); if (!q) return scene(); const [m, h, r] = q, a = [m.x + 60, 290], z = [h.x - 40, 290], out = [h.x + 40, 290], y = [r.x - 30, 290];
      const step = [[B(4), 8], [B(3), 3], [B(2), 1]].find(([b]) => t >= b), k = step ? step[1] : 0, b0 = step ? step[0] : 0, shown = t >= B(5) ? 3 : k, done = k && (t >= b0 + 1000 || t >= B(5)), prev = { 1: 0, 3: 1, 8: 3 }[k] ?? 0;
      const under = k ? NEAR.slice(0, shown).map((c, i) => grow(NEW_K, c, i < prev || t >= B(5) ? 1 : P(t, b0 + (i - prev) * (k === 8 ? 40 : 100), 200), C.orange, 3) + (i < prev || t >= B(5) || t >= b0 + (i - prev) * (k === 8 ? 40 : 100) + 200 ? `<circle cx="${px(c[0])}" cy="${py(c[1])}" r="11" fill="${C.orange}"/>` : '')).join('') : '';
      let s = link(m, h, 125, 84) + link(h, r, 84, 92) + scene({ of: { kmap: { pts: KPT(t >= 1500 ? [KNEW] : []), under }, head: { lit: k && t < B(5) && t >= b0 + 700 && t < b0 + 1000 }, vote: { t: '次に買った靴', rows: ROWK(done ? shown : t >= B(3) ? prev : 0) } } });
      s = named(s, [m, '過去の客：青 運動靴・黄 革靴'], [h, 'k 近傍法：数える頭'], [r, '多数決']);
      s += send(t, 950, 540, [30, 258], [m.x - 10, 290], '新しい客', C.orange, { w: '5、4', term: 'nums' }) + (t >= 1500 && t < B(1) ? say([m.x, TOP], '◆ が、新しい客', C.orange) : '');
      if (on(t, 1)) s += say([m.x, TOP], t < B(1) + 600 ? '似た客は、近くにいる' : '規則は、作らない', C.orange);
      if (k && t < B(5)) s += (t >= b0 + 350 ? say([m.x, TOP], k === 8 ? '近い 8 人（全員）' : `近い ${k} 人`, C.orange) : '') + send(t, b0 + 380, 320, a, z, `近い ${k} 人`, C.blue, { w: `${k} 人`, term: 'past' }) + send(t, b0 + 710, 290, out, y, '答え', C.green, { w: VK(k).ans, term: 'output' }) + (t >= b0 + 1000 ? say([r.x, TOP], `答え：${VK(k).ans}`, C.green) : '');
      s += concl(t, B(5), 'k 近傍法 ＝ 近い k 件の多数決で、答えを決める方法', 'k は、見る件数', 480, 'k は、検証データで比べて選ぶ', B(0) + 1100);
      s += reason(t, '近い物は、答えも似やすいから', '規則は作らない。過去の客を残しておき、聞かれた時に、近い客を探す');
      s += note(N3[0], 470, 296, '具体例　k が 1', ['近い 1 人は、革靴', ['→ たまたまに振られる', C.red]], C.red, ap(t, B(2) + 1130, 400));
      s += note(N3[1], 470, 296, '具体例　k が 3', [`運動靴 ${VK(3).run} 人、革靴 ${VK(3).lea} 人`, '→ 答えは運動靴'], C.green, ap(t, B(3) + 1130, 400));
      s += note(N3[2], 470, 296, '具体例　k が 8', [`運動靴 ${VK(8).run} 人、革靴 ${VK(8).lea} 人`, ['→ いつも革靴になる', C.red]], C.red, ap(t, B(4) + 1130, 400));
      return s; }) };

  // 7：速く探す
  const EX = search(NEW_T, true), AP = search(NEW_T, false), LA = TREE.left.cut, RA = TREE.right.cut, CX = TREE.cut, TNEW = [...NEW_T, '◆', C.orange];
  const cell = (x0, x1, y0, y1, c) => `<rect x="${px(x0)}" y="${py(y1)}" width="${(x1 - x0) * U}" height="${(y1 - y0) * U}" fill="${c}" opacity=".45"/>`;
  const S_FAST = { kind: 'inside', short: '速く探す', title: 'kd-tree と近似最近傍：全員と比べずに探す', cam: CAM, dur: B(5) + 1500,
    aim: 'kd-tree と近似最近傍は、全員と比べずに近い物を探す工夫',
    layout: { tree: [200, 370, .84], count: [800, 370, .84] }, metrics: { say: '新しい客の数', ans: '一番近い客' },
    now: [[0, '結論：全員と比べずに、近い物を探す', 'kd-tree とは、データを線で半分ずつに分けておき、近い区画から探すための入れ物です。測る回数を減らせます。'],
      [B(1), '理由：全員と比べると、遅いから', '客が 8 人なら 8 回、100 万人なら 100 万回も測ります。聞かれるたびに全員と比べると、答えが遅くなります。'],
      [B(2), '具体例：前もって、半分ずつに分ける', '横の真ん中で 2 つに分け、それぞれを縦の真ん中で 2 つに分けます。8 人が、2 人ずつの 4 つの区画に入りました。'],
      [B(3), `具体例：kd-tree は、${EX.n} 回で見つける`, 'まず、同じ区画の 2 人と測ります。線のすぐ向こうに、もっと近い人がいるかもしれないので、隣の 2 人とも測ります。'],
      [B(4), `具体例：近似最近傍は、${AP.n} 回で済ませる`, '近似最近傍とは、一番近い物を逃すことがあっても、速く探す方法です。同じ区画の 2 人だけを見たので、一番近い人を逃しました。'],
      [B(5), '結論：だから、速さと正しさで選ぶ', '必ず一番近い物が要るなら kd-tree、何百万件から素早く探すなら近似最近傍です。逃す割合を、先に測っておきます。']],
    paras: [p('<b>結論：</b><b>kd-tree</b> とは、データを線で半分ずつに分けておき、近い区画から探すための入れ物です。<b>近似最近傍</b>とは、一番近い物を逃すことがあっても、速く探す方法です。', 0),
      p('<b>理由：</b>聞かれるたびに全部の物と測ると、件数が増えるほど遅くなるからです。', B(1)),
      p(`<b>具体例：</b>新しい客は（8、5）です。同じ区画の 2 人では、近い方まで ${num(AP.d)} です。区画の境の線までは 0.5 しかないので、線の向こうも調べます。すると ${num(EX.d)} の人が見つかりました。左の 2 つの区画は、境の線までが 2 で、もう見つけた人より遠いので、測らなくて済みます。`, B(3)),
      p('<b>具体例：</b>近似最近傍は、隣の区画を見ないので、もっと速く終わります。文や写真を探す仕組みでは、近い物どうしを線でつないでおき、たどって探す形もよく使われます。', B(4)),
      p('<b>結論：</b>だから、件数・速さ・正しさで選びます。kd-tree は、項目が 20 くらいより多いと、隣の区画ばかり見ることになり、速くなりません。その時は、近似最近傍を試します。', B(5))],
    callout: ['試験での問われ方', '「近似最近傍は、必ず一番近い物を返す」は誤りです。速さのために、正しさを少しゆずる方法です。kd-tree は、線の向こうも確かめるので、一番近い物を返します。'],
    changes: [['+', '件数が増えても、速く近い物を探す道']],
    draw: fixed((t) => { const q = D3('tree', 'count'); if (!q) return scene(); const [m, r] = q, out = [m.x + 70, 290], y = [r.x - 30, 290], cut = t >= B(2), dim = '#d9d3c6';
      const far = cut ? ln([CX, 0], [CX, 7.5 * P(t, B(2), 400)], INKC, 2.5) + (t >= B(2) + 400 ? ln([0, LA], [CX * P(t, B(2) + 400, 300), LA], INKC, 2.5) + ln([CX, RA], [CX + (13 - CX) * P(t, B(2) + 700, 300), RA], INKC, 2.5) : '') : '';
      const same = TREE.right.lo, next = TREE.right.hi, lines = (w, b, g, c = C.orange) => w.map((e, i) => grow(NEW_T, e, P(t, b + i * g, 180), c)).join('');
      const cells = (t >= B(3) ? cell(CX, 13, 0, RA, C.yellow) : '') + (on(t, 3) && t >= B(3) + 500 || t >= B(5) ? cell(CX, 13, RA, 7.5, C.yellow) : '');
      const hits = (on(t, 0) || t < B(0) ? '' : t < B(2) ? lines(PAST, B(1), 100) : on(t, 3) || t >= B(5) ? lines(same, B(3) + 150, 150) + lines(next, B(3) + 600, 150) : on(t, 4) ? lines(same, B(4) + 150, 200) : '');
      const n0 = t < B(1) ? 0 : Math.min(8, Math.max(0, Math.floor((t - B(1)) / 100))), rows = [['全員', t < B(1) + 100 ? '？' : `${n0} 回`], ['kd-tree', t < B(3) + 1000 ? '？' : `${EX.n} 回`, t < B(3) + 1000 ? INKC : GRN], ['近似', t < B(4) + 950 ? '？' : `${AP.n} 回`, t < B(4) + 950 ? INKC : RED]];
      const best = (w, c) => pt(w[0], w[1], '', c), top = t >= B(3) + 1000 && !on(t, 4) ? best(EX.who, C.green) : on(t, 4) ? best(EX.who, t >= B(4) + 950 ? C.red : C.blue) + (t >= B(4) + 600 ? best(AP.who, C.green) : '') : '';
      let s = link(m, r, 125, 92) + scene({ of: { tree: { under: cells + far + hits, pts: [...PAST.map((e) => [e[0], e[1], '', on(t, 3) && t >= B(3) + 850 && e[0] < CX ? dim : C.blue]), ...(t >= B(0) + 50 ? [TNEW] : [])], over: top }, count: { t: '測る回数', rows } } });
      s = named(s, [m, '過去の客の地図'], [r, '測る回数']);
      if (t >= 950 && t < B(1)) s += say([m.x, TOP], '◆ に一番近い人は？', C.orange);
      if (on(t, 1) && t >= B(1) + 950) s += say([m.x, TOP], '全員と測った', C.red);
      if (on(t, 2) && t >= B(2) + 1000) s += say([m.x, TOP], '2 人ずつの 4 区画', C.orange);
      if (on(t, 3)) s += say([m.x, TOP], t < B(3) + 500 ? '同じ区画の 2 人' : t < B(3) + 1000 ? '線の向こうの 2 人' : '一番近い人（緑）', t < B(3) + 1000 ? C.orange : C.green);
      if (on(t, 4)) s += say([m.x, TOP], t < B(4) + 950 ? '同じ区画の 2 人だけ' : '赤の人を、逃した', t < B(4) + 950 ? C.orange : C.red) + send(t, B(4) + 560, 380, out, y, '見つけた人', C.green, { w: '2 回', term: 'times' });
      s += concl(t, B(5), 'kd-tree・近似最近傍 ＝ 全員と比べずに、近い物を探す工夫', '半分ずつに分けておき、近い区画から探す', 480, '速さと正しさの、どちらが要るかで選ぶ', B(0) + 1000);
      s += reason(t, '全員と比べると、遅いから', '客が 100 万人なら、聞かれるたびに 100 万回も測ることになる');
      s += note(N3[0], 470, 296, '具体例　分けておく', ['横で半分、縦で半分', '→ 2 人ずつの 4 区画'], C.blue, ap(t, B(2) + 1130, 400));
      s += note(N3[1], 470, 296, '具体例　kd-tree', ['線の向こうも確かめる', [`→ ${EX.n} 回で、正しい答え`, C.green]], C.green, ap(t, B(3) + 1130, 400));
      s += note(N3[2], 470, 296, '具体例　近似最近傍', ['同じ区画だけを見る', [`→ ${AP.n} 回。逃すことがある`, C.red]], C.red, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 8：次元の呪い
  const S_CUR = { kind: 'inside', short: '次元の呪い', title: '次元の呪い：項目が多すぎると、近さが効かない', cam: CAM, dur: B(5) + 1500,
    aim: '次元の呪いとは、項目が増えすぎて、近さで選べなくなること',
    layout: { items: [200, 370, .84], curse: [800, 370, .84] }, metrics: { say: '項目の数', ans: '近さの効き方' },
    now: [[0, '結論：項目が多すぎると、近さが効かない', '次元の呪いとは、項目の数（次元）が増えすぎて、どの物も同じくらい遠くなり、近さで選べなくなることです。'],
      [B(1), '理由：関係の無い差まで、足されるから', '天気や、来た時刻の秒まで項目に足すと、どの客とも少しずつ違います。小さな違いが積もり、全員が遠くなります。'],
      [B(2), '具体例：2 項目なら、差がはっきりする', `ばらばらに散らした 40 人で測りました。2 項目なら、一番近い人までの遠さは、一番遠い人の ${CURSE[0]}% です。`],
      [B(3), `具体例：1,000 項目では、${CURSE[3]}% になる`, `100 項目で ${CURSE[2]}%、1,000 項目で ${CURSE[3]}% です。一番近い人も、一番遠い人も、ほとんど同じ遠さになりました。`],
      [B(4), '具体例：関係のある項目だけに絞る', `好みに関わる 2 項目だけに戻すと、また ${CURSE[0]}% です。近い客と遠い客が、はっきり分かれます。`],
      [B(5), '結論：だから、足す前にわけを聞く', '次元の呪いは、項目が多すぎて近さが効かなくなることです。項目を足す前に、「好みに関わるか」を聞きます。']],
    paras: [p('<b>結論：</b><b>次元の呪い</b>とは、項目の数が増えすぎて、どの物も同じくらい遠くなり、近さで選べなくなることです。<b>次元</b>とは、ここでは項目の数のことです。', 0),
      p('<b>理由：</b>答えに関係の無い項目の差まで、全部足されるからです。項目が増えると、置ける場所も急に広がり、同じ人数では、すき間だらけになります。', B(1)),
      p(`<b>具体例：</b>頁の中で 40 人をばらばらに散らし、一番近い人までの遠さが、一番遠い人の何 % かを計算しました。2 項目で ${CURSE[0]}%、10 項目で ${CURSE[1]}%、100 項目で ${CURSE[2]}%、1,000 項目で ${CURSE[3]}% です。100% に近いほど、近い人と遠い人の区別がつきません。`, B(2)),
      p('<b>具体例：</b>これは、どの項目もばらばらな時の話です。文を数の並びに直した物は、項目が数百を超えても、意味の近い文が同じ向きに集まるように作ってあるので、近さが役に立ちます。', B(4)),
      p('<b>結論：</b>だから、項目を足す前に、答えに関わるかを聞きます。多い時は、関係のある項目を選ぶか、少ない数にまとめます。', B(5))],
    callout: ['試験での問われ方', '「項目は多いほど、必ずよく当たる」は誤りです。項目を増やすなら、見本の数も増やさないと、近い見本が見つからなくなります。'],
    changes: [['+', '項目を足す前に、わけを聞くこと']],
    draw: fixed((t) => { const q = D3('items', 'curse'); if (!q) return scene(); const [d, r] = q, a = [d.x + 60, 290], y = [r.x - 50, 290];
      const nd = t < 1500 ? 2 : t < B(2) ? 100 : t < B(3) ? 2 : t < B(3) + 350 ? 100 : t < B(4) + 300 ? 1000 : 2, n = t < B(2) + 700 ? 0 : t < B(3) + 250 ? 1 : t < B(3) + 500 ? 2 : t < B(3) + 800 ? 3 : 4;
      let s = link(d, r, 107, 107) + scene({ of: { items: { d: nd, hl: on(t, 1) ? [2, 3] : -1 }, curse: { n, hl: on(t, 2) && n ? 0 : on(t, 3) && n === 4 ? 3 : t >= B(4) + 850 && t < B(5) ? 0 : -1 } } });
      s = named(s, [d, '1 人の客の項目'], [r, '一番近い人 ÷ 一番遠い人']);
      if (t >= 1500 && t < B(1)) s += say([d.x, TOP], '項目が増えた', C.red);
      if (on(t, 1)) s += say([d.x, TOP], '好みに関係が無い', C.red) + (t >= B(1) + 600 ? say([r.x, TOP], '全員が、遠くなる', C.red) : '');
      if (on(t, 2)) s += send(t, B(2) + 100, 600, a, y, '2 項目で測る', C.blue, { w: '2 項目', term: 'item' }) + (t >= B(2) + 750 ? say([r.x, TOP], '近い人が、はっきり', C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 750, a, y, '増やして測る', C.red, { w: '1,000', term: 'item' }) + (t >= B(3) + 850 ? say([r.x, TOP], 'みんな、同じ遠さ', C.red) : '');
      if (on(t, 4)) s += (t >= B(4) + 300 ? say([d.x, TOP], '2 項目に絞った', C.green) : '') + send(t, B(4) + 320, 500, a, y, '絞って測る', C.blue, { w: '2 項目', term: 'item' }) + (t >= B(4) + 850 ? say([r.x, TOP], `${CURSE[0]}% に戻った`, C.green) : '');
      s += concl(t, B(5), '次元の呪い ＝ 項目が増えすぎて、近さで選べなくなること', '次元 ＝ ここでは、項目の数', 480, '項目を足す前に、好みに関わるかを聞く', B(0) + 1000);
      s += reason(t, '関係の無い差まで、足されるから', '小さな違いが積もって、どの客とも同じくらい遠くなる');
      s += note(N3[0], 470, 296, '具体例　2 項目', [`近い人は、遠い人の ${CURSE[0]}%`, '→ 近い客が、はっきり'], C.green, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　1,000 項目', [`近い人も、遠い人の ${CURSE[3]}%`, ['→ 区別がつかない', C.red]], C.red, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　絞る', ['好みに関わる物だけ', '→ 近さが、また効く'], C.orange, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 9：まとめ
  const MATOME = [['距離', '似ているとは、2 つの数の並びが近いこと'],
    ['ユークリッド距離とマンハッタン距離', 'まっすぐの長さと、縦横の道のり。Lp 距離の p が 2 と 1'],
    ['コサイン類似度', '向きのそろい方。量を除いて、割合を比べる'],
    ['マハラノビス距離', 'ふだんの散らばり方で測る。いつもと違う物を探す'],
    ['k 近傍法', '近い k 件の多数決。k は検証データで選ぶ'],
    ['探し方と次元の呪い', 'kd-tree と近似最近傍で速く探す。項目が多すぎると、近さが効かない']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：距離と近さ、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '目的に合う測り方を選び、近い物から答えを出す流れを言える',
    layout: { map: [126, 440, .7], daymap: [376, 440, .7], kmap: [626, 440, .7], tree: [874, 440, .7] },
    metrics: { say: '数の並び', ans: '近い物と答え' },
    now: [[0, '要点 1：距離', '似ているとは、2 つの数の並びが近いことです。何の数を並べ、どう測るかを、先に決めます。'],
      [B(1), '要点 2：2 つの長さ', 'まっすぐ測るユークリッド距離では A、縦と横に歩くマンハッタン距離では C が、一番近い客でした。'],
      [B(2), '要点 3：コサイン類似度', 'コサイン類似度は、向きのそろい方です。量を除いて割合を比べると、一番似た客は B になりました。'],
      [B(3), '要点 4：マハラノビス距離', 'マハラノビス距離は、ふだんの散らばり方で測ります。いつもと違う日を、見つけられます。'],
      [B(4), '要点 5：k 近傍法', 'k 近傍法は、近い k 件の多数決です。k は、検証データで比べて選びます。'],
      [B(5), '要点 6：探し方と、次元の呪い', '件数が多い時は、kd-tree や近似最近傍で探します。項目が多すぎると、次元の呪いで近さが効きません。']],
    paras: [p('似ているとは、数の並びが近いことです。<b>ユークリッド距離</b>はまっすぐの長さ、<b>マンハッタン距離</b>は縦横の道のり、<b>コサイン類似度</b>は向き、<b>マハラノビス距離</b>はふだんの散らばり方で測ります。', 0),
      p('<b>k 近傍法</b>は、近い k 件の多数決です。件数が多い時は、<b>kd-tree</b> や<b>近似最近傍</b>で速く探します。項目が多すぎると、<b>次元の呪い</b>で近さが効かなくなります。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '測り方の選び方を、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('map', 'daymap', 'kmap', 'tree'); if (!q) return scene(); const [a, d, k, r] = q, y = 290;
      const u1 = t < B(1) ? grow(T0, PA, P(t, 950, 500), C.orange, 4) : t < B(2) ? (t < B(1) + 500 ? ln(T0, PA, C.green, 4) : grow(T0, PC, P(t, B(1) + 500, 300), C.green, 4)) : grow([0, 0], T0, P(t, B(2), 200), C.orange, 5) + grow([0, 0], PB, P(t, B(2) + 200, 400), C.green, 3), w1 = t < B(1) ? '' : t < B(1) + 500 ? 'A' : t < B(2) ? 'C' : t < B(2) + 600 ? '' : 'B';
      const kn = t >= B(4) ? ranked(NEW_K).slice(0, 3).map((c, i) => grow(NEW_K, c, P(t, B(4) + i * 150, 200), C.orange)).join('') : '';
      const cut = t >= B(5) ? ln([CX, 0], [CX, 7.5 * P(t, B(5), 250)], INKC, 2.5) + (t >= B(5) + 250 ? ln([0, LA], [CX, LA], INKC, 2.5) + ln([CX, RA], [13, RA], INKC, 2.5) + cell(CX, 13, 0, RA, C.yellow) : '') : '';
      let s = scene({ of: { map: { pts: CPT(w1), under: u1 }, daymap: { pts: DPT(8, t >= B(3) + 400 ? 'E' : ''), under: t >= B(3) ? grow([.6, .6], [7.9, 7.9], P(t, B(3), 350), '#f3d9a8', 38) : '' }, kmap: { pts: KPT([KNEW]), under: kn }, tree: { pts: [...PAST.map((e) => [e[0], e[1], '', C.blue]), TNEW], under: cut } } });
      s = [[a, '客の地図'], [d, '毎日の地図'], [k, '近い k 件'], [r, '速く探す']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 1450 && t < B(1)) s += say([a.x, y], 'この長さが、距離', C.orange);
      if (on(t, 1)) s += say([a.x, y], t < B(1) + 800 ? 'まっすぐ：A' : '縦横：C', C.green);
      if (on(t, 2) && t >= B(2) + 620) s += say([a.x, y], '向き：B', C.green);
      if (on(t, 3) && t >= B(3) + 450) s += say([d.x, y], 'いつもと違う日', C.red);
      if (on(t, 4) && t >= B(4) + 550) s += say([k.x, y], `答え：${VK(3).ans}`, C.green);
      if (t >= B(5) + 400) s += say([r.x, y], '近い区画だけ', C.orange);
      s += note(20, 56, 304, '① 距離', ['似ているとは、', '数の並びが近いこと'], C.blue, ap(t, 1500, 400));
      s += note(348, 56, 304, '② 2 つの長さ', ['ユークリッド：まっすぐ', 'マンハッタン：縦横の道のり'], C.blue, ap(t, B(1) + 1000, 400));
      s += note(676, 56, 304, '③ コサイン類似度', ['向きのそろい方', '量を除いて、割合を比べる'], C.green, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ マハラノビス距離', ['ふだんの散らばり方で測る', 'いつもと違う物を探す'], C.red, ap(t, B(3) + 900, 400));
      s += note(348, 158, 304, '⑤ k 近傍法', ['近い k 件の多数決', 'k は検証データで選ぶ'], C.orange, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ 探し方と次元の呪い', ['kd-tree・近似で速く探す', '項目が多いと、近さが効かない'], C.orange, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_NEAR, S_EUC, S_MAN, S_COS, S_MAH, S_KNN, S_FAST, S_CUR, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：測り方と、いまの客の買った数を変えると、一番近い客がどう替わるか ----
  // 丸めた数が、一番近い客と同じに見える時と、向きが違うのに 1.00 に見える時だけ、桁を増やす。同じ列の数は、同じ桁で出す
  const show = (w, v, d = w === 3 ? 2 : 1) => (w === 3 ? v.toFixed(d) : String(Number(v.toFixed(d))));
  const digits = (w, c) => { const near = nearest(w, c), v = Object.entries(CUST).map(([k, e]) => [near.includes(k), byWay(w, c, e)]), best = v.find((x) => x[0])[1]; let d = w === 3 ? 2 : 1;
    while (d < 6 && v.some(([n, x]) => (!n && show(w, x, d) === show(w, best, d)) || (w === 3 && x < 1 - 1e-9 && Number(show(w, x, d)) === 1))) d++; return d; };
  const lab = { title: '測り方を替えて、一番近い客がどう替わるかを見る', cam: CAM, layout: {},
    intro: '測り方と、いまの客が買った数を選びます。A・B・C のうち、だれが一番近くなるかを見比べます。',
    params: [{ k: 'w', label: '測り方', min: 0, max: 3, step: 1, v: 0, unit: '', show: (v) => WAYS[v] }, { k: 'x', label: 'いまの客：運動靴', min: 1, max: 12, step: 1, v: NOW_C[0], unit: ' 足' }, { k: 'y', label: 'いまの客：革靴', min: 0, max: 7, step: 1, v: NOW_C[1], unit: ' 足' }],
    results(q) { const c = [q.x, q.y]; return [['渡す物', `（${q.x}、${q.y}）を${WAYS[q.w]}で`, 'say'], ...Object.entries(CUST).map(([k, v]) => [`${k} との${q.w === 3 ? '類似度' : '距離'}`, show(q.w, byWay(q.w, c, v), digits(q.w, c))]), ['一番近い客', nearest(q.w, c).join(' と '), 'ans']]; },
    preds: [{ q: '（4、2）の客で、測り方をマンハッタン距離に替えると、一番近い客は？', opts: ['A のまま', 'B に替わる', 'C に替わる'], ans: 2, why: 'A までは 3 と 3 で 6、C までは 5 と 0 で 5。差を二乗しないので、1 つの項目だけが違う C の方が近くなる。', tryit: '測り方を「マンハッタン距離」にする' },
      { q: '（4、2）の客で、コサイン類似度に替えると、一番似た客は？', opts: ['B に替わる', 'A のまま', 'C に替わる'], ans: 0, why: 'B は（12、6）で、割合が同じ 2 対 1。量は 3 倍でも、向きが同じなので 1.00 になる。', tryit: '測り方を「コサイン類似度」にする' }],
    draw: inked((q) => { const c = [q.x, q.y], near = nearest(q.w, c), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
      const under = q.w === 3 ? [...Object.values(CUST), c].map((e, i) => ln([0, 0], e, i === 3 ? C.orange : near.includes('ABC'[i]) ? C.green : INKC, i === 3 ? 5 : 3)).join('') : Object.entries(CUST).map(([k, e]) => { const g = near.includes(k) ? C.green : INKC; return q.w === 1 ? ln(c, [e[0], c[1]], g) + ln([e[0], c[1]], e, g) : ln(c, e, g); }).join('');
      return l2(440, 640) + thing('map', 320, y, .95, { under, pts: [[...c, '今', C.orange], ...Object.entries(CUST).map(([k, e]) => [...e, k, near.includes(k) ? C.green : C.blue])] }) + thing('dist', 740, y, .92, { t: q.w === 3 ? '類似度' : '距離', rows: Object.entries(CUST).map(([k, v]) => [k, show(q.w, byWay(q.w, c, v), digits(q.w, c)), near.includes(k) ? GRN : INKC]) }) +
        namer('map', 320, 556, '地図：横 運動靴・縦 革靴') + namer('dist', 740, 556, WAYS[q.w]) +
        note(40, 40, 440, '渡す物', [`いまの客：運動靴 ${q.x} 足、革靴 ${q.y} 足`, `測り方：${WAYS[q.w]}`], C.blue) + note(520, 40, 440, '一番近い客', [`${near.join(' と ')}`, q.w === 3 ? '数が大きいほど、似ている' : '数が小さいほど、似ている'], C.green); }) };

  // ---- やってみる：似た客を探す仕組みの測り方を決める（この頁の中だけの模擬）。最後に、会議に出せる決め書が残る ----
  const WAY_OF = { ユークリッド: 0, マンハッタン: 1, コサイン: 3 };
  const WHY_NO = { ユークリッド: 'ユークリッド距離は量の差も数えるので、割合が同じでもたくさん買う B を、遠いと見てしまう', マンハッタン: 'マンハッタン距離も量の差を足すので、割合が同じ B を、遠いと見てしまう' };
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '買う量は違っても、好みの割合が似た客を探したい。測り方を選び、次に買う靴も当てて、わけを会議に出せる決め書にして。',
    cards: ['show', 'near ユークリッド', 'near コサイン', 'choose コサイン', 'knn 1', 'knn 3', 'sheet', 'reset'], refs: [],
    tasks: [{ t: 'いまの客に似た客と、そのわけを予想してから、表を見る（show）', ok: (s) => !!s.f.show }, { t: '測り方で答えが替わるわけを予想してから、2 つ以上の測り方で探す（near 測り方）', ok: (s) => Object.keys(s.near).length >= 2 }, { t: '店長の目的に合う測り方と、そのわけを予想してから、選ぶ（choose 測り方）', ok: (s) => s.f.way === 'コサイン' }, { t: 'k を替えると答えがどうなるかと、そのわけを予想してから、2 つ以上の k で試す（knn 数）', ok: (s) => Object.keys(s.k).length >= 2 }, { t: '会議で聞かれる事と、そのわけを予想してから、決め書を出す（sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で表を見て、near で似た客を探す', k: 'd' }], hist: [], f: {}, near: {}, k: {} }),
    metrics: (s) => ({ say: '客の買った数', ans: s && s.f ? (s.f.sheet ? '決め書ができた' : s.f.way ? `${s.f.way}に決めた` : '測り方を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      if (c === 'show') { s.f.show = true; return { out: [o('客　運動靴　革靴', 'h'), ...PEOPLE.map((r) => o(r.join('　'))), o('# 「今」が、いま来た客。A は中くらい、B はたくさん買う客、C は運動靴ばかりの客。次は near コサイン など', 'd')] }; }
      m = /^near (\S+?)(距離|類似度)?$/.exec(c);
      if (m) { const w = m[1]; if (!(w in WAY_OF)) return { out: [o('測り方は、ユークリッド・マンハッタン・コサイン のどれか。例：near コサイン', 'e')] };
        const i = WAY_OF[w], n = nearest(i, NOW_C)[0]; s.near[w] = n; const left = Object.keys(WAY_OF).filter((k) => !(k in s.near));
        return { out: [o(`${WAYS[i]}：${Object.entries(CUST).map(([k, v]) => `${k} ${show(i, byWay(i, NOW_C, v))}`).join('　')}`), o(`結果：一番${i === 3 ? '似た' : '近い'}客は ${n}`, 'h'), o(`理由：${{ 0: 'まっすぐ測ると、2 つの差が 3 ずつの A が一番短い', 1: '差をそのまま足すと、1 つの項目だけが違う C が一番小さい', 3: '4 対 2 と 12 対 6 は、同じ 2 対 1。量が違っても、向きが同じ' }[i]}`), o(left.length ? `# まだの測り方：${left.join('・')}` : '# 3 つとも試した。目的に合う物を choose で選ぶ', 'd')] }; }
      if (/^near/.test(c)) return { out: [o('near 測り方。例：near ユークリッド', 'e')] };
      m = /^choose (\S+?)(距離|類似度)?$/.exec(c);
      if (m) { const w = m[1]; if (!(w in WAY_OF)) return { out: [o('測り方は、ユークリッド・マンハッタン・コサイン のどれか。例：choose コサイン', 'e')] };
        if (Object.keys(s.near).length < 2) return { out: [o('まだ選べない。near で、2 つ以上の測り方を比べてから選ぶ', 'e')] };
        if (w !== 'コサイン') return { out: [o(`違う。${WAYS[WAY_OF[w]]}は、店長の目的に合わない`, 'e'), o(`理由：${WHY_NO[w]}`, 'h'), o('# 次の一手：店長の頼みは「量は違っても、割合が似た客」。向きだけを見る測り方を選ぶ', 'd')] };
        s.f.way = w; return { out: [o('正しい：コサイン類似度に決めた', 'h'), o('理由：買う量を除いて、好みの割合だけを比べられる'), o('# 次は knn 1 と knn 3 で、次に買う靴を当てる', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 測り方。例：choose コサイン', 'e')] };
      m = /^knn (\d+)$/.exec(c);
      if (m) { const k = Number(m[1]); if (k < 1 || k > 8) return { out: [o(`違う。過去の客は 8 人なので、k は 1〜8 にする（いまは ${k}）`, 'e')] }; const v = votes(k), tie = v.run === v.lea; s.k[k] = tie ? '同点' : v.ans;
        return { out: [o(`新しい客（5、4）に近い ${k} 人：運動靴 ${v.run} 人、革靴 ${v.lea} 人`), o(tie ? '結果：同点で決められない。k を奇数にする' : `結果：次に買うのは、${v.ans}`, 'h'), o(`理由：${k === 1 ? '1 人だけなので、たまたまの客に振られやすい' : k >= 7 ? 'ほとんど全員を見るので、元から多い革靴になる' : tie ? '答えが 2 つの時、偶数だと半分ずつに割れることがある' : '近い人の多数決で決めた'}`), o('# ここの近さは、買った量も効くユークリッド距離。別の k も試して、答えが替わる所を見る', 'd')] }; }
      if (/^knn/.test(c)) return { out: [o('knn 見る人数。例：knn 3', 'e')] };
      if (c === 'sheet') { if (!s.f.way) return { out: [o('まだ出せない。先に choose で、測り方を選ぶ', 'e')] }; if (Object.keys(s.k).length < 2) return { out: [o('まだ出せない。先に knn で、2 つ以上の k を試す', 'e')] }; s.f.sheet = true;
        return { out: [o('似た客を探す仕組みの決め書（会議に、そのまま出せる形）', 'h'), o('目的：買う量は違っても、好みの割合が似た客を見つけ、靴をすすめる'), o('並べる数：運動靴と革靴の買った数。好みに関係の無い項目は、足さない'), o('測り方：コサイン類似度。わけは、量を除いて割合だけを比べるため'), o('次に買う靴：近い k 件の多数決。量も手がかりなので、ここはユークリッド距離。単位の違う項目を足す時は、値の幅をそろえる'), o(`k の決め方：試した k は ${Object.keys(s.k).join('・')}。検証データで比べて、よく当たる k にする`), o('探し方：客が少ないうちは全員と比べる。遅くなったら、kd-tree か近似最近傍を試す'), o('確かめ方：すすめた靴が売れた割合を、今までのすすめ方と比べる'), o('決める人：測り方は店長、毎月の見直しは売り場の担当者'), o('# 人数や担当は例。自分の会社の数に書き替えて使う', 'd'), o('結果：測り方と、そのわけを、だれにでも説明できる決め書になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, near: {}, k: {} }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ near 測り方 ／ choose 測り方 ／ knn 数 ／ sheet ／ reset。例：near コサイン')] };
      return { out: [o('使えるのは show・near・choose・knn・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const g = Object.entries(s.near), ks = Object.entries(s.k), hot = g.map((e) => e[1]).join('');
      return thing('tbl', 140, 400, .8, {}) + thing('map', 410, 400, .82, { pts: CPT(hot) }) + thing('dist', 680, 400, .8, { t: '近い客', rows: Object.keys(WAY_OF).map((w, i) => [['まっすぐ', '縦と横', '向き'][i], s.near[w] || '？', s.near[w] ? GRN : INKC]) }) +
        namer('tbl', 140, 482, '客の表') + namer('map', 410, 482, '地図：横 運動靴・縦 革靴') + namer('dist', 680, 482, '測り方ごとの答え') +
        note(24, 40, 772, '店長の頼み', ['買う量は違っても、好みの割合が似た客を探したい'], C.teal) +
        note(20, 506, 780, '決まった事', [[s.f.way ? `測り方：${WAYS[WAY_OF[s.f.way]]}` : '測り方：まだ', ks.length ? `k ごとの答え：${ks.map(([k, v]) => `k ${k} ${v}`).join('、')}` : 'k：まだ'].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '「似ている」を計算できる形にする時、最初にする事は？', opts: ['比べる物を、数の並びで表す', '一番高いコンピュータを買う', '似ている物の名前を暗記させる'], ans: 0, why: '数の並びにすると、引き算で離れ方を計算できる。どの数を並べるかは、人が決める。' },
    { k: 'pick', q: '（1、2）と（4、6）のユークリッド距離は？', opts: ['7', '5', '25'], ans: 1, why: '差は 3 と 4。二乗して足すと 9＋16＝25。その平方根（2 回かけると 25 になる数）で 5。7 は、差をそのまま足したマンハッタン距離。' },
    { k: 'pick', q: '（1、2）と（4、6）を、Lp 距離の p を 1 にして測ると？', opts: ['5', '12', '7'], ans: 2, why: 'p が 1 の Lp 距離は、マンハッタン距離のこと。差の 3 と 4 を、そのまま足して 7。5 は、p が 2 のユークリッド距離。' },
    { k: 'pick', q: '買う量は違っても、好みの割合が似た客を探したい。合う測り方は？', opts: ['ユークリッド距離', 'マンハッタン距離', 'コサイン類似度'], ans: 2, why: 'コサイン類似度は、向きのそろい方を見る。量の違いが消えて、割合だけを比べられる。' },
    { k: 'pick', q: '注文が多い日は、送った数も多い店がある。マハラノビス距離で「いつもと違う」と出やすい日は？', opts: ['注文も、送った数も多い日', '注文は多いのに、送った数が少ない日', '注文も、送った数も少ない日'], ans: 1, why: '2 つの数が、いつもはいっしょに増える。その向きから外れた日が、大きい値になる。' },
    { k: 'pick', q: 'k 近傍法で、k を過去の客の全員にした。何が起きる？', opts: ['どの客にも、元から多い方の答えを返す', '一番よく当たるようになる', '1 人のたまたまに、答えが振られる'], ans: 0, why: '全員を見ると、多数決はいつも同じ。k が小さすぎる時は、たまたまの 1 人に振られる。' },
    { k: 'order', q: '似た客を探す仕組みを、買った数と、使ったお金から作る。順に並べる', items: ['目的を決め、並べる項目を選ぶ', '目的に合う測り方を選ぶ', '単位が混ざっていたら、値の幅をそろえる', '近い k 件で答えを出し、検証データで k を選ぶ', '遅い時は、近似最近傍で速くする'], shuffled: ['単位が混ざっていたら、値の幅をそろえる', '遅い時は、近似最近傍で速くする', '目的を決め、並べる項目を選ぶ', '近い k 件で答えを出し、検証データで k を選ぶ', '目的に合う測り方を選ぶ'], why: '正しい順は、目的と項目 → 測り方 → 幅をそろえる → k → 速くする。足数と円は単位が違うので、測る前にそろえる。目的が無いと、項目も測り方も選べない。' },
    { k: 'pick', q: '項目は 2 つ。全員とは比べずに、必ず一番近い客を見つけたい。合う探し方は？', opts: ['近似最近傍', 'kd-tree', '近い客を、勘で選ぶ'], ans: 1, why: 'kd-tree は、線の向こうも確かめるので逃さない。近似最近傍は、正しさを少しゆずって速くする方法なので、一番近い客を逃すことがある。' },
    { k: 'pick', q: '「次元の呪い」に当たる物は？', opts: ['客の数が増えて、探すのが遅くなる', '単位が違って、大きい数だけで決まる', '項目を 1,000 個に増やしたら、どの客も同じくらい遠くなった'], ans: 2, why: '次元は、ここでは項目の数。関係の無い差が積もると、近い客と遠い客の区別がつかなくなる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「似ているの測り方」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['似ているを測る物差しは、目的で選びます', 'なぜなら、測り方を替えると、一番似た物が替わるからです', '例えば靴の店です。まっすぐ測ると A さん、好みの割合で測ると、3 倍買う B さんが一番似た客になりました', 'だから、似た物を探す仕組みを作る前に、量と割合のどちらを見たいかを決めてください'], shuffled: ['なぜなら、測り方を替えると、一番似た物が替わるからです', 'だから、似た物を探す仕組みを作る前に、量と割合のどちらを見たいかを決めてください', '似ているを測る物差しは、目的で選びます', '例えば靴の店です。まっすぐ測ると A さん、好みの割合で測ると、3 倍買う B さんが一番似た客になりました'], why: '正しい順は、目的で選ぶ → 答えが替わるから → 靴の店の例 → だから先に決める。最後に、聞き手が決める事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「客の情報を 1,000 項目集めた。全部使えば、もっと似た客が見つかるのでは」。一番よい答えは？', opts: ['はい。項目は多いほど、必ず正しくなるからです。集めた物を全部入れて、来月から使い始めましょう。足りなければ、さらに集めます', 'いいえ。関係の無い差が積もると、どの客も同じくらい遠くなるからです。好みに関わる項目に絞り、当たり方を比べてから増やしましょう', 'いいえ。項目は 2 つまでと決まっているからです。残りの項目は捨てて、これからも増やさないことにしましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。次元の呪いを、「どの客も同じくらい遠くなる」と言いかえると伝わる。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「AI は、なぜこの靴をすすめたの」。k 近傍法の仕組みで、一番よい答えは？', opts: ['買い方が近い 3 人のうち 2 人が、次に運動靴を買ったからです。その 3 人の買った数も、画面で見られます。合わない時は教えてください', 'AI が決めた事なので、わけはだれにも分かりません。気にせずに、そのまますすめてください', '運動靴が一番高く売れるからです。似た客がいるかどうかは、関係がありません'], ans: 0, why: 'k 近傍法は、答えのもとになった近い客を見せられる。わけを言えると、現場の人が間違いに気づける。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { tbl: '客の表', map: '客の地図', dist: '遠さ', days: '毎日の表', daymap: '毎日の地図', kmap: '過去の客', head: 'k 近傍法', vote: '多数決', tree: '過去の客の地図', count: '測る回数', items: '1 人の客の項目', curse: '近い人 ÷ 遠い人' };
  const T3 = ['tbl', 'map', 'dist'], ALL = ['map', 'daymap', 'kmap', 'tree'], K3 = ['kmap', 'head', 'vote'], q3 = { rows: [['A', '？'], ['B', '？'], ['C', '？']] };
  const PLAIN = { map: { pts: CPT() }, dist: q3, days: { n: 0 }, daymap: { pts: DPT(8) }, kmap: { pts: KPT([KNEW]) }, vote: { t: '次に買った靴', rows: ROWK(0) }, tree: { pts: [...PAST.map((e) => [e[0], e[1], '', C.blue]), TNEW] }, count: { t: '測る回数', rows: [['全員', '？'], ['kd-tree', '？'], ['近似', '？']] }, items: { d: 1000 }, curse: { n: 0 } };
  const Q_FIG = [[1, T3], [2, T3], [3, T3], [4, T3, (a) => ({ dist: a ? { t: '向き', rows: [['A', CS(PA)], ['B', CS(PB), GRN], ['C', CS(PC)]] } : q3 })], [5, ['days', 'daymap'], (a) => ({ daymap: { pts: DPT(8, a ? 'E' : '') } })], [6, K3, (a) => ({ vote: { t: '次に買った靴', rows: ROWK(a ? 8 : 0) } })], [9, ALL], [7, ['tree', 'count']], [8, ['items', 'curse'], (a) => ({ curse: { n: a ? 4 : 0 } })], [9, ALL], [8, ['items', 'curse']], [6, K3, (a) => ({ vote: { t: '次に買った靴', rows: ROWK(a ? 3 : 0) } })]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], n = ids.length, xs = n === 4 ? [128, 376, 624, 872] : n === 3 ? [180, 500, 820] : [310, 690], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, id === 'head' ? .92 : n === 4 ? .7 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '距離と近さ', [no === 9 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    distance: { t: '距離', m: ['距離'], d: '2 つの物の数の並びが、どれだけ離れているかを表す数。小さいほど似ている。' },
    nums: { t: '数の並び', m: ['数の並び'], d: '1 つの物を表す、いくつかの数の列。この回では、買った靴の数。' },
    map: { t: '客の地図', m: [], d: '横を運動靴、縦を革靴の買った数にして、客を点で置いた図。' },
    item: { t: '項目', m: ['項目'], d: '計算に入れる欄の 1 つ 1 つ。この回では「運動靴を買った数」など。' },
    dist: { t: '遠さの板', m: [], d: 'いまの客から、A・B・C までを測った結果。' },
    euc: { t: 'ユークリッド距離', m: ['ユークリッド距離'], d: '2 つの点をまっすぐ結んだ長さ。差を二乗して足し、平方根（2 回かけると元の数になる数）にする。' },
    man: { t: 'マンハッタン距離', m: ['マンハッタン距離'], d: '項目ごとの差を、そのまま足した数。縦と横の道のり。' },
    lp: { t: 'Lp 距離', m: ['Lp 距離'], d: '差を p 乗して足し、元の大きさに戻す測り方。p が 1 と 2 の時に、よく使う名前がある。' },
    cos: { t: 'コサイン類似度', m: ['コサイン類似度'], d: '2 つの数の並びの向きが、どれだけそろうかを表す数。1 に近いほど似ている。' },
    mah: { t: 'マハラノビス距離', m: ['マハラノビス距離'], d: 'ふだんの散らばり方を考えに入れて、中心からの外れ方を測る距離。' },
    usual: { t: 'ふだんの日', m: [], d: '変わった事の無かった 8 日。注文の数と、送った数が、いっしょに増える。' },
    knn: { t: 'k 近傍法', m: ['k 近傍法'], d: '近い k 件の多数決で、答えを決める方法。k は、見る件数。' },
    past: { t: '過去の客', m: ['過去の客'], d: '買った数と、次に買った靴が分かっている 8 人。正解つきの見本になる。' },
    vote: { t: '多数決', m: ['多数決'], d: '人数の多い方の答えに決めること。' },
    valid: { t: '検証データ', m: ['検証データ'], d: '学ばせていない、選ぶために使うデータ。第 23 回で見た。' },
    kd: { t: 'kd-tree', m: ['kd-tree'], d: 'データを線で半分ずつに分けておき、近い区画から探すための入れ物。' },
    ann: { t: '近似最近傍', m: ['近似最近傍'], d: '一番近い物を逃すことがあっても、速く探す方法。' },
    times: { t: '測る回数', m: [], d: '答えを出すまでに、客との遠さを計算した回数。少ないほど速い。' },
    curse: { t: '次元の呪い', m: ['次元の呪い'], d: '項目が増えすぎて、どの物も同じくらい遠くなり、近さで選べなくなること。' },
    kmeans: { t: 'k-means 法', m: ['k-means 法'], d: '正解なしで、似た物を k 個のまとまりに分ける方法。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-063', tab: '距離と近さ', color: C.orange,
    kick: 'AI・機械学習 ・ 第 24 回 ／ 全 251 回', title: '距離と近さ',
    goal: '目的に合う測り方を選び、似た物を探す仕組みの決め書を、会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['客の数', C.blue], ['いまの客・測る所', C.orange], ['答え・近い物', C.green], ['革靴を買った客', C.yellow], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { now: NOW_C, cust: CUST, lp, cos, nearest, days: DAYS8, dayD: DAY_D, dayE: DAY_E, mid, mahal, votes, search, newT: NEW_T, past: PAST, dims: DIMS, curse: CURSE }, // 頁の中の計算（ai-063.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '似ているとは、数の並びが近いこと。測り方（まっすぐ・道のり・向き・散らばり方）は、目的で選ぶ' });
})();
