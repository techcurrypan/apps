// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-038：見本から学んで振り分ける（全 8 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：機械学習品質マネジメントガイドライン 第 4 版（産業技術総合研究所、2023-12-12。4.2.0 版 2024-04-04）ほか。URL と確かめた日は docs/content-sources.md 第 7 章。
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

  // ---- 頁の中の計算：手がかりの字を数え、点数を足す（乱数なし。ai-038.test.ts が確かめる） ----
  const WORDS = ['返品', '届', 'サイズ'], TEAMS = ['返品係', '配送係']; // 手がかりの字・係
  const SAMPLES = [['返品したい', 0], ['いつ届く？', 1], ['サイズが小さい', 0], ['まだ届かない', 1]]; // 見本：[文, 正解の係]
  const ADD_R = [['届いたので返品したい', 0], ['昨日届いた靴の返品', 0], ['届いたが返品します', 0]], ADD_D = [['届く日を知りたい', 1], ['届け先を変えたい', 1]];
  const TESTS = [['明日届く？', 1], ['返品の方法は？', 0], ['サイズを替えたい', 0], ['届いた靴を返品したい', 0]]; // 確かめる問い：見本には入れない
  const feat = (x) => WORDS.map((w) => (x.includes(w) ? 1 : 0));
  const train = (list) => { const t = WORDS.map(() => [0, 0]); for (const [x, a] of list) feat(x).forEach((v, i) => { t[i][a] += v; }); return t; };
  const score = (t, x) => { const f = feat(x); return [0, 1].map((k) => f.reduce((a, v, i) => a + v * t[i][k], 0)); };
  const pick = (t, x) => { const [a, b] = score(t, x); return a > b ? 0 : b > a ? 1 : -1; }; // -1：同じ点なので決められない
  const T0 = WORDS.map(() => [0, 0]), T1 = train(SAMPLES), T2 = train([...SAMPLES, ...ADD_R]), T3 = train([...SAMPLES, ...ADD_R, ...ADD_D]);
  const check = (t) => TESTS.map(([x, a]) => pick(t, x) === a), hits = (t) => check(t).filter(Boolean).length;
  const NEW = TESTS[0][0], HARD = TESTS[3][0];

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    person: { k: 'person', c: C.teal, term: 'person' },
    samples: { k: 'samples', c: C.blue, term: 'sample' },
    mail: { k: 'mail', c: C.blue, term: 'mail' },
    feat: { k: 'feat', c: C.orange, term: 'feature' },
    table: { k: 'table', c: C.orange, term: 'table' },
    rule: { k: 'rule', c: C.teal, term: 'rule' },
    head: { k: 'head', c: C.orange, term: 'model' },
    sheet: { k: 'sheet', c: C.gray, term: 'regress' },
    desk: { k: 'desk', c: C.green, term: 'resv' },
    truck: { k: 'truck', c: C.green, term: 'deli' }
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
  // 係の印（24 × 24）：返品係は戻る矢印、配送係はトラック
  const mark = (k, x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})" fill="none" stroke="${INKC}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${k === 0 ? '<path d="M21 20V13Q21 7 14 7H4M10 1L3 7L10 13"/>' : '<path d="M1 4H14V17H1ZM14 9H19L23 13V17H14Z" fill="#fffdf8"/><circle cx="6" cy="19" r="2.6" fill="#fffdf8"/><circle cx="18" cy="19" r="2.6" fill="#fffdf8"/>'}</g>`;
  // メール：立てた封筒
  function drawMail(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); // o.slip：封筒の後ろに立つ、注文の紙（0〜1）
    return base(ob, 150, 110, o) + rprism(rrectPts(-58, -20, 116, 40, 10), 0, 8, C.gray, { topPct: 12 }, L) + (o.slip > .02 ? `<g style="opacity:${o.slip.toFixed(3)}">${rprism(rrectPts(-24, -17, 72, 6, 2), 8, 112, C.blue, { topPct: 30, shadow: false }, L)}${onFront(L, -24, -11, 120, s, `<rect x="3" y="3" width="66" height="106" rx="3" fill="#fffdf8" ${SK}/><text x="36" y="25" text-anchor="middle" style="font-size:${(17.2 / s).toFixed(2)}px;font-weight:800;fill:${INKC}">注文</text>`)}</g>` : '') + rprism(rrectPts(-54, -6, 108, 12, 4), 8, 78, C.blue, { topPct: 30, shadow: false }, L) +
      onFront(L, -54, 6, 86, s, `<rect x="4" y="4" width="100" height="70" rx="4" fill="#fffdf8" ${SK}/><path d="M5 6L54 44L103 6M5 73L40 34M103 73L68 34" fill="none" ${SK}/>`); }
  // 見本：正解の印が付いたメール。o.n：台にある枚数、o.st：印が付いた枚数、o.list：[文, 係] の並び
  function drawSamples(ob, o = {}) { // o.up：足した返品の見本（5〜7 件目）が上がる量
    const { x, y, s } = ob; const L = localProj(x, y, s); const list = o.list || SAMPLES, n = o.n ?? list.length, st = o.st ?? n; let g = base(ob, 170, 140, o) + rprism(rrectPts(-74, -58, 148, 116, 14), 0, 8, C.gray, { topPct: 8 }, L);
    const rows = list.length > 4 ? 3 : 2;
    list.slice(0, n).forEach(([, a], i) => { const cx = [-68, -20, 28][i % rows], cy = -40 + Math.floor(i / rows) * (list.length > 4 ? 36 : 52), w = rows === 3 ? 42 : 58, px = rows === 3 ? cx : -66 + (i % 2) * 72; const z = 8 + (i > 3 && i < 7 ? o.up || 0 : 0); g += rprism(rrectPts(px, cy - 3, w, 6, 2), z, 52, C.blue, { topPct: 24, shadow: false }, L) + onFront(L, px, cy + 3, z + 52, s, `<rect x="2.5" y="2.5" width="${w - 5}" height="47" rx="2" fill="#fffdf8"/>` + (i < st ? mark(a, w / 2 - 15, 12, 1.25) : `<path d="M8 16h${w - 18}M8 27h${w - 18}M8 38h${w - 30}" stroke="${C.blue}" stroke-width="3"/>`)); });
    return g; }
  // 立てた板：字の表。w・h：板の大きさ、rows：板に貼る絵
  function drawBoard(ob, w, h, inner, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, w + 26, 110, o) + rprism(rrectPts(-w / 2 - 4, -22, w + 8, 44, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-w / 2, -6, w, 12, 5), 8, h, o.c || C.orange, { topPct: 28, shadow: false }, L) + onFront(L, -w / 2, 6, h + 8, s, `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="5" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${inner}`); }
  let BS = 1; // いま描いている板の大きさ。小さい板でも、字は画面の上で 12px 以上にする（Q-3）
  const tx = (x, y, w, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" style="font-size:${Math.max(o.z || 19, 17.2 / BS).toFixed(2)}px;font-weight:800;fill:${o.c || INKC}">${w}</text>`;
  const row = (y, w, c, op = .55) => `<rect x="8" y="${y}" width="${w}" height="28" rx="5" fill="${c}" opacity="${op}"/>`;
  // 手がかり：3 つの字が「ある 1・ない 0」。o.v：数（null は ？）、o.n：出ている行の数
  const drawFeat = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 128, 118, WORDS.map((w, i) => (i < (o.n ?? 3) ? (o.hl === i ? row(12 + i * 33, 112, C.yellow) : '') + tx(14, 33 + i * 33, w) + tx(104, 33 + i * 33, o.v && o.v[i] !== null ? o.v[i] : '？', { a: 'middle', z: 21, c: o.v && o.v[i] ? '#1f7a4d' : INKC }) : '')).join(''), o); };
  // 点数表：手がかり × 係の点数。モデルの中の数
  const drawTable = (ob, o = {}) => { BS = ob.s; const t = o.t || T1; return drawBoard(ob, 160, 128, mark(0, 74, 8, .95) + mark(1, 118, 8, .95) + `<path d="M10 35H150" stroke="${INKC}" stroke-width="1.4"/>` + WORDS.map((w, i) => ([].concat(o.hl ?? []).includes(i) ? row(37 + i * 28, 144, C.yellow) : '') + (i ? `<path d="M10 ${36 + i * 28}H150" stroke="${C.gray}" stroke-width="1.2"/>` : '') + tx(12, 58 + i * 28, w) + [0, 1].map((k) => tx(86 + k * 44, 58 + i * 28, t[i][k], { a: 'middle', z: 21, c: o.up && o.up[0] === i && o.up[1] === k ? '#b4530a' : INKC })).join('')).join(''), o); };
  // 規則の札：人が書いた「もし〜なら」
  const drawRule = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 150, 124, (o.hl ? `<rect x="8" y="${o.hl === 'ret' ? 33 : 66}" width="134" height="${o.hl === 'ret' ? 28 : 52}" rx="5" fill="${C.yellow}" opacity=".55"/>` : '') + tx(75, 27, 'もし', { a: 'middle', z: 18.6 }) + tx(8, 54, '「返品」→') + mark(0, 112, 34, 1) + `<path d="M10 64H140" stroke="${C.gray}" stroke-width="1.4"/>` + (o.ask ? tx(75, 99, '？', { a: 'middle' }) : tx(75, 86, '1 万円以上', { a: 'middle' }) + tx(75, 112, '→ 送料 0 円', { a: 'middle' })), { ...o, c: C.teal }); };
  // 回帰試験の紙：確かめる問い 4 つと、○×。o.r：[true/false/null]
  const SHORT = ['明日届く？', '返品の方法は？', 'サイズを替えたい', '届いた靴を返品'];
  const drawSheet = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 206, 126, SHORT.map((w, i) => { const v = (o.r || [])[i], y = 8 + i * 28; return ((o.hl || []).includes(i) ? row(y, 190, C.yellow) : '') + tx(12, y + 21, w, { z: 18.6 }) + (v === true ? `<circle cx="186" cy="${y + 14}" r="8.5" fill="none" stroke="${C.green}" stroke-width="4"/>` : v === 'tie' ? tx(186, y + 21, '？', { a: 'middle', z: 18.6 }) : v === false ? `<path d="M178 ${y + 6}l16 16m0 -16l-16 16" stroke="${C.red}" stroke-width="4.4" stroke-linecap="round"/>` : `<path d="M178 ${y + 14}h16" stroke="${C.gray}" stroke-width="3"/>`); }).join(''), { ...o, c: C.gray }); };
  // 返品係：受付の台（前の板に、戻る矢印）
  function drawDesk(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, 160, 120, o) + rprism(rrectPts(-58, -30, 116, 60, 10), 0, 66, C.green, { topPct: 24 }, L) + onFront(L, -58, 30, 66, s, `<rect x="24" y="8" width="68" height="50" rx="8" fill="#fffdf8" ${SK}/>${mark(0, 38, 15, 1.7)}`) +
      rprism(rrectPts(-30, -20, 60, 40, 5), 66, 8, C.gray, { topPct: 20, shadow: false }, L) + (o.got ? onStand(L, 74, s) : ''); }
  // 配送係：荷台のあるトラック
  function drawTruck(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); const wheel = (cx) => `<circle cx="${cx}" cy="0" r="12" fill="#4a5568" ${SK}/><circle cx="${cx}" cy="0" r="4.5" fill="#fffdf8"/>`;
    return base(ob, 180, 120, o) + rprism(rrectPts(-66, -26, 132, 52, 6), 8, 8, C.gray, { topPct: 20 }, L) + rprism(rrectPts(-66, -26, 82, 52, 5), 16, 64, C.gray, { topPct: 10, shadow: false }, L) + rprism(rrectPts(22, -24, 40, 48, 8), 16, 44, C.green, { topPct: 24, shadow: false }, L) +
      onFront(L, 22, 24, 60, s, `<rect x="8" y="7" width="24" height="16" rx="3" fill="${C.blue2}" ${SK}/>`) + onFront(L, -66, 27, 12, s, wheel(26) + wheel(108)) + (o.got ? onStand(localProj(x - 22 * s, y - 12 * s, s), 80, s) : ''); }
  // 届いた 1 通：係の上に立つ小さな封筒
  const onStand = (L, z, s) => rprism(rrectPts(-22, -3, 44, 6, 2), z, 32, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -22, 3, z + 32, s, `<rect x="2" y="2" width="40" height="28" rx="2" fill="#fffdf8" ${SK}/><path d="M3 4L22 18L41 4" fill="none" ${SK}/>`);
  const DRAW = { person: drawPerson, samples: drawSamples, mail: drawMail, feat: drawFeat, table: drawTable, rule: drawRule, head: drawHead, sheet: drawSheet, desk: drawDesk, truck: drawTruck };

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).x - at(b).x);
    for (const id of ids) { const q = at(id); s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k](q, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
    return s; }
  const hump = (t, a, d) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI)); // 0 → 1 → 0
  const hop = (t, a, h = 26) => (t < a || t > a + 600 ? 0 : h * Math.sin(((t - a) / 600) * Math.PI)); // その場で 1 回はねる
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  // 物から物へ渡る紙（資料の 1 枚）と、言葉の札
  const paper = (q, s, c = C.blue) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-30, -3, 60, 6, 2), 0, 74, c, { topPct: 20, shadow: false }, L) + onFront(L, -30, 3, 74, s, `<rect x="4" y="4" width="52" height="66" rx="3" fill="#fffdf8"/><path d="M11 18h38M11 31h38M11 44h26" stroke="${c}" stroke-width="4"/>`); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は実物で描く（B-15）：文は小さな封筒、数は数の札。札は、その物の名前なので、物と 1 つの組にする（札に指を置いても同じ説明が出る）
  const env = (q, s = .62) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-36, -4, 72, 8, 3), 0, 52, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -36, 4, 52, s, `<rect x="3" y="3" width="66" height="46" rx="3" fill="#fffdf8" ${SK}/><path d="M4 5L36 28L68 5" fill="none" ${SK}/>`); };
  const numcard = (q, nums, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-46, -4, 92, 8, 3), 0, 48, C.orange, { topPct: 30, shadow: false }, L) + onFront(L, -46, 4, 48, s, `<rect x="3" y="3" width="86" height="42" rx="3" fill="#fffdf8" ${SK}/>` + nums.map((v, i) => tx(18 + i * 28, 33, v, { a: 'middle', z: 26 })).join('')); };
  // 注文は注文票、送料は値札で渡す（B-15）
  const order = (q, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-32, -4, 64, 8, 3), 0, 68, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -32, 4, 68, s, `<rect x="3" y="3" width="58" height="62" rx="3" fill="#fffdf8" ${SK}/><path d="M11 42h42M11 54h26" stroke="${C.blue}" stroke-width="4"/>` + tx(32, 31, '注文', { a: 'middle', z: 24 })); };
  const price = (q, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-52, -4, 104, 8, 3), 0, 50, C.green, { topPct: 30, shadow: false }, L) + onFront(L, -52, 4, 50, s, `<rect x="3" y="3" width="98" height="44" rx="3" fill="#fffdf8" ${SK}/><circle cx="14" cy="25" r="5" fill="${C.green}" ${SK}/>` + tx(60, 36, '0 円', { a: 'middle', z: 29 })); };
  // 見本：正解の印が付いた札（台の上と同じ形）。marks：印の並び。2 種類ある時は、2 枚を重ねる
  const cards = (q, marks, s = .72) => marks.map((a, i) => { const L = localProj(q[0] + (i - (marks.length - 1) / 2) * 26, q[1] - (marks.length - 1 - i) * 7, s); return rprism(rrectPts(-29, -3, 58, 6, 2), 0, 52, C.blue, { topPct: 24, shadow: false }, L) + onFront(L, -29, 3, 52, s, `<rect x="2.5" y="2.5" width="53" height="47" rx="2" fill="#fffdf8"/>${mark(a, 14, 12, 1.25)}`); }).join('');
  const thingOf = { order, price };
  const carry = (q, w, c, o = {}) => `<g data-term="${o.term || (o.nums ? 'feature' : 'mail')}" style="cursor:help">${o.marks ? cards([q[0], q[1] - 18], o.marks) : o.kind ? thingOf[o.kind]([q[0], q[1] - 18]) : o.nums ? numcard([q[0], q[1] - 18], o.nums) : env([q[0], q[1] - 18])}${say(q, w, c, 1, '')}</g>`;
  // 費用：お金を 1 枚ずつ横に並べる（q は左の 1 枚の真ん中）
  const coins = (q, n) => `<g data-term="cost" style="cursor:help">${Array.from({ length: n }, (_, i) => `<circle cx="${q[0] + i * 27}" cy="${q[1]}" r="10.5" fill="${C.yellow}" ${SK}/><circle cx="${q[0] + i * 27}" cy="${q[1]}" r="6" fill="none" stroke="${INKC}" stroke-width="1.2"/>`).join('')}</g>`;
  // a から d ミリ秒で、from から to へ渡る。着いたら消える（keep：着いた所に残る）
  const send = (t, a, d, from, to, w, c, o = {}) => { const k = P(t, a, d); return t < a || (k >= 1 && !o.keep) ? '' : carry(arc(from, to, o.h || 0, k), w, c, o); };
  // 物の名前は真下（B-5）。物と 1 つの組にし、どちらに指を置いても同じ説明が出る。0.97 倍の物は台が大きいので、少し下げる
  const nm = (ob, w) => tagS(ob.x, ob.s > .94 ? 452 : ob.s > .87 ? 440 : 446, w, { op: nameIn(), dot: ob.c, size: 17 });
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
  // 点数表から 2 つの係へ：返品係へは床の線、配送係へは返品係の上をこえる線。封筒も同じ道を通る
  const over = (b, k) => line(Array.from({ length: 17 }, (_, i) => arc([b.x + 72, b.y - 70], [k.x - 44, k.y - 64], 76, i / 16)), { c: 'var(--ink)', w: 1.8, head: false, op: .7 * Math.min(b.op, k.op) });
  const OUT = [70, 258]; // 客の頼みは、いつも図の左の外から来る
  const Y3 = 366; // 札を下に置く 3 つ並びの、物の高さ
  const Y4 = 370, L4 = (a, b, c, d) => ({ [a]: [140, Y4, .86], [b]: [380, Y4, .86], [c]: [620, Y4, .86], [d]: [860, Y4, .86] });
  const L3 = (a, b, c) => ({ [a]: [168, 378, .97], [b]: [500, 378, .97], [c]: [832, 378, .97] });
  const N4 = [24, 264, 504, 744], N3 = [20, 352, 684]; // 下の札の左の端
  const sum1 = ([a, b]) => `${TEAMS[0]} ${a} 点・${TEAMS[1]} ${b} 点`;

  // 1：機械学習とは
  const S_WHAT = { kind: 'intro', short: '機械学習とは', title: '機械学習とは：コンピュータが、見本から分け方を作る技術', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '機械学習とは、コンピュータが、見本から分け方を自分で作ること',
    layout: L4('person', 'samples', 'head', 'truck'),
    metrics: { say: 'メールの文', ans: '係の名前' },
    now: [[0, '結論：見本から、分け方を自分で作る', '機械学習とは、コンピュータが見本から分け方を自分で作ることです。この回は、正解つきの見本を使います。学び終えると、使い所と直し方を言えます。'],
      [B(1), '理由：言い方が多く、人は書き切れない', '靴の店のメールは「返したい」「戻したい」「合わない」と、言い方が色々です。人は「もし〜なら」の決まり（規則）を書き切れません。'],
      [B(2), '具体例：人が、見本に正解を付ける', '見本の作り方です。印の無いメールから始めます。1 通ずつに、返品係か配送係かの正解を付けると、正解つきの見本になります。'],
      [B(3), '具体例：モデルが、見本から学ぶ', '見本をモデル（答えを出す頭）に渡します。モデルは、どんな字がどの係に多いかを、見本から見つけます。'],
      [B(4), '具体例：初めて見るメールを振り分ける', '「明日届く？」は、見本に無いメールです。それでもモデルは、自分で作った分け方で、配送係へ送ります。'],
      [B(5), '結論：だから、見本が先生になる', 'コンピュータは、見本から分け方を作りました。だから、見本の正解が間違っていると、分け方も間違います。']],
    paras: [p('<b>結論：</b><b>機械学習とは</b>、コンピュータが、見本（データ）から、分け方や当て方を自分で作ることです。人が分け方を 1 つずつ書くのではありません。この回で見るのは、<b>正解つきの見本</b>で学ぶ形です。この回を終えると、会社のどの仕事に向くかと、直す時に何を確かめるかを言えるようになります。', 0),
      p('<b>理由：</b>言い方が多く、「もし〜なら」の決まり（規則）を、人が書き切れないからです。靴の店に来るメールは、同じ「返品」でも「返したい」「戻したい」「合わない」と、書き方が人によって違います。', B(1)),
      p('<b>具体例：</b>人が、メール 1 通ずつに「返品係」か「配送係」かの正解を付けます。モデルはその見本から、どんな字がどの係に多いかを見つけます。すると、見本に無い「明日届く？」も、配送係へ送れます。モデルに<b>入ってくる物</b>はメールの文、<b>出てくる物</b>は係の名前です。', B(2)),
      p('<b>結論：</b>だから、見本が先生です。見本の数・片寄り・正解の間違いが、そのまま分け方に出ます。', B(5))],
    callout: ['似た言葉との区別', '「AI ＝ 機械学習」ではありません。機械学習は、AI の作り方の 1 つです。正解を付けない見本から学ぶ形もあります。この回で扱うのは、正解つきの形です。'],
    changes: [['+', '見本から分け方を作る、という考え方']],
    draw: fixed((t) => { const u = at('person'), m = at('samples'), h = at('head'), k = at('truck'); if (!u || !m || !h || !k) return scene();
      const st = t < B(2) + 250 ? 4 : t < B(2) + 550 ? 0 : t < B(2) + 950 ? 1 : t < B(2) + 1350 ? 2 : 4, hd = [h.x, 284], by = [260, 284];
      let s = link(u, m, 70, 92) + link(m, h, 92, 84) + link(h, k, 84, 100) + scene({ of: { samples: { st }, head: { lit: (t >= 1550 && t < B(1)) || (t >= B(3) + 600 && t < B(4)) || (t >= B(4) + 550 && t < B(4) + 850) }, truck: { got: t >= B(4) + 1100 } } });
      s = named(s, [u, '人：正解を付ける'], [m, st < 4 ? '来たメール' : '見本：正解つき'], [h, 'モデル：分ける頭'], [k, '配送係']);
      s += send(t, 950, 600, [m.x + 40, 284], hd, '見本', C.blue, { term: 'sample', marks: [0, 1] });
      if (t >= B(1) && t < B(2)) { const i = Math.min(2, Math.floor((t - B(1)) / 380)); s += carry([by[0], 284 - hop(t, B(1) + i * 380, 16)], ['返したい', '戻したい', '合わない'][i], C.blue); }
      if (t >= B(2) && t < B(2) + 550) s += say([m.x, 238], '印を付ける前に戻す', C.gray); // 札を読ませてから、印を消す
      if (t >= B(2) + 550 && t < B(3)) s += say(by, st === 4 ? '残りも、1 通ずつ' : `「${TEAMS[SAMPLES[st - 1][1]]}」`, C.teal); // 人が、1 通ずつ正解を言う。見せるのは 2 通まで
      s += send(t, B(3), 550, [m.x + 40, 284], hd, '見本 4 件', C.blue, { term: 'sample', marks: [0, 1] });
      if (t >= B(3) + 600 && t < B(4)) s += say([h.x, 238], t < B(3) + 900 ? '「返品」→ 返品係' : '「届」→ 配送係', C.orange); // 学んだ事
      s += send(t, B(4), 550, OUT, hd, NEW, C.blue) + send(t, B(4) + 650, 450, hd, [k.x, 284], NEW, C.green);
      s += concl(t, B(5), '機械学習 ＝ コンピュータが、見本から、分け方を自分で作ること', 'この回は、正解つきの見本で学ぶ形', 480, '見本の正解が間違うと、分け方も間違う');
      s += reason(t, '言い方が多く、人は「もし〜なら」の決まり（規則）を書き切れないから', '「返したい」「戻したい」「合わない」…　同じ用でも、書き方は人によって違う');
      s += note(N4[0], 470, 472, '具体例　正解を付ける', ['人が 1 通ずつ、正しい係の印を付けておく', '印：戻る矢印は返品係、トラックは配送係'], C.teal, ap(t, B(2) + 1450, 300));
      s += note(N4[2], 470, 232, '具体例　見本から学ぶ', ['どの字がどの係に多い', 'かを、自分で見つける'], C.orange, ap(t, B(3) + 1250, 400));
      s += note(N4[3], 470, 232, '具体例　振り分ける', ['見本に無いメールも', '配送係へ送れた'], C.green, ap(t, B(4) + 1200, 400));
      return s; }) };

  // 2：特徴量
  const S_FEAT = { kind: 'mech', short: '手がかりを数に', title: '特徴量：判断の手がかりを、数で表した物', cam: CAM, dur: B(5) + 1500,
    aim: '特徴量とは、判断の手がかりを、数で表した物',
    layout: L3('mail', 'feat', 'head'),
    metrics: { say: 'メールの文', ans: '0 と 1 の並び' },
    now: [[0, '結論：手がかりを、数で表した物', '特徴量とは、判断の手がかりを、数で表した物です。モデルが受け取るのは、文ではなく、この数です。'],
      [B(1), '理由：モデルは、計算で答えを出すから', 'モデルの中でしているのは、足し算や掛け算です。文のままでは計算できません。だから、先に数へ直します。'],
      [B(2), '具体例：手がかりの字を 3 つ選ぶ', 'この例では、「返品」「届」「サイズ」の 3 つを手がかりに選びました。文にあれば 1、無ければ 0 と書きます。'],
      [B(3), '具体例：「明日届く？」を数に直す', '「返品」は無いので 0、「届」はあるので 1、「サイズ」は無いので 0。特徴量は 0・1・0 です。'],
      [B(4), '具体例：選ばなかった事は、伝わらない', '「返したい」には、3 つの字がどれもありません。数は 0・0・0 で、返品だと伝わりません。分けるには、手がかりの字と見本を足します。'],
      [B(5), '結論：だから、何を数にするかで答えが決まる', '特徴量は、手がかりを数で表した物です。だから、答えに要る手がかりが数に入っているかを、先に見ます。']],
    paras: [p('<b>結論：</b><b>特徴量</b>とは、判断の手がかりを、数で表した物です。人が「届くと書いてあるから配送の話だ」と考える時の「届くと書いてある」が手がかりで、それを 1 や 0 にした物が特徴量です。', 0),
      p('<b>理由：</b>モデルは、計算で答えを出すからです。文は足せませんが、数なら足せます。写真なら点の明るさ、店の売り上げなら気温や曜日が、特徴量になります。', B(1)),
      p('<b>具体例：</b>この例の手がかりは「返品」「届」「サイズ」の 3 つの字です。「明日届く？」は 0・1・0 になります。最初に出た「返したい」は 0・0・0 になり、返品の話だという事が消えてしまいます。「返したい」も分けるには、手がかりの字と、その見本を足します。', B(2)),
      p('<b>結論：</b>だから、何を数にするかで、できる事が決まります。「返したい」も分けたいなら、「返」の字を手がかりに足し、「返したい」と書いた見本も足します。言い方がもっと多い時は、手がかりも自分で見つける、大きなモデルを使います（第 1 回の深層学習）。', B(5))],
    callout: ['試験での問われ方', '「特徴量は、いつも人が決める」は誤りです。この例では人が選びました。第 1 回のレベル 4「深層学習」では、どこを手がかりにするかも、データから学びます。'],
    changes: [['+', '文を数に直す：特徴量']],
    draw: fixed((t) => { const m = at('mail'), f = at('feat'), h = at('head'); if (!m || !f || !h) return scene();
      const v3 = feat(NEW), v = t < B(2) ? v3 : t < B(3) ? null : t < B(4) ? v3.map((x, i) => (t >= B(3) + 500 + i * 220 ? x : null)) : t < B(4) + 550 ? null : [0, 0, 0];
      const n = t < B(2) ? 3 : t < B(2) + 550 ? 1 : Math.min(3, 2 + Math.floor((t - B(2) - 550) / 350)), hl = t >= B(2) && t < B(2) + 1250 ? n - 1 : t >= B(3) + 500 && t < B(3) + 1160 ? Math.floor((t - B(3) - 500) / 220) : -1;
      let s = link(m, f, 84, 84) + link(f, h, 84, 84) + scene({ of: { truck: { got: true }, feat: { v, n, hl }, head: { lit: t >= 1750 && t < B(1) } } });
      s = named(s, [m, 'メール：文'], [f, '手がかり：ある 1・ない 0'], [h, 'モデル：計算する頭']);
      const x0 = [m.x + 40, 284], xf = [f.x - 40, 284], xh = [h.x - 30, 284];
      s += send(t, 950, 800, [f.x + 40, 284], xh, '特徴量', C.orange, { nums: v3 });
      if (t >= B(1) && t < B(2)) { const k = P(t, B(1), 600), b = P(t, B(1) + 600, 400); s += carry([lerp(lerp(x0[0], xh[0] - 50, k), 668, b), 284], k < 1 ? '文のまま' : '文は計算できない', k < 1 ? C.blue : C.red); }
      if (t >= B(2) && t < B(2) + 550) s += say([f.x, 212], 'はじめから作る', C.gray);
      s += send(t, B(3), 500, x0, xf, NEW, C.blue) + (t >= B(3) + 1160 && t < B(4) ? carry([668, 284], '特徴量 0・1・0', C.orange, { nums: v3 }) : '');
      s += send(t, B(4), 550, x0, xf, '返したい', C.blue) + (t >= B(4) + 700 ? carry([668, 284], '返品だと伝わらない', C.red, { nums: [0, 0, 0] }) : '');
      s += concl(t, B(5), '特徴量 ＝ 判断の手がかりを、数で表した物', 'モデルが受け取るのは、文ではなく数', 480, '答えに要る手がかりが、数に入っているかを見る');
      s += reason(t, 'モデルは、計算で答えを出すから', '文のままでは足し算ができない。数に直せば、計算できる');
      s += note(N3[1], 474, 296, '具体例　手がかりを選ぶ', ['「返品」「届」「サイズ」', 'あれば 1、無ければ 0'], C.orange, ap(t, B(2) + 1350, 400));
      s += note(N3[0], 474, 296, '具体例　「明日届く？」', ['「届」だけがある', '→ 0・1・0'], C.blue, ap(t, B(3) + 1250, 400));
      s += note(N3[2], 474, 296, '具体例　モデルに届く数', ['「返したい」→ 0・0・0', ['返品だと分からない', C.red]], C.red, ap(t, B(4) + 1150, 400));
      return s; }) };

  // 3：学習
  const step1 = [SAMPLES[0]], step2 = SAMPLES.slice(0, 2), step3 = SAMPLES.slice(0, 3);
  const S_TRAIN = { kind: 'mech', short: '点数を決める', title: '学習：見本を使って、モデルの中の数を決めること', cam: CAM, dur: B(5) + 1500,
    aim: '学習とは、見本を使って、モデルの中の数を決めること',
    layout: { samples: [168, Y3, .92], table: [500, Y3, .9], head: [832, Y3, .92] },
    metrics: { say: '正解つきの見本', ans: '点数表' },
    now: [[0, '結論：見本で、モデルの中の数を決める', '学習とは、見本を使って、モデルの中の数を決めることです。この例の「中の数」は、手がかりごとの点数表です。'],
      [B(1), '理由：分け方は、中の数で決まるから', '「届」の点が配送係に多ければ、配送係を選びます。点が変われば、答えも変わります。分け方は、数の中にあります。'],
      [B(2), '具体例：「返品したい」で、1 点足す', '点数は、全部 0 から始めます。「返品したい」の正解は返品係。だから、「返品」の行の返品係に 1 点足します。'],
      [B(3), '具体例：「いつ届く？」で、1 点足す', '「いつ届く？」の正解は配送係です。「届」の行の、配送係に 1 点足します。'],
      [B(4), '具体例：残りの 2 件で、表ができる', `残りの 2 件も同じように数えます。「届」は配送係に ${T1[1][1]} 点、「サイズ」は返品係に ${T1[2][0]} 点。これで学習は終わりです。`],
      [B(5), '結論：だから、見本が変われば数も変わる', '学習は、見本を使って中の数を決めることです。だから、分け方を変えたい時は、数を手で直さず、見本を直します。']],
    paras: [p('<b>結論：</b><b>学習</b>とは、見本を使って、モデルの中の数を決めることです。この例では、手がかりの字ごとに、どちらの係に何点あるかを書いた<b>点数表</b>が、モデルの中の数です。', 0),
      p('<b>理由：</b>分け方は、中の数で決まるからです。「届」の点が配送係に多いから、「届」のあるメールを配送係へ送ります。', B(1)),
      p(`<b>具体例：</b>見本を 1 件ずつ読み、文にある字の行の、正解の係に 1 点を足します。4 件を読むと、「返品」は返品係に ${T1[0][0]} 点、「届」は配送係に ${T1[1][1]} 点、「サイズ」は返品係に ${T1[2][0]} 点になります。`, B(2)),
      p('<b>結論：</b>だから、見本が変われば数も変わります。この「数えて足す」は、仕組みが見えるようにした、一番小さな例です。大きなモデルでは、とても多くの数を、正解との外れが小さくなるように少しずつ直します。', B(5))],
    callout: ['似た言葉との区別', '人は、意味をつかんで覚えることが多いです。機械の学習は、中の数を決めることです。数えて足すのは小さな例で、大きなモデルは、正解との外れが減るように数を少しずつ直します。'],
    changes: [['+', '見本を数えて作った点数表（モデルの中の数）']],
    draw: fixed((t) => { const m = at('samples'), b = at('table'), h = at('head'); if (!m || !b || !h) return scene();
      const tb = t < 1650 ? T0 : t < B(2) + 200 ? T1 : t < B(2) + 1200 ? T0 : t < B(3) + 700 ? train(step1) : t < B(4) + 450 ? train(step2) : t < B(4) + 1050 ? train(step3) : T1;
      const hl = t >= B(1) && t < B(2) ? 1 : t >= B(2) + 1200 && t < B(3) ? 0 : t >= B(3) + 700 && t < B(4) ? 1 : t >= B(4) + 450 && t < B(4) + 1050 ? 2 : t >= B(4) + 1050 && t < B(5) ? 1 : -1;
      let s = link(m, b, 92, 100) + link(b, h, 100, 84) + scene({ of: { feat: { v: [0, 0, 0] }, table: { t: tb, hl }, head: { lit: t >= B(1) + 700 && t < B(2) } } });
      s = named(s, [m, '見本：正解つき'], [b, '点数表：中の数'], [h, 'モデル：表で決める']);
      const a = [m.x + 50, 284], z = [b.x - 60, 284];
      s += send(t, 950, 700, a, z, '見本 4 件', C.blue, { term: 'sample', marks: [0, 1] });
      if (t >= B(1) && t < B(2)) s += carry([lerp(b.x + 60, 668, P(t, B(1), 700)), 284], '「届」は配送係に多い', C.orange, { nums: T1[1], term: 'table' });
      s += (t >= B(2) + 200 && t < B(2) + 750 ? say([b.x, 222], '0 から始める', C.gray) : '') + send(t, B(2) + 750, 450, a, z, SAMPLES[0][0], C.blue, { term: 'sample', marks: [SAMPLES[0][1]] }) + send(t, B(3), 700, a, z, SAMPLES[1][0], C.blue, { term: 'sample', marks: [SAMPLES[1][1]] });
      s += send(t, B(4), 450, a, z, SAMPLES[2][0], C.blue, { term: 'sample', marks: [SAMPLES[2][1]] }) + send(t, B(4) + 600, 450, a, z, SAMPLES[3][0], C.blue, { term: 'sample', marks: [SAMPLES[3][1]] });
      s += concl(t, B(5), '学習 ＝ 見本を使って、モデルの中の数を決めること', 'この例の数は、手がかりごとの点数（左が返品係、右が配送係）', 560, '分け方を変えたい時は、見本を直す');
      s += reason(t, '分け方は、モデルの中の数で決まるから', '「届」の点が配送係に多い → 「届」のあるメールは、配送係へ');
      s += note(N3[0], 460, 296, '具体例　1 件ずつ数える', ['「返品したい」→ 返品係 +1', '「いつ届く？」→ 配送係 +1'].slice(0, t < B(3) + 1150 ? 1 : 2), C.blue, t < B(3) + 1150 ? ap(t, B(2) + 1380, 400) : (ap(t, B(3) + 1150), 1));
      s += note(N3[1], 460, 628, '具体例　4 件で表ができ、モデルはこの表で選ぶ', [`「届」：配送係に ${T1[1][1]} 点　／　「サイズ」：返品係に ${T1[2][0]} 点`, '→ 「届」のあるメールが来たら、点の多い配送係を選ぶ'], C.orange, ap(t, B(4) + 1200, 400));
      return s; }) };

  // 4：推論
  const S_INFER = { kind: 'mech', short: '答えを出す', title: '推論：学習したモデルで、新しい物の答えを出すこと', cam: CAM, dur: B(6) + 1500,
    aim: '推論とは、学習したモデルに新しい物を渡し、答えを出させること',
    layout: L4('mail', 'table', 'desk', 'truck'),
    metrics: { say: 'メールの文', ans: '係の名前' },
    now: [[0, '結論：学習したモデルで、答えを出す', '推論とは、学習したモデルに新しい物を渡し、答えを出させることです。毎日の仕事で使うのは、こちらです。'],
      [B(1), '理由：学習の費用は、時々まとめてかかる', '学習と推論を分けて呼ぶのは、する時も費用も違うからです。学習は時々行い、見本を全部使うので、費用がまとめてかかります。'],
      [B(2), '理由：推論の費用は、1 通ごとにかかる', '推論はメールのたびに行い、1 通ごとに少しずつ費用がかかります。だから、会社の見積もりでは 2 つを分けて数えます。'],
      [B(3), '具体例：「明日届く？」を数に直す', '新しいメールが来ました。学習の時と同じ 3 つの手がかりで、0・1・0 に直します。'],
      [B(4), '具体例：点を足して、大きい係を選ぶ', `「届」の行の点は、${sum1(score(T1, NEW))}です。大きい配送係が答えです。同じ点なら決められないので、人が見ます。`],
      [B(5), '具体例：何通使っても、表は変わらない', '100 通目まで、2 つの係に振り分けました。でも、点数表は同じです。この AI は、使うだけでは賢くなりません。'],
      [B(6), '結論：だから、賢くするには学習し直す', '推論は、学習したモデルで答えを出すことです。だから、答えを良くしたい時は、見本を足して、もう一度学習します。']],
    paras: [p('<b>結論：</b><b>推論</b>とは、学習したモデルに新しい物を渡し、答えを出させることです。文を書く AI が返事を作るのも、推論と呼びます。', 0),
      p('<b>理由：</b>学習と推論を分けて呼ぶのは、する時も費用も違うからです。学習は時々行い、見本を全部使って何度も計算するので、費用がまとめてかかります。推論はメールが来るたびに行い、1 通ごとに少しずつかかります。だから、使う数が増えると、推論の費用の合計が増えます。会社の見積もりでも、2 つを分けて数えます。', B(1)),
      p(`<b>具体例：</b>「明日届く？」は 0・1・0 です。1 が付いた「届」の行を足すと、${sum1(score(T1, NEW))}。大きい配送係が答えです。2 つの係が同じ点なら、この AI は決められないので、人が見て決めます。100 通を振り分けても、表の数は変わりません。`, B(3)),
      p('<b>結論：</b>だから、答えを良くしたい時は、見本を足して学習し直します。使った記録を見本にするには、人が正解を付ける仕事が要ります。', B(6))],
    callout: ['試験での問われ方', '「AI は、使うだけで必ず賢くなる」は誤りです。使った記録に正解を付けて見本にし、もう一度学習して初めて、中の数が変わります。'],
    changes: [['+', '点を足して、大きい係を選ぶ：推論']],
    draw: fixed((t) => { const m = at('mail'), b = at('table'), d = at('desk'), k = at('truck'); if (!m || !b || !d || !k) return scene();
      const go = t >= B(5) && t < B(5) + 900 ? t - B(5) : -1; // 100 通目の 1 通だけを見せる（出来事は 3 つまで）
      const hl = (t >= 1320 && t < B(1)) || (t >= B(2) + 450 && t < B(2) + 650) || (t >= B(2) + 1000 && t < B(2) + 1200) || (t >= B(4) + 300 && t < B(5)) ? 1 : go >= 350 && go < 550 ? 0 : -1;
      const tb = T1; // 点が付く所はステップ 3 で見せた。ここで見せるのは費用だけ
      let s = link(m, b, 84, 100) + link(b, d, 100, 92) + over(b, k) + scene({ of: { table: { t: tb, hl }, truck: { got: (t >= 1930 && t < B(1)) || t >= B(4) + 1150 }, desk: { got: t >= B(5) + 900 } } });
      s = named(s, [m, 'メール：新しい文'], [b, 'モデルの中の点数表'], [d, '返品係'], [k, '配送係']);
      const a = [m.x + 40, 284], z = [260, 284], w = [500, 284], kx = [k.x, 284];
      s += send(t, 900, 420, a, w, NEW, C.blue) + send(t, 1450, 480, w, kx, '答え：配送係', C.green, { h: 40, term: 'output' });
      // 費用がかかるのは、係ではなく点数表（モデル）。だから、表の下の札にお金を並べる：学習は 1 回で 6 枚、推論は 1 通で 1 枚
      s += send(t, B(1) + 150, 700, OUT, [b.x - 20, 284], '見本 4 件', C.blue, { term: 'sample', marks: [0, 1] });
      s += send(t, B(2), 450, a, z, '1 通目', C.blue) + send(t, B(2) + 650, 350, a, z, '2 通目', C.blue);
      if (t >= B(1) + 1000 && t < B(3)) { const two = t >= B(2) + 500; s += note(210, 470, 400, '理由　モデルにかかる費用', ['学習：まとめて', two ? `推論：${t < B(2) + 1100 ? 1 : 2} 通分` : ''], C.yellow, two ? (ap(t, B(2) + 500), 1) : ap(t, B(1) + 1000, 150)) + (t >= B(1) + 1100 ? coins([400, 520], Math.min(6, 1 + Math.floor((t - B(1) - 1100) / 50))) : '') + (two ? coins([400, 544], t < B(2) + 1100 ? 1 : 2) : ''); }
      if (t >= B(3) && t < B(4) + 300) { const c = P(t, B(3), 500); s += c < 1 ? carry(arc(a, z, 0, c), NEW, C.blue) : carry(arc(z, [b.x - 40, 284], 0, P(t, B(4), 300)), '0・1・0', C.orange, { nums: feat(NEW) }); }
      if (t >= B(4) + 400 && t < B(5)) s += tagS(d.x, 238, `${score(T1, NEW)[0]} 点`, { dot: C.gray, size: 17, term: 'table' });
      if (t >= B(4) + 550 && t < B(5)) s += tagS(k.x, 238, `${score(T1, NEW)[1]} 点：大きい`, { dot: C.green, size: 17, term: 'table' });
      s += send(t, B(4) + 700, 450, [w[0], 312], [k.x - 20, 312], NEW, C.green, { h: 40 });
      if (t >= B(5) && t < B(6)) s += (go >= 0 ? carry(go < 450 ? arc(a, w, 0, P(go, 0, 350)) : arc(w, [d.x, 284], 0, P(go, 500, 380)), '100 通目「返品は？」', go < 450 ? C.blue : C.green) : '') + (t >= B(5) + 1100 ? say([b.x, 222], '表は同じまま', C.orange) : '');
      s += concl(t, B(6), '推論 ＝ 学習したモデルに、新しい物の答えを出させること', '学習：数を決める　／　推論：数を使う', 480, '良くしたい時は、見本を足して学習し直す');
      s += note(20, 122, 960, '理由　分けて呼ぶのは、する時も費用も違うから', ['学習は時々、見本を全部使うので、まとめてかかる。' + (t < B(2) + 1300 ? '' : '推論はメールのたびに、1 通ごとに少しかかる')], C.teal, t < B(2) + 1300 ? ap(t, B(1) + 1450, 300) : (ap(t, B(2) + 1300), 1));
      s += note(N4[0], 470, 232, '具体例　数に直す', ['「届」だけがある', '→ 0・1・0'], C.blue, ap(t, B(3) + 1150, 400));
      s += note(N4[2], 470, 472, '具体例　点を足して、大きい係を選ぶ', [`返品係 ${score(T1, NEW)[0]} 点　／　配送係 ${score(T1, NEW)[1]} 点`, '→ 大きい配送係が答え。同じ点なら決められず、人が見る'], C.green, ap(t, B(4) + 1250, 400));
      s += note(N4[1], 470, 232, '具体例　100 通の後', ['点数表は、同じまま', '分け方も、同じまま'], C.orange, ap(t, B(5) + 1300, 400));
      return s; }) };

  // 5：規則との違い
  const SIZE = TESTS[2][0];
  const S_RULE = { kind: 'inside', short: '規則との違い', title: '規則と機械学習：書き切れるかどうかで選ぶ', cam: CAM, dur: B(5) + 1500,
    aim: '書き切れる決まりは規則、言い方が多い仕事は機械学習で分ける',
    layout: L3('rule', 'mail', 'head'),
    metrics: { say: 'メール・注文', ans: '係の名前・送料' },
    now: [[0, '結論：書き切れるなら規則、無理なら機械学習', '決まりを書き切れる仕事は規則、言い方が多くて書き切れない仕事は機械学習で分けます。'],
      [B(1), '理由：規則は、書いた事だけを行うから', '規則は、人が書いた「もし〜なら」です。書いた通りに必ず動きます。その代わり、書いていない事はできません。'],
      [B(2), '具体例：書いていない言い方は、拾えない', 'この規則は「返品」の字しか見ないので、「サイズを替えたい」を拾えません。書き足せば拾えますが、言い方が増えるたびに人が書きます。'],
      [B(3), '具体例：見本から学ぶと、拾える', '「サイズを替えたい」が、返品係へ行けました。同じ字なら見本を足すだけ、新しい字なら人が選ぶ手がかりも足します。'],
      [B(4), '具体例：書き切れる決まりは、規則で足りる', '「1 万円以上は送料 0 円」は、決まりが 1 つです。正しく書けば、規則はその通りに動き、わけもすぐ言えます。'],
      [B(5), '結論：だから、先に書き切れるかを聞く', '書き切れるなら規則、書き切れないなら機械学習です。だから、相談を受けたら、まず「決まりを全部書けますか」と聞きます。']],
    paras: [p('<b>結論：</b>決まりを書き切れる仕事は<b>規則</b>、言い方が多くて書き切れない仕事は機械学習で分けます。規則とは、人が書いた「もし〜なら〜」の決まりです。', 0),
      p('<b>理由：</b>規則は、書いた事だけを行うからです。書いた通りに動くので確かで、直す所もはっきりしています。でも、書いていない言い方が来ると、何もできません。', B(1)),
      p('<b>具体例：</b>「返品」の字だけを見る規則は、「サイズを替えたい」を拾えません。「サイズなら返品係」と書き足せば拾えますが、「届いた靴を返品したい」のように字が 2 つ重なると、どちらを先に見るかも人が決めて書きます。機械学習でも、手がかりの字は人が選びました。違うのは、どの係に何点かを、人が書かず、見本から決める所です。字が 2 つ重なっても、人は順番を書かず、正解を付けた見本を足すだけです。「返したい」のような新しい字の言い方は、ステップ 2 の通り、手がかりの字も足します。大きなモデルは、手がかりも見本から自分で見つけます。一方、「1 万円以上は送料 0 円」なら、規則 1 つで足ります。', B(2)),
      p('<b>結論：</b>だから、先に「決まりを全部書けますか」と聞きます。機械学習には、見本を集める手間と、正解を付ける人と、間違いを直し続ける仕事が要るからです。', B(5))],
    callout: ['試験での問われ方', '「機械学習は、いつも規則より優れている」は誤りです。決まりを書き切れるなら、規則で足ります。1 つの仕事の中で、金額は規則、文の振り分けは機械学習、と分けても使えます。'],
    changes: [['+', '規則と機械学習の選び方']],
    draw: fixed((t) => { const r = at('rule'), m = at('mail'), h = at('head'); if (!r || !m || !h) return scene();
      // 1 つ渡して、答えが出て、残る。規則の板には、2 つの規則が初めから書いてある
      const used = (a, b) => t >= a && t < b, hl = used(900, 1450) || used(B(4) + 550, B(5)) ? 'fee' : used(B(1) + 550, B(2)) ? 'ret' : '';
      let s = link(r, m, 92, 84) + link(m, h, 84, 84) + scene({ of: { desk: { got: true }, truck: { got: true }, mail: { slip: clamp((t - 100) / 500) }, rule: { hl }, head: { lit: used(1500, B(1)) || used(B(3) + 500, B(4)) } } });
      s = named(s, [r, '規則：人が書く'], [m, 'メール・注文：来た物'], [h, 'モデル：見本から学ぶ']);
      const lx = [334, 284], rx = [668, 284], ma = [m.x - 40, 284], mb = [m.x + 40, 284], ri = [r.x + 40, 284], hi = [h.x - 40, 284];
      // a から：物が中へ入り（di ミリ秒）、答えが出て（dn ミリ秒）、end まで残る
      const ask = (a, end, from, box, out, w, ans, o, oa, ca = C.green, di = 550, dn = 400) => { if (t < a || t >= end) return ''; const k = P(t, a, di); return k < 1 ? carry(arc(from, box, 0, k), w, C.blue, o) : t < a + di + 50 ? '' : carry(arc(box, out, 0, P(t, a + di + 50, dn)), ans, ca, oa); };
      const ORDER = { term: 'input', kind: 'order' }, PRICE = { term: 'output', kind: 'price' }, OUT_M = { term: 'output' };
      s += (t < B(1) ? send(t, 1050, 350, ri, lx, '送料 0 円', C.green, { ...PRICE, keep: true }) + send(t, 1650, 350, hi, rx, '返品係へ', C.green, { ...OUT_M, keep: true }) : ''); // 結論：答えだけを、左、右の順に 1 つずつ出す。来た物から答えまでの道は、具体例で見せる
      s += ask(B(1), B(2), ma, ri, lx, '返品したい', '返品係へ', {}, OUT_M) + ask(B(2), B(4), ma, ri, lx, SIZE, '送り先が無い', {}, OUT_M, C.red);
      s += send(t, B(3), 450, mb, hi, SIZE, C.blue) + (t >= B(3) + 500 && t < B(4) ? tagS(h.x + 14, 230, `見本「${SAMPLES[2][0]}」で ${T1[2][0]} 点`, { dot: C.orange, size: 17, term: 'sample' }) : '') + (t >= B(3) + 850 && t < B(4) ? carry(arc(hi, rx, 0, P(t, B(3) + 850, 300)), '返品係へ', C.green, OUT_M) : ''); // 見本で付いた点が見えてから、答えが出る
      s += ask(B(4), B(5), ma, ri, lx, '12,000 円の注文', '送料 0 円', ORDER, PRICE);
      s += concl(t, B(5), '書き切れる決まりは規則、言い方が多い仕事は機械学習', '規則 ＝ 人が書いた「もし〜なら〜」', 480, '先に「決まりを全部書けますか」と聞く', B(0) + 1400);
      s += reason(t, '規則は、書いた事だけを確かに行うから', '書いた通りに必ず動く。その代わり、書いていない言い方には、何もできない');
      s += note(N3[0], 474, 296, '具体例　規則で分ける', ['「サイズを替えたい」は', ['書き足すまで、拾えない', C.red]], C.teal, ap(t, B(2) + 1150, 400));
      s += note(N3[1], 474, 296, '具体例　12,000 円の注文', ['「1 万円以上は送料 0 円」', ['→ 規則 1 つで足りる', C.green]], C.blue, ap(t, B(4) + 1150, 400));
      s += note(N3[2], 474, 296, '具体例　見本から学ぶ', ['点は、見本から決まった', '新しい字は手がかりも足す'], C.orange, ap(t, B(3) + 1150, 400));
      return s; }) };

  // 6：間違える所
  const sc6 = score(T1, HARD);
  const S_MISS = { kind: 'fail', short: '間違える所', title: '間違える所：見本に無い書き方で、間違えることがある', cam: CAM, dur: B(5) + 1500,
    aim: '機械学習は、見本に無い書き方のメールで、間違えることがある',
    layout: L4('mail', 'table', 'desk', 'truck'),
    metrics: { say: 'メールの文', ans: '係の名前' },
    now: [[0, '結論：見本に無い文で、間違えることがある', '機械学習は、見本に無い書き方のメールで、間違えることがあります。どこで間違えるかを、先に知っておきます。'],
      [B(1), '理由：意味でなく、字の点だけを見るから', 'このモデルは文の意味でなく、字の点だけを見ます。見本の「届」は 2 件とも配送係で、返品の見本には無かったので、点が片寄りました。'],
      [B(2), '具体例：「届いた靴を返品したい」が来た', '人が読めば、返品の話です。手がかりは「返品」と「届」の 2 つがあるので、特徴量は 1・1・0 です。'],
      [B(3), '具体例：点が大きい配送係へ、送ってしまう', `点を足すと、${sum1(sc6)}。「届」の点が配送係だけにあるので、配送係が勝ち、間違えました。`],
      [B(4), '具体例：配送係の人が、間違いに気づく', '配送係の人が読んで、「これは返品です」と気づき、返品係へ送り直しました。この 1 通は、直せたかを確かめる問いに使います。'],
      [B(5), '結論：だから、間違いを戻す道を作る', '見本に無い書き方では、間違えることがあります。だから、人が気づいて正しい係へ戻せる道を、始める前に作ります。']],
    paras: [p('<b>結論：</b>機械学習は、見本に無い書き方のメールで、間違えることがあります。間違いは 0 にはなりません。', 0),
      p('<b>理由：</b>この例のモデルは、文の意味を読まず、3 つの字の点だけを見ます。見本の「届」は 2 件とも配送係で、「届」と書いた返品の見本は 1 件もありませんでした。だから、「届」の点は配送係だけに付いています。大きなモデルは、もっと多くの手がかりを使いますが、見本に無い物が苦手な事は同じです。', B(1)),
      p(`<b>具体例：</b>「届いた靴を返品したい」は、返品の話です。でも点を足すと、${sum1(sc6)}になり、配送係へ送ってしまいます。配送係の人が読んで、間違いに気づきました。`, B(2)),
      p('<b>結論：</b>だから、間違いを戻す道を、始める前に作ります。だれが気づき、どの係へ戻し、だれが見本を足すかを決めておきます。間違えた 1 通は確かめる問いに残し、見本には、同じ書き方の別のメールを足します。', B(5))],
    callout: ['試験での問われ方', '「見本を増やせば、間違いは必ず 0 になる」は誤りです。見本を増やすと減ることは多いですが、書き方は増え続けます。間違えた後の手順も、一緒に作ります。'],
    changes: [['+', '間違いの出方と、人が戻す道']],
    draw: fixed((t) => { const m = at('mail'), b = at('table'), d = at('desk'), k = at('truck'); if (!m || !b || !d || !k) return scene();
      const hl = t >= B(1) && t < B(2) ? [0, 2, 1][Math.min(2, Math.floor((t - B(1)) / 300))] : t >= B(3) + 300 && t < B(3) + 500 ? 0 : t >= B(3) + 500 && t < B(4) ? 1 : -1;
      let s = link(m, b, 84, 100) + link(b, d, 100, 92) + over(b, k) + scene({ of: { mail: { slip: SCN.from.rule ? 1 - clamp(t / 400) : 0 }, table: { hl }, truck: { got: (t >= 1800 && t < B(1)) || (t >= B(3) + 1150 && t < B(4) + 600) }, desk: { got: t >= B(4) + 1150 } } }) + `<g style="opacity:${k.op.toFixed(3)}">${thing('person', 948, 384, .6, { bare: true })}</g>`;
      s = named(s, [m, 'メール：来た文'], [b, '点数表：見本 4 件分'], [d, '返品係'], [k, '配送係と、係の人']);
      const a = [m.x + 40, 284], z = [260, 284], w = [500, 284], kx = [k.x - 20, 284];
      s += send(t, 900, 420, a, w, '見本に無い書き方', C.blue) + send(t, 1320, 480, w, kx, '見本に無い書き方', C.blue, { h: 40 }) + (t >= 1850 && t < B(1) ? tagS(k.x, 238, '間違い：返品の話', { dot: C.red, size: 17, term: 'mark' }) : '');
      if (t >= B(1) && t < B(2)) s += say([b.x, 222], t < B(1) + 600 ? '字の点だけを見る' : '「届」は配送係だけ', C.orange, P(t, B(1), 200));
      if (t >= B(2) && t < B(3) + 300) { const c = P(t, B(2), 600); s += c < 1 ? carry([lerp(110, 240, c), 290], HARD, C.blue) : carry(arc(z, [b.x - 40, 284], 0, P(t, B(3), 300)), '1・1・0', C.orange, { nums: feat(HARD) }); }
      if (t >= B(3) + 400 && t < B(4)) s += tagS(d.x, 238, `${sc6[0]} 点`, { dot: C.gray, size: 17, term: 'table' });
      if (t >= B(3) + 600 && t < B(4)) s += tagS(k.x, 238, t < B(3) + 1150 ? `${sc6[1]} 点：大きい` : `${sc6[1]} 点 → 間違い`, { dot: t < B(3) + 1150 ? C.gray : C.red, size: 17, term: 'table' });
      s += send(t, B(3) + 700, 450, [w[0], 312], [k.x - 20, 312], HARD, C.blue, { h: 40 });
      // 配送係の人は、初めからトラックの横にいる。読んで気づく → その後で、封筒が返品係へ移る
      if (t >= B(4) + 150) s += say([916, 238], '「これは返品」', C.teal, P(t, B(4) + 150, 150));
      s += send(t, B(4) + 600, 550, [k.x - 20, 312], [d.x, 284], '正しくは、返品係', C.teal, { h: 30 });
      s += concl(t, B(5), '機械学習は、見本に無い書き方で、間違えることがある', 'どこで間違えるかを、先に知っておく', 480, '始める前に、間違いを戻す道を作る');
      s += reason(t, 'このモデルは文の意味でなく、字の点だけを見るから', '「届」と書いた返品の見本が、1 件も無かった。だから「届」の点は、配送係だけに付いている');
      s += note(N4[0], 470, 232, '具体例　来たメール', ['「届いた靴を', '返品したい」1・1・0'], C.blue, ap(t, B(2) + 1150, 400));
      s += note(N4[1], 470, 232, '具体例　点の片寄り', [`返品係 ${sc6[0]} 点`, [`配送係 ${sc6[1]} 点 → 間違い`, C.red]], C.red, ap(t, B(3) + 1250, 400));
      s += note(N4[2], 470, 472, '具体例　人が気づいて戻す', ['配送係の人が読んで、「これは返品です」と気づく', '→ 正しい係を書いて、返品係へ送り直す'], C.teal, ap(t, B(4) + 1200, 400));
      return s; }) };

  // 7：回帰試験
  const R1 = check(T1), R2 = check(T2), R3 = check(T3);
  const S_REG = { kind: 'fix', short: '全部試し直す', title: '回帰試験：直した後に、前にできた事も確かめ直す', cam: CAM, dur: B(6) + 1500,
    aim: '回帰試験とは、直した後に、前にできた事も全部確かめ直すこと',
    layout: { samples: [160, Y3, .92], table: [480, Y3, .9], sheet: [820, Y3, .88] },
    metrics: { say: '確かめる問い', ans: '○ か ×' },
    now: [[0, '結論：前にできた事も、確かめ直す試験', '回帰試験とは、直した後に、前にできた事も全部確かめ直すことです。1 つ直って、別の所が壊れるのを見つけます。'],
      [B(1), '理由：同じ点を、ほかの答えも使うから', '「届」の点は、「明日届く？」にも「届いた靴を返品」にも使います。片方のために点を変えると、もう片方の答えも変わることがあります。'],
      [B(2), `具体例：返品の見本を ${ADD_R.length} 件足した時`, `「届」と書いた返品の見本を ${ADD_R.length} 件足したので、返品係の点が ${T1[1][0]} から ${T2[1][0]} に増えました。間違えた 1 通は、見本に入れず問いに残します。`],
      [B(3), '具体例：1 通直り、別の 1 通が壊れていた', `「届いた靴を返品」は直りました。でも、「明日届く？」が間違いに変わりました。正しい数は ${hits(T1)} 通のままなので、数だけでは気づけません。`],
      [B(4), '具体例：配送の見本も足して、学習し直す', `見本が返品に片寄ったので、配送係の見本も ${ADD_D.length} 件足して学習し直しました。「届」は ${T3[1][0]} 点対 ${T3[1][1]} 点になりました。`],
      [B(5), '具体例：もう一度、4 通とも試す', `もう一度、全部を試します。今度は ${hits(T3)} 通とも正しい答えです。実際の仕事では、もっと多くの問いで確かめてから使います。`],
      [B(6), '結論：だから、直したら毎回、全部試す', '回帰試験は、前にできた事も全部確かめ直すことです。だから、同じ問いを残しておき、直すたびに全部試してから使います。']],
    paras: [p('<b>結論：</b><b>回帰試験</b>とは、直した後に、前にできた事も全部確かめ直すことです。直した所だけを見て終わりにしません。確かめる問いは、使い始める前に、人が正解を決めて残しておいた物です。', 0),
      p('<b>理由：</b>同じ点を、ほかの答えも使っているからです。「届」の点を返品係に足すと、「明日届く？」の答えも変わることがあります。', B(1)),
      p(`<b>具体例：</b>「届いたので返品したい」のような、「届」と書いた返品の見本を ${ADD_R.length} 件足すと、「届いた靴を返品したい」は直りました。でも「届」の点が、${sum1(T2[1])}になり、「明日届く？」が返品係に変わりました。前も今も ${hits(T1)} / ${TESTS.length} で、数だけでは気づけません。配送係の見本を ${ADD_D.length} 件足すと、「届」は${sum1(T3[1])}になり、${hits(T3)} / ${TESTS.length} になりました。確かめる問いは、見本には入れません。入れると、覚えただけかもしれないからです。ただし、この小さな例では、足した見本と残した問いが、同じ数（1・1・0）になります。実際の仕事では、書き方の違う問いも用意します。`, B(2)),
      p('<b>結論：</b>だから、確かめる問いを残しておき、直すたびに全部試します。この例は 4 つですが、実際の仕事では足りません。よくある頼みと、前に間違えた頼みを、もっと多く用意します。産業技術総合研究所の指針（機械学習品質マネジメントガイドライン 第 4 版。2023 年 12 月に出て、2024 年 4 月に 4.2.0 版へ直った物。2026 年 12 月に確認）も、高い品質が要る仕事では、学習を足した時に、作った時の試験のデータで、悪くなっていないかを確かめるよう書いています。', B(6))],
    callout: ['似た言葉との区別', '「回帰分析」は、数を当てる計算で、別の物です。回帰試験の「回帰」は、前にできた事が、できなくなることを言います。リグレッションテストとも呼びます。'],
    changes: [['+', '直すたびに全部試す：回帰試験']],
    draw: fixed((t) => { const m = at('samples'), b = at('table'), q = at('sheet'); if (!m || !b || !q) return scene();
      // 1 つの動きでする事は 1 つ。結論：直したら、前にできた物も上から全部。具体例：足して学習し直す → 全部試す → 足して学習し直す → 全部試す
      const thr = t >= B(4) + 500, tb = t >= B(4) + 1000 ? T3 : t < 1500 ? T1 : T2, list = t < 1350 ? SAMPLES : thr ? [...SAMPLES, ...ADD_R, ...ADD_D] : [...SAMPLES, ...ADD_R], lift = t >= B(2) && t < B(3) ? 16 * P(t, B(2), 500) : 0; // lift：足した 3 件が上がって、どれを足したかを見せる
      const rows = (a, from, to, d = 160) => { const n = Math.floor((t - a) / d); return to.map((v, i) => (i < n ? v : from[i])); };
      const r = t < 2150 ? R1 : t < B(4) + 1150 ? R2 : rows(B(5) + 100, [], R3, 200); // 初めは、ステップ 6 の終わりの姿（見本 4 件・直す前の結果）。結論で、見本を足す → 点が変わる → 全部を試し直す、と 1 回だけ進み、1 通が直り 1 通が壊れる。見本を戻さず、このまま具体例へ進む。学習し直したら、試していない前の○×は消す（消すわけは札で言う）
      const hl = t >= 1850 && t < 2150 ? [0, 1, 2, 3] : t >= 2150 && t < B(1) ? [0, 3] : t >= B(1) && t < B(2) ? (t < B(1) + 500 ? [] : t < B(1) + 850 ? [0] : [0, 3]) : t >= B(3) && t < B(4) ? [t < B(3) + 550 ? 3 : 0] : [];
      let s = link(m, b, 96, 100) + link(b, q, 100, 116) + scene({ of: { desk: { got: true }, samples: { list, st: 99, up: lift }, table: { t: tb, hl: (t >= 1500 && t < 1850) || (t >= B(1) && t < B(2)) || (t >= B(2) + 700 && t < B(5)) ? 1 : -1 }, sheet: { r, hl } } });
      s = named(s, [m, `見本：${list.length} 件`], [b, '点数表：中の数'], [q, '確かめる問い：○は正解']);
      const o = [104, 290], z = [m.x + 60, 290], n = r.filter((x) => x === true).length;
      s += send(t, 950, 400, o, z, `返品の見本 ${ADD_R.length} 件`, C.blue, { term: 'sample', marks: [0] }) + (t < 2150 ? say([q.x, 212], '直す前の結果', C.gray, nameIn()) : '') + (t >= 2150 && t < B(1) ? say([q.x, 212], '1 通直り、1 通が壊れた', C.red) : '');
      s += (t >= B(2) + 500 && t < B(3) ? say([m.x, 212], `足した返品の見本 ${ADD_R.length} 件`, C.blue, 1, 'sample') : '') + (t >= B(2) + 800 && t < B(3) ? say([b.x, 212], `「届」：${T1[1][0]} 対 ${T1[1][1]} → ${T2[1][0]} 対 ${T2[1][1]}`, C.orange, 1, 'table') : '') + send(t, B(4), 400, o, z, `配送の見本 ${ADD_D.length} 件`, C.blue, { term: 'sample', marks: [1] });
      if (t >= B(1) + 1100 && t < B(2)) s += say([q.x, 212], 'どちらも「届」', C.orange);
      if (t >= B(4) + 1150 && t < B(5)) s += say([q.x, 212], '直したので、前の結果は消す', C.gray);
      if (t >= B(3) && t < B(4)) s += t < B(3) + 550 ? say([q.x, 212], '直った', C.green) : say([q.x, 212], `壊れた：正しいのは ${n} / ${TESTS.length}`, C.red);
      if (t >= B(5) + 1000) s += say([q.x, 212], `全部試す：${n} / ${TESTS.length}`, C.green);
      s += concl(t, B(6), '回帰試験 ＝ 直した後に、前にできた事も全部確かめ直すこと', '1 つ直って、別の所が壊れるのを見つける', 480, '直すたびに、同じ問いを全部試す', B(0) + 1450);
      s += reason(t, '同じ点を、ほかの答えも使っているから', '「届」の点を変えると、「明日届く？」と「届いた靴を返品」の、両方の答えが変わることがある');
      s += note(N3[0], 460, 296, '具体例　見本を足す', [`「届」と書いた返品 ${ADD_R.length} 件`, '間違えた 1 通は、問いに残す'], C.blue, ap(t, B(2) + 1200, 400));
      s += note(N3[2], 460, 296, '具体例　壊れた所', ['「届いた靴を返品」は直る', ['「明日届く？」が間違いに', C.red], `正しい数は ${hits(T1)} / 4 のまま`], C.red, ap(t, B(3) + 1200, 400));
      s += note(N3[1], 460, 296, '具体例　もう一度直す', [`配送係の見本も ${ADD_D.length} 件`, `「届」が ${T3[1][0]} 点対 ${T3[1][1]} 点に`, [`→ ${hits(T3)} / 4 が正しい`, C.green]].slice(0, t < B(5) + 1150 ? 2 : 3), C.green, t < B(5) + 1150 ? ap(t, B(4) + 1250, 400) : (ap(t, B(5) + 1150), 1));
      return s; }) };

  // 8：まとめ
  const MATOME = [['機械学習とは', 'コンピュータが、見本から分け方を自分で作ること'],
    ['特徴量', '判断の手がかりを、数で表した物'],
    ['学習と推論', '学習は見本で中の数を決めること。推論はその数で答えを出すこと'],
    ['規則との違い', '書き切れるなら規則。言い方が多いなら機械学習'],
    ['間違いと、戻す道', '見本に無い書き方は苦手。人が戻す道を先に作る'],
    ['回帰試験', '直した後に、前にできた事も全部確かめ直すこと']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：見本から学ぶ仕組み、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '見本から学ぶ仕組みを、手がかり・学習・推論・規則・間違い・試験で言える',
    layout: { rule: [104, 440, .82], samples: [334, 440, .84], table: [606, 440, .88], sheet: [856, 440, .88] },
    metrics: { say: 'メールの文', ans: '係の名前' },
    now: [[0, '要点 1：機械学習とは', '機械学習とは、コンピュータが、見本から分け方を自分で作ることです。人が書いたのではなく、正解つきの見本 9 件から、この点数表ができました。'],
      [B(1), '要点 2：特徴量', '特徴量とは、判断の手がかりを、数で表した物です。数にしなかった事は、モデルに伝わりません。'],
      [B(2), '要点 3：学習と推論', '学習は、見本で中の数を決めること。推論は、その数で新しい物の答えを出すことです。'],
      [B(3), '要点 4：規則との違い', '「1 万円以上は送料 0 円」のように書き切れる決まりは、規則で足ります。言い方が多い仕事は、機械学習で分けます。'],
      [B(4), '要点 5：間違いと、戻す道', '見本に無い書き方では、間違えることがあります。「届いた靴を返品」は、見本を足す前、配送係へ行きました。だから、人が戻す道を先に作ります。'],
      [B(5), '要点 6：回帰試験', '回帰試験とは、直した後に、前にできた事も全部確かめ直すことです。直すたびに、4 つとも試します。']],
    paras: [p('<b>機械学習</b>は、見本から分け方を作ります。この回は、正解つきの見本で学ぶ形でした。手がかりは<b>特徴量</b>という数にして渡します。', 0),
      p('<b>学習</b>で中の数を決め、<b>推論</b>でその数を使います。決まりを書き切れる仕事なら、規則で足ります。', B(2)),
      p(`見本に無い書き方では、間違えることがあります。「${HARD}」も、見本を足す前は配送係へ行きました。人が返品係へ戻し、同じ書き方の見本を足します。学習し直したら、<b>回帰試験</b>で全部確かめてから使います。`, B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '見本から学ぶ仕組みを、6 つの要点で説明できる']],
    draw: fixed((t) => { const g = at('rule'), m = at('samples'), b = at('table'), q = at('sheet'); if (!g || !m || !b || !q) return scene();
      // 前のステップの終わりの姿（見本 9 件・直した表・○ 4 つ）のまま移り、変える所は 1 つずつ見せる（25.4）
      const nine = [...SAMPLES, ...ADD_R, ...ADD_D], mid = [470, 316]; // mid：見本と表の間。文が数に変わる所（図の物は 4 個まで。検査 70）
      const tb = t < 950 ? T3 : t < 1950 ? T0 : t < 2080 ? T1 : t < 2210 ? T2 : T3; // 要点 1：0 に戻し、見本から作り直す。その後は、直した表のまま
      const hl = t >= B(2) + 550 && t < B(3) ? 1 : -1, miss = t >= B(4) && t < B(5); // miss：要点 5。見本・表・○は変えず、足す前に間違えた 1 通の行だけを光らせる
      const r = t < B(5) + 250 ? R3 : R3.map((x, i) => (t >= B(5) + 550 + i * 160 ? x : null)); // 要点 6：前の○を消してから、上から 1 問ずつ試し直す
      let s = link(m, b, 96, 100) + link(b, q, 100, 112) + scene({ of: { desk: { got: true }, rule: { hl: t >= B(3) + 500 && t < B(4) ? 'fee' : '' }, samples: { list: nine, st: 99 }, table: { t: tb, hl }, sheet: { r, hl: miss ? [3] : [] } } });
      const below = (ob, w) => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17, term: ob.term }); s += below(g, '規則') + below(m, '見本') + below(b, '中の数') + below(q, '確かめる問い');
      const up = (ob, w, c, term = 'output') => tagS(ob.x, ob === q ? 270 : 290, w, { dot: c, size: 17, term }), hi = (ob, dx = 0) => [ob.x + dx, 316], OUT_L = [104, 316]; // OUT_L：外から来た物は、いつも左の外から入る
      if (t >= 950 && t < 1450) s += up(b, 'はじめから作る', C.gray, 'learn');
      s += send(t, 1450, 480, hi(m, 20), hi(b, -20), '見本 9 件', C.blue, { term: 'sample', marks: [0, 1] });
      // 要点 2：文の封筒が来て、数の札に変わる → 要点 3：その札が表に入り、答えが出る
      s += send(t, B(1), 650, OUT_L, mid, NEW, C.blue) + (t >= B(1) + 700 && t < B(2) ? carry(mid, '特徴量 0・1・0', C.orange, { nums: feat(NEW) }) : '');
      s += send(t, B(2), 500, mid, hi(b, -20), '特徴量 0・1・0', C.orange, { nums: feat(NEW) });
      if (t >= B(2) + 700 && t < B(3)) s += tagS(b.x, 290, '答え：配送係', { dot: C.green, size: 17, term: 'output' }); // 推論：光った行の点で、答えが出る
      s += send(t, B(3), 450, OUT_L, hi(g), '12,000 円', C.blue, { term: 'input', kind: 'order' });
      if (t >= B(3) + 650 && t < B(4)) s += up(g, '送料 0 円', C.green);
      // 要点 5：4 つ目の問いは、見本を足す前は配送係へ行った。札は止まるまで残す（いまは正しいので、○のまま）
      if (miss) s += tagS(q.x, 270, '足す前は、配送係：間違い', { dot: C.red, size: 17, term: 'mark', op: P(t, B(4) + 300, 200) });
      if (t >= B(5) + 250 && t < B(5) + 550) s += up(q, '前の結果を消す', C.gray, 'regress');
      if (t >= B(5) + 550) s += up(q, '4 つとも試す', C.green, 'regress');
      s += note(20, 56, 304, '① 機械学習とは', ['見本から、分け方を', '自分で作る（正解つき）'], C.blue, ap(t, 2320, 350));
      s += note(348, 56, 304, '② 特徴量', ['判断の手がかりを、', '数で表した物'], C.orange, ap(t, B(1) + 1100, 400));
      s += note(676, 56, 304, '③ 学習と推論', ['学習：中の数を決める', '推論：数で答えを出す'], C.orange, ap(t, B(2) + 1100, 400));
      s += note(20, 158, 304, '④ 規則との違い', ['書き切れるなら規則', '言い方が多いなら機械学習'], C.teal, ap(t, B(3) + 1100, 400));
      s += note(348, 158, 304, '⑤ 間違いと、戻す道', ['見本に無い書き方は苦手', '人が戻す道を先に作る'], C.red, ap(t, B(4) + 1250, 400));
      s += note(676, 158, 304, '⑥ 回帰試験', ['直した後に、前にできた', '事も全部確かめ直す'], C.green, ap(t, B(5) + 1250, 400));
      return s; }) };

  const STEPS = [S_WHAT, S_FEAT, S_TRAIN, S_INFER, S_RULE, S_MISS, S_REG, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[id]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：足す見本の数で、点数表と 4 つの答えがどう変わるか ----
  const labTable = (q) => train([...SAMPLES, ...ADD_R.slice(0, q.r), ...ADD_D.slice(0, q.d)]);
  const verdict = (t, x, a) => { const k = pick(t, x); return k < 0 ? '' : k === a ? '（正しい）' : '（間違い）'; }; // 同じ点は、間違いではなく「決められない」
  const shown = (t) => TESTS.map(([x, a]) => { const k = pick(t, x); return k < 0 ? 'tie' : k === a; }); // 板の印：○・×・？（同じ点）
  const ansOf = (t, x) => { const k = pick(t, x); return k < 0 ? '同じ点で、決められない。人が見る' : TEAMS[k]; };
  const lab = { title: '見本を足して、点数表と答えがどう変わるかを確かめる', cam: CAM, layout: {},
    intro: 'はじめの見本は 4 件です。2 つの係の見本を足し、学習し直した時の点数表と、4 つの問いの答えを見ます。',
    params: [{ k: 'r', label: '「届」と書いた返品のメール（返品係）を足す', min: 0, max: 3, step: 1, v: 0, unit: ' 件' }, { k: 'd', label: '「届」と書いた配送のメール（配送係）を足す', min: 0, max: 2, step: 1, v: 0, unit: ' 件' }, { k: 'q', label: '見る問い', min: 0, max: 3, step: 1, v: 3, unit: '', show: (v) => TESTS[v][0] }],
    results(q) { const t = labTable(q), [x, a] = TESTS[q.q]; return [['問い', x, 'say'], ['特徴量', feat(x).join('・')], ['点', sum1(score(t, x))], ['答え', `${ansOf(t, x)}${verdict(t, x, a)}`, 'ans'], ['回帰試験', `${hits(t)} / ${TESTS.length} が正しい`]]; },
    preds: [{ q: '返品係の見本を 1 件だけ足すと、「届いた靴を返品したい」の答えは？', opts: ['配送係のまま', '返品係に変わる', '同じ点になる'], ans: 1, why: '「返品」と「届」の両方で、返品係に 1 点ずつ増える。3 点と 2 点で、返品係が勝つ。', tryit: '返品係の見本を 1 件にして、点を見る' },
      { q: '返品係の見本を 3 件足すと、「明日届く？」の答えは？', opts: ['配送係のまま', '返品係に変わる'], ans: 1, why: '「届」の点が、返品係 3 点・配送係 2 点になる。直したつもりで、前にできた事が壊れる。だから、回帰試験で全部試す。', tryit: '返品係の見本を 3 件、見る問いを「明日届く？」にする。次に、配送係の見本を足して戻す' }],
    draw: inked((q) => { const t = labTable(q), [x, a] = TESTS[q.q], ok = pick(t, x) === a, r = shown(t), tie = r.includes('tie'), n = hits(t);
      return line([[290, 474], [350, 474]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }) + line([[620, 474], [690, 474]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }) + thing('samples', 180, 450, 1, { list: [...SAMPLES, ...ADD_R.slice(0, q.r), ...ADD_D.slice(0, q.d)], st: 99 }) + thing('table', 490, 450, 1.05, { t, hl: feat(x).flatMap((v, i) => (v ? [i] : [])) }) + thing('sheet', 810, 450, 1, { r, hl: [q.q] }) +
        namer('samples', 180, 560, `見本：${SAMPLES.length + q.r + q.d} 件`) + namer('table', 490, 560, '点数表：中の数') + namer('sheet', 780, 560, '確かめる問い') +
        note(40, 40, 440, `問い　${x}`, [`足す前：${sum1(score(T1, x))}`, `いま　：${sum1(score(t, x))}`, [`答え：${ansOf(t, x)}${verdict(t, x, a)}`, ok ? C.green : C.red]], C.blue) + note(520, 40, 440, `回帰試験　${n} / ${TESTS.length}`, [[n === TESTS.length ? 'この 4 つは、全部正しい' : tie ? 'まだ使わない。決められない問いがある' : 'まだ使わない。間違いが残っている', n === TESTS.length ? C.green : C.red], tie ? '？：同じ点。正しい数には入れない' : '1 つの答えだけでなく、全部を見る'], n === TESTS.length ? C.green : C.red); }) };

  // ---- やってみる：誤分類を見つけ、見本を足して直し、回帰試験を通す（この頁の中だけの模擬）。最後に、直した記録が残る ----
  const POOL = [...ADD_R, ...ADD_D]; // 足せる見本。正解は、自分で付ける
  const POOL_WHY = ['「返品したい」と頼んでいる', '届いた靴を返品する話をしている', '「返品します」と書いている', '荷物が届く日を聞いている', '荷物の届け先を変えたいと頼んでいる'];
  const nowTable = (s) => train([...SAMPLES, ...s.tr]);
  const restOf = (s) => ADD_R.filter((_, i) => !s.tr.some((v) => v[2] === i)).length; // 店長に頼まれた返品のメール 3 件のうち、まだ学習していない数
  const fresh = (s) => { const l = s && s.log && s.log[s.log.length - 1]; return l && l[0] === s.tr.length ? l[1] : null; }; // いまの点数表で試した結果。学習し直したら、試すまで無い
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/mail$', who: '店長', req: '返品のメールが、配送係に届いてしまった。間違えた理由を見つけて。直す時は、店に来た返品のメール 3 件を、全部見本に足して。前にできた事が壊れていないかも確かめて、記録を残して。',
    cards: ['test', 'why 1', 'why 2', 'why 3', 'why 4', 'list', 'add 1 返品係', 'learn', 'record', 'reset'], refs: [],
    tasks: [{ t: 'どの問いが間違うかと、そのわけを予想してから見つける（test）', ok: (s) => !!s.f.found }, { t: '間違えたわけを予想してから、点で確かめる（why 問いの番号）', ok: (s) => !!s.f.why }, { t: '返品のメール 3 件で直るかと、そのわけを予想し、正解を付けて足し、学習し直す（list → add 番号 係 → learn）', ok: (s) => !!s.f.learn }, { t: '前にできた事が壊れるかと、そのわけを予想してから、回帰試験を全部通す（test で 4 / 4。壊れたら見本を足す）', ok: (s) => !!s.f.pass }, { t: '記録に何を残すかと、そのわけを予想してから、直した記録を出す（record）', ok: (s) => !!s.f.record }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。test で 4 つの問いを試し、why 番号 で点を見る', k: 'd' }], hist: [], f: {}, add: [], tr: [], log: [], see: -1 }),
    metrics: (s) => ({ say: `見本 ${SAMPLES.length + ((s && s.tr) || []).length} 件`, ans: s && s.add.length === s.tr.length && fresh(s) ? `${fresh(s).filter(Boolean).length} / ${TESTS.length}` : 'まだ試していない' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      const t = nowTable(s), wait = s.add.length !== s.tr.length, rest = restOf(s);
      if (c === 'test') { s.see = -1; const r = check(t), n = hits(t); s.f.found = true; s.f.pass = n === TESTS.length && !rest; s.log.push([s.tr.length, r]); // 先に直した時も、直す前の間違いを並べて見せる
        const prev = s.log.length > 1 ? s.log[s.log.length - 2][1] : null, late = !prev && s.tr.length > 0;
        return { out: [...TESTS.map(([x], i) => o(`${i + 1} ${x} → ${ansOf(t, x)}　${r[i] ? '正しい' : pick(t, x) < 0 ? '正しい数に入れない' : '間違い'}${(prev || (late && R1)) && (prev || R1)[i] && !r[i] ? '（前は正しかった）' : late && !R1[i] && r[i] ? '（直す前は、間違い）' : ''}`, r[i] ? undefined : 'e')), o(`結果：${n} / ${TESTS.length} が正しい`, 'h'), ...(wait ? [o('# 足した見本は、まだ学習していない。learn で学習し直す', 'd')] : n === TESTS.length && rest ? [o(`# 店長の頼みは、返品のメールを 3 件とも足すこと。あと ${rest} 件（list）`, 'd')] : [])] }; }
      m = /^why ([1-4])$/.exec(c);
      if (m) { s.see = +m[1] - 1; const [x, a] = TESTS[s.see], f = feat(x), was = s.tr.length > 0 && R1[+m[1] - 1] === false; if (pick(t, x) !== a || was) s.f.why = true; // 先に直した時も、直す前の点を並べて見せる
        return { out: [o(`${x}　特徴量 ${f.join('・')}`, 'h'), ...WORDS.flatMap((w, i) => (f[i] ? [o(`「${w}」：返品係 ${t[i][0]} 点・配送係 ${t[i][1]} 点`)] : [])), o(`結果：${sum1(score(t, x))} → ${ansOf(t, x)}（正解は${TEAMS[a]}）`, pick(t, x) === a ? 'h' : 'e'), ...(was ? [o(`直す前：${sum1(score(T1, x))} → ${ansOf(T1, x)}（間違い）`, 'e')] : [])] }; }
      if (c === 'list') return { out: [o('足せる見本（正解は、読んで自分で付ける）'), ...POOL.map(([x], i) => o(`${i + 1} ${x}${s.add.some((v) => v[2] === i) ? '（足した）' : ''}`, 'h')), o('# 足し方：add 1 返品係', 'd')] };
      m = /^add ([1-5]) (返品係|配送係)$/.exec(c);
      if (m) { const i = +m[1] - 1, a = TEAMS.indexOf(m[2]); if (s.add.some((v) => v[2] === i)) return { out: [o(`見本 ${i + 1} は、もう足した`, 'e')] };
        if (a !== POOL[i][1]) return { out: [o(`違う。まだ足していない：${POOL[i][0]}`, 'e'), o(`理由：${POOL_WHY[i]}ので、${TEAMS[POOL[i][1]]}の用`, 'h'), o('# 正解を間違えた見本は、間違った分け方を教えてしまう。文をもう一度読む', 'd')] };
        s.add.push([POOL[i][0], a, i]); return { out: [o(`足した：${POOL[i][0]} → ${m[2]}`), o('# まだ点数表は変わっていない。learn で学習し直す', 'd')] }; }
      if (/^add [1-5]$/.test(c)) return { out: [o(`係も書く。例：${c} 返品係 か ${c} 配送係`, 'e')] };
      if (/^add /.test(c)) return { out: [o('番号は 1〜5、係は返品係か配送係。例：add 1 返品係（list で文を読める）', 'e')] };
      if (c === 'learn') { if (!wait) return { out: [o('新しい見本が無い。先に add で足す', 'e')] }; s.tr = s.add.slice(); s.f.pass = s.f.record = false; const n = nowTable(s), rest = restOf(s); if (!rest) s.f.learn = true;
        return { out: [o(`見本 ${SAMPLES.length + s.tr.length} 件で学習し直した`), ...WORDS.map((w, i) => o(`「${w}」：返品係 ${n[i][0]} 点・配送係 ${n[i][1]} 点`, 'h')), o('結果：中の数が変わった。直った所だけでなく、test で全部試す', 'h'), ...(rest ? [o(`# 足していない返品のメールが、あと ${rest} 件ある（list）`, 'd')] : [])] }; }
      if (c === 'record') { if (wait) return { out: [o('まだ記録できない。足した見本を、まだ学習していない。learn → test の順に進める', 'e')] }; if (fresh(s) && s.tr.length && rest) return { out: [o(`まだ記録できない。店に来た返品のメールが、あと ${rest} 件ある（list で見て、add で足す）`, 'e')] }; if (!s.f.pass) return { out: [o('まだ記録できない。test で 4 / 4 になってから出す', 'e')] }; s.f.record = true; const r0 = R1, broke = TESTS.filter((_, i) => R1[i] && s.log.some(([, r]) => !r[i])).map(([x]) => `「${x}」`);
        return { out: [o('直した記録（会社で、そのまま使える形）'), o(`起きた事：「${HARD}」が配送係へ行った`, 'h'), o('わけ：「届」の見本が、配送係だけに片寄っていた', 'h'), o('足した見本：'), ...s.tr.map(([x, a]) => o(`   ${x} → ${TEAMS[a]}`)), o('回帰試験（直す前 → 直した後）：'), ...TESTS.map(([x], i) => o(`   ${x}：${r0[i] ? '○' : '×'} → ${check(t)[i] ? '○' : '×'}`)), ...(broke.length ? [o(`途中で壊れた問い：${broke.join('')} → 見本を足して直した`, 'h')] : [o('気をつける事：返品の見本 3 件だけだと、「明日届く？」が壊れる。配送係の見本も足した', 'h')]), o(`確かめる問いに残した物：「${HARD}」（見本には入れない）`, 'h'), o('次に決める事：間違いに気づいて戻す人・正解を付ける人・試す日・使い始めを決める人', 'h'), o(`結果：${hits(t)} / ${TESTS.length} が正しい形で、記録を残した。次に間違えた時、同じ問いで比べられる`, 'h')] }; }
      if (c === 'reset') { Object.assign(s, { add: [], tr: [], log: [], see: -1 }); s.f.pass = s.f.learn = s.f.record = false; return { out: [o('足した見本を消し、はじめの 4 件で学習した所へ戻した')] }; }
      if (c === 'help') return { out: [o('test ／ why 番号（1〜4） ／ list ／ add 番号 係 ／ learn ／ record ／ reset。例：add 1 返品係')] };
      return { out: [o('使えるのは test・why 番号・list・add 番号 係・learn・record・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const t = nowTable(s), wait = s.add.length !== s.tr.length, last = wait ? [] : fresh(s) || [], pass = last.length > 0 && last.every(Boolean);
      return thing('table', 200, 470, 1.05, { t, hl: s.see >= 0 ? feat(TESTS[s.see][0]).flatMap((v, i) => (v ? [i] : [])) : [] }) + namer('table', 200, 580, '点数表：中の数') + thing('sheet', 590, 470, 1.05, { r: last.length ? shown(t) : [], hl: s.see >= 0 ? [s.see] : last.flatMap((v, i) => (v ? [] : [i])) }) + namer('sheet', 560, 580, '確かめる問い') +
        note(30, 50, 350, `見本　${SAMPLES.length + s.tr.length} 件`, [...SAMPLES, ...s.tr].reduce((a, [, k]) => { a[k]++; return a; }, [0, 0]).map((v, i) => `${TEAMS[i]}：${v} 件`).concat(wait ? [['まだ学習していない見本がある', C.red]] : []), C.blue) +
        note(430, 50, 360, '回帰試験', last.length ? [[`${last.filter(Boolean).length} / ${TESTS.length} が正しい`, last.every(Boolean) ? C.green : C.red], last.every(Boolean) ? (restOf(s) ? `頼まれた返品のメールが、あと ${restOf(s)} 件` : '全部通った。記録を残す') : '間違いの点を why で見る'] : [wait ? 'learn → test の順に進める' : 'test で、4 つの問いを試す'], pass ? C.green : last.length ? C.red : C.gray); }) };

  const quiz = [{ k: 'pick', q: '機械学習の説明として、正しいのは？', opts: ['コンピュータが、見本から、分け方を自分で作ること', '人が「もし〜なら」を全部書いておくこと', '見本を使わず、文の意味を最初から知っていること'], ans: 0, why: '人が書くのは規則。機械学習は、見本から分け方を作る。' },
    { k: 'pick', q: '「返品」「届」「サイズ」が手がかりの時、「サイズが違うので返品」の特徴量は？（この順に、ある 1・ない 0）', opts: ['0・1・0', '1・0・1', '1・1・1'], ans: 1, why: '「返品」と「サイズ」があり、「届」は無い。手がかりを、数で表した物が特徴量。' },
    { k: 'pick', q: '学習で変わる物は？', opts: ['メールの文', '係の名前', 'モデルの中の数'], ans: 2, why: '学習とは、見本を使って、モデルの中の数を決めること。' },
    { k: 'pick', q: '推論の説明として、正しいのは？', opts: ['見本に正解を付けること', '学習したモデルに新しい物を渡し、答えを出させること', '答えを出すたびに、中の数を書き換えること'], ans: 1, why: '推論は、決まった数を使うだけ。賢くするには、見本を足して学習し直す。' },
    { k: 'order', q: '間違えたメールを直す順に並べる', items: ['間違えたわけを、点で確かめる', '正解を付けた見本を足す', '学習し直す', '回帰試験で、前にできた事も全部試す'], shuffled: ['学習し直す', '回帰試験で、前にできた事も全部試す', '間違えたわけを、点で確かめる', '正解を付けた見本を足す'], why: '正しい順は、わけを点で確かめる → 見本を足す → 学習し直す → 全部試す。わけが分かると、足す見本を選べる。' },
    { k: 'pick', q: '見本を足したら、正しい数が 3 / 4 のまま変わらなかった。次にする事は？', opts: ['数が同じなので、そのまま使い始める', 'どの問いが正しく、どれが壊れたかを、1 つずつ見る', '見本を全部消す'], ans: 1, why: '1 つ直って 1 つ壊れると、数は同じになる。回帰試験は、問いごとに前と比べる。' },
    { k: 'pick', q: '機械学習より、規則が向く仕事は？', opts: ['書き方が色々なメールを、係に分ける', '客の声を、ほめ言葉と苦情に分ける', '1 万円以上の注文を、送料 0 円にする'], ans: 2, why: '決まりが 1 つなら、規則で足りる。正しく書けば毎回同じ答えになり、わけもすぐ言える。' },
    { k: 'pick', q: '間違えた 1 通「届いた靴を返品したい」の使い方で、正しいのは？', opts: ['この 1 通を見本に足し、同じ 1 通で、直ったかを確かめる', '確かめる問いに残し、同じ書き方の別のメールを見本に足す', '配送係へ行ったので、配送係の見本として足す'], ans: 1, why: '見本に入れた 1 通で試すと、覚えただけでも正しくなる。別の見本で学ばせてから、残した 1 通で試す。' },
    { k: 'pick', q: '振り分けの AI を使い始める前に、決めておく事は？', opts: ['だれが間違いに気づき、どの係へ戻し、だれが見本を足すか', '見本を増やせば間違いは無くなるので、決める事は無い', '正しく答えた割合だけ。間違えたメールは、数が増えてから考える'], ans: 0, why: '見本に無い書き方では、間違えることがある。だから、人が戻す道を先に作る。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「機械学習とは」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['機械学習とは、コンピュータが、見本から、分け方を自分で作る技術です。今日は、正解つきの見本で学ぶ形を話します。「見本が先生」と覚えてください', 'なぜ要るのか。客のメールは書き方が人によって違い、「もし〜なら」の規則を、人が全部は書き切れないからです', '例えば靴の店です。返品係か配送係かの正解を付けた見本を渡すと、見本に無い「明日届く？」も、配送係へ送れます', 'だから、良い AI を作る近道は、良い見本です。間違えたら同じ書き方の見本を足し、前にできた事も全部試してから使いましょう'], shuffled: ['なぜ要るのか。客のメールは書き方が人によって違い、「もし〜なら」の規則を、人が全部は書き切れないからです', 'だから、良い AI を作る近道は、良い見本です。間違えたら同じ書き方の見本を足し、前にできた事も全部試してから使いましょう', '機械学習とは、コンピュータが、見本から、分け方を自分で作る技術です。今日は、正解つきの見本で学ぶ形を話します。「見本が先生」と覚えてください', '例えば靴の店です。返品係か配送係かの正解を付けた見本を渡すと、見本に無い「明日届く？」も、配送係へ送れます'], why: '正しい順は、機械学習とは → なぜ要るのか → 例えば靴の店 → だから良い見本。結論を先に言うと、聞き手は「見本が先生」を頭に置いて、例を聞ける。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「入れたら、あとは勝手に賢くなりますね」。一番よい答えは？', opts: ['はい。使うほど、中の数がひとりでに良くなるからです。間違えたメールも AI が自分で見つけて直すので、正解を付ける人や、担当の人は要りません', 'いいえ。使うだけでは、中の数は変わらないからです。間違えたわけを調べ、同じ書き方の別のメールに正解を付けて足し、学習し直します。担当の人も決めましょう', 'いいえ。一度作ると、中の数はもう変えられないからです。間違いが増えてきたら、使うのをやめて、別の会社の新しい AI を、初めから買い直しましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。使うだけでは、中の数は変わらない。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「1 通だけ直したいのに、なぜ毎回、全部試すのですか」。一番よい答えは？', opts: ['同じ点を、ほかのメールも使うからです。例えば「届いた靴を返品」を直した時、前は正しかった「明日届く？」が、間違いに変わりました', '決まりなので、理由はありません。例えば急いで直したい日なら、直した 1 通だけを試して、残りの問いは飛ばしてもかまいません', '全部試せば、間違いが二度と起きなくなるからです。例えば見本に無い書き方のメールが来ても、必ず正しい係へ送れるようになります'], ans: 0, why: '回帰試験のわけを、実際の例で言う。試しても、見本に無い書き方の間違いは残る。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる物は、答えるまで描かない。[ステップ, 物, 物の様子]
  const N7 = [...SAMPLES, ...ADD_R], NAME = { person: '人', samples: '見本', mail: 'メール', feat: '手がかり', table: '点数表', rule: '規則', head: 'モデル', sheet: '確かめる問い', desk: '返品係', truck: '配送係' };
  const Q_FIG = [[1, ['person', 'samples', 'head', 'truck']], [2, ['mail', 'feat', 'head'], (a) => ({ feat: { v: a ? [1, 0, 1] : [null, null, null] } })], [3, ['samples', 'table', 'head'], (a) => ({ table: { t: a ? T1 : T0, hl: -1 } })], [4, ['mail', 'table', 'desk', 'truck']], [7, ['samples', 'table', 'sheet'], () => ({ sheet: { r: R1 } })],
    [7, ['samples', 'table', 'sheet'], (a) => ({ samples: { list: N7 }, table: { t: T2 }, sheet: { r: a ? R2 : [] } })], [5, ['rule', 'mail', 'head'], (a) => ({ rule: { ask: !a } })], [6, ['samples', 'table', 'sheet'], () => ({ sheet: { r: R1, hl: [3] } })], [6, ['mail', 'table', 'desk', 'truck']],
    [8, ['rule', 'samples', 'table', 'sheet'], () => ({ sheet: { r: R1 } })], [4, ['mail', 'table', 'desk', 'truck']], [7, ['samples', 'table', 'sheet'], (a) => ({ samples: { list: N7 }, table: { t: T2, hl: 1 }, sheet: { r: a ? R2 : [], hl: a ? [0, 3] : [] } })]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 4 ? [140, 380, 620, 860] : [180, 500, 820], o = { table: { t: T1 }, ...(of ? of(!!ans) : {}) };
    return ids.slice(1).map((_, i) => line([[xs[i] + 92, 434], [xs[i + 1] - 92, 434]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 })).join('') + ids.map((id, i) => thing(id, xs[i], 420, ids.length === 4 ? .84 : .92, o[id] || {}) + namer(id, xs[i], 530, NAME[id])).join('') +
      note(250, 70, 500, '見本から学んで振り分ける', [no === 8 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ai: { t: 'AI', m: ['AI'], d: '人の知的な働きを、コンピュータで実現する技術。' },
    ml: { t: '機械学習', m: ['機械学習'], d: 'コンピュータが、正解つきの見本などのデータから、分け方や当て方を自分で作る技術。' },
    person: { t: '人', m: [], d: '見本 1 件ずつに、正しい係を付ける役。' },
    sample: { t: '見本', m: ['見本'], d: '学習に使う 1 件 1 件の例。この回では、メールの文と、正しい係の組。' },
    model: { t: 'モデル', m: ['モデル'], d: '見本から作った、答えを出す頭。中には、答えを決めるための数が入っている。' },
    mail: { t: 'メール', m: [], d: '客から来た文。これが、振り分ける物（入力）になる。' },
    feature: { t: '特徴量', m: ['特徴量'], d: '判断の手がかりを、数で表した物。この回では、3 つの字が「ある 1・ない 0」。' },
    cue: { t: '手がかり', m: ['手がかり'], d: '答えを決める時に見る所。この回では「返品」「届」「サイズ」の字。' },
    learn: { t: '学習', m: ['学習'], d: '見本を使って、モデルの中の数を決めること。' },
    infer: { t: '推論', m: ['推論'], d: '学習したモデルに新しい物を渡し、答えを出させること。' },
    table: { t: '点数表', m: ['点数表'], d: '手がかりの字ごとに、どの係に何点あるかの表。この例のモデルの中の数。' },
    rule: { t: '規則', m: ['規則'], d: '人が書いた「もし〜なら〜」の決まり。書いた通りにだけ動く。' },
    regress: { t: '回帰試験', m: ['回帰試験'], d: '直した後に、前にできた事も全部、同じ問いで確かめ直すこと。' },
    cost: { t: '費用', m: ['費用'], d: 'かかるお金。学習は時々まとめて、推論は 1 通ごとに少しずつかかる。' },
    input: { t: '入ってくる物', m: ['入ってくる物'], d: 'その場面で、受け取る物。入力とも言う。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'その場面で、できあがる物や答え。出力とも言う。' },
    guide: { t: '指針', m: ['指針'], d: '仕事の進め方の手引き。守る・守らないは、使う会社が決める。' },
    resv: { t: '返品係', m: ['返品係'], d: '返品や交換の用を受ける係。印は、戻る矢印。' },
    deli: { t: '配送係', m: ['配送係'], d: '荷物を届ける用を受ける係。印は、トラック。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-038', tab: '見本から学んで振り分ける', color: C.orange,
    kick: 'AI・機械学習 ・ 第 21 回 ／ 全 251 回', title: '見本から学んで振り分ける',
    goal: '違う係へ届くメールを、見本で直せる。見本から学ぶ仕組みと、直した後の確かめ方を言える',
    metrics: [{ k: 'say', label: '入ってくる物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['人', C.teal], ['入力', C.blue], ['AI がしていること', C.orange], ['出力', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { samples: SAMPLES, addR: ADD_R, addD: ADD_D, tests: TESTS, tables: [T1, T2, T3], hits: [hits(T1), hits(T2), hits(T3)], score, pick, train }, // 頁の中の計算（ai-038.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '機械学習 ＝ コンピュータが、見本から、分け方を自分で作ること。直したら、回帰試験で前にできた事も全部試す' });
})();
