// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-122：言葉で探す・両方で探す（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：言葉で探す・両方で探す・順位の統合の公式の案内と論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-194.js・ai-121.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-122.test.ts が確かめる） ----
  // 掃除機の店の説明書を分けた 16 個のかけら：[文, 語に分けた物, 意味の数]。商品も数も、説明のために作った例
  // 意味の数：本物は埋め込みのモデルが作る。ここでは、話の種類ごとの強さを先に用意した（書いていない種類は 0）
  const KINDS = ['値段', '表示', '困った時', '手続き'];
  const DOCS = [
    [['フィルター F-201 は 800 円です。', 'フィルター F-201 800 円', { 値段: 9, 部品: 6, 安い: 2 }],
      ['フィルター F-202 は 950 円です。', 'フィルター F-202 950 円', { 値段: 9, 部品: 6, 安い: 1 }],
      ['フィルター F-210 は 1,200 円です。', 'フィルター F-210 1200 円', { 値段: 9, 部品: 6 }],
      ['フィルター F-220 は 1,500 円です。', 'フィルター F-220 1500 円', { 値段: 9, 部品: 6, 高い: 1.5 }]],
    [['E-04 の表示は、ふたの印です。', 'E-04 表示 ふた 印', { 表示: 9, 箱: 2 }],
      ['E-05 の表示は、ごみが一杯の印です。', 'E-05 表示 ごみ 一杯 印', { 表示: 9, 箱: 3, ごみ: 3 }],
      ['E-14 の表示は、電池が熱い印です。', 'E-14 表示 電池 熱い 印', { 表示: 9, 電気: 3 }],
      ['E-15 の表示は、車輪が止まった印です。', 'E-15 表示 車輪 止まる 印', { 表示: 9, 動き: 4 }]],
    [['電源が入らない時は、3 時間 充電します。', '電源 入る 時 3 時間 充電', { 電気: 7, 動き: 6 }],
      ['吸う力が弱い時は、フィルターを水で洗います。', '吸う 力 弱い 時 フィルター 水 洗う', { 吸う: 8, 洗う: 6, 部品: 3 }],
      ['音が大きい時は、先の部品の髪の毛を取ります。', '音 大きい 時 先 部品 髪の毛 取る', { 音: 9, 部品: 3 }],
      ['においが出る時は、ごみの箱を洗います。', 'におい 出る 時 ごみ 箱 洗う', { におい: 9, 洗う: 3, ごみ: 3 }]],
    [['返品は、買った日から 14 日まで受け付けます。', '返品 買う 日 14 受け付ける', { 返す: 9, お金: 4, 日: 3 }],
      ['修理は、電話で申し込みます。', '修理 電話 申し込む', { 直す: 9, 電話: 4 }],
      ['保証は 1 年です。領収書が要ります。', '保証 1 年 領収書 要る', { 保証: 9, 日: 3 }],
      ['配達の日は、前の日まで変えられます。', '配達 日 前 変える', { 配達: 9, 日: 4 }]]
  ];
  // 質問：[文, 語に分けた物, 意味の数, かけらの行, かけらの列, 種類（0＝番号・1＝言い換え・2＝どちらでも）]。Ｆ－２２０ などは、大きい字（全角）で打たれた番号
  const QS = [
    ['F-202 の値段は？', 'F-202 値段', { 値段: 9, 部品: 3 }, 0, 1, 0], ['Ｆ－２２０は、いくら？', 'Ｆ－２２０ いくら', { 値段: 9, 部品: 3 }, 0, 3, 0],
    ['E-05 は、何の印？', 'E-05 何 印', { 表示: 9 }, 1, 1, 0], ['Ｅ－１４が出た', 'Ｅ－１４ 出る', { 表示: 9 }, 1, 2, 0],
    ['スイッチを押しても動かない', 'スイッチ 押す 動く', { 電気: 5, 動き: 7 }, 2, 0, 1], ['うるさい時は？', 'うるさい 時', { 音: 9 }, 2, 2, 1],
    ['お金を返してほしい', 'お金 返す', { 返す: 7, お金: 7 }, 3, 0, 1], ['届くのを、遅らせたい', '届く 遅らせる', { 配達: 8, 日: 5 }, 3, 3, 1],
    ['保証は何年？', '保証 何 年', { 保証: 9, 日: 3 }, 3, 2, 2], ['フィルターは水で洗える？', 'フィルター 水 洗う', { 洗う: 9, 部品: 5 }, 2, 1, 2]
  ];
  const ALL = DOCS.flatMap((d, i) => d.map(([t, w, m], j) => ({ i, j, t, w: w.split(' '), m })));
  const flat = (w) => w.normalize('NFKC').replace(/[－‐−]/g, '-'); // 字の形をそろえる：大きい字の番号を、ふつうの字にする
  // BM25：珍しい語ほど重く（idf）、多く出るほど少しずつ足し（k1 = 1.2）、長い文は割り引く（b = 0.75）
  const K1 = 1.2, BB = .75, AVG = ALL.reduce((n, c) => n + c.w.length, 0) / ALL.length;
  const df = (w) => ALL.filter((c) => c.w.includes(w)).length, idf = (w) => Math.log(1 + (ALL.length - df(w) + .5) / (df(w) + .5));
  const bm = (ws, c) => ws.reduce((n, w) => { const f = c.w.filter((x) => x === w).length; return n + (f ? idf(w) * f * (K1 + 1) / (f + K1 * (1 - BB + BB * c.w.length / AVG)) : 0); }, 0);
  const cos = (a, b) => { const d = Object.keys(a).reduce((n, k) => n + a[k] * (b[k] || 0), 0), l = (v) => Math.sqrt(Object.values(v).reduce((n, x) => n + x * x, 0)); return d / (l(a) * l(b)); };
  const order = (L) => L.filter((c) => c.n > 1e-9).sort((x, y) => y.n - x.n || x.i - y.i || x.j - y.j).map((c, r) => ({ ...c, r: r + 1 }));
  const byWord = (q, even = true) => order(ALL.map((c) => ({ ...c, n: bm(q[1].split(' ').map((w) => (even ? flat(w) : w)), c) })));
  const byMean = (q) => order(ALL.map((c) => ({ ...c, n: cos(q[2], c.m) })));
  // 順位の統合（RRF）：それぞれの 1 ÷（60 ＋ 順位）を足す。出てこなかった方は 0
  const KR = 60, rr = (r, k = KR) => (r ? 1 / (k + r) : 0);
  const byBoth = (q, even = true, k = KR) => { const A = byWord(q, even), M = byMean(q), f = (L, c) => L.find((x) => x.i === c.i && x.j === c.j)?.r || 0; return order(ALL.map((c) => { const a = f(A, c), b = f(M, c); return { ...c, a, b, n: rr(a, k) + rr(b, k) }; })); };
  const WAY = [byWord, (q) => byMean(q), byBoth];
  // 正しいかけらが何位か。点が同じ物は、先に並ぶと数える（どれか決められない時は、当たりにしない）
  const place = (L, q) => { const m = L.find((c) => c.i === q[3] && c.j === q[4]); return m ? L.filter((c) => c.n >= m.n - 1e-9).length : Infinity; };
  const test = (w, k = 1, even = true) => { const r = QS.map((q) => { const L = WAY[w](q, even), at = place(L, q); return { q: q[0], i: q[3], j: q[4], kd: q[5], at, ok: at <= k, t: L[0] }; }); return { r, all: QS.length, hit: r.filter((x) => x.ok).length }; };
  const RUN = [0, 1, 2].map((w) => test(w)), RAW = [0, 1, 2].map((w) => test(w, 1, false)), TOP3 = [0, 1, 2].map((w) => test(w, 3));
  const kindHit = (w, m) => RUN[w].r.filter((x) => x.kd === m && x.ok).length, kindAll = (m) => QS.filter((q) => q[5] === m).length;
  const NM = []; // 各ステップの、物の名前（動きごと。最後の 1 つは結果の板）
  const names = (a) => { NM.push(a); return (i) => a[i]; };

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    job: { k: 'doc', c: C.blue, term: 'ask' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    tool: { k: 'doc', c: C.orange, term: 'cmp' },
    man: { k: 'man', c: C.teal, term: 'person' },
    db: { k: 'db', c: C.orange, term: 'mach' },
    res: { k: 'any', c: C.green, term: 'table' }
  };
  const at = (id) => { const q = scnPos(id); return q && q.op > .01 ? { ...OB[id], ...q, id } : null; };

  // ---- 物を描く（o.bare：自分の台を描かない） ----
  const base = (ob, w, d, o) => (o.bare ? '' : padR(ob.x, ob.y, w * ob.s, d * ob.s, C.gray, { f: 7, r: 26 * ob.s, id: ob.id }));
  // LLM（ai-113.js と同じ形）
  function drawHead(ob, o = {}) { const { x, y, s } = ob, c = o.c || C.orange; const L = localProj(x, y, s);
    const a = L(0, 0, 104), b = L(0, 0, 124);
    return base(ob, 150, 130, o) + rprism(rrectPts(-34, -30, 68, 60, 12), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-12, -12, 24, 24, 6), 8, 12, C.gray, { topPct: 30, shadow: false }, L) +
      rprism(rrectPts(-46, -34, 92, 68, 16), 20, 84, c, { topPct: 20, shadow: false }, L) +
      onFront(L, -46, 34, 104, s, `<rect x="12" y="14" width="68" height="52" rx="12" fill="#fffdf8" ${SK}/>` + (o.face ? ((BS = s), tx(46, 47, o.face, { a: 'middle', z: 21 })) : `<circle cx="32" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><circle cx="60" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><path d="M34 54h24" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`)) +
      `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INKC}" stroke-width="2"/><circle cx="${b[0]}" cy="${b[1]}" r="${6 * s}" fill="${o.lit ? C.yellow : '#fffdf8'}" stroke="${INKC}" stroke-width="${1.4 * s}"/>`; }
  // 立てた板：字の表。w・h：板の大きさ、rows：板に貼る絵
  function drawBoard(ob, w, h, inner, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, w + 26, 110, o) + rprism(rrectPts(-w / 2 - 4, -22, w + 8, 44, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-w / 2, -6, w, 12, 5), 8, h, o.c || C.orange, { topPct: 28, shadow: false }, L) + onFront(L, -w / 2, 6, h + 8, s, `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="5" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${inner}`); }
  let BS = 1; // いま描いている板の大きさ。小さい板でも、字は画面の上で 12px 以上にする（Q-3）
  const tx = (x, y, w, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" style="font-size:${Math.max(o.z || 19, 17.2 / BS).toFixed(2)}px;font-weight:800;fill:${o.c || INKC}">${w}</text>`;
  const row = (y, w, c, op = .55) => `<rect x="8" y="${y}" width="${w}" height="28" rx="5" fill="${c}" opacity="${op}"/>`;
  // 表：cols＝[見出し, 真ん中の x]、rows＝[[字, …], …]。hl：光らせる行、hc：光らせる列、bad・good：赤・緑の字の [行, 列]
  const drawTbl = (ob, w, cols, rows, o = {}) => { BS = ob.s; const mid = o.mid || cols.slice(1).map((c, i) => (c[1] + cols[i][1]) / 2), edge = [6, ...mid, w - 6];
    return drawBoard(ob, w, 142, (o.hc >= 0 ? `<rect x="${edge[o.hc] + 2}" y="8" width="${edge[o.hc + 1] - edge[o.hc] - 4}" height="126" rx="5" fill="${o.hcc || C.yellow}" opacity=".5"/>` : '') + [].concat(o.hl ?? []).map((i) => (i >= 0 ? row(36 + i * 25, w - 16, C.yellow) : '')).join('') +
      cols.map(([h, x], i) => tx(x, 27, h, { a: 'middle', c: INKC })).join('') + `<path d="M10 34H${w - 10}${mid.map((x) => `M${x} 10V132`).join('')}" stroke="${INKC}" stroke-width="1.4"/>` +
      rows.map((r, i) => r.map((v, j) => tx(cols[j][1], 57 + i * 25, v, { a: 'middle', c: (o.bad || []).some(([a, b]) => a === i && b === j) ? '#c0392b' : (o.good || []).some(([a, b]) => a === i && b === j) ? '#1f7a4d' : INKC })).join('')).join('') + (o.over || ''), { ...o, c: o.c || C.blue }); };
  // 文の板：o.rows＝[[語, …], …]。o.gap：語の間の開き（0〜1）、o.lit＝{ '行-語の番号': 色 }：光らせる語、o.box：語を枠で囲む、o.win＝[はじめ, 数]：1 行目に、動く枠
  const wl = (w) => [...w].reduce((n, c) => n + (c === ' ' ? .32 : /[wmWM]/.test(c) ? .95 : /[iltfjI]/.test(c) ? .42 : c.charCodeAt(0) < 256 ? .66 : 1), 0); // 字の幅（日本語 1 字を 1 とする）
  const drawDoc = (ob, o = {}) => { BS = ob.s; const g = 5 * (o.gap || 0), rows = o.rows || [['新しい', '？']], n1 = wl(rows[0].join('')), z = Math.max(20, 17 / BS, rows.length > 1 ? 0 : Math.min(28, (214 - 5 * Math.max(1, o.gap || 0) * (rows[0].length - 1)) / n1)), y0 = rows.length > 2 ? 40 : rows.length > 1 ? 55 : 80; let s = '';
    rows.forEach((r, i) => { const len = r.reduce((n, w) => n + wl(w) * z, 0) + g * (r.length - 1), y = y0 + i * 40; let x = Math.max(6, (236 - len) / 2); const xs = [];
      r.forEach((w, j) => { const ww = wl(w) * z, c = (o.lit || {})[`${i}-${j}`]; xs.push([x, x + ww]); s += (c || (o.box && g > 1) ? `<rect x="${x - 1.5}" y="${y - z}" width="${ww + 3}" height="${z * 1.35}" rx="4" fill="${c || C.blue}" opacity="${c ? .55 : .18}"/>` : '') + tx(x, y, w, { z }); x += ww + g; });
      if (i === 0 && o.win) { const [a, n] = o.win, at2 = (v, e) => { const k = Math.min(Math.floor(v), xs.length - 1), m = Math.min(k + 1, xs.length - 1); return xs[k][e] + (xs[m][e] - xs[k][e]) * (v - k); }; s += `<rect x="${at2(a, 0) - 3}" y="${y - z - 4}" width="${at2(a + n - 1, 1) - at2(a, 0) + 6}" height="${z * 1.35 + 8}" rx="6" fill="none" stroke="${C.orange}" stroke-width="4"/>`; } });
    return drawBoard(ob, 236, 142, s, { ...o, c: o.c || C.blue }); };
  // 字の表：o.cols＝[[見出し, 真ん中の x], …]、o.rows＝[[字, …], …]、o.w：板の幅
  const drawT = (ob, o = {}) => drawTbl(ob, o.w || 200, o.cols || [['語', 100]], o.rows || [], { ...o, c: ob.c });
  // 絵の板：o.pic(板の大きさ)＝中の絵（236 × 142）。o.cols があれば字の表
  const face = (f) => (ob, o) => (o.pic ? ((BS = ob.s), drawBoard(ob, 236, 142, o.pic(ob.s), { ...o, c: ob.c })) : o.cols ? drawT(ob, o) : f(ob, { ...o, c: ob.c }));
  // 確かめる人（ai-040.js と同じ形）
  function drawMan(ob, o = {}) { const { x, y, s } = ob, c = ob.c; const L = localProj(x, y, s), q = { shadow: false }, hy = y - 116 * s, r = 23 * s;
    return base(ob, 120, 120, o) + rprism(rrectPts(-19, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + rprism(rrectPts(3, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) +
      rprism(rrectPts(-35, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...q }, L) + rprism(rrectPts(-22, -12, 44, 24, 10), 32, 58, c, { topPct: 26, ...q }, L) + rprism(rrectPts(22, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...q }, L) +
      `<circle cx="${x}" cy="${hy}" r="${r}" fill="#f0c8a0" stroke="${INKC}" stroke-width="${1.5 * s}"/>` +
      `<path d="M${x - r} ${hy + r * .1}C${x - r * 1.15} ${hy - r * 1.35} ${x + r * 1.15} ${hy - r * 1.35} ${x + r} ${hy + r * .1}C${x + r * .7} ${hy - r * .45} ${x + r * .1} ${hy - r * .3} ${x - r * .3} ${hy - r * .55}C${x - r * .55} ${hy - r * .3} ${x - r * .8} ${hy - r * .2} ${x - r} ${hy + r * .1}Z" fill="#4b3a2f" stroke="${INKC}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>` +
      `<circle cx="${x - r * .3}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><circle cx="${x + r * .42}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><path d="M${x - r * .15} ${hy + r * .5}q${r * .22} ${r * .2} ${r * .45} 0" fill="none" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linecap="round"/>`; }
  // 道具の箱：まとめる道具は、足す印。探す道具（o.term が seek）は、虫めがね。o.rows＝正面の字、o.lit：動いている（灯りが黄）、o.warn：注意（赤）
  function drawMach(ob, o = {}) { const { x, y, s } = ob, W = 210, D = 70, L = localProj(x, y, s); BS = s; const rows = o.rows || [['取り込む'], ['道具']];
    return base(ob, W + 24, D + 50, o) + rprism(rrectPts(-W / 2 - 4, -D / 2 - 4, W + 8, D + 8, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-W / 2, -D / 2, W, D, 12), 8, 88, ob.c, { topPct: 24, shadow: false }, L) +
      rprism(rrectPts(-62, -7, 124, 14, 4), 96, 2, INKC, { topPct: 0, shadow: false }, L) + (o.term === 'seek' ? onFront(L, -52, 0, 146, s, `<path d="M60 31L75 45" stroke="#fffdf8" stroke-width="13" stroke-linecap="round"/><circle cx="47" cy="20" r="21" fill="#fffdf8"/><path d="M60 31L75 45" stroke="${INKC}" stroke-width="8" stroke-linecap="round"/><circle cx="47" cy="20" r="17" fill="#dcebfb" stroke="${INKC}" stroke-width="4"/><path d="M37 19a10 10 0 0 1 8-8" fill="none" stroke="#fffdf8" stroke-width="3.4" stroke-linecap="round"/>`) : onFront(L, -52, 0, 146, s, `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 2V50M26 26H74" stroke="#fffdf8" stroke-width="21"/><path d="M50 2V50M26 26H74" stroke="${INKC}" stroke-width="15"/><path d="M50 2V50M26 26H74" stroke="#2f6fe0" stroke-width="9"/></g>`)) +
      onFront(L, -W / 2, D / 2, 96, s, `<rect x="12" y="10" width="${W - 50}" height="68" rx="8" fill="#fffdf8" ${SK}/>` + rows.map((r, i) => tx(12 + (W - 50) / 2, (rows.length > 1 ? 38 : 52) + i * 27, r[0], { a: 'middle', z: 21 })).join('') + `<circle cx="${W - 19}" cy="26" r="8" fill="${o.warn ? '#e0604c' : o.lit ? C.yellow : '#fffdf8'}" ${SK}/><path d="M${W - 27} 50h16M${W - 27} 60h16" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`); }
  // 探し方の色：言葉＝青、意味＝青緑、両方＝橙
  const WC = ['#a9c8f5', '#8fd0c6', '#f3c998'], WN = ['言葉', '意味', '両方'];
  // かけらの表：横の 1 行が 1 つの種類、ます 1 つが 1 つのかけら。丸は、10 問の答えがあるかけら（緑＝当たり、赤＝外れ）
  const grid = (title, run, o = {}) => ({ pic: () => tx(118, 28, title, { a: 'middle', z: 20 }) + `<path d="M12 35H224" stroke="${INKC}" stroke-width="1.3"/>` +
    KINDS.map((w, i) => tx(10, 57 + i * 25, w, { z: 20 }) + [0, 1, 2, 3].map((j) => { const m = run.r.find((x) => x.i === i && x.j === j); return `<rect x="${94 + j * 34}" y="${39 + i * 25}" width="32" height="22" rx="3" fill="${WC[o.w || 0]}" stroke="${INKC}" stroke-width="1.1"/>` + (m && !o.plain ? `<circle cx="${110 + j * 34}" cy="${50 + i * 25}" r="7" fill="${m.ok ? '#1f9d57' : '#e0604c'}" stroke="#fffdf8" stroke-width="2"/>` : ''); }).join('')).join('') });
  // 棒の図：[名前, 長さ（0〜1）, 数, 色]。名前は左、棒は右
  const hb = (title, rows, n = 9) => ({ pic: () => tx(118, 28, title, { a: 'middle', z: 20 }) + `<path d="M12 35H224" stroke="${INKC}" stroke-width="1.3"/>` + rows.slice(0, n).map(([w, k, v, c], i) => tx(10, 62 + i * 32, w, { z: 20 }) + `<rect x="78" y="${44 + i * 32}" width="${(96 * k).toFixed(1)}" height="22" rx="3" fill="${c || WC[0]}" stroke="${INKC}" stroke-width="1.2"/>` + tx(82 + 96 * k, 62 + i * 32, v, { z: 20 })).join('') });
  const DRAW = { man: drawMan, db: (ob, o) => (o.term === 'llm' ? drawHead(ob, { ...o, c: ob.c }) : drawMach(ob, o)), doc: (ob, o) => face(drawDoc)(ob, o), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問の文: 'text', 考える所: 'q', かけら: 'chunk', かけらの表: 'grid', 索引: 'idx', 語の重さ: 'wt', '2 つの順位': 'two', '2 つの点': 'pts', 探す道具: 'seek', まとめる道具: 'join' };
  const termOf = (id, w) => TERM_OF[w] || OB[id].term;
  const COLT = {};

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id) && id !== o.hide).sort((a, b) => at(a).x - at(b).x);
    for (const id of ids) { const q = at(id); const tm = ((o.of || {})[id] || {}).term || q.term; s += `<g data-term="${tm}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k]({ ...q, c: COLT[tm] || q.c }, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
    return s; }
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は、字の札で描く（B-15）。札は物と 1 つの組にする
  const PIC = { 紙: `<path d="M12 12h34M12 22h50M12 30h50M12 38h30" stroke="${INKC}" stroke-width="3"/><path d="M74 14v20M74 40v.1" stroke="#2f6fe0" stroke-width="5" stroke-linecap="round"/>` };
  const slip = (q, w, c = C.blue, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-50, -4, 100, 8, 3), 0, 50, c, { topPct: 30, shadow: false }, L) + onFront(L, -50, 4, 50, s, `<rect x="3" y="3" width="94" height="44" rx="3" fill="#fffdf8" ${SK}/>` + (PIC[w] || tx(50, 35, w, { a: 'middle', z: 27 }))); };
  const carry = (q, w, c, o = {}) => { const g = [q[0], q[1] - 18]; return `<g data-term="${o.term || 'input'}" style="cursor:help">${slip(g, o.w || '', c)}${say(q, w, c, 1, '')}</g>`; };
  // a から d ミリ秒で、from から to へ渡る。着いたら消える（keep：着いた所に残る）
  const send = (t, a, d, from, to, w, c, o = {}) => { const k = P(t, a, d); return t < a || (k >= 1 && !o.keep) ? '' : carry(arc(from, to, o.h || 0, k), w, c, o); };
  // 物の名前は真下（B-5）。物と 1 つの組にし、どちらに指を置いても同じ説明が出る。0.97 倍の物は台が大きいので、少し下げる
  const nm = (ob, w) => tagS(ob.x, 452, w, { op: nameIn(), dot: COLT[termOf(ob.id, w)] || ob.c, size: 17 });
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
  // 板は左の上が高いので、札を右へ寄せて、板の見出しを隠さない。図の右の端は越えない
  const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 9.6 : 17), 0);
  const above = (ob, s, c, y = TOP) => say([ob.k !== 'doc' && ob.k !== 'any' ? ob.x : Math.min(ob.x + 74, 984 - (wide(s) + 40) / 2), y], s, c);
  const Z3 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[168, 500, 832][i], 370, s]])); // 板は高く、床は広いので、物ごとに大きさを決める

  const on = (t, i) => t >= B(i) && t < B(i + 1);
  const D3 = (...ids) => ids.map((id) => at(id)).reduce((a, q) => (a && q ? [...a, q] : null), []);
  // 結論の札：注意の 1 文は、1 行目の終わりのすぐ後ろに置く
  const cl = (t, title, line1, more, a0, end = B(5)) => concl(t, end, title, line1, 34 + wide(line1) + 40, more, a0);
  const eg = (t, i, title, lines, c) => note(N3[i - 2], 470, 296, '具体例　' + title, lines, c, ap(t, B(i) + 1100, 400));
  const X4 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[116, 356, 604, 858][i], 370, s]])); // 4 つの物の時
  const stepN = (t, a, n, d = 300) => Math.max(0, Math.min(n, Math.floor((t - a) / d) + 1)); // a から d ミリ秒ごとに 1 行ずつ

  // 2 列の表。列の幅は、中の字の長さから決める（字が仕切りに触れない）
  const T2 = (a, b, rows, o = {}) => { const wd = (j) => Math.max(...[[a, b], ...rows].map((r) => wl(r[j]))) * 21.8 + 16, k = Math.max(1, 224 / (wd(0) + wd(1))), c1 = wd(0) * k, c2 = wd(1) * k; return { w: c1 + c2 + 12, mid: [6 + c1], cols: [[a, 6 + c1 / 2], [b, 6 + c1 + c2 / 2]], rows, ...o }; };
  const one = (h, rows, o = {}) => ({ w: o.w || 236, cols: [[h, (o.w || 236) / 2]], rows: rows.map((x) => [x]), ...o });
  // 物が 2〜4 個ならぶ場面。o.hop[i]＝[[渡す物の番号, 受ける物の番号, 札, 小さい字, 色], …]：順に 1 つずつ渡る。o.wait[i]：地図の上の動きが終わるまで、表を待たせる時間。全部渡ってから、右の表が 1 行ずつ埋まる
  // o.of(i, k, g)＝物ごとの様子。i：いまの動き、k：出した行の数、g：着いた札の数。o.rows[i]：その動きで出す行の数、o.ab[i]＝[物の番号, 真上の札, 色]
  const HALF = { man: 80, doc: 125, head: 92, any: 125, db: 134 };
  const chain = (t, q, n, o) => { let i = 0; while (i < n - 1 && t >= B(i + 1)) i++;
    const hs = (o.hop || {})[i] || [], rows = (o.rows || {})[i] || 1, b0 = i ? B(i) : 950, d = hs.length > 2 ? 270 : 390, k = stepN(t, hs.length ? b0 + hs.length * (d + 15) + 20 : i ? B(i) + ((o.wait || {})[i] || 250) : 1850, rows, hs.length ? 60 : rows > 3 ? 190 : 280), g = hs.filter((h, j) => t >= b0 + (j + 1) * (d + 15) - 15).length;
    const nn = o.nm(i), of = o.of(i, k, g);
    let s = named(q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: Object.fromEntries(q.map((ob, j) => [ob.id, { ...of[j], term: termOf(ob.id, nn[j]) }])) }), ...q.map((ob, j) => [ob, nn[j]]));
    hs.forEach(([a, b, w, txt, c], j) => { const dir = b > a ? 58 : -58; s += send(t, b0 + j * (d + 15), d, [q[a].x + dir, 290], [q[b].x - dir, 290], w, c || C.blue, { w: txt, term: termOf(q[a].id, nn[a]), h: Math.abs(b - a) > 1 ? 70 : 0 }); });
    const a = (o.ab || {})[i]; if (a && t >= B(i) + (i === n - 1 ? 200 : 1000)) s += above(q[a[0]], a[1], a[2]);
    return s; };
  const G = C.green, O = C.orange, U = C.blue, R = C.red;
  const V = (k) => (n, x) => (k > n ? x : '？');
  const q2 = (...a) => ({ rows: a.map((x) => [x]) });

  // ---- 物の名前（動きごと。左から順。最後は結果の板） ----
  const M3 = (...r) => r;
  const QT = '質問の文', TH = '考える所', CK = 'かけら', GR = 'かけらの表', IX = '索引', WT = '語の重さ', TW = '2 つの順位', PZ = '2 つの点', MS = '探す道具', MJ = 'まとめる道具';
  const N_WH = names(M3([TH, MS, '得意な質問'], [TH, MS, '見る物'], [QT, MS, '番号の時'], [QT, MS, '言い換えの時'], [QT, MS, 'どちらでもの時'], [TH, MJ, 'これから']));
  const N_KW = names(M3([QT, MS, '分けた語'], [IX, MS, '速い わけ'], [IX, MS, '引いた結果'], [IX, MS, '引いた結果'], [QT, MS, '字の形'], [TH, MS, '使う時']));
  const N_BM = names(M3([CK, MS, '点の元'], [TH, MS, '手がかり'], [WT, MS, '語の数'], [CK, MS, '出た数の点'], [CK, MS, '長さの点'], [TH, MS, '点の使い方']));
  const N_CM = names(M3([GR, MS, '測った結果'], [TH, MS, '苦手な物'], [GR, MS, '番号の 4 問'], [GR, MS, '言い換えの 4 問'], [GR, MS, '残りの 2 問'], [TH, MJ, 'する事']));
  const N_HY = names(M3([QT, MJ, '使う物'], [TH, MJ, '残る文'], [QT, MJ, '番号の時'], [QT, MJ, '言い換えの時'], [GR, MJ, '測った結果'], [TH, MJ, '作る物']));
  const N_RR = names(M3([TW, MJ, '足す物'], [PZ, MJ, '物差し'], [TH, MJ, '順位の点'], [TW, MJ, 'F-202 の点'], [TW, MJ, 'F-210 の点'], [TH, MJ, '上に来る文']));
  const N_LM = names(M3([QT, MJ, '分かる事'], [TH, MJ, '見ている物'], [TW, MJ, 'まとめた順'], [TW, MJ, '足した点'], [GR, MJ, '渡す数と当たり'], [TH, MJ, '次の手']));
  const N_GO = names(M3([TH, MS, '進める順'], [TH, MS, '多い質問'], [QT, MS, '1 週目'], [QT, MS, '2 週目'], [GR, MJ, '3 週目'], [TH, MJ, '並べる 3 つ']));
  // 図の中の動き：i 番目の動きの、始めから d ミリ秒で 0 → 1
  const go = (t, i, d = 750, a = 120) => clamp((t - B(i) - a) / d);
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k - 1e-9));
  // 1 つのステップの図：c.nm＝物の名前、c.L[i]＝左の板、c.db(i, k, g, t)＝棚の様子、c.T[i](v, k)＝結果の表
  const view = (c) => fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene();
    return chain(t, q, 6, { rows: c.rows, hop: c.hop, wait: c.wait, ab: c.ab, nm: c.nm, of: (i, k, g) => [c.L[i], c.db(i, k, g, t), c.T[i](V(k), k)] }) + cl(t, ...c.cl) + reason(t, ...c.why) + c.eg.map((e, n) => eg(t, n + 2, ...e)).join(''); });
  const LAY = Z3(['job', .84], ['db', .94], ['res', .84]);
  const oks = (k, ...a) => a.filter(([i]) => i < k); // 出た行だけに色を付ける
  // 1：言葉で探す・意味で探す
  const num = (n) => n.toLocaleString('en-US'), rt = (r) => `${r.hit} 問`, f4 = (x) => x.toFixed(4), [R0, R1, R2] = RUN, LN = (a, b) => T2('測る物', '結果', a, b), F2 = (...x) => x.map((w) => [w]);
  const WORD = F2('同じ語を', '探す'), MEAN = F2('話の近さを', '比べる'), JOIN = F2('順位を', '足す'), TWO = F2('両方で', '探す');
  const S_WH = { kind: 'intro', short: '2 つの探し方', title: '言葉で探す・意味で探す：得意な質問が、違う', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '番号や名前は言葉で、言い換えは意味で探すのが得意',
    layout: LAY, metrics: { say: '質問', ans: '得意な方' },
    now: [[0, '結論：得意な質問が、違う', '言葉で探すとは、質問と同じ語が有る文を出す事です。意味で探すとは、言い方が違っても、話の近い文を出す事です。'],
      [B(1), '理由：見ている物が、違うから', '言葉の方は、同じ語が有るかを見ます。意味の方は、文を数の並びに直し、話の近さを見ます。'],
      [B(2), '具体例：番号の質問', '正しい文が 1 位なら「当たり」とします。「F-202 の値段は？」は、言葉が当たりで、意味は別の番号の文でした。'],
      [B(3), '具体例：言い換えの質問', '「お金を返してほしい」です。答えは「返品は…」の文です。同じ語が無いので、言葉の方では出ません。'],
      [B(4), '具体例：どちらでもよい質問', '「保証は何年？」です。「保証」の語も、話も同じです。どちらの方でも、当たりでした。'],
      [B(5), '結論：だから、両方を使う', 'この回の終わりには、3 つの探し方を同じ 10 問で比べ、どれを使うかを会議で提案できます。']],
    paras: [p('<b>結論：</b>言葉で探すとは、同じ語の有る<b>かけら</b>（資料を、探しやすい長さに分けた部分）を出す事です。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>意味の方は、前に学んだ「埋め込み」を使います。文を数の並びに直し、質問に近い物を出すやり方で、ベクトル検索とも言います。', B(1)),
      p('<b>具体例：</b>この回の資料は、掃除機の店の説明書を分けた 16 個のかけらです。部品の値段、画面に出る番号、困った時、手続きの 4 種類が、4 つずつ有ります。説明のために作った例です。', B(2)),
      p('<b>結論：</b>社員やお客さんは、番号でも、自分の言い方でも聞きます。どちらか 1 つの探し方では、片方の人が困ります。', B(5))],
    callout: ['間違えやすい所', '「意味で探す方が新しいから、いつも良い」ではありません。番号や人の名前では、言葉で探す方がよく当たります。'],
    changes: [['+', '番号の質問と言い換えの質問で、得意な探し方を言える']],
    draw: view({ nm: N_WH, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '質問', 'F-202', O]], 3: [[0, 1, '質問', '返して', O]], 4: [[0, 1, '質問', '保証', O]] },
      L: [q2('どう、', '探す？'), q2('何を、', '見ている？'), q2('F-202 の', '値段は？'), q2('お金を', '返してほしい'), q2('保証は', '何年？'), q2('どちらを、', '使う？')],
      db: (i, k, g) => ({ rows: i === 5 ? TWO : F2('2 通りで', '探す'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('探し方', '得意', [['言葉', v(0, '番号・名前')], ['意味', v(1, '言い換え')]], { hl: k - 1 }), (v, k) => T2('探し方', '見る物', [['言葉', v(0, '同じ語')], ['意味', v(1, '話の近さ')]], { hl: k - 1 }), (v, k) => T2('探し方', '1 位の文', [['言葉', v(0, 'F-202')], ['意味', v(1, 'F-210')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => T2('探し方', '1 位の文', [['言葉', v(0, '出ない')], ['意味', v(1, '返品は…')]], { hl: k - 1, good: oks(k, [1, 1]), bad: oks(k, [0, 1]) }), (v, k) => T2('探し方', '1 位の文', [['言葉', v(0, '保証は…')], ['意味', v(1, '保証は…')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => one('比べる 3 つ', [v(0, '言葉だけ'), v(1, '意味だけ'), v(2, '両方')], { hl: k - 1 })],
      ab: { 1: [2, '見る物が、違う', O], 2: [2, '番号は、言葉', U], 3: [2, '言い換えは、意味', G], 4: [2, 'どちらも、当たり', G], 5: [2, '測って、決める', C.teal] },
      cl: ['言葉は番号や名前が得意、意味は言い換えが得意', '外れる質問が、違う', '新しい方が いつも良い、ではない'],
      why: ['言葉は「同じ語が有るか」、意味は「話が近いか」を見るから', '見ている物が違うと、見つかる文も違う'],
      eg: [['番号の質問', ['「F-202 の値段は？」', '→ 言葉だけ、当たる'], U], ['言い換えの質問', ['「お金を返してほしい」', '→ 意味だけ、当たる'], G], ['どちらでも', ['「保証は何年？」', '→ どちらも、当たる'], O]] }) };

  // 2：キーワード検索
  const S_KW = { kind: 'mech', short: 'キーワード', title: 'キーワード検索：質問の語が、そのまま有る文を出す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'キーワード検索とは、質問の語が有る文を出す探し方',
    layout: LAY, metrics: { say: '引く語', ans: '出た文' },
    now: [[0, '結論：同じ語を、探す', 'キーワード検索とは、質問を語に分け、その語がそのまま書いてある文を出す探し方です。'],
      [B(1), '理由：索引を、先に作ってあるから', '索引は、どの語がどの文に有るかの一覧です。先に作っておくので、文を全部は読まずに、速く見つけます。'],
      [B(2), '具体例：「F-202」を引く', '索引で「F-202」を引くと、文が 1 つだけ出ました。「F-201」は、数字が 1 つ違うので、別の語です。'],
      [B(3), '具体例：言い換えは、決まらない', '「うるさい時は？」の答えは「音が大きい時は…」の文です。「うるさい」は無く、「時」で 4 つ出て、決まりません。'],
      [B(4), '具体例：字の形が、違う', '「Ｆ－２２０」のように大きい字（全角）で打つと、別の語になり、外れます。字の形をそろえると当たります。'],
      [B(5), '結論：だから、番号や名前に使う', '品番・名前・決まった言い方を探す時に使います。語の分け方は、しまう時と質問の時で同じにします。']],
    paras: [p('<b>結論：</b>「は」「の」のように、どの文にも有る語は外します。残った「F-202」「値段」のような語で探します。', 0),
      p('<b>理由：</b>索引は、本の後ろに付いている索引と同じです。語から、頁ではなく、かけらの番号を引きます。', B(1)),
      p('<b>具体例：</b>日本語は、語の間に空きが有りません。語に分ける道具を使うか、2〜3 字ずつに切ります。「F-202」が「F」と「202」に分かれる事も有るので、分けた結果を目で見て確かめます。', B(4)),
      p('<b>結論：</b>「うるさい ＝ 音が大きい」のような言い換えの一覧を、人が足す手も有ります。ただし、全部の言い方は書ききれません。', B(5))],
    callout: ['間違えやすい所', '「キーワード検索は古いから、もう要らない」ではありません。番号や名前を探す時は、今もよく当たる探し方です。'],
    changes: [['+', 'キーワード検索で、出る質問と出ない質問を言える']],
    draw: view({ nm: N_KW, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '語', 'F-202', U]], 3: [[0, 1, '語', '？', R]], 4: [[0, 1, '質問', 'F220', O]] },
      L: [q2('F-202 の', '値段は？'), T2('語', '有る文', [['F-202', '1 つ'], ['保証', '1 つ'], ['時', '4 つ']]), T2('語', '有る文', [['F-201', '1 つ'], ['F-202', '1 つ'], ['F-210', '1 つ']], { hl: 1 }), T2('語', '有る文', [['うるさい', '無い'], ['時', '4 つ'], ['音', '1 つ']], { hl: 0, bad: [[0, 1]] }), q2('Ｆ－２２０は、', 'いくら？'), q2('どんな時に', '使う？')],
      db: (i, k, g) => ({ rows: WORD, lit: i === 2 && g > 0, warn: i === 3 && g > 0 }),
      T: [(v, k) => one('分けた語', [v(0, 'F-202'), v(1, '値段')], { hl: k - 1 }), (v, k) => T2('やり方', '読む量', [['索引 無し', v(0, '文の全部')], ['索引 有り', v(1, '引いた所')]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('引いた語', '出た文', [['F-202', v(0, '950 円')], ['F-201', v(1, '別の語')]], { hl: k - 1, good: oks(k, [0, 1]) }), (v, k) => T2('引いた語', '出た文', [['うるさい', v(0, '無い')], ['時', v(1, '4 つ')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('字の形', '結果', [['そのまま', v(0, '外れ')], ['そろえた', v(1, '当たり')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), (v, k) => one('向いた質問', [v(0, '品番・番号'), v(1, '人や物の名前'), v(2, '決まった言い方')], { hl: k - 1 })],
      ab: { 1: [2, '先に、一覧を作る', O], 2: [2, '1 つだけ、出た', G], 3: [2, '答えに、決まらない', R], 4: [2, '形を、そろえる', O], 5: [2, '番号に、強い', C.teal] },
      cl: ['キーワード検索 ＝ 質問の語が、そのまま有る文を出す探し方', '語と文の一覧（索引）を引く', '言い換え には、弱い'],
      why: ['どの語がどの文に有るかの一覧を、先に作ってあるから', '文を全部は読まないので、速い'],
      eg: [['「F-202」', ['索引に、1 つだけ有る', '→ 950 円の文が出る'], G], ['「うるさい時は？」', ['答えは「音が大きい時」', ['→ 答えに、決まらない', R]], R], ['「Ｆ－２２０」', ['大きい字は、別の語', '→ 形をそろえて、当たる'], O]] }) };
  // 3：BM25。出た数の点と、長さの点（語の重さを掛ける前。ほかは平均の長さ・1 回の時）
  const tf = (f, len = 1) => f * (K1 + 1) / (f + K1 * (1 - BB + BB * len)), f2 = (x) => x.toFixed(2);
  const S_BM = { kind: 'mech', short: 'BM25', title: 'BM25：珍しい語が有る文ほど、上に出す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'BM25 とは、語の珍しさ・出た数・文の長さで点を付ける式',
    layout: LAY, metrics: { say: '点の元', ans: '付いた点' },
    now: [[0, '結論：3 つを見て、点を付ける', 'BM25 とは、キーワード検索で出た文に点を付けて並べる式です。語の珍しさ・出た数・文の長さを見ます。'],
      [B(1), '理由：語の大切さが、違うから', '「時」は 4 つの文に有り、見分けに役立ちません。「F-202」は 1 つだけに有り、大きな手がかりです。'],
      [B(2), '具体例：珍しいほど、重い', `16 の文のうち「F-202」は 1 つ、「時」は 4 つに有ります。語の重さは ${f2(idf('F-202'))} と ${f2(idf('時'))} で、珍しい方が重いです。`],
      [B(3), '具体例：出た数は、少しずつ', `同じ語が 1 回なら ${f2(tf(1))}、2 回なら ${f2(tf(2))}、10 回でも ${f2(tf(10))} です。くり返し書いても、点は少ししか上がりません。`],
      [B(4), '具体例：短い文は、少し有利', `同じ語が 1 回でも、平均の半分の長さなら ${f2(tf(1, .5))}、2 倍の長さなら ${f2(tf(1, 2))} です。長い文は、割り引きます。`],
      [B(5), '結論：だから、点の順に渡す', '点の高い文から LLM に渡します。点は質問ごとに大きさが変わるので、「何点なら正しい」とは決めません。']],
    paras: [p('<b>結論：</b>BM は英語の Best Matching（一番よく合う）の略です。キーワード検索の道具の多くが、並べ方の初めの設定に使っています。', 0),
      p('<b>理由：</b>「珍しさ」は、その語が有る文の少なさです。「出た数」は 1 つの文の中で何回出たかです。「長さ」は、平均の長さと比べます。', B(1)),
      p(`<b>具体例：</b>点は、語ごとに「重さ × 出た数と長さの分」を出し、足した物です。「F-202 の値段は？」では、F-202 の文が ${f2(byWord(QS[0])[0].n)} 点でした。「値段」の語は、どの文にも無いので 0 点です。`, B(2)),
      p('<b>結論：</b>出た数の効き方は 1.2、長さの効き方は 0.75 という数で決まります。2027 年 1 月に見た、よく使われる検索の道具の初めの値です。まず、このまま使います。', B(5))],
    callout: ['間違えやすい所', '「同じ語をたくさん書けば、上に出る」ではありません。回数の点は、すぐに伸びなくなります。長くなると、割り引かれます。'],
    changes: [['+', 'BM25 が見る 3 つを、例の数で説明できる']],
    draw: view({ nm: N_BM, rows: { 0: 3, 1: 2, 2: 2, 3: 3, 4: 3, 5: 2 }, hop: { 2: [[0, 1, '語', 'F-202', U]], 3: [[0, 1, '語', '10 回', U]], 4: [[0, 1, '文', '長い', U]] },
      L: [{ ...one('F-202 の文', ['フィルター F-202', 'は 950 円です。']) }, q2('大切な語は、', 'どれ？'), hb('語の重さ', [['F-202', 1, f2(idf('F-202')), WC[2]], ['時', idf('時') / idf('F-202'), f2(idf('時'))]]), q2('同じ語が、', '10 回 有る文'), q2('長い文と、', '短い文'), q2('点を、', 'どう使う？')],
      db: (i, k, g) => ({ rows: F2('点を', '付ける'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('見る物', '点が上がる', [['珍しさ', v(0, '珍しい語')], ['出た数', v(1, '多い')], ['長さ', v(2, '短い文')]], { hl: k - 1 }), (v, k) => T2('語', '手がかり', [['時', v(0, '小さい')], ['F-202', v(1, '大きい')]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('語', '有る文', [['F-202', v(0, '1 つ')], ['時', v(1, '4 つ')]], { hl: k - 1 }), (v, k) => T2('出た数', '点', [['1 回', v(0, f2(tf(1)))], ['2 回', v(1, f2(tf(2)))], ['10 回', v(2, f2(tf(10)))]], { hl: k - 1 }), (v, k) => T2('長さ', '点', [['半分', v(0, f2(tf(1, .5)))], ['平均', v(1, f2(tf(1)))], ['2 倍', v(2, f2(tf(1, 2)))]], { hl: k - 1 }), (v, k) => T2('使い方', 'よい？', [['並べる', v(0, 'よい')], ['合格の線', v(1, '向かない')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) })],
      ab: { 1: [2, '珍しい語が、大事', O], 2: [2, '珍しい方が、重い', G], 3: [2, 'すぐ、伸びない', O], 4: [2, '長いと、割り引く', O], 5: [2, '並べるだけに使う', C.teal] },
      cl: ['BM25 ＝ 語の珍しさ・出た数・文の長さで、文に点を付ける式', '点の高い順に、並べる', '何点なら 正しい、とは決めない'],
      why: ['語によって、答えを見分ける力が違うから', 'どの文にも有る語は軽く、少しの文にだけ有る語は重い'],
      eg: [['珍しさ', ['1 つの文と、4 つの文', `→ ${f2(idf('F-202'))} と ${f2(idf('時'))}`], G], ['出た数', ['1 回・2 回・10 回', `→ ${f2(tf(1))}・${f2(tf(2))}・${f2(tf(10))}`], O], ['文の長さ', ['半分と、2 倍', `→ ${f2(tf(1, .5))} と ${f2(tf(1, 2))}`], O]] }) };

  // 4：得意と苦手
  const K3 = (m) => [['言葉', `${kindHit(0, m)} 問`], ['意味', `${kindHit(1, m)} 問`]], KT = (m) => (v, k) => T2('探し方', '当たり', K3(m).map(([a, b], j) => [a, v(j, b)]), { hl: k - 1, good: oks(k, ...[0, 1].filter((w) => kindHit(w, m)).map((w) => [w, 1])), bad: oks(k, ...[0, 1].filter((w) => !kindHit(w, m)).map((w) => [w, 1])) });
  const S_CM = { kind: 'mech', short: '得意と苦手', title: '得意と苦手：番号は言葉、言い換えは意味', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '2 つの探し方は、外れる質問が違うので、補い合える',
    layout: LAY, metrics: { say: '質問の種類', ans: '当たり' },
    now: [[0, '結論：外れる質問が、違う', `正しい文が 1 位なら「当たり」です。10 問で測ると、言葉も意味も ${R0.hit} 問ずつで、外れた質問は違いました。`],
      [B(1), '理由：苦手な物が、逆だから', '言葉の方は、言い方が変わると見つけられません。意味の方は、番号の数字 1 つの違いを見分けにくいです。'],
      [B(2), '具体例：番号の質問', `「F-202 の値段は？」など、番号で聞く ${kindAll(0)} 問です。言葉は ${kindHit(0, 0)} 問とも当たり、意味は ${kindHit(1, 0)} 問でした。`],
      [B(3), '具体例：言い換えの質問', `「うるさい時は？」など、違う言い方の ${kindAll(1)} 問です。言葉は ${kindHit(0, 1)} 問、意味は ${kindHit(1, 1)} 問とも当たりました。`],
      [B(4), '具体例：どちらでもよい質問', `「保証は何年？」などの ${kindAll(2)} 問は、言葉も意味も、${kindHit(0, 2)} 問とも当たりました。`],
      [B(5), '結論：だから、1 つに決めない', '本物の質問には、番号も言い換えも混ざります。質問のたびに人が選ぶより、両方で探してまとめます。']],
    paras: [p('<b>結論：</b>図の表は、横の 1 行が 1 つの種類で、ます 1 つが 1 つのかけらです。丸は、10 問の答えが有る所です。緑が当たりで、赤が外れです。', 0),
      p('<b>理由：</b>2027 年 1 月に見た公式の案内も、製品の番号・専門の言葉・日付・人の名前では、言葉で探す方がよいと書いています。', B(1)),
      p('<b>具体例：</b>この頁の意味の数は、番号の違いが入らない形で、先に用意した例です。本物の埋め込みでは、番号の質問が当たる事も有ります。だから、自社の質問で測ります。', B(2)),
      p('<b>結論：</b>18 種類のデータで 10 の方法を比べた 2021 年の論文では、BM25 は手堅い方法でした。意味で探すだけのモデルは、学んでいない分野で、ほかの方法に負ける事が多かったそうです。', B(5))],
    callout: ['間違えやすい所', `「どちらも ${R0.hit} 問だから、同じ」ではありません。当たりの数が同じでも、困る人が違います。外れた質問の種類を見ます。`],
    changes: [['+', '外れた質問から、足りない探し方を言える']],
    draw: view({ nm: N_CM, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '番号の質問', '4 問', O]], 3: [[0, 1, '言い換え', '4 問', O]], 4: [[0, 1, '残り', '2 問', O]] },
      L: [grid('言葉で探した', R0), q2('何が、', '苦手？'), grid('意味で探した', R1, { w: 1 }), grid('言葉で探した', R0), grid('意味で探した', R1, { w: 1 }), q2('質問ごとに、', '選ぶ？')],
      db: (i, k, g) => ({ rows: i === 5 ? TWO : F2('1 位だけ', '見る'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('探し方', '当たり', [['言葉', v(0, rt(R0))], ['意味', v(1, rt(R1))]], { hl: k - 1 }), (v, k) => T2('探し方', '苦手な物', [['言葉', v(0, '言い換え')], ['意味', v(1, '番号の違い')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), KT(0), KT(1), KT(2), (v, k) => T2('質問', '混ざる？', [['番号', v(0, '混ざる')], ['言い換え', v(1, '混ざる')]], { hl: k - 1 })],
      ab: { 1: [2, '苦手が、逆', O], 2: [2, '言葉だけ、当たり', U], 3: [2, '意味だけ、当たり', G], 4: [2, 'どちらも、当たり', G], 5: [2, '両方で、探す', C.teal] },
      cl: ['言葉と意味は、当たりの数が同じでも、外れる質問が違う', `どちらも、10 問中 ${R0.hit} 問`, '数が同じ ＝ 同じ力 ではない'],
      why: ['言葉は言い方の違いに弱く、意味は番号の違いに弱いから', '弱い所が逆なので、合わせると補い合う'],
      eg: [[`番号の ${kindAll(0)} 問`, ['言葉と、意味', `→ ${kindHit(0, 0)} 問と ${kindHit(1, 0)} 問`], U], [`言い換えの ${kindAll(1)} 問`, ['言葉と、意味', `→ ${kindHit(0, 1)} 問と ${kindHit(1, 1)} 問`], G], [`残りの ${kindAll(2)} 問`, ['言葉と、意味', `→ ${kindHit(0, 2)} 問と ${kindHit(1, 2)} 問`], O]] }) };

  // 5：ハイブリッド検索
  const S_HY = { kind: 'mech', short: '両方で探す', title: 'ハイブリッド検索：言葉と意味の両方で探し、まとめる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'ハイブリッド検索とは、言葉と意味の両方で探す事',
    layout: LAY, metrics: { say: '両方の結果', ans: 'まとめた順' },
    now: [[0, '結論：両方で探して、まとめる', 'ハイブリッド検索とは、1 つの質問を言葉と意味の両方で探し、2 つの結果を 1 つの順にまとめるやり方です。'],
      [B(1), '理由：片方が落としても、残るから', '言葉の方で出なくても、意味の方で見つかれば残ります。逆も同じです。取りこぼしが減ります。'],
      [B(2), '具体例：番号の質問', '「F-202 の値段は？」です。言葉で 1 位、意味で 2 位だった正しい文が、まとめると 1 位になりました。'],
      [B(3), '具体例：言い換えの質問', '「お金を返してほしい」です。言葉の方は、何も出ません。意味で 1 位の文が、まとめた後も 1 位でした。'],
      [B(4), '具体例：10 問で測る', `片方だけでは ${R0.hit} 問だった当たりが、両方では ${R2.hit} 問に増えました。外れは、${10 - R2.hit} 問だけです。`],
      [B(5), '結論：だから、2 つとも用意する', '番号や名前が出る資料なら、両方を使います。同じかけらから、索引と、数の並びの 2 つを作っておきます。']],
    paras: [p('<b>結論：</b>ハイブリッドは、「2 つの物を組み合わせた」という意味の言葉です。2 つの探し方は同時に動かせます。その時の待ち時間は、遅い方と、まとめる分です。', 0),
      p('<b>理由：</b>部署・日付・見てよい人で絞るのは、両方に同じ条件を付けます。片方に付け忘れると、見せてはいけない文が混ざります。', B(1)),
      p('<b>具体例：</b>どうまとめるかは、次のステップで見ます。よく使われるのは、点ではなく、順位を使うやり方です。', B(3)),
      p('<b>結論：</b>資料を直したり消したりした時は、索引と数の並びの両方を直します。片方だけ古いと、消したはずの文が出てきます。', B(5))],
    callout: ['間違えやすい所', '「LLM が 2 つの答えを書いて、比べる」のではありません。まとめるのは、見つけた文の順です。LLM に渡す前の仕事です。'],
    changes: [['+', '両方で探すと、どの質問が救われるかを言える']],
    draw: view({ nm: N_HY, rows: { 0: 2, 1: 2, 2: 3, 3: 3, 4: 3, 5: 2 }, hop: { 2: [[0, 1, '言葉の結果', '1 位', U], [0, 1, '意味の結果', '2 位', G]], 3: [[0, 1, '意味の結果', '1 位', G]], 4: [[0, 1, '2 つの結果', '10 問', O]] },
      L: [q2('F-202 の', '値段は？'), q2('片方が、', '落としたら？'), q2('F-202 の', '値段は？'), q2('お金を', '返してほしい'), grid('両方で探した', R2, { w: 2 }), q2('何を、', '用意する？')],
      db: (i, k, g) => ({ rows: !i || i === 5 ? TWO : F2('1 つの順に', 'まとめる'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => one('使う結果', [v(0, '言葉の結果'), v(1, '意味の結果')], { hl: k - 1 }), (v, k) => T2('落とした方', '残る文', [['言葉', v(0, '意味の文')], ['意味', v(1, '言葉の文')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('探し方', '正しい文', [['言葉', v(0, '1 位')], ['意味', v(1, '2 位')], ['まとめ', v(2, '1 位')]], { hl: k - 1, good: oks(k, [2, 1]) }), (v, k) => T2('探し方', '正しい文', [['言葉', v(0, '出ない')], ['意味', v(1, '1 位')], ['まとめ', v(2, '1 位')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [2, 1]) }), (v, k) => T2('探し方', '当たり', [['言葉', v(0, rt(R0))], ['意味', v(1, rt(R1))], ['両方', v(2, rt(R2))]], { hl: k - 1, good: oks(k, [2, 1]) }), (v, k) => T2('探し方', '作る物', [['言葉', v(0, '索引')], ['意味', v(1, '数の並び')]], { hl: k - 1 })],
      ab: { 1: [2, 'もう片方が、拾う', G], 2: [2, '1 位に、残る', G], 3: [2, '意味が、拾った', G], 4: [2, `${R2.hit - R0.hit} 問、増えた`, G], 5: [2, '2 つとも、作る', C.teal] },
      cl: ['ハイブリッド検索 ＝ 言葉と意味の両方で探し、1 つの順にまとめる事', 'LLM に渡す前に、する', '答えを 2 つ作る、ではない'],
      why: ['片方が落とした文を、もう片方が拾うから', '取りこぼしが、減る'],
      eg: [['番号の質問', ['言葉 1 位、意味 2 位', '→ まとめて、1 位'], G], ['言い換えの質問', ['言葉は出ない、意味 1 位', '→ まとめて、1 位'], G], ['10 問で測る', ['片方だけと、両方', `→ ${R0.hit} 問から ${R2.hit} 問に`], G]] }) };
  // 6：順位の統合 (RRF)
  const B2 = byBoth(QS[0]), W0 = byWord(QS[0])[0], M0 = byMean(QS[0])[0], BE = byBoth(QS[2]), TR = (h, a, o) => T2(h[0], h[1], a, o);
  const S_RR = { kind: 'mech', short: '順位を足す', title: '順位の統合 (RRF)：点ではなく、順位を足す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '順位の統合 (RRF) とは、2 つの順位を足して 1 つの順にする事',
    layout: LAY, metrics: { say: '両方の順位', ans: '足した点' },
    now: [[0, '結論：順位だけを、使う', '順位の統合 (RRF) とは、それぞれの順位を小さな点に直して足し、1 つの順に並べ直すやり方です。'],
      [B(1), '理由：点の物差しが、違うから', `F-202 の質問の 1 位は、BM25 では ${f2(W0.n)} 点、意味の近さでは ${f2(M0.n)} です。物差しが違うので、そのまま足せません。`],
      [B(2), '具体例：順位を、点に直す', `点は「1 ÷（60 ＋ 順位）」です。1 位は 1 ÷ 61 で ${f4(rr(1))}、2 位は 1 ÷ 62 で ${f4(rr(2))} になります。`],
      [B(3), '具体例：両方に出た文', `F-202 の文は、言葉で 1 位、意味で 2 位です。${f4(rr(1))} ＋ ${f4(rr(2))} で、${f4(B2[0].n)} になりました。`],
      [B(4), '具体例：片方だけに出た文', `F-210 の文は、意味で 1 位ですが、言葉では出ません。${f4(rr(1))} ＋ 0 なので、F-202 の下になりました。`],
      [B(5), '結論：だから、両方に出た文が強い', '両方で上の方に出た文ほど、上に来ます。点の物差しを合わせる手間が要らないので、はじめに使いやすいです。']],
    paras: [p('<b>結論：</b>RRF は英語の Reciprocal Rank Fusion の略です。「順位で割った数を、足し合わせる」という意味です。', 0),
      p('<b>理由：</b>BM25 の点は、質問によって 2 点にも 20 点にもなります。意味の近さは、ふつう 1 を超えません。そのまま足すと、BM25 だけで順が決まる事が多くなります。', B(1)),
      p('<b>具体例：</b>60 は、2009 年の論文が使った数です。その論文では、10 から 100 のどれでも、結果に大きな差は有りませんでした。この頁の 10 問も、1・10・60・200 のどれでも当たりは同じです。', B(2)),
      p('<b>結論：</b>2022 年の別の論文は、この数で結果が変わると書いています。手本の質問が少し有るなら、点の物差しをそろえ、重みを付けて足す方が良かったそうです。まず RRF で始め、測ってから替えます。', B(5))],
    callout: ['間違えやすい所', `「RRF の点が低いから、答えが間違い」ではありません。両方で 1 位でも ${f4(rr(1) * 2)} です。点は、並べるためだけに使います。`],
    changes: [['+', 'RRF の点を、2 つの順位から自分で計算できる']],
    draw: view({ nm: N_RR, rows: { 0: 2, 1: 2, 2: 3, 3: 3, 4: 3, 5: 2 }, hop: { 3: [[0, 1, '言葉の順位', '1 位', U], [0, 1, '意味の順位', '2 位', G]], 4: [[0, 1, '意味の順位', '1 位', G]] },
      L: [T2('言葉の順', '意味の順', [['F-202', 'F-210'], ['', 'F-202']]), T2('言葉の 1 位', '意味の 1 位', [[`${f2(W0.n)} 点`, f2(M0.n)]]), q2('1 位は、', '何点？'), T2('言葉の順', '意味の順', [['F-202', 'F-210'], ['', 'F-202']], { good: [[0, 0], [1, 1]] }), T2('言葉の順', '意味の順', [['F-202', 'F-210'], ['', 'F-202']], { good: [[0, 1]] }), q2('どんな文が、', '上に来る？')],
      db: (i, k, g) => ({ rows: JOIN, lit: (i === 3 || i === 4) && g > 0 }),
      T: [(v, k) => T2('物', '足す？', [['順位', v(0, '足す')], ['元の点', v(1, '使わない')]], { hl: k - 1, good: oks(k, [0, 1]) }), (v, k) => T2('探し方', '点の大きさ', [['言葉', v(0, '決まらない')], ['意味', v(1, '1 まで')]], { hl: k - 1 }), (v, k) => T2('順位', '点', [['1 位', v(0, f4(rr(1)))], ['2 位', v(1, f4(rr(2)))], ['出ない', v(2, '0')]], { hl: k - 1 }), (v, k) => T2('F-202', '点', [['言葉 1 位', v(0, f4(rr(1)))], ['意味 2 位', v(1, f4(rr(2)))], ['足す', v(2, f4(B2[0].n))]], { hl: k - 1, good: oks(k, [2, 1]) }), (v, k) => T2('F-210', '点', [['言葉 無し', v(0, '0')], ['意味 1 位', v(1, f4(rr(1)))], ['足す', v(2, f4(B2[1].n))]], { hl: k - 1 }), (v, k) => T2('文', '順', [['両方で上', v(0, '上に来る')], ['片方だけ', v(1, 'その下')]], { hl: k - 1, good: oks(k, [0, 1]) })],
      ab: { 1: [2, '物差しが、違う', R], 2: [2, '順位だけで、決まる', O], 3: [2, '足して、一番上', G], 4: [2, '片方だけは、下', O], 5: [2, '両方に、出た文', C.teal] },
      cl: ['順位の統合 (RRF) ＝ 順位を点に直して足し、1 つの順にする事', '点は「1 ÷（60 ＋ 順位）」', '元の点は、足さない'],
      why: ['BM25 の点と、意味の近さは、物差しが違うから', '順位なら、どちらも 1 位・2 位で、そろっている'],
      eg: [['順位を、点に', ['1 位と、2 位', `→ ${f4(rr(1))} と ${f4(rr(2))}`], O], ['両方に出た文', ['F-202：1 位と 2 位', `→ 足して ${f4(B2[0].n)}`], G], ['片方だけの文', ['F-210：意味で 1 位', `→ ${f4(B2[1].n)} のまま`], O]] }) };

  // 7：限界
  const H2 = [1, 2].map((k) => test(2, k).hit), EX = QS[2];
  const S_LM = { kind: 'mech', short: '限界', title: '限界：両方で探しても、1 位とは限らない', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '順位だけを見るので、正しい文が 2 位に下がる事がある',
    layout: LAY, metrics: { say: 'まとめた順', ans: '起きる事' },
    now: [[0, '結論：1 位とは、限らない', '両方で探しても、正しい文が 1 位に来るとは限りません。取りこぼしは減りますが、順は間違う事が有ります。'],
      [B(1), '理由：中身を、読み直さないから', '順位の統合が見るのは、順位の数だけです。まとめる時に、質問と文を読み比べてはいません。'],
      [B(2), '具体例：2 位に、下がった', '「E-05 は、何の印？」です。正しい文は、言葉で 1 位、意味で 4 位でした。まとめると 2 位に下がりました。'],
      [B(3), '具体例：負けた わけ', `1 位は E-04 の文で、言葉で 2 位、意味で 1 位です。足した点は ${f4(BE[0].n)} で、E-05 の ${f4(BE[1].n)} より少し上でした。`],
      [B(4), '具体例：2 位まで渡す', `1 位だけ渡すと ${H2[0]} 問、2 位まで渡すと ${H2[1]} 問とも、正しい文が入りました。ただし、余分な文も増えます。`],
      [B(5), '結論：だから、渡す数も測る', '2〜3 位まで渡した時の当たりも測ります。質問と文を読み比べて並べ直す道具も有り、次の回で学びます。']],
    paras: [p('<b>結論：</b>1 位でなくても、渡した中に正しい文が有れば、LLM は答えられる事が多いです。だから「何位までに入ったか」で測ります。', 0),
      p('<b>理由：</b>順位だけを使うので、1 位と 2 位の差が大きくても、わずかでも、同じ扱いになります。「E-05」という語がぴったり合った強さも、消えてしまいます。', B(1)),
      p('<b>具体例：</b>番号の質問が多い会社なら、言葉の方の順位に重みを付けて足す手が有ります。多くの検索の道具に、重みの設定が有ります。', B(3)),
      p('<b>結論：</b>番号だけの質問なら、番号の欄で絞る方が確かな時も有ります。かけらに「品番」の札を付けておき、同じ番号の文だけにします。', B(5))],
    callout: ['間違えやすい所', '「両方にすれば、どの質問も良くなる」ではありません。E-05 の質問は、言葉だけなら当たっていました。種類ごとに測ります。'],
    changes: [['+', '両方で探しても外れるわけと、2 つの手を言える']],
    draw: view({ nm: N_LM, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '言葉の順位', '1 位', U], [0, 1, '意味の順位', '4 位', R]], 3: [[0, 1, '言葉の順位', '2 位', U], [0, 1, '意味の順位', '1 位', G]], 4: [[0, 1, '渡す文', '2 位', O]] },
      L: [q2('E-05 は、', '何の印？'), q2('文の中身は、', '読んだ？'), T2('E-05 の文', '順位', [['言葉', '1 位'], ['意味', '4 位']], { bad: [[1, 1]] }), T2('E-04 の文', '順位', [['言葉', '2 位'], ['意味', '1 位']]), grid('2 位まで渡す', test(2, 2), { w: 2 }), q2('外れが、', '残ったら？')],
      db: (i, k, g) => ({ rows: i === 4 ? F2('2 位まで', '見る') : JOIN, lit: i === 4 && g > 0, warn: (i === 2 || i === 3) && g > 1 }),
      T: [(v, k) => T2('両方で探すと', '結果', [['取りこぼし', v(0, '減る')], ['いつも 1 位', v(1, 'ではない')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => T2('物', '見る？', [['順位', v(0, '見る')], ['文の中身', v(1, '見ない')]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('順', '文', [['1 位', v(0, 'E-04')], ['2 位', v(1, 'E-05')]], { hl: k - 1, bad: oks(k, [0, 1]) }), (v, k) => T2('文', '足した点', [['E-04', v(0, f4(BE[0].n))], ['E-05', v(1, f4(BE[1].n))]], { hl: k - 1 }), (v, k) => T2('渡す数', '当たり', [['1 位だけ', v(0, `${H2[0]} 問`)], ['2 位まで', v(1, `${H2[1]} 問`)]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => one('する事', [v(0, '少し多めに渡す'), v(1, '読んで並べ直す')], { hl: k - 1 })],
      ab: { 1: [2, '順位だけを、見る', O], 2: [2, '2 位に、下がった', R], 3: [2, 'わずかの、差', R], 4: [2, '2 位までで、全部', G], 5: [2, '次の回へ', C.teal] },
      cl: ['両方で探しても、正しい文が 1 位とは限らない', '取りこぼしは減るが、順は間違う事が有る', 'どの質問も 良くなる、ではない'],
      why: ['順位の数だけを足し、文の中身は読み直さないから', 'ぴったり合った強さも、消えてしまう'],
      eg: [['2 位に、下がった', ['E-05：言葉 1、意味 4', ['→ まとめて、2 位', R]], R], ['負けた わけ', ['E-04：言葉 2、意味 1', `→ ${f4(BE[0].n)} で、上に`], R], ['2 位まで渡す', ['余分な文も、増える', `→ ${H2[0]} 問から ${H2[1]} 問に`], G]] }) };

  // 8：進め方
  const S_GO = { kind: 'mech', short: '進め方', title: '進め方：外れた質問を見て、足りない方を足す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '今の探し方で測り、外れた種類を見て、足す物を決める',
    layout: LAY, metrics: { say: '外れた質問', ans: 'する事' },
    now: [[0, '結論：外れた質問から、決める', '進め方は、今の探し方で測り、外れた質問の種類を見て、足りない探し方を足す順です。'],
      [B(1), '理由：会社ごとに、質問が違うから', '部品を売る会社には番号の質問が多く、相談の窓口には言い換えが多いです。ほかの会社の結果は、そのまま使えません。'],
      [B(2), '具体例：1 週目は、今を測る', '本物の質問を 30 問ほど集め、番号・言い換え・そのほかに分けます。今の探し方の当たりを、種類ごとに測ります。'],
      [B(3), '具体例：2 週目は、字をそろえる', `番号の字の形をそろえて、測り直します。この例では、言葉の方の当たりが ${RAW[0].hit} 問から ${R0.hit} 問に増えました。`],
      [B(4), '具体例：3 週目は、両方を測る', '同じ質問で、言葉・意味・両方を並べます。種類ごとの当たりと、結果が出るまでの時間を書きます。'],
      [B(5), '結論：だから、表 1 枚で決める', '会議では、種類ごとの当たり・時間・手間を、1 枚の表で見せます。当たりの合計だけでは決めません。']],
    paras: [p('<b>結論：</b>週の分け方は、進め方の例です。今、意味だけで探しているなら言葉を足し、言葉だけなら意味を足します。', 0),
      p('<b>理由：</b>もう使っている検索の道具に、両方で探す機能が入っている事が有ります。新しい道具を買う前に、今の道具の案内を読みます。', B(1)),
      p('<b>具体例：</b>手間には、索引と数の並びの 2 つを作る事、資料が変わった時に 2 つとも直す事が入ります。しまう場所の料金も増えます。', B(4)),
      p('<b>結論：</b>番号の質問が 1 つも無ければ、意味だけで足りる事も有ります。足さないという結論も、測った数が有れば、会議で出せます。', B(5))],
    callout: ['間違えやすい所', '「まず両方にして、後で測る」ではありません。先に今を測らないと、良くなったのか、悪くなったのかが分かりません。'],
    changes: [['+', '3 週の進め方と、会議で見せる表の中身を言える']],
    draw: view({ nm: N_GO, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 3, 5: 3 }, hop: { 2: [[0, 1, '質問', '30 問', O]], 3: [[0, 1, '番号', 'F220', U]], 4: [[0, 1, '同じ質問', '30 問', O]] },
      L: [q2('何から、', '始める？'), q2('自社の質問は、', 'どんな物？'), q2('社員の', '本物の質問'), q2('Ｆ－２２０を、', 'F-220 に'), grid('両方で探した', R2, { w: 2 }), q2('会議で、', '何を見せる？')],
      db: (i, k, g) => ({ rows: i < 2 ? F2('今の道具で', '測る') : i === 3 ? F2('字の形を', 'そろえる') : i === 2 ? F2('1 位だけ', '見る') : TWO, lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('順', 'する事', [['1', v(0, '今を測る')], ['2', v(1, '外れを見る')]], { hl: k - 1 }), (v, k) => T2('会社', '多い質問', [['部品を売る', v(0, '番号')], ['相談の窓口', v(1, '言い換え')]], { hl: k - 1 }), (v, k) => T2('順', 'する事', [['1', v(0, '種類に分ける')], ['2', v(1, '今を測る')]], { hl: k - 1 }), (v, k) => T2('字の形', '言葉の方', [['そのまま', v(0, rt(RAW[0]))], ['そろえた', v(1, rt(R0))]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('探し方', '10 問の例', [['言葉', v(0, rt(R0))], ['意味', v(1, rt(R1))], ['両方', v(2, rt(R2))]], { hl: k - 1, good: oks(k, [2, 1]) }), (v, k) => T2('並べる物', '見る事', [['当たり', v(0, '種類ごと')], ['時間', v(1, '何秒？')], ['手間', v(2, 'だれが？')]], { hl: k - 1 })],
      ab: { 1: [2, '自社で、測る', O], 2: [2, '先に、今を測る', O], 3: [2, `${R0.hit - RAW[0].hit} 問、増えた`, G], 4: [2, '同じ質問で', O], 5: [2, '表 1 枚で', C.teal] },
      cl: ['進め方 ＝ 今を測り、外れた種類を見て、足りない方を足す', '今を測る → 字をそろえる → 両方を測る', '合計だけ では、決めない'],
      why: ['会社ごとに、番号の質問と言い換えの質問の割合が違うから', 'ほかの会社の結果は、そのまま使えない'],
      eg: [['1 週目', ['本物の質問を、30 問', '→ 種類ごとに、測る'], O], ['2 週目', ['番号の字を、そろえる', `→ ${RAW[0].hit} 問から ${R0.hit} 問に`], G], ['3 週目', ['言葉・意味・両方を並べる', '→ 時間と手間も、書く'], O]] }) };

  // 9：まとめ
  const MATOME = [['言葉と意味', '番号や名前は言葉で、言い換えは意味で探す'], ['キーワード検索', '質問の語が、そのまま有る文を出す'], ['BM25', '語の珍しさ・出た数・文の長さで、点を付けて並べる'], ['ハイブリッド検索', '言葉と意味の両方で探し、1 つの順にまとめる'], ['順位の統合 (RRF)', '1 ÷（60 ＋ 順位）を足す。元の点は足さない'], ['限界と進め方', '1 位とは限らない。種類ごとに測って決める']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：言葉で探す・両方で探す 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '外れた質問の種類を見て、足りない探し方を足す',
    layout: { job: [168, 440, .78], db: [500, 440, .88], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：言葉と意味', '番号や名前は言葉で、言い換えは意味で探すのが得意です。外れる質問が違います。'],
      [B(1), '要点 2：キーワード検索', '質問を語に分け、その語がそのまま有る文を出します。字の形は、先にそろえます。'],
      [B(2), '要点 3：BM25', '語の珍しさ・出た数・文の長さで、文に点を付けて並べます。珍しい語ほど、重くなります。'],
      [B(3), '要点 4：ハイブリッド検索', '言葉と意味の両方で探し、1 つの順にまとめます。片方が落とした文を、もう片方が拾います。'],
      [B(4), '要点 5：順位の統合 (RRF)', '「1 ÷（60 ＋ 順位）」を足して並べます。物差しの違う元の点は、足しません。'],
      [B(5), '要点 6：限界と進め方', '両方でも、1 位とは限りません。本物の質問を種類に分けて測り、足す物と渡す数を決めます。']],
    paras: [p('言葉と意味は、どちらかが新しくて正しい、という物ではありません。見ている物が違うので、質問に合わせて使います。', 0),
      p(`会議では、言葉 ${R0.hit} 問、意味 ${R1.hit} 問、両方 ${R2.hit} 問のような表を、質問の種類ごとに見せます。次に、自社の質問 30 問で測る計画を出します。`, B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '3 つの探し方を、種類ごとの当たりで比べて、会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [], pl = { plain: !on2 };
      const A = [QT, IX, WT, GR, TW, TH][i], L = [q2('F-202 の', '値段は？'), T2('語', '有る文', [['F-202', '1 つ'], ['時', '4 つ']]), hb('語の重さ', [['F-202', 1, f2(idf('F-202')), WC[2]], ['時', idf('時') / idf('F-202'), f2(idf('時'))]], on2 ? 2 : 1), grid('両方で探した', R2, { w: 2, ...pl }), T2('言葉の順', '意味の順', [['F-202', 'F-210'], ['', 'F-202']]), q2('どの質問が、', '外れた？')][i], M = [MS, MS, MS, MJ, MJ, MJ][i], F = [F2('2 通りで', '探す'), WORD, F2('点を', '付ける'), TWO, JOIN, TWO][i];
      const Z = [['得意な方', T2('質問', '得意', [['番号', v('言葉')]], { hl: h0 })], ['引いた結果', T2('引いた語', '出た文', [['F-202', v('950 円')]], { hl: h0, good: g })], ['重い語', T2('語', '重さ', [['F-202', v(f2(idf('F-202')))]], { hl: h0, good: g })], ['測った結果', T2('探し方', '当たり', [['両方', v(rt(R2))]], { hl: h0, good: g })], ['足した点', T2('文', '点', [['F-202', v(f4(B2[0].n))]], { hl: h0, good: g })], ['並べる物', T2('並べる物', '見る事', [['当たり', v('種類ごと')]], { hl: h0 })]][i];
      const nn = [A, M, Z[0]], of = [L, { rows: F, lit: on2 }, Z[1]];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: Object.fromEntries(q.map((ob, j) => [ob.id, { ...of[j], term: termOf(ob.id, nn[j]) }])) });
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, nn[j], { dot: COLT[termOf(ob.id, nn[j])] || ob.c, size: 17, op: nameIn() })), s);
      const NT = [['① 言葉と意味', ['番号は、言葉', '言い換えは、意味'], U], ['② キーワード検索', ['同じ語が有る文を出す', '字の形を、そろえる'], U], ['③ BM25', ['珍しい語ほど、重い', '点の順に、並べる'], O], ['④ ハイブリッド検索', ['両方で探して、まとめる', '取りこぼしが、減る'], G], ['⑤ 順位の統合 (RRF)', ['順位を点に直して足す', '元の点は、足さない'], O], ['⑥ 限界と進め方', ['1 位とは、限らない', '種類ごとに、測る'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };
  const STEPS = [S_WH, S_KW, S_BM, S_CM, S_HY, S_RR, S_LM, S_GO, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const miss = (r) => r.r.filter((x) => !x.ok).map((x) => x.q);
  const res3 = (r) => T2('測る物', '結果', [['当たり', `${r.hit} 問`], ['外れ', `${r.all - r.hit} 問`]], { good: r.hit === r.all ? [[0, 1]] : [], bad: r.hit < r.all ? [[1, 1]] : [] });
  const WT3 = ['言葉で探した', '意味で探した', '両方で探した'], KN = ['番号', '言い換え', 'そのほか'], kindOf = (r, m) => r.r.filter((x) => x.kd === m && x.ok).length;

  // ---- 試す：探し方・渡す数・字の形を変え、当たり方を比べる ----
  const r1 = (x) => Math.round(x);
  const at4 = (p) => { const w = r1(p.w), k = r1(p.k), e = r1(p.e) > 0; return { w, k, e, run: test(w, k, e) }; };
  const labWhy = (p) => { const x = miss(at4(p).run); return x.length ? [x[0], x.length > 1 ? `ほかに、${x.length - 1} 問` : 'この 1 問だけ'] : ['外れは、無い', '番号も、言い換えも、当たった']; };
  const lab = { title: '探し方を変えて、番号の質問と言い換えの質問の当たり方を比べる', cam: CAM, layout: {},
    intro: '掃除機の店の説明書を分けた 16 個のかけらから、10 問の答えを探します。正しいかけらが、渡す数までに入れば「当たり」です。点が同じかけらは、正しい物より先に並ぶと数えます。番号の質問が 4 問、言い換えの質問が 4 問、どちらでもよい質問が 2 問です。番号のうち 2 問は、大きい字（全角）で打たれています。',
    params: [{ k: 'w', label: '探し方', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => WN[r1(x)] }, { k: 'k', label: '渡す数', min: 1, max: 3, step: 1, v: 1, unit: '', show: (x) => `${r1(x)} 位まで` }, { k: 'e', label: '字の形をそろえる', min: 0, max: 1, step: 1, v: 1, unit: '', show: (x) => (r1(x) ? 'する' : 'しない') }],
    results(p) { const b = at4(p).run; return [['当たる割合', `${Math.round(b.hit / b.all * 100)}%`, 'ans'], ['当たり', `${b.all} 問中 ${b.hit} 問`], ['番号・言い換え・そのほか', [0, 1, 2].map((m) => `${kindOf(b, m)}/${kindAll(m)}`).join('・')]]; },
    preds: [{ q: `初めは「言葉・1 位まで・そろえる」で、10 問中 ${R0.hit} 問。「探し方」だけを意味にすると？`, opts: [`${R1.hit} 問のまま。外れる質問が、入れ替わる`, '新しいやり方なので、全部当たる', '番号の質問だけが、当たる'], ans: 0, why: '番号の 4 問が外れ、言い換えの 4 問が当たる。数は同じでも、困る人が違う。', tryit: '「探し方」を意味にする' },
      { q: '「探し方」を両方に、「渡す数」は 1 位までにすると？', opts: [`${R0.hit} 問と ${R1.hit} 問の間なので、${R0.hit} 問`, `${R2.hit} 問。1 問だけ、まだ外れる`, '補い合うので、全部当たる'], ans: 1, why: 'E-05 の質問は、言葉で 1 位、意味で 4 位。順位を足すと、2 位に下がる。「渡す数」を 2 位までにすると当たる。', tryit: '「探し方」を両方、「渡す数」を 1 位までにする' }],
    draw: inked((p) => { const b = at4(p), y = 440, full = b.run.hit === b.run.all;
      return lk(290, 368, 464) + lk(632, 700, 464) + thing('job', 180, y, .84, { ...grid(WT3[b.w], b.run, { w: b.w }), term: 'grid' }) + thing('db', 500, y, .94, { rows: b.k > 1 ? F2(`${b.k} 位まで`, '見る') : F2('1 位だけ', '見る'), lit: full, warn: !full, term: b.w > 1 ? 'join' : 'seek' }) + thing('res', 820, y, .84, res3(b.run)) +
        tagS(180, 548, 'かけらの表', { dot: C.blue, size: 17, term: 'grid' }) + tagS(500, 548, b.w > 1 ? MJ : MS, { dot: C.orange, size: 17, term: b.w > 1 ? 'join' : 'seek' }) + tagS(820, 548, '測った結果', { dot: C.green, size: 17, term: 'table' }) +
        note(20, 40, 440, '探し方', [`${WN[b.w]}${b.e ? '' : '（字の形は、そのまま）'}`, `当たり：${b.run.all} 問中、${b.run.hit} 問`], full ? G : R) + note(480, 40, 500, full ? '全部、当たった' : '外れた質問', labWhy(p), full ? G : R); }) };

  // ---- やってみる：今を測り、字の形を直し、意味・両方と比べ、外れた 1 問のわけを見て、渡す数を決める（この頁の中だけの模擬）。最後に、提案が残る ----
  const QF = QS[1], QR = QS[6];
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '修理の窓口の課長', req: '説明書を探す仕組みが、部品の番号を打っても、お客さんの言い方で聞いても、外れる事が有る。今は言葉だけで探している。同じ 10 の質問で探し方を比べて、どれにするかを、1 枚にしてほしい。',
    cards: ['ask 番号', 'ask 返品', 'test 言葉', 'fix 字の形', 'fix 文の長さ', 'test 意味', 'test 両方', 'why E-05', 'top 1', 'top 2', 'top 3', 'pick 言葉', 'pick 意味', 'pick 両方', 'sheet', 'list', 'reset'], refs: [],
    tasks: [{ t: '何が出るかを予想してから、2 つ聞いて、今の当たりを測る（ask 番号、ask 返品、test 言葉）', ok: (s) => !!(s.f.a && s.f.b && s.f.t0) }, { t: 'どちらが外れの元かを予想してから、直して測る（fix）', ok: (s) => !!s.f.fix }, { t: '何問当たるかを予想してから、意味と両方で測る（test 意味、test 両方）', ok: (s) => !!(s.f.t1 && s.f.t2) }, { t: '外れたわけを予想してから、点を見て、10 問とも正しい文が入る、一番少ない渡す数を決める（why E-05、top）', ok: (s) => !!(s.f.why && s.f.top) }, { t: 'どれがよいかを予想してから、選んで、提案を紙にする（pick、sheet）', ok: (s) => !!(s.f.pick && s.f.sheet) }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物の資料もモデルも使わない。まず ask 番号', k: 'd' }], hist: [], f: {}, v: '' }),
    metrics: (s) => ({ say: '質問', ans: s && s.f ? (s.f.sheet ? '提案の紙' : ({ t0: rt(RAW[0]), fix: rt(R0), t1: rt(R1), t2: rt(R2), why: '2 位', top: `${H2[1]} 問` })[s.v] || (s.v === 'b' ? '意味の方' : s.v ? (s.f.fix ? '言葉の方' : '外れ') : '測る前')) : '測る前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim().replace(/e-?05/i, 'E-05'), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const todo = () => (!f.a ? 'ask 番号 で、部品の番号を聞く' : !f.b ? 'ask 返品 で、お客さんの言い方で聞く' : !f.t0 ? 'test 言葉 で、今の探し方を測る' : !f.fix ? 'fix で、番号が外れる元を直す' : !f.t1 ? 'test 意味 で、意味の方を測る' : !f.t2 ? 'test 両方 で、両方を測る' : !f.why ? 'why E-05 で、外れた 1 問のわけを見る' : !f.top ? 'top で、10 問とも正しい文が入る、一番少ない数を決める' : !f.pick ? 'pick で、1 つ選ぶ（言葉・意味・両方）' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      const meas = (v, name, r, why) => { f[v] = true; s.v = v; const x = miss(r); return next(o(`${name}：当たり 10 問中 ${r.hit} 問`, 'h'), o(`番号 ${kindOf(r, 0)}/${kindAll(0)}　言い換え ${kindOf(r, 1)}/${kindAll(1)}　そのほか ${kindOf(r, 2)}/${kindAll(2)}`), ...x.slice(0, 3).map((q) => o(`外れ：${q}`, 'e')), ...(x.length > 3 ? [o(`ほかに、${x.length - 3} 問`)] : []), o(`わけ：${why}`), step()); };
      const show = (q, even) => { const a = byWord(q, even)[0], b = byMean(q)[0]; return [o(`言葉の 1 位：${a ? a.t : '（何も出ない）'}`, a && a.i === q[3] && a.j === q[4] ? 'h' : 'e'), o(`意味の 1 位：${b.t}`, b.i === q[3] && b.j === q[4] ? 'h' : 'e')]; };
      if (c === 'list') { const d = [['t0', '言葉（字の形は、そのまま）', RAW[0]], ['fix', '言葉', R0], ['t1', '意味', R1], ['t2', '両方', R2], ['top', '両方・2 位まで渡す', test(2, 2)]].filter(([k]) => f[k]); return next(o('測った結果', 'h'), ...(d.length ? d.map(([, w, r]) => o(`${w}：${r.hit} 問`)) : [o('まだ、測っていない')]), step()); }
      if (c === 'ask 番号') { f.a = true; s.v = 'a'; return next(o(`質問：${QF[0]}`, 'h'), ...show(QF, !!f.fix), o(f.fix ? '字の形をそろえたので、言葉の方が見つけた。意味は、別の番号の値段のまま' : '言葉は出ない。意味は、別の番号の値段を出した'), step()); }
      if (c === 'ask 返品') { if (!f.a) return early(); f.b = true; s.v = 'b'; return next(o(`質問：${QR[0]}`, 'h'), ...show(QR, !!f.fix), o('「お金」「返す」の語は、答えの文に無い。意味の方だけが見つけた'), step()); }
      if (/^ask/.test(c)) return next(o('例：ask 番号。番号・返品 のどちらか', 'd'));
      if (c === 'test 言葉') { if (!f.a || !f.b) return early(); if (f.fix) return meas('fix', '言葉（字の形をそろえた）', R0, '番号は全部当たった。言い換えは、同じ語が足りず、答えに決まらない'); return meas('t0', '言葉', RAW[0], '大きい字で打った番号が、別の語になっている'); }
      m = /^fix (字の形|文の長さ)$/.exec(c);
      if (m) { if (!f.t0) return early(); if (m[1] === '文の長さ') return wrong('外れの元は、長さではない', '大きい字で打った番号は、索引の番号と合っていない。点を付ける前に、外れている', 'ask 番号 の質問の字を、よく見る'); f.fix = true; s.v = 'fix'; return next(o('正しい：Ｆ－２２０ を F-220 に、Ｅ－１４ を E-14 に直して引く', 'h'), o('理由：索引の番号と、同じ字になった'), o(`測り直し：言葉の当たり ${RAW[0].hit} 問 → ${R0.hit} 問`, 'h'), step()); }
      if (/^fix/.test(c)) return next(o('例：fix 字の形。字の形・文の長さ のどちらか', 'd'));
      if (c === 'test 意味') { if (!f.fix) return early(); return meas('t1', '意味', R1, '番号の数字の違いを、見分けられない。言い換えは、全部当たった'); }
      if (c === 'test 両方') { if (!f.t1) return early(); return meas('t2', '両方（順位の統合）', R2, '片方が落とした文を、もう片方が拾った。E-05 だけが残った'); }
      if (/^test/.test(c)) return next(o('例：test 言葉。言葉・意味・両方 のどれか', 'd'));
      if (c === 'why E-05') { if (!f.t2) return early(); f.why = true; s.v = 'why'; return next(o(`質問：${EX[0]}`, 'h'), ...BE.slice(0, 2).map((x) => o(`${x.w[0]} の文：言葉 ${x.a} 位・意味 ${x.b} 位　1÷${KR + x.a} ＋ 1÷${KR + x.b} ＝ ${f4(x.n)}`, x.j === EX[4] ? 'h' : 'e')), o('正しい E-05 の文は、言葉で 1 位なのに、足すと 2 位になった'), step()); }
      if (/^why/.test(c)) return next(o('例：why E-05', 'd'));
      m = /^top ([123])$/.exec(c);
      if (m) { if (!f.why) return early(); const k = +m[1], h = test(2, k).hit;
        if (k === 1) return wrong(`1 位だけだと、${h} 問`, 'E-05 の正しい文は 2 位なので、LLM に渡らない', '正しい文が入る、一番少ない数を選ぶ');
        if (k === 3) return wrong(`3 位まででも ${h} 問だが、渡しすぎ`, '2 位までで、もう 10 問とも入る。余分な文が増えると、読む料金も増える', '正しい文が入る、一番少ない数を選ぶ');
        f.top = true; s.v = 'top'; return next(o(`正しい：2 位まで渡すと、10 問中 ${h} 問`, 'h'), o('理由：正しい文が 10 問とも入り、余分な文は多くて 1 つで済む'), o('# 自社の資料では、もっと多く渡す事が多い。同じやり方で測って決める', 'd'), step()); }
      if (/^top/.test(c)) return next(o('例：top 2。1・2・3 のどれか', 'd'));
      m = /^pick (言葉|意味|両方)$/.exec(c);
      if (m) { if (!f.top) return early();
        if (m[1] === '言葉') return wrong(`言い換えの ${kindAll(1)} 問が、外れたまま`, '課長は、お客さんの言い方で聞いても外れると困っている', 'list で、当たりを並べて見る');
        if (m[1] === '意味') return wrong(`番号の ${kindAll(0)} 問が、外れる`, '部品の番号の質問は、別の番号の値段を答えてしまう', 'list で、当たりを並べて見る');
        f.pick = true; s.v = 'top'; return next(o('正しい：両方', 'h'), o(`理由：番号も言い換えも当たり、1 位だけで ${R2.hit} 問、2 位まで渡して ${H2[1]} 問。索引と数の並びの 2 つを作る手間は増える`), step()); }
      if (/^pick/.test(c)) return next(o('例：pick 両方。言葉・意味・両方 のどれか', 'd'));
      if (c === 'sheet') { if (!f.pick) return early(); f.sheet = true; s.v = 'top';
        return next(o('説明書の探し方を、両方にする提案（会議に出す形）', 'h'), o(`結論：番号の字の形をそろえ、言葉と意味の両方で探し、上から 2 つを LLM に渡します。正しい文が渡る質問が、10 問中 ${RAW[0].hit} 問から ${H2[1]} 問になりました`), o('1. わけ', 'h'), o('今は言葉だけで探している。大きい字の番号と、お客さんの言い方の質問が、外れていた'), o('2. 比べた結果（正しい文が 1 位の数）', 'h'), o(`今 ${RAW[0].hit} 問（言葉だけ。字の形は、そのまま）。下の 3 つは、字の形をそろえた後`), o(`言葉 ${R0.hit} 問（番号 ${kindHit(0, 0)}/${kindAll(0)}・言い換え ${kindHit(0, 1)}/${kindAll(1)}）`), o(`意味 ${R1.hit} 問（番号 ${kindHit(1, 0)}/${kindAll(0)}・言い換え ${kindHit(1, 1)}/${kindAll(1)}）`), o(`両方 ${R2.hit} 問（番号 ${kindHit(2, 0)}/${kindAll(0)}・言い換え ${kindHit(2, 1)}/${kindAll(1)}）。2 位まで渡すと、正しい文が ${H2[1]} 問とも入る`), o('3. 手間', 'h'), o('索引と数の並びの 2 つを作る。説明書を直した日は、2 つとも直す'), o('4. 進め方', 'h'), o('番号の字の形を、先にそろえる。次に、窓口の本物の質問 30 問を種類に分けて、同じ表を作る'), o('5. 残る心配', 'h'), o('両方にしても、1 位とは限らない（E-05 は 2 位に下がった）。種類ごとに、毎月測る'), o('# 説明書・質問は例。自社の資料で測り直す', 'd'), o('結果：探し方を、質問の種類ごとの当たりで説明できる', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, v: '' }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('ask 質問 ／ test 探し方 ／ fix 直す所 ／ why E-05 ／ top 数 ／ pick 探し方 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは ask・test・fix・why・top・pick・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f || {}, v = s.v, run = { t0: RAW[0], fix: R0, t1: R1, t2: R2, top: test(2, 2) }[v], w = { t1: 1, t2: 2, top: 2 }[v] || 0, full = run && run.hit === run.all, ry = [['言葉', 'fix'], ['意味', 't1'], ['両方', 't2']].filter(([, k]) => f[k]);
      const X = run ? [GR, grid(WT3[w], run, { w })] : v === 'why' ? [TW, T2('E-05 の文', '順位', [['言葉', '1 位'], ['意味', '4 位']], { bad: [[1, 1]] })] : [QT, v === 'b' ? q2('お金を', '返してほしい') : q2('Ｆ－２２０は、', 'いくら？')], M = w > 1 || v === 'why' ? MJ : MS;
      const Z = v === 'why' ? ['足した点', T2('文', '足した点', [['E-04', f4(BE[0].n)], ['E-05', f4(BE[1].n)]], { bad: [[0, 1]] })] : run ? ['測った結果', res3(run)] : ['1 位の文', T2('探し方', '1 位の文', [['言葉', v === 'a' && f.fix ? 'F-220' : v ? '出ない' : '？'], ['意味', v === 'a' ? 'F-210' : v === 'b' ? '返品は…' : '？']], { bad: v === 'a' ? (f.fix ? [[1, 1]] : [[0, 1], [1, 1]]) : v === 'b' ? [[0, 1]] : [], good: v === 'b' ? [[1, 1]] : v === 'a' && f.fix ? [[0, 1]] : [] })];
      return lk(226, 270, 424) + lk(530, 566, 424) + thing('job', 124, 400, .8, { ...X[1], term: termOf('job', X[0]) }) + thing('db', 400, 400, .86, { rows: v === 'why' ? JOIN : v === 'top' ? F2('2 位まで', '見る') : run ? F2('1 位だけ', '見る') : F2('2 通りで', '探す'), lit: full, warn: !!v && !full, term: M === MJ ? 'join' : 'seek' }) + thing('res', 674, 400, .8, Z[1]) +
        namer('job', 124, 482, X[0]) + namer('db', 400, 482, M) + namer('res', 674, 482, Z[0]) +
        note(24, 40, 772, `探し方：${run ? WN[w] + (v === 't0' ? '（字の形は、そのまま）' : v === 'top' ? '・2 位まで渡す' : '') : v === 'why' ? '両方' : '言葉と意味'}`, [run ? `当たり：10 問中 ${run.hit} 問　番号 ${kindOf(run, 0)}・言い換え ${kindOf(run, 1)}・そのほか ${kindOf(run, 2)}` : v === 'why' ? '正しい文が、2 位に下がった' : v === 'a' ? (f.fix ? '言葉の方だけが、正しい文を見つけた' : '正しい文が、どちらでも 1 位に来ない') : v === 'b' ? '意味の方だけが、正しい文を見つけた' : 'まだ、聞いていない'], full ? G : v ? R : C.gray) +
        note(20, 506, 780, '測った探し方', [ry.length ? ry.map(([n, k]) => `${n} ${{ fix: R0, t1: R1, t2: R2 }[k].hit} 問`).join('　') : f.t0 ? `言葉 ${RAW[0].hit} 問（字の形は、そのまま）` : 'まだ、無い'], f.pick ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: '説明書を探す仕組みを直す。この回の進め方の順に並べる', items: ['本物の質問を集め、番号・言い換え・そのほかに分ける', '今の探し方の当たりを、種類ごとに測る', '番号の字の形をそろえて、測り直す', '同じ質問で、言葉・意味・両方を並べ、表にする'], shuffled: ['番号の字の形をそろえて、測り直す', '同じ質問で、言葉・意味・両方を並べ、表にする', '本物の質問を集め、番号・言い換え・そのほかに分ける', '今の探し方の当たりを、種類ごとに測る'], why: '質問を集める → 今を測る → 小さな直しをする → 探し方を並べる。先に今を測らないと、良くなったかが分からない。' },
    { k: 'pick', q: 'この回の例で「F-202 の値段は？」を意味の方で探すと、外れた。わけは？', opts: ['F-202 と F-210 の文は話が近く、番号の違いを見分けにくいから', '質問の文が、短すぎるから', '値段の文が、資料に無いから'], ans: 0, why: 'どちらも「フィルターの値段」の話。話の近さを見る方は、数字 1 つの違いに弱い。' },
    { k: 'pick', q: '「キーワード検索」の説明で、正しい物は？', opts: ['話の近い文を、数の並びで探す', '質問の語が、そのまま有る文を出す', 'LLM が、質問に合う語を考えて答える'], ans: 1, why: '質問を語に分け、語と文の一覧（索引）を引く。' },
    { k: 'pick', q: '言葉の方で「うるさい時は？」を探しても「音が大きい時は…」の文に決まらない。わけは？', opts: ['文が長すぎて、点が割り引かれたから', '番号の字の形が、そろっていないから', '「うるさい」の語が、答えの文に無いから'], ans: 2, why: '言い方が違うと、同じ語が無い。意味の方なら、話が近いので見つかる。' },
    { k: 'pick', q: '言葉の方で「Ｆ－２２０」と打った時だけ外れる。はじめに直す所は？', opts: ['渡す数を、増やす', '番号の字の形を、しまう時と質問の時でそろえる', '文を、長くする'], ans: 1, why: '大きい字の番号は、別の語になる。1 つも合っていないので、渡す数を増やしても出ない。' },
    { k: 'pick', q: '「BM25」で、重くなる語は？', opts: ['どの文にも有る語', '字の数が多い語', '少しの文にだけ有る、珍しい語'], ans: 2, why: '珍しい語は、答えを見分ける大きな手がかりになる。' },
    { k: 'pick', q: '「BM25」で、ほかが同じなら、同じ語が 10 回出る文の点は？', opts: ['1 回の文の 2 倍くらい', '1 回の文の 10 倍', '1 回の文と、全く同じ'], ans: 0, why: `この回の例では、1 回が ${f2(tf(1))}、10 回が ${f2(tf(10))}。回数が増えるほど、伸びが小さくなる。` },
    { k: 'pick', q: '「ハイブリッド検索」は、何を 1 つにまとめる？', opts: ['LLM が書いた、2 つの答え', '言葉で探した結果と、意味で探した結果', '2 つの会社の資料'], ans: 1, why: 'まとめるのは、見つけた文の順。LLM に渡す前の仕事。' },
    { k: 'pick', q: '「順位の統合 (RRF)」が、元の点をそのまま足さないわけは？', opts: ['BM25 の点と意味の近さは、物差しが違うから', '足し算は、時間がかかるから', '元の点は、いつも間違っているから'], ans: 0, why: '物差しの違う点を足すと、大きい方だけで順が決まりやすい。順位なら、どちらもそろっている。' },
    { k: 'pick', q: '文 A は、言葉で 3 位、意味で 3 位。文 B は、意味で 1 位だが、言葉では出ない。「順位の統合 (RRF)」で上に来るのは？', opts: ['文 B。1 位を取ったから', '同じ点で、並ぶ', '文 A。両方に出て、足した点が大きいから'], ans: 2, why: `文 A は 1÷63 ＋ 1÷63 で ${f4(rr(3) * 2)}。文 B は 1÷61 で ${f4(rr(1))}。` },
    { k: 'pick', q: '両方にしたら、ある質問の正しい文が 2 位に下がった。次にする事は？', opts: ['意味で探す方を、すぐに消す', '2〜3 位まで渡した時の当たりも、同じ質問で測る', '質問した人に、言い方を直してもらう'], ans: 1, why: '正しい文が渡した中に入れば、LLM は答えられる事が多い。余分な文の数と並べて決める。' },
    { k: 'pick', q: '部品を売る会社で、意味だけで探している。測ると、番号の質問だけが外れていた。足す物は？', opts: ['キーワード検索', '言い換えの一覧', 'もっと長いかけら'], ans: 0, why: '外れた種類を見て、足りない方を足す。番号は、言葉で探すのが得意。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「説明書の探し方」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['説明書は、言葉と意味の両方で探しましょう', 'なぜなら、番号は言葉で、お客さんの言い方は意味で探すのが得意で、片方だけでは外れる質問が残るからです', `例えば、同じ 10 の質問で比べると、言葉だけも意味だけも ${R0.hit} 問、両方では ${R2.hit} 問が当たりました`, 'だから、窓口の本物の質問 30 問で同じ表を作り、良ければ両方に切り替えます'], shuffled: [`例えば、同じ 10 の質問で比べると、言葉だけも意味だけも ${R0.hit} 問、両方では ${R2.hit} 問が当たりました`, '説明書は、言葉と意味の両方で探しましょう', 'だから、窓口の本物の質問 30 問で同じ表を作り、良ければ両方に切り替えます', 'なぜなら、番号は言葉で、お客さんの言い方は意味で探すのが得意で、片方だけでは外れる質問が残るからです'], why: '結論を先に言い、わけ、比べた数、次にする事の順に話す。最後は、自社の質問で測る提案で終える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「AI が意味で探せるのに、なぜ言葉で探す仕組みも要るのか」。一番よい答えは？', opts: ['AI は、まだ使い物にならないからです', '両方の方が、新しくて見ばえが良いからです', '番号や名前は、意味では見分けにくいからです。例の 10 問では、番号の 4 問が意味だけでは外れました。自社の質問で測って決めます'], ans: 2, why: 'わけ、比べた数、次にする事の 3 つで答える。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「品番を打ったのに、別の部品が出た。なぜか」。一番よい答えは？', opts: ['今は意味だけで探しているので、品番の違いを見分けられない事が有ります。言葉で探す方を足して、同じ質問で確かめます', '打ち方が悪いので、もう一度打ってください', '資料が古いからです。全部作り直します'], ans: 0, why: '起きた事のわけと、足す物、確かめ方を言う。使う人のせいにしない。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「両方にすれば、もう測らなくてよいのでは」。一番よい答えは？', opts: ['はい。両方なら、いつも 1 位になります', 'いいえ。両方でも正しい文が下がる質問が有ります。種類ごとの当たりと、何位まで渡すかを、測って決めます', '測るのは、LLM が自分でするので要りません'], ans: 1, why: 'この回の例でも、言葉だけなら 1 位だった E-05 の文が、両方では 2 位に下がった。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 道具の字, その名前, 右の表]
  const yes = (h1, h2, x, w, a, bad) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [] });
  const TOP1 = F2('1 位だけ', '見る'), PT = F2('点を', '付ける'), RK = (a) => T2('言葉の順', '意味の順', [['F-202', 'F-210'], ['', 'F-202']], a ? { good: [[0, 0], [1, 1]] } : {});
  const Q_FIG = [(a) => [8, q2('番号も、言い方も', '外れる'), TH, F2('今の道具で', '測る'), MS, one('はじめは', [a ? '質問を集める' : '？'])], (a) => [1, q2('F-202 の', '値段は？'), QT, MEAN, MS, yes('2 つの文', '話', a ? 'どちらも' : '？', '値段の話', a, true)],
    (a) => [2, T2('語', '有る文', [['F-201', '1 つ'], ['F-202', '1 つ'], ['F-210', '1 つ']]), IX, F2('索引を', '引く'), MS, yes('出す文', '決め方', a ? '語が有る文' : '？', '同じ語', a)], (a) => [2, q2('うるさい', '時は？'), QT, F2('索引を', '引く'), MS, yes('質問の語', '答えの文', a ? 'うるさい' : '？', '無い', a, true)],
    (a) => [2, q2('Ｆ－２２０は、', 'いくら？'), QT, F2('索引を', '引く'), MS, yes('質問の字', '索引の字', a ? '大きい字' : '？', 'ふつうの字', a, true)], (a) => [3, a ? hb('語の重さ', [['F-202', 1, f2(idf('F-202')), WC[2]], ['時', idf('時') / idf('F-202'), f2(idf('時'))]]) : q2('大切な語は、', 'どれ？'), a ? WT : TH, PT, MS, yes('重い語', '有る文', a ? 'F-202' : '？', '1 つだけ', a)],
    (a) => [3, q2('同じ語が、', '10 回 有る文'), CK, PT, MS, T2('出た数', '点', [['1 回', f2(tf(1))], ['10 回', a ? f2(tf(10)) : '？']], { hl: a ? 1 : -1 })], (a) => [5, q2('1 つの質問で、', '探す'), TH, F2('1 つの順に', 'まとめる'), MJ, one('まとめる物', [a ? '言葉の結果' : '？', a ? '意味の結果' : '？'])],
    (a) => [6, T2('言葉の 1 位', '意味の 1 位', [[`${f2(W0.n)} 点`, f2(M0.n)]]), PZ, JOIN, MJ, yes('2 つの点', '物差し', a ? '言葉と意味' : '？', '違う', a, true)], (a) => [6, T2('文', '順位', [['A', '3 位・3 位'], ['B', '無し・1 位']]), TW, JOIN, MJ, T2('文', '足した点', [['A', a ? f4(rr(3) * 2) : '？'], ['B', a ? f4(rr(1)) : '？']], { hl: a ? 0 : -1, good: a ? [[0, 1]] : [] })],
    (a) => [7, a ? grid('2 位まで渡す', test(2, 2), { w: 2 }) : grid('1 位だけ渡す', R2, { w: 2 }), GR, a ? F2('2 位まで', '見る') : TOP1, MJ, yes('次に測る物', '例', a ? '渡す数' : '？', '2〜3 位', a)], (a) => [4, grid('意味で探した', R1, { w: 1 }), GR, TOP1, MS, yes('外れた種類', '足す物', '番号', '言葉', a)],
    () => [8, grid('両方で探した', R2, { w: 2, plain: true }), GR, TOP1, MJ, T2('探し方', '当たり', [['言葉', rt(R0)], ['意味', rt(R1)], ['両方', rt(R2)]])], () => [4, q2('意味だけでは', 'いけないのか？'), TH, MEAN, MS, one('答え方は', ['？'])],
    () => [1, q2('別の部品が', '出た。なぜ？'), TH, MEAN, MS, one('答え方は', ['？'])], () => [7, q2('もう、測らなくて', 'よい？'), TH, JOIN, MJ, one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans2, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans2);
    return lk(290, 368, 434) + lk(632, 700, 434) + thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('db', 500, 410, .94, { rows: m, lit: !!ans2, term: termOf('db', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('db', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '言葉で探す・両方で探す', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    chunk: { t: 'かけら', m: ['かけら'], d: '資料を、探しやすい長さに分けた部分。' },
    kw: { t: 'キーワード検索', m: ['キーワード検索'], d: '質問を語に分け、その語がそのまま書いてある文を出す探し方。' },
    bm: { t: 'BM25', m: ['BM25'], d: '語の珍しさ・出た数・文の長さから点を付けて、見つけた文を並べる式。' },
    hy: { t: 'ハイブリッド検索', m: ['ハイブリッド'], d: '1 つの質問を言葉と意味の両方で探し、2 つの結果を 1 つの順にまとめるやり方。' },
    rrf: { t: '順位の統合 (RRF)', m: ['RRF'], d: '2 つの結果の順位を小さな点に直して足し、1 つの順に並べ直すやり方。' },
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文を、意味がどのくらい似ているかを比べられる、数の並びに直す事。' },
    nearw: { t: '意味の近さ', m: ['意味の近さ'], d: '質問と文の話が、どのくらい似ているかを表す数。大きいほど、似ている。' },
    idx: { t: '索引', m: ['索引'], d: 'どの語が、どの文に有るかの一覧。本の後ろに付いている物と同じ。' },
    metad: { t: '札', m: ['札'], d: '分けた文に付けておく、番号・日付などの情報。絞り込みに使う。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    grid: { t: 'かけらの表', m: [], d: '横の 1 行が 1 つの種類、ます 1 つが分けた文 1 つ。丸は答えの場所で、緑が当たり、赤が外れ。' },
    wt: { t: '語の重さ', m: [], d: 'その語が、答えを見分ける手がかりになる強さ。棒が長いほど、重い。' },
    pts: { t: '2 つの点', m: [], d: '言葉の方の点（BM25）と、意味の方の近さ。大きさの決まりが違うので、そのままは足せない。' },
    two: { t: '2 つの順位', m: [], d: '言葉で探した順と、意味で探した順。空いた所は、出なかった所。' },
    seek: { t: '探す道具', m: [], d: '質問に合う文を、資料の中から見つける道具。' },
    join: { t: 'まとめる道具', m: [], d: '2 通りで探した結果を、1 つの順に並べ直す道具。' },
    ask: { t: '質問と資料', m: [], d: 'その場面で見ている、質問の文や資料。' },
    text: { t: '質問の文', m: [], d: '探す仕組みに入れる、人の言葉。' },
    q: { t: '考える所', m: [], d: 'その場面で、人が考える問い。' },
    cmp: { t: '比べ方', m: [], d: '2 つのやり方を、どう比べるか。' },
    person: { t: '決める人', m: [], d: '探し方や、使ってよいかを決める人。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。当たった数、料金、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で見ている、資料や説明。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る資料・質問・説明。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-122', tab: '両方で探す', color: C.orange,
    kick: 'AI・機械学習 ・ 第 124 回 ／ 全 251 回', title: '言葉で探す・両方で探す',
    goal: '番号の質問と言い換えの質問で 3 つの探し方を比べ、どれを使うか提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['資料・質問', C.blue], ['探す・まとめる道具', C.orange], ['当たり・良い', C.green], ['人が決める事', C.teal], ['外れ・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { DOCS, QS, RUN, RAW, ALL, byWord, byMean, byBoth, rr, place, test, kindHit, kindAll, idf, tf, at4, labWhy, NM, termOf, TERM_OF }, // 頁の中の計算（ai-122.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '番号は言葉、言い換えは意味。両方で探して順位を足し、外れた質問の種類を見て、足す物と渡す数を決める' });
})();
