// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-092：文を分けて数える（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：言語処理の教科書（語と形態素・n-gram・係り受け・情報検索）、機械学習の道具の手引き（数え方と TF-IDF）。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-010.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-092.test.ts が確かめる） ----
  // 靴の店の口コミ 10 件。t：元の文、k：分けて、元の形にそろえた語（「の」「が」「た」のような、つなぎの語は除いた）
  const DOCS = [['靴の底がはがれた。黒い靴です', '靴 底 はがれる 黒い 靴'], ['黒い靴を買った', '黒い 靴 買う'], ['靴が軽い', '靴 軽い'], ['靴の底が厚い', '靴 底 厚い'], ['黒い靴が届いた', '黒い 靴 届く'], ['靴が早く届いた', '靴 早い 届く'], ['軽い靴が好き', '軽い 靴 好き'], ['靴が写真と違う', '靴 写真 違う'], ['黒い靴を父に贈った', '黒い 靴 父 贈る'], ['黒い靴が好き', '黒い 靴 好き']].map(([t, k]) => ({ t, k: k.split(' ') }));
  const LIST = ['靴', '底', 'はがれる', '黒い']; // 語の一覧（数える 4 語）
  const tf = (w, d) => DOCS[d].k.filter((x) => x === w).length, df = (w) => DOCS.filter((d) => d.k.includes(w)).length, total = (w) => DOCS.reduce((s, d, i) => s + tf(w, i), 0);
  const lg = (n, d) => Math.log10(n / d), idf = (w) => lg(DOCS.length, df(w)), tfidf = (w, d) => tf(w, d) * idf(w); // IDF ＝ log10（全部の件数 ÷ その語が出る件数）
  const search = (q) => DOCS.map((_, d) => ({ d, s: q.reduce((s, w) => s + (df(w) ? tfidf(w, d) : 0), 0) })).sort((a, b) => b.s - a.s || a.d - b.d);
  const hot = (w) => LIST.map((x) => (x === w ? 1 : 0)), bow = (d) => LIST.map((w) => tf(w, d));
  const grams = (ws, n) => ws.slice(0, Math.max(0, ws.length - n + 1)).map((_, i) => ws.slice(i, i + n));
  const f2 = (v) => v.toFixed(2), W1 = LIST.map((w) => tf(w, 0)), I1 = LIST.map(idf), S1 = LIST.map((w) => tfidf(w, 0));
  const SHOE = ['靴', 'の', '底', 'が', 'はがれ', 'た'], PRICE = ['値段', 'も', '高く', 'ない'], G2 = grams(PRICE, 2), G3 = grams(PRICE, 3), FIND = search(['底', 'はがれる']);

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    doc: { k: 'doc', c: C.blue, term: 'doc' },
    head: { k: 'head', c: C.orange, term: 'tool' },
    cnt: { k: 'tbl', c: C.green, term: 'cnt' },
    mor: { k: 'tbl', c: C.green, term: 'mor' },
    dep: { k: 'dep', c: C.green, term: 'dep' },
    uni: { k: 'tbl', c: C.green, term: 'uni' },
    big: { k: 'tbl', c: C.green, term: 'ngram' },
    list: { k: 'tbl', c: C.blue, term: 'list' },
    vec: { k: 'tbl', c: C.green, term: 'vec' },
    bow: { k: 'tbl', c: C.green, term: 'bow' },
    tf: { k: 'tbl', c: C.blue, term: 'tf' },
    idf: { k: 'tbl', c: C.blue, term: 'idf' },
    pt: { k: 'tbl', c: C.green, term: 'tfidf' },
    staff: { k: 'person', c: C.teal, term: 'staff' },
    rank: { k: 'tbl', c: C.green, term: 'rank' }
  };
  const at = (id) => { const q = scnPos(id); return q && q.op > .01 ? { ...OB[id], ...q, id } : null; };

  // ---- 物を描く（o.bare：自分の台を描かない） ----
  const base = (ob, w, d, o) => (o.bare ? '' : padR(ob.x, ob.y, w * ob.s, d * ob.s, C.gray, { f: 7, r: 26 * ob.s, id: ob.id }));
  function drawPerson(ob, oo = {}) { const { x, y, s } = ob, c = ob.c || C.teal; const L = localProj(x, y, s); const o = { shadow: false }, skin = '#f0c8a0';
    const hy = y - 116 * s, r = 23 * s;
    return base(ob, 120, 120, oo) +
      rprism(rrectPts(-19, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + rprism(rrectPts(3, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + // 脚
      rprism(rrectPts(-35, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + rprism(rrectPts(-22, -12, 44, 24, 10), 32, 58, c, { topPct: 26, ...o }, L) + rprism(rrectPts(22, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + // 腕と胴
      `<circle cx="${x}" cy="${hy}" r="${r}" fill="${skin}" stroke="${INKC}" stroke-width="${1.5 * s}"/>` +
      `<path d="M${x - r} ${hy + r * .1}C${x - r * 1.15} ${hy - r * 1.35} ${x + r * 1.15} ${hy - r * 1.35} ${x + r} ${hy + r * .1}C${x + r * .7} ${hy - r * .45} ${x + r * .1} ${hy - r * .3} ${x - r * .3} ${hy - r * .55}C${x - r * .55} ${hy - r * .3} ${x - r * .8} ${hy - r * .2} ${x - r} ${hy + r * .1}Z" fill="#4b3a2f" stroke="${INKC}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>` +
      `<circle cx="${x - r * .3}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><circle cx="${x + r * .42}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><path d="M${x - r * .15} ${hy + r * .5}q${r * .22} ${r * .2} ${r * .45} 0" fill="none" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linecap="round"/>`; }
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
  const RED = '#c0392b', GRN = '#1f7a4d';
  // 文の板：o.rows＝[[語, …], …]。o.gap：語の間の開き（0〜1）、o.lit＝{ '行-語の番号': 色 }：光らせる語、o.box：語を枠で囲む、o.win＝[はじめ, 数]：1 行目に、動く枠
  const drawDoc = (ob, o = {}) => { BS = ob.s; const g = 5 * (o.gap || 0), rows = o.rows || [SHOE], n1 = rows[0].join('').length, z = Math.max(20, 17 / BS, rows.length > 1 ? 0 : Math.min(28, (214 - 5 * Math.max(1, o.gap || 0) * (rows[0].length - 1)) / n1)), y0 = rows.length > 2 ? 40 : rows.length > 1 ? 55 : 80; let s = '';
    rows.forEach((r, i) => { const len = r.reduce((n, w) => n + w.length * z, 0) + g * (r.length - 1), y = y0 + i * 40; let x = Math.max(6, (236 - len) / 2); const xs = [];
      r.forEach((w, j) => { const ww = w.length * z, c = (o.lit || {})[`${i}-${j}`]; xs.push([x, x + ww]); s += (c || (o.box && g > 1) ? `<rect x="${x - 1.5}" y="${y - z}" width="${ww + 3}" height="${z * 1.35}" rx="4" fill="${c || C.blue}" opacity="${c ? .55 : .18}"/>` : '') + tx(x, y, w, { z }); x += ww + g; });
      if (i === 0 && o.win) { const [a, n] = o.win, at2 = (v, e) => { const k = Math.min(Math.floor(v), xs.length - 1), m = Math.min(k + 1, xs.length - 1); return xs[k][e] + (xs[m][e] - xs[k][e]) * (v - k); }; s += `<rect x="${at2(a, 0) - 3}" y="${y - z - 4}" width="${at2(a + n - 1, 1) - at2(a, 0) + 6}" height="${z * 1.35 + 8}" rx="6" fill="none" stroke="${C.orange}" stroke-width="4"/>`; } });
    return drawBoard(ob, 236, 142, s, { ...o, c: C.blue }); };
  // 字の表：o.cols＝[[見出し, 真ん中の x], …]、o.rows＝[[字, …], …]、o.w：板の幅
  const drawT = (ob, o = {}) => drawTbl(ob, o.w || 200, o.cols || [['語', 100]], o.rows || [], { ...o, c: ob.c });
  // つながりの板：o.ws＝語、o.arcs＝[[かかる語, 受ける語, 伸びた割合, 色], …]
  const drawDep = (ob, o = {}) => { BS = ob.s; const z = Math.max(20, 17 / BS), ws = o.ws || [], len = ws.reduce((n, w) => n + w.length * z, 0), g = ws.length > 1 ? Math.min(26, (204 - len) / (ws.length - 1)) : 0; let x = (236 - len - g * (ws.length - 1)) / 2; const cx = ws.map((w) => { const c = x + w.length * z / 2; x += w.length * z + g; return c; });
    return drawBoard(ob, 236, 142, ws.map((w, i) => `<rect x="${cx[i] - w.length * z / 2 - 3}" y="92" width="${w.length * z + 6}" height="32" rx="5" fill="${(o.lit || []).includes(i) ? C.yellow : C.blue}" opacity="${(o.lit || []).includes(i) ? .6 : .2}"/>` + tx(cx[i], 115, w, { a: 'middle', z })).join('') +
      (o.arcs || []).map(([a, b, k, c]) => { if (k <= 0) return ''; const x1 = cx[a], x2 = cx[b] - 5 * (b - a > 1 ? 1 : 2), h = b - a > 1 ? 16 : 46, len2 = 260; return `<path d="M${x1} 90C${x1} ${h} ${x2} ${h} ${x2} 82" fill="none" stroke="${c || C.green}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${len2 * k} ${len2}"/>` + (k >= 1 ? `<path d="M${x2 - 7} 78h14l-7 12Z" fill="${c || C.green}" ${SK}/>` : ''); }).join(''), { ...o, c: C.green }); };
  const DRAW = { doc: drawDoc, person: drawPerson, head: drawHead, tbl: drawT, dep: drawDep };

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

  // 1：分けて数える
  const TOP3 = ['靴', '黒い', '底'].map((w) => [w, `${total(w)} 回`]), CC = [['語', 58], ['合計', 156]];
  const S_IN = { kind: 'intro', short: '分けて数える', title: '言葉を扱う最初の一歩：語に分けて、数える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '文を語に分けて数えると、コンピュータが計算できる形になる',
    layout: Z3(['doc', .8], ['head', .97], ['cnt', .8]), metrics: { say: '客の口コミ', ans: '語ごとの回数' },
    now: [[0, '結論：まず、語に分けて数える', '文を扱う最初の一歩は、語に分けて数えることです。学び終えると、大量の口コミから大事な語を選ぶ仕組みを、提案できます。'],
      [B(1), '理由：文のままでは、計算できないから', 'コンピュータには、「靴の底がはがれた」は 8 つの字の並びです。どこまでが 1 語かも、何の話かも分かりません。'],
      [B(2), '具体例：文を 6 つの語に分ける', '「靴・の・底・が・はがれ・た」と分けました。語という、数えられる単位になります。'],
      [B(3), '具体例：10 件の口コミを数える', `同じように 10 件を分けて数えました。「靴」が ${total('靴')} 回、「黒い」が ${total('黒い')} 回、「底」が ${total('底')} 回です。`],
      [B(4), '具体例：多い語が、大事とは限らない', '一番多い「靴」は、靴の店なら当たり前です。回数だけを見ても、客が何に困ったかは見つかりません。'],
      [B(5), '結論：だから、分け方と数え方を選ぶ', '分け方、数え方、点の付け方、探し方の順に見ます。どれを選ぶかで、見つかる物が変わります。']],
    paras: [p('<b>結論：</b>言葉を扱う最初の一歩とは、文を<b>語</b>に分け、数に直すことです。この回を終えると、口コミや問い合わせから大事な語を選ぶ仕組みを説明し、決め書にして会議に出せます。学ぶ時や使う時に入れるのが<b>渡す物</b>、答えとして出るのが<b>出てくる物</b>です。', 0),
      p('<b>理由：</b>コンピュータの中では、字は 1 つずつの番号です。番号を足しても、文の意味にはなりません。語に分けて、どの語が何回出たかに直すと、比べる・並べるという計算ができます。', B(1)),
      p('<b>具体例：</b>この回の口コミは、靴の店に届いた 10 件です（この頁のための作り物）。「の」「が」「た」のような、つなぎの語は、何の話かを表さないので、数える時は除きました。よく行う準備の 1 つです。', B(3)),
      p('<b>結論：</b>回数の多い語は、「よくある話」です。困り事のような大事な話は、少ない語の方に隠れることがあります。それを見つける点の付け方を、ステップ 7 で見ます。', B(5))],
    callout: ['間違えやすい所', '「一番多く出る語が、一番大事な語」は誤りです。どの文にも出る語は、文どうしを見分ける役に立ちません。'],
    changes: [['+', '文を、数えられる形に直す見方']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'cnt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const g = t < B(2) ? 0 : t < B(3) ? P(t, B(2) + 100, 700) : 1, n = t < B(3) ? 0 : stepN(t, B(3) + 450, 3, 200), run1 = on(t, 1) ? stepN(t, B(1), 8, 120) - 1 : -1;
      const rows1 = on(t, 1) ? [[...'靴の底がはがれた']] : [SHOE];
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 112) + scene({ of: { doc: { rows: rows1, gap: g, box: t >= B(2), lit: run1 >= 0 && t < B(1) + 1000 ? { [`0-${run1}`]: C.yellow } : t >= B(4) ? { '0-0': C.yellow } : {} }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || on(t, 3) }, cnt: { w: 214, cols: CC, rows: upto(t >= B(4) ? 3 : n, TOP3), hl: on(t, 4) ? 0 : -1 } } }), [d, '客の口コミ'], [m, '分けて数える道具'], [r, '語ごとの回数']);
      s += send(t, 950, 420, a, z, '口コミ', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '語と回数', C.green, { w: '数', term: 'cnt' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 1000 ? '字を 1 つずつ見る' : 'どこまでが 1 語？', C.red);
      if (on(t, 2) && t >= B(2) + 800) s += say([d.x, TOP], '6 つの語に分けた', C.green);
      if (on(t, 3)) s += send(t, B(3), 420, out, y, '10 件の口コミ', C.green, { w: '数', term: 'cnt' }) + (t >= B(3) + 1000 ? say([r.x, TOP], `靴が ${total('靴')} 回`, C.green) : '');
      if (on(t, 4) && t >= B(4) + 300) s += say([r.x, TOP], '靴の店なら、当たり前', C.red);
      s += cl(t, '言葉を扱う最初の一歩 ＝ 語に分けて、数える', '数に直すと、比べる・並べる・探すができる', '多い語が、大事な語とは限らない');
      s += reason(t, '文のままでは、計算できないから', 'コンピュータには字の並びに見える。どこまでが 1 語かも、何の話かも分からない');
      s += eg(t, 2, '語に分ける', ['靴／の／底／が', '／はがれ／た'], C.orange) + eg(t, 3, '10 件を数える', TOP3.slice(0, 2).map((x) => `${x[0]} ${x[1]}`), C.green) + eg(t, 4, '多い語', ['「靴」は、どれにも出る', ['→ 困り事は見えない', C.red]], C.red);
      return s; }) };

  // 2：形態素解析
  const MOR = [['靴', '名詞', '靴'], ['底', '名詞', '底'], ['はがれ', '動詞', 'はがれる']], CM = [['語', 48], ['種類', 117], ['元の形', 206]];
  const S_MOR = { kind: 'mech', short: '形態素解析', title: '形態素解析：文を一番小さい語に分け、種類を付ける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '形態素解析とは、文を意味を持つ一番小さい単位に分け、種類を付けること',
    layout: Z3(['doc', .84], ['head', .97], ['mor', .8]), metrics: { say: '続けて書いた文', ans: '語と、その種類' },
    now: [[0, '結論：一番小さい語に分け、種類を付ける', '形態素解析とは、文を、意味を持つ一番小さい単位に分け、名詞や動詞などの種類を付けることです。'],
      [B(1), '理由：日本語は、語の間に空きが無いから', '英語は空きで区切れます。日本語は続けて書くので、どこで切るかを、辞書と前後のつながりから決めます。'],
      [B(2), '具体例：語と種類が分かる', '「靴の底がはがれた」を分けました。「靴」と「底」は名詞、「はがれ」は動詞です。'],
      [B(3), '具体例：元の形にそろえる', '「はがれた」も「はがれない」も、元の形の「はがれる」にそろえます。すると、同じ語として数えられます。'],
      [B(4), '具体例：切り方で、意味が変わる', '「ここではきもの」は、「ここ・で・はきもの」とも「ここ・で・は・きもの」とも切れます。履物にも、着物にもなります。'],
      [B(5), '結論：だから、店の言葉を辞書に足す', '新しい商品名は、辞書に無いと変な所で切れます。使う前に自分の文で試し、足りない語を辞書に足します。']],
    paras: [p('<b>結論：</b>意味を持つ一番小さい単位を、<b>形態素</b>と言います。「はがれた」は、「はがれ」と「た」の 2 つです。<b>形態素解析</b>は、分ける・種類（品詞）を付ける・元の形に直す、をまとめて行います。', 0),
      p('<b>理由：</b>英語でも「cats」のように、語の中に形態素が 2 つある物があります。日本語は、その前に、語の切れ目から見つける必要があります。', B(1)),
      p('<b>具体例：</b>道具は、辞書にある語の並べ方のうち、つながり方が一番もっともらしい物を選びます。「きもの」と「はきもの」のように、両方とも辞書にある時は、前後の語が手がかりです。', B(4)),
      p('<b>結論：</b>今の大きな言語の AI は、語より細かい区切り方も使います。数えて調べる仕事では、人が読める語で分ける形態素解析が、今も役に立ちます。', B(5))],
    callout: ['試験での問われ方', '「文を最小の意味の単位に分け、品詞を付ける処理は？」と問われたら、形態素解析です。語と語の関係を調べる構文解析と、取り違えないようにします。'],
    changes: [['+', '日本語の文を、数えられる語にそろえられる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'mor'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const W1A = [['ここ', 'で', 'はきもの']], W1B = [['ここ', 'で', 'は', 'きもの']], amb = t >= B(4) && t < B(5), g = amb ? (t < B(4) + 600 ? P(t, B(4) + 100, 350) : P(t, B(4) + 650, 350)) : t < 1000 ? 0 : t < B(1) ? P(t, 1000, 700) : on(t, 1) ? 0 : 1;
      const n = t < B(2) ? 0 : on(t, 2) ? stepN(t, B(2) + 600, 3, 150) : 3, base2 = t >= B(3) + 500;
      const rows = MOR.map(([w, k, b], i) => [w, i < n ? k : '？', base2 ? b : '？']);
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 138) + scene({ of: { doc: { rows: amb ? (t < B(4) + 600 ? W1A : W1B) : [SHOE], gap: g * (amb ? 1.6 : 1), box: g > .3, lit: on(t, 2) ? { '0-0': C.yellow, '0-2': C.yellow, '0-4': C.yellow } : on(t, 3) ? { '0-4': C.yellow } : {} }, head: { lit: on(t, 2) || on(t, 3) || (t >= 1000 && t < B(1)) }, mor: amb ? { w: 262, cols: [['切り方', 131]], rows: [['ここ・で・はきもの'], [t < B(4) + 600 ? '？' : 'ここ・で・は・きもの']], hl: t < B(4) + 600 ? 0 : 1 } : { w: 262, cols: CM, rows, hl: on(t, 3) ? 2 : -1 } } }), [d, amb ? '同じ文の、切り方' : '口コミの文'], [m, '形態素解析の道具'], [r, amb ? '2 通りの切り方' : '分けた語の表']);
      if (t >= 1700 && t < B(1)) s += say([d.x, TOP], '一番小さい語に分ける', C.orange);
      if (on(t, 1)) s += say([d.x, TOP], '空きが無い', C.red) + (t >= B(1) + 500 ? say([m.x, TOP], '辞書とつながりで決める', C.orange) : '');
      if (on(t, 2)) s += send(t, B(2), 550, out, y, '語と種類', C.green, { w: '語', term: 'mor' }) + (t >= B(2) + 950 ? say([r.x, TOP], '名詞と動詞が分かる', C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 480, out, y, '元の形', C.green, { w: '形', term: 'mor' }) + (t >= B(3) + 550 ? say([r.x, TOP], '同じ語として数える', C.green) : '');
      if (amb) s += say([d.x, TOP], t < B(4) + 600 ? 'はきもの → 履物' : 'は・きもの → 着物', C.red);
      if (t >= B(5) + 200) s += say([m.x, TOP], '辞書に、店の言葉を足す', C.orange);
      s += cl(t, '形態素解析 ＝ 文を一番小さい語に分け、種類を付ける', '分ける ・ 種類（名詞・動詞など）を付ける ・ 元の形にそろえる', '辞書に無い語は、変な所で切れる');
      s += reason(t, '日本語は、語の間に空きが無いから', '英語は空きで区切れる。日本語は、辞書と前後のつながりで、切る所を決める');
      s += eg(t, 2, '語と種類', ['靴・底 → 名詞', 'はがれ → 動詞'], C.green) + eg(t, 3, '元の形', ['はがれた・はがれない', '→ どちらも、はがれる'], C.green) + eg(t, 4, '切り方の違い', ['ここ／で／はきもの', ['ここ／で／は／きもの', C.red]], C.red);
      return s; }) };

  // 3：構文解析
  const BOX = ['黒い', '靴の', '箱'], SOLE = ['靴の', '底が', 'はがれた'], BOX0 = ['黒い', '靴', 'の', '箱'];
  const S_SYN = { kind: 'mech', short: '構文解析', title: '構文解析：どの語が、どの語にかかるかを調べる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '構文解析とは、文の中の語と語のつながり方を調べること',
    layout: Z3(['doc', .8], ['head', .97], ['dep', .8]), metrics: { say: 'まとまりにした語', ans: '語と語のつながり' },
    now: [[0, '結論：語と語を、線でつなぐ', '構文解析とは、どの語がどの語にかかるかを調べることです。「の」「が」などは前の語に付け、ひとまとまりにしてから、つなぎます。'],
      [B(1), '理由：分けただけでは、関係が分からないから', '語はばらばらのままです。何が何を説明しているかを取り違えると、同じ語が並んでいても、意味が変わります。'],
      [B(2), '具体例：黒いのは、靴', '「黒い靴の箱」で、「黒い」を「靴」につなぎます。すると、黒い靴が入った箱、という意味です。'],
      [B(3), '具体例：黒いのは、箱', '同じ文で、「黒い」を「箱」につなぎます。今度は、靴を入れる黒い箱です。字は 1 つも変わっていません。'],
      [B(4), '具体例：何が、はがれたか', '「靴の」は「底が」に、「底が」は「はがれた」にかかります。はがれたのは、靴の底だと分かります。'],
      [B(5), '結論：だから、何がどうしたを取り出す時に使う', '語を数えるだけの仕事には、要りません。つなぎ方が 2 通りある文は、前後の文や、人の目で確かめます。']],
    paras: [p('<b>結論：</b>語が別の語を説明する関係を、<b>かかる</b>と言います。<b>構文解析</b>は、文の組み立て（どの語がどの語にかかるか、どこがひとまとまりか）を調べます。形態素解析では「靴」と「の」は別の語です。ここでは「靴の」のように、つなぎの語を前の語に付けた、ひとまとまりでつなぎます。', 0),
      p('<b>理由：</b>形態素解析は「分ける」、構文解析は「つなぐ」です。順番も、ふつうは形態素解析が先です。', B(1)),
      p('<b>具体例：</b>「黒い靴の箱」のように、つなぎ方が 2 通りある文は、文だけを見ても決まりません。店の会話なら、前に箱の話をしていたかどうかで決まります。', B(3)),
      p('<b>結論：</b>「何が、どうなった」の組で取り出すと、「底がはがれた」と「底は良いが、色がはがれた」を見分けられます。', B(5))],
    callout: ['間違えやすい所', '形態素解析と構文解析は、名前が似ています。形態素解析は、語に分けて種類を付ける。構文解析は、分けた語のつながり方を調べる。'],
    changes: [['+', '語の関係を読み、意味の取り違えに気づける']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'dep'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), sole = t >= B(4) && t < B(5);
      const arcs = t < B(1) ? [[0, 1, P(t, 1900, 300)], [1, 2, P(t, 2200, 250)]] : on(t, 1) ? [] : on(t, 2) ? [[0, 1, P(t, B(2) + 550, 400), C.orange], [1, 2, 1]] : on(t, 3) ? [[0, 2, P(t, B(3) + 200, 600), C.orange], [1, 2, 1]] : sole ? [[0, 1, P(t, B(4) + 300, 350)], [1, 2, P(t, B(4) + 700, 350)]] : [[0, 2, 1, C.orange], [1, 2, 1]];
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 130) + scene({ of: { doc: { rows: [sole ? (t < B(4) + 300 ? SHOE : SOLE) : t < 1000 ? BOX0 : BOX], gap: 1.6, box: true }, head: { lit: (t >= 1850 && t < B(1)) || on(t, 2) || on(t, 3) || sole }, dep: { ws: sole ? SOLE : BOX, arcs, lit: on(t, 2) ? [0, 1] : on(t, 3) ? [0, 2] : sole && t >= B(4) + 1050 ? [1, 2] : [] } } }), [d, (sole ? t < B(4) + 300 : t < 1000) ? '分けた語' : 'まとまりにした語'], [m, '構文解析の道具'], [r, 'どの語にかかるか']);
      s += send(t, 1420, 420, a, z, 'まとまり', C.blue, { w: '靴の', term: 'doc' }) + (t >= 1000 && t < 1900 ? say([d.x, TOP], '「の」は、前の語に付ける', C.orange) : '');
      if (on(t, 1)) s += say([r.x, TOP], '黒いのは、靴？ 箱？', C.red);
      if (on(t, 2)) s += send(t, B(2), 500, out, y, 'つなぎ方', C.orange, { w: '線', term: 'dep' }) + (t >= B(2) + 1000 ? say([r.x, TOP], '黒い靴の、箱', C.green) : '');
      if (on(t, 3) && t >= B(3) + 850) s += say([r.x, TOP], '靴を入れる、黒い箱', C.green);
      if (sole && t >= B(4) + 1050) s += say([r.x, TOP], '底が、はがれた', C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '2 通りにつなげる文', C.red);
      s += cl(t, '構文解析 ＝ 文の中の、語と語のつながり方を調べる', '形態素解析は「分ける」、構文解析は「つなぐ」', '1 つに決まらない文もある');
      s += reason(t, '分けただけでは、語の関係が分からないから', '何が何を説明しているかを取り違えると、同じ語の並びでも、意味が変わる');
      s += eg(t, 2, '黒い → 靴', ['黒い靴が入った箱', '箱の色は、分からない'], C.orange) + eg(t, 3, '黒い → 箱', ['靴を入れる、黒い箱', ['字は、同じまま', C.red]], C.orange) + eg(t, 4, '底が → はがれた', ['はがれたのは、底', '何がどうしたかが分かる'], C.green);
      return s; }) };

  // 4：n-gram
  const JO = (x) => x.join('・');
  const S_NG = { kind: 'mech', short: 'n-gram', title: 'n-gram：続く n 個の語を、1 つにまとめて数える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'n-gram とは、続く n 個の語を、1 つのまとまりにした物',
    layout: Z3(['doc', .8], ['uni', .8], ['big', .8]), metrics: { say: '分けた語', ans: '続く語のまとまり' },
    now: [[0, '結論：続く n 個の語を、1 つにまとめる', 'n-gram とは、続く n 個の語を、1 つのまとまりにした物です。2 個なら 2-gram、3 個なら 3-gram と呼びます。'],
      [B(1), '理由：1 語ずつ数えると、順番が消えるから', '「高く」だけを数えると、値段への不満に見えます。次の「ない」といっしょに見ると、逆の意味だと分かります。'],
      [B(2), '具体例：1 語ずつ数える', '「値段も高くない」は 4 語です。1 語ずつだと、「高く」と「ない」が、別々の行に入ります。'],
      [B(3), `具体例：2-gram は ${G2.length} つ`, `2 語の枠を、1 語ずつずらします。${G2.map((x) => `「${JO(x)}」`).join('')}の ${G2.length} つです。`],
      [B(4), `具体例：3-gram は ${G3.length} つ`, `3 語の枠だと、${G3.length} つです。長いほど前後が分かりますが、同じ並びが、ほかの口コミに出にくくなります。`],
      [B(5), '結論：だから、短い n から試す', '2-gram や 3-gram から試します。たくさんの文を集めても、長い並びほど、同じ物は 2 回出にくく、数える意味が薄れるからです。']],
    paras: [p('<b>結論：</b>n は個数を表す字です。1 語ずつは 1-gram、2 語は 2-gram（バイグラム）、3 語は 3-gram（トライグラム）です。語ではなく、字を n 個ずつまとめる数え方もあります。', 0),
      p('<b>理由：</b>言葉の意味は、並び方で変わります。n-gram は、隣どうしの並びだけを残す、簡単な工夫です。', B(1)),
      p('<b>具体例：</b>語が 4 つの文から取れる数は、4 − n ＋ 1 です。2-gram なら 3 つ、3-gram なら 2 つです。', B(3)),
      p('<b>結論：</b>n-gram の回数から「この語の次に来やすい語」を当てる仕組みは、昔から、入力の候補を出す機能などに使われてきました。次の語を当てるという考え方は、今の大きな言語の AI にもつながっています。', B(5))],
    callout: ['間違えやすい所', 'n-gram は、好きな語を n 個選んだ組ではありません。文の中で、続いて並ぶ n 個だけです。「値段」と「ない」は離れているので、2-gram になりません。'],
    changes: [['+', '順番の手がかりを、少し残して数えられる']],
    draw: fixed((t) => { const q = D3('doc', 'uni', 'big'); if (!q) return scene(); const [d, m, r] = q, three = t >= B(4) && t < B(5), G = three ? G3 : G2;
      const k2 = P(t, B(3) + 350, 250) + P(t, B(3) + 750, 250), k3 = P(t, B(4) + 550, 300), nB = t < B(1) ? 0 : t < B(3) ? 0 : on(t, 3) ? 1 + (t >= B(3) + 600) + (t >= B(3) + 1000) : three ? 1 + (t >= B(4) + 850) : 3;
      const win = t < B(1) ? (t >= 950 ? [P(t, 1200, 300) + P(t, 1600, 300), 2] : null) : on(t, 1) ? (t < B(1) + 550 ? [2, 1] : [2, 2]) : on(t, 2) ? [Math.min(3, stepN(t, B(2), 4, 260) - 1), 1] : on(t, 3) ? [k2, 2] : three ? [k3, 3] : [2, 2];
      const nU = t < B(2) ? 0 : on(t, 2) ? stepN(t, B(2) + 100, 4, 260) : 4, blank = (n, x) => x.map((w, i) => [i < n ? w : '？']);
      let s = named(link(d, m, 125, 95) + link(m, r, 95, 125) + scene({ of: { doc: { rows: [PRICE], gap: 1.6, box: true, win }, uni: { w: 160, cols: [['1 語ずつ', 80]], rows: blank(nU, PRICE), hl: nU === 4 && on(t, 2) && t >= B(2) + 1000 ? [2, 3] : -1 }, big: { w: 226, cols: [[three ? '3-gram' : '2-gram', 113]], rows: blank(nB, G.map(JO)), hl: t >= B(3) + 1050 && !three ? 2 : -1 } } }), [d, '分けた語と、動く枠'], [m, '1 語ずつの表'], [r, '続く語の表']);
      if (t >= 950 && t < B(1)) s += say([d.x, TOP], '枠を、1 語ずつずらす', C.orange);
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '高く？ 不満かも' : '高く・ない → 逆の意味', t < B(1) + 550 ? C.red : C.green);
      if (on(t, 2) && t >= B(2) + 1050) s += say([m.x, TOP], '順番が、消えた', C.red);
      if (on(t, 3) && t >= B(3) + 1050) s += say([r.x, TOP], '「高く・ない」が残る', C.green);
      if (three && t >= B(4) + 950) s += say([r.x, TOP], `3-gram は ${G3.length} つ`, C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '2 か 3 から試す', C.orange);
      s += cl(t, 'n-gram ＝ 続く n 個の語を、1 つのまとまりにした物', '2 個なら 2-gram、3 個なら 3-gram', '長い並びほど、同じ物が 2 回出にくい');
      s += reason(t, '1 語ずつ数えると、順番が消えるから', '「高く」と「高く・ない」は逆の意味。続きをまとめると、見分けられる');
      s += eg(t, 2, '1 語ずつ', ['値段／も／高く／ない', ['→ 不満と取り違える', C.red]], C.red) + eg(t, 3, `2-gram は ${G2.length} つ`, ['「高く・ない」が残る', '→ 逆の意味だと分かる'], C.green) + eg(t, 4, `3-gram は ${G3.length} つ`, ['前後が、もっと分かる', ['→ ほかの文に出にくい', C.red]], C.orange);
      return s; }) };

  // 5：ワンホットベクトル
  const HA = hot('底'), HB = hot('靴'), par = (v) => `（${v.join('、')}）`;
  const S_HOT = { kind: 'mech', short: 'ワンホット', title: 'ワンホットベクトル：1 か所だけ 1 の、数の並び', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'ワンホットベクトルとは、1 か所だけ 1 で、残りが 0 の数の並び',
    layout: Z3(['list', .8], ['head', .97], ['vec', .8]), metrics: { say: '一覧にある語', ans: '数の並び' },
    now: [[0, '結論：1 か所だけを 1 にする', 'ワンホットベクトルとは、1 か所だけが 1 で、残りが全部 0 の数の並びです。語ごとに、1 になる場所が違います。'],
      [B(1), '理由：語を、計算できる形にするため', '「底」という字のままでは、足すことも比べることもできません。どの場所が 1 かで表すと、計算できます。'],
      [B(2), '具体例：語の一覧に、番号を付ける', 'まず、出てくる語を並べて番号を付けます。1 番が靴、2 番が底、3 番がはがれる、4 番が黒いです。'],
      [B(3), '具体例：「底」を数の並びにする', `「底」は 2 番なので、2 番目だけを 1 にします。上から順に読むと、${par(HA)}です。`],
      [B(4), '具体例：意味の近さは、分からない', `「靴」は ${par(HB)}です。どの 2 語を比べても、違う場所は 2 つだけです。似た語かどうかは、分かりません。`],
      [B(5), '結論：だから、語を渡す入口に使う', '語が 1 万種類あれば、1 万個の並びになります。意味の近さが要る仕事では、別の表し方と組み合わせます。']],
    paras: [p('<b>結論：</b>数の並びを<b>ベクトル</b>と言います。ワンホット（one-hot）は、「1 つだけが熱い（1 になる）」という意味の名前です。', 0),
      p('<b>理由：</b>語に 1・2・3・4 と番号を付けて、そのまま計算すると、「4 番の黒いは、1 番の靴の 4 倍」のような、ありもしない大小が生まれます。場所で表すと、大小が付きません。', B(1)),
      p('<b>具体例：</b>出てくる語を並べ、番号を付けた表を<b>語の一覧</b>と言います。どの場所がどの語かは、この表で決まります。靴の色（黒・白・茶）や、曜日のように、大小の無い種類なら、語でなくても同じ方法で数の並びにできます。', B(3)),
      p('<b>結論：</b>並びのほとんどが 0 なので、場所を取る割に、中身は少しです。意味の近い語を近い数にする方法は、次の第 72 回で作ります。', B(5))],
    callout: ['間違えやすい所', '「底は 2 番だから、数字の 2 で表す」のとは違います。2 という大きさではなく、「2 番目の場所が 1」という並びで表します。'],
    changes: [['+', '語や種類を、大小の付かない数に直せる']],
    draw: fixed((t) => { const q = D3('list', 'head', 'vec'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const nL = t < B(2) ? 4 : on(t, 2) ? stepN(t, B(2) + 100, 4, 260) : 4, a1 = t < B(1) ? t >= 1850 : t >= B(3) + 900, b1 = t >= B(4) + 850;
      const rows = LIST.map((w, i) => [w, a1 ? String(HA[i]) : '？', b1 ? String(HB[i]) : '？']);
      let s = named(link(d, m, 95, 92) + link(m, r, 92, 128) + scene({ of: { list: { w: 180, cols: [['番号', 32], ['語', 126]], rows: LIST.map((w, i) => [String(i + 1), i < nL ? w : '？']), hl: t < B(1) || on(t, 3) || on(t, 1) ? 1 : on(t, 4) ? 0 : -1 }, head: { lit: on(t, 3) || on(t, 4) || (t >= 1400 && t < B(1)) }, vec: { w: 238, cols: [['場所', 53], ['「底」', 138], ['「靴」', 202]], rows, hc: on(t, 3) ? 1 : on(t, 4) ? 2 : -1 } } }), [d, '語の一覧'], [m, '数の並びに直す道具'], [r, '縦に読む、数の並び']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '2 番の語', C.blue, { w: '底', term: 'list' }) + send(t, 1420, 420, out, y, '数の並び', C.green, { w: '0100', term: 'vec' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '底 ＋ 靴 ＝ ？' : '字のままでは、足せない', C.red);
      if (on(t, 2) && t >= B(2) + 1000) s += say([d.x, TOP], '4 語に、番号が付いた', C.blue);
      if (on(t, 3)) s += send(t, B(3), 420, a, z, '2 番の語', C.blue, { w: '底', term: 'list' }) + send(t, B(3) + 440, 440, out, y, '数の並び', C.green, { w: '0100', term: 'vec' }) + (a1 ? say([r.x, TOP], '2 番目だけが 1', C.green) : '');
      if (on(t, 4)) s += send(t, B(4), 400, a, z, '1 番の語', C.blue, { w: '靴', term: 'list' }) + send(t, B(4) + 420, 420, out, y, '数の並び', C.green, { w: '1000', term: 'vec' }) + (b1 ? say([r.x, TOP], '違う場所は、2 つだけ', C.red) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '1 万語なら、1 万行', C.red);
      s += cl(t, 'ワンホットベクトル ＝ 1 か所だけが 1 で、残りが 0 の数の並び', '語ごとに、1 になる場所を決めておく', '意味の近さは、入っていない');
      s += reason(t, '語を、計算できる形にするため', '字のままでは、足すことも比べることもできない。場所で表すと、計算できる');
      s += eg(t, 2, '語の一覧', ['1 靴 ・ 2 底', '3 はがれる ・ 4 黒い'], C.blue) + eg(t, 3, '「底」の並び', ['2 番目だけを 1 にする', `→ ${par(HA)}`], C.green) + eg(t, 4, '「靴」と比べる', [`→ ${par(HB)}`, ['似た語かは、分からない', C.red]], C.red);
      return s; }) };

  // 6：BoW
  const FA = ['父', 'が', '母', 'に', '贈る'], FB = ['母', 'が', '父', 'に', '贈る'], B1 = bow(0), B4 = bow(3);
  const S_BOW = { kind: 'mech', short: 'BoW', title: 'BoW：文書を、語の回数だけで表す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'BoW とは、1 つの文書を、どの語が何回出たかだけで表す方法',
    layout: Z3(['doc', .8], ['head', .97], ['bow', .8]), metrics: { say: '文書（口コミ）', ans: '回数の並び' },
    now: [[0, '結論：どの語が何回出たかだけで表す', 'BoW（Bag-of-Words）とは、1 つの文書を、どの語が何回出たかだけで表す方法です。語の順番は捨てます。'],
      [B(1), '理由：長さの違う文を、同じ形にするため', '口コミの長さは、ばらばらです。語の一覧の順に回数を書くと、どれも同じ長さの並びになり、比べられます。'],
      [B(2), '具体例：1 件目を数える', `靴が ${B1[0]} 回、底・はがれる・黒いが 1 回ずつです。並びは${par(B1)}。ワンホットベクトルを足した数と同じです。`],
      [B(3), '具体例：4 件目も、同じ一覧で数える', `「靴の底が厚い」は${par(B4)}です。「厚い」は、この一覧に入れていないので、数えません。`],
      [B(4), '具体例：順番の違いは、消える', '「父が母に贈る」と「母が父に贈る」は、語の回数が同じです。どちらが贈ったかは、BoW では見分けられません。'],
      [B(5), '結論：だから、大まかに分ける時に使う', '何の話かを大まかに分けるなら、これで足ります。順番が大事なら n-gram、大事な語を選ぶなら次の TF-IDF です。']],
    paras: [p('<b>結論：</b>Bag-of-Words は、「語の袋」という意味です。袋に入れて振ると、順番は分からなくなり、何がいくつ入っているかだけが残ります。<b>文書</b>は、数える時の 1 まとまりで、ここでは口コミ 1 件です。', 0),
      p('<b>理由：</b>同じ長さの数の並びになると、第 24 回の距離やコサイン類似度で、文書どうしの近さを測れます。', B(1)),
      p('<b>具体例：</b>1 件目の並びは、靴（1、0、0、0）を 2 回、底（0、1、0、0）、はがれる（0、0、1、0）、黒い（0、0、0、1）を足した物です。', B(2)),
      p('<b>結論：</b>語の代わりに 2-gram を数えると、順番の手がかりを少し残せます。どの語を一覧に入れるかは人が決め、入れていない語は数に出ません。', B(5))],
    callout: ['試験での問われ方', 'BoW の短所を問われたら、「語の順番の情報が失われる」です。ワンホットベクトルは 1 つの語、BoW は 1 つの文書を表す、という違いも押さえます。'],
    changes: [['+', '長さの違う文書を、同じ形の数にして比べられる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'bow'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q), fa = t >= B(4) && t < B(5), short = t >= B(1) + 550 && t < B(2);
      const D1R = [['靴', 'の', '底', 'が'], ['はがれ', 'た'], ['黒い', '靴', 'です']], D4R = [['靴', 'の', '底', 'が', '厚い']];
      const n1 = t < B(1) ? (t >= 1850 ? 4 : 0) : on(t, 1) ? 4 : on(t, 2) ? stepN(t, B(2) + 100, 4, 250) : 4, n4 = t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 100, 4, 250) : 4;
      const litOf = [{ '0-0': C.yellow, '2-1': C.yellow }, { '0-2': C.yellow }, { '1-0': C.yellow }, { '2-0': C.yellow }], lit = on(t, 2) && t < B(2) + 1050 ? litOf[Math.max(0, n1 - 1)] : on(t, 3) ? (t < B(3) + 350 ? { '0-0': C.yellow } : t < B(3) + 950 ? { '0-2': C.yellow } : { '0-4': C.red }) : fa ? (t < B(4) + 600 ? { '0-0': C.yellow, '0-2': C.yellow, '0-4': C.yellow } : { '1-0': C.yellow, '1-2': C.yellow, '1-4': C.yellow }) : {};
      const fr = [['父', 0], ['母', 2], ['贈る', 4]].map(([w]) => [w, t >= B(4) + 500 ? '1' : '？', t >= B(4) + 1000 ? '1' : '？']);
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 128) + scene({ of: { doc: { rows: fa ? [FA, FB] : on(t, 3) || short ? D4R : D1R, gap: 1, box: true, lit }, head: { lit: on(t, 2) || on(t, 3) || fa || (t >= 1400 && t < B(1)) }, bow: fa ? { w: 238, cols: [['語', 45], ['上の文', 118], ['下の文', 193]], rows: fr } : { w: 238, cols: [['語', 53], ['1 件目', 135], ['4 件目', 203]], rows: LIST.map((w, i) => [w, i < n1 ? String(B1[i]) : '？', i < n4 ? String(B4[i]) : '？']), hc: on(t, 2) ? 1 : on(t, 3) ? 2 : -1 } } }), [d, fa ? '贈る人が逆の、2 つの文' : on(t, 3) || short ? '4 件目の口コミ' : '1 件目の口コミ'], [m, '回数を数える道具'], [r, '縦に読む、回数の並び']);
      s += send(t, 950, 420, a, z, '文書', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '回数の並び', C.green, { w: '2111', term: 'bow' });
      if (on(t, 1)) s += say([r.x, TOP], t < B(1) + 550 ? '長い文も、4 つの数' : '短い文も、4 つの数', C.green);
      if (on(t, 2) && t >= B(2) + 1050) s += say([r.x, TOP], '靴は 2 回', C.green);
      if (on(t, 3) && t >= B(3) + 1050) s += say([d.x, TOP], '「厚い」は、一覧に無い', C.red);
      if (fa && t >= B(4) + 1050) s += say([r.x, TOP], '回数が、全部同じ', C.red);
      if (t >= B(5) + 200) s += say([r.x, TOP], '順番は、入っていない', C.red);
      s += cl(t, 'BoW ＝ 1 つの文書を、どの語が何回出たかだけで表す方法', '語を袋に入れるように、順番を捨てて、回数だけを残す', '順番が大事な文は、見分けられない');
      s += reason(t, '長さの違う文を、同じ形にするため', '語の一覧の順に回数を書くと、どの文書も同じ長さの並びになり、比べられる');
      s += eg(t, 2, '1 件目', ['靴 2・底 1・はがれる 1・', `黒い 1 → ${par(B1)}`], C.green) + eg(t, 3, '4 件目', [`→ ${par(B4)}`, ['「厚い」は、数えない', C.red]], C.green) + eg(t, 4, '順番が消える', ['父が母に ／ 母が父に', ['→ 回数は、全部同じ', C.red]], C.red);
      return s; }) };

  // 7：TF-IDF
  const pts = (v) => (v === 1 ? '1.00' : f2(v));
  const S_TI = { kind: 'inside', short: 'TF-IDF', title: 'TF-IDF：珍しくて大事な語を、点数で見つける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'TF-IDF とは、文書の中の回数に、語の珍しさを掛けた点',
    layout: Z3(['tf', .8], ['idf', .8], ['pt', .8]), metrics: { say: '回数と、出てくる件数', ans: '語ごとの点' },
    now: [[0, '結論：回数に、珍しさを掛ける', 'TF-IDF とは、1 つの文書の中の回数（TF）に、語の珍しさ（IDF）を掛けた点です。その文書らしい語ほど高くなります。'],
      [B(1), '理由：回数だけだと、どこにでもある語が勝つ', '1 件目で一番多いのは「靴」です。でも、どの口コミにも出る語なので、1 件目が何の話かは分かりません。'],
      [B(2), '具体例：TF は、文書の中の回数', `1 件目の口コミで数えます。靴が ${W1[0]} 回、底・はがれる・黒いは 1 回ずつです。これが TF です。`],
      [B(3), '具体例：IDF は、珍しさの重み', '10 件 ÷ 出る件数が、10 を何回かけた数か（log₁₀）です。はがれるは 10 で 1、底は 5 で約 0.70、靴は 1 で 0。'],
      [B(4), '具体例：掛けると、一番が替わる', `靴は 2 × 0 で 0 点、黒いは ${f2(S1[3])}、底は ${f2(S1[1])}、はがれるは 1 × 1 で 1 点です。一番は「はがれる」になりました。`],
      [B(5), '結論：だから、その文書らしい語が見つかる', '見出し付けや検索の土台になります。書き間違いも珍しい語として高い点になるので、上の語は人が見て確かめます。']],
    paras: [p('<b>結論：</b>TF は term frequency（語の回数）、IDF は inverse document frequency（出てくる文書の数の逆）の略です。点は <b>TF × IDF</b> です。', 0),
      p('<b>理由：</b>ほかの文書にも出る語は、重みを小さくします。全部の文書に出る語は、重みが 0 になり、何回出ても 0 点です。', B(1)),
      p(`<b>具体例：</b>IDF は、log₁₀（全部の件数 ÷ その語が出る件数）で計算します。log₁₀（対数）は、「10 を何回かけると、その数になるか」です。10 ÷ 1 ＝ 10 なら 1、10 ÷ 10 ＝ 1 なら 0、10 ÷ 2 ＝ 5 なら約 0.70、10 ÷ 5 ＝ 2 なら約 0.30 です。`, B(3)),
      p('<b>結論：</b>式の細かい形は、道具によって違います。回数にも対数を使う物や、全部に出る語でも 0 にしない物があります。点の大きさではなく、同じ道具の中での順番を比べます。', B(5))],
    callout: ['試験での問われ方', '「多くの文書に出る語ほど、TF-IDF が高い」は誤りです。1 つの文書によく出て、ほかの文書にはあまり出ない語が、高くなります。'],
    changes: [['+', '珍しくて大事な語を、点数で選べる']],
    draw: fixed((t) => { const q = D3('tf', 'idf', 'pt'); if (!q) return scene(); const [d, m, r] = q, ex = [[m.x + 50, 290], [r.x - 40, 290]], dx = [[d.x + 40, 290], [m.x - 50, 290]];
      const nT = t < B(2) ? (on(t, 1) ? 4 : 0) : on(t, 2) ? stepN(t, B(2) + 100, 4, 250) : 4, nI = t < B(3) ? 0 : on(t, 3) ? stepN(t, B(3) + 100, 4, 250) : 4, nP = t < B(4) ? 0 : on(t, 4) ? stepN(t, B(4) + 450, 4, 150) : 4;
      let s = named(link(d, m, 95, 128) + link(m, r, 128, 95) + scene({ of: { tf: { w: 182, cols: [['語', 53], ['回数', 140]], rows: upto(nT, LIST.map((w, i) => [w, String(W1[i])])), hl: on(t, 1) ? 0 : on(t, 2) ? (t >= B(2) + 1000 ? 0 : nT - 1) : -1 }, idf: { w: 240, cols: [['語', 53], ['件数', 138], ['重み', 204]], rows: upto(nI, LIST.map((w, i) => [w, String(df(w)), f2(I1[i])])), hl: on(t, 3) ? (t >= B(3) + 1000 ? 2 : nI - 1) : -1 }, pt: { w: 182, cols: [['語', 53], ['点', 140]], rows: upto(nP, LIST.map((w, i) => [w, pts(S1[i])])), hl: t >= B(4) + 1050 ? 2 : -1 } } }), [d, 'TF：1 件目での回数'], [m, 'IDF：珍しさの重み'], [r, 'TF-IDF：掛けた点']);
      if (t < B(1)) s += send(t, 950, 480, ...dx, '1 件目の回数', C.blue, { w: 'TF', term: 'tf' }) + send(t, 1450, 480, ...ex, '回数 × 重み', C.green, { w: '点', term: 'tfidf' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '回数の一番は、靴' : '靴は、どれにも出る', C.red);
      if (on(t, 2) && t >= B(2) + 1000) s += say([d.x, TOP], '1 件目の中で数えた', C.blue);
      if (on(t, 3) && t >= B(3) + 1000) s += say([m.x, TOP], '1 件だけの語が、重い', C.green);
      if (on(t, 4)) s += send(t, B(4), 440, ...ex, '回数 × 重み', C.green, { w: '点', term: 'tfidf' }) + (t >= B(4) + 1050 ? say([r.x, TOP], '一番は、はがれる', C.green) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '1 件目は、はがれた話', C.green);
      s += cl(t, 'TF-IDF ＝ 文書の中の回数（TF）× 語の珍しさ（IDF）', 'その文書によく出て、ほかにはあまり出ない語が、高い点になる', '書き間違いも、高い点になる');
      s += reason(t, '回数だけだと、どこにでもある語が勝つから', '靴の店の口コミには、いつも「靴」が出る。出る件数で割り引くと、大事な語が残る');
      s += eg(t, 2, 'TF', ['1 件目の口コミで数える', `→ 靴 ${W1[0]}、ほかは 1`], C.blue) + eg(t, 3, 'IDF', ['はがれる 10 ÷ 1 → 1', '底 10 ÷ 2 → 0.70'], C.blue) + eg(t, 4, '掛けた点', ['靴 2 × 0 ＝ 0 点', 'はがれる 1 × 1 ＝ 1 点'], C.green);
      return s; }) };

  // 8：情報検索
  const RK = FIND.slice(0, 3).map((x) => [`${x.d + 1} 件目`, f2(x.s)]);
  const S_IR = { kind: 'mech', short: '情報検索', title: '情報検索：求める文書を、合いそうな順に並べる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '情報検索とは、たくさんの文書から、求める物を探して並べること',
    layout: Z3(['staff', .97], ['head', .97], ['rank', .8]), metrics: { say: '探す語', ans: '合いそうな順の文書' },
    now: [[0, '結論：探して、合いそうな順に並べる', '情報検索とは、たくさんの文書から、求める物を探すことです。探す語に合いそうな順に並べて返します。'],
      [B(1), '理由：全部は読めないから', '口コミが 1 万件あると、人は読み切れません。合いそうな順に並んでいれば、上の数件を読むだけで済みます。'],
      [B(2), '具体例：1 件目は 1.70 点', `「底」と「はがれる」で探します。1 件目には両方あるので、TF-IDF を足して、${f2(tfidf('底', 0))} ＋ 1.00 ＝ ${f2(FIND[0].s)} 点です。`],
      [B(3), '具体例：4 件目は 0.70 点', `「靴の底が厚い」には「底」だけがあるので、${f2(FIND[1].s)} 点です。残りの 8 件は 0 点なので、出しません。`],
      [B(4), '具体例：言いかえは、見つからない', '「裏がめくれた」と書く客もいます。困り事は同じでも、語が 1 つも合わないので 0 点です。検索から漏れます。'],
      [B(5), '結論：だから、語が決まっている物に向く', '型番や商品名を探すのは得意です。言いかえが多い時は、似た意味の語も足して探し、見つかり方を比べて選びます。']],
    paras: [p('<b>結論：</b>探すために入れる語を<b>探す語</b>（クエリとも言う）と言います。<b>情報検索</b>は、語の一致だけでなく、合いそうな度合いを点にして、高い順に並べます。', 0),
      p('<b>理由：</b>「靴」のような、どこにでもある語が合っても、うれしくありません。TF-IDF を使うと、珍しい語が合った文書が上に来ます。もともと、検索のために作られた点の付け方です。', B(1)),
      p('<b>具体例：</b>ここでは、合った語の点を足しました。本物の道具では、長い文書が得をしないように、文書の長さでも割り引きます。', B(2)),
      p('<b>結論：</b>見つかり方は、第 35 回の適合率（出した物の正しさ）と再現率（見つけた多さ）で測れます。会社の文書を AI に渡して答えさせる仕組みでも、最初に、合う文書を探す所で、情報検索が使われます。', B(5))],
    callout: ['間違えやすい所', '0 点は、「関係が無い」という意味ではありません。「同じ語が無かった」だけです。違う言い方をした文書は、語の一致では見つけられません。'],
    changes: [['+', '探す語と点から、並んだ順のわけを説明できる']],
    draw: fixed((t) => { const q = D3('staff', 'head', 'rank'); if (!q) return scene(); const [d, m, r] = q, a = [d.x + 45, 290], { z, out, y } = ends(q), miss = t >= B(4) && t < B(5);
      const n = t < B(1) ? (t >= 1850 ? 2 : 0) : t < B(2) ? 0 : on(t, 2) ? +(t >= B(2) + 900) : on(t, 3) ? 1 + (t >= B(3) + 500) : 2;
      const rows = miss ? [...RK.slice(0, 2), ['裏がめくれた', t >= B(4) + 850 ? '0' : '？']] : [...RK.slice(0, 2).map((x, i) => (i < n ? x : ['？', '？'])), ['残り 8 件', t >= B(3) + 1000 ? '0' : '？']];
      let s = named(link(d, m, 78, 92) + link(m, r, 92, 128) + scene({ of: { head: { lit: on(t, 2) || on(t, 3) || miss || (t >= 1400 && t < B(1)) }, rank: { w: 236, cols: [['口コミ', 74], ['点', 200]], rows, hl: on(t, 2) && n ? 0 : on(t, 3) && t >= B(3) + 500 ? (t < B(3) + 1000 ? 1 : 2) : miss && t >= B(4) + 850 ? 2 : -1, bad: miss && t >= B(4) + 850 ? [[2, 1]] : [] } } }), [d, '口コミの係'], [m, '検索の道具'], [r, '点の高い順']);
      s += send(t, 950, 420, a, z, '底・はがれる', C.blue, { w: '語', term: 'query' }) + send(t, 1420, 420, out, y, '合いそうな順', C.green, { w: '順', term: 'rank' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 550 ? '1 万件は、読めない' : '上の数件だけ読む', t < B(1) + 550 ? C.red : C.green);
      if (on(t, 2)) s += send(t, B(2), 430, a, z, '底・はがれる', C.blue, { w: '語', term: 'query' }) + send(t, B(2) + 450, 430, out, y, '0.70 ＋ 1.00', C.green, { w: '点', term: 'rank' }) + (n ? say([r.x, TOP], `1 件目 ${f2(FIND[0].s)} 点`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 480, out, y, '底だけが合う', C.green, { w: '点', term: 'rank' }) + (t >= B(3) + 500 ? say([r.x, TOP], t < B(3) + 1000 ? `4 件目 ${f2(FIND[1].s)} 点` : '残りは 0 点', t < B(3) + 1000 ? C.green : C.blue) : '');
      if (miss) s += send(t, B(4) + 100, 700, out, y, '裏がめくれた', C.red, { w: '文', term: 'doc' }) + (t >= B(4) + 850 ? say([r.x, TOP], '同じ困り事なのに 0 点', C.red) : '');
      if (t >= B(5) + 200) s += say([d.x, TOP], '似た語も足して探す', C.orange);
      s += cl(t, '情報検索 ＝ たくさんの文書から、求める物を探して並べる', '探す語に合う度合いを点にして、高い順に返す', '言いかえた文は、語の一致では見つからない');
      s += reason(t, '全部は読めないから', '合いそうな順に並んでいれば、上の数件を読むだけで済む');
      s += eg(t, 2, '1 件目', ['底 0.70 ＋ はがれる 1.00', `→ ${f2(FIND[0].s)} 点で、一番上`], C.green) + eg(t, 3, '4 件目', ['「底」だけが合う', `→ ${f2(FIND[1].s)} 点。残り 8 件は 0 点`], C.blue) + eg(t, 4, '言いかえ', ['「裏がめくれた」は', ['→ 0 点。検索から漏れる', C.red]], C.red);
      return s; }) };

  // 9：まとめ
  const MATOME = [['分けて数える', '文を語に分けて数に直すと、比べる・並べる・探すができる'],
    ['形態素解析と構文解析', '形態素解析は、分けて種類を付ける。構文解析は、語のつながりを調べる'],
    ['n-gram', '続く n 個の語をまとめる。順番の手がかりが少し残る'],
    ['ワンホットベクトルと BoW', '1 か所だけ 1 の並びが 1 つの語。回数の並びが 1 つの文書'],
    ['TF-IDF', '回数 × 珍しさ。その文書らしい語が、高い点になる'],
    ['情報検索', '合いそうな順に並べる。言いかえた文は、語の一致では見つからない']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：文を分けて数える、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '文を分け、数え、点を付け、探すまでの流れを言える',
    layout: { doc: [128, 440, .78], dep: [384, 440, .78], bow: [636, 440, .76], pt: [874, 440, .76] },
    metrics: { say: '客の口コミ', ans: '大事な語と、その文書' },
    now: [[0, '要点 1：分けて数える', '文は、語に分けて数に直します。すると、比べる・並べる・探すという計算ができます。'],
      [B(1), '要点 2：形態素解析と構文解析', '形態素解析は、一番小さい語に分けて種類を付けます。構文解析は、「靴の」のようなまとまりを、つなぎます。'],
      [B(2), '要点 3：n-gram', 'n-gram は、続く n 個の語を 1 つにまとめます。「高く・ない」のような、順番の手がかりが残ります。'],
      [B(3), '要点 4：ワンホットベクトルと BoW', 'ワンホットベクトルは、1 つの語を表します。BoW は、語の回数で 1 つの文書を表し、順番は捨てます。'],
      [B(4), '要点 5：TF-IDF', 'TF-IDF は、回数に珍しさを掛けた点です。どこにでもある「靴」は 0 点、「はがれる」が一番になりました。'],
      [B(5), '要点 6：情報検索', '情報検索は、合いそうな順に文書を並べます。言いかえた文は、語の一致では見つからないので、似た語も足します。']],
    paras: [p('文は、<b>形態素解析</b>で語に分け、必要なら<b>構文解析</b>でつながりを調べます。数え方は、順番を捨てる <b>BoW</b> と、少し残す <b>n-gram</b> があります。1 つの語は、<b>ワンホットベクトル</b>で表せます。', 0),
      p('大事な語は、回数に珍しさを掛けた <b>TF-IDF</b> で選びます。その点を足して並べると、<b>情報検索</b>になります。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '文を数にして探す仕組みを、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'dep', 'bow', 'pt'); if (!q) return scene(); const [d, e, b, k] = q, y = 290, ng = t >= B(2) && t < B(3);
      let s = scene({ of: { doc: { rows: [ng ? PRICE : SHOE], gap: ng ? 1 : t < B(1) ? P(t, 950, 450) : 1, box: true, win: ng ? [P(t, B(2) + 100, 250) + P(t, B(2) + 450, 250), 2] : null }, dep: { ws: SOLE, arcs: t < B(1) ? [] : [[0, 1, P(t, B(1) + 100, 300)], [1, 2, P(t, B(1) + 450, 300)]] }, bow: { w: 182, cols: [['語', 53], ['回数', 140]], rows: upto(t < B(3) ? 0 : stepN(t, B(3) + 50, 4, 180), LIST.map((w, i) => [w, String(B1[i])])) }, pt: { w: 182, cols: [['語', 53], ['点', 140]], rows: upto(t < B(4) ? 0 : stepN(t, B(4) + 50, 4, 180), LIST.map((w, i) => [w, pts(S1[i])])), hl: t >= B(4) + 780 ? 2 : -1 } } });
      s = [[d, ng ? '枠を 2 語ずつ' : '分けた語'], [e, '語のつながり'], [b, '語ごとの回数'], [k, 'TF-IDF：点']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 1420 && t < B(1)) s += say([d.x, y], '6 つの語', C.green);
      if (on(t, 1) && t >= B(1) + 760) s += say([e.x, y], '底が → はがれた', C.green);
      if (ng && t >= B(2) + 720) s += say([d.x, y], '高く・ない', C.green);
      if (on(t, 3) && t >= B(3) + 780) s += say([b.x, y], '順番は捨てる', C.orange);
      if (on(t, 4) && t >= B(4) + 800) s += say([k.x, y], '一番は、はがれる', C.green);
      if (t >= B(5)) s += say([k.x, y], t < B(5) + 450 ? '点を足して、並べる' : '合いそうな順に出る', C.green);
      s += note(20, 56, 304, '① 分けて数える', ['語に分けて、数に直す', '比べる・並べる・探す'], C.blue, ap(t, 1700, 300));
      s += note(348, 56, 304, '② 2 つの解析', ['形態素解析：分ける', '構文解析：つなぐ'], C.orange, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ n-gram', ['続く n 個をまとめる', '順番の手がかりが残る'], C.orange, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ ワンホットと BoW', ['ワンホット：1 つの語', 'BoW：1 つの文書の回数'], C.green, ap(t, B(3) + 900, 400));
      s += note(348, 158, 304, '⑤ TF-IDF', ['回数 × 珍しさ', 'その文書らしい語が高い'], C.green, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ 情報検索', ['合いそうな順に並べる', '言いかえは見つからない'], C.red, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_IN, S_MOR, S_SYN, S_NG, S_HOT, S_BOW, S_TI, S_IR, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：回数・全部の件数・出てくる件数を動かすと、点がどう変わるか ----
  const NS = [10, 100, 1000], WT = (v) => f2(Math.max(0, v)), PT = (n, w) => f2(n * Number(WT(w))); // 点は、画面に出した重みで掛ける（見えている数だけで検算できる）
  const lab = { title: '回数と珍しさを動かして、TF-IDF の点を見る', cam: CAM, layout: {},
    intro: '1 つの語について、文書の中の回数と、全部の件数、その語が出る件数を動かします。どれが点を大きく変えるかを見ます。',
    params: [{ k: 'tf', label: 'TF：この文書での回数', min: 0, max: 5, step: 1, v: 2, unit: ' 回' }, { k: 'n', label: '全部の文書の数', min: 0, max: 2, step: 1, v: 0, unit: '', show: (v) => `${NS[v].toLocaleString('en-US')} 件` }, { k: 'df', label: 'この語が出る文書の数', min: 1, max: 10, step: 1, v: 1, unit: ' 件' }],
    results(q) { const N = NS[q.n], w = lg(N, q.df); return [['渡す物', `${q.tf} 回・${N.toLocaleString('en-US')} 件中 ${q.df} 件`, 'say'], ['TF（回数）', String(q.tf)], ['全部 ÷ 出る件数', String(Number((N / q.df).toFixed(1)))], ['IDF（珍しさ）', WT(w)], ['TF-IDF の点', PT(q.tf, w), 'ans']]; },
    preds: [{ q: '2 回出る語がある。10 件中 1 件だけに出ていたのが、10 件全部に出るようになった。点は？', opts: ['0 点になる', '2 倍になる', '変わらない'], ans: 0, why: '10 ÷ 10 ＝ 1 で、IDF は 0。何回出ても、0 を掛けるので 0 点になる。どこにでもある語は、文書を見分ける役に立たない。', tryit: '回数を 2、全部を 10 件にして、出る文書の数を 1 から 10 に動かす' },
      { q: '1 回だけ出る語が、10 件中 1 件から、1,000 件中 1 件に変わった。点は？', opts: ['100 倍になる', '変わらない', '3 倍になる'], ans: 2, why: 'IDF は、10 を何回かけるとその数になるか。10 なら 1、1,000 なら 3。件数が 100 倍になっても、点は 3 倍で済む。', tryit: '回数を 1、出る文書の数を 1 にして、全部の文書の数を 1,000 件にする' }],
    draw: inked((q) => { const N = NS[q.n], w = lg(N, q.df), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }), nn = N.toLocaleString('en-US');
      return l2(270, 385) + l2(615, 735) + thing('tf', 180, y, .84, { w: 176, cols: [['TF', 88]], rows: [['この文書で'], [`${q.tf} 回`]], hl: 1 }) + thing('idf', 500, y, .84, { w: 220, cols: [['IDF', 110]], rows: [[`全部で ${nn} 件`], [`出るのは ${q.df} 件`], [`重み ${WT(w)}`]], hl: 2 }) + thing('pt', 820, y, .84, { w: 176, cols: [['TF-IDF', 88]], rows: [['点'], [PT(q.tf, w)]], hl: 1 }) +
        namer('tf', 180, 550, '回数') + namer('idf', 500, 550, '珍しさの重み') + namer('pt', 820, 550, '掛けた点') +
        note(20, 40, 470, '渡す物', [`この文書に ${q.tf} 回出る`, `全部で ${nn} 件のうち、${q.df} 件に出る`], C.blue) + note(530, 40, 450, 'TF-IDF の点', [`${q.tf} × ${WT(w)} ＝ ${PT(q.tf, w)}`, q.tf === 0 ? 'この文書に出ないので、0 点' : N === q.df ? 'どの文書にも出るので、0 点' : `IDF：10 を ${WT(w)} 回かけると ${Number((N / q.df).toFixed(1)).toLocaleString('en-US')}${Number.isInteger(N / q.df) && Number.isInteger(w) ? '' : ' くらい'}`], C.green); }) };

  // ---- やってみる：口コミから困り事を見つける語を選ぶ（この頁の中だけの模擬）。最後に、会議に出せる決め書が残る ----
  const AUX = ['の', 'が', 'た', 'を', 'と', 'に', 'です'], BASE = { はがれ: 'はがれる', はがれた: 'はがれる', 買っ: '買う', 買った: '買う', 届い: '届く', 届いた: '届く', 早く: '早い', 贈っ: '贈る', 贈った: '贈る' }; // 数える前に除いた語と、元の形
  const CARE = ['はがれる', '違う'];
  const WHERE = (w) => DOCS.map((d, i) => (d.k.includes(w) ? i + 1 : 0)).filter(Boolean).join('・');
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '客が困っている口コミを、毎朝、先に読みたい。どの語で探せばよいかを決めて、わけを会議に出せる決め書にして。',
    cards: ['show', 'split 1', 'df 靴', 'df はがれる', 'calc 底 0.7', 'choose はがれる', 'search 底 はがれる', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '1 件目はいくつの語に分かれるかと、そのわけを予想してから、口コミを見て分ける（show と split 1）', ok: (s) => !!s.f.show && !!s.f.split }, { t: '何件に出る語かと、そのわけを予想してから、2 つ以上の語を調べる（df 語）', ok: (s) => Object.keys(s.df).length >= 2 }, { t: '1 件目での TF-IDF の点を予想してから、自分で計算して、わけと比べる（calc 語 点）', ok: (s) => !!s.f.calc }, { t: '困り事を見つける語と、そのわけを予想してから、選ぶ（choose 語）', ok: (s) => !!s.f.pick }, { t: '並ぶ順と、そのわけを予想してから探し、決め書を出す（search 語 語 と sheet）', ok: (s) => !!s.f.search && !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で口コミを見て、split で分ける', k: 'd' }], hist: [], f: {}, df: {} }),
    metrics: (s) => ({ say: '客の口コミ', ans: s && s.f ? (s.f.sheet ? '決め書ができた' : s.f.pick ? '探す語を決めた' : '探す語を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m; const no = (w) => (AUX.includes(w) ? [o(`「${w}」は、つなぎの語なので、数える前に除いた`, 'e'), o('理由：どんな話の文にも使う語で、何の話かを表さない', 'h'), o('# 次の一手：何の話かを表す語を入れる。例：はがれる', 'd')] : BASE[w] ? [o(`「${w}」は、元の形「${BASE[w]}」にそろえて数えている`, 'e'), o(`# 次の一手：元の形で入れる。例：${BASE[w]}`, 'd')] : DOCS.some((d) => d.t.includes(w)) ? [o(`「${w}」は、口コミの文にはあるが、分けた 1 つの語ではない`, 'e'), o('# 次の一手：split で、どう分けたかを見る。例：split 1', 'd')] : [o(`「${w}」は、10 件の口コミに 1 回も出ない`, 'e'), o('# 次の一手：show の文にある語を、元の形で入れる。例：はがれる', 'd')]);
      if (c === 'show') { s.f.show = true; return { out: [o('口コミ 10 件', 'h'), ...DOCS.map((d, i) => o(`${i + 1}　${d.t}`)), o('# 次は split 1 で、1 件目を語に分ける', 'd')] }; }
      m = /^split (\d+)$/.exec(c);
      if (m) { const n = Number(m[1]); if (n < 1 || n > 10) return { out: [o('口コミは 1〜10 件目。例：split 1', 'e')] }; if (n === 1) s.f.split = true; const d = DOCS[n - 1];
        return { out: [o(`${n} 件目：${d.k.join('／')}`, 'h'), o('理由：形態素解析で分け、「の」「が」「た」のような、つなぎの語を除いて、元の形にそろえた'), o('# 次は df 靴 と df はがれる で、何件に出る語かを比べる', 'd')] }; }
      if (/^split/.test(c)) return { out: [o('split 何件目。例：split 1', 'e')] };
      m = /^df (\S+)$/.exec(c);
      if (m) { const w = m[1], n = df(w); if (!n) return { out: no(w) }; s.df[w] = n;
        return { out: [o(`「${w}」は、10 件のうち ${n} 件に出る（${WHERE(w)} 件目）`, 'h'), o(`IDF：log₁₀（10 ÷ ${n}）＝ ${f2(idf(w))}`), o(`理由：${n === 10 ? 'どの口コミにも出る語は、見分ける役に立たないので 0' : n === 1 ? '1 件だけの珍しい語なので、一番重い' : '出る件数が少ないほど、重くなる'}`), o(Object.keys(s.df).length < 2 ? '# 別の語も調べて、重みを比べる' : '# 次は calc 語 点。1 件目での点を、自分で計算する', 'd')] }; }
      if (/^df/.test(c)) return { out: [o('df 語。例：df はがれる', 'e')] };
      m = /^calc (\S+) (\d+(?:\.\d+)?)$/.exec(c);
      if (m) { const w = m[1]; if (!df(w)) return { out: no(w) }; const n = tf(w, 0), v = tfidf(w, 0), ex = `1 件目での回数 ${n} × 重み ${f2(idf(w))} ＝ ${f2(v)}`;
        if (Math.abs(Number(m[2]) - v) > .051) return { out: [o(`違う。1 件目での「${w}」は、${m[2]} 点ではない`, 'e'), o(`理由：TF-IDF は、回数だけでなく、珍しさも掛ける。「${w}」は 10 件中 ${df(w)} 件に出るので、重みは ${f2(idf(w))}`, 'h'), o(`# 次の一手：${n} × ${f2(idf(w))} を計算する`, 'd')] };
        s.f.calc = true; return { out: [o(`正しい：「${w}」は ${f2(v)} 点`, 'h'), o(`理由：${ex}`), o('# 次は choose 語 で、困り事を見つける語を選ぶ', 'd')] }; }
      if (/^calc/.test(c)) return { out: [o('calc 語 点。例：calc 底 0.7', 'e')] };
      m = /^choose (\S+)$/.exec(c);
      if (m) { const w = m[1]; if (Object.keys(s.df).length < 2) return { out: [o('まだ選べない。df で、2 つ以上の語を比べてから選ぶ', 'e')] }; const n = df(w); if (!n) return { out: no(w) };
        if (n === 10) return { out: [o(`違う。「${w}」で探すと、全部の口コミが出る`, 'e'), o('理由：10 件中 10 件に出るので、重みは 0。どれを先に読むか決まらない', 'h'), o('# 次の一手：出る件数が少なく、困り事を表す語を選ぶ', 'd')] };
        if (!CARE.includes(w)) return { out: [o(`違う。「${w}」だけでは、客が困っているかどうかが分からない`, 'e'), o(`理由：出るのは ${WHERE(w)} 件目。${w === '底' ? '「底が厚い」という、困り事でない口コミも混ざる' : '困り事を表す語ではない。珍しさの点が高くても、目的に合うとは限らない'}`, 'h'), o('# 次の一手：show の文を読み、困った事を表す語を選ぶ', 'd')] };
        s.f.pick = w; return { out: [o(`正しい：探す語を「${w}」に決めた`, 'h'), o(`理由：困り事を表し、10 件中 ${n} 件だけに出る（重み ${f2(idf(w))}）`), o('# 次は search 底 はがれる で、並ぶ順を見る', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 語。例：choose はがれる', 'e')] };
      m = /^search (.+)$/.exec(c);
      if (m) { const ws = [...new Set(m[1].split(' '))], ok = ws.filter((w) => df(w)); if (!ok.length && ws.some((w) => AUX.includes(w) || BASE[w] || DOCS.some((d) => d.t.includes(w)))) return { out: no(ws.find((w) => AUX.includes(w) || BASE[w] || DOCS.some((d) => d.t.includes(w)))) }; if (!ok.length) return { out: [o(`「${ws.join('・')}」に合う口コミは 0 件`, 'e'), o('理由：語が同じでないと、見つけられない。言いかえを試す', 'h'), o('# 次の一手：show の文にある語で探す。例：search 底 はがれる', 'd')] };
        s.f.search = ok.join('・'); const r = search(ok).filter((x) => x.s > 0); if (!r.length) return { out: [o('どの口コミも 0 点で、順番が付かない', 'e'), o('理由：どれにも出る語なので、重みが 0 になる', 'h'), o('# 次の一手：珍しい語を足す。例：search 底 はがれる', 'd')] };
        return { out: [o('合いそうな順', 'h'), ...r.slice(0, 5).map((x) => o(`${x.d + 1} 件目　${f2(x.s)} 点　${DOCS[x.d].t}`)), o('理由：合った語の TF-IDF を足し、高い順に並べた'), ...(ok.length < ws.length ? [o(`数えなかった語：${ws.filter((w) => !ok.includes(w)).join('・')}`)] : []), o(s.f.pick ? '# 次は sheet で、会議に出す決め書にする' : '# 次は choose 語 で、毎朝使う語を選ぶ', 'd')] }; }
      if (/^search/.test(c)) return { out: [o('search 語 語。例：search 底 はがれる', 'e')] };
      if (c === 'sheet') { if (!s.f.pick) return { out: [o('まだ出せない。先に choose で、探す語を選ぶ', 'e')] }; if (!s.f.search) return { out: [o('まだ出せない。先に search で、並ぶ順を確かめる', 'e')] }; s.f.sheet = true; const w = s.f.pick;
        return { out: [o('口コミから困り事を見つける仕組みの決め書（会議に、そのまま出せる形）', 'h'), o('目的：客が困っている口コミを、毎朝、先に読んで返事をする'), o('分け方：形態素解析で語に分け、元の形にそろえる。店の商品名は、辞書に足す'), o('点の付け方：TF-IDF。どの口コミにも出る「靴」は 0 点になり、珍しい語が上に来る'), o(`探す語：${w}（10 件中 ${df(w)} 件）。困り事の語は、店の人が選ぶ`), o('言いかえ：「裏がめくれた」のような別の言い方は漏れる。月に 1 度、漏れた語を足す'), o('確かめ方：50 件を人が読み、見つけた割合（再現率）と、出した物の正しさ（適合率）を数える'), o('個人情報：名前・電話番号・注文番号は、数える前に消す'), o('決める人：探す語は店長、毎朝の返事と、漏れた語の記録は口コミの係'), o('# 件数や担当は例。自分の会社の数に書き替えて使う', 'd'), o('結果：どの語で、なぜ探すかを、だれにでも説明できる決め書になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, df: {} }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ split 数 ／ df 語 ／ calc 語 点 ／ choose 語 ／ search 語 語 ／ sheet ／ reset。例：df はがれる')] };
      return { out: [o('使えるのは show・split・df・calc・choose・search・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const ks = Object.entries(s.df).slice(-4), sp = !!s.f.split, pk = s.f.pick;
      return thing('doc', 140, 400, .78, { rows: sp ? [['靴', 'の', '底', 'が'], ['はがれ', 'た'], ['黒い', '靴', 'です']] : [['靴の底が'], ['はがれた'], ['黒い靴です']], gap: sp ? 1 : 0, box: sp, lit: pk === 'はがれる' ? { '1-0': C.yellow } : {} }) + thing('idf', 410, 400, .78, { w: 240, cols: [['語', 53], ['件数', 138], ['重み', 204]], rows: ks.length ? ks.map(([w, n]) => [w, String(n), f2(idf(w))]) : [['？', '？', '？']], hl: ks.findIndex(([w]) => w === pk) }) + thing('rank', 680, 400, .78, { w: 214, cols: [['口コミ', 65], ['点', 165]], rows: s.f.search ? search(s.f.search.split('・')).filter((x) => x.s > 0).slice(0, 4).map((x) => [`${x.d + 1} 件目`, f2(x.s)]) : [['？', '？']] }) +
        namer('doc', 140, 482, '1 件目の口コミ') + namer('idf', 410, 482, '調べた語') + namer('rank', 680, 482, '点の高い順') +
        note(24, 40, 772, '店長の頼み', ['客が困っている口コミを、毎朝、先に読みたい'], C.teal) +
        note(20, 506, 780, '決まった事', [[pk ? `探す語：${pk}` : '探す語：まだ', s.f.search ? `試した検索：${s.f.search.length > 24 ? `${s.f.search.slice(0, 24)}…` : s.f.search}` : '試した検索：まだ'].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '人の言葉をコンピュータで比べたい。最初にする事は？', opts: ['語に分けて、数に直す', '一番長い文だけを残す', '字を大きくして読ませる'], ans: 0, why: '文のままでは、計算できない。語に分けて数えると、比べる・並べる・探すができる。' },
    { k: 'pick', q: '「靴を買った」を、「靴（名詞）・を・買っ（動詞）・た」に分けて種類を付けた。この処理は？', opts: ['構文解析', '情報検索', '形態素解析'], ans: 2, why: '意味を持つ一番小さい単位に分け、種類を付けるのが形態素解析。構文解析は、分けた語のつながりを調べる。' },
    { k: 'pick', q: '「赤い花の皿」で、赤いのは花か、皿かを調べる処理は？', opts: ['形態素解析', '構文解析', 'ワンホットベクトル'], ans: 1, why: 'どの語がどの語にかかるかを調べるのが、構文解析。この文は 2 通りにつなげるので、前後の文も見て決める。' },
    { k: 'pick', q: '「客・が・店・に・来た」の 5 語から、2-gram（n-gram の n が 2 の物）はいくつ取れる？', opts: ['5 つ', '4 つ', '10 個'], ans: 1, why: '続く 2 語の枠を、1 語ずつずらす。5 − 2 ＋ 1 ＝ 4 つ。好きな 2 語を選ぶ組（10 個）ではない。' },
    { k: 'pick', q: '語の一覧は、1 番が犬、2 番が猫、3 番が鳥。「鳥」のワンホットベクトルは？', opts: ['（0、0、1）', '（3、0、0）', '（1、1、1）'], ans: 0, why: '3 番目の場所だけを 1 にし、残りは 0。番号の 3 を、そのまま大きさとして使わない。' },
    { k: 'pick', q: 'BoW で表すと、見分けられなくなるのは？', opts: ['「犬が好き」と「猫が好き」', '「犬が走る」と「犬が走る。犬が寝る」', '「犬が猫を追う」と「猫が犬を追う」'], ans: 2, why: 'BoW は、語の回数だけを残す。3 つ目の組は、出てくる語も回数も同じで、順番だけが違う。' },
    { k: 'pick', q: '1 つの文書によく出て、ほかの文書にはほとんど出ない語。TF-IDF の点は？', opts: ['高くなる', '0 になる', '回数と同じになる'], ans: 0, why: '回数（TF）も珍しさ（IDF）も大きいので、掛けた点は高い。全部の文書に出る語は、IDF が 0 になる。' },
    { k: 'pick', q: '10 件の文書のうち、10 件全部に出る語が、ある文書に 5 回出た。IDF を log₁₀（全部 ÷ 出る件数）とすると、TF-IDF は？', opts: ['5', '0', '50'], ans: 1, why: '10 ÷ 10 ＝ 1 で、IDF は 0。5 × 0 ＝ 0。何回出ても、どこにでもある語は 0 点になる。' },
    { k: 'order', q: '口コミを探せるようにする。順に並べる', items: ['何のために探すかを決める', '名前や電話番号を消してから、語に分ける', '語ごとの回数と、出る件数を数える', 'TF-IDF で点を付け、高い順に並べる', '人が読んで、漏れた語を足す'], shuffled: ['TF-IDF で点を付け、高い順に並べる', '名前や電話番号を消してから、語に分ける', '人が読んで、漏れた語を足す', '何のために探すかを決める', '語ごとの回数と、出る件数を数える'], why: '正しい順は、目的 → 消して分ける → 数える → 点と順番 → 確かめて足す。目的が無いと、どの語を大事と見るかが決まらない。' },
    { k: 'pick', q: '語の一致で探す情報検索。見つけられないのは？', opts: ['型番「K-120」が書かれた説明書', '「値段」で探した時の、「価格」と書かれた頁', '「返品」で探した時の、「返品の方法」の頁'], ans: 1, why: '「値段」と「価格」は同じ意味でも、語が違うので 0 点。似た語も足して探すか、意味の近さで探す方法と比べる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「口コミから大事な語を見つける」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['大事な語は、回数だけでなく、珍しさも掛けて選びます', 'なぜなら、一番多い語は、どの口コミにも出る当たり前の語だからです', '例えば靴の店です。一番多い「靴」は 0 点になり、1 件だけに出た「はがれる」が一番になりました', 'だから、口コミを調べる時は、多い語の表だけで終わらせず、珍しい語も見てください'], shuffled: ['だから、口コミを調べる時は、多い語の表だけで終わらせず、珍しい語も見てください', '例えば靴の店です。一番多い「靴」は 0 点になり、1 件だけに出た「はがれる」が一番になりました', '大事な語は、回数だけでなく、珍しさも掛けて選びます', 'なぜなら、一番多い語は、どの口コミにも出る当たり前の語だからです'], why: '正しい順は、珍しさも掛ける → 多い語は当たり前だから → 靴の店の例 → だから珍しい語も見る。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「多い語のランキングがあれば、客の声は分かるのでは」。一番よい答えは？', opts: ['はい。多い語ほど大事だからです。上から 10 語だけを毎月の会議に出し、残りの語は、見なくても困りません', 'いいえ。語を数えても何も分からないからです。口コミは全部、人が 1 件ずつ読むしか方法がありません', 'それだけでは足りません。多い語は、どの口コミにも出る語だからです。珍しさも掛けた点で並べ、上の語の口コミを読んで確かめましょう'], ans: 2, why: '結論 → わけ → 次の一手の順で答える。ランキングを否定せず、足りない所と、足す手を言う。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「検索で 0 件なら、困っている客はいないのですね」。一番よい答えは？', opts: ['いるかもしれません。同じ語が無かっただけで、別の言い方をした客は出てこないからです。似た語も足して探し、一部は人が読んで確かめます', 'はい。0 件なら、困っている客は 1 人もいません。安心して、口コミを読むのをやめてください', '分かりません。検索の道具が決める事なので、だれにも確かめられません。次の月まで待ちましょう'], ans: 0, why: '0 点は「同じ語が無かった」という意味で、「関係が無い」ではない。確かめる手まで言うと、現場の人が動ける。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { doc: '文と語', head: '道具', cnt: '語ごとの回数', mor: '分けた語の表', dep: '語のつながり', uni: '1 語ずつの表', big: '続く語の表', list: '語の一覧', vec: '数の並び', bow: '回数の並び', tf: 'TF：回数', idf: 'IDF：珍しさ', pt: 'TF-IDF：点', staff: '口コミの係', rank: '点の高い順' };
  const Q1 = (h, n = 2, w = 200) => ({ w, cols: [[h, w / 2]], rows: Array.from({ length: n }, () => ['？']) }), DOG = ['犬', '猫', '鳥'];
  const PLAIN = { doc: { rows: [['靴の底がはがれた']] }, cnt: Q1('回数'), mor: Q1('語と種類', 3), dep: { ws: SOLE }, bow: Q1('回数', 3), tf: Q1('回数'), idf: Q1('重み'), pt: Q1('点'), rank: Q1('合いそうな順'), uni: Q1('1 語ずつ', 3), big: Q1('2-gram', 3), vec: Q1('並び', 3), list: Q1('語', 3) };
  const ALL = ['doc', 'dep', 'bow', 'pt'], T3 = ['tf', 'idf', 'pt'];
  const Q_FIG = [[1, ['doc', 'head', 'cnt']], [2, ['doc', 'head', 'mor'], (a) => ({ doc: { rows: [['靴', 'を', '買っ', 'た']], gap: 1.6, box: true }, mor: a ? { w: 180, cols: [['語', 50], ['種類', 130]], rows: [['靴', '名詞'], ['買っ', '動詞']] } : PLAIN.mor })],
    [3, ['doc', 'dep'], (a) => ({ doc: { rows: [['赤い', '花の', '皿']], gap: 1.6, box: true }, dep: { ws: ['赤い', '花の', '皿'], arcs: a ? [[0, 1, 1, C.orange], [0, 2, 1, C.orange]] : [] } })], [4, ['doc', 'big'], (a) => ({ doc: { rows: [['客', 'が', '店', 'に', '来た']], gap: 1.4, box: true, win: a ? [0, 2] : null }, big: a ? { w: 200, cols: [['2-gram', 100]], rows: grams(['客', 'が', '店', 'に', '来た'], 2).map((x) => [JO(x)]) } : Q1('2-gram', 1) })],
    [5, ['list', 'vec'], (a) => ({ list: { w: 180, cols: [['番号', 40], ['語', 125]], rows: DOG.map((w, i) => [String(i + 1), w]) }, vec: { w: 180, cols: [['場所', 45], ['「鳥」', 125]], rows: DOG.map((w, i) => [w, a ? String(+(i === 2)) : '？']) } })], [6, ['doc', 'bow'], (a) => ({ doc: { rows: a ? [['犬', 'が', '猫', 'を', '追う'], ['猫', 'が', '犬', 'を', '追う']] : [['？']], gap: 1, box: a }, bow: a ? { w: 234, cols: [['語', 45], ['上の文', 118], ['下の文', 193]], rows: [['犬', '1', '1'], ['猫', '1', '1'], ['追う', '1', '1']] } : PLAIN.bow })],
    [7, T3], [7, T3, (a) => (a ? { tf: { w: 176, cols: [['回数', 88]], rows: [['5 回']] }, idf: { w: 200, cols: [['重み', 100]], rows: [['10 ÷ 10'], ['→ 0']] }, pt: { w: 176, cols: [['点', 88]], rows: [['0 点']] } } : {})], [9, ALL], [8, ['staff', 'head', 'rank'], (a) => (a ? { rank: { w: 214, cols: [['頁', 65], ['点', 165]], rows: [['「価格」', '0']], bad: [[0, 1]] } } : {})], [9, ALL], [7, T3], [8, ['staff', 'head', 'rank']]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], n = ids.length, xs = n === 4 ? [128, 376, 624, 872] : n === 3 ? [180, 500, 820] : [310, 690], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' || OB[id].k === 'person' ? .92 : n === 4 ? .7 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '文を分けて数える', [no === 9 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    doc: { t: '客の口コミ', m: ['口コミ'], d: '靴の店に届いた、客の感想。この回のために作った 10 件で、1 件を 1 つの文書として数える。' },
    word: { t: '語', m: [], d: '数える時の、言葉の 1 つ 1 つ。' },
    tool: { t: '道具', m: [], d: '文を分ける、数える、探すなどの仕事をするプログラム。' },
    cnt: { t: '語ごとの回数', m: [], d: '10 件の口コミ全部で、その語が出た回数。' },
    morph: { t: '形態素', m: ['形態素'], d: '意味を持つ、一番小さい単位。「はがれた」なら「はがれ」と「た」。' },
    mora: { t: '形態素解析', m: ['形態素解析'], d: '文を一番小さい語の単位に分け、名詞や動詞などの種類を付けること。' },
    mor: { t: '分けた語の表', m: [], d: '語と、その種類（名詞・動詞など）と、元の形。' },
    syn: { t: '構文解析', m: ['構文解析'], d: '文の中の語が、どの語にかかるかを調べること。' },
    dep: { t: '語のつながり', m: [], d: '矢印の元の語が、矢印の先の語を説明している。' },
    uni: { t: '1 語ずつの表', m: [], d: '続きを見ずに、1 語ずつ数えた表。' },
    ngram: { t: 'n-gram', m: ['n-gram', '2-gram', '3-gram'], d: '続けて並ぶ n 個の語を、1 つのまとまりにした物。n は、まとめる個数。' },
    list: { t: '語の一覧', m: ['語の一覧'], d: '出てくる語を並べ、番号を付けた表。どの場所がどの語かを決める。' },
    vec: { t: 'ワンホットベクトル', m: ['ワンホットベクトル'], d: '1 か所だけが 1 で、残りが 0 の数の並び。1 つの語や、1 つの種類を表す。' },
    bow: { t: 'BoW（Bag-of-Words）', m: ['BoW', 'Bag-of-Words'], d: '1 つの文書を、どの語が何回出たかだけで表す方法。順番は捨てる。' },
    tf: { t: 'TF', m: [], d: '1 つの文書の中で、その語が出た回数。' },
    idf: { t: 'IDF', m: ['IDF'], d: '語の珍しさの重み。出てくる文書が少ないほど大きく、全部に出る語は 0。' },
    tfidf: { t: 'TF-IDF', m: ['TF-IDF'], d: '文書の中の回数に、語の珍しさを掛けた点。その文書らしい語ほど高い。' },
    ir: { t: '情報検索', m: ['情報検索'], d: 'たくさんの文書から求める物を探し、合いそうな順に並べること。' },
    query: { t: '探す語', m: ['探す語'], d: '探すために、検索の道具へ入れる語。' },
    staff: { t: '口コミの係', m: [], d: '客の口コミを読み、返事をする人。' },
    rank: { t: '点の高い順', m: [], d: '探す語に合った点の高い順に、口コミを並べた表。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-092', tab: '文を分けて数える', color: C.orange,
    kick: 'AI・機械学習 ・ 第 71 回 ／ 全 251 回', title: '文を分けて数える',
    goal: '文を分けて数え、大事な語を点数で選び、探す仕組みの決め書を会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['文と語', C.blue], ['いま見ている語', C.yellow], ['道具がしていること', C.orange], ['出てきた数・答え', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { docs: DOCS, tf, df, idf, tfidf, total, search, hot, bow, grams }, // 頁の中の計算（ai-092.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '文は、語に分けて数に直す。大事な語は、回数だけでなく、珍しさも掛けて選ぶ' });
})();
