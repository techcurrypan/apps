// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-023：次の語を当て続ける（全 10 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：言語処理の教科書（2026 年 8 月の草稿）と、PaLM・頼み方の調査・文の作り方の論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-020.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-023.test.ts が確かめる） ----
  // 小さな模型：店の返事 10 通を数え、「この語の次に、何が何回来たか」だけで次の語を当てる（本物は、前の文の全部から、大きな網で計算する）
  const CORP = [[['新しい', '箱', 'を', '送り', 'ます', '。'], 6], [['新しい', '箱', 'を', '渡し', 'ます', '。'], 1], [['新しい', '靴', 'を', '送り', 'ます', '。'], 1], [['新しい', '靴', 'を', '渡し', 'ます', '。'], 1], [['新しい', 'ひも', 'を', '送り', 'ます', '。'], 1]];
  const count = (w) => { const m = {}; for (const [r, n] of CORP) r.forEach((x, i) => { if (x === w && i + 1 < r.length) m[r[i + 1]] = (m[r[i + 1]] || 0) + n; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const norm = (v) => { const z = v.reduce((a, x) => a + x, 0); return v.map((x) => x / z); };
  // 温度：割合を 1/温度 乗してから、合計を 1 に直す（点を温度で割ってからソフトマックスに入れるのと同じ）。0 は、一番大きい物だけを選ぶ
  const heat = (ps, T) => (T === 0 ? ps.map((_, i) => (i === 0 ? 1 : 0)) : norm(ps.map((p) => p ** (1 / T))));
  const next = (w, T = 1) => { const c = count(w), p = heat(norm(c.map((x) => x[1])), T); return c.map((x, i) => [x[0], p[i]]); };
  // くじ：番号から決まる 0〜1 の数。同じ番号なら、いつも同じ答えになる
  const lot = (g, r, k) => (g * .37 + (r + 1) * [.6180339887, .7548776662][k % 2] + k * .13) % 1;
  const pick = (list, u) => { let s = 0; for (const [w, p] of list) { s += p; if (u < s) return w; } return list[list.length - 1][0]; };
  const write = (start, T, g, r) => { const out = [...start]; let k = 0; while (out[out.length - 1] !== '。' && out.length < 12) { const l = next(out[out.length - 1], T); out.push(l.length > 1 ? pick(l, lot(g, r, k++)) : l[0][0]); } return out; };
  const ten = (start, T, g = 1) => { const m = {}; for (let r = 0; r < 10; r++) { const w = write(start, T, g, r).join(''); m[w] = (m[w] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const pc = (p) => `${Math.round(p * 100)}%`;
  // パープレキシティ：正解に付けた割合を全部掛け、個数の分の根を取って、逆さにする
  const ppl = (ps) => ps.reduce((a, b) => a * b, 1) ** (-1 / ps.length), OLDP = [1 / 8, 1 / 2], NEWP = [1 / 2, 1 / 2];
  // 文脈の長さ：入る数から、規約と返事の分を引き、残りに、やりとりが何件入るか（やってみるの例の数）
  const ROOM = 8000, RULES = 5000, REPLY = 1000, TALK = 400, fits = (n) => RULES + REPLY + TALK * n;

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    doc: { k: 'doc', c: C.blue, term: 'doc' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    nxt: { k: 'any', c: C.green, term: 'nxt' },
    cut: { k: 'any', c: C.orange, term: 'token' },
    idt: { k: 'any', c: C.green, term: 'idt' },
    raw: { k: 'any', c: C.blue, term: 'nxt' },
    th: { k: 'any', c: C.orange, term: 'temp' },
    win: { k: 'any', c: C.green, term: 'win' },
    old: { k: 'any', c: C.orange, term: 'ppl' },
    neo: { k: 'any', c: C.green, term: 'ppl' },
    p1: { k: 'head', c: C.orange, term: 'palm' },
    p2: { k: 'head', c: C.orange, term: 'palm' },
    p3: { k: 'head', c: C.orange, term: 'palm' }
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
  const drawDoc = (ob, o = {}) => { BS = ob.s; const g = 5 * (o.gap || 0), rows = o.rows || [['新しい', '？']], n1 = rows[0].join('').length, z = Math.max(20, 17 / BS, rows.length > 1 ? 0 : Math.min(28, (214 - 5 * Math.max(1, o.gap || 0) * (rows[0].length - 1)) / n1)), y0 = rows.length > 2 ? 40 : rows.length > 1 ? 55 : 80; let s = '';
    rows.forEach((r, i) => { const len = r.reduce((n, w) => n + w.length * z, 0) + g * (r.length - 1), y = y0 + i * 40; let x = Math.max(6, (236 - len) / 2); const xs = [];
      r.forEach((w, j) => { const ww = w.length * z, c = (o.lit || {})[`${i}-${j}`]; xs.push([x, x + ww]); s += (c || (o.box && g > 1) ? `<rect x="${x - 1.5}" y="${y - z}" width="${ww + 3}" height="${z * 1.35}" rx="4" fill="${c || C.blue}" opacity="${c ? .55 : .18}"/>` : '') + tx(x, y, w, { z }); x += ww + g; });
      if (i === 0 && o.win) { const [a, n] = o.win, at2 = (v, e) => { const k = Math.min(Math.floor(v), xs.length - 1), m = Math.min(k + 1, xs.length - 1); return xs[k][e] + (xs[m][e] - xs[k][e]) * (v - k); }; s += `<rect x="${at2(a, 0) - 3}" y="${y - z - 4}" width="${at2(a + n - 1, 1) - at2(a, 0) + 6}" height="${z * 1.35 + 8}" rx="6" fill="none" stroke="${C.orange}" stroke-width="4"/>`; } });
    return drawBoard(ob, 236, 142, s, { ...o, c: C.blue }); };
  // 字の表：o.cols＝[[見出し, 真ん中の x], …]、o.rows＝[[字, …], …]、o.w：板の幅
  const drawT = (ob, o = {}) => drawTbl(ob, o.w || 200, o.cols || [['語', 100]], o.rows || [], { ...o, c: ob.c });
  // 割合の棒：o.bars＝[[字, 割合（null は、まだ）, 右の字（無ければ %）], …]、o.top：見出し、o.hl：光らせる行、o.lx：棒の左の端
  const drawBar = (ob, o = {}) => { BS = ob.s; const lx = o.lx || 76, full = 168 - lx; return drawBoard(ob, 236, 142, [].concat(o.hl ?? []).map((i) => (i >= 0 ? row(39 + i * 32, 220, C.yellow) : '')).join('') + tx(118, 27, o.top || '次の語', { a: 'middle' }) + `<path d="M10 34H226" stroke="${INKC}" stroke-width="1.4"/>` +
    o.bars.map(([w, v, r], i) => { const y = 43 + i * 32; return tx(12, y + 18, w) + (v === null ? '' : `<rect x="${lx}" y="${y + 1}" width="${Math.max(1, v * full).toFixed(1)}" height="19" rx="4" fill="${o.bc || C.green}" stroke="${INKC}" stroke-width="1.2"/>`) + tx(227, y + 18, v === null ? '？' : r ?? pc(v), { a: 'end' }); }).join(''), { ...o, c: ob.c }); };
  // 温度計：o.th：温度（0〜2）
  const drawTh = (ob, o = {}) => { BS = ob.s; const h = 12 + o.th * 36; return drawBoard(ob, 206, 142, `<rect x="42" y="14" width="22" height="94" rx="11" fill="#fffdf8" ${SK}/><rect x="46" y="${(110 - h).toFixed(1)}" width="14" height="${h.toFixed(1)}" fill="${C.red}"/><circle cx="53" cy="114" r="17" fill="${C.red}" ${SK}/>` + [0, 1, 2].map((v) => `<path d="M68 ${98 - v * 36}h8" stroke="${INKC}" stroke-width="1.8"/>` + tx(82, 104 - v * 36, String(v))).join('') + tx(152, 62, '温度', { a: 'middle' }) + tx(152, 96, o.tv ?? String(Math.round(o.th * 10) / 10), { a: 'middle', z: 30 }), { ...o, c: ob.c }); };
  const drawAny = (ob, o = {}) => (o.bars ? drawBar(ob, o) : 'th' in o ? drawTh(ob, o) : drawT(ob, o));
  const DRAW = { doc: drawDoc, head: drawHead, any: drawAny };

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

  const bars = (list, n = 9) => list.map(([w, p], i) => [w, i < n ? p : null]);
  const T2 = (a, b, rows, o = {}) => ({ w: o.w || 206, cols: [[a, o.x1 || 52], [b, o.x2 || 146]], rows, ...o });
  const one = (h, rows, o = {}) => ({ w: o.w || 206, cols: [[h, (o.w || 206) / 2]], rows: rows.map((x) => [x]), ...o });
  const D = (words, o = {}) => ({ rows: [words], gap: 1.6, box: true, ...o });
  const last = (n) => ({ [`0-${n - 1}`]: C.yellow });
  const NEW = next('新しい'), WO = next('を'), H5 = next('新しい', .5), H20 = next('新しい', 2);

  // 1：LLM
  const S_LM = { kind: 'intro', short: 'LLMとは', title: 'LLM：次に来る語を当てることを、大量の文で学んだ網', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'LLM とは、次に来る語を当てることを、大量の文で学んだ大きな網',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '途中までの文', ans: '次に来る語' },
    now: [[0, '結論：次に来る語を当てる、大きな網', '大規模言語モデル（LLM）とは、次に来る語を当てる事を大量の文で学んだ網（計算をつないだ仕組み）です。返事を書く AI を提案できます。'],
      [B(1), '理由：当てるには、知識が要るから', '「靴の底が」の次を当てるには、言葉の決まりも、靴の事も要ります。大量の文で練習するうちに、どちらも身に付きます。'],
      [B(2), '具体例：返事の続きを、割合で出す', `返事 10 通を数えた小さな模型の例です。「新しい」の次は、箱が ${pc(NEW[0][1])}、靴が ${pc(NEW[1][1])}、ひもが ${pc(NEW[2][1])} と出ました。`],
      [B(3), '具体例：質問の続きが、答えになる', '「箱が破れた。どうする？」と渡すと、その続きとして「新しい箱を送ります」と書きます。答える事も、続きを当てる事です。'],
      [B(4), '具体例：「大規模」は、数と文の多さ', '練習で直す数が、何千億個もある物もあります。読む文も、人が一生で読む量を、はるかに超えます。'],
      [B(5), '結論：だから、当てる力で文を書く', 'LLM は、次に来そうな語を選んで文を書きます。来そうな語と、正しい語は、同じとは限りません。']],
    paras: [p('<b>結論：</b><b>LLM</b> とは、次に来る語を当てることを、大量の文で学んだ網です。Large Language Model の頭文字で、日本語では<b>大規模言語モデル</b>と言います。<b>網</b>は、数を掛けて足す計算を何段もつないだ物です。途中までの文が<b>渡す物</b>、次に来る語の割合が<b>出てくる物</b>です。中身の多くは、第 59 回の Transformer です。', 0),
      p('<b>理由：</b>次の語を当てる練習は簡単そうに見えます。でも、「店の住所は」の次を当てるには事実が、「高いのに、すぐ」の次を当てるには気持ちの流れが要ります。', B(1)),
      p('<b>具体例：</b>この回の割合は、店の返事 10 通を数えて作った、小さな模型の答えです。模型は直前の 1 語しか見ません。本物の LLM は、前の文の全部から計算します。', B(2)),
      p('<b>結論：</b>LLM は、しまってある答えを探して出す物ではありません。だから、見た事の無い質問にも文を返せますが、もっともらしい誤りも書きます。', B(5))],
    callout: ['似た言葉との区別', '検索は、ある文書を探して見せます。LLM は、次に来る語を選びながら、新しく文を書きます。出てきた文が、どこかに書いてあるとは限りません。'],
    changes: [['+', 'LLM が何を学んだ網かを、1 文で言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w3 = on(t, 3), w4 = on(t, 4), n = t < B(1) ? (t >= 1850 ? 3 : 0) : on(t, 2) ? stepN(t, B(2) + 850, 3, 150) : 3, k4 = w4 ? stepN(t, B(4) + 350, 2, 450) : 0;
      const nx = w1 ? { lx: 100, bars: [['はがれた', t >= B(1) + 400 ? .95 : null, '合う'], ['歌った', t >= B(1) + 750 ? .02 : null, '合わない']], hl: t >= B(1) + 400 ? 0 : -1 } : w3 ? one('続き', [t >= B(3) + 900 ? '新しい箱を' : '？', t >= B(3) + 900 ? '送ります' : '？'], { hl: t >= B(3) + 900 ? [0, 1] : -1 }) : w4 ? T2('多い物', '数', [['直す数', k4 > 0 ? '何千億' : '？'], ['読む文', k4 > 1 ? '何千億語分' : '？']], { w: 226, x1: 46, x2: 156, hl: k4 - 1 }) : { bars: bars(NEW, n), hl: on(t, 2) && n > 2 ? 0 : -1 };
      const doc = w1 ? D(['靴', 'の', '底', 'が']) : w3 ? { rows: [['箱が破れた。'], ['どうする？']] } : D(['新しい', '？'], { lit: { '0-1': C.yellow } });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc, head: { lit: (t >= 1400 && t < B(1)) || (t >= B(2) && t < B(5)) }, nxt: nx } }), [d, w3 ? '客の質問' : '途中までの文'], [m, on(t, 2) ? '数えた小さな模型' : 'LLM'], [r, w1 ? '次に来るのは？' : w3 ? '質問の続き' : w4 ? '「大規模」の中身' : '次に来る語の割合']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '途中までの文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '次の語', C.green, { w: '割合', term: 'nxt' });
      if (w1 && t >= B(1) + 900) s += say([r.x, TOP], '言葉と物事の知識が要る', C.orange);
      if (on(t, 2)) s += send(t, B(2), 400, a, z, '新しい', C.blue, { w: '文', term: 'doc' }) + send(t, B(2) + 420, 400, out, y, '次の語', C.green, { w: '割合', term: 'nxt' }) + (n > 2 && t >= B(2) + 1180 ? say([r.x, TOP], '一番は、箱', C.green) : '');
      if (w3) s += send(t, B(3), 430, a, z, '質問', C.blue, { w: '質問', term: 'doc' }) + send(t, B(3) + 450, 430, out, y, '続き', C.green, { w: '続き', term: 'nxt' }) + (t >= B(3) + 950 ? say([r.x, TOP], '続き ＝ 答え', C.green) : '');
      if (w4 && k4 > 1) s += say([m.x, TOP], 'だから「大規模」', C.orange);
      if (t >= B(5) + 200) s += say([r.x, TOP], '来そうな語を選ぶ', C.green);
      s += cl(t, 'LLM ＝ 次に来る語を当てることを、大量の文で学んだ大きな網', '日本語では、大規模言語モデル。文章を書く AI の中身', '来そうな語が、正しい語とは限らない');
      s += reason(t, '次を当てるには、言葉の決まりと、物事の知識が要るから', '「靴の底が」→「はがれた」。大量の文で練習するうちに、どちらも身に付く');
      s += eg(t, 2, '返事の続き', ['「新しい」の次は', `箱 ${pc(NEW[0][1])}・靴 ${pc(NEW[1][1])}・ひも ${pc(NEW[2][1])}`], C.green) + eg(t, 3, '質問の続き', ['箱が破れた。どうする？', '→ 新しい箱を送ります'], C.green) + eg(t, 4, '大規模', ['直す数：何千億個の物も', '読む文：人の一生より多い'], C.orange);
      return s; }) };

  // 2：トークン
  const CUT = ['靴', 'ひも', 'が', '切れた'], CHARS = CUT.join('').length, NO = { 靴: 41, ひも: 87, が: 3, 切れた: 65 }; // 番号は例
  const S_TK = { kind: 'mech', short: 'トークン', title: 'トークン：LLM が文を読み書きする時の、1 つ分', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'トークンとは、LLM が文を読み書きする時の、語か語のかけらの 1 つ分',
    layout: Z3(['doc', .84], ['cut', .84], ['idt', .84]), metrics: { say: '文', ans: '番号の並び' },
    now: [[0, '結論：文を、語か語のかけらに分ける', 'トークンとは、LLM が文を読み書きする時の 1 つ分です。語そのものの事も、語のかけらの事もあります。'],
      [B(1), '理由：語だけでも、字だけでも、困るから', '語のままだと、種類が多すぎて、新しい語が読めません。1 字ずつだと、並びが長くなります。間を取って、よく出る形で分けます。'],
      [B(2), `具体例：${CHARS} 文字が、${CUT.length} トークンになる`, `「靴ひもが切れた」を分けると、${CUT.length} つになりました。1 文字が 1 トークンとは、限りません。`],
      [B(3), '具体例：トークンごとに、番号が付く', `靴は ${NO.靴} 番、ひもは ${NO.ひも} 番、のように番号に替えます。LLM が受け取るのは、字ではなく、この番号の並びです。`],
      [B(4), '具体例：新しい語も、かけらで読める', '表に無い「ニューレザー」も、「ニュー」と「レザー」に分ければ読めます。初めての品の名前でも、止まりません。'],
      [B(5), '結論：だから、長さはトークンで数える', 'LLM に渡せる長さも、料金も、多くはトークンの数で決まります。分け方は、モデルごとに違います。']],
    paras: [p('<b>結論：</b><b>トークン</b>は、もともと「しるし・代わりの札」という意味です。この回で「次の語」と言う時は、正しくは「次のトークン」の事です。', 0),
      p('<b>理由：</b>第 71 回の形態素解析は、人が作った辞書で語に分けました。LLM の分け方は、大量の文の中で、よく並んで出る字の組から、自動で決めます。', B(1)),
      p('<b>具体例：</b>ここの分け方と番号は、手で決めた例です。実際の分け方は、使うモデルの提供元が出している、数える道具で確かめます。', B(2)),
      p('<b>結論：</b>同じ中身でも、日本語と英語では、トークンの数が違います。見積もりは、文字の数ではなく、使うモデルで数えたトークンの数で行います。', B(5))],
    callout: ['間違えやすい所', '「1 トークン ＝ 1 文字」も「1 トークン ＝ 1 語」も、決まりではありません。短い語は 1 つ、長い語やまれな語は、いくつかに分かれます。'],
    changes: [['+', '文の長さを、文字ではなくトークンで数えるわけを言える']],
    draw: fixed((t) => { const q = D3('doc', 'cut', 'idt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const w1 = on(t, 1), w4 = on(t, 4), w2 = on(t, 2), k1 = w1 ? stepN(t, B(1) + 250, 3, 300) : 0, gap = w2 ? 1.6 * P(t, B(2) + 100, 600) : t < B(1) ? 1.6 * P(t, 900, 450) : t >= B(3) ? 1.6 : 0, n3 = t < B(1) ? (t >= 1850 ? 4 : 0) : on(t, 3) ? stepN(t, B(3) + 450, 4, 180) : w1 || w2 ? 0 : 4, k4 = t >= B(4) + 550;
      const doc = w4 ? { rows: [['ニュー', 'レザー']], gap: k4 ? 2.4 : 0, box: true } : { rows: [CUT], gap, box: true };
      const cut = w1 ? T2('分け方', 'どうなる', [['語', k1 > 0 ? '新語が読めない' : '？'], ['1 字', k1 > 1 ? '長くなる' : '？'], ['かけら', k1 > 2 ? 'ちょうどよい' : '？']], { w: 262, x1: 42, x2: 168, hl: k1 - 1 }) : w4 ? one('トークン', [k4 ? 'ニュー' : '？', k4 ? 'レザー' : '？'], { hl: k4 ? [0, 1] : -1 }) : w2 ? T2('数え方', '数', [['文字', t >= B(2) + 700 ? String(CHARS) : '？'], ['トークン', t >= B(2) + 900 ? String(CUT.length) : '？']], { w: 220, x1: 60, x2: 164, hl: t >= B(2) + 900 ? 1 : -1 }) : one('トークン', CUT.map((x) => (t < 1400 ? '？' : x)), { hl: on(t, 3) ? n3 - 1 : -1 });
      const idt = w4 ? T2('トークン', '番号', [['ニュー', t >= B(4) + 800 ? '58' : '？'], ['レザー', t >= B(4) + 800 ? '93' : '？']], { x1: 60, x2: 158, w: 214 }) : T2('語', '番号', CUT.map((w, i) => [w, i < n3 ? String(NO[w]) : '？']), { hl: on(t, 3) ? n3 - 1 : -1 });
      let s = named(link(d, m, 125, w1 ? 138 : 118) + link(m, r, w1 ? 138 : 118, 118) + scene({ of: { doc, cut, idt } }), [d, w4 ? '初めての品の名前' : '読ませる文'], [m, w1 ? '分け方を比べる' : w2 ? '数えた数' : 'トークンに分ける'], [r, 'トークンの番号']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, ...ex, '番号', C.green, { w: '番号', term: 'idt' });
      if (w1 && k1 > 2) s += say([m.x, TOP], 'かけらが、ちょうどよい', C.green);
      if (w2 && t >= B(2) + 950) s += say([m.x, TOP], `${CHARS} 文字 → ${CUT.length} トークン`, C.green);
      if (on(t, 3)) s += send(t, B(3), 430, ...ex, 'トークン', C.orange, { w: '靴', term: 'token' }) + (n3 > 3 && t >= B(3) + 1050 ? say([r.x, TOP], '字ではなく、番号', C.green) : '');
      if (w4 && t >= B(4) + 850) s += say([m.x, TOP], '表に無い語も、読める', C.green);
      if (t >= B(5) + 200) s += say([m.x, TOP], '長さは、トークンの数', C.green);
      s += cl(t, 'トークン ＝ LLM が文を読み書きする時の、語か語のかけらの 1 つ分', '文 → トークンに分ける → 番号に替える → LLM が読む', '分け方は、モデルごとに違う');
      s += reason(t, '語のままだと種類が多すぎ、1 字ずつだと長くなるから', '間を取って、よく並んで出る字の組で分ける。語が 1 つのまま残る事も多い');
      s += eg(t, 2, `${CHARS} 文字 → ${CUT.length} つ`, [CUT.join('｜'), '1 文字 ＝ 1 つではない'], C.orange) + eg(t, 3, '番号にする', [`靴 → ${NO.靴}、ひも → ${NO.ひも}`, 'LLM は、番号を受け取る'], C.green) + eg(t, 4, '新しい語', ['ニュー｜レザー', 'かけらに分けて読む'], C.orange);
      return s; }) };

  // 3：Next token prediction
  const HID = CORP[0][0];
  const S_NP = { kind: 'mech', short: '次を当てる', title: 'Next token prediction：次を隠して当て、答え合わせをする', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'Next token prediction とは、次のトークンを当て、外れた分だけ直す練習',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '練習の文', ans: '次の語の割合' },
    now: [[0, '結論：次を隠して当て、直していく', 'Next token prediction とは、文の途中で次のトークンを当て、正解と比べて直す練習です。LLM の学びの中心です。'],
      [B(1), '理由：正解を、人が付けなくてよいから', '正解は、その文の次のトークンです。文さえあれば、問題と正解がいくらでも作れます。だから、大量の文で練習できます。'],
      [B(2), '具体例：10 通の返事で、次を数える', '店の返事 10 通で「新しい」の次を見ると、箱が 7 通、靴が 2 通、ひもが 1 通でした。'],
      [B(3), '具体例：数を、割合に直す', `10 で割ると、箱 ${pc(NEW[0][1])}、靴 ${pc(NEW[1][1])}、ひも ${pc(NEW[2][1])} です。小さな模型が、次を当てられるようになりました。`],
      [B(4), '具体例：文の、どの所でも練習する', `「を」の次は、送りが ${pc(WO[0][1])}、渡しが ${pc(WO[1][1])} です。1 つの文から、当てる問題がいくつも作れます。`],
      [B(5), '結論：だから、文だけで賢くなる', '本物は、数える代わりに、正解の割合が上がるように網の数を少しずつ直します。練習の文の誤りや偏りも、写ります。']],
    paras: [p('<b>結論：</b><b>Next token prediction</b> の Next は「次の」、prediction は「予測」です。日本語では、次トークン予測と言います。', 0),
      p('<b>理由：</b>第 22 回の教師あり学習では、人が正解を付けました。ここでは、文そのものが正解を持っています。このような学び方を、<b>自己教師あり学習</b>と言います。', B(1)),
      p('<b>具体例：</b>数えるだけの模型は、10 通に出てこない続きを、全部 0% にします。本物の網は、似た文から計算するので、見た事の無い文でも、続きに割合を付けられます。', B(3)),
      p('<b>結論：</b>第 59 回の Masked Attention は、この練習で、先の答えを見えなくするための物です。この練習だけを終えた LLM は、続きを書く事は得意でも、頼みを聞くのは苦手です。直し方は、第 97 回で学びます。', B(5))],
    callout: ['試験での問われ方', '「LLM の事前の練習には、人が付けた正解が必ず要る」は誤りです。次のトークンが、そのまま正解になります。'],
    changes: [['+', '正解を付けずに練習できるわけを、10 通の返事で示せる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w2 = on(t, 2), wo = on(t, 4), n = w2 ? stepN(t, B(2) + 200, 3, 300) : 3, show = t < B(1) ? t >= 1850 : true, open = w1 && t >= B(1) + 600;
      const doc = wo ? D(['箱', 'を', '？'], { lit: { '0-2': C.yellow } }) : w1 ? D(['新しい', open ? '箱' : '？', 'を'], { lit: { '0-1': open ? C.green : C.yellow } }) : w2 ? { rows: [['新しい', ['箱', '靴', 'ひも'][Math.max(0, n - 1)]]], gap: 1.6, box: true, lit: { '0-1': C.yellow } } : D(['新しい', '？'], { lit: { '0-1': C.yellow } });
      const nx = w1 ? one('正解', [open ? '箱' : '？'], { hl: open ? 0 : -1 }) : w2 ? T2('次の語', '通', count('新しい').map(([w, c], i) => [w, i < n ? String(c) : '？']), { hl: n - 1 }) : wo ? { bars: bars(WO, t >= B(4) + 850 ? 9 : 0), hl: t >= B(4) + 850 ? 0 : -1 } : { bars: on(t, 3) ? NEW.map(([w, p]) => [w, t < B(3) + 200 ? null : p * P(t, B(3) + 200, 600), t < B(3) + 800 ? '' : pc(p)]) : bars(NEW, show ? 9 : 0) };
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc, head: { lit: (t >= 1400 && t < B(1)) || w2 || wo }, nxt: nx } }), [d, w1 ? '文が、正解を持つ' : w2 ? '10 通の返事' : '次を隠した文'], [m, w2 || on(t, 3) || wo ? '数える小さな模型' : 'LLM'], [r, w1 ? '答え合わせ' : w2 ? '次に来た回数' : wo ? '「を」の次' : '「新しい」の次']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '次を隠した文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '次の語', C.green, { w: '割合', term: 'nxt' });
      if (open && t >= B(1) + 800) s += say([d.x, TOP], '次の語が、正解', C.green);
      if (w2 && n > 2 && t >= B(2) + 950) s += say([r.x, TOP], '合わせて 10 通', C.green);
      if (on(t, 3) && t >= B(3) + 900) s += say([r.x, TOP], '7 ÷ 10 ＝ 70%', C.green);
      if (wo) s += send(t, B(4), 400, a, z, '箱を', C.blue, { w: '文', term: 'doc' }) + send(t, B(4) + 420, 400, out, y, '次の語', C.green, { w: '割合', term: 'nxt' }) + (t >= B(4) + 950 ? say([r.x, TOP], '別の所も、問題になる', C.green) : '');
      if (t >= B(5) + 200) s += say([m.x, TOP], '文だけで、練習できる', C.green);
      s += cl(t, 'Next token prediction ＝ 次のトークンを当て、直していく練習', '次を隠す → 当てる → 正解と比べる → 数を直す、のくり返し', '練習の文の誤りや偏りも写る');
      s += reason(t, '次のトークンが正解になるので、人が正解を付けなくてよいから', '文さえあれば、問題と正解がいくらでも作れる。だから、大量の文で練習できる');
      s += eg(t, 2, '次を数える', ['「新しい」の次は', '箱 7・靴 2・ひも 1（通）'], C.green) + eg(t, 3, '割合に直す', ['10 で割る', `箱 ${pc(NEW[0][1])}・靴 ${pc(NEW[1][1])}・ひも ${pc(NEW[2][1])}`], C.green) + eg(t, 4, '別の所でも', ['「を」の次は', `送り ${pc(WO[0][1])}・渡し ${pc(WO[1][1])}`], C.green);
      return s; }) };

  // 4：自己回帰の生成・文章生成
  const G = HID, NX4 = (w) => ({ bars: bars(next(w)), hl: 0 });
  const S_AR = { kind: 'mech', short: '足して続ける', title: '自己回帰の生成：出した語を足して、また次を当てる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '自己回帰の生成とは、出したトークンを文に足し、また次を当てる書き方',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: 'ここまでの文', ans: '足す語' },
    now: [[0, '結論：1 つ出しては足し、また当てる', '自己回帰の生成とは、出したトークンを文の後ろに足し、また次を当てる書き方です。くり返すと、文になります。'],
      [B(1), '理由：次の語は、前の語で決まるから', '「箱」と書いたか「靴」と書いたかで、その後は変わります。自分が書いた物を読み直しながら、次を選びます。'],
      [B(2), '具体例：「箱」を足す', `「新しい」の次は、箱が ${pc(NEW[0][1])} で一番なので、足します。この模型は直前の 1 語だけ、本物の LLM は前の文の全部を見ます。`],
      [B(3), '具体例：「を」「送り」と続ける', `同じ事をくり返します。「箱」の次は「を」、「を」の次は送りが ${pc(WO[0][1])} で一番です。`],
      [B(4), '具体例：終わりの印で、止まる', '「ます」「。」と続き、ここで終わりました。本物の LLM は、終わりを表す特別なトークンを選ぶと、書くのを止めます。'],
      [B(5), '結論：だから、返事も要約も書ける', '新しい文を作る仕事を、文章生成と言います。先に出した誤りの上に続きを書くので、誤りが続く事もあります。']],
    paras: [p('<b>結論：</b>「自己」は自分、「回帰」は前の値から次の値を求める事です。自分が出した物を、次の入力に使うので、<b>自己回帰</b>と言います。', 0),
      p('<b>理由：</b>LLM の答えが、画面に少しずつ出てくるのを見た事があるかもしれません。飾りではなく、1 トークンずつ作っているためです。', B(1)),
      p('<b>具体例：</b>1 トークンを出すたびに、網の計算が 1 回要ります。返事が 100 トークンなら 100 回です。長い返事ほど、時間がかかります。', B(4)),
      p('<b>結論：</b><b>文章生成</b>は、返事・要約・翻訳・案出しのように、新しい文を作る仕事の名前です。自己回帰の生成は、その作り方の名前です。基本の形では、一度出したトークンは消しません。', B(5))],
    callout: ['似た言葉との区別', '文章生成は「何をするか」、自己回帰の生成は「どう作るか」です。自己回帰でない作り方もありますが、今の LLM の多くは自己回帰です。'],
    changes: [['+', '文が 1 トークンずつ伸びる様子を、順に言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const len = t < B(1) ? 1 + (t >= 1850) : on(t, 1) ? 2 : on(t, 2) ? 1 + (t >= B(2) + 900) : on(t, 3) ? 2 + (t >= B(3) + 350) + (t >= B(3) + 900) : on(t, 4) ? 4 + (t >= B(4) + 350) + (t >= B(4) + 800) : 6, sw = on(t, 1) && t >= B(1) + 550, words = on(t, 1) ? ['新しい', sw ? '靴' : '箱', '？'] : G.slice(0, len);
      const from = on(t, 1) ? null : on(t, 3) ? (t < B(3) + 450 ? '箱' : 'を') : on(t, 4) ? (t < B(4) + 450 ? '送り' : 'ます') : t < B(3) ? '新しい' : null, rowsDoc = len > 3 && !on(t, 1) ? [G.slice(0, 3), G.slice(3, len)] : [words];
      const nx = on(t, 1) ? T2('前の語', 'その後', [['箱', t >= B(1) + 300 ? '破れにくい' : '？'], ['靴', t >= B(1) + 750 ? '歩きやすい' : '？']], { w: 226, x1: 42, x2: 156, hl: t >= B(1) + 750 ? 1 : t >= B(1) + 300 ? 0 : -1 }) : from ? NX4(from) : one('できた文', ['新しい箱を', '送ります。'], { hl: [0, 1] });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc: { rows: rowsDoc, gap: 1.6, box: true, lit: on(t, 1) ? { '0-1': C.yellow } : t >= B(5) ? {} : len > 3 ? { [`1-${len - 4}`]: C.yellow } : last(len) }, head: { lit: t >= B(2) && t < B(5) }, nxt: nx } }), [d, 'ここまでの文'], [m, t >= B(2) && t < B(5) ? '数えた小さな模型' : 'LLM'], [r, on(t, 1) ? '前の語で、変わる' : from ? `「${from}」の次` : '文章生成の答え']);
      const back = (t0, w) => send(t, t0, 420, [r.x, 262], [d.x, 262], '後ろに足す', C.green, { w, h: 60, term: 'nxt' });
      if (t < B(1)) s += send(t, 950, 420, a, z, 'ここまでの文', C.blue, { w: '文', term: 'doc' }) + back(1420, '箱');
      if (sw && t >= B(1) + 850) s += say([d.x, TOP], '書いた語で、続きが変わる', C.orange);
      if (on(t, 2)) s += send(t, B(2), 420, a, z, '新しい', C.blue, { w: '文', term: 'doc' }) + back(B(2) + 450, '箱') + (t >= B(2) + 950 ? say([d.x, TOP], '「箱」を足した', C.green) : '');
      if (on(t, 3)) s += (t < B(3) + 350 ? send(t, B(3), 340, [r.x, 262], [d.x, 262], '後ろに足す', C.green, { w: 'を', h: 60, term: 'nxt' }) : back(B(3) + 470, '送り')) + (t >= B(3) + 950 ? say([d.x, TOP], '「を」「送り」も足した', C.green) : '');
      if (on(t, 4) && len > 5 && t >= B(4) + 900) s += say([d.x, TOP], '「。」で終わり', C.green);
      if (t >= B(5) + 200) s += say([r.x, TOP], '新しい文が、できた', C.green);
      s += cl(t, '自己回帰の生成 ＝ 出したトークンを足し、また次を当てる書き方', '新しい文を作る仕事が「文章生成」。その作り方が「自己回帰」', '先の誤りの上に、続きを書く');
      s += reason(t, '次の語は、前に書いた語で決まるから', '「箱」なら箱の話、「靴」なら靴の話が続く。書いた物を読み直して、次を選ぶ');
      s += eg(t, 2, '1 つ目', ['新しい → 箱', '文の後ろに足す'], C.green) + eg(t, 3, '2 つ目・3 つ目', ['箱 → を', 'を → 送り'], C.green) + eg(t, 4, '終わり', ['送り → ます → 。', '終わりの印で止まる'], C.green);
      return s; }) };

  // 5：温度
  const TB = (l, n = 9) => ({ bars: bars(l, n) }), T10 = ten(['新しい'], 2), T00 = ten(['新しい'], 0);
  const S_TM = { kind: 'mech', short: '温度', title: '温度：答えのばらつきを決める、つまみ', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '温度とは、次の語の選び方を、手堅くするか、ばらつかせるかを決める数',
    layout: Z3(['raw', .84], ['th', .84], ['nxt', .84]), metrics: { say: '元の割合', ans: '変えた割合' },
    now: [[0, '結論：ばらつきを決める、つまみ', '温度とは、次の語を手堅く選ぶか、ばらつかせるかを決める数です。低いほど一番の語に集まり、高いほど散らばります。'],
      [B(1), '理由：割合から、くじのように選ぶから', '次の語は、割合に合わせて、くじのように選びます。同じ質問でも、選ぶ語が変わるので、答えが変わる事があります。'],
      [B(2), '具体例：温度 0.5 なら、箱に集まる', `温度を 0.5 に下げると、箱は ${pc(NEW[0][1])} から ${pc(H5[0][1])} に増えます。ひもは ${pc(H5[2][1])} まで減り、ほとんど出ません。`],
      [B(3), '具体例：温度 2 なら、ほかの語も出る', `温度を 2 に上げると、箱は ${pc(H20[0][1])} に減ります。靴は ${pc(H20[1][1])}、ひもは ${pc(H20[2][1])} に増えました。`],
      [B(4), '具体例：10 回頼んで、種類を数える', `同じ頼みを 10 回すると、温度 0 では ${T00.length} 種類、温度 2 では ${T10.length} 種類の返事が出ました。`],
      [B(5), '結論：だから、仕事で使い分ける', '決まった返事は低く、案出しは高くします。温度を 0 にしても、答えが正しくなるわけではありません。']],
    paras: [p('<b>結論：</b><b>温度</b>は、英語の temperature です。LLM を呼び出す時の設定で、練習で決まった網の数は変わりません。', 0),
      p('<b>理由：</b>いつも一番の語だけを選ぶ事もできます。論文では、そうすると、同じ言い回しをくり返す、味気ない文になりやすいと報告されました（2019 年）。', B(1)),
      p('<b>具体例：</b>温度 0.5 では、割合を 2 回掛けてから、合計が 1 になるように直します。70% は 0.7 × 0.7 ＝ 0.49、20% は 0.04、10% は 0.01 です。合計の 0.54 で割ると、約 91%・7%・2% になります。', B(2)),
      p('<b>結論：</b>温度 0 は、一番の語だけを選ぶ設定です。ただし、本物のサービスでは、0 にしても、いつも全く同じ文になるとは限りません。温度を変えられないモデルもあります。', B(5))],
    callout: ['間違えやすい所', '温度は、賢さや正しさのつまみではありません。元の割合で誤った語が一番なら、温度を下げるほど、同じ誤りをくり返します。'],
    changes: [['+', '仕事に合わせて、温度を高く・低くするわけを言える']],
    draw: fixed((t) => { const q = D3('raw', 'th', 'nxt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const mv = (a, b, t0) => a + (b - a) * P(t, t0, 550), T = t < B(1) ? 1 : on(t, 1) ? 1 : on(t, 2) ? mv(1, .5, B(2) + 100) : on(t, 3) ? mv(.5, 2, B(3) + 100) : on(t, 4) ? (t < B(4) + 550 ? 0 : 2) : 1, w1 = on(t, 1), w4 = on(t, 4), draws = ['箱', '靴', '箱'], k1 = w1 ? stepN(t, B(1) + 200, 3, 280) : 0;
      const nx = w1 ? T2('回', '選んだ語', draws.map((w, i) => [`${i + 1} 回目`, i < k1 ? w : '？']), { x1: 52, x2: 152, w: 214, hl: k1 - 1 }) : w4 ? T2('温度', '返事の種類', [['0', t >= B(4) + 350 ? `${T00.length} 種類` : '？'], ['2', t >= B(4) + 900 ? `${T10.length} 種類` : '？']], { x1: 40, x2: 148, w: 220, hl: t >= B(4) + 900 ? 1 : t >= B(4) + 350 ? 0 : -1 }) : { bars: next('新しい', T).map(([w, p]) => [w, t < B(1) && t < 1850 ? null : p]), top: '選ぶ割合' };
      let s = named(link(d, m, 125, 118) + link(m, r, 118, 125) + scene({ of: { raw: { bars: bars(NEW), bc: C.blue, top: '元の割合' }, th: { th: T }, nxt: nx } }), [d, '「新しい」の次'], [m, '温度のつまみ'], [r, w1 ? 'くじで選んだ語' : w4 ? '10 回頼んだ返事' : '温度で変えた割合']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '元の割合', C.blue, { w: '割合', term: 'nxt' }) + send(t, 1420, 420, ...ex, '変えた割合', C.green, { w: '割合', term: 'nxt' });
      if (w1 && k1 > 2 && t >= B(1) + 950) s += say([r.x, TOP], '同じ頼みでも、変わる', C.orange);
      if (on(t, 2) && t >= B(2) + 750) s += say([r.x, TOP], '箱に集まった', C.green);
      if (on(t, 3) && t >= B(3) + 750) s += say([r.x, TOP], 'ほかの語も出やすい', C.orange);
      if (w4 && t >= B(4) + 1000) s += say([r.x, TOP], '高いほど、種類が多い', C.orange);
      if (t >= B(5) + 200) s += say([m.x, TOP], '低い：手堅い、高い：多彩', C.green);
      s += cl(t, '温度 ＝ 次の語を、手堅く選ぶか、ばらつかせるかを決める数', '低い：一番の語に集まる　高い：ほかの語も出やすい', '0 にしても、正しくなるわけではない');
      s += reason(t, '次の語は、割合に合わせて、くじのように選ぶから', '同じ質問でも、選ぶ語が変わる。だから、答えがばらつく');
      s += eg(t, 2, '温度 0.5', [`箱 ${pc(NEW[0][1])} → ${pc(H5[0][1])}`, `ひも ${pc(NEW[2][1])} → ${pc(H5[2][1])}`], C.green) + eg(t, 3, '温度 2', [`箱 ${pc(NEW[0][1])} → ${pc(H20[0][1])}`, `ひも ${pc(NEW[2][1])} → ${pc(H20[2][1])}`], C.orange) + eg(t, 4, '10 回頼む', [`温度 0 → ${T00.length} 種類`, `温度 2 → ${T10.length} 種類`], C.orange);
      return s; }) };

  // 6：文脈の長さ
  const TALKW = ['24cm', 'の', '靴', 'を', '頼む'];
  const S_CX = { kind: 'mech', short: '文脈の長さ', title: '文脈の長さ：一度に見られるトークンの数', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '文脈の長さとは、LLM が次を当てる時に、一度に見られるトークンの数の上限',
    layout: Z3(['doc', .84], ['head', .97], ['win', .84]), metrics: { say: 'やりとり', ans: '見える範囲' },
    now: [[0, '結論：一度に見られる数に、上限がある', '文脈の長さとは、LLM が次を当てる時に、一度に見られるトークンの数の上限です。はみ出した分は、使えません。'],
      [B(1), '理由：長いほど、計算が急に増えるから', '全部の語どうしを見くらべるので、長さが 2 倍なら、組は 4 倍です。そこで、扱える長さを、作る時に決めます。'],
      [B(2), '具体例：4 つまで見える模型', '上限が 4 トークンの小さな模型です。「24cm の 靴 を」の 4 つが枠に入り、サイズも見えています。'],
      [B(3), '具体例：1 つ増えて、24cm が外れる', '「頼む」が増えると、枠が右へずれ、24cm が外れました。「何 cm？」と聞かれても、もう分かりません。'],
      [B(4), '具体例：規約も返事も、同じ枠を使う', '上限 8000 の例です。規約に 5000、返事に 1000 を使うと、やりとりに使えるのは、残りの 2000 です。'],
      [B(5), '結論：だから、渡す物を選ぶ', '2026 年の教科書では、数十万トークンを扱う物もあります。入れば必ず正しく使える、とは限りません。']],
    paras: [p('<b>結論：</b><b>文脈</b>は、次を当てる時に見る、前の文の全部です。頼みの文・渡した資料・これまでのやりとり・書きかけの返事が入ります。', 0),
      p('<b>理由：</b>組が増えると、時間も、計算の途中を置く場所も要ります。また、練習した長さより長い文では、うまく働かない事があります。', B(1)),
      p('<b>具体例：</b>はみ出した時の扱いは、道具で違います。古い方を捨てる物、短くまとめ直す物、「長すぎます」と断る物があります。使う前に、説明書で確かめます。', B(3)),
      p('<b>結論：</b>LLM は、前のやりとりを覚えているように見えます。多くの道具では、これまでのやりとりを、毎回もう一度渡しています。だから、話が長いほど、枠を使います。', B(5))],
    callout: ['間違えやすい所', '文脈の長さは、練習で読んだ文の量ではありません。1 回の頼みで、一度に見られる量です。渡した資料が、網の数に覚え込まれるわけでもありません。'],
    changes: [['+', '規約・やりとり・返事に、枠をどう分けるかを決められる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'win'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w4 = on(t, 4), full = on(t, 3) || t >= B(4), sh = on(t, 3) ? P(t, B(3) + 350, 500) : full ? 1 : 0, k1 = w1 ? stepN(t, B(1) + 300, 2, 450) : 0, k4 = w4 ? stepN(t, B(4) + 150, 4, 230) : 0, words = t < B(1) || w1 ? TALKW.slice(0, 4) : on(t, 2) ? TALKW.slice(0, 4) : TALKW, seen = t < B(1) ? t >= 1850 : t >= B(2) + 700, gone = sh >= 1;
      const wn = w1 ? T2('長さ', '見くらべる組', [['4', k1 > 0 ? '16' : '？'], ['8', k1 > 1 ? '64' : '？']], { w: 220, x1: 36, x2: 142, hl: k1 - 1 }) : w4 ? T2('使う物', 'トークン', [['上限', k4 > 0 ? '8000' : '？'], ['規約', k4 > 1 ? '5000' : '？'], ['返事', k4 > 2 ? '1000' : '？'], ['残り', k4 > 3 ? '2000' : '？']], { hl: k4 - 1 }) : T2('語', '見えるか', [['24cm', seen ? (gone ? '見えない' : '見える') : '？'], ['靴', seen ? '見える' : '？']], { w: 214, x1: 42, x2: 146, bad: gone ? [[0, 1]] : [], hl: on(t, 3) && gone ? 0 : -1 });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 118) + scene({ of: { doc: { rows: [words], gap: 1.6, box: true, win: [sh, 4], lit: gone ? { '0-0': C.red } : {} }, head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || on(t, 3) }, win: wn } }), [d, 'これまでのやりとり'], [m, 'LLM'], [r, w1 ? '長さと、計算の量' : w4 ? '枠の分け方（例）' : '枠に入っているか']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '枠の中だけ', C.blue, { w: '4 つ', term: 'win' }) + send(t, 1420, 420, out, y, '見える物', C.green, { w: '範囲', term: 'win' });
      if (w1 && k1 > 1 && t >= B(1) + 850) s += say([r.x, TOP], '2 倍の長さで、4 倍', C.red);
      if (on(t, 2)) s += send(t, B(2), 600, a, z, '枠の中の 4 つ', C.blue, { w: '4 つ', term: 'win' }) + (t >= B(2) + 800 ? say([d.x, TOP], '24cm も、枠の中', C.green) : '');
      if (on(t, 3) && t >= B(3) + 900) s += say([d.x, TOP], '24cm が、枠の外', C.red);
      if (w4 && k4 > 3) s += say([r.x, TOP], '残りは 2000', C.green);
      if (t >= B(5) + 200) s += say([d.x, TOP], '要る物を、枠に入れる', C.green);
      s += cl(t, '文脈の長さ ＝ LLM が、一度に見られるトークンの数の上限', '頼み・資料・やりとり・書きかけの返事が、同じ枠に入る', '入れば正しく使える、とは限らない');
      s += reason(t, '長いほど、見くらべる計算が急に増えるから', '長さが 2 倍なら、見くらべる組は 4 倍。扱える長さを、作る時に決めておく');
      s += eg(t, 2, '4 つまで', ['24cm｜の｜靴｜を', 'サイズも見える'], C.green) + eg(t, 3, '1 つ増えた', ['の｜靴｜を｜頼む', ['24cm は、枠の外', C.red]], C.red) + eg(t, 4, '枠の分け方', ['8000 − 5000 − 1000', '→ 残り 2000'], C.green);
      return s; }) };

  // 7：パープレキシティ
  const FR = (p) => `1/${Math.round(1 / p)}`, mulP = (v) => v.reduce((a, b) => a * b, 1);
  const S_PP = { kind: 'mech', short: '迷いの数', title: 'パープレキシティ：次の語で、どれだけ迷うか', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'パープレキシティとは、次の語を当てる時の迷いの大きさ。小さいほどよく当てる',
    layout: Z3(['doc', .84], ['old', .84], ['neo', .84]), metrics: { say: '試験の文', ans: '迷いの数' },
    now: [[0, '結論：小さいほど、迷わず当てている', 'パープレキシティとは、次の語を当てる時に、平均で何択を迷うのと同じかを表す数です。小さいほど、よく当てています。'],
      [B(1), '理由：当たり外れだけでは、差が出ないから', '別の文の例です。どちらも正解を一番にしましたが、付けた割合は 6 割と 9 割です。当たり外れだけだと、同じに見えます。'],
      [B(2), '具体例：正解に付けた割合を、掛ける', '数は例です。「箱が」の後の 2 つに、モデル A は 1/8 と 1/2 の割合を付けました。掛けると 1/16 です。'],
      [B(3), '具体例：A は、4 択で迷うのと同じ', `2 つ分なので、同じ数を 2 回掛けて 16 になる数を求めます。4 × 4 ＝ 16 なので、パープレキシティは ${ppl(OLDP)} です。`],
      [B(4), '具体例：B は、2 択まで減った', `モデル B は、どちらにも 1/2 を付けました。掛けると 1/4、2 × 2 ＝ 4 なので ${ppl(NEWP)} です。B の方が、よく当てています。`],
      [B(5), '結論：だから、当てる力を比べられる', '比べる時は、同じ文と、同じトークンの分け方を使います。小さくても、仕事の答えが正しいとは限りません。']],
    paras: [p('<b>結論：</b><b>パープレキシティ</b>は「困惑・迷い」という意味の英語です。日本語の本では、困惑度と書く事もあります。', 0),
      p('<b>理由：</b>正解に付けた割合が高いほど、掛けた数は大きくなり、パープレキシティは小さくなります。文が長いと、掛けた数はどんどん小さくなるので、トークン 1 つ分に直して比べます。', B(1)),
      p('<b>具体例：</b>式で書くと、掛けた数の逆さの、N 乗根です。N は当てたトークンの数です。トークンが 3 つなら、3 回掛けてその数になる物を求めます。ここの割合は、手で決めた例です。', B(3)),
      p('<b>結論：</b>試験の文は、練習に使っていない文にします。練習で見た文だと、不当に小さくなります。仕事で使えるかは、仕事の問いで別に測ります。', B(5))],
    callout: ['試験での問われ方', '「パープレキシティは、大きいほどよいモデル」は誤りです。小さいほど、試験の文をよく当てています。'],
    changes: [['+', '2 つのモデルの当てる力を、1 つの数で比べられる']],
    draw: fixed((t) => { const q = D3('doc', 'old', 'neo'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], fx = [[d.x + 45, 290], [r.x - 45, 290]];
      const w1 = on(t, 1), k2 = t < B(1) ? (t >= 1400 ? 4 : 0) : w1 ? 0 : on(t, 2) ? stepN(t, B(2) + 500, 3, 220) : on(t, 3) ? 3 + (t >= B(3) + 400) : 4, k3 = t < B(1) ? (t >= 1900 ? 4 : 0) : on(t, 4) ? stepN(t, B(4) + 450, 4, 180) : t < B(4) ? 0 : 4;
      const tb = (v, k) => T2('当てる語', '割合', [['破れた', k > 0 ? FR(v[0]) : '？'], ['。', k > 1 ? FR(v[1]) : '？'], ['掛ける', k > 2 ? FR(mulP(v)) : '？'], ['迷い', k > 3 ? `${ppl(v)} 択` : '？']], { w: 214, x1: 56, x2: 158 }), g = (v, i) => ({ bars: [['正解', t >= B(1) + i ? v : null], ['ほか', t >= B(1) + i ? 1 - v : null]], top: '付けた割合' });
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 125) + scene({ of: { doc: D([w1 ? '靴' : '箱', 'が', w1 ? '？' : '破れた', '。'], { lit: w1 ? { '0-2': C.yellow } : on(t, 2) || on(t, 4) ? { '0-2': C.yellow, '0-3': C.yellow } : {} }), old: w1 ? g(.6, 250) : { ...tb(OLDP, k2), hl: on(t, 2) ? k2 - 1 : on(t, 3) ? k2 - 1 : -1 }, neo: w1 ? g(.9, 650) : { ...tb(NEWP, k3), hl: on(t, 4) ? k3 - 1 : -1 } } }), [d, '試験の文'], [m, w1 ? '6 割で当てた物' : 'モデル A'], [r, w1 ? '9 割で当てた物' : 'モデル B']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '試験の文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 450, ...fx, '同じ文', C.blue, { w: '文', term: 'doc' });
      if (w1 && t >= B(1) + 900) s += say([r.x, TOP], '力の差が、割合に出る', C.orange);
      if (on(t, 2)) s += send(t, B(2), 450, ...dx, '試験の文', C.blue, { w: '文', term: 'doc' }) + (k2 > 2 && t >= B(2) + 1050 ? say([m.x, TOP], '1/8 × 1/2 ＝ 1/16', C.orange) : '');
      if (on(t, 3) && k2 > 3) s += say([m.x, TOP], '4 × 4 ＝ 16 → 4', C.orange);
      if (on(t, 4)) s += send(t, B(4), 420, ...fx, '同じ文', C.blue, { w: '文', term: 'doc' }) + (k3 > 3 && t >= B(4) + 1050 ? say([r.x, TOP], '2 × 2 ＝ 4 → 2', C.green) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '小さい方が、よく当てる', C.green);
      s += cl(t, 'パープレキシティ ＝ 次の語を、平均で何択で迷うかを表す数', '正解に付けた割合から計算する。小さいほど、よく当てている', '仕事の正しさは、別に測る');
      s += reason(t, '当たり外れだけでは、当てる力の差が見えないから', 'どちらも当たりでも、6 割を付けたのと、9 割を付けたのでは、力が違う');
      s += eg(t, 2, 'A の割合', ['1/8 × 1/2', '＝ 1/16'], C.orange) + eg(t, 3, 'A の迷い', ['4 × 4 ＝ 16', `→ パープレキシティ ${ppl(OLDP)}`], C.orange) + eg(t, 4, 'B の迷い', ['1/2 × 1/2 ＝ 1/4', `→ パープレキシティ ${ppl(NEWP)}`], C.green);
      return s; }) };

  // 8：プロンプトベース学習。割合は、手で決めた例
  const FILL = [['悪い', .9], ['良い', .1]], FILL2 = [['底', .8], ['箱', .2]];
  const S_PB = { kind: 'mech', short: '頼み方', title: 'プロンプトベース学習：頼む文で、仕事を教える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'プロンプトベース学習とは、頼む文の形を変えて、LLM に新しい仕事をさせる方法',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '頼む文', ans: '入る語' },
    now: [[0, '結論：頼む文で、仕事を教える', 'プロンプトベース学習とは、頼む文の形を工夫して、LLM に新しい仕事をさせる方法です。頼む文を、プロンプトと言います。'],
      [B(1), '理由：仕事を、続きを当てる形に直せるから', 'LLM は、続きを当てるのが得意です。仕事を、空いた所に語を入れる問題に直せば、作り直さずに使えます。'],
      [B(2), '具体例：口コミを、良い・悪いに分ける', '「底がはがれた。この口コミは□」と渡します。「悪い」が 90%（例の数）なら、悪い口コミだと分かります。'],
      [B(3), '具体例：頼む文だけで、別の仕事になる', '「困った所は□」に替えると、「底」が 80%（例の数）です。同じ LLM が、困り事を抜き出しました。'],
      [B(4), '具体例：見本を添えて、形をそろえる', '「箱が破れた → 悪い」のような見本を先に見せると、同じ形で答えやすくなります。網の数は、変えていません。'],
      [B(5), '結論：だから、すぐ試せて、直しやすい', '前は、仕事ごとに正解を付けて練習しました。頼む文なら、書き直すだけです。答えの正しさは、必ず測ります。']],
    paras: [p('<b>結論：</b><b>プロンプト</b>は「うながす物」という意味です。2021 年の調査の論文が、この進め方を<b>プロンプトベース学習</b>（prompt-based learning）と名付けて整理しました。', 0),
      p('<b>理由：</b>前からの教師あり学習は、口コミから「悪い」を直に当てる網を、仕事ごとに練習しました。プロンプトベース学習は、文の続きの割合を出す LLM を、そのまま使い回します。今の対話の AI は、「分けて」と頼んでも答えられるように、追加の練習をした物です（第 97 回）。', B(1)),
      p('<b>具体例：</b>見本を見せない頼み方をゼロショット、いくつか見せる頼み方をフューショットと言います。ここの割合は、手で決めた例です。', B(4)),
      p('<b>結論：</b>論文の中には、頼む文の代わりに、頼みを表す数の並びを練習で決める方法もあります。仕事でまず試すのは、文を書き直す方法です。', B(5))],
    callout: ['間違えやすい所', '「学習」と付きますが、ふつうの頼み方では、網の数は直りません。見本も、網の中には残りません。新しい会話を始めた時や、枠から外れた時は、もう一度入れます。'],
    changes: [['+', '仕事を、語を入れる問題の形に書き直せる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w3 = on(t, 3), w4 = on(t, 4), ok1 = w1 && t >= B(1) + 550, got = t < B(1) ? t >= 1850 : w1 ? false : on(t, 2) ? t >= B(2) + 850 : w3 ? t >= B(3) + 850 : true;
      const doc = w1 ? { rows: ok1 ? [['底がはがれた。'], ['口コミは□']] : [['口コミを分けて']] } : w3 ? { rows: [['底がはがれた。'], ['困った所は□']] } : w4 ? { rows: t >= B(4) + 450 ? [['箱が破れた→悪い'], ['底がはがれた→□']] : [['底がはがれた→□']] } : { rows: [['底がはがれた。'], ['口コミは□']] };
      const nx = w1 ? T2('頼み方', '形', [['前', '分けて'], ['後', ok1 ? '□を当てる' : '？']], { w: 226, x1: 42, x2: 156, hl: ok1 ? 1 : 0 }) : { bars: (w3 ? FILL2 : FILL).map(([w, p]) => [w, got ? p : null]), top: '□に入る語', hl: got ? 0 : -1 };
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc, head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || w3 }, nxt: nx } }), [d, w4 ? '見本を添えた頼む文' : '頼む文（プロンプト）'], [m, '同じ LLM'], [r, w1 ? '仕事の形を直す' : '空いた所に入る語']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '頼む文', C.blue, { w: '頼み', term: 'doc' }) + send(t, 1420, 420, out, y, '入る語', C.green, { w: '割合', term: 'nxt' });
      if (ok1 && t >= B(1) + 850) s += say([d.x, TOP], '語を入れる問題になった', C.green);
      for (const [i, w] of [[2, '悪い口コミ'], [3, '困り事は、底']]) if (on(t, i)) s += send(t, B(i), 400, a, z, '頼む文', C.blue, { w: '頼み', term: 'doc' }) + send(t, B(i) + 420, 400, out, y, '入る語', C.green, { w: '割合', term: 'nxt' }) + (t >= B(i) + 950 ? say([r.x, TOP], w, C.green) : '');
      if (w4 && t >= B(4) + 750) s += say([d.x, TOP], '見本を、先に見せる', C.orange);
      if (t >= B(5) + 200) s += say([d.x, TOP], '直すのは、頼む文だけ', C.green);
      s += cl(t, 'プロンプトベース学習 ＝ 頼む文の形で、LLM に仕事を教える方法', '頼む文 ＝ プロンプト。空いた所に入る語を、当てさせる', '網の数は、変わらない');
      s += reason(t, '仕事を、続きを当てる形に直せば、LLM をそのまま使えるから', '「口コミを分けて」→「この口コミは□」。仕事ごとに、網を作り直さない');
      s += eg(t, 2, '分ける', ['この口コミは□', `→ 悪い ${pc(FILL[0][1])}`], C.green) + eg(t, 3, '抜き出す', ['困った所は□', `→ 底 ${pc(FILL2[0][1])}`], C.green) + eg(t, 4, '見本を添える', ['箱が破れた → 悪い', 'を先に見せる'], C.orange);
      return s; }) };

  // 9：PaLM。数は 2022 年の論文の物
  const S_PL = { kind: 'mech', short: '大きさの例', title: 'PaLM：大きさで、できる事がどう変わるかを見た LLM', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'PaLM とは、大きさの力を確かめた、5400 億個の数を持つ 2022 年の LLM',
    layout: Z3(['p1', .62], ['p2', .8], ['p3', 1]), metrics: { say: 'モデルの大きさ', ans: 'できる事' },
    now: [[0, '結論：5400 億個の数を持つ LLM', 'PaLM とは、2022 年の論文で出た LLM です。練習で決まる数が 5400 億個あり、大きくする力を確かめました。'],
      [B(1), '理由：大きさだけの力を、見たかったから', '練習の文も作り方もそろえ、大きさだけを変えて比べます。そうすれば、伸びた分が、大きさのおかげだと言えます。'],
      [B(2), '具体例：3 つの大きさを作った', '80 億個、620 億個、5400 億個の 3 つです。1 つ上がるごとに、約 8 〜 9 倍になります。'],
      [B(3), '具体例：7800 億トークンで練習した', 'どれも、次のトークンを当てる練習をしました。使った文は、7800 億トークン分です。Transformer の、書く側だけの形です。'],
      [B(4), '具体例：急に伸びる課題があった', '試した課題のおよそ 4 分の 1 では、620 億から 5400 億にした時に、急に正解が増えました。'],
      [B(5), '結論：だから、大きさは力の 1 つ', '大きいほど、費用も時間も増えます。今は、もっと新しいモデルがあります。大きさだけで選ばず、仕事の問いで比べます。']],
    paras: [p('<b>結論：</b><b>PaLM</b> は、Pathways Language Model の略です。練習で決まる網の数を<b>パラメータ</b>と言い、モデルの大きさは、この個数で表します。', 0),
      p('<b>理由：</b>1 つだけを大きくして良くなっても、文が増えたおかげか、大きさのおかげかが分かりません。比べたい所だけを変えるのが、実験の決まりです。', B(1)),
      p('<b>具体例：</b>見本をいくつか見せるだけで、多くの言葉の課題を解きました。「急に伸びた」課題は、BIG-bench という課題集の約 25% です。大きさから予想した線より、ずっと上に出た物を数えています。', B(4)),
      p('<b>結論：</b>同じ 2022 年の別の論文は、使う計算を増やして大きくする時は、練習の文も同じ割合で増やすのがよい（大きさが 2 倍なら、文も 2 倍）、と報告しました。大きさだけを増やすのが、いつも得とは限りません。', B(5))],
    callout: ['試験での問われ方', 'PaLM は、LLM の名前の 1 つです。絵を作るモデルや、音声を聞き取るモデルの名前ではありません。5400 億は、読んだ文の数ではなく、網の数の個数です。'],
    changes: [['+', '大きさの力と費用を、PaLM の数で説明できる']],
    draw: fixed((t) => { const q = D3('p1', 'p2', 'p3'); if (!q) return scene(); const lit = t < B(1) ? (t >= 1400 ? 2 : -1) : on(t, 2) ? stepN(t, B(2) + 200, 3, 300) - 1 : on(t, 3) ? 3 : on(t, 4) ? (t >= B(4) + 550 ? 2 : t >= B(4) + 150 ? 1 : 0) : t >= B(5) ? 2 : -1, SZ = ['80 億個', '620 億個', '5400 億個'];
      const [x1, x2, x3] = q; let s = named(link(x1, x2, 92, 92) + link(x2, x3, 92, 92) + scene({ of: Object.fromEntries(['p1', 'p2', 'p3'].map((id, i) => [id, { lit: lit === 3 ? t >= B(3) + 450 : lit === i }])) }), ...q.map((o, i) => [o, `PaLM ${SZ[i]}`]));
      if (t < B(1) && t >= 1450) s += say([x3.x, TOP], '一番大きい PaLM', C.orange);
      if (on(t, 1) && t >= B(1) + 300) s += say([x2.x, TOP], '文と作り方は同じ、大きさだけ違う', C.orange);
      if (on(t, 2) && lit > 1 && t >= B(2) + 950) s += say([x2.x, TOP], '約 8 〜 9 倍ずつ', C.orange);
      if (on(t, 3)) s += q.map((o, i) => send(t, B(3) + i * 320, 300, [o.x - 90, 236], [o.x, 262], '練習の文', C.blue, { w: '文', term: 'doc' })).join('') + (t >= B(3) + 1000 ? say([x2.x, TOP], '同じ 7800 億トークン', C.blue) : '');
      if (on(t, 4) && lit > 1 && t >= B(4) + 750) s += say([x3.x, TOP], 'ここで、急に伸びた', C.green);
      if (t >= B(5) + 200) s += say([x2.x, TOP], '大きいほど、費用も増える', C.red);
      s += cl(t, 'PaLM ＝ 練習で決まる数が 5400 億個ある、2022 年の LLM', '数の個数を「パラメータの数」と言い、モデルの大きさを表す', '今は、もっと新しいモデルがある');
      s += reason(t, '大きさだけを変えて、できる事の違いを見たかったから', '練習の文と作り方をそろえると、伸びた分が、大きさのおかげだと言える');
      s += eg(t, 2, '3 つの大きさ', ['80 億 → 620 億', '→ 5400 億'], C.orange) + eg(t, 3, '練習の文', ['7800 億トークン', '次を当てる練習'], C.blue) + eg(t, 4, '急に伸びた', ['課題のおよそ 4 分の 1', '620 億 → 5400 億で'], C.green);
      return s; }) };

  // 10：まとめ
  const MATOME = [['LLM と PaLM', '次に来る語を当てることを、大量の文で学んだ網。PaLM は 5400 億個の例'],
    ['トークンと文脈の長さ', '読み書きの 1 つ分と、一度に見られる数の上限'],
    ['Next token prediction', '次のトークンを当てる練習。文そのものが正解を持つ'],
    ['自己回帰の生成と文章生成', '出した語を足して、また当てる。温度でばらつきが変わる'],
    ['パープレキシティ', '次の語で、平均何択を迷うか。小さいほどよく当てる'],
    ['プロンプトベース学習', '頼む文の形で、仕事を教える。網の数は変わらない']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：次の語を当て続ける、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: 'LLM が次の語を当てて文を書く手順と、設定の決め方を言える',
    layout: { doc: [128, 440, .76], head: [384, 440, .86], nxt: [632, 440, .76], th: [872, 440, .76] },
    metrics: { say: '途中までの文', ans: '続きの文' },
    now: [[0, '要点 1：LLM と PaLM', '大規模言語モデル（LLM）は、次に来る語を当てる大きな網です。PaLM は、5400 億個の数を持つ例でした。'],
      [B(1), '要点 2：トークンと文脈の長さ', 'トークンは、読み書きの 1 つ分です。文脈の長さは、一度に見られるトークンの上限で、はみ出すと使えません。'],
      [B(2), '要点 3：Next token prediction', 'Next token prediction は、次を当てて直す練習です。文が正解を持つので、大量の文で練習できます。'],
      [B(3), '要点 4：自己回帰の生成と、温度', '出した語を足して、また当てるのが、自己回帰の生成です。文章生成のばらつきは、温度で変わります。'],
      [B(4), '要点 5：パープレキシティ', 'パープレキシティは、次の語で何択を迷うかの数です。小さいほど、よく当てています。'],
      [B(5), '要点 6：プロンプトベース学習', 'プロンプトベース学習は、頼む文の形で仕事を教えます。網の数は変えず、頼む文を直して試します。']],
    paras: [p('<b>大規模言語モデル（LLM）</b>は、文を<b>トークン</b>に分けて読み、<b>Next token prediction</b> で練習します。書く時は<b>自己回帰の生成</b>で、1 つずつ足します。', 0),
      p('当てる力は<b>パープレキシティ</b>で比べ、仕事は<b>プロンプトベース学習</b>で教えます。一度に見られるのは、<b>文脈の長さ</b>までです。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '文章を書く AI の仕組みを、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt', 'th'); if (!q) return scene(); const [d, h, b, k] = q, y = 290;
      const len = t < B(3) ? 1 : on(t, 3) ? stepN(t, B(3) + 50, 4, 230) : 4, T = on(t, 3) ? 1 + P(t, B(3) + 850, 250) : t < B(3) ? 1 : 2, wn = on(t, 1);
      const doc = wn ? D(TALKW.slice(0, 4), t >= B(1) + 350 ? { win: [0, 4] } : {}) : t >= B(5) ? { rows: [['底がはがれた。'], ['口コミは□']] } : len > 3 ? { rows: [G.slice(0, 3), G.slice(3, len)], gap: 1.6, box: true, lit: { '1-0': C.yellow } } : D(on(t, 2) ? ['新しい', t >= B(2) + 500 ? '箱' : '？'] : G.slice(0, len), { lit: on(t, 2) ? { '0-1': t >= B(2) + 500 ? C.green : C.yellow } : last(len) });
      const nx = on(t, 4) ? T2('モデル', '迷い', [['A', t >= B(4) + 250 ? `${ppl(OLDP)} 択` : '？'], ['B', t >= B(4) + 600 ? `${ppl(NEWP)} 択` : '？']], { hl: t >= B(4) + 600 ? 1 : -1 }) : t >= B(5) ? { bars: FILL.map(([w, p]) => [w, t >= B(5) + 500 ? p : null]), top: '□に入る語' } : { bars: bars(T > 1 ? next('新しい', T) : NEW, t >= 1100 ? 9 : 0) };
      let s = scene({ of: { doc, head: { lit: (t >= 900 && t < B(1)) || on(t, 2) || on(t, 3) || t >= B(5) }, nxt: nx, th: { th: T } } });
      s = [[d, wn ? 'トークンと、見える枠' : t >= B(5) ? '頼む文' : 'ここまでの文'], [h, 'LLM'], [b, on(t, 4) ? 'パープレキシティ' : t >= B(5) ? '空いた所に入る語' : '「新しい」の次'], [k, '温度']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 1300 && t < B(1)) s += say([b.x, y], '次を当てる', C.green);
      if (wn && t >= B(1) + 750) s += say([d.x, y], '4 つまで、見える', C.green);
      if (on(t, 2) && t >= B(2) + 600) s += say([d.x, y], '文が、正解を持つ', C.green);
      if (on(t, 3) && len > 3 && t < B(3) + 850) s += say([d.x, y], '足して、続ける', C.green);
      if (on(t, 3) && T >= 2) s += say([k.x, y], 'ばらつく', C.orange);
      if (on(t, 4) && t >= B(4) + 700) s += say([b.x, y], 'B がよく当てる', C.green);
      if (t >= B(5) + 700) s += say([b.x, y], '悪い口コミ', C.green);
      s += note(20, 56, 304, '① LLM と PaLM', ['次に来る語を当てる網', 'PaLM は 5400 億個の例'], C.orange, ap(t, 1700, 300));
      s += note(348, 56, 304, '② トークンと文脈の長さ', ['読み書きの 1 つ分', '一度に見られる上限'], C.blue, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ 次を当てる練習', ['Next token prediction', '文が、正解を持つ'], C.green, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ 自己回帰の生成', ['出した語を足して、また当てる', '温度で、ばらつきが変わる'], C.green, ap(t, B(3) + 1100, 400));
      s += note(348, 158, 304, '⑤ パープレキシティ', ['平均で、何択を迷うか', '小さいほど、よく当てる'], C.green, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ プロンプトベース学習', ['頼む文の形で、教える', '網の数は、変えない'], C.blue, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_LM, S_TK, S_NP, S_AR, S_TM, S_CX, S_PP, S_PB, S_PL, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：温度・頼む文の始まり・くじの番号を変え、10 通の返事のばらつきを見る ----
  const TS = [0, .5, 1, 1.5, 2], STARTS = [['新しい'], ['新しい', '箱', 'を'], ['新しい', '靴', 'を']], short = (w) => w.replace('新しい', '').replace('ます。', '');
  // 返事の表：多い順に 3 種類と、ほか。左は「新しい」と「ます。」を省いた形
  const kinds = (l) => [...l.slice(0, 3).map(([w, n]) => [short(w), `${n} 通`]), ...(l.length > 3 ? [['ほか', `${l.slice(3).reduce((a, x) => a + x[1], 0)} 通`]] : [])];
  const LK = (q) => { const T = TS[q.t], st = STARTS[q.s], l = ten(st, T, q.g), w = st[st.length - 1]; return { T, st, l, w, nx: next(w, T) }; };
  const lab = { title: '温度を変えて、同じ頼みを 10 回する', cam: CAM, layout: {},
    intro: '温度・返事の始まり・くじの番号を変え、10 通の返事が何種類に分かれるかを見ます。使うのは、直前の 1 語だけを見る小さな模型です。だから、箱でも靴でも「を」の次は同じ割合です。本物の LLM は、前の文の全部を見ます。',
    params: [{ k: 't', label: '温度', min: 0, max: 4, step: 1, v: 2, unit: '', show: (x) => String(TS[x]) }, { k: 's', label: '返事の始まり', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => STARTS[x].join('') }, { k: 'g', label: 'くじの番号', min: 1, max: 5, step: 1, v: 1, unit: '', show: (x) => `${x} 番` }],
    results(q) { const { l, w, nx } = LK(q); return [['渡す物', `「${STARTS[q.s].join('')}」`, 'say'], ['次に当てる所', `「${w}」の次`], ['一番の語', `${nx[0][0]} ${pc(nx[0][1])}`], ['返事の種類', `${l.length} 種類`, 'ans'], ['一番多い返事', `${l[0][1]} 通`]]; },
    preds: [{ q: '始まりは「新しい」。温度を 0 にすると、10 通の返事は何種類？', opts: ['1 種類', '3 種類', '10 種類'], ans: 0, why: '温度 0 は、いつも一番の語だけを選ぶ。くじの番号を変えても、同じ返事になる。', tryit: '温度を 0 にして、くじの番号も変えてみる' },
      { q: '始まりは「新しい」。温度を 1 から 2 に上げると、次に「箱」が出る割合は？', opts: ['70% より大きくなる', '70% のまま', '70% より小さくなる'], ans: 2, why: `温度が高いと、差が小さくなる。箱は ${pc(H20[0][1])} に減り、靴とひもが増える。`, tryit: '温度を 2 にして、真ん中の棒を見る' }],
    draw: inked((q) => { const { T, l, w, nx, st } = LK(q), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
      return l2(290, 392) + l2(610, 712) + thing('th', 180, y, .84, { th: T }) + thing('nxt', 500, y, .84, { bars: nx, hl: 0 }) + thing('idt', 820, y, .84, { ...T2('返事', '数', kinds(l), { w: 226, x1: 74, x2: 182, hl: 0 }) }).replace('data-term="idt"', 'data-term="reply"') +
        namer('th', 180, 550, `温度 ${T}`) + namer('nxt', 500, 550, `小さな模型：「${w}」の次`) + tagS(820, 550, '10 通の返事', { dot: C.green, size: 17, term: 'reply' }) +
        note(20, 40, 470, '渡す物', [`返事の始まり「${st.join('')}」。くじは ${q.g} 番`, '表の返事は「新しい」と「ます」を省いた形'], C.blue) + note(530, 40, 450, '10 通の返事', [`${l.length} 種類に分かれた`, T === 0 ? 'いつも、一番の語だけを選ぶ' : T < 1 ? '一番の語に集まる' : T === 1 ? '元の割合のまま選ぶ' : '一番でない語も、出やすい'], T > 1 ? C.orange : C.green); }) };

  // ---- やってみる：返事の下書きをする AI の設定を、数で決める（この頁の中だけの模擬）。最後に、会議に出せる設定書が残る ----
  const okT = (x) => TS.includes(x), tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '客への返事の下書きを、LLM に書かせたい。温度と、規約・やりとりの渡し方を決めて、設定書にして。',
    cards: ['next 新しい', 'ask 0', 'ask 2', 'fit 5', 'fit 6', 'ppl A', 'ppl B', 'choose 返事 0', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '返事 10 通のうち、「新しい」の次は箱が 7 通。割合を予想してから確かめる（next 新しい）', ok: (s) => !!s.f.next }, { t: '同じ頼みを 10 回する。温度 0 と 2 で、返事の種類がどう変わるかを予想してから比べる（ask 0 と ask 2）', ok: (s) => !!s.ask[0] && !!s.ask[2] }, { t: `上限 ${ROOM}、規約 ${RULES}、返事 ${REPLY}、やりとり 1 件 ${TALK} トークン。何件まで入るかを、手で計算してから確かめる（fit 件数）`, ok: (s) => !!s.f.fit && !!s.f.over }, { t: 'パープレキシティが小さいのは、A と B のどちらかを予想してから確かめる（ppl A と ppl B）', ok: (s) => !!s.p.A && !!s.p.B }, { t: '決まった返事に使う温度を、わけを予想してから選び、設定書を出す（choose 返事 温度、sheet）', ok: (s) => !!s.f.pick && !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。10 通の返事から作った小さな模型が、続きを書く', k: 'd' }], hist: [], f: {}, ask: {}, p: {}, last: null, w: '新しい' }),
    metrics: (s) => ({ say: '返事の始まり', ans: s && s.f ? (s.f.sheet ? '設定書ができた' : s.f.pick ? '温度を決めた' : '温度を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      const badT = () => [o('温度は、0・0.5・1・1.5・2 から選ぶ', 'e')];
      m = /^next (\S+)$/.exec(c);
      if (m) { const w = m[1], l = count(w); if (w === '。') return { out: [o('「。」は終わりの印。次は無い', 'h'), o('# 次の一手：next 新しい', 'd')] }; if (!l.length) return { out: [o(`「${w}」は、10 通の返事に出てこない。この模型は、次を当てられない`, 'e'), o('理由：数えるだけの模型は、見た語しか分からない。本物の LLM は、似た文から計算する'), o('# 次の一手：新しい・箱・を のどれかで試す', 'd')] };
        if (w === '新しい') s.f.next = true; s.w = w; return { out: [o(`「${w}」の次：${next(w).map(([x, p]) => `${x} ${pc(p)}`).join('　')}`, 'h'), o(`理由：返事 10 通で数えると、${l.map(([x, n]) => `${x} ${n} 回`).join('、')}。合計で割った`), o(s.f.next ? '# 次は ask 0 と ask 2。同じ頼みを 10 回する' : '# 次は next 新しい', 'd')] }; }
      if (/^next/.test(c)) return { out: [o('next 語。例：next 新しい', 'e')] };
      m = /^ask ([\d.]+)$/.exec(c);
      if (m) { const T = Number(m[1]); if (!okT(T)) return { out: badT() }; const l = ten(['新しい'], T); s.ask[T] = l.length; s.last = [T, l]; const both = s.ask[0] && s.ask[2];
        return { out: [o(`温度 ${T}：10 通が、${l.length} 種類に分かれた`, 'h'), ...l.map(([w, n]) => o(`${n} 通　${w}`)), o(T === 0 ? '理由：いつも一番の語だけを選ぶので、10 通とも同じになる' : `理由：「新しい」の次は ${next('新しい', T).map(([x, p]) => `${x} ${pc(p)}`).join('・')}。この割合で、くじのように選ぶ`), o(both ? `# 次は fit 件数。やりとりが何件入るかを確かめる` : s.ask[0] ? '# 次は ask 2 と比べる' : '# 次は ask 0 と比べる', 'd')] }; }
      if (/^ask/.test(c)) return { out: [o('ask 温度。例：ask 0', 'e'), ...badT()] };
      m = /^fit (\d+)$/.exec(c);
      if (m) { const n = Number(m[1]); if (n > 1000) return { out: [o('件数は 0〜1000 で入れる。例：fit 5', 'e')] }; const u = fits(n), max = (ROOM - RULES - REPLY) / TALK; if (n === max) s.f.fit = true; if (u > ROOM) s.f.over = true;
        return { out: [o(`規約 ${RULES} ＋ 返事 ${REPLY} ＋ やりとり ${TALK} × ${n} ＝ ${u} トークン`, 'h'), o(u > ROOM ? `理由：上限 ${ROOM} を ${u - ROOM} 超える。古いやりとりが外れるか、断られる` : u === ROOM ? `理由：上限 ${ROOM} に、ちょうど入る。これ以上は 1 件も増やせない` : `理由：上限 ${ROOM} まで、あと ${ROOM - u}。${n < max ? `やりとりを、あと ${max - n} 件入れられる` : ''}`), o(s.f.fit && s.f.over ? '# 次は ppl A と ppl B。当てる力を比べる' : s.f.fit ? '# 次は、1 件多い時に何が起きるかを確かめる' : '# 次の一手：（上限 − 規約 − 返事）÷ 1 件の分、を計算して試す', 'd')] }; }
      if (/^fit/.test(c)) return { out: [o('fit やりとりの件数。例：fit 5', 'e')] };
      m = /^ppl ([ABab])$/.exec(c);
      if (m) { const k = m[1].toUpperCase(), v = k === 'A' ? OLDP : NEWP; s.p[k] = true; const both = s.p.A && s.p.B;
        return { out: [o(`モデル ${k}：${v.map(FR).join(' × ')} ＝ ${FR(mulP(v))} → パープレキシティ ${ppl(v)}`, 'h'), o(`理由：2 つ分なので、${ppl(v)} × ${ppl(v)} ＝ ${Math.round(1 / mulP(v))}。平均で ${ppl(v)} 択を迷うのと同じ`), o(both ? 'B の方が小さいので、この文では B がよく当てている。返事の正しさは、別に測る' : `# 次は ppl ${k === 'A' ? 'B' : 'A'} と比べる`, both ? 'h' : 'd'), ...(both ? [o('# 次は choose 返事 温度。決まった返事に使う温度を選ぶ', 'd')] : [])] }; }
      if (/^ppl/.test(c)) return { out: [o('ppl モデル。A か B。例：ppl A', 'e')] };
      m = /^choose (\S+) ([\d.]+)$/.exec(c);
      if (m) { const [, w, x] = m, T = Number(x); if (!['返事', '案出し'].includes(w)) return { out: [o(`「${w}」という仕事は無い。返事・案出し から選ぶ`, 'e')] }; if (!okT(T)) return { out: badT() }; if (!s.ask[0] || !s.ask[2]) return { out: [o('まだ選べない。ask 0 と ask 2 で、ばらつきを見てから選ぶ', 'e')] };
        if (w === '案出し') return { out: [o(T >= 1 ? `正しい：案出しは、温度 ${T} のように高めでよい` : `案出しには、温度 ${T} は低い`, T >= 1 ? 'h' : 'e'), o(T >= 1 ? '理由：違う案がたくさん要る。変な案が混ざるので、人が選ぶ' : '理由：同じ案ばかりが出る。違う案が要る仕事では、温度を上げる'), o('# 次は choose 返事 温度。店長の頼みは、決まった返事', 'd')] };
        if (T >= 1) return { out: [o(`違う。決まった返事に、温度 ${T} は高い`, 'e'), o('理由：同じ困り事の客に、違う返事が出る。10 通で見た通り', 'h'), o('# 次の一手：同じ返事がそろう、低い温度を選ぶ', 'd')] };
        s.f.pick = String(T); return { out: [o(`正しい：決まった返事は、温度 ${T}`, 'h'), o(T === 0 ? '理由：一番の語だけを選ぶので、同じ頼みに、同じ返事がそろう' : '理由：一番の語に集まるので、返事がほぼそろう。少しは変わる事がある'), o('気を付ける事：温度を下げても、正しくなるわけではない。規約と合うかは、人が確かめる'), o('# 次は sheet で、会議に出す設定書にする', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 仕事 温度。例：choose 返事 0', 'e')] };
      if (c === 'sheet') { if (!s.f.fit) return { out: [o('まだ出せない。先に fit で、やりとりが何件まで入るかを確かめる', 'e')] }; if (!('pick' in s.f)) return { out: [o('まだ出せない。先に choose で、返事の温度を選ぶ', 'e')] }; s.f.sheet = true; const max = (ROOM - RULES - REPLY) / TALK;
        return { out: [o('返事の下書き AI の設定書（会議に、そのまま出せる形）', 'h'), o('目的：客への返事の下書きを LLM が書き、係が直して送る'), o('仕組み：次に来る語を当てて、1 つずつ足して書く。答えを探して出す物ではない'), o(`温度：${s.f.pick}。わけ：10 回頼むと、温度 0 は ${ten(['新しい'], 0).length} 種類、温度 2 は ${ten(['新しい'], 2).length} 種類だった（10 通の返事で作った小さな模型の結果）`), o(`枠の分け方：上限 ${ROOM} ＝ 規約 ${RULES} ＋ 返事 ${REPLY} ＋ やりとり ${max} 件（${TALK} × ${max}）`), o('頼む文：「規約（返事の見本 2 つも入れて 5000）」「やりとり」の順に入れる。変える時は、頼む文を直す'), o('できない事：枠から外れた古い話は、使えない。もっともらしい誤りも書く'), o('モデルの比べ方：使う LLM で、同じ 10 回の試しをやり直す。実際の問い合わせ 50 件で、返事の正しさを比べる'), o('守る事：係が規約と照らしてから送る。AI が、そのまま客に送らない'), o('決める人：設定は店長、月に 1 度の見直しは問い合わせの係'), o('# トークンの数・件数・担当は例。使うモデルの上限と、自分の会社の数に書き替える', 'd'), o('結果：なぜその温度と渡し方かを、数で説明できる設定書になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, ask: {}, p: {}, last: null, w: '新しい' }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('next 語 ／ ask 温度 ／ fit 件数 ／ ppl A か B ／ choose 仕事 温度 ／ sheet ／ reset。例：next 新しい')] };
      return { out: [o('使えるのは next・ask・fit・ppl・choose・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const T = s.last ? s.last[0] : null;
      return thing('nxt', 140, 400, .78, { bars: bars(next(s.w), s.f.next || s.w !== '新しい' ? 9 : 0), hl: s.f.next ? 0 : -1 }) + thing('th', 410, 400, .78, { th: T ?? 1, tv: T === null ? '？' : String(T) }) + thing('idt', 680, 400, .78, T2('返事', '数', s.last ? kinds(s.last[1]) : [['？', '？']], { w: 226, x1: 74, x2: 182, hl: s.last ? 0 : -1 })).replace('data-term="idt"', 'data-term="reply"') +
        namer('nxt', 140, 482, `「${s.w}」の次`) + namer('th', 410, 482, '温度') + tagS(680, 482, s.last ? '10 通の返事' : '10 通の返事：まだ', { dot: C.green, size: 17, term: 'reply' }) +
        note(24, 40, 772, '店長の頼み', ['返事の下書きの、温度と、規約・やりとりの渡し方を決めたい'], C.teal) +
        note(20, 506, 780, '決まった事', [[`返事の温度：${s.f.pick ?? 'まだ'}`, `やりとり：${s.f.fit ? `${(ROOM - RULES - REPLY) / TALK} 件まで` : 'まだ'}`].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '大規模言語モデル（LLM）は、おもに何を学んだ網？', opts: ['しまってある文書から、答えの文を探す事', '次に来る語を、大量の文で当てる事', '人が書いた規則を、上から順に試す事'], ans: 1, why: '次に来る語を当てる練習を、大量の文でした。探して出す物ではなく、語を選んで新しく書く。' },
    { k: 'pick', q: '「靴｜ひも｜が｜切れた」と分かれた。トークンの数は？', opts: ['7', '3', '4'], ans: 2, why: '区切られた 1 つ分がトークン。文字は 7 つでも、トークンは 4 つ。' },
    { k: 'pick', q: 'Next token prediction で、正解はどこから来る？', opts: ['その文の、次のトークン', '人が 1 文ずつ付けた答え', '別の AI が付けた点数'], ans: 0, why: '文そのものが正解を持つ。だから、人が正解を付けなくても、大量の文で練習できる。' },
    { k: 'order', q: '自己回帰の生成で、返事ができる順に並べる', items: ['ここまでの文を、トークンに分けて渡す', '次のトークンの割合を出す', '割合から 1 つ選ぶ', '選んだトークンを、文の後ろに足す', '終わりの印が出るまで、くり返す'], shuffled: ['選んだトークンを、文の後ろに足す', '終わりの印が出るまで、くり返す', '次のトークンの割合を出す', 'ここまでの文を、トークンに分けて渡す', '割合から 1 つ選ぶ'], why: '渡す → 割合を出す → 選ぶ → 足す → くり返す。足した文が、次の入力になる。' },
    { k: 'pick', q: '次のうち、文章生成の仕事は？', opts: ['客への返事の文を、新しく作る', '口コミの件数を、数える', '注文を、日付の順に並べる'], ans: 0, why: '文章生成は、新しい文を作る仕事。返事・要約・翻訳・案出しが当たる。' },
    { k: 'pick', q: '同じ質問に、いつも同じ返事をさせたい。温度はどうする？', opts: ['高くする', '低くする', '温度は関係ない'], ans: 1, why: '低いほど、一番の語に集まる。ただし、返事が正しいかどうかは、別に確かめる。' },
    { k: 'pick', q: '文脈の長さが 8000、規約が 6000、返事に 1000 を残す。やりとりに使えるのは？', opts: ['2000 トークン', '8000 トークン', '1000 トークン'], ans: 2, why: '8000 − 6000 − 1000 ＝ 1000。規約も返事も、同じ枠を使う。' },
    { k: 'pick', q: '正解に 1/9 と 1 の割合を付けた。2 つのトークンのパープレキシティは？', opts: ['9', '3', '1/9'], ans: 1, why: '掛けると 1/9。2 つ分なので、同じ数を 2 回掛けて 9 になる 3。平均で 3 択を迷うのと同じ。' },
    { k: 'pick', q: 'プロンプトベース学習で、新しい仕事を教える時に変えるのは？', opts: ['頼む文の形', '網の中の数の全部', 'トークンの番号の表'], ans: 0, why: '仕事を、続きを当てる形に書き直す。ふつうの頼み方では、網の数は変わらない。' },
    { k: 'pick', q: 'PaLM の説明で、正しい物は？', opts: ['5400 億の文書を探す、検索の道具', '写真から物を見つける網', '5400 億個のパラメータを持つ、2022 年の LLM'], ans: 2, why: '5400 億は、練習で決まる数（パラメータ）の個数。大きさを変えた 3 つを比べ、大きくする力を確かめた。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「文章を書く AI は、何をしているか」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['文章を書く AI は、次に来る語を当て続けています', 'なぜなら、大量の文で、次の語を当てる練習を土台に作られたからです', '例えば「新しい」の次は箱が 70%。箱を足して、また次を当てると、返事の文になります', 'だから、もっともらしい文は書けますが、正しいとは限りません。人が確かめる所を決めて使いましょう'], shuffled: ['例えば「新しい」の次は箱が 70%。箱を足して、また次を当てると、返事の文になります', 'だから、もっともらしい文は書けますが、正しいとは限りません。人が確かめる所を決めて使いましょう', '文章を書く AI は、次に来る語を当て続けています', 'なぜなら、大量の文で、次の語を当てる練習を土台に作られたからです'], why: '正しい順は、次の語を当て続ける → そう練習したから → 「新しい」と箱の例 → だから、人が確かめる。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「温度を 0 にすれば、間違えなくなりますか」。一番よい答えは？', opts: ['はい。0 なら、必ず正しい答えだけになります。確かめる係は要りません', 'いいえ。0 で変わるのは、ばらつきです。元の割合が誤っていれば、同じ誤りをくり返します。正しさは、実際の問いで測りましょう', '温度は、機械の熱さの事です。冷房の強さを、設備の係と決めましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。ばらつきと正しさは、別の物。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「朝に伝えたサイズを、夕方には忘れています。壊れたのですか」。一番よい答えは？', opts: ['壊れています。別の AI に、すぐ買い替えましょう', '忘れたふりをしています。強い言葉で、何度も頼みましょう', '壊れたとは限りません。話が長くなり、枠から外れたのかもしれません。大事な事は、頼む文にもう一度入れましょう'], ans: 2, why: '文脈の長さには上限がある。何が起きたかの見立てと、今すぐできる事を言う。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「パープレキシティが小さいモデルを買えば、よいですか」。一番よい答えは？', opts: ['それだけでは、決められません。次の語を当てる力の数だからです。自社の問い合わせで、返事の正しさと費用も比べましょう', 'はい。小さいほど、料金も必ず安くなります', 'いいえ。大きいほど賢いので、一番大きい物を買いましょう'], ans: 0, why: 'パープレキシティは、同じ文・同じ分け方で、当てる力を比べる数。仕事の出来は、仕事の問いで測る。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { doc: '文', head: 'LLM', nxt: '次の語の割合', cut: 'トークン', idt: '番号', raw: '元の割合', th: '温度', win: '枠の分け方', old: '付けた割合', neo: '迷いの数', p3: 'PaLM' };
  const Q1 = (h, n = 2) => one(h, Array.from({ length: n }, () => '？'));
  const PLAIN = { doc: D(['新しい', '？']), nxt: { bars: bars(NEW, 0) }, cut: Q1('トークン', 3), idt: Q1('番号', 3), raw: { bars: bars(NEW), bc: C.blue, top: '元の割合' }, th: { th: 1, tv: '？' }, win: Q1('使う数', 3), old: Q1('割合'), neo: Q1('迷い') };
  const Q_FIG = [[1, ['doc', 'head', 'nxt'], (a) => (a ? { nxt: { bars: bars(NEW), hl: 0 } } : {})], [2, ['doc', 'cut'], (a) => ({ doc: { rows: [CUT], gap: 1.6, box: true }, cut: a ? one('トークン', ['4 つ']) : PLAIN.cut })],
    [3, ['doc', 'nxt'], (a) => (a ? { doc: D(['新しい', '箱'], { lit: { '0-1': C.green } }), nxt: one('正解', ['次の「箱」']) } : { nxt: Q1('正解', 1) })], [4, ['doc', 'head', 'nxt'], (a) => (a ? { doc: D(['新しい', '箱'], { lit: { '0-1': C.yellow } }), nxt: { bars: bars(NEW), hl: 0 } } : {})],
    [4, ['doc', 'head'], (a) => (a ? { doc: { rows: [['新しい箱を'], ['送ります。']] } } : {})], [5, ['raw', 'th', 'nxt'], (a) => (a ? { th: { th: 0 }, nxt: { bars: next('新しい', 0), top: '選ぶ割合' } } : {})],
    [6, ['head', 'win'], (a) => ({ win: T2('使う物', 'トークン', [['上限', '8000'], ['規約', '6000'], ['返事', '1000'], ['残り', a ? '1000' : '？']], { hl: a ? 3 : -1 }) })], [7, ['old', 'neo'], (a) => ({ old: one('付けた割合', ['1/9', '1']), neo: a ? one('迷いの数', ['3 × 3 ＝ 9', '→ 3']) : PLAIN.neo })],
    [8, ['doc', 'head', 'nxt'], (a) => ({ doc: { rows: [['底がはがれた。'], ['口コミは□']] }, nxt: { bars: FILL.map(([w, p]) => [w, a ? p : null]), top: '□に入る語' } })], [9, ['p3'], () => ({})],
    [10, ['doc', 'head', 'nxt']], [5, ['raw', 'th'], (a) => (a ? { th: { th: 0 } } : {})], [6, ['doc', 'head'], (a) => ({ doc: a ? D(TALKW, { win: [1, 4], lit: { '0-0': C.red } }) : D(TALKW) })], [7, ['old', 'neo']]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 3 ? [180, 500, 820] : ids.length === 2 ? [310, 690] : [500], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' ? .92 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '次の語を当て続ける', [no2 === 10 ? '見るの全部を思い出して答える' : `ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    doc: { t: '渡す文', m: [], d: 'LLM に読ませる文。途中までの返事、質問、頼む文など。' },
    llm: { t: 'LLM', m: ['大規模言語モデル', 'LLM'], d: '次に来る語を当てることを、大量の文で学んだ大きな網。文章を書く AI の中身。' },
    net: { t: '網', m: ['網'], d: '数を掛けて足す計算を、何段もつないだ物。中の数は、練習で決まる。' },
    nxt: { t: '次の語の割合', m: [], d: '次に来そうな語と、その割合。全部足すと 100% になる。' },
    token: { t: 'トークン', m: ['トークン'], d: 'LLM が文を読み書きする時の 1 つ分。語か、語のかけら。' },
    idt: { t: 'トークンの番号', m: [], d: 'トークン 1 つずつに付いた番号。LLM は、この番号の並びを受け取る。' },
    ntp: { t: 'Next token prediction', m: ['Next token prediction', '次トークン予測'], d: '次のトークンを当て、正解と比べて網の数を直す練習。' },
    ssl: { t: '自己教師あり学習', m: ['自己教師あり学習'], d: '人が正解を付けず、データそのものから問題と正解を作る学び方。' },
    tf: { t: 'Transformer', m: ['Transformer'], d: '文の全部の語どうしを、一度に見くらべる網。今の LLM の土台。' },
    ma: { t: 'Masked Attention', m: ['Masked Attention'], d: '自分より先にある語を隠して、見くらべる計算。' },
    ar: { t: '自己回帰', m: ['自己回帰の生成', '自己回帰'], d: '自分が出した物を次の入力に足して、また次を出すやり方。' },
    gen: { t: '文章生成', m: ['文章生成'], d: '返事・要約・翻訳のように、新しい文を作る仕事。' },
    temp: { t: '温度', m: ['温度'], d: '次の語を、手堅く選ぶか、ばらつかせるかを決める数。低いほど手堅い。' },
    win: { t: '文脈の長さ', m: ['文脈の長さ', '文脈'], d: 'LLM が次を当てる時に、一度に見られるトークンの数の上限。' },
    ppl: { t: 'パープレキシティ', m: ['パープレキシティ'], d: '次の語で、平均何択を迷うのと同じかを表す数。小さいほどよく当てる。' },
    prompt: { t: 'プロンプト', m: ['プロンプトベース学習', 'プロンプト'], d: 'LLM に渡す頼みの文。形を変えると、違う仕事をさせられる。' },
    shot: { t: 'ゼロショット・フューショット', m: ['ゼロショット', 'フューショット'], d: '見本を見せない頼み方と、いくつか見せる頼み方。' },
    palm: { t: 'PaLM', m: ['PaLM'], d: '2022 年の論文の LLM。練習で決まる数が、一番大きい物で 5400 億個ある。' },
    para: { t: 'パラメータ', m: ['パラメータ'], d: '練習で決まる、網の中の数。その個数で、モデルの大きさを表す。' },
    bench: { t: 'BIG-bench', m: ['BIG-bench'], d: '言葉のモデルの力を測るために、多くの課題を集めた物。' },
    morph: { t: '形態素解析', m: ['形態素解析'], d: '文を、意味のある一番小さい単位に分け、種類を付ける事。' },
    sup: { t: '教師あり学習', m: ['教師あり学習'], d: '人が付けた正解と一緒に、見本から学ぶ学び方。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    reply: { t: '10 通の返事', m: [], d: '同じ頼みを 10 回して出てきた返事を、同じ物どうしでまとめた数。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-023', tab: '次の語を当て続ける', color: C.orange,
    kick: 'AI・機械学習 ・ 第 74 回 ／ 全 251 回', title: '次の語を当て続ける',
    goal: '文章を書く AI が何をしているかを数で説明し、返事の下書き AI の設定書を会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['文', C.blue], ['いま見ている所', C.yellow], ['AI がしていること', C.orange], ['出てきた語・答え', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { next, count, ten, ppl, fits, OLDP, NEWP }, // 頁の中の計算（ai-023.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'LLM は、次に来る語を当て、足しては、また当てて文を書く。温度はばらつきだけを変え、正しさは人が測る' });
})();
