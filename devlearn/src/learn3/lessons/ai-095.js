// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-095：言葉の仕事を見分ける（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：言語処理の教科書（2026 年 8 月の草稿）と、感情分析・BLEU・ROUGE・質問応答・要約の論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-023.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-095.test.ts が確かめる） ----
  // 語の重なり：AI の答えの語が、人の正解に何語あるか。同じ語は、正解にある数までしか数えない（p：適合率、r：再現率、f：F 値）
  const low = (w) => w.toLowerCase(); // 英語の大文字と小文字は、同じ語とみなす
  const over = (c, ref) => { const left = ref.map(low); let hit = 0; for (const w of c) { const i = left.indexOf(low(w)); if (i >= 0) { left.splice(i, 1); hit++; } } const p = hit / c.length, r = hit / ref.length; return { hit, p, r, f: hit ? (2 * p * r) / (p + r) : 0 }; };
  const pct = (x) => Math.round(x * 100);
  // 口コミ 10 件の、[人の札, AI の札]（例の数）
  const REVIEWS = [...Array.from({ length: 6 }, () => ['良い', '良い']), ...Array.from({ length: 3 }, () => ['悪い', '悪い']), ['悪い', '良い']];
  const RV = { n: REVIEWS.length, ok: REVIEWS.filter(([a, b]) => a === b).length, bad: REVIEWS.filter(([a]) => a === '悪い').length, hit: REVIEWS.filter(([a, b]) => a === '悪い' && b === '悪い').length, aiBad: REVIEWS.filter(([, b]) => b === '悪い').length };
  // 「新しい箱を送ります」の訳：人の訳・近い言い方・別の言い方・意味が逆
  const EN = { ref: ['We', 'will', 'send', 'a', 'new', 'box'], near: ['I', 'will', 'send', 'a', 'new', 'box'], far: ['A', 'brand-new', 'box', 'will', 'be', 'shipped'], not: ['We', 'will', 'not', 'send', 'a', 'new', 'box'] };
  const SM = { ref: ['箱', 'の', '破れ', 'が', '一番', '多い'], near: ['箱', 'の', '破れ', 'が', '多い'] };
  // 試す：仕事ごとの、渡す物・人の正解・AI の答え 3 つ（ok：人が読んで、意味が合うか）
  const JOBS = [{ name: '分ける', give: '箱が破れて届いた', board: ['箱が破れて', '届いた'], sp: '', by: 'p', how: '札が、人の札と同じかを見る', ref: ['悪い'], cands: [{ w: ['悪い'], ok: true }, { w: ['不満'], ok: false, out: true }, { w: ['良い'], ok: false }] },
    { name: '訳す', give: '新しい箱を送ります', board: ['新しい箱を', '送ります'], sp: ' ', by: 'p', how: '重なった語 ÷ AI の訳の語', ref: EN.ref, cands: [{ w: EN.near, ok: true }, { w: EN.far, ok: true }, { w: EN.not, ok: false }] },
    { name: '答える', give: '返品は、何日まで？', board: ['返品は、', '何日まで？'], sp: '', by: 'f', how: 'F 値：重なった語 × 2 ÷ 両方の語の合計', ref: ['30', '日', 'まで'], cands: [{ w: ['30', '日', 'まで'], ok: true }, { w: ['30', '日'], ok: true }, { w: ['3', '日', 'まで'], ok: false }] },
    { name: '縮める', give: '今週の報告（3 文）', board: ['相談は 20 件。', '箱の破れが 12 件。', 'ほかは、サイズなど。'], sp: '', by: 'r', how: '重なった語 ÷ 人の要約の語', ref: SM.ref, cands: [{ w: SM.near, ok: true }, { w: ['破れた', '箱', 'の', '相談', 'が', '目立つ'], ok: true }, { w: ['靴', 'の', '破れ', 'が', '一番', '多い'], ok: false }] }];
  const scoreOf = (j, c) => pct(over(JOBS[j].cands[c].w, JOBS[j].ref)[JOBS[j].by]);

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    doc: { k: 'doc', c: C.blue, term: 'doc' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    nxt: { k: 'any', c: C.green, term: 'nxt' },
    cut: { k: 'any', c: C.orange, term: 'want' },
    old: { k: 'any', c: C.teal, term: 'old' },
    p1: { k: 'head', c: C.orange, term: 'solo' },
    p2: { k: 'head', c: C.orange, term: 'big' }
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
  const wl = (w) => [...w].reduce((n, c) => n + (c === ' ' ? .32 : /[wmWM]/.test(c) ? .95 : /[iltfjI]/.test(c) ? .42 : c.charCodeAt(0) < 256 ? .66 : 1), 0); // 字の幅（日本語 1 字を 1 とする）
  const drawDoc = (ob, o = {}) => { BS = ob.s; const g = 5 * (o.gap || 0), rows = o.rows || [['新しい', '？']], n1 = wl(rows[0].join('')), z = Math.max(20, 17 / BS, rows.length > 1 ? 0 : Math.min(28, (214 - 5 * Math.max(1, o.gap || 0) * (rows[0].length - 1)) / n1)), y0 = rows.length > 2 ? 40 : rows.length > 1 ? 55 : 80; let s = '';
    rows.forEach((r, i) => { const len = r.reduce((n, w) => n + wl(w) * z, 0) + g * (r.length - 1), y = y0 + i * 40; let x = Math.max(6, (236 - len) / 2); const xs = [];
      r.forEach((w, j) => { const ww = wl(w) * z, c = (o.lit || {})[`${i}-${j}`]; xs.push([x, x + ww]); s += (c || (o.box && g > 1) ? `<rect x="${x - 1.5}" y="${y - z}" width="${ww + 3}" height="${z * 1.35}" rx="4" fill="${c || C.blue}" opacity="${c ? .55 : .18}"/>` : '') + tx(x, y, w, { z }); x += ww + g; });
      if (i === 0 && o.win) { const [a, n] = o.win, at2 = (v, e) => { const k = Math.min(Math.floor(v), xs.length - 1), m = Math.min(k + 1, xs.length - 1); return xs[k][e] + (xs[m][e] - xs[k][e]) * (v - k); }; s += `<rect x="${at2(a, 0) - 3}" y="${y - z - 4}" width="${at2(a + n - 1, 1) - at2(a, 0) + 6}" height="${z * 1.35 + 8}" rx="6" fill="none" stroke="${C.orange}" stroke-width="4"/>`; } });
    return drawBoard(ob, 236, 142, s, { ...o, c: C.blue }); };
  // 字の表：o.cols＝[[見出し, 真ん中の x], …]、o.rows＝[[字, …], …]、o.w：板の幅
  const drawT = (ob, o = {}) => drawTbl(ob, o.w || 200, o.cols || [['語', 100]], o.rows || [], { ...o, c: ob.c });
  const DRAW = { doc: drawDoc, head: drawHead, any: drawT };

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id) && id !== o.hide).sort((a, b) => at(a).x - at(b).x);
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
  // 板は左の上が高いので、札を右へ寄せて、板の見出しを隠さない。図の右の端は越えない
  const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 9.6 : 17), 0);
  const above = (ob, s, c, y = TOP) => say([ob.k === 'head' ? ob.x : Math.min(ob.x + 74, 984 - (wide(s) + 40) / 2), y], s, c);
  const Z3 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[168, 500, 832][i], 370, s]])); // 板は高く、床は広いので、物ごとに大きさを決める

  const on = (t, i) => t >= B(i) && t < B(i + 1);
  const D3 = (...ids) => ids.map((id) => at(id)).reduce((a, q) => (a && q ? [...a, q] : null), []);
  // 結論の札：注意の 1 文は、1 行目の終わりのすぐ後ろに置く
  const cl = (t, title, line1, more, a0, end = B(5)) => concl(t, end, title, line1, 34 + wide(line1) + 40, more, a0);
  const eg = (t, i, title, lines, c) => note(N3[i - 2], 470, 296, '具体例　' + title, lines, c, ap(t, B(i) + 1100, 400));
  const ends = (q) => ({ a: [q[0].x + 50, 290], z: [q[1].x - 60, 290], out: [q[1].x + 60, 290], y: [q[2].x - 40, 290] });
  const stepN = (t, a, n, d = 300) => Math.max(0, Math.min(n, Math.floor((t - a) / d) + 1)); // a から d ミリ秒ごとに 1 行ずつ

  const T2 = (a, b, rows, o = {}) => ({ w: o.w || 206, cols: [[a, o.x1 || 52], [b, o.x2 || 146]], rows, ...o });
  const one = (h, rows, o = {}) => ({ w: o.w || 206, cols: [[h, (o.w || 206) / 2]], rows: rows.map((x) => [x]), ...o });
  const D = (words, o = {}) => ({ rows: [words], gap: 1.6, box: true, ...o });
  const lit4 = (w, ref) => { const left = ref.map(low), o = {}; w.forEach((x, i) => { const j = left.indexOf(low(x)); if (j >= 0) left.splice(j, 1); o[i < 4 ? `0-${i}` : `1-${i - 4}`] = j >= 0 ? C.green : C.red; }); return o; }; // 重なった語は緑、重ならない語は赤

  // 1：言葉の仕事
  const JOB4 = [['分ける', '悪い'], ['訳す', '英語の文'], ['答える', '箱'], ['縮める', '箱の破れ']];
  const S_JB = { kind: 'intro', short: '4つの仕事', title: '言葉の仕事：渡す文と出てくる物で分けた、AI への頼みの種類', cam: CAM, terms: [], dur: B(6) + 1500,
    aim: '言葉の仕事とは、渡す文と、出てくる物で分けた、AI への頼みの種類',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '客の文', ans: '仕事ごとの答え' },
    now: [[0, '結論：出てくる物で、仕事を分ける', '言葉の仕事とは、渡す文と出てくる物で分けた、AI への頼みの種類です。見分けられると、会社の依頼に合う AI を提案できます。'],
      [B(1), '理由：作り方と測り方が、変わるから', '出てくる物が違うと、練習の見本も、点の付け方も変わります。仕事を取り違えると、合わない AI を選んでしまいます。'],
      [B(2), '具体例：分ける', '「箱が破れて届いた」を渡して、良いか悪いかの札を出させます。「悪い」と出ました。'],
      [B(3), '具体例：訳す', '同じ文を、英語に直させます。「The box arrived torn.」という文が出ました。'],
      [B(4), '具体例：答える', '同じ文と「破れた物は？」という質問を渡します。「箱」と答えました。'],
      [B(5), '具体例：縮める', '同じ文を、短くさせます。「箱の破れ」と出ました。長い文なら、読む時間が減ります。'],
      [B(6), '結論：だから、先に出てくる物を決める', '同じ文でも、欲しい物が違えば、別の仕事です。この 4 つのほかにも、文を書く・探すなどの仕事があります。']],
    paras: [p('<b>結論：</b><b>言葉の仕事</b>とは、渡す文と出てくる物で分けた、AI への頼みの種類です。英語では task（タスク）と言います。人がふだん使う言葉をコンピュータで扱う技術を、<b>自然言語処理</b>と言い、その中の頼みの分け方です。', 0),
      p('<b>理由：</b>会社の依頼は「AI で何とかして」のように、あいまいな事がよくあります。出てくる物を先に決めると、用意する見本と、合格の線の決め方が見えます。', B(1)),
      p('<b>具体例：</b>同じ 1 つの文から、札・英語の文・短い答え・短い文の 4 つが出ました。渡した文は同じで、頼みだけが違います。', B(5)),
      p('<b>結論：</b>この回では、分ける仕事として<b>感情分析</b>、訳す仕事として<b>機械翻訳</b>、答える仕事として<b>質問応答</b>、縮める仕事として<b>文書要約</b>を学びます。', B(6))],
    callout: ['間違えやすい所', '仕事の名前は、使う AI の種類の名前ではありません。1 つの LLM が、4 つの仕事を全部する事もあります。'],
    changes: [['+', '言葉の仕事 4 つを、出てくる物で言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), k = t < B(2) ? 0 : t >= B(6) ? 4 : [2, 3, 4, 5].findIndex((i) => on(t, i)) + (t - B([2, 3, 4, 5].find((i) => on(t, i))) >= 850 ? 1 : 0), cur = t >= B(2) && t < B(6) ? [2, 3, 4, 5].findIndex((i) => on(t, i)) : -1;
      const ask = on(t, 4), nx = w1 ? T2('出る物', '点の付け方', [['札', t >= B(1) + 350 ? '合った数' : '？'], ['文', t >= B(1) + 750 ? '語の重なり' : '？']], { w: 236, x1: 44, x2: 156, hl: t >= B(1) + 750 ? 1 : t >= B(1) + 350 ? 0 : -1 }) : T2('頼み', '出てきた物', JOB4.map(([j, v], i) => [j, i < k ? v : '？']), { w: 236, x1: 44, x2: 156, hl: cur });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc: { rows: ask ? [['箱が破れて届いた'], ['破れた物は？']] : [['箱が破れて'], ['届いた']], lit: ask ? { '1-0': C.yellow } : {} }, head: { lit: (t >= 1400 && t < B(1)) || cur >= 0 }, nxt: nx } }), [d, ask ? '客の文と、質問' : '客の文'], [m, '言葉の AI'], [r, w1 ? '仕事で変わる物' : '頼みと、出てきた物']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '客の文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '出てくる物', C.green, { w: '答え', term: 'nxt' });
      if (w1 && t >= B(1) + 950) s += above(r, '仕事ごとに、違う', C.orange);
      if (cur >= 0) { const b0 = B(cur + 2); s += send(t, b0, 400, a, z, `${JOB4[cur][0]}：頼み`, C.blue, { w: '文', term: 'doc' }) + send(t, b0 + 420, 400, out, y, '出てきた物', C.green, { w: ['札', '英文', '答え', '短い文'][cur], term: 'nxt' }) + (t >= b0 + 950 ? above(r, ['札：悪い', '英語の文', '答え：箱', '短い文：箱の破れ'][cur], C.green) : ''); }
      if (t >= B(6) + 200) s += above(d, '渡した文は、同じ', C.blue);
      s += cl(t, '言葉の仕事 ＝ 渡す文と、出てくる物で分けた、AI への頼みの種類', '分ける・訳す・答える・縮める。先に、欲しい物を決める', 'ほかの仕事もある', undefined, B(6));
      s += reason(t, '出てくる物が違うと、練習の見本も、点の付け方も変わるから', '仕事を取り違えると、合わない AI を選んで、合わない試験で測ってしまう');
      s += [['分ける', ['文 → 札', '例：良い・悪い']], ['訳す', ['文 → 別の言葉の文', '例：日本語 → 英語']], ['答える', ['質問 → 答え', '例：破れた物は？']], ['縮める', ['長い文 → 短い文', '例：会議の記録']]].map(([w, l], i) => note([12, 260, 508, 756][i], 470, 232, '具体例　' + w, l, C.green, ap(t, B(i + 2) + 1100, 400))).join('');
      return s; }) };

  // 2：感情分析
  const SEN = ['良い', '悪い', 'どちらでもない'];
  const S_SA = { kind: 'mech', short: '感情分析', title: '感情分析：書かれた気持ちを、良い・悪いなどに分ける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '感情分析とは、文に書かれた気持ちを、良い・悪いなどの札に分ける仕事',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '口コミ', ans: '気持ちの札' },
    now: [[0, '結論：気持ちを、札に分ける', '感情分析とは、文に書かれた気持ちを、良い・悪いなどの札に分ける仕事です。札の種類は、作る前に人が決めます。'],
      [B(1), '理由：札にすると、数えて並べられるから', '口コミは、読むだけでは比べられません。札が付けば、悪い物が何件かを数え、急ぐ物から順に見られます。'],
      [B(2), '具体例：「軽くて、好き」は良い', '気持ちを表す「好き」が手がかりになり、「良い」の札が付きました。'],
      [B(3), '具体例：「悪くない」も良い', '「悪」の字があっても、打ち消しが付くと意味が変わります。語を 1 つだけ見て決めると、間違えます。'],
      [B(4), '具体例：10 件で、点を付ける', `人の札と比べると、${RV.ok} 件が合い、${pct(RV.ok / RV.n)}% です。でも、本当に悪い口コミは ${RV.bad} 件で、${RV.bad} 件のうち ${RV.hit} 件しか見つけていません。`],
      [B(5), '結論：だから、見逃しも別に数える', '急ぐ客を探すなら、悪い口コミの見逃しを数えます。「さすが、3 日で破れる靴」のような皮肉は、間違えやすい文です。']],
    paras: [p('<b>結論：</b><b>感情分析</b>は、英語の sentiment analysis です。良い・悪いのほかに、星の数や、喜び・怒りなどの札を使う事もあります。', 0),
      p('<b>理由：</b>2002 年の論文は、映画の感想を良い・悪いに分け、話題で分けるより難しいと報告しました。「よく最後まで見られたね」のように、悪い語が 1 つも無い悪口があるからです。', B(3)),
      p('<b>具体例：</b>見本は、文と、人が付けた札の組です。測る時は、第 35 回の表を使います。見つけた悪い口コミ 3 件を、本当に悪い 4 件で割ると 75% で、これが再現率です。', B(4)),
      p('<b>結論：</b>1 つの文に、良い所と悪い所が両方ある事もあります。「靴は好き、箱は最悪」には、靴と箱で別の札を付けるなど、分ける単位を先に決めます。', B(5))],
    callout: ['似た言葉との区別', '話題で分ける（箱の話・サイズの話）のは、感情分析ではありません。感情分析は、気持ちで分けます。声の高さなどから気持ちを読む物は、声の感情分析です。'],
    changes: [['+', '感情分析の札と、見逃しの数え方を決められる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w3 = on(t, 3), w4 = on(t, 4), k1 = w1 ? stepN(t, B(1) + 300, 2, 400) : 0, k4 = t >= B(4) ? stepN(t, B(4) + 250, 3, 300) : 0, got = t < B(1) ? t >= 1850 : w3 ? t >= B(3) + 850 : on(t, 2) ? t >= B(2) + 850 : true;
      const nx = w1 ? T2('札', '件数', [['良い', k1 > 0 ? `${RV.n - RV.aiBad} 件` : '？'], ['悪い', k1 > 1 ? `${RV.aiBad} 件` : '？']], { hl: k1 - 1 }) : t >= B(4) ? T2('人の札', '合った数', [['良い', k4 > 0 ? '6 / 6' : '？'], ['悪い', k4 > 1 ? `${RV.hit} / ${RV.bad}` : '？'], ['全部', k4 > 2 ? `${RV.ok} / ${RV.n}` : '？']], { w: 220, x1: 50, x2: 150, hl: t >= B(5) ? 1 : k4 - 1, bad: k4 > 1 ? [[1, 1]] : [] }) : one('気持ちの札', SEN, { hl: got ? 0 : -1 });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc: w1 || t >= B(4) ? { rows: [['口コミ 10 件']] } : w3 ? D(['悪', 'くない'], { lit: { '0-0': C.red, '0-1': C.green } }) : D(['軽くて、', '好き'], { lit: { '0-1': C.green } }), head: { lit: (t >= 1400 && t < B(1)) || on(t, 2) || w3 || w4 }, nxt: nx } }), [d, '口コミ'], [m, '感情分析の AI'], [r, w1 ? 'AI の札の数' : t >= B(4) ? '人の札と、比べる' : '選ぶ札']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '口コミ', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '札', C.green, { w: '良い', term: 'label' });
      if (w1 && k1 > 1 && t >= B(1) + 950) s += above(r, `急ぐのは、${RV.aiBad} 件`, C.orange);
      for (const [i, w] of [[2, '「好き」が手がかり'], [3, '打ち消しで、意味が逆']]) if (on(t, i)) s += send(t, B(i), 400, a, z, '口コミ', C.blue, { w: '文', term: 'doc' }) + send(t, B(i) + 420, 400, out, y, '札', C.green, { w: '良い', term: 'label' }) + (t >= B(i) + 950 ? above(d, w, i > 2 ? C.orange : C.green) : '');
      if (w4 && k4 > 2 && t >= B(4) + 1000) s += above(r, '悪いは、3 件だけ', C.red);
      if (t >= B(5) + 200) s += above(r, '1 件、見逃した', C.red);
      s += cl(t, '感情分析 ＝ 文に書かれた気持ちを、良い・悪いなどの札に分ける仕事', '札の種類は、先に人が決める。AI は、その中から選ぶ', '皮肉は、間違えやすい');
      s += reason(t, '札にすると、数えて、急ぐ順に並べられるから', '読むだけでは、比べられない。札が付けば、悪い物が何件かが分かる');
      s += eg(t, 2, '気持ちの語', ['軽くて、好き', '→ 良い'], C.green) + eg(t, 3, '打ち消し', ['悪くない', '→ 良い'], C.orange) + eg(t, 4, '10 件の点', [`全部：${RV.ok} / ${RV.n} ＝ ${pct(RV.ok / RV.n)}%`, [`悪い：${RV.hit} / ${RV.bad} ＝ ${pct(RV.hit / RV.bad)}%`, C.red]], C.green);
      return s; }) };

  // 3：機械翻訳
  const enRows = (w) => ({ rows: [w.slice(0, 3), w.slice(3)], gap: 1.6, box: true }), litOf = (w, ref) => { const left = ref.map(low), o = {}; w.forEach((x, i) => { const j = left.indexOf(low(x)); if (j >= 0) left.splice(j, 1); o[i < 3 ? `0-${i}` : `1-${i - 3}`] = j >= 0 ? C.green : C.red; }); return o; };
  const NR = over(EN.near, EN.ref), FA = over(EN.far, EN.ref), NO = over(EN.not, EN.ref);
  const S_MT = { kind: 'mech', short: '機械翻訳', title: '機械翻訳：同じ意味の、別の言葉の文に直す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '機械翻訳とは、ある言葉の文を、同じ意味の別の言葉の文に直す仕事',
    layout: { ...Z3(['doc', .84], ['head', .97], ['nxt', .84]), old: [500, 370, .84] }, metrics: { say: '元の文', ans: '訳した文' },
    now: [[0, '結論：同じ意味の、別の言葉にする', '機械翻訳とは、ある言葉の文を、同じ意味の別の言葉の文に、コンピュータが直す仕事です。'],
      [B(1), '理由：語の置き換えでは、文にならないから', '「送る」は、日本語では文の終わりの方、英語では前の方に来ます。1 語ずつ替えるだけでは、読める文になりません。'],
      [B(2), '具体例：無い語を、足す', '「新しい箱を送ります」には、だれが送るかがありません。英語では「We（私たち）」を足しました。'],
      [B(3), '具体例：見本は、対訳', '見本は、同じ意味の 2 つの文の組で、対訳と言います。「箱が破れた」と「The box was torn」で 1 組です。'],
      [B(4), '具体例：人の訳と、語を比べる', `別の AI は「I will send a new box」と訳しました。${EN.near.length} 語のうち ${NR.hit} 語が人の訳にもあり、重なりは ${pct(NR.p)}% です。`],
      [B(5), '結論：だから、大事な訳は人が見る', '重なりは、おおよその目安です。値段・日付・「しない」の向きが合っているかは、両方の言葉が分かる人が確かめます。']],
    paras: [p('<b>結論：</b><b>機械翻訳</b>は、英語の machine translation で、MT と略します。渡すのは元の言葉の文、出てくるのは訳した文です。', 0),
      p('<b>理由：</b>言葉によって、語の順番も、言わずに済ませる物も違います。だから今の機械翻訳は、文の全部を読んでから、訳を 1 つずつ書きます。第 59 回の Transformer は、もともと翻訳のために作られました。', B(1)),
      p('<b>具体例：</b>人が訳を見る時は、意味が元の文と合うか（忠実さ）と、読みやすいか（自然さ）を、分けて見ます。なめらかな文でも、意味が違う事があるからです。', B(4)),
      p('<b>結論：</b>対訳の少ない言葉や、会社だけの言葉は、訳を間違えやすくなります。品の名前と訳の一覧を用意し、頼む時に一緒に渡すと、そろえやすくなります。', B(5))],
    callout: ['試験での問われ方', '「機械翻訳は、辞書で 1 語ずつ置き換える仕事」は誤りです。語の順番や、足す語もふくめて、同じ意味の文を作ります。'],
    changes: [['+', '機械翻訳の見本と、点の付け方を説明できる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w2 = on(t, 2), w3 = on(t, 3), w4 = t >= B(4), k1 = w1 ? stepN(t, B(1) + 300, 2, 420) : 0, k4 = w4 ? stepN(t, B(4) + 350, 3, 280) : 0, got = t < B(1) ? t >= 1850 : w2 ? t >= B(2) + 850 : true;
      const nx = w1 ? { w: 236, cols: [['語', 34], ['日本語', 104], ['英語', 186]], rows: [['送る', k1 > 0 ? '4 番目' : '？', k1 > 0 ? '3 番目' : '？'], ['箱', k1 > 1 ? '2 番目' : '？', k1 > 1 ? '6 番目' : '？']], hl: k1 - 1 } : w3 ? one('同じ意味の英語', t >= B(3) + 500 ? ['The box', 'was torn.'] : ['？', '？'], { hl: t >= B(3) + 500 ? [0, 1] : -1 }) : w4 ? T2('数える物', '数', [['AI の訳の語', k4 > 0 ? '6' : '？'], ['人の訳にある', k4 > 1 ? String(NR.hit) : '？'], ['重なり', k4 > 2 ? `${pct(NR.p)}%` : '？']], { w: 236, x1: 72, x2: 204, hl: k4 - 1 }) : one('英語の文', got ? ['We will send', 'a new box.'] : ['？', '？'], { hl: got ? (w2 ? 0 : [0, 1]) : -1 });
      const h = at('old'); // 点を付ける時は、真ん中を、人が作った訳に替える
      let s = named(link(d, m, 125, w4 ? 125 : 92) + link(m, r, w4 ? 125 : 92, 125) + scene({ hide: w4 ? 'head' : 'old', of: { old: one('人の訳', ['We will send', 'a new box']), doc: w3 ? { rows: [['箱が破れた。']] } : w4 ? { ...enRows(EN.near), lit: k4 > 1 ? litOf(EN.near, EN.ref) : {} } : { rows: [['新しい', '箱', 'を'], ['送り', 'ます']], gap: 1.6, box: true, lit: w1 ? (k1 > 1 ? { '0-1': C.yellow } : k1 > 0 ? { '1-0': C.yellow } : {}) : {} }, head: { lit: (t >= 1400 && t < B(1)) || w2 }, nxt: nx } }), [d, w4 ? '別の AI の訳' : '日本語の文'], w4 && h ? [h, '人が作った訳'] : [m, '機械翻訳の AI'], [r, w1 ? '文の中の順番' : w3 ? '対訳の、もう片方' : w4 ? '人の訳との重なり' : '訳した文']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '日本語の文', C.blue, { w: '文', term: 'doc' }) + send(t, 1420, 420, out, y, '英語の文', C.green, { w: '訳', term: 'mt' });
      if (w1 && k1 > 1 && t >= B(1) + 950) s += above(r, '順番が、入れ替わる', C.orange);
      if (w2) s += send(t, B(2), 400, a, z, '日本語の文', C.blue, { w: '文', term: 'doc' }) + send(t, B(2) + 420, 400, out, y, '英語の文', C.green, { w: '訳', term: 'mt' }) + (t >= B(2) + 950 ? above(r, 'We を足した', C.green) : '');
      if (w3 && t >= B(3) + 850) s += above(m, '2 つの文で、1 組', C.blue);
      if (on(t, 4) && k4 > 2 && t >= B(4) + 1000) s += above(d, '赤い語は、人の訳に無い', C.red);
      if (t >= B(5) + 200) s += above(d, '意味は、人が見る', C.teal);
      s += cl(t, '機械翻訳 ＝ ある言葉の文を、同じ意味の別の言葉の文に直す仕事', '語の順番や、足す語もふくめて、文を作り直す', '重なりは、目安の点');
      s += reason(t, '語の順番も、言わずに済ませる物も、言葉ごとに違うから', '「送る」は、日本語では後ろ、英語では前。1 語ずつの置き換えでは、文にならない');
      s += eg(t, 2, '無い語を足す', ['だれが？ が無い文', '→ We（私たち）を足す'], C.green) + eg(t, 3, '見本は、対訳', ['箱が破れた。', 'The box was torn.'], C.blue) + eg(t, 4, '点の付け方', [`6 語のうち ${NR.hit} 語が同じ`, `→ 重なり ${pct(NR.p)}%`], C.green);
      return s; }) };

  // 4：質問応答
  const QAF = over(['30', '日'], ['30', '日', 'まで']);
  const S_QA = { kind: 'mech', short: '質問応答', title: '質問応答：質問に、答えそのものを返す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '質問応答とは、質問に、文書ではなく、答えそのものを返す仕事',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '質問', ans: '答え' },
    now: [[0, '結論：質問に、答えを返す', '質問応答とは、質問を渡すと、答えそのものを返す仕事です。「返品は何日まで？」に「30 日まで」と返します。'],
      [B(1), '理由：探した文書を、読む手間が残るから', '第 71 回の情報検索は、合う文書を返します。その中から答えを見つけるのは、人の仕事でした。そこまでを AI がします。'],
      [B(2), '具体例：資料から、抜き出す', '規約を一緒に渡します。「届いた日から 30 日まで」の所から、答えの部分だけを抜き出しました。'],
      [B(3), '具体例：答えの文を、書く', 'LLM は「届いた日から 30 日まで、返せます」のように、答えの文を新しく書く事もできます。'],
      [B(4), '具体例：正解の語と、重なりを数える', `別の AI は「30 日」と答えました。AI の 2 語は 2 つとも正解にあり、正解の 3 語は 2 つ出て、F 値は ${pct(QAF.f)}% です。`],
      [B(5), '結論：だから、元の所も見せる', '答えと一緒に、規約のどこを見たかを出させます。資料に無い時は「分からない」と答えさせ、人へ回します。']],
    paras: [p('<b>結論：</b><b>質問応答</b>は、英語の question answering で、QA と略します。渡す物は質問（と資料）、出てくる物は答えです。', 0),
      p('<b>理由：</b>資料を渡して、それを見て答えさせる形と、資料を渡さず、練習で覚えた事だけで答えさせる形があります。会社の規約のように変わる物は、資料を渡す形にします。覚えた事だけだと、古い答えや、もっともらしい誤りが出るからです。', B(1)),
      p('<b>具体例：</b>点は 2 通りあります。正解と全く同じなら合格にする数え方と、語の重なりから F 値を出す数え方です。第 35 回と同じで、AI の語のうち合った割合が適合率（2 ÷ 2）、正解の語のうち出た割合が再現率（2 ÷ 3）です。F 値は、重なった語の 2 倍を、両方の語の数の合計で割っても出せます（4 ÷ 5）。「30 日」は、全く同じではないので 0 点、F 値では 80% です。', B(4)),
      p('<b>結論：</b>見本は、質問・資料・答えの組です。答えられない質問も試験に入れておくと、知らない事を知らないと言えるかを測れます。', B(5))],
    callout: ['似た言葉との区別', '情報検索は「合う文書」を返し、質問応答は「答え」を返します。文書を探してから答える仕組みは、この 2 つを続けてつないだ物です。'],
    changes: [['+', '検索と質問応答の違いを、出てくる物で言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w2 = on(t, 2), w3 = on(t, 3), w4 = on(t, 4), k1 = w1 ? stepN(t, B(1) + 300, 2, 420) : 0, k4 = w4 ? stepN(t, B(4) + 300, 3, 300) : 0, got = t < B(1) ? t >= 1850 : w2 ? t >= B(2) + 850 : w3 ? t >= B(3) + 850 : true, RL = [['返品は、届いた日'], ['から', '30日まで', '。']];
      const nx = w1 ? T2('仕事', '返す物', [['情報検索', k1 > 0 ? '規約の頁' : '？'], ['質問応答', k1 > 1 ? '30 日まで' : '？']], { w: 226, x1: 56, x2: 164, hl: k1 - 1 }) : w3 ? one('書いた答え', got ? ['届いた日から', '30 日まで、', '返せます'] : ['？', '？', '？'], { hl: got ? [0, 1, 2] : -1 }) : w4 ? T2('見る語', '合った数', [['AI の語', k4 > 0 ? '2 / 2' : '？'], ['正解の語', k4 > 1 ? '2 / 3' : '？'], ['F 値', k4 > 2 ? `${pct(QAF.f)}%` : '？']], { hl: k4 - 1 }) : one('答え', [got ? '30 日まで' : '？', ...(t >= B(5) ? ['規約の 3 条'] : [])], { hl: got ? 0 : -1, bad: [] });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc: w2 || w3 || t >= B(5) ? { rows: RL, lit: { '1-1': C.yellow } } : w4 ? { rows: [['30', '日', 'まで'], ['30', '日']], gap: 1.6, box: true, lit: { '0-0': C.green, '0-1': C.green, '0-2': C.red, '1-0': C.green, '1-1': C.green } } : { rows: [['返品は、'], ['何日まで？']] }, head: { lit: (t >= 1400 && t < B(1)) || w2 || w3 }, nxt: nx } }), [d, w2 || w3 || t >= B(5) ? '渡した規約' : w4 ? '上：正解、下：別の AI の答え' : '客の質問'], [m, '質問応答の AI'], [r, w1 ? '返す物の違い' : w4 ? '重なりの点' : '返ってきた答え']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '質問', C.blue, { w: '質問', term: 'doc' }) + send(t, 1420, 420, out, y, '答え', C.green, { w: '答え', term: 'qa' });
      if (w1 && k1 > 1 && t >= B(1) + 950) s += above(r, '答えまで、返す', C.green);
      for (const [i, w] of [[2, '答えの所を、抜き出した'], [3, '文を、新しく書いた']]) if (on(t, i)) s += send(t, B(i), 400, a, z, '質問と規約', C.blue, { w: '規約', term: 'doc' }) + send(t, B(i) + 420, 400, out, y, '答え', C.green, { w: '答え', term: 'qa' }) + (t >= B(i) + 950 ? above(r, w, C.green) : '');
      if (w4 && k4 > 2 && t >= B(4) + 1000) s += above(d, '「まで」が、足りない', C.red);
      if (t >= B(5) + 200) s += above(r, '元の所も、見せる', C.green);
      s += cl(t, '質問応答 ＝ 質問に、文書ではなく、答えそのものを返す仕事', '資料を渡して、その中から答えさせると、確かめやすい', '資料に無い事は「分からない」と言わせる');
      s += reason(t, '検索だけでは、見つけた文書を読む手間が、人に残るから', '情報検索が返すのは、文書。質問応答は、その中の答えまでを返す');
      s += eg(t, 2, '抜き出す', ['規約の中の', '「30 日まで」を返す'], C.green) + eg(t, 3, '書く', ['届いた日から 30 日まで、', '返せます'], C.green) + eg(t, 4, '点の付け方', ['重なり 2 語 × 2 ÷（2 ＋ 3）', `→ F 値 ${pct(QAF.f)}%`], C.orange);
      return s; }) };

  // 5：文書要約
  const SRC3 = [['相談は 20 件。'], ['箱の破れが 12 件。'], ['ほかは、サイズなど。']], SUR = over(SM.near, SM.ref);
  const S_SU = { kind: 'mech', short: '文書要約', title: '文書要約：大事な所を残して、短くする', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '文書要約とは、大事な所を残して、文を短くする仕事',
    layout: Z3(['doc', .84], ['head', .97], ['nxt', .84]), metrics: { say: '長い文', ans: '短い文' },
    now: [[0, '結論：大事な所を残して、短くする', '文書要約とは、文書の大事な所を残して、短い文にする仕事です。会議の記録や、長い報告を読む時間を減らせます。'],
      [B(1), '理由：切り取るだけでは、大事な所が消えるから', '初めの 1 文だけを残すと、「相談は 20 件」しか分かりません。一番多い困り事の「箱の破れ」が消えました。'],
      [B(2), '具体例：抽出型は、元の文を抜き出す', '元の文から、大事な文をそのまま選ぶやり方を、抽出型と言います。「箱の破れが 12 件。」を選びました。'],
      [B(3), '具体例：生成型は、新しく書き直す', '内容をまとめて、新しい文を書くやり方を、生成型と言います。12 ÷ 20 で「相談の 6 割が、箱の破れ」です。'],
      [B(4), '具体例：人の要約の語が、残ったかを数える', `人の要約の ${SM.ref.length} 語のうち、${SUR.hit} 語が AI の要約に残り、${pct(SUR.r)}% です。この見方を元にした要約の点が、ROUGE（ルージュ）です。`],
      [B(5), '結論：だから、元の文と照らし合わせる', '生成型は、元の文に無い事を足す誤りがあります。数字と名前は、元の文にあるかを確かめてから使います。']],
    paras: [p('<b>結論：</b><b>文書要約</b>は、英語の document summarization です。だれが何のために読むかで、残す所が変わります。頼む時は、読む人と長さを決めて伝えます。', 0),
      p('<b>理由：</b><b>抽出型</b>は、元の文をそのまま使うので、言葉を作り変える誤りが起きにくい代わりに、つながりが悪くなる事があります。前後を切り離して、意味が変わる事もあります。', B(2)),
      p('<b>具体例：</b><b>生成型</b>の要約を人が調べた 2020 年の論文は、試した全てのモデルの要約に、元の文書に無い内容が、かなりの量で混ざっていたと報告しました。今のモデルでも、確かめる係は要ります。', B(3)),
      p('<b>結論：</b>見本は、長い文と、人が書いた要約の組です。翻訳の点では AI の訳の語の数で割りましたが、要約の点では、人の要約の語の数で割ります。大事な語が残ったかを見たいからです。', B(5))],
    callout: ['試験での問われ方', '抽出型は「元の文を選ぶ」、生成型は「新しい文を書く」です。「生成型なら、元の文に無い内容は混ざらない」は誤りです。'],
    changes: [['+', '抽出型と生成型の違いと、確かめる所を言える']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const w1 = on(t, 1), w2 = on(t, 2), w3 = on(t, 3), w4 = on(t, 4), k4 = w4 ? stepN(t, B(4) + 350, 3, 280) : 0, got = t < B(1) ? t >= 1850 : w1 ? t >= B(1) + 500 : w2 ? t >= B(2) + 850 : w3 ? t >= B(3) + 850 : true;
      const nx = w4 ? T2('数える物', '数', [['人の要約の語', k4 > 0 ? String(SM.ref.length) : '？'], ['AI にもある', k4 > 1 ? String(SUR.hit) : '？'], ['残った分', k4 > 2 ? `${pct(SUR.r)}%` : '？']], { w: 236, x1: 72, x2: 204, hl: k4 - 1 }) : one(w1 ? '初めの 1 文' : w2 ? '抜き出した文' : w3 ? '書いた文' : '短い文', got ? (w1 ? ['相談は', '20 件。'] : w2 ? ['箱の破れが', '12 件。'] : w3 ? ['相談の 6 割が、', '箱の破れ'] : ['箱の破れが', '多い']) : ['？', '？'], { hl: got ? [0, 1] : -1 });
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 125) + scene({ of: { doc: w4 ? { rows: [SM.ref, SM.near], gap: 1.2, box: true, lit: k4 > 1 ? { '0-0': C.green, '0-1': C.green, '0-2': C.green, '0-3': C.green, '0-4': C.red, '0-5': C.green, '1-0': C.green, '1-1': C.green, '1-2': C.green, '1-3': C.green, '1-4': C.green } : {} } : { rows: SRC3, lit: w1 ? { '0-0': C.yellow } : w2 ? { '1-0': C.yellow } : w3 ? { '0-0': C.yellow, '1-0': C.yellow } : {} }, head: { lit: (t >= 1400 && t < B(1)) || w2 || w3 }, nxt: nx } }), [d, w4 ? '上：人の要約、下：AI の要約' : '今週の報告'], [m, '文書要約の AI'], [r, w1 ? '切り取っただけの文' : w4 ? 'AI の要約に残った語' : '要約']);
      if (t < B(1)) s += send(t, 950, 420, a, z, '長い文', C.blue, { w: '報告', term: 'doc' }) + send(t, 1420, 420, out, y, '短い文', C.green, { w: '要約', term: 'sum' });
      if (w1 && t >= B(1) + 850) s += above(r, '箱の事が、消えた', C.red);
      for (const [i, w] of [[2, '元の文の、まま'], [3, '新しい言い方']]) if (on(t, i)) s += send(t, B(i), 400, a, z, '長い文', C.blue, { w: '報告', term: 'doc' }) + send(t, B(i) + 420, 400, out, y, '短い文', C.green, { w: '要約', term: 'sum' }) + (t >= B(i) + 950 ? above(r, w, C.green) : '');
      if (w4 && k4 > 2 && t >= B(4) + 1000) s += above(d, '「一番」が、残らなかった', C.red);
      if (t >= B(5) + 200) s += above(d, '数字と名前を、照らす', C.orange);
      s += cl(t, '文書要約 ＝ 大事な所を残して、文を短くする仕事', '抽出型：元の文を選ぶ　生成型：新しい文を書く', '元の文に無い事が、混ざる事がある');
      s += reason(t, '初めを切り取るだけでは、後ろにある大事な所が消えるから', '「相談は 20 件」だけでは、一番多い困り事が分からない。何が大事かを選ぶ');
      s += eg(t, 2, '抽出型', ['元の文を、そのまま選ぶ', '箱の破れが 12 件。'], C.green) + eg(t, 3, '生成型', ['新しい文を、書く', '相談の 6 割が、箱の破れ'], C.green) + eg(t, 4, 'ROUGE の元', ['残った語 ÷ 人の要約の語', `${SUR.hit} ÷ ${SM.ref.length} ＝ ${pct(SUR.r)}%`], C.orange);
      return s; }) };

  // 6：作り方
  const PAIR = [['分ける', '文と札'], ['訳す', '対訳'], ['答える', '質問と答え'], ['縮める', '文と要約']];
  const S_HW = { kind: 'mech', short: '作り方', title: '作り方：見本で専用に作るか、LLM に頼むか', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '言葉の仕事の作り方は、見本で専用に作るか、LLM に頼むかの 2 つ',
    layout: Z3(['p1', .84], ['cut', .84], ['p2', .97]), metrics: { say: '仕事と見本', ans: 'できる仕事' },
    now: [[0, '結論：専用に作るか、LLM に頼む', '言葉の仕事の作り方は、おもに 2 つです。その仕事の見本で専用の AI を作るか、いろいろな仕事をこなす LLM に頼むかです。'],
      [B(1), '理由：見本の形が、仕事ごとに違うから', '専用の AI は、渡した見本の仕事だけを覚えます。別の仕事をさせるには、別の形の見本を集め直します。'],
      [B(2), '具体例：専用なら、文と札で練習する', '口コミと札の組を、例えば 1000 組渡して練習します。札を付ける事だけができる AI になります。'],
      [B(3), '具体例：LLM は、頼む文を替える', '「分けて」「訳して」「答えて」「縮めて」と、頼む文を替えるだけです。1 つの LLM で、4 つとも試せます。'],
      [B(4), '具体例：まず LLM で、小さく試す', '見本を集める前に、LLM で 50 件ほど試します。毎日の件数が多く、仕事が 1 つに決まったら、専用と費用を比べます。'],
      [B(5), '結論：だから、同じ試験で比べる', 'どちらで作っても、測る文は同じにします。LLM に頼む時も、答え合わせ用の見本は要ります。']],
    paras: [p('<b>結論：</b>専用の AI は、第 21 回の、見本から学ぶ作り方です。LLM に頼むのは、第 74 回のプロンプトベース学習です。', 0),
      p('<b>理由：</b>見本は、渡す物と、出てきてほしい物の組です。分けるなら文と札、訳すなら対訳、答えるなら質問（と資料）と答え、縮めるなら長い文と要約になります。', B(1)),
      p('<b>具体例：</b>2 つの間のやり方もあります。学び終えた網を、自分の仕事の見本で少し練習し直す方法で、第 136 回で学びます。1000 組や 50 件は、例の数です。', B(4)),
      p('<b>結論：</b>専用の小さな AI は、社内のコンピュータで動かしやすい物もあります。料金・速さ・データを外へ出せるかも、一緒に比べます。', B(5))],
    callout: ['間違えやすい所', '「LLM なら、見本は 1 つも要らない」は言い過ぎです。練習の見本は無くても試せますが、正しいかを測るための正解は、人が用意します。'],
    changes: [['+', '専用に作るか、LLM に頼むかを、わけを付けて選べる']],
    draw: fixed((t) => { const q = D3('cut', 'p1', 'p2'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x - 45, 290], [m.x + 60, 290]], fx = [[d.x + 45, 290], [r.x - 60, 290]];
      const w1 = on(t, 1), w2 = on(t, 2), w3 = on(t, 3), w4 = on(t, 4), k1 = t < B(1) ? 0 : w1 ? stepN(t, B(1) + 200, 4, 220) : 4, k3 = w3 ? stepN(t, B(3) + 150, 4, 250) : 0;
      const tb = w4 ? T2('見る所', '作り方', [['まず試す', t >= B(4) + 300 ? 'LLM' : '？'], ['件数が多い', t >= B(4) + 700 ? '専用も' : '？']], { w: 226, x1: 60, x2: 172, hl: t >= B(4) + 700 ? 1 : t >= B(4) + 300 ? 0 : -1 }) : T2('仕事', '見本の組', PAIR.map(([j, v], i) => [j, i < k1 ? v : '？']), { w: 236, x1: 44, x2: 156, hl: w1 ? k1 - 1 : w2 ? 0 : w3 ? k3 - 1 : -1 });
      let s = named(link(m, d, 92, 118) + link(d, r, 118, 92) + scene({ of: { cut: tb, p1: { lit: w2 && t >= B(2) + 500 }, p2: { lit: (t >= 1850 && t < B(1)) || w3 || (w4 && t >= B(4) + 300) } } }), [d, w4 ? '選ぶ時に見る所' : '仕事と、見本'], [m, '専用の AI'], [r, 'LLM']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '見本', C.blue, { w: '見本', term: 'pair' }) + send(t, 1420, 420, ...fx, '頼む文', C.blue, { w: '頼み', term: 'prompt' });
      if (w1 && k1 > 3 && t >= B(1) + 1000) s += above(d, '4 つとも、形が違う', C.orange);
      if (w2) s += send(t, B(2), 500, ...dx, '文と札', C.blue, { w: '1000 組', term: 'pair' }) + (t >= B(2) + 700 ? above(m, '分ける事だけ、できる', C.orange) : '');
      if (w3) s += send(t, B(3) + 100, 420, ...fx, '頼む文', C.blue, { w: '頼み', term: 'prompt' }) + (t >= B(3) + 1000 ? above(r, '4 つとも、試せる', C.green) : '');
      if (w4 && t >= B(4) + 950) s += above(r, '初めは、50 件で試す', C.green);
      if (t >= B(5) + 200) s += above(d, '同じ試験で、比べる', C.green);
      s += cl(t, '作り方は 2 つ：見本で専用に作るか、LLM に頼むか', '専用：その仕事だけを覚える　LLM：頼む文で仕事が替わる', 'どちらも、正解で測る');
      s += reason(t, '専用の AI は、渡した見本の仕事だけを覚えるから', '仕事ごとに、見本の形が違う。別の仕事をさせるには、見本を集め直す');
      s += eg(t, 2, '専用に作る', ['口コミと札を 1000 組', '→ 札を付ける AI'], C.orange) + eg(t, 3, 'LLM に頼む', ['「分けて」「訳して」', '頼む文を替えるだけ'], C.green) + eg(t, 4, '選び方', ['まず LLM で 50 件試す', '件数が多ければ専用も'], C.blue);
      return s; }) };

  // 7：測り方
  const S_MS = { kind: 'mech', short: '測り方', title: '測り方：正解が 1 つか、いくつもあるかで変わる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '測り方は、正解が 1 つなら合った割合、いくつもあるなら語の重なりと人の目',
    layout: Z3(['doc', .84], ['old', .84], ['nxt', .84]), metrics: { say: 'AI の答え', ans: '点' },
    now: [[0, '結論：正解の数で、測り方を変える', '測り方は、正解が 1 つなら、合った割合です。正しい言い方がいくつもあるなら、語の重なりと、人の目で見ます。'],
      [B(1), '理由：正しい言い方が、1 つではないから', `「A brand-new box will be shipped」も、正しい訳です。でも、人の訳との重なりは ${pct(FA.p)}% しかありません。`],
      [B(2), '具体例：札は、合ったかどうか', '感情分析の札は、合うか違うかの 2 つです。10 件のうち 9 件が合えば、90% と数えられます。'],
      [B(3), '具体例：訳は、語の重なり', `AI の訳の ${EN.near.length} 語のうち、${NR.hit} 語が人の訳にあり、${pct(NR.p)}% です。この見方を元にした訳の点が、BLEU（ブルー）です。`],
      [B(4), '具体例：意味が逆でも、点は高い', `「will not send」は「送りません」です。意味は逆なのに、${EN.not.length} 語のうち ${NO.hit} 語が重なり、${pct(NO.p)}% になりました。`],
      [B(5), '結論：だから、点と人の目を組にする', '点は、同じ文で前の版と比べる時に使います。お客に出してよいかは、人が意味を読んで決めます。']],
    paras: [p('<b>結論：</b>語の重なりで訳を測る点に、<b>BLEU</b>（ブルー）があります。1 語だけでなく、続いた 2〜4 語の並びも数え、短すぎる訳は点を下げます。この頁の重なりは、1 語ずつだけを数えた、いちばん簡単な形です。', 0),
      p('<b>理由：</b>要約の点には、<b>ROUGE</b>（ルージュ）があります。BLEU の元の考えは、AI の訳の語が人の訳にあるか（適合率）です。ROUGE の元の考えは、人の要約の語が AI の要約に残ったか（再現率）です。', B(1)),
      p('<b>具体例：</b>BLEU の論文（2002 年）は、文 1 つずつの点は人の採点とずれる事があり、たくさんの文の平均で見る物だと書いています。人の訳を何通りか用意すると、別の言い方も拾いやすくなります。', B(3)),
      p('<b>結論：</b>語ではなく意味の近さで比べる点や、LLM に採点させる方法もあります。どれも間違える事があるので、人の採点と合うかを先に確かめます。採点の作り方は、第 115 回で学びます。', B(5))],
    callout: ['試験での問われ方', 'BLEU は機械翻訳、ROUGE は文書要約の点として、よく組で問われます。どちらも、人が作った正解との語の重なりを見ます。意味の正しさは、直には測りません。'],
    changes: [['+', '仕事に合う点を選び、その点の弱い所を言える']],
    draw: fixed((t) => { const q = D3('doc', 'old', 'nxt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const w1 = on(t, 1), w2 = on(t, 2), w3 = on(t, 3), w4 = on(t, 4), i = [1, 2, 3, 4].find((k) => on(t, k)), got = i ? t >= B(i) + 850 : true, cur = w1 ? EN.far : w3 ? EN.near : w4 || t >= B(5) ? EN.not : EN.ref, v = w1 ? FA : w3 ? NR : NO;
      const doc = w2 ? { rows: [['悪い']] } : t < B(1) ? { rows: [['AI の答え']] } : { ...(cur.length > 6 ? { rows: [cur.slice(0, 4), cur.slice(4)], gap: 1.2, box: true } : enRows(cur)), lit: got ? (cur.length > 6 ? lit4(cur, EN.ref) : litOf(cur, EN.ref)) : {} };
      const nx = t < B(1) ? T2('正解', '測り方', [['1 つ', t >= 1450 ? '合った割合' : '？'], ['いくつも', t >= 1850 ? '語の重なり' : '？']], { w: 236, x1: 48, x2: 158 }) : w2 ? T2('10 件', '数', [['合った', got ? '9' : '？'], ['違った', got ? '1' : '？'], ['割合', got ? '90%' : '？']], { hl: got ? 2 : -1 }) : T2('語', '数', [['重なった', got ? String(v.hit) : '？'], ['AI の訳', got ? String(cur.length) : '？'], ['重なり', got ? `${pct(v.p)}%` : '？']], { w: 220, x1: 56, x2: 160, hl: got ? 2 : -1 });
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 125) + scene({ of: { doc, old: w2 ? one('人の札', ['悪い'], { hl: got ? 0 : -1 }) : t < B(1) ? one('正解', ['人が作る']) : one('人の訳', ['We will send', 'a new box']), nxt: nx } }), [d, w2 ? 'AI の札' : t < B(1) ? 'AI の答え' : 'AI の訳'], [m, '人が作った正解'], [r, '点']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, 'AI の答え', C.blue, { w: '答え', term: 'doc' }) + send(t, 1420, 420, ...ex, '点', C.green, { w: '点', term: 'score' });
      if (i) s += send(t, B(i), 400, ...dx, w2 ? '札' : 'AI の訳', C.blue, { w: w2 ? '悪い' : '訳', term: 'doc' }) + send(t, B(i) + 420, 400, ...ex, '点', C.green, { w: '点', term: 'score' }) + (t >= B(i) + 950 ? above(w1 || w4 ? d : r, ['意味は、合っている', '合うか、違うか', '近い言い方', '意味は、逆'][i - 1], [C.green, C.green, C.green, C.red][i - 1]) : '');
      if (t >= B(5) + 200) s += above(d, '意味は、人が読む', C.teal);
      s += cl(t, '正解が 1 つなら合った割合、いくつもあるなら語の重なりと人の目', '札 → 合った割合　訳・要約 → 語の重なり', '点が高くても、意味が逆の事がある');
      s += reason(t, '訳や要約は、正しい言い方がいくつもあるから', `「A brand-new box will be shipped」も正しい訳。でも、人の訳との重なりは ${pct(FA.p)}%`);
      s += eg(t, 2, '札', ['10 件のうち 9 件が合う', '→ 90%'], C.green) + eg(t, 3, 'BLEU の元', ['重なった語 ÷ AI の訳の語', `${NR.hit} ÷ ${EN.near.length} ＝ ${pct(NR.p)}%`], C.green) + eg(t, 4, '意味が逆の訳', ['We will not send …', [`→ 重なり ${pct(NO.p)}%`, C.red]], C.red);
      return s; }) };

  // 8：見分け方
  const KIND = [['気持ちの札', '感情分析'], ['別の言葉', '機械翻訳'], ['答え', '質問応答'], ['短い文', '文書要約']];
  const S_FD = { kind: 'mech', short: '見分け方', title: '見分け方：依頼の「出てくる物」を先に聞く', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '仕事を見分けるには、依頼の人が最後に欲しい物を先に見る',
    layout: Z3(['doc', .84], ['cut', .84], ['nxt', .84]), metrics: { say: '会社の依頼', ans: '仕事の名前' },
    now: [[0, '結論：最後に欲しい物を、先に見る', '見分けるには、出てくる物を先に見ます。気持ちの札なら感情分析、別の言葉なら機械翻訳、答えなら質問応答、短い文なら文書要約です。'],
      [B(1), '理由：依頼の言い方は、ばらばらだから', '「口コミを何とかして」だけでは、仕事が決まりません。「最後に何が手元に欲しいですか」と聞けば、決まります。'],
      [B(2), '具体例：「怒っている客を先に見たい」', '欲しいのは、怒っているかどうかの札です。だから、感情分析です。'],
      [B(3), '具体例：「会議の記録を 3 行で」', '欲しいのは、短い文です。だから、文書要約です。読む人と、残してほしい事も聞いておきます。'],
      [B(4), '具体例：「日本語で読み、悪い数も」', '欲しいのは、日本語の文と、良い・悪いの札の 2 つです。だから、機械翻訳と感情分析です。1 つの依頼に、仕事が 2 つ入る事もあります。'],
      [B(5), '結論：だから、仕事に分けてから選ぶ', '2 つに分けたら、1 つずつ測ります。先の仕事の誤りは、次の仕事に伝わるので、どこで間違えたかを見られるようにします。']],
    paras: [p('<b>結論：</b>聞く事は 3 つです。何を渡せるか、最後に何が欲しいか、それをだれが何に使うか。2 つ目の答えで、仕事の名前が決まります。', 0),
      p('<b>理由：</b>依頼した人は、AI の仕事の名前を知りません。名前で聞かずに、出来上がりの見本を 1 つ書いてもらうと、早く決まります。', B(1)),
      p('<b>具体例：</b>悪い数だけでよいなら、日本語に訳さずに、英語の口コミへ直に札を付けられる AI もあります。仕事を 2 つに分けるか、1 つで済ませるかは、試験の点と費用で決めます。', B(4)),
      p('<b>結論：</b>4 つに当てはまらない依頼もあります。合う文書を探すなら情報検索、案内の文を一から書くなら文章生成です。無理に 4 つへ押し込みません。', B(5))],
    callout: ['間違えやすい所', '渡す物だけで見分けると、間違えます。同じ口コミでも、気持ちの札が欲しければ感情分析、短くしたければ文書要約です。話題や部署で分けるなら、感情分析ではなく、別の分ける仕事です。'],
    changes: [['+', '会社の依頼を、言葉の仕事に分けられる']],
    draw: fixed((t) => { const q = D3('doc', 'cut', 'nxt'); if (!q) return scene(); const [d, m, r] = q, dx = [[d.x + 45, 290], [m.x - 45, 290]], ex = [[m.x + 45, 290], [r.x - 45, 290]];
      const w1 = on(t, 1), i = [2, 3, 4].find((k) => on(t, k)), h = i ? [[0], [3], [1, 0]][i - 2] : [], g1 = i && t >= B(i) + 420, g2 = i && t >= B(i) + 850, asked = w1 && t >= B(1) + 550;
      const doc = i === 2 ? { rows: [['怒っている客を'], ['先に見たい']] } : i === 3 ? { rows: [['会議の記録を'], ['3 行で']] } : i === 4 ? { rows: [['海外の口コミを'], ['日本語で読み、'], ['悪い数も知りたい']] } : w1 && !asked ? { rows: [['口コミを'], ['何とかして']] } : w1 ? { rows: [['最後に、何が'], ['欲しい？']], lit: { '0-0': C.yellow } } : { rows: [['会社の依頼']] };
      let s = named(link(d, m, 125, 125) + link(m, r, 125, 125) + scene({ of: { doc, cut: { ...one('欲しい物は？', KIND.map((k) => k[0])), hl: g1 ? h : t >= 1450 && t < B(1) ? [0, 1, 2, 3] : -1 }, nxt: { ...one('仕事の名前', KIND.map((k) => k[1])), hl: g2 ? h : (t >= 1850 && t < B(1)) || t >= B(5) ? [0, 1, 2, 3] : -1 } } }), [d, asked ? '聞き返す事' : '会社の依頼'], [m, '最後に欲しい物'], [r, '言葉の仕事']);
      if (t < B(1)) s += send(t, 950, 420, ...dx, '依頼', C.blue, { w: '依頼', term: 'req' }) + send(t, 1420, 420, ...ex, '仕事の名前', C.green, { w: '仕事', term: 'job' });
      if (asked && t >= B(1) + 850) s += above(d, '聞けば、決まる', C.green);
      if (i) s += send(t, B(i), 400, ...dx, '依頼', C.blue, { w: '依頼', term: 'req' }) + send(t, B(i) + 420, 400, ...ex, '欲しい物', C.green, { w: ['札', '短い文', '訳と札'][i - 2], term: 'job' }) + (t >= B(i) + 950 ? above(r, ['感情分析', '文書要約', '2 つの仕事の組'][i - 2], i === 4 ? C.orange : C.green) : '');
      if (t >= B(5) + 200) s += above(m, 'ここを、先に見る', C.green);
      s += cl(t, '仕事を見分けるには、最後に欲しい物を、先に見る', '気持ちの札・別の言葉・答え・短い文の、どれか', '仕事が 2 つ入った依頼もある');
      s += reason(t, '依頼の言い方はばらばらで、そのままでは仕事が決まらないから', '「口コミを何とかして」→「最後に、何が手元に欲しいですか」と聞き返す');
      s += eg(t, 2, '怒った客を先に', ['欲しい物：気持ちの札', '→ 感情分析'], C.green) + eg(t, 3, '記録を 3 行で', ['欲しい物：短い文', '→ 文書要約'], C.green) + eg(t, 4, '海外の口コミ', ['欲しい物：日本語の文と札', '→ 機械翻訳＋感情分析'], C.orange);
      return s; }) };

  // 9：まとめ
  const MATOME = [['言葉の仕事', '渡す文と出てくる物で分けた、頼みの種類。最後に欲しい物で見分ける'],
    ['感情分析', '気持ちを、良い・悪いなどの札に分ける。見逃しも数える'],
    ['機械翻訳', '同じ意味の、別の言葉の文に直す。見本は対訳'],
    ['質問応答', '質問に、答えそのものを返す。元の所も見せる'],
    ['文書要約', '大事な所を残して短くする。抽出型と生成型がある'],
    ['作り方と測り方', '専用か LLM か。札は合った割合、文は語の重なりと人の目']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：言葉の仕事を見分ける、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '会社の依頼を言葉の仕事に分け、作り方と測り方を言える',
    layout: { doc: [150, 440, .8], head: [500, 440, .9], nxt: [850, 440, .8] },
    metrics: { say: '客の文', ans: '仕事ごとの答え' },
    now: [[0, '要点 1：言葉の仕事', '言葉の仕事は、渡す文と、出てくる物で分けた頼みの種類です。最後に欲しい物を先に見て、見分けます。'],
      [B(1), '要点 2：感情分析', '感情分析は、気持ちを、良い・悪いなどの札に分けます。全体の点だけでなく、見逃しも数えます。'],
      [B(2), '要点 3：機械翻訳', '機械翻訳は、同じ意味の別の言葉の文に直します。見本は、同じ意味の 2 つの文を組にした対訳です。'],
      [B(3), '要点 4：質問応答', '質問応答は、文書ではなく、答えそのものを返します。資料を渡し、どこを見たかも出させます。'],
      [B(4), '要点 5：文書要約', '文書要約は、大事な所を残して短くします。元の文を選ぶ抽出型と、新しく書く生成型があります。'],
      [B(5), '要点 6：作り方と測り方', '専用に作るか、LLM に頼むかを選びます。札は合った割合、文は語の重なりと人の目で測ります。']],
    paras: [p('<b>感情分析</b>は気持ちの札、<b>機械翻訳</b>は別の言葉の文、<b>質問応答</b>は答え、<b>文書要約</b>は短い文が出てきます。', 0),
      p('点が高くても、意味が逆の事があります。どの仕事でも、お客に出す前に、人が意味を確かめる所を決めておきます。', B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '会社の依頼を、作り方と測り方まで付けて返せる']],
    draw: fixed((t) => { const q = D3('doc', 'head', 'nxt'); if (!q) return scene(); const [d, h, r] = q, y = 290, i = [1, 2, 3, 4].find((k) => on(t, k)), k = t < B(1) ? 0 : i ? i - 1 + (t >= B(i) + 550) : 4;
      const nx = t >= B(5) ? T2('出る物', '測り方', [['札', t >= B(5) + 250 ? '合った割合' : '？'], ['文', t >= B(5) + 600 ? '重なりと人' : '？']], { w: 236, x1: 44, x2: 156, hl: t >= B(5) + 600 ? 1 : 0 }) : T2('頼み', '出てきた物', JOB4.map(([j, v], n) => [j, n < k ? v : '？']), { w: 236, x1: 44, x2: 156, hl: i ? i - 1 : -1 });
      let s = link(d, h, 125, 92) + link(h, r, 92, 125) + scene({ of: { doc: { rows: [['箱が破れて'], ['届いた']] }, head: { lit: (t >= 900 && t < B(1)) || !!i }, nxt: nx } });
      s = [[d, '客の文'], [h, '言葉の AI'], [r, t >= B(5) ? '出る物と、測り方' : '頼みと、出てきた物']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s);
      if (t >= 1300 && t < B(1)) s += above(r, '物で、分ける', C.green, y);
      if (i && t >= B(i) + 700) s += above(r, ['札を付ける', '別の言葉にする', '答えを返す', '短くする'][i - 1], C.green, y);
      if (t >= B(5) + 750) s += above(r, '仕事で、変える', C.green, y);
      const NT = [['① 言葉の仕事', ['渡す文と、出てくる物で分ける', '最後に欲しい物を、先に見る'], C.orange], ['② 感情分析', ['気持ちを、札に分ける', '見逃しも、数える'], C.green], ['③ 機械翻訳', ['同じ意味の、別の言葉の文', '見本は、対訳'], C.green], ['④ 質問応答', ['答えそのものを、返す', '元の所も、見せる'], C.green], ['⑤ 文書要約', ['大事な所を残して、短く', '抽出型と、生成型'], C.green], ['⑥ 作り方と測り方', ['専用に作るか、LLM に頼む', '点と、人の目で測る'], C.blue]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 900, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_JB, S_SA, S_MT, S_QA, S_SU, S_HW, S_MS, S_FD, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：仕事と AI の答えを替え、点と、人が見た正しさがずれる所を探す ----
  const CN = ['近い言い方', '別の言い方', '意味が違う'];
  const LK = (q) => { const j = JOBS[q.j], c = j.cands[q.c]; return { j, c, v: scoreOf(q.j, q.c) }; };
  const lab = { title: '仕事と答えを替えて、点と意味を比べる', cam: CAM, layout: {},
    intro: '言葉の仕事と、AI の答えの種類を替えます。点が高い答えが、いつも正しいかを確かめます。点は 1 語ずつの重なりです。訳すは AI の語の数、縮めるは人の要約の語の数で割り、答えるは F 値（重なった語の 2 倍 ÷ 両方の語の合計）で出します。分けるは、合うか違うかです。',
    params: [{ k: 'j', label: '言葉の仕事', min: 0, max: 3, step: 1, v: 1, unit: '', show: (x) => JOBS[x].name }, { k: 'c', label: 'AI の答え', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => CN[x] }],
    results(q) { const { j, c, v } = LK(q); return [['渡す物', j.give, 'say'], ['人の正解', j.ref.join(j.sp)], ['AI の答え', c.w.join(j.sp)], ['語の重なり', `${v}%`, 'ans'], ['人が見ると', c.out ? '決めた札に無い' : c.ok ? '意味は合う' : '意味が違う']]; },
    preds: [{ q: '仕事は「訳す」。「not」が入って意味が逆の訳は、近い言い方の訳より、点が高い？ 低い？', opts: ['高い', '低い', '同じ'], ans: 0, why: `近い言い方は ${pct(NR.p)}%、意味が逆の訳は ${pct(NO.p)}%。1 語足しただけなので、ほかの語は全部重なる。`, tryit: '仕事を「訳す」にして、答えを「意味が違う」にする' },
      { q: '仕事は「縮める」。意味は合うが、別の言い方で書いた要約の点は、近い言い方より？', opts: ['高い', '同じ', '低い'], ans: 2, why: `近い言い方は ${scoreOf(3, 0)}%、別の言い方は ${scoreOf(3, 1)}%。意味が合っていても、語が違うと点は下がる。`, tryit: '仕事を「縮める」にして、答えを「別の言い方」にする' }],
    draw: inked((q) => { const { j, c, v } = LK(q), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }), two = (w) => (w.length > 4 ? [w.slice(0, 3), w.slice(3)] : [w]).map((x) => x.join(j.sp));
      return l2(290, 392) + l2(610, 712) + thing('doc', 180, y, .84, { rows: j.board.map((x) => [x]) }) + thing('old', 500, y, .84, { ...T2('だれの', '答え', [['AI', two(c.w)[0]], ['', two(c.w)[1] || ''], ['人', two(j.ref)[0]], ['', two(j.ref)[1] || '']], { w: 236, x1: 34, x2: 148 }) }) + thing('nxt', 820, y, .84, T2('見る人', '結果', [['点', `${v}%`], ['人の目', c.out ? '札に無い' : c.ok ? '意味は合う' : '意味が違う']], { w: 236, x1: 44, x2: 156, hl: 1, bad: c.ok ? [] : [[1, 1]] })) +
        namer('doc', 180, 550, '渡した物') + namer('old', 500, 550, 'AI の答えと、人の正解') + namer('nxt', 820, 550, '点と、人の目') +
        note(20, 40, 470, `仕事：${j.name}（${CN[q.c]}）`, [j.how, '人の正解は、1 つだけ用意した'], C.blue) + note(530, 40, 450, `点は ${v}%`, c.out ? ['決めた札に無い言葉なので、数えられない', '頼む文に、札の種類を書いて選ばせる'] : c.ok ? [v >= 80 ? '点も高く、意味も合っている' : '意味は合うのに、点が低い', v >= 80 ? 'このまま、人が最後に読む' : '点だけで落とすと、よい答えを捨てる'] : [v >= 60 ? '点は高いのに、意味が違う' : '点も低く、意味も違う', v >= 60 ? '点だけで選ぶと、誤りを出してしまう' : 'この仕事は、点だけでも見分けやすい'], c.ok && v >= 80 ? C.green : C.red); }) };

  // ---- やってみる：会社の 5 つの依頼を、言葉の仕事に分ける（この頁の中だけの模擬）。最後に、会議に出せる仕分け表が残る ----
  const TASKN = ['感情分析', '機械翻訳', '質問応答', '文書要約'];
  const REQ = [['口コミ 1000 件から、怒っている客を先に見つけたい', ['感情分析'], '欲しいのは、良い・悪いの札'], ['海外の客の問い合わせを、日本語で読みたい', ['機械翻訳'], '欲しいのは、同じ意味の日本語の文'], ['「返品は何日まで？」に、規約を見て答えてほしい', ['質問応答'], '欲しいのは、規約の中の答え'], ['1 時間の会議の記録を、3 行にしてほしい', ['文書要約'], '欲しいのは、大事な所を残した短い文'], ['英語の口コミを日本語で読み、悪い物の数も知りたい', ['機械翻訳', '感情分析'], '欲しいのは、日本語の文と、良い・悪いの札の 2 つ']];
  const TRREF = ['新しい', '箱', 'を', '送って', 'ください'], TRC = { A: ['新しい', '箱', 'を', '送って', 'ほしい', 'です'], B: ['古い', '箱', 'を', '送って', 'ください'] };
  const MEAS = [['合った割合'], ['語の重なり'], ['合った割合', '語の重なり'], ['語の重なり'], []], WHYM = ['札は、合うか違うかの 2 つ。見逃した悪い口コミも、別に数える', '訳は、正しい言い方がいくつもある。人の訳との重なりを見て、意味は人が読む', '答えが短いので、全く同じ割合も、語の重なりの F 値も使える', '要約は、正しい言い方がいくつもある。人の要約の語が残ったかを見て、数字は人が照らす', ''];
  const NGIVE = ['口コミ → 良い・悪いの札', '英語の文 → 日本語の文', '質問と規約 → 答えと、見た所', '会議の記録 → 3 行の文', '英語の口コミ → 日本語の文と札'], done5 = (s) => REQ.every((_, i) => s.a[i]);
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '部長', req: '各部から、AI への依頼が 5 つ来た。どの仕事かを分けて、測り方を付け、会議に出す仕分け表にして。',
    cards: ['list', 'sort 1 感情分析', 'sort 1 文書要約', 'sort 5 感情分析', 'score A', 'score B', 'pick A', 'measure 1 合った割合', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '依頼 5 つを読み、1〜4 がどの仕事かを予想してから分ける（list、sort 番号 仕事）', ok: (s) => [0, 1, 2, 3].every((i) => s.a[i]) }, { t: '依頼 5 には、仕事が 2 つ入っている。何と何かを予想してから分ける（sort 5 仕事＋仕事）', ok: (s) => !!s.a[4] }, { t: '依頼 2 の試しの訳 A と B は、どちらの点が高いかを予想してから比べる（score A と score B）', ok: (s) => !!s.s.A && !!s.s.B }, { t: '係に渡してよい訳は A と B のどちらかを、意味から予想して選ぶ（pick A か pick B）', ok: (s) => !!s.f.pick }, { t: '依頼 1 と 4 の測り方を予想してから決め、仕分け表を出す（measure 番号 測り方、sheet）', ok: (s) => !!s.m[0] && !!s.m[3] && !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。会社の依頼 5 つを、言葉の仕事に分ける', k: 'd' }], hist: [], f: {}, a: {}, s: {}, m: {}, cur: 0 }),
    metrics: (s) => ({ say: '依頼 5 つ', ans: s && s.f ? (s.f.sheet ? '仕分け表' : Object.keys(s.a).length ? '仕分け中' : 'まだ') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      if (c === 'list') return { out: [o('各部からの依頼', 'h'), ...REQ.map(([w], i) => o(`${i + 1}. ${w}${s.a[i] ? `　→ ${s.a[i]}` : ''}`)), o('# 次は sort 番号 仕事。仕事は 感情分析・機械翻訳・質問応答・文書要約', 'd')] };
      m = /^sort (\d+) (\S+)$/.exec(c);
      if (m) { const i = Number(m[1]) - 1, r = REQ[i]; if (!r) return { out: [o('番号は 1〜5 で入れる。例：sort 1 感情分析', 'e')] }; s.cur = i; const got = [...new Set(m[2].split(/[＋+、,]/).filter(Boolean))], bad = got.find((x) => !TASKN.includes(x)); if (bad || !got.length) return { out: [o(`「${bad || m[2]}」という仕事は、この回に無い。感情分析・機械翻訳・質問応答・文書要約 から選ぶ`, 'e')] };
        const hit = got.filter((x) => r[1].includes(x)), all = hit.length === r[1].length && got.length === hit.length;
        if (all) { s.a[i] = r[1].join('＋'); const left = REQ.map((_, n) => n + 1).filter((n) => !s.a[n - 1]); return { out: [o(`正しい：依頼 ${i + 1} は、${s.a[i]}`, 'h'), o(`理由：${r[2]}`), ...(r[1].length > 1 ? [o('順：先に訳し、次に札を付ける。訳の誤りは、札にも伝わる。1 つずつ測る')] : []), o(left.length ? `# 次は、依頼 ${left.join('・')}` : '# 次は score A と score B。依頼 2 の試しの訳を比べる', 'd')] }; }
        if (hit.length === r[1].length) return { out: [o('多すぎる。この依頼に要らない仕事が入っている', 'e'), o(`理由：${r[2]}`), o('# 次の一手：欲しい物に合う仕事だけにする', 'd')] };
        if (hit.length) return { out: [o(`半分は合っている。依頼 ${i + 1} には、仕事がもう 1 つある`, 'e'), o(`理由：${r[2]}`), o('# 次の一手：「＋」でつないで 2 つ書く。例：sort 5 感情分析＋質問応答', 'd')] };
        return { out: [o(`違う。依頼 ${i + 1} は、${got.join('＋')}ではない`, 'e'), o(`理由：${r[2]}`), o('# 次の一手：最後に欲しい物が、札・別の言葉・答え・短い文のどれかを見る', 'd')] }; }
      if (/^sort/.test(c)) return { out: [o('sort 番号 仕事。例：sort 1 感情分析', 'e')] };
      m = /^score ([ABab])$/.exec(c);
      if (m) { const k = m[1].toUpperCase(), w = TRC[k], v = over(w, TRREF); s.s[k] = true; const both = s.s.A && s.s.B;
        return { out: [o(`元の文：Please send a new box.　人の訳：${TRREF.join('')}`), o(`訳 ${k}「${w.join('')}」：${w.length} 語のうち ${v.hit} 語が重なり、${pct(v.p)}%`, 'h'), o(`理由：重ならなかった語は ${w.filter((x) => !TRREF.includes(x)).join('・')}`), o(both ? '# 次は pick A か pick B。点ではなく、意味を読んで選ぶ' : `# 次は score ${k === 'A' ? 'B' : 'A'} と比べる`, 'd')] }; }
      if (/^score/.test(c)) return { out: [o('score 訳。A か B。例：score A', 'e')] };
      m = /^pick ([ABab])$/.exec(c);
      if (m) { const k = m[1].toUpperCase(); if (!s.s.A || !s.s.B) return { out: [o('まだ選べない。score A と score B で、2 つの訳を見てから選ぶ', 'e')] };
        if (k === 'B') return { out: [o('違う。B は、点は 80% で高いが、意味が違う', 'e'), o('理由：new は「新しい」。「古い箱」では、客の頼みと逆になる'), o('# 次の一手：点の低い方の訳を、元の文と読みくらべる', 'd')] };
        s.f.pick = 'A'; return { out: [o('正しい：係に渡してよいのは A', 'h'), o('理由：点は 67% で低いが、意味は元の文と合う。「ください」を「ほしいです」と言い替えただけ'), o('気を付ける事：点は、たくさんの文の平均で、版どうしを比べる時に使う'), o('# 次は measure 1 測り方。測り方は 合った割合・語の重なり', 'd')] }; }
      if (/^pick/.test(c)) return { out: [o('pick 訳。例：pick A', 'e')] };
      m = /^measure (\d+) (\S+)$/.exec(c);
      if (m) { const i = Number(m[1]) - 1, w = m[2]; if (!REQ[i]) return { out: [o('番号は 1〜5 で入れる。例：measure 1 合った割合', 'e')] }; if (!['合った割合', '語の重なり'].includes(w)) return { out: [o(`「${w}」は、この回の測り方に無い。合った割合・語の重なり から選ぶ`, 'e')] }; s.cur = i;
        if (i === 4) return { out: [o('依頼 5 は、仕事が 2 つ。訳は依頼 2、札は依頼 1 と同じ測り方で、別々に測る', 'h'), o('理由：まとめて測ると、訳と札のどちらで間違えたかが分からない')] };
        if (!MEAS[i].includes(w)) return { out: [o(`違う。依頼 ${i + 1} に「${w}」は合わない`, 'e'), o(`理由：${WHYM[i]}`), o('# 次の一手：正解が 1 つか、いくつもあるかを考える', 'd')] };
        s.m[i] = w; return { out: [o(`正しい：依頼 ${i + 1} は「${w}」で測れる`, 'h'), o(`理由：${WHYM[i]}`), o(s.m[0] && s.m[3] ? '# 次は sheet で、会議に出す仕分け表にする' : `# 次は measure ${s.m[0] ? 4 : 1} 測り方`, 'd')] }; }
      if (/^measure/.test(c)) return { out: [o('measure 番号 測り方。例：measure 1 合った割合', 'e')] };
      if (c === 'sheet') { const no = !done5(s) ? 'sort で、依頼 5 つを全部分ける' : !s.f.pick ? 'score と pick で、訳の点と意味を比べる' : !s.m[0] || !s.m[3] ? 'measure で、依頼 1 と 4 の測り方を決める' : ''; if (no) return { out: [o(`まだ出せない。先に ${no}`, 'e')] }; s.f.sheet = true;
        return { out: [o('AI への依頼の仕分け表（会議に出す形）', 'h'), o('目的：5 つの依頼を、出てくる物で分け、合う作り方と測り方を付ける'), ...REQ.map((r, i) => o(`${i + 1}. ${s.a[i]}：${NGIVE[i]}。測り方：${i === 4 ? '訳は語の重なり、札は合った割合と見逃しで、別々に測る' : i === 0 ? '合った割合と、悪い口コミの見逃し（再現率）' : MEAS[i].join('か')}`)),
          o('作り方：まず LLM に頼む文で、依頼ごとに 50 件ずつ試す。正解は人が付ける。件数の多い依頼 1 は、専用の AI とも費用を比べる'), o('点の弱い所：試しの訳では、意味の違う B が 80%、合っている A が 67% だった。点だけで決めない'), o('できない事：皮肉、資料に無い質問、対訳の少ない言葉は、間違えやすい'), o('守る事：客に送る答えは、人が規約と照らしてから出す。訳と要約の数字・名前・「しない」は、元の文と照らす'), o('決める人：合格の線は各部の長、月に 1 度の見直しは AI の係'),
          o('# 件数・担当は例。自分の会社の数に書き替える', 'd'), o('結果：依頼ごとに、何を作り、どう測るかを説明できる表になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, a: {}, s: {}, m: {}, cur: 0 }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('list ／ sort 番号 仕事 ／ score A か B ／ pick A か B ／ measure 番号 測り方 ／ sheet ／ reset。例：sort 1 感情分析')] };
      return { out: [o('使えるのは list・sort・score・pick・measure・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const n = Object.keys(s.a).length, SH = [['口コミから怒って', 'いる客を見つける'], ['海外の問い合わせ', 'を日本語で読む'], ['返品は何日まで？', 'に規約で答える'], ['会議の記録を', '3 行にする'], ['英語の口コミを', '読んで、数える']][s.cur], a = s.a[s.cur];
      return thing('doc', 140, 400, .78, { rows: SH.map((x) => [x]) }) + thing('cut', 410, 400, .78, { ...one('仕事の名前', a ? a.split('＋') : ['？']), hl: a ? a.split('＋').map((_, i) => i) : -1 }) + thing('nxt', 680, 400, .78, T2('訳', '点', [['A', s.s.A ? `${pct(over(TRC.A, TRREF).p)}%` : '？'], ['B', s.s.B ? `${pct(over(TRC.B, TRREF).p)}%` : '？']], { hl: s.f.pick ? 0 : -1 })) +
        namer('doc', 140, 482, `依頼 ${s.cur + 1}`) + namer('cut', 410, 482, '言葉の仕事') + namer('nxt', 680, 482, '依頼 2 の試しの訳') +
        note(24, 40, 772, '部長の頼み', ['5 つの依頼を、言葉の仕事に分け、測り方を付けてほしい'], C.teal) +
        note(20, 506, 780, '決まった事', [`分けた依頼：${n} / 5　　訳：${s.f.pick ?? 'まだ'}　　測り方：${Object.keys(s.m).length ? `依頼 ${Object.keys(s.m).map((x) => Number(x) + 1).join('・')}` : 'まだ'}`], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '「言葉の仕事」を見分ける時、先に見る物は？', opts: ['渡す文の長さ', '最後に欲しい物', '使う AI の値段'], ans: 1, why: '最後に欲しい物で決まる。同じ文でも、札・訳・答え・短い文のどれが欲しいかで、別の仕事になる。' },
    { k: 'pick', q: '感情分析の説明で、正しい物は？', opts: ['口コミを、箱の話・サイズの話のように、話題で分ける', '口コミを、短い文にまとめる', '口コミの気持ちを、良い・悪いなどの札に分ける'], ans: 2, why: '感情分析は、気持ちで分ける。話題で分けるのは、別の分ける仕事。' },
    { k: 'pick', q: '悪い口コミ 5 件のうち、AI が見つけたのは 4 件。悪い口コミの再現率は？', opts: ['80%', '125%', '20%'], ans: 0, why: '4 ÷ 5 ＝ 80%。残りの 1 件は見逃し。全体の点が高くても、別に数える。' },
    { k: 'pick', q: '機械翻訳の AI を作る時の、対訳とは？', opts: ['訳した文だけを集めた物', '同じ意味の、2 つの言葉の文の組', '語と意味を並べた辞書'], ans: 1, why: '対訳は、同じ意味の文の組。片方を渡し、もう片方を正解にして練習する。' },
    { k: 'pick', q: '情報検索と質問応答の違いは？', opts: ['情報検索は合う文書を、質問応答は答えそのものを返す', '情報検索は英語だけ、質問応答は日本語だけで使う', '違いは無く、呼び名だけが違う'], ans: 0, why: '出てくる物が違う。質問応答は、文書を読んで答えを見つける所までをする。' },
    { k: 'pick', q: '「元の文から、大事な文をそのまま選ぶ」文書要約は？', opts: ['生成型', '対訳型', '抽出型'], ans: 2, why: '元の文を選ぶのが抽出型、新しい文を書くのが生成型。' },
    { k: 'pick', q: '生成型の文書要約で、使う前に必ずする事は？', opts: ['数字と名前が、元の文にあるかを照らす', '文の数を、必ず 10 にそろえる', '元の文を、すぐに捨てる'], ans: 0, why: '生成型は、元の文に無い事を足す誤りがある。元の文は、照らすために残す。' },
    { k: 'pick', q: 'BLEU と ROUGE の組み合わせで、正しい物は？', opts: ['BLEU は感情分析、ROUGE は質問応答の点', 'BLEU は文書要約、ROUGE は感情分析の点', 'BLEU は機械翻訳、ROUGE は文書要約の点'], ans: 2, why: 'どちらも、人が作った正解との語の重なりを見る。BLEU は適合率、ROUGE は再現率が元の考え。' },
    { k: 'pick', q: '訳の重なりが 86% と高かった。言える事は？', opts: ['意味も 86% 正しい', '人の訳と、語がよく重なっている', '客に、そのまま送ってよい'], ans: 1, why: '重なりは、語が同じかを見ただけ。「not」が 1 つ入って意味が逆でも、点は高くなる。' },
    { k: 'order', q: '会社の依頼を受けてから、AI を選ぶまでの順に並べる', items: ['最後に欲しい物を、依頼した人に聞く', '言葉の仕事に分ける', '仕事に合う測り方と、正解を用意する', 'LLM に頼む文で、小さく試す', '同じ試験で、専用に作る方法とも比べる'], shuffled: ['LLM に頼む文で、小さく試す', '言葉の仕事に分ける', '同じ試験で、専用に作る方法とも比べる', '最後に欲しい物を、依頼した人に聞く', '仕事に合う測り方と、正解を用意する'], why: '聞く → 分ける → 測り方を決める → 試す → 比べる。測り方を先に決めないと、試しても良し悪しが分からない。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「言葉の AI に、何を頼めるか」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['言葉の AI への頼みは、最後に欲しい物で分けましょう', 'なぜなら、欲しい物が違うと、用意する見本も、点の付け方も変わるからです', '例えば同じ口コミでも、良い・悪いの札が欲しければ感情分析、短くしたければ文書要約です', 'だから、AI の名前を選ぶ前に「最後に何が手元に欲しいか」を、各部に聞く事から始めましょう'], shuffled: ['例えば同じ口コミでも、良い・悪いの札が欲しければ感情分析、短くしたければ文書要約です', '言葉の AI への頼みは、最後に欲しい物で分けましょう', 'だから、AI の名前を選ぶ前に「最後に何が手元に欲しいか」を、各部に聞く事から始めましょう', 'なぜなら、欲しい物が違うと、用意する見本も、点の付け方も変わるからです'], why: '正しい順は、欲しい物で分ける → 見本と点が変わるから → 口コミの例 → だから、各部に聞く。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「翻訳の点が 9 割なら、もう人は要らないですね」。一番よい答えは？', opts: ['はい。9 割なら、残りの 1 割だけ直せば終わりです', 'まだ要ります。点は語の重なりで、意味が逆でも高く出ます。契約や値段の文は、人が元の文と照らしましょう', '点は、大きいほど悪いという意味です。別の AI を買いましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。点が見ていない物を、具体的に言う。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「規約に無い事を聞かれたら、AI は何と答えますか」。一番よい答えは？', opts: ['必ず正しい答えを考え出すので、心配は要りません', '質問した客に、もう聞かないように伝えます', '「分からない」と答えて、人へ回すように頼みます。規約に無い質問も試験に入れて、守れるかを測ります'], ans: 2, why: '質問応答は、資料に無い時の動きを決めておく。決めるだけでなく、試験で確かめる。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「4 つの仕事に、AI を 4 つ作るのですか」。一番よい答えは？', opts: ['初めは 1 つの LLM に、頼む文を替えて試します。件数が多い仕事だけ、専用の AI と費用や点を比べましょう', 'はい。仕事が違えば、必ず別の AI が要ります', 'いいえ。測り方も 1 つにまとめて、全部を同じ点で比べます'], ans: 0, why: 'LLM は、頼む文で仕事を替えられる。ただし、測り方は仕事ごとに変える。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { doc: '渡す文', head: '言葉の AI', nxt: '出てくる物', cut: '欲しい物', old: '人の正解', p1: '専用の AI', p2: 'LLM' };
  const Q1 = (h, n = 2) => one(h, Array.from({ length: n }, () => '？'));
  const PLAIN = { doc: { rows: [['箱が破れて'], ['届いた']] }, nxt: Q1('出てくる物'), cut: Q1('欲しい物', 3), old: Q1('人の正解') };
  const Q_FIG = [[8, ['doc', 'cut'], (a) => ({ doc: { rows: [['会社の依頼']] }, cut: a ? { ...one('先に見る', ['最後に', '欲しい物']), hl: [0, 1] } : PLAIN.cut })], [2, ['doc', 'head', 'nxt'], (a) => (a ? { nxt: { ...one('気持ちの札', SEN), hl: 1 } } : {})],
    [2, ['doc', 'nxt'], (a) => ({ doc: { rows: [['悪い口コミ'], ['5 件']] }, nxt: T2('悪い', '件', [['見つけた', '4'], ['全部', '5'], ['再現率', a ? '80%' : '？']], { w: 220, x1: 56, x2: 160, hl: a ? 2 : -1 }) })], [3, ['doc', 'old'], (a) => ({ doc: { rows: [['箱が破れた。']] }, old: a ? one('組になる文', ['The box', 'was torn.']) : Q1('組になる物') })],
    [4, ['doc', 'nxt'], (a) => ({ doc: { rows: [['返品は、'], ['何日まで？']] }, nxt: T2('仕事', '返す物', [['情報検索', a ? '文書' : '？'], ['質問応答', a ? '答え' : '？']], { w: 226, x1: 56, x2: 164 }) })], [5, ['doc', 'nxt'], (a) => ({ doc: { rows: SRC3, lit: a ? { '1-0': C.yellow } : {} }, nxt: a ? one('抽出型', ['箱の破れが', '12 件。']) : Q1('要約') })],
    [5, ['doc', 'nxt'], (a) => ({ doc: { rows: SRC3, lit: a ? { '0-0': C.yellow, '1-0': C.yellow } : {} }, nxt: one('生成型', ['相談の 6 割が、', '箱の破れ']) })], [7, ['doc', 'old'], (a) => ({ doc: { rows: [['AI の答え']] }, old: T2('点', '仕事', [['BLEU', a ? '機械翻訳' : '？'], ['ROUGE', a ? '文書要約' : '？']], { w: 226, x1: 52, x2: 158 }) })],
    [7, ['doc', 'old'], (a) => ({ doc: { rows: [EN.not.slice(0, 4), EN.not.slice(4)], gap: 1.2, box: true, lit: a ? lit4(EN.not, EN.ref) : {} }, old: one('人の訳', ['We will send', 'a new box']) })], [6, ['p1', 'p2']],
    [9, ['doc', 'head', 'nxt']], [7, ['doc', 'old'], () => ({ doc: { rows: [['AI の訳']] }, old: one('人の訳', ['We will send', 'a new box']) })], [4, ['doc', 'head'], () => ({ doc: { rows: [['規約に無い'], ['質問']] } })], [6, ['p1', 'p2']]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 3 ? [180, 500, 820] : ids.length === 2 ? [310, 690] : [500], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' ? .92 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, '言葉の仕事を見分ける', [no2 === 9 ? '見るの全部を思い出して答える' : `ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    doc: { t: '渡す文', m: [], d: 'AI に読ませる文。口コミ・質問・規約・報告など。' },
    llm: { t: '言葉の AI', m: [], d: '文を受け取り、札・訳・答え・短い文などを出す AI。' },
    big: { t: 'LLM', m: ['LLM'], d: '次に来る語を当てることを、大量の文で学んだ大きな網。頼み方を替えると、いろいろな仕事をする。' },
    solo: { t: '専用の AI', m: ['専用の AI'], d: '1 つの仕事の見本だけで練習し、その仕事だけをする AI。' },
    nxt: { t: '出てくる物', m: ['出てくる物'], d: 'AI が出した札・訳・答え・短い文や、それに付けた点。' },
    job: { t: '言葉の仕事', m: ['言葉の仕事'], d: '渡す文と出てくる物で分けた、AI への頼みの種類。英語ではタスク。' },
    nlp: { t: '自然言語処理', m: ['自然言語処理'], d: '人がふだん使う言葉を、コンピュータで扱う技術。' },
    label: { t: '札', m: [], d: '文に付ける、良い・悪いなどの印。種類は、先に人が決める。' },
    sa: { t: '感情分析', m: ['声の感情分析', '感情分析'], d: '文に書かれた気持ちを、良い・悪いなどの札に分ける仕事。' },
    mt: { t: '機械翻訳', m: ['機械翻訳'], d: 'ある言葉の文を、同じ意味の別の言葉の文に、コンピュータが直す仕事。' },
    para: { t: '対訳', m: ['対訳'], d: '同じ意味の、2 つの言葉の文を組にした物。翻訳の練習の見本になる。' },
    qa: { t: '質問応答', m: ['質問応答'], d: '質問に、文書ではなく、答えそのものを返す仕事。' },
    ir: { t: '情報検索', m: ['情報検索'], d: 'たくさんの文書から、頼みに合う物を探して、順に並べる仕事。' },
    sum: { t: '文書要約', m: ['文書要約'], d: '大事な所を残して、文を短くする仕事。' },
    ext: { t: '抽出型', m: ['抽出型'], d: '元の文から、大事な文をそのまま選ぶ要約のやり方。' },
    abs: { t: '生成型', m: ['生成型'], d: '内容をまとめて、新しい文を書く要約のやり方。' },
    gen: { t: '文章生成', m: ['文章生成'], d: '返事や案内のように、新しい文を作る仕事。' },
    score: { t: '点', m: ['語の重なり'], d: 'AI の答えが、人の正解とどれだけ合うかを表す数。' },
    old: { t: '人の正解', m: [], d: '人が用意した、正しい札・訳・答え・要約。AI の答えと比べる。' },
    bleu: { t: 'BLEU', m: ['BLEU'], d: '機械翻訳の点。AI の訳の語の並びが、人の訳にどれだけあるかを見る。' },
    rouge: { t: 'ROUGE', m: ['ROUGE'], d: '文書要約の点。人の要約の語が、AI の要約にどれだけ残ったかを見る。' },
    prec: { t: '適合率', m: ['適合率'], d: 'AI が出した物のうち、合っていた割合。' },
    rec: { t: '再現率', m: ['再現率'], d: '見つけてほしい物のうち、AI が出せた割合。低いほど、見逃しが多い。' },
    fval: { t: 'F 値', m: ['F 値'], d: '見つけた物の正しさと、見逃しの少なさを、1 つにまとめた点。' },
    prompt: { t: '頼む文', m: ['プロンプトベース学習', '頼む文'], d: 'LLM に渡す頼みの文。形を変えると、違う仕事をさせられる。' },
    pair: { t: '見本', m: [], d: '渡す物と、出てきてほしい物の組。練習や、答え合わせに使う。' },
    want: { t: '欲しい物', m: [], d: '依頼した人が、最後に手元に欲しい物。ここから、仕事の名前が決まる。' },
    req: { t: '会社の依頼', m: [], d: '各部の人が、AI にしてほしい事。言い方は、ばらばら。' },
    tf: { t: 'Transformer', m: ['Transformer'], d: '文の全部の語どうしを、一度に見くらべる網。今の LLM の土台。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-095', tab: '言葉の仕事を見分ける', color: C.orange,
    kick: 'AI・機械学習 ・ 第 75 回 ／ 全 251 回', title: '言葉の仕事を見分ける',
    goal: '会社の依頼を、言葉の仕事に分け、合う作り方と測り方を付けて、会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['文・頼み', C.blue], ['いま見ている所', C.yellow], ['AI がしていること', C.orange], ['出てきた物・答え', C.green], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { over, REVIEWS, EN, JOBS, scoreOf }, // 頁の中の計算（ai-095.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '言葉の仕事は、最後に欲しい物で見分ける。札は合った割合、訳や要約は語の重なりと人の目で測る' });
})();
