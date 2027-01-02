// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-194：かけらに前後の説明を添える（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：文脈を添えた検索の公式の報告と、かけらに足す札・料金の公式の案内。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-121.js・ai-120.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-194.test.ts が確かめる） ----
  // 店の報告 4 つを、章ごとに分けた 16 個のかけら：[章の名前, かけらの文, LLM が書く説明の例]。店も数も、説明のために作った例
  const DOCS = [
    ['東店', '4〜6 月', [['売上', '前年より 3% 増えました。', '東店の 4〜6 月の売上。'],
      ['店の工夫', '5 月に、新しいレジを 2 台入れました。', '東店が 4〜6 月にした工夫。'],
      ['店の工夫', 'その結果、待つ時間は 5 分から 2 分になりました。', '東店が 5 月に新しいレジを入れた効果。'],
      ['困った事', '雨の日は、配達が遅れました。', '東店が 4〜6 月に困った事。']]],
    ['東店', '7〜9 月', [['売上', '前年より 1% 減りました。', '東店の 7〜9 月の売上。'],
      ['店の工夫', '8 月に、朝の 7 時から店を開けました。', '東店が 7〜9 月にした工夫。'],
      ['店の工夫', 'これで、1 日に 40 人増えました。', '東店が 8 月に朝早く店を開けた効果。来る人の数。'],
      ['困った事', '冷蔵庫が 2 回止まりました。', '東店が 7〜9 月に困った事。']]],
    ['西店', '4〜6 月', [['売上', '前年より 5% 増えました。', '西店の 4〜6 月の売上。'],
      ['店の工夫', '4 月に、座って食べる席を作りました。', '西店が 4〜6 月にした工夫。'],
      ['店の工夫', 'その後、1 人が買う額は 80 円増えました。', '西店が 4 月に座って食べる席を作った効果。'],
      ['困った事', '人が足りず、週に 1 日休みました。', '西店が 4〜6 月に困った事。']]],
    ['西店', '7〜9 月', [['売上', '前年より 3% 増えました。', '西店の 7〜9 月の売上。'],
      ['店の工夫', '7 月に、電話で注文を受け始めました。', '西店が 7〜9 月にした工夫。'],
      ['店の工夫', 'そのおかげで、昼の行列は 20 人から 8 人に減りました。', '西店が 7 月に電話で注文を受け始めた効果。'],
      ['困った事', '持ち帰りの袋が、足りなくなりました。', '西店が 7〜9 月に困った事。']]]
  ];
  // 質問：[文, 報告の番号, かけらの番号]
  const QS = [
    ['東店の 4〜6 月の売上は、前年よりどう変わった？', 0, 0], ['東店の 7〜9 月の売上は、前年よりどう変わった？', 1, 0], ['西店の 4〜6 月の売上は、前年よりどう変わった？', 2, 0], ['西店の 7〜9 月の売上は、前年よりどう変わった？', 3, 0],
    ['新しいレジの効果は？', 0, 2], ['席を作った効果は？', 2, 2], ['電話で注文を受けた効果は？', 3, 2],
    ['冷蔵庫は、何回止まった？', 1, 3], ['持ち帰りの袋は、足りた？', 3, 3], ['西店が 4〜6 月に困った事は？', 2, 3]
  ];
  const bi = (s) => { const t = s.replace(/[\s、。？「」：・]/g, ''), m = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const near = (a, b) => { let d = 0, x = 0, y = 0; for (const [g, n] of a) { x += n * n; d += n * (b.get(g) || 0); } for (const n of b.values()) y += n * n; return x && y ? d / Math.sqrt(x * y) : 0; };
  // 添え方：0＝無し、1＝資料名と章、2＝LLM の説明。先に付けて、それから探す文にする
  const add = (w, [st, pe], [ch, , c]) => (w === 1 ? `${st} ${pe}の報告、${ch}：` : w === 2 ? c : '');
  const BAD = '東店の 7〜9 月の売上。'; // LLM の書き間違いの例：東店の 4〜6 月の売上に、違う月を書いた
  const build = (w, n = DOCS.length, bad = false) => DOCS.slice(0, n).flatMap((d, i) => d[2].map((c, j) => { const a = bad && w === 2 && !i && !j ? BAD : add(w, d, c); return { i, j, t: c[1], a, s: a + c[1] }; }));
  // 正しいかけらが何位か。近さが同じ物は、先に並ぶ物として数える（どれか決められない時は、当たりにしない）
  const rank = (C, q) => C.map((c) => ({ ...c, n: near(bi(q), bi(c.s)) })).sort((x, y) => y.n - x.n || x.i - y.i || x.j - y.j);
  const place = (C, [q, i, j]) => { const L = rank(C, q), m = L.find((c) => c.i === i && c.j === j).n; return L.filter((c) => c.n >= m - 1e-9).length; };
  const test = (w, k = 1, n, bad) => { const C = build(w, n, bad), Q = QS.filter((x) => x[1] < (n ?? 4)), r = Q.map((q) => ({ q: q[0], i: q[1], j: q[2], at: place(C, q), ok: place(C, q) <= k, t: rank(C, q[0])[0] })); return { C, r, n: C.length, all: Q.length, hit: r.filter((x) => x.ok).length, len: Math.round(C.reduce((m, c) => m + c.s.length, 0) / C.length) }; };
  const RUN = [0, 1, 2].map((w) => test(w)), RB = test(2, 1, 4, true); // 説明 無し・資料名と章・LLM の説明／書き間違いが 1 つある時
  const KIND = [[0, 1, 2, 3, 9], [4, 5, 6], [7, 8]], kindHit = (w, m) => KIND[m].filter((i) => RUN[w].r[i].ok).length; // 質問の種類：店と月・工夫の効果・言葉がそのまま有る
  // 取り込みの費用：1 つの資料（8,000 トークン）を 800 ずつ 10 個に分け、頼む文 50 を付けて 10 回読ませる。キャッシュを使うと、初めの 1 回は 1.25 倍、2 回目からは 0.1 倍
  const CO = { doc: 8000, ch: 800, ask: 50, n: 10 }, costRaw = CO.n * (CO.doc + CO.ch + CO.ask), costMem = CO.doc * 1.25 + (CO.n - 1) * CO.doc * .1 + CO.n * (CO.ch + CO.ask);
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
  // 道具の箱：添える道具は、ペン。探す道具（o.term が seek）は、虫めがね。o.rows＝正面の字、o.lit：動いている（灯りが黄）、o.warn：注意（赤）
  function drawMach(ob, o = {}) { const { x, y, s } = ob, W = 210, D = 70, L = localProj(x, y, s); BS = s; const rows = o.rows || [['取り込む'], ['道具']];
    return base(ob, W + 24, D + 50, o) + rprism(rrectPts(-W / 2 - 4, -D / 2 - 4, W + 8, D + 8, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-W / 2, -D / 2, W, D, 12), 8, 88, ob.c, { topPct: 24, shadow: false }, L) +
      rprism(rrectPts(-62, -7, 124, 14, 4), 96, 2, INKC, { topPct: 0, shadow: false }, L) + (o.term === 'seek' ? onFront(L, -52, 0, 146, s, `<path d="M60 31L75 45" stroke="#fffdf8" stroke-width="13" stroke-linecap="round"/><circle cx="47" cy="20" r="21" fill="#fffdf8"/><path d="M60 31L75 45" stroke="${INKC}" stroke-width="8" stroke-linecap="round"/><circle cx="47" cy="20" r="17" fill="#dcebfb" stroke="${INKC}" stroke-width="4"/><path d="M37 19a10 10 0 0 1 8-8" fill="none" stroke="#fffdf8" stroke-width="3.4" stroke-linecap="round"/>`) : onFront(L, -52, 0, 146, s, `<g transform="rotate(38 50 26)"><rect x="40" y="-6" width="20" height="50" rx="3" fill="#fffdf8" stroke="#fffdf8" stroke-width="8"/><path d="M40 44h20l-10 17z" fill="#fffdf8" stroke="#fffdf8" stroke-width="8"/><rect x="42" y="-4" width="16" height="11" rx="3" fill="#e98b7c" stroke="${INKC}" stroke-width="3"/><rect x="42" y="7" width="16" height="35" fill="#2f6fe0" stroke="${INKC}" stroke-width="3"/><path d="M42 42h16l-8 16z" fill="#f0c8a0" stroke="${INKC}" stroke-width="3" stroke-linejoin="round"/></g>`)) +
      onFront(L, -W / 2, D / 2, 96, s, `<rect x="12" y="10" width="${W - 50}" height="68" rx="8" fill="#fffdf8" ${SK}/>` + rows.map((r, i) => tx(12 + (W - 50) / 2, (rows.length > 1 ? 38 : 52) + i * 27, r[0], { a: 'middle', z: 21 })).join('') + `<circle cx="${W - 19}" cy="26" r="8" fill="${o.warn ? '#e0604c' : o.lit ? C.yellow : '#fffdf8'}" ${SK}/><path d="M${W - 27} 50h16M${W - 27} 60h16" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`); }
  // かけら 1 つ：上の色の帯が、添えた説明（無い時は点線の枠）。下が、元の文
  const card = (a, lines, c) => ({ pic: () => (a ? `<rect x="10" y="10" width="216" height="36" rx="6" fill="${c || '#8fd0c6'}" stroke="${INKC}" stroke-width="1.4"/>` + tx(118, 35, a, { a: 'middle', z: 20 }) : `<rect x="10" y="10" width="216" height="36" rx="6" fill="none" stroke="#8a8f98" stroke-width="1.8" stroke-dasharray="6 5"/>` + tx(118, 35, '説明 無し', { a: 'middle', z: 20, c: '#6b7280' })) +
    lines.map((w, i) => tx(118, 74 + i * 29, w, { a: 'middle', z: 21 })).join('') });
  const NAMED = '#8fd0c6', LLMD = '#f3c998'; // 添えた説明の色：資料名と章＝青緑、LLM の説明＝橙
  // かけらの表：横の 1 行が 1 つの報告、ます 1 つが 1 つのかけら。丸は、10 問の答えがあるかけら（緑＝当たり、赤＝外れ）
  const grid = (title, run, o = {}) => ({ pic: () => tx(118, 28, title, { a: 'middle', z: 20 }) + `<path d="M12 35H224" stroke="${INKC}" stroke-width="1.3"/>` +
    DOCS.slice(0, o.n || 4).map(([st, pe], i) => tx(10, 57 + i * 25, `${st[0]} ${pe.replace(' 月', '')}`, { z: 20 }) + [0, 1, 2, 3].map((j) => { const m = run.r.find((x) => x.i === i && x.j === j); return `<rect x="${92 + j * 34}" y="${39 + i * 25}" width="32" height="22" rx="3" fill="${['#eef1f5', NAMED, LLMD][o.w || 0]}" stroke="${INKC}" stroke-width="1.1"/>` + (m && !o.plain ? `<circle cx="${108 + j * 34}" cy="${50 + i * 25}" r="7" fill="${m.ok ? '#1f9d57' : '#e0604c'}" stroke="#fffdf8" stroke-width="2"/>` : ''); }).join('')).join('') });
  const DRAW = { man: drawMan, db: (ob, o) => (o.term === 'llm' ? drawHead(ob, { ...o, c: ob.c }) : drawMach(ob, o)), doc: (ob, o) => face(drawDoc)(ob, o), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問の文: 'text', 考える所: 'q', かけら: 'chunk', かけらの表: 'grid', 元の報告: 'doc', 読む量: 'amt', 添える道具: 'addt', 探す道具: 'seek', LLM: 'llm' };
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
  const QT = '質問の文', TH = '考える所', CK = 'かけら', GR = 'かけらの表', DC = '元の報告', AM = '読む量', MA = '添える道具', MS = '探す道具', ML = 'LLM';
  const N_WH = names(M3([CK, MA, '書き足す物'], [TH, MS, '見える物'], [CK, MS, '分かる事'], [CK, MA, '添えた後'], [CK, MA, '変わる所'], [TH, MA, 'これから']));
  const N_LK = names(M3([TH, MS, '頼る物'], [DC, MS, '店の名前'], [CK, MS, '同じ文の数'], [CK, MS, '無い言葉'], [GR, MS, '測った結果'], [TH, MA, '読んで見る事']));
  const N_NM = names(M3([CK, MA, '付ける物'], [DC, MA, 'かかる物'], [CK, MA, '別になった文'], [GR, MS, '測った結果'], [QT, MS, '外れた わけ'], [TH, MA, 'する順']));
  const N_CX = names(M3([CK, ML, '書く人'], [DC, ML, '書ける事'], [DC, ML, '渡す物'], [CK, ML, '書いた説明'], [GR, MS, '測った結果'], [TH, ML, '使う時']));
  const N_CM = names(M3([TH, MA, '入る物'], [TH, MS, '要る説明'], [QT, MS, '店と月の 5 問'], [QT, MS, '効果の 3 問'], [QT, MS, '残りの 2 問'], [TH, MS, '選ぶ説明']));
  const N_CO = names(M3([TH, ML, '呼ぶ数'], [DC, ML, '読む物'], [AM, ML, 'そのまま'], [AM, ML, 'キャッシュ'], [CK, MA, 'かけらの長さ'], [TH, ML, '見積もる物']));
  const N_LM = names(M3([CK, ML, '確かさ'], [TH, MS, '起きる事'], [CK, MS, '間違えた時'], [CK, ML, '分けて渡す物'], [GR, MS, '報告が 1 つ'], [TH, ML, '人が見る物']));
  const N_GO = names(M3([TH, MA, '安い順'], [TH, MS, '良い事'], [QT, MS, '1 週目'], [CK, MA, '2 週目'], [CK, ML, '3 週目'], [TH, MS, '並べる 3 つ']));
  // 図の中の動き：i 番目の動きの、始めから d ミリ秒で 0 → 1
  const go = (t, i, d = 750, a = 120) => clamp((t - B(i) - a) / d);
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k - 1e-9));
  // 1 つのステップの図：c.nm＝物の名前、c.L[i]＝左の板、c.db(i, k, g, t)＝棚の様子、c.T[i](v, k)＝結果の表
  const view = (c) => fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene();
    return chain(t, q, 6, { rows: c.rows, hop: c.hop, wait: c.wait, ab: c.ab, nm: c.nm, of: (i, k, g) => [c.L[i], c.db(i, k, g, t), c.T[i](V(k), k)] }) + cl(t, ...c.cl) + reason(t, ...c.why) + c.eg.map((e, n) => eg(t, n + 2, ...e)).join(''); });
  const LAY = Z3(['job', .84], ['db', .94], ['res', .84]);
  const oks = (k, ...a) => a.filter(([i]) => i < k); // 出た行だけに色を付ける
  // 1：説明を添える
  const num = (n) => n.toLocaleString('en-US'), rt = (r) => `${r.hit} 問`, [R0, R1, R2] = RUN, LN = (a, b) => T2('測る物', '結果', a, b);
  const SALE = ['前年より', '3% 増えました。'], REGI = ['その結果、待つ時間は', '5 分から 2 分に…'], F2 = (...x) => x.map((w) => [w]);
  const S_WH = { kind: 'intro', short: '添える', title: 'かけらに説明を添える：何の資料のどこの話かを、頭に書く', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '説明を添えるとは、何の資料のどこの話かを頭に書く事',
    layout: LAY, metrics: { say: 'かけら', ans: '書き足す物' },
    now: [[0, '結論：頭に、ひとこと書く', 'かけらに説明を添えるとは、分けた文の頭に、何の資料のどこの話かを、ひとこと書き足す事です。'],
      [B(1), '理由：切ると、題が消えるから', '検索も LLM も、かけらだけを見ます。資料の題や、前の文に書いてあった事は、切ると見えなくなります。'],
      [B(2), '具体例：「3% 増」だけ', '「前年より 3% 増えました。」だけのかけらです。どの店の、いつの、何が増えたのかが分かりません。'],
      [B(3), '具体例：ひとこと、添えた', '頭に「東店の 4〜6 月の売上。」と書き足しました。このかけら 1 つだけで、意味が分かります。'],
      [B(4), '具体例：元の文は、そのまま', '元の文は、1 字も変えていません。説明を前に足してから、探せるように しまいます。'],
      [B(5), '結論：だから、分けた後に添える', 'この回の終わりには、説明の無い時と有る時の当たり方と費用を比べ、会議で提案できます。']],
    paras: [p('<b>結論：</b>説明を添えるとは、前の回で分けた<b>かけら</b>（資料を、探しやすい長さに分けた部分）に、ひとこと足す事です。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>かけらは、文を数の並びに直す埋め込みのモデルにも、1 つずつ渡されます。書いていない店の名前は、数の並びにも入りません。', B(1)),
      p('<b>具体例：</b>図のかけらは、上の帯が添えた説明、下が元の文です。帯が点線の時は、説明が有りません。東店と西店の報告は、説明のために作った例です。', B(2)),
      p('<b>結論：</b>添えるのは、分けた後、数の並びに直す前です。数の並びに直した後で足しても、探し方は変わりません。', B(5))],
    callout: ['間違えやすい所', '「良い埋め込みのモデルなら、店の名前も分かる」ではありません。かけらに書いていない事は、どのモデルにも分かりません。'],
    changes: [['+', '説明を添えるわけを、「3% 増」の例で言える']],
    draw: view({ nm: N_WH, rows: { 0: 2, 1: 2, 2: 3, 3: 3, 4: 2, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '3%', U]], 3: [[0, 1, 'かけら', '3%', U]] },
      L: [card('', SALE), q2('何が、', '見えている？'), card('', SALE), card('東店の 4〜6 月の売上', SALE, LLMD), card('東店の 4〜6 月の売上', SALE, LLMD), q2('どう', '添える？')],
      db: (i, k, g) => ({ rows: !i || i > 2 ? F2('説明を', '頭に書く') : F2('かけら', 'だけ見る'), lit: i === 3 || i === 4, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('書く事', '例', [['何の資料', v(0, '東店')], ['どこの話', v(1, '売上')]], { hl: k - 1 }), (v, k) => T2('物', '見える？', [['かけら', v(0, '見える')], ['資料の題', v(1, '見えない')]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('知りたい事', '分かる？', [['店', v(0, '不明')], ['月', v(1, '不明')], ['何が', v(2, '不明')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1], [2, 1]) }), (v, k) => T2('知りたい事', '分かる？', [['店', v(0, '東店')], ['月', v(1, '4〜6 月')], ['何が', v(2, '売上')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1], [2, 1]) }), (v, k) => T2('部分', 'どうなる', [['説明', v(0, '前に足す')], ['元の文', v(1, 'そのまま')]], { hl: k - 1 }), (v, k) => T2('比べる数', '見る事', [['当たり', v(0, '増えるか')], ['費用', v(1, '見合うか')]], { hl: k - 1 })],
      ab: { 1: [2, '題は、消える', R], 2: [2, '意味が、不明', R], 3: [2, '1 つで、分かる', G], 4: [2, '前に、足すだけ', O], 5: [2, '測って、決める', C.teal] },
      cl: ['説明を添える ＝ 分けた文の頭に、何の資料のどこの話かを、書き足す事', '元の文は、変えない', '書いていない事 は、探せない'],
      why: ['検索も LLM も、かけらだけを見るから', '題や、前の文に書いた事は、切ると見えない'],
      eg: [['「3% 増」だけ', ['店・月・何が、が無い', ['→ 意味が、分からない', R]], R], ['ひとこと、添えた', ['東店の 4〜6 月の売上', '→ 1 つで、分かる'], G], ['元の文', ['説明を、前に足す', '→ 元の文は、同じ'], O]] }) };

  // 2：前後のつながり
  const S_LK = { kind: 'mech', short: '前後', title: '前後のつながり：切ると、前の文に頼った意味が消える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '前後のつながりとは、前の文や題に頼って意味を持つ事',
    layout: LAY, metrics: { say: '切れた文', ans: '消えた事' },
    now: [[0, '結論：文は、前の文に頼る', '前後のつながりとは、文が、前の文や題に頼って意味を持つ事です。切ると、このつながりが消えます。'],
      [B(1), '理由：書く人は、くり返さないから', '報告を書く人は、題に書いた店の名前を、文ごとにくり返しません。上から読む人には、要らないからです。'],
      [B(2), '具体例：同じ字が、2 つ', '「前年より 3% 増えました。」は、2 つの報告に有ります。字が全く同じなので、どちらの店か決まりません。'],
      [B(3), '具体例：「その結果」だけ', '「その結果、待つ時間は 5 分から 2 分に」というかけらです。前の文の「新しいレジ」が、有りません。'],
      [B(4), '具体例：10 問で測る', `正しいかけらだけが 1 位なら「当たり」です。説明が無いと、10 問中 ${R0.hit} 問でした。赤い丸が、外れです。`],
      [B(5), '結論：だから、1 つだけ読む', 'かけらを 1 つだけ読み、だれの・いつの・何の話かを言えるかを見ます。言えなければ、説明を添えます。']],
    paras: [p('<b>結論：</b>前に頼る言葉には、形が有ります。「その結果」「これで」「同社」「前の月より」などです。かけらの頭にこれが有れば、つながりが切れています。', 0),
      p('<b>理由：</b>前の回の「重なり」は、切れ目の近くの文しか残しません。ずっと上に書いた資料の題は、重なりでは届きません。', B(1)),
      p('<b>具体例：</b>図の表は、横の 1 行が 1 つの報告で、ます 1 つが 1 つのかけらです。左から、売上・した工夫・その効果・困った事です。丸が有るのは、答えのかけらです。', B(4)),
      p('<b>結論：</b>近さの点数が同じかけらが並んで、どれか決められない時も、外れに数えます。たまたま先に出た物を、当たりと思わないためです。点数は、質問と同じ「2 字のつながり」の多さで出しました。本物は、埋め込みの数の並びで比べます。', B(5))],
    callout: ['間違えやすい所', '「数字が書いてあるから、答えになる」ではありません。だれの数字かが無いと、別の店の数字を答えてしまいます。'],
    changes: [['+', '切れて消える物を、2 つ言える']],
    draw: view({ nm: N_LK, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, 'かけら', '3%', U]], 3: [[0, 1, 'かけら', '2 分', U]], 4: [[0, 1, '質問', '10 問', O]] },
      L: [q2('文は、何に', '頼っている？'), { ...one('東店 4〜6 月の報告', ['売上', '前年より 3% 増…']) }, card('', SALE), card('', REGI), grid('説明 無し', R0), q2('だれの・いつの・', '何の話？')],
      db: (i, k, g) => ({ rows: i === 5 ? F2('足りなければ', '添える') : i === 4 ? F2('1 位だけ', '見る') : !i ? F2('前の文を', '探す') : i === 1 ? F2('書いた所を', '探す') : F2('質問と', '比べる'), lit: i === 1, warn: i > 1 && i < 5 && k > 0 }),
      T: [(v, k) => T2('消える物', '例', [['題', v(0, '東店')], ['前の文', v(1, 'レジ')]], { hl: k - 1 }), (v, k) => T2('場所', '店の名前', [['題', v(0, '有る')], ['文', v(1, '無い')]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('報告', '同じ文', [['東 4〜6 月', v(0, '有る')], ['西 7〜9 月', v(1, '有る')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('質問の言葉', 'かけらに', [['新しいレジ', v(0, '無い')], ['効果', v(1, '無い')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => LN([['当たり', v(0, rt(R0))], ['外れ', v(1, `${10 - R0.hit} 問`)]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('見る事', '例', [['だれの', v(0, '東店')], ['いつの', v(1, '4〜6 月')], ['何の', v(2, '売上')]], { hl: k - 1 })],
      ab: { 1: [2, '題だけに、ある', O], 2: [2, '決まらない', R], 3: [2, '言葉が、無い', R], 4: [2, `${10 - R0.hit} 問、外れた`, R], 5: [2, '人が、読む', C.teal] },
      cl: ['前後のつながり ＝ 前の文や題に頼って、意味を持つ事', '切ると、つながりが消える', '数字が有る ＝ 答えになる ではない'],
      why: ['書く人は、題に書いた事を、文ごとにくり返さないから', '「その結果」「これで」も、前の文に頼る'],
      eg: [['同じ字が、2 つ', ['東店と西店の「3% 増」', ['→ どちらか、不明', R]], R], ['「その結果」', ['前の文の、レジが無い', ['→ 質問と、合わない', R]], R], ['10 問で測る', ['説明が、無い時', [`→ ${R0.hit} 問だけ`, R]], R]] }) };
  // 3：資料名と章の付け足し
  const S_NM = { kind: 'mech', short: '資料名', title: '資料名と章の付け足し：分かっている題を、写して付ける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '資料名と章の付け足しとは、題を全部のかけらに付ける事',
    layout: LAY, metrics: { say: '付ける題', ans: '当たり' },
    now: [[0, '結論：題を、写して付ける', '資料名と章の付け足しとは、資料の名前と章の名前を、全部のかけらの頭に付ける事です。'],
      [B(1), '理由：もう、分かっている事だから', '資料の名前と章は、取り込みの時に残してあります。写すだけなので、LLM に書かせる料金は かかりません。'],
      [B(2), '具体例：同じ字が、別の文に', '東店と西店の「3% 増」に、それぞれの題を付けました。字が同じだった 2 つが、別の文になりました。'],
      [B(3), '具体例：10 問で測る', `${R0.hit} 問だった当たりが、${R1.hit} 問に増えました。店や月を聞く 5 つの質問は、全部当たりました。`],
      [B(4), '具体例：まだ、外れる', `外れた ${10 - R1.hit} 問は「新しいレジの効果は？」などです。章の名前は「店の工夫」で、レジの字が有りません。`],
      [B(5), '結論：だから、はじめに付ける', '費用がほとんど増えないので、まずこれを付けます。外れが残ったら、次のステップのやり方を足します。']],
    paras: [p('<b>結論：</b>付ける形は「東店 4〜6 月の報告、売上：」のように、いつも同じ順にします。順がそろっていると、人が読んで確かめるのも楽です。', 0),
      p('<b>理由：</b>2027 年 1 月に見た公式の案内にも、題・短い要約・大事な言葉・出所を、かけらに足す方法が並んでいました。題は、言葉で探す時にも役に立ちます。', B(1)),
      p('<b>具体例：</b>題は、札に残すだけでは足りません。札は「東店だけに絞る」時に使う物で、近さの計算には入りません。探す文の頭にも付けて、初めて近さが変わります。', B(2)),
      p('<b>結論：</b>題が「報告 3」「無題」のような資料では、付けても役に立ちません。先に、資料の名前を直します。', B(5))],
    callout: ['間違えやすい所', '「札に店の名前を入れたから、もう探せる」とは限りません。札は絞るため、頭の説明は近さを上げるためです。両方に入れてかまいません。'],
    changes: [['+', '題を付けるだけで当たる質問と、外れる質問を分けられる']],
    draw: view({ nm: N_NM, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '3%', U]], 3: [[0, 1, '質問', '10 問', O]], 4: [[0, 1, '質問', 'レジ？', O]] },
      L: [card('東店 4〜6 月、売上', SALE, NAMED), { ...one('東店 4〜6 月の報告', ['売上', '前年より 3% 増…']) }, card('西店 7〜9 月、売上', SALE, NAMED), grid('資料名と章', R1, { w: 1 }), q2('新しいレジの', '効果は？'), q2('どれから', '付ける？')],
      db: (i, k, g) => ({ rows: i === 3 ? F2('1 位だけ', '見る') : i === 4 ? F2('質問と', '比べる') : F2('題を', '写す'), lit: i && i < 4 && k > 0, warn: i === 4 && k > 0 }),
      T: [(v, k) => T2('付ける物', '例', [['資料名', v(0, '東店 4〜6 月')], ['章', v(1, '売上')]], { hl: k - 1 }), (v, k) => T2('物', '要る？', [['写す道具', v(0, '要る')], ['LLM', v(1, '要らない')]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => one('「3% 増」の頭', [v(0, '東店 4〜6 月、売上'), v(1, '西店 7〜9 月、売上')], { hl: k - 1, good: oks(k, [0, 0], [1, 0]) }), (v, k) => LN([['当たり', v(0, rt(R1))], ['外れ', v(1, `${10 - R1.hit} 問`)]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => T2('付けた題', 'レジの字', [['店の名前', v(0, '無い')], ['店の工夫', v(1, '無い')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('順', 'する事', [['1', v(0, '題を付ける')], ['2', v(1, '測る')]], { hl: k - 1 })],
      ab: { 1: [2, '写すだけ', G], 2: [2, '別の文に', G], 3: [2, '5 問、増えた', G], 4: [2, '題に、無い', R], 5: [2, 'まず、付ける', C.teal] },
      cl: ['資料名と章の付け足し ＝ 題を、全部のかけらの頭に付ける事', '写すだけで、できる', '題に無い事 は、付かない'],
      why: ['資料の名前と章は、取り込みで残してあるから', 'LLM に書かせる料金は、かからない'],
      eg: [['同じ字の 2 つ', ['東店・西店の、題を付けた', '→ 別の文になった'], G], ['10 問で測る', ['店や月の質問が、当たった', `→ ${R0.hit} 問から ${R1.hit} 問に`], G], ['まだ、外れる', ['「レジの効果は？」', ['→ 題に、レジが無い', R]], R]] }) };

  // 4：文脈を添えた検索 (Contextual Retrieval)
  const RC = '東店 5 月のレジ効果';
  const S_CX = { kind: 'mech', short: 'LLM の説明', title: '文脈を添えた検索 (Contextual Retrieval)：LLM が説明を書く', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '文脈を添えた検索とは、LLM が書いた説明を付けて探す事',
    layout: LAY, metrics: { say: 'LLM の説明', ans: '当たり' },
    now: [[0, '結論：LLM が、説明を書く', '文脈を添えた検索 (Contextual Retrieval) とは、LLM に説明を書かせ、かけらに付けて探すやり方です。'],
      [B(1), '理由：前後を読んで、書けるから', 'LLM は、元の報告を全部読んでから書きます。だから、前の文に有る「新しいレジ」も、説明に入れられます。'],
      [B(2), '具体例：LLM に渡す物', '渡すのは、元の報告の全部と、かけら 1 つです。「このかけらが何の話かを、短く書いて」と頼みます。'],
      [B(3), '具体例：返ってきた説明', '「東店が 5 月に新しいレジを入れた効果。」と返りました。これを「その結果、…」の頭に付けます。'],
      [B(4), '具体例：10 問で測る', `${R1.hit} 問だった当たりが、${R2.hit} 問になりました。「レジの効果は？」も、正しいかけらが 1 位です。`],
      [B(5), '結論：だから、外れが残る時に', '資料名と章では足りない時に使います。書くのは取り込みの時の 1 回だけで、質問のたびではありません。']],
    paras: [p('<b>結論：</b>「文脈」は、前後の話の事です。この名前のやり方は、2024 年 9 月にある会社が報告しました。説明を付けた文を、意味で探す方と、言葉で探す方の両方に使います。', 0),
      p('<b>理由：</b>その報告では、上位 20 件に要る文が入らない割合が、意味で探す方だけで 5.7% から 3.7% に、言葉で探す方も足すと 2.9% に減りました。', B(1)),
      p('<b>具体例：</b>その報告の説明の長さは、ふつう 50〜100 トークンでした。トークンは、LLM が文を数える小さな単位です。この頁の説明は、LLM が書く物の例を、先に用意しました。', B(3)),
      p('<b>結論：</b>同じ報告では、資料全体の要約をどのかけらにも付ける方法も試し、良くなり方はとても小さかったそうです。かけらごとに、別の説明を書く所が大事です。', B(5))],
    callout: ['間違えやすい所', '「質問が来てから、LLM が説明を書く」のではありません。しまう前に 1 度だけ書いておきます。だから、質問の待ち時間はほとんど増えません。'],
    changes: [['+', 'LLM に渡す物 2 つと、返る物を言える']],
    draw: view({ nm: N_CX, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '報告の全部', '報告', U], [0, 1, 'かけら 1 つ', '2 分', U]], 3: [[0, 1, 'かけら', '2 分', U]], 4: [[0, 1, '質問', '10 問', O]] },
      L: [card(RC, REGI, LLMD), { ...one('店の工夫', ['新しいレジを 2 台…', 'その結果、待つ…']) }, { ...one('東店 4〜6 月の報告', ['売上・店の工夫', '困った事']) }, card(RC, REGI, LLMD), grid('LLM の説明', R2, { w: 2 }), q2('いつ、', '使う？')],
      db: (i, k, g) => ({ rows: F2('1 位だけ', '見る'), lit: (i === 2 && g > 1) || ((i === 3 || i === 4) && g > 0) }),
      T: [(v, k) => T2('やり方', '書く人', [['資料名', v(0, '道具が写す')], ['LLM の説明', v(1, 'LLM')]], { hl: k - 1 }), (v, k) => T2('説明に', '入る？', [['店と月', v(0, '入る')], ['前の文の話', v(1, '入る')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => one('LLM に渡す', [v(0, '報告の全部'), v(1, 'かけら 1 つ')], { hl: k - 1 }), (v, k) => one('書いた説明', [v(0, '東店が 5 月に新しい'), v(1, 'レジを入れた効果。')], { hl: k - 1 }), (v, k) => LN([['当たり', v(0, rt(R2))], ['外れ', v(1, `${10 - R2.hit} 問`)]], { hl: k - 1, good: oks(k, [0, 1]) }), (v, k) => T2('書く時', 'する？', [['取り込み', v(0, '1 回だけ')], ['質問の時', v(1, 'しない')]], { hl: k - 1 })],
      ab: { 1: [2, '前の文も、読む', O], 2: [2, '2 つ、渡す', O], 3: [2, '頭に、付ける', G], 4: [2, '全部、当たり', G], 5: [2, '足りない時に', C.teal] },
      cl: ['文脈を添えた検索 ＝ LLM が書いた説明を、かけらに付けて探す事', '資料の全部を読んでから、書く', '質問のたびに 書く物ではない'],
      why: ['LLM は、前後を読んで、かけらごとに説明を書けるから', '前の文の「新しいレジ」も、説明に入る'],
      eg: [['渡す物', ['報告の全部と、かけら', '→「何の話か、短く」'], O], ['返った説明', ['東店が 5 月に新しい', 'レジを入れた効果。'], O], ['10 問で測る', ['効果の質問も、当たった', `→ ${R1.hit} 問から ${R2.hit} 問に`], G]] }) };

  // 5：3 つを比べる
  const K5 = (m) => [['無し', `${kindHit(0, m)} 問`], ['資料名と章', `${kindHit(1, m)} 問`], ['LLM の説明', `${kindHit(2, m)} 問`]];
  const S_CM = { kind: 'mech', short: '比べる', title: '3 つを比べる：無し・資料名と章・LLM の説明', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '質問の種類で、要る説明が変わる',
    layout: LAY, metrics: { say: '質問の種類', ans: '当たり' },
    now: [[0, '結論：入る物が、違う', '3 つの違いは、説明に何が入るかです。無し、題だけ、前後の話まで、の順に増えます。'],
      [B(1), '理由：質問の言葉が、違うから', '店や月を聞く質問は、題が有れば足ります。「何をした効果か」を聞く質問は、前後の話が要ります。'],
      [B(2), '具体例：店と月の質問', `店や月を聞く 5 問です。無しは ${kindHit(0, 0)} 問、資料名と章で ${kindHit(1, 0)} 問、LLM の説明でも ${kindHit(2, 0)} 問でした。`],
      [B(3), '具体例：効果の質問', `工夫の効果を聞く 3 問です。無しも、資料名と章も ${kindHit(1, 1)} 問で、LLM の説明だけが ${kindHit(2, 1)} 問とも当たりました。`],
      [B(4), '具体例：言葉が、有る質問', '「冷蔵庫は、何回止まった？」などの 2 問は、無しでも当たります。質問の言葉が、元の文に有るからです。'],
      [B(5), '結論：だから、外れを分けて見る', '外れた質問を、店や月・効果・そのほかに分けます。どれが多いかで、付ける説明が決まります。']],
    paras: [p('<b>結論：</b>資料名と章、LLM の説明は、どちらか 1 つに決める物ではありません。両方を付けてもかまいません。LLM の説明に店と月が入っていれば、1 つで足ります。', 0),
      p('<b>理由：</b>説明が長いほど良いわけでもありません。長い説明がどのかけらにも付くと、説明どうしが似てしまい、かけらの違いが見えにくくなります。', B(1)),
      p(`<b>具体例：</b>この例では、渡す数を 1 位だけでなく 3 位までに増やしても、無しは ${test(0, 3).hit} 問、資料名と章は ${test(1, 3).hit} 問のままでした。言葉が無いかけらは、数を増やしても上がってきません。`, B(3)),
      p('<b>結論：</b>10 問は、仕組みを見るための小さな例です。自社では、30 問ほどの本物の質問で同じ表を作ります。', B(5))],
    callout: ['間違えやすい所', '「LLM の説明が一番当たるから、いつもそれ」ではありません。店や月の質問が多い会社なら、資料名と章だけで足ります。'],
    changes: [['+', '外れた質問から、付ける説明を選べる']],
    draw: view({ nm: N_CM, rows: { 0: 3, 1: 2, 2: 3, 3: 3, 4: 3, 5: 2 }, hop: { 2: [[0, 1, '質問', '5 問', O]], 3: [[0, 1, '質問', '3 問', O]], 4: [[0, 1, '質問', '2 問', O]] },
      L: [q2('何が、', '違う？'), q2('質問は、何を', '聞いている？'), q2('東店の 4〜6 月の', '売上は？'), q2('新しいレジの', '効果は？'), q2('冷蔵庫は、', '何回止まった？'), q2('どれを', '付ける？')],
      db: (i, k, g) => ({ rows: !i ? F2('説明を', '頭に書く') : i === 5 ? F2('外れを', '分ける') : i === 1 ? F2('質問を', '分ける') : F2('1 位だけ', '見る'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('やり方', '入る物', [['無し', v(0, '無し')], ['資料名と章', v(1, '題')], ['LLM', v(2, '前後の話')]], { hl: k - 1 }), (v, k) => T2('聞く事', '要る物', [['店や月', v(0, '題')], ['効果', v(1, '前後の話')]], { hl: k - 1 }), ...[0, 1, 2].map((m) => (v, k) => T2('やり方', '当たり', K5(m).map(([a, b], j) => [a, v(j, b)]), { hl: k - 1, good: oks(k, ...[0, 1, 2].filter((w) => kindHit(w, m)).map((w) => [w, 1])), bad: oks(k, ...[0, 1, 2].filter((w) => !kindHit(w, m)).map((w) => [w, 1])) })), (v, k) => T2('外れた質問', '付ける物', [['店や月', v(0, '資料名と章')], ['効果', v(1, 'LLM の説明')]], { hl: k - 1 })],
      ab: { 1: [2, '聞く事で、違う', O], 2: [2, '題で、足りる', G], 3: [2, '前後が、要る', O], 4: [2, '無くても、当たる', G], 5: [2, '外れで、選ぶ', C.teal] },
      cl: ['3 つの違い ＝ 説明に、何が入るか', '無し → 題だけ → 前後の話まで', 'いつも LLM が 要る、ではない'],
      why: ['質問が聞く事で、要る言葉が違うから', '店や月は題に、した事の効果は前後の話に有る'],
      eg: [['店や月の 5 問', ['題が、有ればよい', `→ ${kindHit(0, 0)}・${kindHit(1, 0)}・${kindHit(2, 0)} 問`], G], ['効果の 3 問', ['前後の話が、要る', `→ ${kindHit(0, 1)}・${kindHit(1, 1)}・${kindHit(2, 1)} 問`], O], ['言葉が有る 2 問', ['元の文に、言葉が有る', `→ ${kindHit(0, 2)}・${kindHit(1, 2)}・${kindHit(2, 2)} 問`], G]] }) };
  // 6：取り込みの費用
  const pct = Math.round(costMem / costRaw * 100), bars = (title, big) => ({ pic: () => tx(118, 28, title, { a: 'middle', z: 20 }) + `<path d="M12 35H224" stroke="${INKC}" stroke-width="1.3"/>` + Array.from({ length: CO.n }, (x, i) => { const h = big || !i ? 76 : 16; return `<rect x="${16 + i * 21}" y="${130 - h}" width="17" height="${h}" rx="2" fill="${big || !i ? '#a9c8f5' : '#8fd0c6'}" stroke="${INKC}" stroke-width="1.2"/>`; }).join('') });
  const S_CO = { kind: 'mech', short: '費用', title: '取り込みの費用：かけらの数だけ、LLM を呼ぶ', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '取り込みの費用とは、資料をしまう時に かかるお金',
    layout: LAY, metrics: { say: '読ませる量', ans: '費用' },
    now: [[0, '結論：しまう時に、お金がかかる', '取り込みの費用とは、資料をしまう時に かかるお金です。LLM の説明では、かけらの数だけ LLM を呼びます。'],
      [B(1), '理由：元の資料も、毎回読むから', 'LLM は、かけら 1 つごとに、元の資料を全部読み直します。資料が長いほど、読む量が増えます。'],
      [B(2), '具体例：そのまま呼ぶ', `資料は 8,000 トークン（LLM が文を数える小さな単位で、字の数とは別）。10 個に分け、10 回で ${num(costRaw)} を読みます。`],
      [B(3), '具体例：キャッシュを使う', `前に読んだ文を取っておき、次から安く読む仕組みが、キャッシュです。学習とは違います。${num(costMem)} を読む料金で済み、約 ${Math.round(pct / 10)} 割です。`],
      [B(4), '具体例：しまう量も、増える', `説明を付けると、かけらが長くなります。この例では平均 ${R0.len} 字が ${R2.len} 字になり、しまう量も増えます。`],
      [B(5), '結論：だから、先に見積もる', 'かけらの数と 1 回の料金を掛けて、先に見積もります。資料を替えた時は、替えた資料の分だけ作り直します。']],
    paras: [p('<b>結論：</b>費用は 3 つに分かれます。説明を書く LLM の料金、数の並びに直す料金、しまう場所の料金です。質問のたびに掛かる料金とは、分けて考えます。', 0),
      p(`<b>理由：</b>計算のもとは、資料 8,000、かけら 800、頼む文 50 トークンです。1 回に 8,850 を読み、10 回で ${num(costRaw)} です。書く説明の料金（1 つ 100 トークンほど）は、別に足します。`, B(2)),
      p('<b>具体例：</b>2027 年 1 月に見たある公式の案内では、キャッシュに入れる 1 回目は 1.25 倍、2 回目からは 0.1 倍の料金でした。1 回目の 10,000、9 回分の 7,200、かけらと頼む文の 8,500 を足した数です。LLM に資料を学習させる事とは、別です。', B(3)),
      p('<b>結論：</b>2024 年 9 月の報告では、同じ長さの例で、資料 100 万トークンにつき約 1.02 ドルでした。料金は変わるので、使うモデルの今の料金表で計算し直します。', B(5))],
    callout: ['間違えやすい所', '「キャッシュを使えば、いつも安い」ではありません。短い資料には使えない事が有り、しばらく使わないと消えます。同じ資料のかけらは、続けて書かせます。'],
    changes: [['+', '説明を書かせる費用を、かけらの数から見積もれる']],
    draw: view({ nm: N_CO, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 1: [[0, 1, '報告の全部', '報告', U]], 2: [[0, 1, '10 回とも全部', '資料', R]], 3: [[0, 1, '2 回目は安い', '資料', G]] },
      L: [q2('何に、お金が', 'かかる？'), { ...one('元の資料', ['8,000 トークン', 'を、毎回読む']) }, bars('10 回とも、全部', true), bars('2 回目から、安い', false), card(RC, REGI, LLMD), q2('いくら', 'かかる？')],
      db: (i, k, g) => ({ rows: F2('説明を', '頭に書く'), lit: i && i < 4 && g > 0 }),
      T: [(v, k) => T2('かけら', '呼ぶ数', [['10 個', v(0, '10 回')], ['1,000 個', v(1, '1,000 回')]], { hl: k - 1 }), (v, k) => T2('1 回に読む', '量', [['資料', v(0, '8,000')], ['かけら', v(1, '800')]], { hl: k - 1 }), (v, k) => T2('読む量', '計', [['1 回', v(0, '8,850')], ['10 回', v(1, num(costRaw))]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('やり方', '料金の量', [['そのまま', v(0, num(costRaw))], ['キャッシュ', v(1, num(costMem))]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('説明', '平均の長さ', [['無し', v(0, `${R0.len} 字`)], ['LLM', v(1, `${R2.len} 字`)]], { hl: k - 1 }), (v, k) => T2('掛ける物', '例', [['かけら', v(0, '1 万個')], ['1 回の料金', v(1, '料金表')]], { hl: k - 1 })],
      ab: { 0: [2, '数だけ、呼ぶ', O], 1: [2, '毎回、全部', R], 2: [2, '読みすぎ', R], 3: [2, `約 ${Math.round(pct / 10)} 割に`, G], 4: [2, 'しまう量が増える', O], 5: [2, '先に、計算', C.teal] },
      cl: ['取り込みの費用 ＝ 資料をしまう時に、かかるお金', 'かけらの数だけ、LLM を呼ぶ', '質問のたびの 料金ではない'],
      why: ['かけら 1 つごとに、元の資料を全部読み直すから', '資料が長いほど、読む量が増える'],
      eg: [['そのまま', ['10 回とも、資料の全部', [`→ ${num(costRaw)} トークン`, R]], R], ['キャッシュ', ['2 回目から、安く読む', `→ ${num(costMem)} の分だけ`], G], ['しまう量', [`平均 ${R0.len} 字が ${R2.len} 字に`, '→ しまう料金も増える'], O]] }) };

  // 7：限界
  const S_LM = { kind: 'mech', short: '限界', title: '限界：LLM の説明も、間違う事がある', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'LLM の説明は間違う事が有り、元の文と分けて使う',
    layout: LAY, metrics: { say: 'LLM の説明', ans: '起きる事' },
    now: [[0, '結論：説明は、元の文と分ける', '説明は、LLM が書いた物です。正しいとは限らないので、元の文と分けて扱います。'],
      [B(1), '理由：説明で、順が決まるから', '説明が間違うと、そのかけらが、関係の無い質問の上の方に出ます。正しい質問では、出なくなります。'],
      [B(2), '具体例：月を、書き間違えた', `東店の「4〜6 月」を「7〜9 月」と書き間違えました。説明 1 つの間違いで、当たりが ${R2.hit} 問から ${RB.hit} 問に減りました。`],
      [B(3), '具体例：分けて渡す', 'LLM に、説明・資料名・元の文を、印を付けて渡します。店と月は資料名で確かめ、数は元の文から取らせます。'],
      [B(4), '具体例：要らない時も、ある', '報告が東店の 1 つだけなら、「売上は、前年よりどう変わった？」は説明無しで当たります。「前年より」が有る文は 1 つです。'],
      [B(5), '結論：だから、抜き取って読む', '説明を 20 個ほど人が読み、店・月・数を元の報告と比べます。間違いが多ければ、資料名と章だけにします。']],
    paras: [p('<b>結論：</b>説明は、探すための目印です。会社の正しい記録は、元の報告の題と文だけです。元の文だけを見ても、店や月の間違いには気づけません。出所を見せる時は、題も一緒に見せます。', 0),
      p('<b>理由：</b>間違えた例では、7〜9 月の質問で、東店の「3% 増」と「1% 減」の近さが同じになり、どちらか決められなくなりました。正しい答えは「1% 減」です。', B(2)),
      p('<b>具体例：</b>2024 年 9 月の報告には、知識が 20 万トークン（約 500 頁）より少なければ、分けずに全部を渡す手も有る、と書いてありました。キャッシュを使うと、料金も下がります。', B(4)),
      p('<b>結論：</b>説明を書かずに、長い文を読んでから数の並びにする「後から分ける」やり方も、2024 年に論文が出ました。2025 年の比べた論文では、安い代わりに、要る文が落ちやすいという結果でした。', B(5))],
    callout: ['間違えやすい所', '「LLM が書いた説明だから、詳しくて正しい」ではありません。店・月・数のように、取り違えると困る所から確かめます。'],
    changes: [['+', '説明の間違いで何が起きるかと、確かめ方を言える']],
    draw: view({ nm: N_LM, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, 'かけら', '3%', R]], 3: [[0, 1, '説明・資料名・文', '3 つ', U]], 4: [[0, 1, '質問', '前年より', O]] },
      L: [card('東店の 4〜6 月の売上', SALE, LLMD), q2('説明が', '間違うと？'), card('東店の 7〜9 月の売上', SALE, '#f0a79b'), card('東店の 4〜6 月の売上', SALE, LLMD), grid('東店の報告 1 つ', test(0, 1, 1), { n: 1 }), q2('間違いは、', '無い？')],
      db: (i, k, g) => ({ rows: i === 1 ? F2('質問と', '比べる') : F2('1 位だけ', '見る'), lit: (i === 3 || i === 4) && g > 0, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('部分', '正しい？', [['説明', v(0, '確かめる')], ['元の文', v(1, '元の記録')]], { hl: k - 1 }), (v, k) => T2('質問', '起きる事', [['別の質問', v(0, '上に出る')], ['正しい質問', v(1, '出ない')]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('説明', '当たり', [['正しい', v(0, rt(R2))], ['1 つ間違い', v(1, rt(RB))]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('渡す物', '使う所', [['資料名', v(0, '店と月')], ['元の文', v(1, '数と出来事')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('質問', '説明 無し', [['売上の変化', v(0, '当たる')], ['レジの効果', v(1, '外れる')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => T2('見る所', '比べる物', [['店', v(0, '元の報告')], ['月', v(1, '元の報告')], ['数', v(2, '元の報告')]], { hl: k - 1 })],
      ab: { 1: [2, '順が、狂う', R], 2: [2, `${R2.hit - RB.hit} 問、減った`, R], 3: [2, '根拠は、元の報告', G], 4: [2, '似た文が、無い', O], 5: [2, '人が、読む', C.teal] },
      cl: ['LLM の説明 ＝ 探すための目印', '正しい記録は、元の報告の題と文', '説明を 答えの根拠に しない'],
      why: ['説明で、出てくる順が決まるから', '1 つの間違いで、2 つの質問が外れる事もある'],
      eg: [['書き間違い', ['4〜6 月を、7〜9 月に', [`→ ${R2.hit} 問から ${RB.hit} 問に`, R]], R], ['分けて渡す', ['説明・資料名・文に印', '→ 根拠は、元の報告'], G], ['要らない時', ['報告が、1 つだけ', '→ 売上の変化は、当たる'], O]] }) };

  // 8：進め方
  const S_GO = { kind: 'mech', short: '進め方', title: '進め方：安い方から足し、同じ質問で測る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '資料名と章から始め、足りない時だけ LLM を足す',
    layout: LAY, metrics: { say: '足す説明', ans: 'する事' },
    now: [[0, '結論：安い方から、足す', '進め方は、安い順です。はじめに資料名と章、足りない時だけ LLM の説明を足します。'],
      [B(1), '理由：効いた物が、分かるから', '変えるのを 1 つずつにすると、どれが効いたかが分かります。安い方で足りれば、高い方は要りません。'],
      [B(2), '具体例：1 週目は、今を測る', '本物の質問を 30 問ほど集め、正しいかけらに印を付けます。説明の無い今の当たりを、先に測ります。'],
      [B(3), '具体例：2 週目は、資料名と章', '資料名と章を付けて、同じ質問で測ります。外れた質問を、店や月・効果・そのほかに分けます。'],
      [B(4), '具体例：3 週目は、LLM を一部に', '効果の質問が外れたままなら、一部の資料だけ LLM の説明を付けます。当たりと費用を並べます。'],
      [B(5), '結論：だから、3 つの数で決める', '会議では、当たり・費用・説明の間違いの数を並べます。どれか 1 つだけでは決めません。']],
    paras: [p('<b>結論：</b>週の分け方は、進め方の例です。資料の多さと、手伝う人の数に合わせて変えます。順は変えません。', 0),
      p('<b>理由：</b>説明を付けると、数の並びも全部作り直しです。一部の資料で確かめてから広げると、作り直しが減ります。', B(1)),
      p('<b>具体例：</b>LLM に頼む文にも、手を入れられます。「店の名前・月・何をした話かを、必ず入れて」と書くと、抜けが減ります。会社の言葉の一覧を渡す方法も有ります。', B(4)),
      p('<b>結論：</b>社外の LLM に資料を渡すなら、社外へ出してよい資料かを、先に資料の持ち主へ聞きます。', B(5))],
    callout: ['間違えやすい所', '「LLM の説明を入れたから、もう測らなくてよい」ではありません。資料・頼む文・モデルを替えたら、同じ質問で測り直します。'],
    changes: [['+', '3 週の進め方と、会議で並べる 3 つの数を言える']],
    draw: view({ nm: N_GO, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '質問', '30 問', O]], 3: [[0, 1, 'かけら', '3%', U]], 4: [[0, 1, 'かけら', '2 分', U]] },
      L: [q2('どれから', '足す？'), q2('一度に、', '変えない'), q2('社員の', '本物の質問'), card('東店 4〜6 月、売上', SALE, NAMED), card(RC, REGI, LLMD), q2('会議で、', '何を見せる？')],
      db: (i, k, g) => ({ rows: !i || i === 3 ? F2('題を', '写す') : i === 1 ? F2('1 つずつ', '比べる') : i === 5 ? F2('数を', '並べる') : F2('1 位だけ', '見る'), lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('順', '足す物', [['1', v(0, '資料名と章')], ['2', v(1, 'LLM の説明')]], { hl: k - 1 }), (v, k) => T2('良い事', 'わけ', [['効き目', v(0, '分かる')], ['料金', v(1, '少なく済む')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('順', 'する事', [['1', v(0, '質問を集める')], ['2', v(1, '今を測る')]], { hl: k - 1 }), (v, k) => T2('順', 'する事', [['1', v(0, '題を付ける')], ['2', v(1, '外れを分ける')]], { hl: k - 1 }), (v, k) => T2('順', 'する事', [['1', v(0, '一部に付ける')], ['2', v(1, '費用も並べる')]], { hl: k - 1 }), (v, k) => T2('数', '見る事', [['当たり', v(0, '増えた？')], ['費用', v(1, 'いくら？')], ['間違い', v(2, '何個？')]], { hl: k - 1 })],
      ab: { 1: [2, '1 つずつ、変える', G], 2: [2, '先に、今を測る', O], 3: [2, '題から、付ける', G], 4: [2, '一部で、試す', O], 5: [2, '3 つで、決める', C.teal] },
      cl: ['進め方 ＝ 安い方から 1 つずつ足し、同じ質問で測る', '資料名と章 → LLM の説明', '一度に 全部は 変えない'],
      why: ['1 つずつ変えると、どれが効いたかが分かるから', '安い方で足りれば、高い方は要らない'],
      eg: [['1 週目', ['本物の質問を、30 問', '→ 今の当たりを測る'], O], ['2 週目', ['資料名と章を、付ける', '→ 外れを、分ける'], G], ['3 週目', ['一部だけ、LLM の説明', '→ 当たりと費用を並べる'], O]] }) };

  // 9：まとめ
  const MATOME = [['説明を添える', '分けた文の頭に、何の資料のどこの話かを書く'], ['前後のつながり', '切ると、題や前の文に頼った意味が消える'], ['資料名と章の付け足し', '題を写して付ける。まず、これから'], ['文脈を添えた検索 (Contextual Retrieval)', 'LLM が前後を読んで説明を書く'], ['取り込みの費用', 'かけらの数だけ LLM を呼ぶ。先に見積もる'], ['進め方と限界', '安い方から足して測る。根拠は、元の報告']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：かけらに説明を添える 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '題を付け、足りなければ LLM に書かせ、測って決める',
    layout: { job: [168, 440, .78], db: [500, 440, .88], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：説明を添える', '分けた文の頭に、何の資料のどこの話かを、ひとこと書き足します。元の文は変えません。'],
      [B(1), '要点 2：前後のつながり', '切ると、題や前の文に頼った意味が消えます。かけらを 1 つだけ読んで、確かめます。'],
      [B(2), '要点 3：資料名と章の付け足し', '分かっている題を写して付けます。費用がほとんど増えないので、まずこれから始めます。'],
      [B(3), '要点 4：文脈を添えた検索', '文脈を添えた検索 (Contextual Retrieval) は、LLM が前後を読んで書いた説明を付けます。'],
      [B(4), '要点 5：取り込みの費用', 'かけらの数だけ LLM を呼びます。キャッシュを使うと、同じ資料を読む料金を下げられます。'],
      [B(5), '要点 6：進め方と限界', '安い方から 1 つずつ足して測ります。説明は間違う事が有るので、根拠は元の報告の題と文から取ります。']],
    paras: [p('この回で付けた説明は、数の並びにする前の文に足した物です。説明を替えたら、数の並びも作り直します。', 0),
      p(`会議では、無し ${R0.hit} 問、資料名と章 ${R1.hit} 問、LLM の説明 ${R2.hit} 問の表と、費用の見積もりを並べます。次に、自社の質問 30 問で測る計画を出します。`, B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '付ける説明を、当たりと費用で選んで、会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [], pl = { plain: !on2 };
      const A = [CK, GR, GR, GR, AM, TH][i], L = [card(on2 ? '東店の 4〜6 月の売上' : '', SALE, LLMD), grid('説明 無し', R0, pl), grid('資料名と章', R1, { w: 1, ...pl }), grid('LLM の説明', R2, { w: 2, ...pl }), bars(on2 ? '2 回目から、安い' : '10 回とも、全部', !on2), q2('安い方から、', '足す')][i], M = [MA, MS, MS, MS, ML, MS][i], F = i ? F2('1 位だけ', '見る') : F2('説明を', '頭に書く');
      const Z = [['添えた説明', T2('書く事', '例', [['何の資料', v('東店')]], { hl: h0 })], ['無しの当たり', T2('説明', '当たり', [['無し', v(rt(R0))]], { hl: h0, bad: g })], ['題の当たり', T2('説明', '当たり', [['資料名と章', v(rt(R1))]], { hl: h0, good: g })], ['LLM の当たり', T2('説明', '当たり', [['LLM', v(rt(R2))]], { hl: h0, good: g })], ['料金の量', T2('読む量', '料金', [['キャッシュ', v(`約 ${Math.round(pct / 10)} 割`)]], { hl: h0, good: g })], ['並べる数', T2('並べる', '見る事', [['当たりと費用', v('見合う？')]], { hl: h0 })]][i];
      const nn = [A, M, Z[0]], of = [L, { rows: F, lit: on2 }, Z[1]];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: Object.fromEntries(q.map((ob, j) => [ob.id, { ...of[j], term: termOf(ob.id, nn[j]) }])) });
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, nn[j], { dot: COLT[termOf(ob.id, nn[j])] || ob.c, size: 17, op: nameIn() })), s);
      const NT = [['① 説明を添える', ['何の資料の、どこの話か', '元の文は、変えない'], U], ['② 前後のつながり', ['切ると、意味が消える', '1 つだけ、読んでみる'], R], ['③ 資料名と章', ['題を、写して付ける', 'まず、これから'], G], ['④ 文脈を添えた検索', ['LLM が、前後を読んで', '説明を書く'], O], ['⑤ 取り込みの費用', ['かけらの数だけ、呼ぶ', 'キャッシュで、安く読む'], U], ['⑥ 進め方と限界', ['安い方から足し、測る', '根拠は、元の報告'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_WH, S_LK, S_NM, S_CX, S_CM, S_CO, S_LM, S_GO, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const miss = (r) => r.r.filter((x) => !x.ok).map((x) => x.q);
  const res3 = (r) => T2('測る物', '結果', [['当たり', `${r.hit} 問`], ['外れ', `${r.all - r.hit} 問`], ['平均の長さ', `${r.len} 字`]], { good: r.hit === r.all ? [[0, 1]] : [], bad: r.hit < r.all ? [[1, 1]] : [] });

  // ---- 試す：添える説明・報告の数・渡す数を変え、当たり方を比べる ----
  const r1 = (x) => Math.round(x), WN = ['無し', '資料名と章', 'LLM の説明'], NS = [1, 2, 4];
  const at4 = (p) => { const w = r1(p.w), n = NS[r1(p.n)], k = r1(p.k); return { w, n, k, run: test(w, k, n) }; };
  const labWhy = (p) => { const x = miss(at4(p).run); return x.length ? [x[0], x.length > 1 ? `ほかに、${x.length - 1} 問` : 'この 1 問だけ'] : ['外れは、無い', '店・月・効果のどれも、当たった']; };
  const lab = { title: '説明を添えて、「3% 増」だけのかけらの当たり方を比べる', cam: CAM, layout: {},
    intro: '店の報告を分けたかけらに、説明を添えて探します。正しいかけらが、渡す数までに入れば「当たり」です。質問との近さ（似ている度合い）が同じかけらは、正しい物より先に並ぶと数えます。質問は 10 問で、報告を減らすと、その報告の質問だけを使います。報告も説明も、先に用意した例です。',
    params: [{ k: 'w', label: '添える説明', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => WN[r1(x)] }, { k: 'n', label: '報告の数', min: 0, max: 2, step: 1, v: 2, unit: '', show: (x) => `${NS[r1(x)]} つ` }, { k: 'k', label: '渡す数', min: 1, max: 3, step: 1, v: 1, unit: '', show: (x) => `${r1(x)} 位まで` }],
    results(p) { const b = at4(p).run; return [['当たる割合', `${Math.round(b.hit / b.all * 100)}%`, 'ans'], ['当たり', `${b.all} 問中 ${b.hit} 問`], ['かけらの長さ', `平均 ${b.len} 字`]]; },
    preds: [{ q: `初めは「無し・4 つ・1 位まで」で、10 問中 ${R0.hit} 問。「添える説明」だけを資料名と章にすると？`, opts: ['店や月の 5 問が新しく当たり、7 問になる', '全部当たり、10 問になる', '元の文は同じなので、2 問のまま'], ans: 0, why: '題に店と月が有るので、その質問は当たる。効果の 3 問は、題にレジや席の字が無いので外れたまま。', tryit: '「添える説明」を資料名と章にする' },
      { q: '「無し」に戻し、「渡す数」を 3 位までに増やすと？', opts: ['多く渡すので、半分は当たる', '2 問のまま、増えない', '全部当たる'], ans: 1, why: '売上のかけらが 4 つ、同じ近さの点数で並び、どれか決められない。効果の質問は、言葉が 1 つも合わない。数を増やしても直らない。', tryit: '「添える説明」を無し、「渡す数」を 3 位までにする' }],
    draw: inked((p) => { const b = at4(p), y = 440, full = b.run.hit === b.run.all;
      return lk(290, 368, 464) + lk(632, 700, 464) + thing('job', 180, y, .84, { ...grid(b.w ? WN[b.w] : '説明 無し', b.run, { w: b.w, n: b.n }), term: 'grid' }) + thing('db', 500, y, .94, { rows: b.k > 1 ? F2(`${b.k} 位まで`, '見る') : F2('1 位だけ', '見る'), lit: full, warn: !full, term: 'seek' }) + thing('res', 820, y, .84, res3(b.run)) +
        namer('job', 180, 550, GR) + namer('db', 500, 550, MS) + namer('res', 820, 550, '測った結果') +
        note(20, 40, 440, '添える説明', [WN[b.w], `当たり：${b.run.all} 問中、${b.run.hit} 問`], full ? G : R) + note(480, 40, 500, full ? '全部、当たった' : '外れた質問', labWhy(p), full ? G : R); }) };

  // ---- やってみる：今を測り、安い方から説明を足し、LLM の書き間違いを直し、費用を見積もって選ぶ（この頁の中だけの模擬）。最後に、提案が残る ----
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店をまとめる課長', req: '報告を探す仕組みに「東店の売上は？」と聞くと、別の店の数字が出る。同じ 10 の質問で、説明の添え方を比べて、どれにするかを、当たりと費用で 1 枚にしてほしい。工夫の効果も聞きたい。',
    cards: ['ask 売上', 'ask レジ', 'test', 'add 資料名', 'add LLM', 'read', 'fix 4〜6月', 'fix 7〜9月', 'cost そのまま', 'cost キャッシュ', 'pick 無し', 'pick 資料名', 'pick LLM', 'sheet', 'list', 'reset'], refs: [],
    tasks: [{ t: 'どの店の数字が出るかを予想してから、2 つ聞いて、今の当たりを測る（ask 売上、ask レジ、test）', ok: (s) => !!(s.f.a && s.f.b && s.f.t0) }, { t: '何問に増えるかを予想してから、資料名と章を付けて測る（add 資料名）', ok: (s) => !!s.f.t1 }, { t: '全部当たるかを予想してから、LLM の説明で測り、間違いを直す（add LLM、read、fix）', ok: (s) => !!(s.f.t2 && s.f.fix) }, { t: '何割に減るかを予想してから、費用を 2 通りで見積もる（cost そのまま、cost キャッシュ）', ok: (s) => !!(s.f.c0 && s.f.c1) }, { t: 'どれがよいかを予想してから、選んで、提案を紙にする（pick、sheet）', ok: (s) => !!(s.f.pick && s.f.sheet) }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物の資料も LLM も使わない。まず ask 売上', k: 'd' }], hist: [], f: {}, v: '' }),
    metrics: (s) => ({ say: '説明', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.v === 't0' ? rt(R0) : s.v === 't1' ? rt(R1) : s.v === 't2' ? rt(RB) : s.v === 'fix' ? rt(R2) : s.v === 'read' ? '間違い' : s.v === 'c0' || s.v === 'c1' ? '費用' : s.v ? '決まらない' : '測る前') : '測る前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、]+/g, ' ').replace(/[~～]/g, '〜').replace(/6 月/, '6月').replace(/9 月/, '9月').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const todo = () => (!f.a ? 'ask 売上 で、東店の売上を聞く' : !f.b ? 'ask レジ で、工夫の効果を聞く' : !f.t0 ? 'test で、10 問を測る' : !f.t1 ? 'add 資料名 で、資料名と章を付けて測る' : !f.t2 ? 'add LLM で、LLM の説明を付けて測る' : !f.read ? 'read で、LLM の説明を元の報告と比べる' : !f.fix ? 'fix で、間違えた月を正しい月に直す' : !f.c0 ? 'cost そのまま で、費用を見積もる' : !f.c1 ? 'cost キャッシュ で、キャッシュを使った時を見積もる' : !f.pick ? 'pick で、1 つ選ぶ（無し・資料名・LLM）' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      const meas = (v, name, r, why) => { f[v] = true; s.v = v; const x = miss(r); return next(o(`${name}：かけら ${r.n} 個・平均 ${r.len} 字`, 'h'), o(`当たり：10 問中 ${r.hit} 問`, r.hit > 9 ? 'h' : 'e'), ...x.slice(0, 3).map((q) => o(`外れ：${q}`)), ...(x.length > 3 ? [o(`ほかに、${x.length - 3} 問`)] : []), o(`わけ：${why}`), step()); };
      if (c === 'list') { const d = [['t0', '無し', R0], ['t1', '資料名と章', R1], ['t2', 'LLM の説明（直す前）', RB], ['fix', 'LLM の説明（直した後）', R2]].filter(([k]) => f[k]); return next(o('測った結果', 'h'), ...(d.length ? d.map(([, w, r]) => o(`${w}：${r.hit} 問・平均 ${r.len} 字`)) : [o('まだ、測っていない')]), step()); }
      if (c === 'ask 売上') { f.a = true; s.v = 'a'; return next(o(`質問：${QS[0][0]}`, 'h'), ...rank(build(0), QS[0][0]).slice(0, 4).map((x) => o(`近さ ${x.n.toFixed(2)}　${x.t}`)), o('4 つとも、近さが同じで、どの店か決められない', 'e'), step()); }
      if (c === 'ask レジ') { if (!f.a) return early(); f.b = true; s.v = 'b'; const g = REGI_T(), L = rank(build(0), QS[4][0]); return next(o(`質問：${QS[4][0]}`, 'h'), o(`1 位　近さ ${L[0].n.toFixed(2)}　${L[0].t}`), o(`答えのかけら　近さ ${L.find((x) => x.t === g).n.toFixed(2)}　${g}`), o('1 位は「入れた」だけで、効果が無い。答えの方には、レジの字が無い', 'e'), step()); }
      if (/^ask/.test(c)) return next(o('例：ask 売上。売上・レジ のどちらか', 'd'));
      if (c === 'test') { if (!f.a || !f.b) return early(); return meas('t0', '説明 無し', R0, '店・月・した事が、かけらに書いていない'); }
      if (c === 'add 資料名') { if (!f.t0) return early(); return meas('t1', '資料名と章', R1, '店と月は題に有る。「レジ」「席」「電話」は、題に無い'); }
      if (c === 'add LLM') { if (!f.t1) return early(); if (f.fix) return meas('fix', 'LLM の説明（直した後）', R2, '前後の話まで、説明に入った'); return meas('t2', 'LLM の説明', RB, '効果の質問は当たった。売上の 2 問が外れたのは、変だ'); }
      if (/^add/.test(c)) return next(o('例：add 資料名。資料名・LLM のどちらか', 'd'));
      if (c === 'read') { if (!f.t2) return early(); f.read = true; s.v = 'read'; return next(o('LLM の説明を、元の報告と比べる', 'h'), o(`説明：${BAD}`, 'e'), o(`元の文：${DOCS[0][2][0][1]}`), o('元の報告の題：東店 4〜6 月の報告'), o('説明の月が、題と違う', 'e'), step()); }
      m = /^fix (4〜6月|7〜9月)$/.exec(c);
      if (m) { if (!f.read) return early(); if (m[1] === '7〜9月') return wrong('今の説明と同じ月', '元の報告の題は、東店 4〜6 月の報告', 'read で、題の月を見る'); f.fix = true; s.v = 'fix'; return next(o('正しい：東店の 4〜6 月の売上。', 'h'), o('理由：元の報告の題と同じ月になった'), o(`測り直し：10 問中 ${RB.hit} 問 → ${R2.hit} 問`, 'h'), step()); }
      if (/^fix/.test(c)) return next(o('例：fix 4〜6月。元の報告の題を見て決める', 'd'));
      m = /^cost (そのまま|キャッシュ)$/.exec(c);
      if (m) { if (!f.fix) return early(); if (m[1] === 'そのまま') { f.c0 = true; s.v = 'c0'; return next(o('10 個のかけらに、資料の全部を 10 回読ませる', 'h'), o(`1 回：資料 ${num(CO.doc)} ＋ かけら ${CO.ch} ＋ 頼む文 ${CO.ask} ＝ ${num(CO.doc + CO.ch + CO.ask)}`), o(`10 回：${num(costRaw)} トークン`, 'e'), step()); }
        if (!f.c0) return early(); f.c1 = true; s.v = 'c1'; return next(o('キャッシュを使い、2 回目から資料を安く読む', 'h'), o(`1 回目の資料：${num(CO.doc)} × 1.25 ＝ ${num(CO.doc * 1.25)}`), o(`残り 9 回の資料：${num(CO.doc)} × 0.1 × 9 ＝ ${num(CO.doc * .9)}`), o(`かけらと頼む文：${CO.ch + CO.ask} × 10 ＝ ${num((CO.ch + CO.ask) * 10)}`), o(`合わせて ${num(costMem)} トークン分の料金（そのままの約 ${Math.round(pct / 10)} 割）`, 'h'), o('# 倍率は、ある公式の料金表の例（2027 年 1 月）。書く説明の料金は、別に足す', 'd'), step()); }
      if (/^cost/.test(c)) return next(o('例：cost そのまま。そのまま・キャッシュ のどちらか', 'd'));
      m = /^pick (無し|資料名|LLM)$/.exec(c);
      if (m) { if (!f.c0 || !f.c1) return early();
        if (m[1] === '無し') return wrong(`10 問中 ${R0.hit} 問しか当たらない`, '店の名前も月も無いので、別の店の数字を答えてしまう', 'list で、当たりを並べて見る');
        if (m[1] === '資料名') return wrong('工夫の効果の 3 問が、外れたまま', '課長は、工夫の効果も聞きたいと言っている。店と月の質問だけなら、これで足りた', '頼まれた質問が当たる物を選ぶ');
        f.pick = true; s.v = 'fix'; return next(o('正しい：LLM の説明', 'h'), o(`理由：頼まれた「工夫の効果」も当たり、10 問中 ${R2.hit} 問。費用は、キャッシュを使えば約 ${Math.round(pct / 10)} 割。説明は、人が抜き取って確かめる`), step()); }
      if (/^pick/.test(c)) return next(o('例：pick 資料名。無し・資料名・LLM のどれか', 'd'));
      if (c === 'sheet') { if (!f.pick) return early(); f.sheet = true; s.v = 'fix';
        return next(o('報告のかけらに、説明を添える提案（会議に出す形）', 'h'), o(`結論：かけらの頭に、LLM の説明を付けます。10 問の当たりが、${R0.hit} 問から ${R2.hit} 問になりました`), o('1. わけ', 'h'), o('今は「前年より 3% 増えました。」だけを探していて、どの店の、いつの話かが無い'), o('2. 比べた結果（当たり）', 'h'), o(`無し ${R0.hit} 問、資料名と章 ${R1.hit} 問、LLM の説明 ${R2.hit} 問`), o('資料名と章だけでは、工夫の効果の 3 問が外れた'), o('3. 費用', 'h'), o(`資料 8,000 トークンを 10 個に分けた時、読む料金は ${num(costRaw)} トークン分。キャッシュ（前に読んだ文を、次から安く読む仕組み）を使うと ${num(costMem)} 分`), o('4. 確かめ方', 'h'), o(`LLM は 1 つ、月を書き間違えた（当たりが ${RB.hit} 問に減った）。店・月・数を、人が抜き取って元と比べる`), o('5. 進め方', 'h'), o('まず 1 つの店の報告に付け、社員の質問 30 問で測る。良ければ、ほかの店へ広げる'), o('6. 残る心配', 'h'), o('社外の LLM に報告を渡してよいかを、持ち主に聞く。答えの根拠は、説明でなく、元の報告の題と文から取る'), o('# 報告・質問・説明は例。自社の資料と料金表に替える', 'd'), o('結果：付ける説明を、当たりと費用で説明できる', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, v: '' }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('ask 質問 ／ test ／ add 説明 ／ read ／ fix 月 ／ cost やり方 ／ pick 説明 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは ask・test・add・read・fix・cost・pick・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f, v = s.v, run = { t0: R0, t1: R1, t2: RB, fix: R2 }[v], w = { t1: 1, t2: 2, fix: 2 }[v] || 0, co = v === 'c0' || v === 'c1', full = run && run.hit > 9;
      const A = co ? [AM, v === 'c0' ? bars('10 回とも、全部', true) : bars('2 回目から、安い', false)] : v === 'read' ? [CK, card('東店の 7〜9 月の売上', SALE, '#f0a79b')] : v === 'a' ? [CK, card('', SALE)] : v === 'b' ? [CK, card('', REGI)] : [GR, grid(['説明 無し', '資料名と章', 'LLM の説明'][w], run || R0, { w, plain: !run })];
      const Z = co ? ['料金の量', T2('やり方', '料金の量', [['そのまま', num(costRaw)], ['キャッシュ', v === 'c1' ? num(costMem) : '？']], { good: v === 'c1' ? [[1, 1]] : [], bad: v === 'c0' ? [[0, 1]] : [] })] : v === 'read' ? ['比べた月', T2('物', '月', [['説明', '7〜9 月'], ['元の題', '4〜6 月']], { bad: [[0, 1]], good: [[1, 1]] })] : v === 'a' ? ['同じ近さの数', T2('同じ近さ', '店', [['4 つ', '不明']], { bad: [[0, 1]] })] : v === 'b' ? ['無い言葉', T2('質問の言葉', 'かけらに', [['新しいレジ', '無い']], { bad: [[0, 1]] })] : ['測った結果', run ? res3(run) : T2('測る物', '結果', [['当たり', '？'], ['外れ', '？']])];
      const M = co ? ML : v === 'read' ? TH : MS, done = [['t0', R0], ['t1', R1], ['t2', RB], ['fix', R2]].filter(([k]) => f[k]);
      return lk(226, 270, 424) + lk(530, 566, 424) + thing('job', 124, 400, .8, { ...A[1], term: termOf('job', A[0]) }) + thing('db', 400, 400, .86, { rows: v === 'read' ? F2('元の報告と', '比べる') : F2('1 位だけ', '見る'), lit: full || v === 'c1', warn: !!v && !full && v !== 'c1', term: co ? 'llm' : 'seek' }) + thing('res', 674, 400, .8, Z[1]) +
        namer('job', 124, 482, A[0]) + namer('db', 400, 482, co ? ML : MS) + namer('res', 674, 482, Z[0]) +
        note(24, 40, 772, `添えた説明：${run ? WN[w] + (v === 't2' ? '（直す前）' : '') : co || v === 'read' ? 'LLM の説明' : '無し'}`, [run ? `当たり：10 問中 ${run.hit} 問　長さ：平均 ${run.len} 字` : co ? '説明を書かせる時に、LLM が読む量' : v === 'read' ? '説明の月が、元の報告と違う' : v ? '正しいかけらが、1 位に決まらない' : 'まだ、測っていない'], full || v === 'c1' ? G : v ? R : C.gray) +
        note(20, 506, 780, '測った説明', [done.length ? `${done.length} 通り　一番多い当たり：${Math.max(...done.map(([, x]) => x.hit))} 問` : 'まだ、無い'], f.pick ? G : C.gray); }) };
  const REGI_T = () => DOCS[0][2][2][1];

  const quiz = [{ k: 'order', q: '報告を探す仕組みを直す。この回の進め方の順に並べる', items: ['本物の質問と正しいかけらを集め、今の当たりを測る', '集めた質問のまま、資料名と章を付けて測る', '付けても外れた質問を分け、効果の質問が残るかを見る', '残った時だけ、一部の資料に LLM の説明を付け、費用と並べる'], shuffled: ['付けても外れた質問を分け、効果の質問が残るかを見る', '本物の質問と正しいかけらを集め、今の当たりを測る', '残った時だけ、一部の資料に LLM の説明を付け、費用と並べる', '集めた質問のまま、資料名と章を付けて測る'], why: '今を測る → 安い方を足す → 外れを分ける → 足りない時だけ LLM。1 つずつ変えると、効いた物が分かる。' },
    { k: 'pick', q: '「前年より 3% 増えました。」だけのかけらが、見つけにくいわけは？', opts: ['数字が、小さいから', '文が、短すぎて壊れているから', 'どの店の、いつの、何の話かが、かけらに無いから'], ans: 2, why: '質問の「東店」「売上」という言葉が、かけらに 1 つも無い。題は、切ると見えなくなる。' },
    { k: 'pick', q: '「前後のつながり」が切れているかけらは、どれ？', opts: ['「これで、1 日に 40 人増えました。」', '「東店は、8 月に朝 7 時から開けた。」', '「東店の冷蔵庫は、7〜9 月に 2 回止まりました。」'], ans: 0, why: '「これで」が何を指すかは、前の文に有る。かけらだけでは、何をした効果かが分からない。' },
    { k: 'pick', q: '「資料名と章の付け足し」の説明で、正しい物は？', opts: ['LLM が、かけらごとに新しい文を書く', '分かっている題を、全部のかけらの頭に写して付ける', '題の無いかけらを、消す'], ans: 1, why: '取り込みで残した題を写すだけなので、LLM に書かせる料金はかからない。' },
    { k: 'pick', q: '資料名と章を付けても「新しいレジの効果は？」が外れた。わけは？', opts: ['題にも、そのかけらにも「レジ」が無いから', '題を付けると、近さの計算が止まるから', '質問が、短すぎるから'], ans: 0, why: '章の名前は「店の工夫」。「レジ」は、前の文にだけ有る。' },
    { k: 'pick', q: '「文脈を添えた検索 (Contextual Retrieval)」で、LLM に渡す物は？', opts: ['かけら 1 つだけ', '質問と、かけらの全部', '元の資料の全部と、かけら 1 つ'], ans: 2, why: '元の資料を読むから、前後の話を入れた説明を、かけらごとに書ける。' },
    { k: 'pick', q: 'LLM が説明を書くのは、いつ？', opts: ['質問が来るたび', '資料を取り込む時の、1 回', '答えを作った後'], ans: 1, why: 'しまう前に書いておく。だから、質問の時の待ち時間は、ほとんど増えない。' },
    { k: 'pick', q: '店や月を聞く質問だけが外れていた。はじめに付ける物は？', opts: ['資料名と章', 'LLM の説明', '何も付けず、渡す数を増やす'], ans: 0, why: '店と月は題に有る。安い方で足りるので、そこから始める。' },
    { k: 'pick', q: '「取り込みの費用」が大きくなるのは、どんな時？', opts: ['質問が、長い時', '答えが、短い時', '資料が長く、かけらの数が多い時'], ans: 2, why: 'かけらの数だけ LLM を呼び、そのたびに元の資料を全部読む。' },
    { k: 'pick', q: 'かけらごとに別の説明を書かせたまま、読む料金を下げる方法は？', opts: ['かけらを、もっと細かく分ける', 'キャッシュを使い、同じ資料のかけらを続けて書かせる', 'かけらごとに、資料を 2 回ずつ読ませる'], ans: 1, why: '2 回目から、資料を読む料金が下がる。細かく分けると呼ぶ数が、2 回ずつ読ませると読む量が、増えてしまう。' },
    { k: 'pick', q: 'LLM の説明が「7〜9 月」、元の題は「4〜6 月」だった。どうする？', opts: ['説明の方を、正しいとする', '元の題と同じ月に直し、同じ質問で測り直す', '元の題を、説明に合わせて直す'], ans: 1, why: '正しい記録は、元の資料。説明は、探すための目印。' },
    { k: 'pick', q: 'LLM に答えさせる時、かけらの渡し方は？', opts: ['説明だけを渡す', '説明と元の文を、つなげて 1 つの文にする', '説明・資料名・元の文に印を付け、根拠は資料名と元の文から取らせる'], ans: 2, why: '説明は LLM が書いた物で、間違う事がある。店と月は資料名で、数は元の文で確かめさせる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「かけらに説明を添える」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['報告を探す仕組みは、分けた文の頭に、店と月と何の話かを書き足しましょう', 'なぜなら、分けた文には店の名前が無く、どの店の数字かを決められないからです', `例えば、同じ 10 の質問で比べると、説明無しは ${R0.hit} 問、資料名と章で ${R1.hit} 問、LLM の説明で ${R2.hit} 問が当たりました`, 'だから、まず資料名と章を全部に付け、効果の質問が残る資料にだけ、LLM の説明を足します'], shuffled: ['なぜなら、分けた文には店の名前が無く、どの店の数字かを決められないからです', 'だから、まず資料名と章を全部に付け、効果の質問が残る資料にだけ、LLM の説明を足します', '報告を探す仕組みは、分けた文の頭に、店と月と何の話かを書き足しましょう', `例えば、同じ 10 の質問で比べると、説明無しは ${R0.hit} 問、資料名と章で ${R1.hit} 問、LLM の説明で ${R2.hit} 問が当たりました`], why: '結論を先に言い、わけ、比べた数、次にする事の順に話す。最後は、安い方から始める提案で終える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「LLM に全部読ませると、高いのではないか」。一番よい答えは？', opts: ['かけらの数と料金表で見積もれます。前に読んだ文を次から安く読む仕組み（キャッシュ）を使うと、この回の例では約 3 割です。まず資料名と章だけで足りるかを測ります', 'LLM の料金は安いので、気にしなくて大丈夫です', '高いので、説明を添えるのは、やめた方がよいです'], ans: 0, why: '見積もり方、下げ方、安い方から始める順、の 3 つで答える。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「LLM が書いた説明が間違っていたら、どうなるのか」。一番よい答えは？', opts: ['LLM は元の報告を読むので、間違えません', '間違えると、正しい質問で出なくなります。人が抜き取って元と比べ、答えの根拠は元の報告の題と文から取ります', '間違えても、探す順には関係しません'], ans: 1, why: '起きる事を隠さず言い、確かめ方と、根拠を元の報告に置く事を答える。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「重なりを増やせば、説明は要らないのでは」。一番よい答えは？', opts: ['はい。重なりを増やせば、説明は要りません', '重なりと説明は、全く同じ物です', '重なりで残るのは、切れ目の近くの文だけです。ずっと上に有る店の名前や月は届かないので、題を付けます'], ans: 2, why: '重なりは、となりの文のため。題や、離れた所の話は、説明で補う。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 道具の字, その名前, 右の表]
  const yes = (h1, h2, x, w, a, bad) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [] });
  const TOP1 = F2('1 位だけ', '見る'), CMPQ = F2('質問と', '比べる'), COPY = F2('題を', '写す');
  const Q_FIG = [(a) => [8, q2('別の店の数字が', '出てしまう'), TH, F2('1 つずつ', '比べる'), MS, one('足す順は', [a ? '安い方から' : '？'])], (a) => [1, card('', SALE), CK, CMPQ, MS, yes('質問の言葉', 'かけらに', '東店・売上', '無い', a, true)],
    (a) => [2, q2('どれが、前に', '頼っている？'), TH, F2('前の文を', '探す'), MS, yes('頼る言葉', '例', '前の文', '「これで」', a)], (a) => [3, a ? card('東店 4〜6 月、売上', SALE, NAMED) : card('', SALE), CK, COPY, MA, yes('付ける物', '書く人', '題', '道具が写す', a)],
    (a) => [3, card('東店 4〜6 月、工夫', REGI, NAMED), CK, CMPQ, MS, yes('題とかけら', 'レジの字', '両方', '無い', a, true)], (a) => [4, card(a ? RC : '', REGI, LLMD), CK, TOP1, ML, one('LLM に渡す', [a ? '資料の全部' : '？', a ? 'かけら 1 つ' : '？'])],
    (a) => [4, q2('説明は、', 'いつ書く？'), TH, TOP1, ML, yes('書く時', '回数', a ? '取り込み' : '？', '1 回', a)], (a) => [5, q2('東店の 4〜6 月の', '売上は？'), QT, CMPQ, MS, yes('外れた質問', '付ける物', '店や月', '資料名と章', a)],
    (a) => [6, bars('10 回とも、全部', true), AM, TOP1, ML, yes('増える元', '例', a ? '呼ぶ数' : '？', 'かけらの数', a, true)], (a) => [6, a ? bars('2 回目から、安い', false) : bars('10 回とも、全部', true), AM, TOP1, ML, yes('やり方', '料金', a ? 'キャッシュ' : '？', `約 ${Math.round(pct / 10)} 割`, a)],
    (a) => [7, card(a ? '東店の 4〜6 月の売上' : '東店の 7〜9 月の売上', SALE, a ? LLMD : '#f0a79b'), CK, CMPQ, MS, yes('正しい記録', '直す物', a ? '元の題' : '？', '説明', a)], (a) => [7, card('東店の 4〜6 月の売上', SALE, LLMD), CK, TOP1, ML, yes('渡す物', '使う所', '題と元の文', '根拠', a)],
    () => [8, grid('LLM の説明', R2, { w: 2, plain: true }), GR, TOP1, MS, T2('説明', '当たり', [['無し', rt(R0)], ['資料名と章', rt(R1)], ['LLM', rt(R2)]])], () => [6, q2('高いのでは', 'ないか？'), TH, TOP1, ML, one('答え方は', ['？'])],
    () => [7, q2('間違っていたら、', 'どうなる？'), TH, CMPQ, MS, one('答え方は', ['？'])], () => [3, q2('重なりで、', '足りる？'), TH, COPY, MA, one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans2, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans2);
    return lk(290, 368, 434) + lk(632, 700, 434) + thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('db', 500, 410, .94, { rows: m, lit: !!ans2, term: termOf('db', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('db', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '説明を添える', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ctx: { t: '説明を添える', m: ['説明を添える'], d: '分けた文の頭に、何の資料のどこの話かを、ひとこと書き足す事。' },
    chunk: { t: 'かけら', m: ['かけら'], d: '資料を、探しやすい長さに分けた部分。図の上の帯が添えた説明で、下が元の文。' },
    link: { t: '前後のつながり', m: ['つながり'], d: '文が、前の文や題に頼って意味を持つ事。切ると消える。' },
    title: { t: '資料名と章の付け足し', m: ['題は'], d: '資料の名前と章の名前を、全部の分けた文の頭に写して付ける事。' },
    cr: { t: '文脈を添えた検索 (Contextual Retrieval)', m: ['文脈'], d: 'LLM に前後を読ませて説明を書かせ、分けた文に付けて探すやり方。' },
    fee: { t: '取り込みの費用', m: ['費用は'], d: '資料をしまう時に 1 度かかるお金。質問のたびにかかる料金とは別。' },
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文を、意味がどのくらい似ているかを比べられる、数の並びに直す事。' },
    nearw: { t: '近さ', m: ['近さ'], d: '質問と文が、どのくらい似ているかを表す数。大きいほど、似ている。' },
    tok: { t: 'トークン', m: ['トークン'], d: 'LLM が文を数える時の、単語や字の小さな単位。' },
    metad: { t: '札', m: ['札'], d: '分けた文に付けておく、出所・日付などの情報。絞り込みに使う。' },
    mem: { t: 'キャッシュ', m: ['キャッシュ'], d: '前に読んだ長い文を少しの間取っておき、次から安く読む仕組み。モデルに学習させる事とは違う。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    grid: { t: 'かけらの表', m: [], d: '横の 1 行が 1 つの報告で、左から売上・工夫・効果・困った事の文。丸は答えの場所で、緑が当たり、赤が外れ。' },
    doc: { t: '元の報告', m: [], d: '分ける前の、店の報告。題・章の名前・文が、上から順に有る。' },
    amt: { t: '読む量', m: [], d: 'LLM が 1 回ごとに読む量の図。棒 1 本が 1 回。' },
    addt: { t: '添える道具', m: [], d: '分けた文の頭に、説明を書き足す道具。' },
    seek: { t: '探す道具', m: [], d: '質問に一番近い文を探して、LLM に渡す道具。' },
    text: { t: '質問の文', m: [], d: '社員が打った質問。' },
    ask: { t: '調べる物', m: [], d: 'その場面で、比べたり、渡したりする物。' },
    cmp: { t: '比べ方', m: [], d: '2 つのやり方を、どう比べるか。' },
    person: { t: '決める人', m: [], d: '付ける説明や、使ってよいかを決める人。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。当たった数、料金、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で見ている、資料や説明。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る資料・質問・説明。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-194', tab: '添える', color: C.orange,
    kick: 'AI・機械学習 ・ 第 123 回 ／ 全 251 回', title: 'かけらに前後の説明を添える',
    goal: '「3% 増」だけのかけらに説明を添え、当たりと費用を比べて提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['資料・質問', C.blue], ['添える・探す道具', C.orange], ['当たり・良い', C.green], ['人が決める事', C.teal], ['外れ・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { DOCS, QS, RUN, RB, BAD, build, rank, place, test, kindHit, costRaw, costMem, at4, labWhy, NM, termOf, TERM_OF }, // 頁の中の計算（ai-194.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '切ると消える店・月・前の話を、頭に書き足す。資料名と章から始め、足りない時だけ LLM に書かせ、当たりと費用で決める' });
})();
