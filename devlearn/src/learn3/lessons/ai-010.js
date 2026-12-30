// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-010：分ける AI を評価する（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：scikit-learn の手引き（分類の指標）、機械学習の入門講座（混同行列・適合率と再現率・ROC と AUC）。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-063.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-010.test.ts が確かめる） ----
  // 検品する 20 足。[AI が付けた「傷らしさ」の点, 本当に傷があるか（1 あり・0 なし）]。並びは、棚に置いた順
  const SHOES = [[20, 0], [90, 1], [10, 0], [45, 0], [5, 0], [70, 0], [15, 0], [60, 1], [10, 0], [25, 0], [5, 0], [40, 0], [20, 0], [80, 1], [15, 0], [30, 1], [10, 0], [55, 0], [5, 0], [35, 0]];
  const CUT = 50, NEVER = 101, ALWAYS = 0; // 境目：この点以上なら「傷あり」と答える。NEVER：全部「傷なし」、ALWAYS：全部「傷あり」
  const count = (cut) => { const n = (d, y) => SHOES.filter(([p, g]) => g === d && (p >= cut) === !!y).length; return { tp: n(1, 1), fn: n(1, 0), fp: n(0, 1), tn: n(0, 0) }; };
  // 割合。割る数が 0 の時は、計算できないので null
  const div = (a, b) => (b ? a / b : null);
  const rates = (m) => ({ acc: div(m.tp + m.tn, m.tp + m.tn + m.fp + m.fn), pre: div(m.tp, m.tp + m.fp), rec: div(m.tp, m.tp + m.fn), f: div(2 * m.tp, 2 * m.tp + m.fp + m.fn) });
  const CUTS = Array.from({ length: 21 }, (_, i) => i * 5); // 試すで選べる境目
  // 損の合計が一番小さい境目（同じ損なら、全部返す）
  const best = (miss, alarm) => { const v = CUTS.map((c) => loss(count(c), miss, alarm)), m = Math.min(...v); return CUTS.filter((_, i) => v[i] === m); };
  const loss = (m, miss, alarm) => m.fn * miss + m.fp * alarm;
  // AUC：傷ありと傷なしを 1 足ずつ選ぶ組のうち、傷ありの点の方が高い組の割合（同じ点は半分と数える）
  const BADS = SHOES.filter((s) => s[1]).map((s) => s[0]), GOODS = SHOES.filter((s) => !s[1]).map((s) => s[0]);
  const PAIRS = BADS.length * GOODS.length, WINS = BADS.flatMap((b) => GOODS.map((g) => (b > g ? 1 : b === g ? .5 : 0))).reduce((a, b) => a + b, 0), AUC = WINS / PAIRS;
  // ROC 曲線の点：[誤報の割合, 見つけた割合]。境目を上から下へ動かした順
  const rocAt = (cut) => { const m = count(cut); return [m.fp / GOODS.length, m.tp / BADS.length]; };
  const ROC = [NEVER, ...[...new Set(SHOES.map((s) => s[0]))].sort((a, b) => b - a)].map(rocAt);
  // 靴の種類を当てる別の AI：[種類, 足数, 当たり]
  const KINDS = [['運動靴', 12, 12], ['革靴', 6, 3], ['長靴', 2, 0]];
  const MICRO = KINDS.reduce((s, k) => s + k[2], 0) / KINDS.reduce((s, k) => s + k[1], 0), MACRO = KINDS.reduce((s, k) => s + k[2] / k[1], 0) / KINDS.length;
  const pc = (v) => (v === null ? '計算できない' : `${Math.round(v * 100)}%`), yen = (n) => `${n.toLocaleString('en-US')} 円`;
  const M50 = count(CUT), R50 = rates(M50), M0 = count(ALWAYS), R0 = rates(M0), MN = count(NEVER), RN = rates(MN), M80 = count(80), R80 = rates(M80), M30 = count(30), R30 = rates(M30);
  const MISS = 5000, ALARM = 300; // 例の損：見逃し 1 足、誤報 1 足

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    shoes: { k: 'shoes', c: C.blue, term: 'shoes' },
    head: { k: 'head', c: C.orange, term: 'ai' },
    score: { k: 'score', c: C.green, term: 'score' },
    cm: { k: 'cm', c: C.orange, term: 'cm' },
    guest: { k: 'person', c: C.teal, term: 'guest' },
    staff: { k: 'person', c: C.teal, term: 'staff' },
    line: { k: 'line', c: C.orange, term: 'cut' },
    roc: { k: 'roc', c: C.green, term: 'roc' },
    pre: { k: 'score', c: C.green, term: 'pre' },
    rec: { k: 'score', c: C.green, term: 'rec' },
    two: { k: 'score', c: C.green, term: 'rates' },
    f1: { k: 'score', c: C.green, term: 'f1' },
    auc: { k: 'score', c: C.green, term: 'auc' },
    mic: { k: 'score', c: C.green, term: 'micro' },
    mac: { k: 'score', c: C.green, term: 'macro' },
    kinds: { k: 'kinds', c: C.blue, term: 'kinds' }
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
  // 靴の絵（横から見た 32 × 20）。傷のある靴は黄色で、ひびの線が入る
  const shoe = (x, y, bad, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M2 2h9c2 5 9 6 15 8c4 1.500 5 3 5 6H2Z" fill="${bad ? C.yellow : C.blue}" stroke="${INKC}" stroke-width="1.500" stroke-linejoin="round"/><path d="M1 16.500h31v3H1Z" fill="#fffdf8" stroke="${INKC}" stroke-width="1.300"/>${bad ? `<path d="M6 4l4 4l-4 3l5 4" fill="none" stroke="${RED}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
  // 棚の 20 足。o.ring：色を付ける足数（はじめから）、o.cut：その境目で答えた時の当たり外れ、o.only：色を付ける靴の番号、o.stop：止めた靴だけに枠を付ける
  const okAt = (i, cut) => (SHOES[i][0] >= cut) === !!SHOES[i][1];
  const drawShoes = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 236, 142, SHOES.map(([, g], i) => { const x = 11 + (i % 5) * 43.500, y = 9 + Math.floor(i / 5) * 32, on = o.only ? o.only.includes(i) : i < (o.ring || 0), ok = okAt(i, o.cut ?? CUT);
    return (on ? `<rect x="${x - 2}" y="${y - 1}" width="42" height="28" rx="5" fill="${ok ? C.green : C.red}" opacity="${ok ? .3 : .55}"/>` : '') + shoe(x + 3, y + 3, g); }).join(''), { ...o, c: C.blue }); };
  // 混同行列：行が本当、列が AI の答え。o.m：足数、o.n：入れた箱の数（tp・tn・fn・fp の順）、o.hot：光らせる箱、o.names：箱の名前を出す
  const drawCm = (ob, o = {}) => { BS = ob.s; const m = o.m || M50, X = [74, 153], Y = [38, 88], box = { tp: [0, 0], fn: [1, 0], fp: [0, 1], tn: [1, 1] }, nm4 = { tp: '真陽性', fn: '偽陰性', fp: '偽陽性', tn: '真陰性' };
    return drawBoard(ob, 236, 142, `<rect x="74" y="8" width="156" height="30" fill="${C.orange}" opacity=".35"/><rect x="7" y="38" width="67" height="98" fill="${C.blue}" opacity=".25"/>` + tx(113, 30, '傷あり', { a: 'middle' }) + tx(191, 30, '傷なし', { a: 'middle' }) + tx(40, 70, '傷あり', { a: 'middle' }) + tx(40, 120, '傷なし', { a: 'middle' }) +
      Object.entries(box).map(([k, [c, r]]) => { const good = k[0] === 't', open = (o.open || ['tp', 'tn', 'fn', 'fp']).includes(k), hot = (o.hot || []).includes(k), named = (o.names || []).includes(k), cx = X[c] + 39, y = Y[r];
        return `<rect x="${X[c] + 1}" y="${y + 1}" width="76" height="47" rx="4" fill="${good ? C.green : C.red}" opacity="${hot ? .6 : open ? .22 : 0}"/>` + (named ? tx(cx, y + 20, nm4[k], { a: 'middle' }) : '') + tx(cx, y + (named ? 43 : 33), open ? String(m[k]) : '？', { a: 'middle', z: 23 }); }).join('') +
      `<path d="M7 38H230M7 87H230M74 8V136M152 8V136" stroke="${INKC}" stroke-width="1.400"/>`, { ...o, c: C.orange }); };
  // 点の並び：左 0 点・右 100 点。上が傷あり、下が傷なし。o.cut：境目の線
  const lx = (v) => 14 + v * 2.080;
  const drawLine = (ob, o = {}) => { BS = ob.s; const seen = {}, cut = o.cut ?? CUT;
    return drawBoard(ob, 236, 142, `<rect x="${lx(cut)}" y="8" width="${Math.max(0, 230 - lx(cut))}" height="122" fill="${C.orange}" opacity=".25"/>` + (o.small ? '' : tx(10, 28, '傷あり') + tx(10, 84, '傷なし')) + `<path d="M10 130H228M10 62H228" stroke="${INKC}" stroke-width="1.400"/>` +
      SHOES.map(([v, g]) => { const k = `${g}-${v}`, n = (seen[k] = (seen[k] || 0) + 1) - 1, y = (g ? 50 : 121) - n * 12, ok = (v >= cut) === !!g; return `<circle cx="${lx(v)}" cy="${y}" r="6" fill="${g ? C.yellow : C.blue}" stroke="${ok || o.plain ? INKC : RED}" stroke-width="${ok || o.plain ? 1.400 : 3.400}"/>`; }).join('') +
      `<path d="M${lx(cut)} 8V134" stroke="${C.orange}" stroke-width="4.500" stroke-linecap="round"/>`, { ...o, c: C.orange }); };
  // ROC 曲線：横が誤報の割合、縦が見つけた割合。o.n：引いた点の数、o.dot：いまの境目の点、o.area：線の下を塗る、o.pair：斜めの線（当てずっぽう）
  const rx = (v) => 26 + v * 190, ry = (v) => 128 - v * 108;
  const drawRoc = (ob, o = {}) => { const n = o.n ?? 0, pts = ROC.slice(0, n), d = pts.map(([a, b], i) => (i ? `L${rx(a)} ${ry(b)}` : `M${rx(a)} ${ry(b)}`)).join(''), e = pts.at(-1);
    return drawBoard(ob, 236, 142, `<path d="M26 20H216V128M121 20V128M26 74H216" fill="none" stroke="${INKC}" stroke-width="1.200" opacity=".4"/><path d="M26 12V128H224" fill="none" stroke="${INKC}" stroke-width="2.200"/>` + (o.area && e ? `<path d="${d}L${rx(e[0])} ${ry(0)}L${rx(0)} ${ry(0)}Z" fill="${C.green}" opacity="${.35 * o.area}"/>` : '') + (o.pair ? `<path d="M26 128L216 20" stroke="${INKC}" stroke-width="2" stroke-dasharray="5 6" opacity=".6"/>` : '') +
      (d ? `<path d="${d}" fill="none" stroke="${C.green}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"/>` : '') + (o.dots || []).map(([a, b]) => `<circle cx="${rx(a)}" cy="${ry(b)}" r="7.500" fill="${C.orange}" ${SK}/>`).join(''), { ...o, c: C.green }); };
  // 種類ごとの当たり。o.n：割合を出した種類の数
  const drawKinds = (ob, o = {}) => drawTbl(ob, 214, [['種類', 44], ['足数', 115], ['当たり', 176]], KINDS.map(([k, a, b]) => [k, String(a), String(b)]), o);
  // 結果の板：rows＝[[名前, 字, 色], …]
  const drawScore = (ob, o = {}) => { BS = ob.s; const r = o.rows || [], w = 170; return drawBoard(ob, w, 142, tx(w / 2, 28, o.t || '遠さ', { a: 'middle' }) + `<path d="M10 38H${w - 10}" stroke="${INKC}" stroke-width="1.4"/>` + r.map(([a, b, c], i) => tx(12, (r.length > 2 ? 67 : 75) + i * 29, a) + tx(w - 12, (r.length > 2 ? 67 : 75) + i * 29, b, { a: 'end', c: c || INKC })).join(''), { ...o, c: C.green }); };
  const DRAW = { shoes: drawShoes, person: drawPerson, head: drawHead, score: drawScore, cm: drawCm, line: drawLine, roc: drawRoc, kinds: drawKinds };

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
  // 靴が渡る：札に靴の絵を描く（B-15）
  const sendShoe = (t, a, d, from, to, bad, w, o = {}) => { const k = P(t, a, d); if (t < a || (k >= 1 && !o.keep)) return ''; const q = arc(from, to, 0, k), g = [q[0], q[1] - 18], L = localProj(g[0], g[1], .62);
    return `<g data-term="shoes" style="cursor:help">${rprism(rrectPts(-50, -4, 100, 8, 3), 0, 50, C.blue, { topPct: 30, shadow: false }, L)}${onFront(L, -50, 4, 50, .62, `<rect x="3" y="3" width="94" height="44" rx="3" fill="#fffdf8" ${SK}/>` + shoe(17, 4, bad, 2))}${say(q, w, bad ? C.yellow : C.blue, 1, '')}</g>`; };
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
  // 20 足・AI・結果の 3 つを、いつも同じ所に並べる
  const L3 = (a, b, c) => Z3(a, b, c);
  const ALL20 = SHOES.map((_, i) => i), BAD_I = ALL20.filter((i) => SHOES[i][1]), MISS_I = ALL20.filter((i) => SHOES[i][1] && SHOES[i][0] < CUT), FALSE_I = ALL20.filter((i) => !SHOES[i][1] && SHOES[i][0] >= CUT);
  const ends = (q) => ({ a: [q[0].x + 50, 290], z: [q[1].x - 60, 290], out: [q[1].x + 60, 290], y: [q[2].x - 30, 290] });

  // 1：評価とは。正解率だけでは、見逃しの多さが分からない
  const S_EVAL = { kind: 'intro', short: '評価とは', title: '評価：正解率だけでは、見逃しの多さが分からない', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '評価とは、AI の答えを正解と比べ、間違い方まで数えること',
    layout: L3(['shoes', .8], ['head', .97], ['score', .78]), metrics: { say: '検品する靴', ans: '当たりの割合' },
    now: [[0, '結論：間違い方まで数えて、評価する', '評価とは、AI の答えを正解と比べ、間違い方まで数えることです。学び終えると、任せてよい線を会議で決められます。'],
      [B(1), '理由：正解率は、間違いの中身を隠すから', '正解率とは、当たった数を、全部の数で割った割合です。傷のある靴を通しても、良い靴を止めても、同じ外れ 1 つです。'],
      [B(2), `具体例：検品の AI は、正解率 ${pc(R50.acc)}`, `靴の傷を見つける AI に、20 足を見せました。当たりは ${M50.tp + M50.tn} 足なので、正解率は ${pc(R50.acc)} です。`],
      [B(3), `具体例：全部「傷なし」でも、${pc(RN.acc)}`, `今度は、何も調べずに、全部「傷なし」と答えます。傷のない ${GOODS.length} 足が当たるので、正解率は ${pc(RN.acc)} です。`],
      [B(4), '具体例：でも、傷は 1 足も見つけていない', `${pc(RN.acc)} と聞くと、良さそうに思えます。でも、傷のある ${BADS.length} 足を全部通しました。このまま客に届きます。`],
      [B(5), '結論：だから、間違い方を分けて数える', '正解率だけで、合格を決めません。見つけたい物が少ない時ほど、見逃しの数が隠れるからです。']],
    paras: [p('<b>結論：</b><b>評価</b>とは、AI の答えを正解と比べ、どれだけ当たり、どう間違えたかを数えることです。この回を終えると、任せてよい線（合格の線）を数で決め、会議で説明できるようになります。学ぶ時や聞く時に入れるのが<b>渡す物</b>、答えとして出るのが<b>出てくる物</b>です。', 0),
      p('<b>理由：</b><b>正解率</b>は、当たった数を全部の数で割った割合です。1 つの数で言えて便利ですが、間違いの中身を区別しません。傷のある靴を客に送る間違いも、良い靴を念のため止める間違いも、同じ「外れ 1 つ」になります。', B(1)),
      p(`<b>具体例：</b>検品とは、売る前に傷が無いかを確かめる仕事です。20 足のうち、傷があるのは ${BADS.length} 足です。検品の AI は ${pc(R50.acc)}、何も調べない仕組みは ${pc(RN.acc)} でした。差は小さく見えますが、何も調べない仕組みは、傷を 1 足も見つけていません。`, B(3)),
      p('<b>結論：</b>だから、間違いを種類に分けて数えます。この後、その分け方を順に見ます。', B(5))],
    callout: ['試験での問われ方', '「正解率が高ければ、よい AI」は誤りです。見つけたい物が全体の 1% なら、全部「無し」と答えるだけで、正解率は 99% になります。'],
    changes: [['+', '正解率の数字を、うのみにしない見方']],
    draw: fixed((t) => { const q = D3('shoes', 'head', 'score'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const k2 = Math.min(20, Math.floor(20 * P(t, B(2), 800))), k3 = Math.min(20, Math.floor(20 * P(t, B(3) + 150, 700)));
      const shoesO = t < B(1) ? {} : on(t, 1) ? { only: [...(t >= B(1) + 100 ? MISS_I : []), ...(t >= B(1) + 550 ? [FALSE_I[0]] : [])] } : on(t, 2) ? { ring: k2 } : on(t, 3) ? { ring: k3, cut: NEVER } : t < B(5) ? { only: BAD_I, cut: NEVER } : { ring: 20, cut: NEVER };
      const rows = t < B(2) + 900 ? [['当たり', '？'], ['外れ', '？']] : t < B(3) + 950 ? [['当たり', `${M50.tp + M50.tn} 足`, GRN], ['外れ', `${M50.fp + M50.fn} 足`, RED]] : t < B(4) + 650 ? [['当たり', `${MN.tp + MN.tn} 足`, GRN], ['外れ', `${MN.fp + MN.fn} 足`, RED]] : [['傷あり', `${BADS.length} 足`], ['見つけた', `${MN.tp} 足`, RED]];
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 92) + scene({ of: { shoes: shoesO, head: { lit: t >= 1400 && t < B(1) || on(t, 2) }, score: { t: '20 足の結果', rows } } }), [d, '靴：黄色が、傷あり'], [m, t >= B(3) ? '全部「傷なし」の仕組み' : '検品の AI'], [r, '正解と比べた結果']);
      s += sendShoe(t, 950, 420, a, z, 1, '検品する靴') + send(t, 1420, 420, out, y, 'AI の答え', C.orange, { w: '傷あり', term: 'ai' });
      if (on(t, 1)) s += t < B(1) + 100 ? '' : say([d.x, TOP], t < B(1) + 550 ? '傷ありを、通した' : '傷なしを、止めた', C.red) + (t >= B(1) + 900 ? say([r.x, TOP], 'どちらも、外れ 1 つ', C.red) : '');
      if (on(t, 2) && t >= B(2) + 900) s += say([r.x, TOP], `正解率 ${pc(R50.acc)}`, C.green);
      if (on(t, 3)) s += say([m.x, TOP], '調べずに「傷なし」', C.orange) + (t >= B(3) + 950 ? say([r.x, TOP], `正解率 ${pc(RN.acc)}`, C.green) : '');
      if (on(t, 4)) s += sendShoe(t, B(4), 600, a, z, 1, '傷のある靴') + (t >= B(4) + 650 ? say([r.x, TOP], '4 足とも、見逃した', C.red) : '');
      s += concl(t, B(5), '評価 ＝ AI の答えを正解と比べ、間違い方まで数えること', '正解率 ＝ 当たった数 ÷ 全部の数', 480, '正解率だけでは、見逃しの多さが分からない');
      s += reason(t, '正解率は、間違いの中身を隠すから', '傷のある靴を通しても、良い靴を止めても、同じ「外れ 1 つ」と数える');
      s += note(N3[0], 470, 296, '具体例　検品の AI', [`20 足中 ${M50.tp + M50.tn} 足が当たり`, `→ 正解率 ${pc(R50.acc)}`], C.green, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　全部「傷なし」', [`20 足中 ${MN.tp + MN.tn} 足が当たり`, `→ 正解率 ${pc(RN.acc)}`], C.orange, ap(t, B(3) + 1130, 400));
      s += note(N3[2], 470, 296, '具体例　見つけた数', [`傷のある ${BADS.length} 足を全部通した`, ['→ 1 足も見つけていない', C.red]], C.red, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 結論の札：注意の 1 文は、1 行目の終わりのすぐ後ろに置く
  const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 9.6 : 17), 0);
  const cl = (t, title, line1, more, a0) => concl(t, B(5), title, line1, 34 + wide(line1) + 40, more, a0);
  const eg = (t, i, title, lines, c) => note(N3[i - 2], 470, 296, '具体例　' + title, lines, c, ap(t, B(i) + 1100, 400));
  const yen0 = (c) => yen(loss(count(c), MISS, ALARM));

  // 2：混同行列
  const S_CM = { kind: 'mech', short: '混同行列', title: '混同行列：当たりと外れを、4 つの箱に分ける', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '混同行列とは、本当の種類と AI の答えの組ごとに、数を並べた表',
    layout: Z3(['shoes', .8], ['head', .97], ['cm', .8]), metrics: { say: '靴と、その正解', ans: '箱ごとの数' },
    now: [[0, '結論：4 つの箱に分けて数える', '混同行列とは、本当の種類と AI の答えの組ごとに、数を並べた表です。当たり 2 つと外れ 2 つの、4 つの箱に分かれます。'],
      [B(1), '理由：当たりも外れも、2 通りあるから', '「傷あり」の当たり外れと、「傷なし」の当たり外れがあります。分けて数えると、何を間違えたかが残ります。'],
      [B(2), `具体例：真陽性は ${M50.tp} 足`, `見つけたい方を陽性と呼びます。ここでは「傷あり」です。傷ありを、傷ありと当てた数が真陽性で、${M50.tp} 足です。`],
      [B(3), `具体例：真陰性は ${M50.tn} 足`, `もう一方を陰性と呼びます。ここでは「傷なし」です。傷なしを、傷なしと当てた数が真陰性で、${M50.tn} 足です。`],
      [B(4), '具体例：残りの 2 つの箱が、外れ', `傷ありを、傷なしと答えたのが ${M50.fn} 足です。傷なしを、傷ありと答えたのが ${M50.fp} 足です。4 つを足すと、20 足に戻ります。`],
      [B(5), '結論：だから、評価はこの表から始める', 'この後の割合は、全部この 4 つの数から計算します。行と列が逆の資料もあるので、先に見出しを確かめます。']],
    paras: [p('<b>結論：</b><b>混同行列</b>は、AI が何と何を取り違えたかが分かる表です。この図では、行（横の並び）が本当の種類、列（縦の並び）が AI の答えです。', 0),
      p('<b>理由：</b>正解率の「当たり」には、傷ありを当てた分と、傷なしを当てた分が混ざっています。「外れ」にも、2 通りが混ざっています。4 つに分けると、混ざりません。', B(1)),
      p(`<b>具体例：</b>見つけたい方を<b>陽性</b>、もう一方を<b>陰性</b>と呼びます。病気の検査の言い方と同じで、良い悪いの意味ではありません。陽性を当てた数が<b>真陽性</b>（${M50.tp} 足）、陰性を当てた数が<b>真陰性</b>（${M50.tn} 足）です。「真」は、答えが本当だったという意味です。`, B(2)),
      p(`<b>結論：</b>4 つの箱を足すと、${M50.tp}＋${M50.fn}＋${M50.fp}＋${M50.tn}＝20 足で、全部の数に戻ります。戻らない時は、数え方を間違えています。`, B(5))],
    callout: ['間違えやすい所', '何を陽性とするかは、人が決めます。「良い方が陽性」ではなく、「見つけたい方が陽性」です。ここを決めずに話すと、数の意味が逆になります。'],
    changes: [['+', '当たりと外れを 4 つに分けて数えられる']],
    draw: fixed((t) => { const q = D3('shoes', 'head', 'cm'); if (!q) return scene(); const [d, m, r] = q, { a, z, out, y } = ends(q);
      const TP_I = BAD_I.filter((i) => SHOES[i][0] >= CUT), TN_I = ALL20.filter((i) => !SHOES[i][1] && SHOES[i][0] < CUT);
      const got = [[2, 'tp'], [3, 'tn'], [4, 'fn'], [4, 'fp']].filter(([i], k) => t >= B(i) + (k === 3 ? 950 : 800)).map((e) => e[1]);
      const only = on(t, 1) ? (t < B(1) + 500 ? BAD_I : ALL20.filter((i) => !SHOES[i][1])) : on(t, 2) ? TP_I : on(t, 3) ? TN_I : on(t, 4) ? [...MISS_I, ...FALSE_I] : [];
      let s = named(link(d, m, 125, 92) + link(m, r, 92, 130) + scene({ of: { shoes: t >= B(5) ? { ring: 20 } : { only }, head: { lit: t >= B(2) && t < B(5) }, cm: { open: t >= B(5) ? undefined : got, hot: on(t, 1) ? (t < B(1) + 500 ? ['tp', 'fn'] : ['fp', 'tn']) : on(t, 2) ? got : on(t, 3) && t >= B(3) + 800 ? ['tn'] : on(t, 4) && t >= B(4) + 800 ? ['fn', 'fp'] : [], names: got.filter((k) => k[0] === 't') } } }), [d, '靴：黄色が、傷あり'], [m, '検品の AI'], [r, '行：本当 ／ 列：AI の答え']);
      s += sendShoe(t, 950, 420, a, z, 0, '検品する靴') + send(t, 1420, 420, out, y, 'AI の答え', C.orange, { w: '傷なし', term: 'ai' });
      if (on(t, 1)) s += say([d.x, TOP], t < B(1) + 500 ? '本当に、傷あり' : '本当に、傷なし', t < B(1) + 500 ? C.yellow : C.blue) + say([r.x, TOP], t < B(1) + 500 ? '上の行に入る' : '下の行に入る', C.orange);
      if (on(t, 2)) s += send(t, B(2) + 200, 600, out, y, 'AI の答え', C.orange, { w: '傷あり', term: 'ai' }) + (t >= B(2) + 800 ? say([r.x, TOP], `真陽性 ${M50.tp} 足`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3) + 200, 600, out, y, 'AI の答え', C.orange, { w: '傷なし', term: 'ai' }) + (t >= B(3) + 800 ? say([r.x, TOP], `真陰性 ${M50.tn} 足`, C.green) : '');
      if (on(t, 4) && t >= B(4) + 800) s += say([r.x, TOP], `外れ ${M50.fn + M50.fp} 足`, C.red);
      if (t >= B(5)) s += say([r.x, TOP], '足すと、20 足', C.green);
      s += cl(t, '混同行列 ＝ 本当の種類と AI の答えの組ごとに、数を並べた表', '陽性 ＝ 見つけたい方（ここでは、傷あり）', '先に、行と列の見出しを確かめる');
      s += reason(t, '当たりにも外れにも、2 通りあるから', '傷ありを当てた数と、傷なしを当てた数は、意味が違う');
      s += eg(t, 2, `真陽性 ${M50.tp} 足`, ['傷ありを「傷あり」と', '答えて、当たった数'], C.green) + eg(t, 3, `真陰性 ${M50.tn} 足`, ['傷なしを「傷なし」と', '答えて、当たった数'], C.green) + eg(t, 4, `外れ ${M50.fn + M50.fp} 足`, [`傷ありを、通した ${M50.fn} 足`, `傷なしを、止めた ${M50.fp} 足`], C.red);
      return s; }) };

  // 3：偽陰性（見逃し）と偽陽性（誤報）
  const S_ERR = { kind: 'mech', short: '見逃しと誤報', title: '偽陰性と偽陽性：見逃しと誤報は、重さが違う', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '偽陰性は見逃し、偽陽性は誤報。困る人と損が違う',
    layout: Z3(['guest', .97], ['cm', .8], ['staff', .97]), metrics: { say: 'AI の答え', ans: '見逃しと誤報' },
    now: [[0, '結論：外れは、見逃しと誤報の 2 つ', '偽陰性とは、見つけたい物を「無い」と答えた見逃しです。偽陽性とは、無い物を「ある」と答えた誤報です。'],
      [B(1), '理由：困る人も、損も違うから', '見逃すと、傷のある靴が客に届きます。誤報だと、係の人が良い靴をもう一度見ます。困る人も、損の大きさも違います。'],
      [B(2), `具体例：偽陰性（見逃し）は ${M50.fn} 足`, `傷のある ${BADS.length} 足のうち ${M50.fn} 足を、AI は「傷なし」と答えました。そのまま客に届き、返品になります。`],
      [B(3), `具体例：偽陽性（誤報）は ${M50.fp} 足`, `傷のない ${M50.fp} 足を、AI は「傷あり」と答えました。係の人が見直す手間が、${M50.fp} 足ぶん増えます。`],
      [B(4), '具体例：名前は、後ろから読む', '後ろの「陽性・陰性」は、AI の答えです。前の「真・偽」は、その答えが合っていたかです。偽陰性は「無い、と誤って答えた」です。'],
      [B(5), '結論：だから、どちらが重いかを先に決める', '検品や病気の検査では、見逃しが重くなりがちです。迷惑メールを探す時は、大事なメールを止める誤報が困ります。']],
    paras: [p('<b>結論：</b>外れは 2 つに分けます。<b>偽陰性</b>は、陽性なのに陰性と答えた数で、見逃しです。<b>偽陽性</b>は、陰性なのに陽性と答えた数で、誤報です。', 0),
      p('<b>理由：</b>同じ 1 回の外れでも、だれが困るかと、いくら損をするかが違います。見逃しは客と返品の手間に、誤報は係の人の見直しの手間になります。', B(1)),
      p('<b>具体例：</b>名前は、後ろの 2 文字から読むと迷いません。偽陰性なら、AI は「陰性」と答え、それが「偽」（誤り）でした。だから本当は陽性で、見逃しです。', B(4)),
      p('<b>結論：</b>どちらが重いかは、数字だけでは決まりません。仕事を知る人が、困る人と損を挙げて、先に決めます。', B(5))],
    callout: ['試験での問われ方', '「陽性の物を、陰性と予測した数は？」と問われたら、偽陰性です。偽陽性は、陰性の物を、陽性と予測した数です。後ろの言葉が予測だと覚えます。'],
    changes: [['+', '見逃しと誤報を、名前と数で言い分けられる']],
    draw: fixed((t) => { const q = D3('guest', 'cm', 'staff'); if (!q) return scene(); const [g, m, r] = q, toG = [[m.x - 60, 290], [g.x + 45, 290]], toR = [[m.x + 60, 290], [r.x - 45, 290]];
      const fnHot = (t >= 950 && t < 1450) || (t >= B(1) && t < B(1) + 550) || on(t, 2), fpHot = (t >= 1450 && t < B(1)) || (t >= B(1) + 550 && t < B(2)) || on(t, 3);
      const nmAll = on(t, 4) && t < B(4) + 550 ? ['fn', 'tn'] : ['fn', 'fp'];
      let s = named(link(g, m, 78, 130) + link(m, r, 130, 78) + scene({ of: { cm: { hot: fnHot ? ['fn'] : fpHot ? ['fp'] : on(t, 4) ? nmAll : [], names: t >= B(4) ? ['tp', 'tn', 'fn', 'fp'] : ['fn', 'fp'] } } }), [g, '客'], [m, '行：本当 ／ 列：AI の答え'], [r, '検品の係']);
      if (t >= 950 && t < B(1)) s += say([m.x, TOP], t < 1450 ? '見逃し：偽陰性' : '誤報：偽陽性', C.red);
      if (on(t, 1)) s += sendShoe(t, B(1), 550, ...toG, 1, '傷のある靴') + sendShoe(t, B(1) + 550, 550, ...toR, 0, '良い靴') + (t >= B(1) + 550 ? say([g.x, TOP], '傷がある！', C.red) : '') + (t >= B(1) + 1100 ? say([r.x, TOP], '良い靴だった', C.red) : '');
      if (on(t, 2)) s += sendShoe(t, B(2) + 100, 750, ...toG, 1, '傷のある靴') + (t >= B(2) + 850 ? say([g.x, TOP], '返品します', C.red) : '');
      if (on(t, 3)) s += sendShoe(t, B(3) + 100, 750, ...toR, 0, '良い靴') + (t >= B(3) + 850 ? say([r.x, TOP], `${M50.fp} 足、見直した`, C.red) : '');
      if (on(t, 4)) s += say([m.x, TOP], t < B(4) + 550 ? '陰性：「無い」と答えた' : '偽：答えが誤り', C.orange);
      if (t >= B(5) + 200) s += say([g.x, TOP], '見逃しで、困る', C.red) + (t >= B(5) + 600 ? say([r.x, TOP], '誤報で、困る', C.red) : '');
      s += cl(t, '偽陰性 ＝ 見逃し、偽陽性 ＝ 誤報', '後ろの言葉が AI の答え、前の言葉が当たり外れ', '重い方は、仕事を知る人が決める');
      s += reason(t, '困る人も、損の大きさも違うから', '見逃しは客に傷のある靴が届く。誤報は係が良い靴を見直す');
      s += eg(t, 2, `偽陰性 ${M50.fn} 足`, ['本当は傷あり', ['→「傷なし」と見逃した', C.red]], C.red) + eg(t, 3, `偽陽性 ${M50.fp} 足`, ['本当は傷なし', ['→「傷あり」と誤報した', C.red]], C.red) + eg(t, 4, '名前の読み方', ['偽 ＋ 陰性', '誤って「無い」と答えた'], C.orange);
      return s; }) };

  // 4：適合率と再現率
  const S_PR = { kind: 'mech', short: '2 つの割合', title: '適合率と再現率：割る数が違う、2 つの割合', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '適合率は「あり」の答えの正しさ、再現率は見つけた多さ',
    layout: Z3(['pre', .8], ['cm', .8], ['rec', .8]), metrics: { say: '箱ごとの数', ans: '適合率と再現率' },
    now: [[0, '結論：「あり」の正しさと、見つけた多さ', '適合率とは、「あり」と答えた中の、本当にありの割合です。再現率とは、本当にありの中の、見つけた割合です。'],
      [B(1), '理由：割る数で、見える外れが違うから', '適合率は「あり」と答えた数で割るので、誤報が増えると下がります。再現率は本当の数で割るので、見逃しが増えると下がります。'],
      [B(2), `具体例：適合率は ${pc(R50.pre)}`, `「傷あり」と答えた靴は ${M50.tp + M50.fp} 足で、本当に傷があったのは ${M50.tp} 足です。${M50.tp} ÷ ${M50.tp + M50.fp} で、適合率は ${pc(R50.pre)} です。`],
      [B(3), `具体例：再現率は ${pc(R50.rec)}`, `本当に傷がある靴は ${BADS.length} 足で、見つけたのは ${M50.tp} 足です。${M50.tp} ÷ ${BADS.length} で、再現率は ${pc(R50.rec)} です。`],
      [B(4), '具体例：全部「傷あり」と答えたら', `全部「傷あり」なら、見逃しは無く、再現率は ${pc(R0.rec)} です。でも、真陽性は 20 足のうち 4 足なので、適合率は ${pc(R0.pre)} です。`],
      [B(5), '結論：だから、必ず 2 つを並べて見る', '見逃しが重いなら再現率を、誤報が重いなら適合率を先に見ます。片方だけだと、極端な答え方でも高くなります。']],
    paras: [p('<b>結論：</b>分子（割られる数）は、どちらも真陽性です。<b>適合率</b>は、真陽性 ÷（真陽性＋偽陽性）。<b>再現率</b>は、真陽性 ÷（真陽性＋偽陰性）。違うのは、割る数だけです。', 0),
      p('<b>理由：</b>表で見ると、適合率は「傷あり」と答えた縦の列だけ、再現率は本当に傷がある横の行だけを使います。だから、適合率には誤報が、再現率には見逃しが映ります。', B(1)),
      p(`<b>具体例：</b>${pc(R50.pre)} の適合率は、「傷あり」と言われた靴を 5 足見直すと、本当の傷は 3 足という意味です。${pc(R50.rec)} の再現率は、傷のある 4 足のうち 1 足を見逃すという意味です。`, B(2)),
      p('<b>結論：</b>1 足も「傷あり」と答えない時は、0 で割ることになるので、適合率は計算できません。会議では、割合と一緒に、元の足数も出します。', B(5))],
    callout: ['間違えやすい所', '「適合率 60%」は、「傷のある靴の 60% を見つけた」ではありません。それは再現率です。何で割ったかを、言葉にして確かめます。'],
    changes: [['+', '適合率と再現率を、4 つの数から計算できる']],
    draw: fixed((t) => { const q = D3('pre', 'cm', 'rec'); if (!q) return scene(); const [l, m, r] = q, toL = [[m.x - 60, 290], [l.x + 40, 290]], toR = [[m.x + 60, 290], [r.x - 40, 290]], all = t >= B(4) + 500 && t < B(5), mm = all ? M0 : M50, rr = all ? R0 : R50;
      const hot = (t >= 950 && t < 1450) || (t >= B(1) && t < B(1) + 550) || on(t, 2) ? ['tp', 'fp'] : (t >= 1450 && t < B(2)) || on(t, 3) ? ['tp', 'fn'] : all ? ['tp', 'fp'] : [];
      const pv = t >= B(2) + 850 && !(t >= B(4) && t < B(4) + 500), rv = t >= B(3) + 850 && !(t >= B(4) && t < B(4) + 500);
      let s = named(link(l, m, 95, 130) + link(m, r, 130, 95) + scene({ of: { cm: { m: mm, hot, names: ['tp', 'fn', 'fp'] }, pre: { t: '適合率', rows: [['真陽性', pv ? `${mm.tp} 足` : '？'], ['「あり」', pv ? `${mm.tp + mm.fp} 足` : '？'], ['割合', pv ? pc(rr.pre) : '？', all ? RED : GRN]] }, rec: { t: '再現率', rows: [['真陽性', rv ? `${mm.tp} 足` : '？'], ['傷あり', rv ? `${mm.tp + mm.fn} 足` : '？'], ['割合', rv ? pc(rr.rec) : '？', GRN]] } } }), [l, '「あり」の答えの正しさ'], [m, '行：本当 ／ 列：AI の答え'], [r, '見つけた多さ']);
      if (t >= 950 && t < B(1)) s += say([m.x, TOP], t < 1450 ? '「あり」と答えた列' : '本当にありの行', C.orange);
      if (on(t, 1)) s += t < B(1) + 550 ? say([l.x, TOP], '誤報が増えると、下がる', C.red) : say([r.x, TOP], '見逃しが増えると、下がる', C.red);
      if (on(t, 2)) s += send(t, B(2) + 200, 650, ...toL, '真陽性 ÷「あり」', C.green, { w: `${M50.tp}÷${M50.tp + M50.fp}`, term: 'pre' }) + (t >= B(2) + 850 ? say([l.x, TOP], `適合率 ${pc(R50.pre)}`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3) + 200, 650, ...toR, '真陽性 ÷ 傷あり', C.green, { w: `${M50.tp}÷${BADS.length}`, term: 'rec' }) + (t >= B(3) + 850 ? say([r.x, TOP], `再現率 ${pc(R50.rec)}`, C.green) : '');
      if (all) s += say([m.x, TOP], '全部「傷あり」', C.orange) + (t >= B(4) + 750 ? say([l.x, TOP], `適合率 ${pc(R0.pre)}`, C.red) + say([r.x, TOP], `再現率 ${pc(R0.rec)}`, C.green) : '');
      if (t >= B(5) + 200) s += say([l.x, TOP], '誤報が重い時', C.orange) + say([r.x, TOP], '見逃しが重い時', C.orange);
      s += cl(t, '適合率 ＝「あり」の答えの正しさ、再現率 ＝ 見つけた多さ', '真陽性を、「あり」と答えた数で割るか、本当にありの数で割るか', '片方だけで、決めない');
      s += reason(t, '割る数が違うと、見える外れも違うから', '適合率は誤報が増えると下がる。再現率は見逃しが増えると下がる');
      s += eg(t, 2, `適合率 ${pc(R50.pre)}`, [`「傷あり」と答えた ${M50.tp + M50.fp} 足で`, `本当に傷ありは ${M50.tp} 足`], C.green) + eg(t, 3, `再現率 ${pc(R50.rec)}`, [`本当に傷ありの ${BADS.length} 足で`, `見つけたのは ${M50.tp} 足`], C.green) + eg(t, 4, '全部「傷あり」', [`再現率は ${pc(R0.rec)}`, [`→ 適合率は ${pc(R0.pre)}`, C.red]], C.red);
      return s; }) };

  // 5：F 値
  const PLAIN0 = (R0.pre + R0.rec) / 2, PLAIN50 = (R50.pre + R50.rec) / 2;
  const S_F = { kind: 'mech', short: 'F 値', title: 'F 値：2 つの割合を、低い方に寄せてまとめる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'F 値とは、適合率と再現率を、低い方に寄せて 1 つにした数',
    layout: Z3(['cm', .8], ['two', .8], ['f1', .8]), metrics: { say: '適合率と再現率', ans: 'まとめた数' },
    now: [[0, '結論：低い方に寄せて、1 つにする', 'F 値とは、適合率と再現率を、低い方に寄せて 1 つにした数です。2 つとも高い時だけ、高くなります。'],
      [B(1), '理由：片方だけ高い AI を、見抜くため', 'ふつうの平均（足して 2 で割る）だと、片方が 100% なら高く見えます。F 値は低い方に寄るので、片寄りが分かります。'],
      [B(2), `具体例：検品の AI は ${pc(R50.f)}`, `2 つを掛けて 2 倍し、2 つの和で割ります。2 × 0.60 × 0.75 ÷ 1.35 で、F 値は ${pc(R50.f)} です。`],
      [B(3), `具体例：ふつうの平均だと ${pc(PLAIN0)}`, `今度は、全部「傷あり」の答えです。適合率 ${pc(R0.pre)}、再現率 ${pc(R0.rec)} なので、ふつうの平均は ${pc(PLAIN0)} です。悪くなさそうに見えます。`],
      [B(4), `具体例：F 値だと ${pc(R0.f)}`, `同じ答えを F 値で見ると、${pc(R0.f)} です。低い方の ${pc(R0.pre)} に寄るので、任せられないと気づけます。`],
      [B(5), '結論：だから、いくつもの AI を比べる時に使う', '1 つの数なので、並べて比べやすくなります。見逃しと誤報の重さが違う時は、元の 2 つの割合に戻って決めます。']],
    paras: [p('<b>結論：</b><b>F 値</b>は、2 ×（適合率 × 再現率）÷（適合率 ＋ 再現率）で計算します。この形の平均を<b>調和平均</b>と言います。F1、F1 スコアとも書きます。', 0),
      p('<b>理由：</b>調和平均は、低い方の数に強く引かれます。片方が 0% なら、もう片方が 100% でも、答えは 0% です。', B(1)),
      p(`<b>具体例：</b>検品の AI は、ふつうの平均でも ${pc(PLAIN50)} で、F 値の ${pc(R50.f)} と近い数です。2 つがそろっているからです。全部「傷あり」の答えは、${pc(PLAIN0)} と ${pc(R0.f)} で、大きく離れます。4 つの箱からは、2 × 真陽性 ÷（2 × 真陽性 ＋ 偽陽性 ＋ 偽陰性）でも、同じ数になります。`, B(3)),
      p('<b>結論：</b>F 値は、見逃しと誤報を同じ重さで見ます。損の大きさが違う仕事では、F 値が一番高い AI が、一番よいとは限りません。', B(5))],
    callout: ['間違えやすい所', 'F 値は、2 つの割合を足して 2 で割った数ではありません。適合率 50%、再現率 100% なら、75% ではなく、67% です。'],
    changes: [['+', '片寄った AI を、1 つの数で見抜ける']],
    draw: fixed((t) => { const q = D3('cm', 'two', 'f1'); if (!q) return scene(); const [l, m, r] = q, all = t >= B(3), mm = all ? M0 : M50, rr = all ? R0 : R50, one = [[l.x + 60, 290], [m.x - 40, 290]], two = [[m.x + 40, 290], [r.x - 40, 290]];
      const known = t >= 1400 && !(t >= B(3) && t < B(3) + 550), avg = (t >= B(3) + 1000), fv = t >= B(2) + 1000 && t < B(3) || t >= B(4) + 850;
      let s = named(link(l, m, 130, 95) + link(m, r, 95, 95) + scene({ of: { cm: { m: mm, hot: ['tp', 'fn', 'fp'], names: ['tp', 'fn', 'fp'] }, two: { t: '2 つの割合', rows: [['適合率', known ? pc(rr.pre) : '？', all ? RED : INKC], ['再現率', known ? pc(rr.rec) : '？']] }, f1: { t: 'まとめ方', rows: [['平均', avg ? pc(all ? PLAIN0 : PLAIN50) : '？'], ['F 値', fv ? pc(rr.f) : '？', all ? RED : GRN]] } } }), [l, all ? '全部「傷あり」の答え' : '検品の AI の答え'], [m, '適合率と再現率'], [r, '1 つにまとめた数']);
      s += send(t, 900, 500, ...one, '4 つの箱から', C.green, { w: '割合', term: 'rates' });
      if (on(t, 1)) s += t < B(1) + 550 ? say([m.x, TOP], '片方だけ、高いと？', C.orange) : say([r.x, TOP], 'F 値は、低い方に寄る', C.green);
      if (on(t, 2)) s += send(t, B(2) + 250, 750, ...two, '掛けて 2 倍 ÷ 和', C.green, { w: 'F 値', term: 'f1' }) + (t >= B(2) + 1000 ? say([r.x, TOP], `F 値 ${pc(R50.f)}`, C.green) : '');
      if (on(t, 3)) s += send(t, B(3), 550, ...one, '全部「傷あり」', C.orange, { w: '割合', term: 'rates' }) + send(t, B(3) + 550, 450, ...two, '足して ÷ 2', C.orange, { w: '平均', term: 'f1' }) + (t >= B(3) + 1000 ? say([r.x, TOP], `ふつうの平均 ${pc(PLAIN0)}`, C.orange) : '');
      if (on(t, 4)) s += send(t, B(4) + 150, 700, ...two, '掛けて 2 倍 ÷ 和', C.green, { w: 'F 値', term: 'f1' }) + (t >= B(4) + 850 ? say([r.x, TOP], `F 値 ${pc(R0.f)}`, C.red) : '');
      if (t >= B(5) + 200) s += say([r.x, TOP], '2 つとも高い時だけ、高い', C.green);
      s += cl(t, 'F 値 ＝ 適合率と再現率を、低い方に寄せて 1 つにした数', '2 × 適合率 × 再現率 ÷（適合率 ＋ 再現率）', '損の重さは、入っていない');
      s += reason(t, '片方だけ高い AI を、見抜くため', 'ふつうの平均は、片方が 100% なら高く見える。F 値は、低い方に寄る');
      s += eg(t, 2, '検品の AI', [`適合率 ${pc(R50.pre)}、再現率 ${pc(R50.rec)}`, `→ F 値 ${pc(R50.f)}`], C.green) + eg(t, 3, '全部「傷あり」', [`適合率 ${pc(R0.pre)}、再現率 ${pc(R0.rec)}`, `→ ふつうの平均 ${pc(PLAIN0)}`], C.orange) + eg(t, 4, '同じ答えを F 値で', ['低い方の適合率に寄る', [`→ F 値 ${pc(R0.f)}`, C.red]], C.red);
      return s; }) };

  // 6：境目を動かす
  const S_CUT = { kind: 'inside', short: '境目', title: '境目：見逃しと誤報の釣り合いを決める線', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '境目とは、AI の点が何点から「あり」と答えるかを決める線',
    layout: Z3(['line', .8], ['cm', .8], ['two', .8]), metrics: { say: '傷らしさの点と境目', ans: '見逃しと誤報の数' },
    now: [[0, '結論：境目が、2 つの外れの釣り合いを決める', '検品の AI は、傷らしさを 0〜100 の点で出します。境目とは、何点から「傷あり」と答えるかを決める線です。'],
      [B(1), '理由：片方を減らすと、もう片方が増えやすい', '線を上げると「傷あり」の答えが減り、誤報は減りますが、見逃しは増えやすくなります。下げると、その逆です。'],
      [B(2), '具体例：境目を 80 に上げる', `50 から 80 に上げました。誤報は ${M50.fp} 足から ${M80.fp} 足に減り、見逃しは ${M50.fn} 足から ${M80.fn} 足に増えました。`],
      [B(3), '具体例：境目を 30 に下げる', `50 の時と比べて、見逃しは ${M50.fn} 足から ${M30.fn} 足に減り、誤報は ${M50.fp} 足から ${M30.fp} 足に増えました。再現率は ${pc(R30.rec)}、適合率は ${pc(R30.pre)} です。`],
      [B(4), '具体例：損の合計で比べる', `1 足の損を、見逃し ${yen(MISS)}、誤報 ${yen(ALARM)}とします。合計が一番小さい境目は 30 で、${yen0(30)}でした。`],
      [B(5), '結論：だから、損を決めてから線を引く', '損の大きさは、仕事を知る人が決めます。境目は検証データで選び、最後に、別の試験データで確かめます。']],
    paras: [p('<b>結論：</b>多くの分ける AI は、答えの前に「どれくらいそれらしいか」の点を出します。<b>境目</b>（しきい値とも言う）以上なら「あり」、下なら「なし」と答えます。AI を作り直さなくても、境目を動かすだけで、見逃しと誤報の数が変わります。', 0),
      p('<b>理由：</b>傷ありと傷なしの点は、重なっています。どこに線を引いても、どちらかの外れが残ります。重なりを減らすには、データを増やすなどして、AI の方を良くします。', B(1)),
      p(`<b>具体例：</b>損の合計は、見逃しの数 × ${yen(MISS)} ＋ 誤報の数 × ${yen(ALARM)}です。境目 50 なら、${M50.fn} × ${yen(MISS)} ＋ ${M50.fp} × ${yen(ALARM)} ＝ ${yen0(50)}です。金額は例なので、自分の仕事の数に置き換えます。`, B(4)),
      p('<b>結論：</b>境目を選んだデータでの成績は、良く見えすぎます。<b>検証データ</b>で選び、一度も使っていない<b>試験データ</b>で、最後に 1 回だけ確かめます（第 23 回）。', B(5))],
    callout: ['間違えやすい所', '「境目は、いつも 50 でよい」は誤りです。見逃しと誤報の損が違えば、よい境目も変わります。'],
    changes: [['+', '損から考えて、境目を選べる']],
    draw: fixed((t) => { const q = D3('line', 'cm', 'two'); if (!q) return scene(); const [l, m, r] = q;
      const cut = t < B(2) ? (on(t, 1) ? CUT + 12 * Math.sin(Math.PI * 2 * P(t, B(1), 1100)) : CUT) : t < B(3) ? CUT + 30 * P(t, B(2) + 100, 700) : t < B(4) ? 80 - 30 * P(t, B(3), 300) - 20 * P(t, B(3) + 450, 400) : 30; // 50 に戻してから、30 へ下げる
      const at0 = t < B(2) + 800 ? CUT : t < B(3) + 300 ? 80 : t < B(3) + 850 ? CUT : 30, mm = count(at0), rr = rates(mm), sum = t >= B(4), sh = [80, 50, 30];
      let s = named(link(l, m, 130, 130) + link(m, r, 130, 95) + scene({ of: { line: { cut, plain: t < B(1) }, cm: { m: mm, hot: t >= B(1) ? ['fn', 'fp'] : [], names: ['fn', 'fp'] }, two: sum ? { t: '損の合計', rows: sh.map((c, i) => [`${c} 点`, t >= B(4) + 200 + i * 300 ? loss(count(c), MISS, ALARM).toLocaleString('en-US') : '？', c === 30 ? GRN : INKC]) } : { t: `境目 ${at0}`, rows: [['適合率', pc(rr.pre)], ['再現率', pc(rr.rec)]] } } }), [l, '右ほど、傷らしい点'], [m, '行：本当 ／ 列：AI の答え'], [r, sum ? '境目ごとの損（円）' : '2 つの割合']);
      if (t >= 950 && t < B(1)) s += say([l.x, TOP], '線から右を「傷あり」と答える', C.orange);
      if (on(t, 1)) s += say([l.x, TOP], t < B(1) + 550 ? '上げる → 見逃しが増える' : '下げる → 誤報が増える', C.orange);
      if (on(t, 2) || on(t, 3)) { const i = on(t, 2) ? 2 : 3, x = i === 2 ? M80 : M30; s += say([l.x, TOP], i === 2 ? '境目を 80 に上げる' : t < B(3) + 450 ? '境目を 50 に戻す' : '境目を 30 に下げる', C.orange) + (t >= B(i) + (i === 2 ? 800 : 850) ? say([m.x, TOP], `見逃し ${x.fn}・誤報 ${x.fp}`, C.red) : ''); }
      if (sum && t >= B(4) + 850) s += say([r.x, TOP], '一番小さいのは、境目 30', C.green);
      s += cl(t, '境目 ＝ AI の点が何点から「あり」と答えるかを決める線', '見逃しと誤報の、釣り合いを決める', '正解率の高さだけで、線を選ばない');
      s += reason(t, '片方の外れを減らすと、もう片方が増えやすいから', '線を上げると、誤報は減って見逃しが増えやすい。下げると、その逆になる');
      s += eg(t, 2, '境目を 50 から 80 に', [`誤報 ${M50.fp} → ${M80.fp} 足`, [`見逃し ${M50.fn} → ${M80.fn} 足`, C.red]], C.orange) + eg(t, 3, '境目を 50 から 30 に', [`見逃し ${M50.fn} → ${M30.fn} 足`, [`誤報 ${M50.fp} → ${M30.fp} 足`, C.red]], C.orange) + eg(t, 4, '損の合計', [`見逃し ${yen(MISS)}・誤報 ${yen(ALARM)}`, '→ 境目 30 が、一番小さい'], C.green);
      return s; }) };

  // 7：ROC 曲線と AUC
  const NR = ROC.length, N45 = 1 + new Set(SHOES.map((e) => e[0]).filter((v) => v >= 45)).size, dotAt = rocAt(CUT), AU = AUC.toFixed(2);
  const S_ROC = { kind: 'inside', short: 'ROC・AUC', title: 'ROC 曲線と AUC：境目を決める前に、AI を比べる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'AUC とは、ROC 曲線の下の広さで、点の付け方の良さを表す数',
    layout: Z3(['line', .8], ['roc', .8], ['auc', .8]), metrics: { say: '全部の境目', ans: '曲線と、その下の広さ' },
    now: [[0, '結論：全部の境目を、1 本の線で見る', 'ROC 曲線とは、境目を動かした時の誤報の割合を横、再現率を縦に取って、結んだ線です。AUC とは、その下の広さです。'],
      [B(1), '理由：境目を決める前に、AI を比べたいから', '適合率も再現率も、境目しだいで変わります。AUC は境目に左右されず、傷ありに高い点を付ける力を表します。'],
      [B(2), '具体例：境目 50 は、線の上の 1 点', `傷なし ${GOODS.length} 足のうち、誤報は ${M50.fp} 足で ${pc(dotAt[0])}。これが横です。縦は、再現率の ${pc(dotAt[1])} です。`],
      [B(3), '具体例：境目を下げると、右上へ進む', '境目を 100 から 0 へ下げると、点は左下から右上へ進みます。左上に近いほど、誤報が少なく、よく見つけています。'],
      [B(4), `具体例：AUC は ${AU}`, `傷ありと傷なしを 1 足ずつ選ぶ組は、${PAIRS} 組です。${WINS} 組で、傷ありの方が高い点でした。${WINS} ÷ ${PAIRS} で ${AU} です。`],
      [B(5), '結論：だから、AI どうしを比べる時に使う', 'でたらめな点なら 0.5 ほど、完全に分けられれば 1.0 です。陽性がとても少ない時は、適合率もいっしょに見ます。']],
    paras: [p('<b>結論：</b><b>ROC 曲線</b>の横は、陰性のうち誤報になった割合（偽陽性率）、縦は再現率（真陽性率とも言う）です。<b>AUC</b> は、曲線の下の広さで、0 から 1 の数です。', 0),
      p('<b>理由：</b>境目は、後から仕事に合わせて選べます。だから、AI を選ぶ段では、1 つの境目の成績だけでなく、全部の境目での成績を見ます。', B(1)),
      p(`<b>具体例：</b>曲線の下の広さは、「傷ありと傷なしを 1 足ずつ選んだ時、傷ありの方が高い点になる割合」と同じ数です。${BADS.length} 足 × ${GOODS.length} 足で ${PAIRS} 組を全部比べると、${WINS} 組が正しい順でした。`, B(4)),
      p('<b>結論：</b>陽性がとても少ない時は、誤報が多くても、横の割合が小さく見えます。その時は、適合率もいっしょに見ます。AUC が高くても、境目は別に選びます。', B(5))],
    callout: ['試験での問われ方', '「AUC が 0.5 なら、半分当たるのでまずまず」は誤りです。0.5 は、でたらめに点を付けた時の値です。1.0 に近いほど、うまく分けられます。'],
    changes: [['+', '境目を決める前に、AI の力を比べられる']],
    draw: fixed((t) => { const q = D3('line', 'roc', 'auc'); if (!q) return scene(); const [l, m, r] = q, // 線が下がる → 曲線が伸びる、を 2 回に分けて、1 つずつ動かす
        go = (a) => { const [p1, c1, p2, c2] = [0, 250, 500, 750].map((d) => P(t, a + d, 230)); return [100 - 55 * p1 - 45 * p2, 1 + (N45 - 1) * c1 + (NR - N45) * c2]; }, run2 = t < B(1) ? go(950) : on(t, 3) ? go(B(3) + 50) : [CUT, NR];
      const n = on(t, 2) ? 0 : Math.max(1, Math.round(run2[1])), cutK = run2[0], dots = on(t, 2) ? (t >= B(2) + 850 ? [dotAt] : []) : on(t, 3) ? [ROC[n - 1]] : [];
      const cutV = t < 950 ? CUT : cutK, dx = [[l.x + 60, 290], [m.x - 60, 290]], ex = [[m.x + 60, 290], [r.x - 40, 290]], ok = t >= B(4) + 850;
      let s = named(link(l, m, 130, 130) + link(m, r, 130, 95) + scene({ of: { line: { cut: cutV, plain: true }, roc: { n, dots, area: t < B(2) ? P(t, 1980, 300) : t >= B(4) ? P(t, B(4), 400) : 0, pair: t >= B(5) }, auc: { t: 'AUC', rows: [['全部の組', t >= B(4) + 850 ? String(PAIRS) : '？'], ['正しい順', ok ? String(WINS) : '？'], ['割合', ok ? AU : '？', GRN]] } } }), [l, '右ほど、傷らしい点'], [m, '横：誤報 ／ 縦：再現率'], [r, '傷ありが高い点の組']);
      if (t >= 1980 && t < B(1)) s += say([m.x, TOP], '線の下の広さが、AUC', C.green);
      if (on(t, 1)) s += t < B(1) + 550 ? say([l.x, TOP], '境目は、後から選べる', C.orange) : say([m.x, TOP], '線は、境目の全部を含む', C.green);
      if (on(t, 2)) s += send(t, B(2) + 200, 650, ...dx, '境目 50 の成績', C.orange, { w: '1 点', term: 'cut' }) + (t >= B(2) + 850 ? say([m.x, TOP], `横 ${pc(dotAt[0])}・縦 ${pc(dotAt[1])}`, C.orange) : '');
      if (on(t, 3)) s += say([l.x, TOP], '境目を、下げていく', C.orange) + (t >= B(3) + 1050 ? say([m.x, TOP], '左下から右上へ', C.green) : '');
      if (on(t, 4)) s += send(t, B(4) + 200, 650, ...ex, '組にして比べる', C.green, { w: '組', term: 'auc' }) + (ok ? say([r.x, TOP], `AUC ${AU}`, C.green) : '');
      if (t >= B(5) + 200) s += say([m.x, TOP], '点線は、でたらめの 0.5', C.orange);
      s += cl(t, 'ROC 曲線 ＝ 全部の境目の、誤報の割合と再現率を結んだ線', 'AUC ＝ その線の下の広さ。1.0 に近いほど、よく分けられる', '0.5 は、でたらめと同じ', 2270);
      s += reason(t, '境目を決める前に、AI の力を比べたいから', '適合率と再現率は、境目しだいで変わる。AUC は、境目に左右されない');
      s += eg(t, 2, '境目 50 の点', [`横：誤報 ${M50.fp} ÷ ${GOODS.length} ＝ ${pc(dotAt[0])}`, `縦：再現率 ${pc(dotAt[1])}`], C.orange) + eg(t, 3, '境目を下げる', ['左下から右上へ進む', '左上に近いほど、よい'], C.green) + eg(t, 4, `AUC ${AU}`, [`${PAIRS} 組のうち ${WINS} 組で`, '傷ありの方が、高い点'], C.green);
      return s; }) };

  // 8：マイクロ平均とマクロ平均
  const KR = KINDS.map(([, a, b]) => b / a), KSUM = KINDS.reduce((s, k) => s + k[2], 0);
  const S_AVG = { kind: 'inside', short: '2 つの平均', title: 'マイクロ平均とマクロ平均：3 種類以上のまとめ方', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'マイクロ平均は 1 件ずつ、マクロ平均は種類ごとに同じ重さ',
    layout: Z3(['mic', .8], ['kinds', .8], ['mac', .8]), metrics: { say: '種類ごとの当たり', ans: 'まとめた割合' },
    now: [[0, '結論：件数でまとめるか、種類でまとめるか', 'マイクロ平均とは、全部の件数を足してから出す割合です。マクロ平均とは、種類ごとに割合を出し、それを平均した数です。'],
      [B(1), '理由：少ない種類の失敗が、隠れるから', 'マイクロ平均は、件数の多い種類の成績に近づきます。マクロ平均は、少ない種類も同じ重さで数えます。'],
      [B(2), '具体例：靴の種類を当てる、別の AI', '運動靴は 12 足とも当たりました。革靴は 6 足のうち 3 足だけです。長靴は 2 足とも外れました。'],
      [B(3), `具体例：マイクロ平均は ${pc(MICRO)}`, `全部で 20 足、当たりは ${KSUM} 足なので、${pc(MICRO)} です。1 足に答えが 1 つなら、マイクロ平均は正解率と同じ数になります。`],
      [B(4), `具体例：マクロ平均は ${pc(MACRO)}`, `種類ごとの再現率は、${KR.map(pc).join('・')} です。足して 3 で割ると、${pc(MACRO)} です。長靴の失敗が、数に表れます。`],
      [B(5), '結論：だから、少ない種類が大事ならマクロ平均', 'どの種類も同じくらい大事なら、マクロ平均を見ます。会議では、どちらの平均かを必ず言います。']],
    paras: [p('<b>結論：</b>種類が 3 つ以上の時も、「長靴か、それ以外か」のように 1 種類ずつ陽性にすれば、適合率も再現率も出せます。それを 1 つにまとめる方法が、<b>マイクロ平均</b>と<b>マクロ平均</b>です。', 0),
      p('<b>理由：</b>マイクロは 1 件ずつ同じ重さ、マクロは種類ごとに同じ重さです。件数がそろっていれば、2 つは近い数になります。大きく離れたら、苦手な種類が隠れている合図です。', B(1)),
      p(`<b>具体例：</b>マイクロ平均は、（12＋3＋0）÷（12＋6＋2）＝ ${pc(MICRO)}。マクロ平均は、（${KR.map(pc).join('＋')}）÷ 3 ＝ ${pc(MACRO)}。同じ AI の、同じ答えです。`, B(3)),
      p('<b>結論：</b>まれな病気や、まれな故障のように、少ない種類ほど大事な仕事があります。その時に、マイクロ平均だけを見せると、弱い所が伝わりません。', B(5))],
    callout: ['試験での問われ方', '「どの種類も同じ重さで平均する」のがマクロ平均、「全部の件数をまとめて計算する」のがマイクロ平均です。少ない種類の成績が効くのは、マクロ平均です。'],
    changes: [['+', '種類が多い AI の弱い所に、気づける']],
    draw: fixed((t) => { const q = D3('mic', 'kinds', 'mac'); if (!q) return scene(); const [l, m, r] = q, toL = [[m.x - 50, 290], [l.x + 40, 290]], toR = [[m.x + 50, 290], [r.x - 40, 290]], mi = t >= B(3) + 900, ma = t >= B(4) + 900;
      const hl = t < B(1) ? (t < 950 ? [] : t < 1400 ? [0, 1, 2] : [[0, 1, 2][Math.min(2, Math.floor((t - 1400) / 200))]]) : on(t, 1) ? [t < B(1) + 550 ? 0 : 2] : on(t, 2) ? [Math.min(2, Math.floor((t - B(2)) / 350))] : on(t, 3) ? [0, 1, 2] : on(t, 4) ? [Math.min(2, Math.floor((t - B(4)) / 250))] : [2];
      let s = named(link(l, m, 95, 112) + link(m, r, 112, 95) + scene({ of: { mic: { t: 'マイクロ', rows: [['当たり', mi ? `${KSUM} 足` : '？'], ['全部', mi ? '20 足' : '？'], ['平均', mi ? pc(MICRO) : '？', GRN]] }, kinds: { hl, bad: t >= B(2) + 700 ? [[2, 2]] : [] }, mac: { t: 'マクロ', rows: [['足すと', ma ? pc(KR.reduce((a, b) => a + b, 0)) : '？'], ['種類', ma ? '3 つ' : '？'], ['平均', ma ? pc(MACRO) : '？', RED]] } } }), [l, '1 足ずつ、同じ重さ'], [m, '種類を当てた結果'], [r, '種類ごとに、同じ重さ']);
      if (t >= 950 && t < B(1)) s += say([t < 1400 ? l.x : r.x, TOP], t < 1400 ? '全部を足してから、割る' : '1 種類ずつ割って、平均', C.orange);
      if (on(t, 1)) s += t < B(1) + 550 ? say([l.x, TOP], '多い運動靴に近づく', C.orange) : say([r.x, TOP], '少ない長靴も同じ重さ', C.orange);
      if (on(t, 2)) s += say([m.x, TOP], ['運動靴 12 足中 12', '革靴 6 足中 3', '長靴 2 足中 0'][hl[0]], hl[0] === 2 ? C.red : C.blue);
      if (on(t, 3)) s += send(t, B(3) + 200, 700, ...toL, '全部の件数', C.green, { w: `${KSUM}÷20`, term: 'micro' }) + (mi ? say([l.x, TOP], `マイクロ平均 ${pc(MICRO)}`, C.green) : '');
      if (on(t, 4)) s += send(t, B(4) + 200, 700, ...toR, '種類ごとの割合', C.green, { w: '3 つ', term: 'macro' }) + (ma ? say([r.x, TOP], `マクロ平均 ${pc(MACRO)}`, C.red) : '');
      if (t >= B(5) + 200) s += say([m.x, TOP], '長靴は、1 足も当たらない', C.red);
      s += cl(t, 'マイクロ平均 ＝ 件数でまとめる、マクロ平均 ＝ 種類でまとめる', '1 件ずつ同じ重さか、種類ごとに同じ重さか', 'どちらの平均かを、必ず言う');
      s += reason(t, '少ない種類の失敗が、隠れるから', 'マイクロ平均は、件数の多い種類に近づく。マクロ平均は、どの種類も同じ重さ');
      s += eg(t, 2, '種類ごとの当たり', ['運動靴 12／12・革靴 3／6', ['長靴 0／2', C.red]], C.blue) + eg(t, 3, 'マイクロ平均', [`${KSUM} 足 ÷ 20 足 ＝ ${pc(MICRO)}`, '正解率と、同じ数'], C.green) + eg(t, 4, 'マクロ平均', [`（${KR.map((v) => Math.round(v * 100)).join('＋')}）÷ 3`, [`→ ${pc(MACRO)}。弱い所が出る`, C.red]], C.red);
      return s; }) };

  // 9：まとめ
  const MATOME = [['評価と混同行列', '正解率だけで決めず、4 つの箱に分けて数える'],
    ['見逃しと誤報', '偽陰性は見逃し、偽陽性は誤報。困る人と損が違う'],
    ['適合率と再現率', '「あり」の答えの正しさと、見つけた多さ。必ず並べて見る'],
    ['F 値と境目', 'F 値は 2 つを低い方に寄せてまとめた数。境目は、損を決めてから選ぶ'],
    ['ROC 曲線と AUC', '境目を決める前に、AI の力を比べる。0.5 は、でたらめと同じ'],
    ['マイクロ平均とマクロ平均', '件数でまとめるか、種類でまとめるか。少ない種類が大事ならマクロ平均']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：分ける AI の評価、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '見逃しと誤報を数え、損から考えて、任せてよい線を言える',
    layout: { cm: [126, 440, .7], line: [376, 440, .7], roc: [626, 440, .7], kinds: [874, 440, .7] },
    metrics: { say: '正解と AI の答え', ans: '任せてよいかの判断' },
    now: [[0, '要点 1：評価と混同行列', '評価は、間違い方まで数えることです。正解率だけで決めず、混同行列の 4 つの箱に分けて数えます。'],
      [B(1), '要点 2：見逃しと誤報', '偽陰性は見逃し、偽陽性は誤報です。困る人と損が違うので、どちらが重いかを先に決めます。'],
      [B(2), '要点 3：適合率と再現率', '適合率は、「あり」という答えの正しさです。再現率は、見つけた多さです。必ず 2 つを並べて見ます。'],
      [B(3), '要点 4：F 値と境目', 'F 値は、2 つを低い方に寄せてまとめた数です。境目は、見逃しと誤報の損を決めてから選びます。'],
      [B(4), '要点 5：ROC 曲線と AUC', '境目を決める前に、AI の力を比べる時に使います。AUC は 1.0 に近いほどよく、0.5 はでたらめと同じです。'],
      [B(5), '要点 6：マイクロ平均とマクロ平均', '件数でまとめるのがマイクロ平均、種類でまとめるのがマクロ平均です。少ない種類が大事なら、マクロ平均を見ます。']],
    paras: [p('<b>評価</b>は、<b>混同行列</b>から始めます。<b>偽陰性</b>（見逃し）と<b>偽陽性</b>（誤報）を分けて数え、<b>適合率</b>と<b>再現率</b>を並べて見ます。1 つの数で比べたい時は、<b>F 値</b>を使います。', 0),
      p('<b>境目</b>は、損を決めてから、検証データで選びます。境目を決める前に AI を比べる時は、<b>ROC 曲線</b>と <b>AUC</b>、種類が多い時は<b>マイクロ平均</b>と<b>マクロ平均</b>を見ます。', B(3))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '分ける AI の評価を、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('cm', 'line', 'roc', 'kinds'); if (!q) return scene(); const [c, l, r, k] = q, y = 290;
      const hot = t < B(1) ? (t < 950 ? [] : t < 1300 ? ['tp', 'tn'] : ['fn', 'fp']) : on(t, 1) ? (t < B(1) + 500 ? ['fn'] : ['fp']) : on(t, 2) ? (t < B(2) + 500 ? ['tp', 'fp'] : ['tp', 'fn']) : [];
      const cut = t < B(3) ? CUT : CUT - 20 * P(t, B(3) + 50, 700);
      let s = scene({ of: { cm: { hot }, line: { cut, small: true }, roc: { n: t < B(4) ? NR : Math.max(1, Math.round(NR * P(t, B(4), 700))), area: t >= B(4) ? P(t, B(4) + 500, 300) : 0 }, kinds: { hl: t >= B(5) ? (t < B(5) + 450 ? [0, 1, 2] : [2]) : [] } } });
      s = [[c, '混同行列'], [l, '点と境目'], [r, 'ROC 曲線'], [k, '3 種類の結果']].reduce((v, [ob, w]) => v.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 950 && t < B(1)) s += say([c.x, y], t < 1300 ? '当たりが 2 通り' : '外れも 2 通り', t < 1300 ? C.green : C.red);
      if (on(t, 1)) s += say([c.x, y], t < B(1) + 500 ? '偽陰性：見逃し' : '偽陽性：誤報', C.red);
      if (on(t, 2)) s += say([c.x, y], t < B(2) + 500 ? '適合率：この列' : '再現率：この行', C.green);
      if (on(t, 3) && t >= B(3) + 200) s += say([l.x, y], '損で、境目を選ぶ', C.orange);
      if (on(t, 4) && t >= B(4) + 600) s += say([r.x, y], `AUC ${AU}`, C.green);
      if (t >= B(5)) s += say([k.x, y], t < B(5) + 450 ? `マイクロ ${pc(MICRO)}` : `マクロ ${pc(MACRO)}`, t < B(5) + 450 ? C.green : C.red);
      s += note(20, 56, 304, '① 評価と混同行列', ['正解率だけで決めない', '4 つの箱に分けて数える'], C.orange, ap(t, 1700, 300));
      s += note(348, 56, 304, '② 見逃しと誤報', ['偽陰性は見逃し', '偽陽性は誤報'], C.red, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ 適合率と再現率', ['「あり」の答えの正しさと、', '見つけた多さを並べる'], C.green, ap(t, B(2) + 900, 400));
      s += note(20, 158, 304, '④ F 値と境目', ['低い方に寄せて、まとめる', '境目は、損を決めてから'], C.orange, ap(t, B(3) + 900, 400));
      s += note(348, 158, 304, '⑤ ROC 曲線と AUC', ['境目を決める前に比べる', '0.5 は、でたらめと同じ'], C.green, ap(t, B(4) + 900, 400));
      s += note(676, 158, 304, '⑥ マイクロ・マクロ平均', ['件数でか、種類でか', '少ない種類にはマクロ'], C.blue, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_EVAL, S_CM, S_ERR, S_PR, S_F, S_CUT, S_ROC, S_AVG, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：境目と、見逃し・誤報の損を動かすと、数と割合と損がどう変わるか ----
  // 損が同じ境目：5 点ずつ続く所だけ「〜」でつなぎ、離れた所は「・」で分ける
  const ran = (v) => v.reduce((g, c) => { const e = g.at(-1); if (e && c - e[1] === 5) e[1] = c; else g.push([c, c]); return g; }, []).map(([a, b]) => (a === b ? String(a) : `${a}〜${b}`)).join('・');
  const lab = { title: '境目を動かして、見逃しと誤報の釣り合いを見る', cam: CAM, layout: {},
    intro: '境目と、見逃し・誤報 1 足の損を動かします。見逃しと誤報のどちらが増えるか、損の合計が一番小さい境目はどこかを見ます。',
    params: [{ k: 'cut', label: '境目（この点以上を「傷あり」）', min: 0, max: 100, step: 5, v: CUT, unit: ' 点' }, { k: 'miss', label: '見逃し 1 足の損', min: 1000, max: 10000, step: 1000, v: MISS, unit: ' 円' }, { k: 'alarm', label: '誤報 1 足の損', min: 100, max: 3000, step: 100, v: ALARM, unit: ' 円' }],
    results(q) { const m = count(q.cut), r = rates(m); return [['渡す物', `境目 ${q.cut} 点`, 'say'], ['見逃し', `${m.fn} 足`], ['誤報', `${m.fp} 足`], ['正解率', pc(r.acc)], ['適合率', pc(r.pre)], ['再現率', pc(r.rec)], ['F 値', pc(r.f)], ['損の合計', yen(loss(m, q.miss, q.alarm)), 'ans']]; },
    preds: [{ q: '境目を 50 点から 30 点に下げると、見逃しと誤報はどうなる？', opts: ['見逃しも誤報も減る', '見逃しは減り、誤報は増える', '見逃しは増え、誤報は減る'], ans: 1, why: '30 点の傷ありの靴を見つけられるので、見逃しは 1 足から 0 足。かわりに、30〜49 点の傷のない靴 3 足も「傷あり」になり、誤報は 2 足から 5 足に増える。', tryit: '境目を 30 点にする' },
      { q: '見逃しが 1 足 1,000 円、誤報が 1 足 3,000 円なら、損の合計が一番小さい境目は？', opts: ['30', '50', '80'], ans: 2, why: `80 点なら、見逃し 2 足で 2,000 円。50 点は 7,000 円、30 点は 15,000 円。誤報の方が重いと、よい境目は高くなる。`, tryit: '見逃しの損を 1,000 円、誤報の損を 3,000 円にして、境目を 30・50・80 と動かす' }],
    draw: inked((q) => { const m = count(q.cut), r = rates(m), y = 440, l2 = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }), b = best(q.miss, q.alarm);
      return l2(290, 380) + l2(620, 720) + thing('line', 180, y, .84, { cut: q.cut }) + thing('cm', 500, y, .84, { m, hot: ['fn', 'fp'], names: ['tp', 'tn', 'fn', 'fp'] }) + thing('two', 820, y, .84, { t: '割合と F 値', rows: [['適合率', r.pre === null ? 'なし' : pc(r.pre)], ['再現率', pc(r.rec)], ['F 値', pc(r.f), GRN]] }) +
        namer('line', 180, 550, '右ほど、傷らしい点') + namer('cm', 500, 550, '行：本当 ／ 列：AI の答え') + namer('two', 820, 550, '割合と F 値') +
        note(20, 40, 470, '渡す物', [`境目：${q.cut} 点以上を「傷あり」と答える`, `損：見逃し ${yen(q.miss)}、誤報 ${yen(q.alarm)}`], C.blue) + note(530, 40, 450, '損の合計', [`${m.fn} 足 × ${yen(q.miss)} ＋ ${m.fp} 足 × ${yen(q.alarm)}`, `＝ ${yen(loss(m, q.miss, q.alarm))}（一番小さい境目は ${ran(b)}）`], C.green); }) };

  // ---- やってみる：検品の AI の境目を決める（この頁の中だけの模擬）。最後に、会議に出せる評価表が残る ----
  const HAND = 9; // 係の人が 1 日に見直せる足数
  const flagged = (c) => { const m = count(c); return m.tp + m.fp; };
  const line4 = (c) => { const m = count(c); return `境目 ${c}：見逃し ${m.fn} 足　誤報 ${m.fp} 足　「傷あり」の答え ${m.tp + m.fp} 足`; };
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: `傷のある靴を、客に 1 足も送りたくない。ただ、係の人が見直せるのは 20 足のうち ${HAND} 足まで。境目を決めて、わけを会議に出せる評価表にして。`,
    cards: ['show', 'cut 50', 'calc 適合率 50', 'calc 再現率 50', 'cut 30', 'choose 30', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '見逃しと誤報のどちらが重いかと、そのわけを予想してから、点の表を見る（show）', ok: (s) => !!s.f.show }, { t: '境目を下げると何が増えるかと、そのわけを予想してから、2 つ以上の境目を試す（cut 数）', ok: (s) => Object.keys(s.cuts).length >= 2 }, { t: '適合率と再現率を予想してから、自分で計算して、わけと比べる（calc 適合率 数 ／ calc 再現率 数）', ok: (s) => !!s.f['適合率'] && !!s.f['再現率'] }, { t: '店長の頼みに合う境目と、そのわけを予想してから、選ぶ（choose 数）', ok: (s) => !!s.f.pick }, { t: '会議で聞かれる事と、そのわけを予想してから、評価表を出す（sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で点を見て、cut で境目を試す', k: 'd' }], hist: [], f: {}, cuts: {}, cut: null }),
    metrics: (s) => ({ say: '靴の点と境目', ans: s && s.f ? (s.f.sheet ? '評価表ができた' : s.f.pick ? '境目を決めた' : '境目を選ぶ前') : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      const num = (v) => Number(v), okCut = (n) => Number.isFinite(n) && n >= 0 && n <= 100;
      if (c === 'show') { s.f.show = true; const g = (y) => SHOES.filter((e) => e[1] === y).map((e) => e[0]).sort((a, b) => b - a).join('・'); return { out: [o('検品の AI が付けた、傷らしさの点', 'h'), o(`傷あり ${BADS.length} 足：${g(1)}`), o(`傷なし ${GOODS.length} 足：${g(0)}`), o('# 30 点の傷ありが、傷なしの点に混ざっている。次は cut 50', 'd')] }; }
      m = /^cut (\d+)$/.exec(c);
      if (m) { const n = num(m[1]); if (!okCut(n)) return { out: [o('境目は、0〜100 の数にする。例：cut 50', 'e')] }; s.cuts[n] = true; s.cut = n; const b = count(n), over = b.tp + b.fp > HAND;
        return { out: [o(line4(n), 'h'), o(`真陽性 ${b.tp}　偽陰性 ${b.fn}　偽陽性 ${b.fp}　真陰性 ${b.tn}`), o(`理由：${b.fn ? `${n} 点より低い傷ありの靴を、通してしまう` : `傷ありで一番低い 30 点より、境目が${n === 30 ? '上にならない' : '低い'}ので、全部見つかる`}${over ? `。ただし、係の人が見直せる ${HAND} 足を超える` : ''}`), o(s.f['適合率'] && s.f['再現率'] ? '# 別の境目も試し、頼みに合う物を choose で選ぶ' : '# この 4 つの数から、適合率と再現率を計算してみる。例：calc 適合率 50', 'd')] }; }
      if (/^cut/.test(c)) return { out: [o('cut 境目の点。例：cut 50', 'e')] };
      m = /^calc (適合率|再現率) (\d+)%?$/.exec(c);
      if (m) { if (s.cut === null) return { out: [o('まだ計算できない。先に cut で、境目を 1 つ試す', 'e')] }; const w = m[1], b = count(s.cut), d = w === '適合率' ? b.tp + b.fp : b.tp + b.fn, v = div(b.tp, d), what = w === '適合率' ? '「傷あり」と答えた数' : '本当に傷がある数';
        if (v === null) return { out: [o(`境目 ${s.cut} では、「傷あり」の答えが 0 足。0 では割れないので、適合率は計算できない`, 'e'), o('# 次の一手：境目を下げて、もう一度試す', 'd')] };
        if (Math.abs(num(m[2]) - v * 100) > 1) return { out: [o(`違う。境目 ${s.cut} の${w}は、${m[2]}% ではない`, 'e'), o(`理由：${w}は、真陽性を${what}で割る。${what}は、${b.tp}＋${w === '適合率' ? b.fp : b.fn}＝${d} 足`, 'h'), o(`# 次の一手：${b.tp} ÷ ${d} を計算する`, 'd')] };
        s.f[w] = true; return { out: [o(`正しい：境目 ${s.cut} の${w}は、${pc(v)}`, 'h'), o(`理由：真陽性 ${b.tp} ÷ ${what} ${d} ＝ ${pc(v)}`), o(s.f['適合率'] && s.f['再現率'] ? '# 2 つとも計算できた。別の境目も cut で試す' : `# 次は calc ${w === '適合率' ? '再現率' : '適合率'} 数`, 'd')] }; }
      if (/^calc/.test(c)) return { out: [o('calc 適合率 数、または calc 再現率 数。例：calc 適合率 50', 'e')] };
      m = /^choose (\d+)$/.exec(c);
      if (m) { const n = num(m[1]); if (!okCut(n)) return { out: [o('境目は、0〜100 の数にする。例：choose 50', 'e')] }; if (Object.keys(s.cuts).length < 2) return { out: [o('まだ選べない。cut で、2 つ以上の境目を比べてから選ぶ', 'e')] }; const b = count(n), f = flagged(n);
        if (b.fn) return { out: [o(`違う。境目 ${n} では、傷のある靴を見逃す`, 'e'), o(`理由：見逃し ${b.fn} 足。店長の頼みは「客に 1 足も送りたくない」`, 'h'), o('# 次の一手：境目を下げて、見逃しが 0 足になる所を探す', 'd')] };
        if (f > HAND) return { out: [o(`違う。境目 ${n} では、係の人の手が足りない`, 'e'), o(`理由：「傷あり」の答えが ${f} 足で、見直せる ${HAND} 足を超える`, 'h'), o('# 次の一手：見逃しが 0 足のまま、境目を上げる', 'd')] };
        s.f.pick = n; return { out: [o(`正しい：境目を ${n} に決めた`, 'h'), o(`理由：見逃しは 0 足で、「傷あり」の答えも ${f} 足。見直せる ${HAND} 足に収まる`), o('# 次は sheet で、会議に出す評価表にする', 'd')] }; }
      if (/^choose/.test(c)) return { out: [o('choose 境目の点。例：choose 50', 'e')] };
      if (c === 'sheet') { if (!s.f.pick) return { out: [o('まだ出せない。先に choose で、境目を選ぶ', 'e')] }; s.f.sheet = true; const n = s.f.pick, b = count(n), r = rates(b);
        return { out: [o('検品の AI の評価表（会議に、そのまま出せる形）', 'h'), o('目的：傷のある靴を客に送らず、係の人の見直しも、手の足りる数に収める'), o('陽性：傷あり（見つけたい方）。重い外れは、見逃し（偽陰性）'), o(`混同行列：真陽性 ${b.tp}・偽陰性 ${b.fn}・偽陽性 ${b.fp}・真陰性 ${b.tn}（20 足）`), o(`割合：再現率 ${pc(r.rec)}、適合率 ${pc(r.pre)}、正解率 ${pc(r.acc)}`), o(`合格の線：見逃し 0 足、「傷あり」の答えは 20 足のうち ${HAND} 足まで`), o(`境目：${n} 点以上を「傷あり」とする。係の人が、全部を見直す`), o('確かめ方：この 20 足は、境目を選ぶための検証データ。使っていない試験データで、もう一度数える'), o('足りない所：傷ありは 4 足だけ。見逃し 0 は偶然かもしれないので、傷のある靴を集めて増やす'), o('見直す時：靴の種類や、写真の撮り方が変わった時。返品が 1 足でも出た時'), o('決める人：合格の線は店長、毎週の数え直しは検品の係'), o('# 足数や担当は例。自分の会社の数に書き替えて使う', 'd'), o('結果：任せてよい線と、そのわけを、数で説明できる評価表になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { f: {}, cuts: {}, cut: null }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ cut 数 ／ calc 適合率 数 ／ calc 再現率 数 ／ choose 数 ／ sheet ／ reset。例：cut 50')] };
      return { out: [o('使えるのは show・cut・calc・choose・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const has = s.cut !== null, n = has ? s.cut : CUT, m = count(n), ks = Object.keys(s.cuts);
      return thing('line', 140, 400, .78, { cut: n, plain: !has }) + thing('cm', 410, 400, .78, { m, open: has ? undefined : [], hot: has ? ['fn', 'fp'] : [], names: ['tp', 'tn', 'fn', 'fp'] }) + thing('two', 680, 400, .78, { t: has ? `境目 ${n}` : '境目 ？', rows: [['適合率', s.f['適合率'] && has ? (rates(m).pre === null ? 'なし' : pc(rates(m).pre)) : '？'], ['再現率', s.f['再現率'] && has ? pc(rates(m).rec) : '？']] }) +
        namer('line', 140, 482, '右ほど、傷らしい点') + namer('cm', 410, 482, '行：本当 ／ 列：AI') + namer('two', 680, 482, '2 つの割合') +
        note(24, 40, 772, '店長の頼み', [`客に、傷のある靴を送らない。見直せるのは 20 足のうち ${HAND} 足まで`], C.teal) +
        note(20, 506, 780, '決まった事', [[s.f.pick ? `境目：${s.f.pick} 点` : '境目：まだ', ks.length ? `試した境目：${ks.slice(-6).join('・')}` : '試した境目：まだ'].join('　')], s.f.sheet ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: '100 台のうち、故障は 1 台。何も調べずに、全部「故障なし」と答えた。正解率は？', opts: ['99%', '1%', '0%'], ans: 0, why: '故障でない 99 台が当たるので 99%。故障は 1 台も見つけていない。正解率だけで、合格を決められない例。' },
    { k: 'pick', q: '迷惑メールを探す AI の混同行列を作る。陽性にするのは？', opts: ['ふつうのメール', '数が多い方のメール', '迷惑メール'], ans: 2, why: '見つけたい方を陽性にする。良い悪いや、数の多さではない。迷惑メールを当てた数が真陽性、ふつうのメールを当てた数が真陰性になる。' },
    { k: 'pick', q: '本当は病気の人を、AI が「病気ではない」と答えた。この外れは？', opts: ['偽陽性', '偽陰性', '真陰性'], ans: 1, why: '後ろの言葉が AI の答え。「陰性」と答えて、それが「偽」（誤り）だったので、偽陰性。見逃しのこと。' },
    { k: 'pick', q: '真陽性 8、偽陽性 2、偽陰性 8 の時、適合率は？', opts: ['50%', '89%', '80%'], ans: 2, why: '適合率は、「あり」と答えた数で割る。8 ÷（8＋2）＝ 80%。50% は、本当の数で割った再現率。' },
    { k: 'pick', q: '同じ真陽性 8、偽陽性 2、偽陰性 8 の時、再現率は？', opts: ['50%', '80%', '62%'], ans: 0, why: '再現率は、本当にありの数で割る。8 ÷（8＋8）＝ 50%。答えは正しい事が多いのに、半分を見逃している。' },
    { k: 'pick', q: '適合率が 50%、再現率が 100% の時、F 値（2 つの調和平均）は？', opts: ['75%', '67%', '50%'], ans: 1, why: '2 × 0.5 × 1.0 ÷（0.5 ＋ 1.0）＝ 0.67。75% は、ふつうの平均。調和平均は、低い方に寄る。' },
    { k: 'pick', q: '「傷あり」と答える境目（しきい値）を上げた。起きやすい事は？', opts: ['見逃しも誤報も、同じ数だけ減る', '見逃しが減り、誤報が増える', '誤報が減り、見逃しが増える'], ans: 2, why: '線を上げると、「傷あり」の答えが減る。まちがって止める靴は減り、通してしまう傷の靴が増えやすい。' },
    { k: 'pick', q: 'ROC 曲線の、横と縦は？', opts: ['横が誤報の割合（偽陽性率）、縦が再現率', '横が適合率、縦が再現率', '横が正解率、縦が F 値'], ans: 0, why: '境目を動かすと、誤報の割合（陰性のうち、誤って陽性と答えた割合）と再現率が、いっしょに変わる。その点を結んだ線。' },
    { k: 'pick', q: 'ある AI の AUC が 0.5 だった。何が言える？', opts: ['半分の境目で、完全に分けられる', 'でたらめに点を付けた時と、変わらない', '適合率が、ちょうど 50% になる'], ans: 1, why: 'AUC は、陽性の方が高い点になる組の割合。0.5 なら、どちらが高いかは五分五分で、分ける力が無い。1.0 に近いほどよい。' },
    { k: 'pick', q: '3 種類の故障を当てる AI。とても少ない故障の成績も、同じ重さで見たい。使うのは？', opts: ['マクロ平均', 'マイクロ平均', '正解率'], ans: 0, why: 'マクロ平均は、種類ごとに割合を出してから平均する。マイクロ平均と正解率は、件数の多い故障の成績に近づく。' },
    { k: 'order', q: '検品の AI を任せてよいかを決める。順に並べる', items: ['見逃しと誤報の、どちらが重いかを決める', '合格の線を、数で決める', '検証データで混同行列を作り、境目を選ぶ', '使っていない試験データで、線を超えるか確かめる', '使い始めてからも、見逃しと誤報を数え直す'], shuffled: ['検証データで混同行列を作り、境目を選ぶ', '使い始めてからも、見逃しと誤報を数え直す', '見逃しと誤報の、どちらが重いかを決める', '使っていない試験データで、線を超えるか確かめる', '合格の線を、数で決める'], why: '正しい順は、重い外れ → 合格の線 → 境目 → 試験データ → 数え直し。結果を見てから線を決めると、都合のよい線になる。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「AI の評価」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['AI の成績は、正解率だけで決めないでください', 'なぜなら、見つけたい物が少ないと、何も見つけなくても正解率は高くなるからです', '例えば検品です。20 足のうち傷ありは 4 足。全部「傷なし」と答えても、正解率は 80% でした', 'だから、見逃しと誤報を分けて数え、どちらが重いかを決めてから、任せる線を引いてください'], shuffled: ['例えば検品です。20 足のうち傷ありは 4 足。全部「傷なし」と答えても、正解率は 80% でした', 'AI の成績は、正解率だけで決めないでください', 'だから、見逃しと誤報を分けて数え、どちらが重いかを決めてから、任せる線を引いてください', 'なぜなら、見つけたい物が少ないと、何も見つけなくても正解率は高くなるからです'], why: '正しい順は、正解率だけで決めない → 高く見えるから → 検品の例 → だから分けて数える。最後に、聞き手がする事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「正解率 95% なら、もう導入してよいのでは」。一番よい答えは？', opts: ['はい。95% は十分に高い数だからです。すぐに全部の店で使い始めましょう。困った事が起きたら、その時に考えれば間に合います', 'いいえ。AI は 100% でなければ、仕事に使えないからです。完全に当たるようになるまで、何年でも待ちましょう', 'まだ決められません。見逃しの数が分からないからです。再現率と適合率も出し、見逃しの損から決めた線を超えたら、1 つの店で試しましょう'], ans: 2, why: '結論 → わけ → 次の一手の順で答える。正解率の裏に隠れた見逃しを示し、何がそろえば進めるかまで言うと、話が進む。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「見逃しを 0 にできないの」。一番よい答えは？', opts: ['できます。設定を変えるだけなので、だれも困りません。今日から、見逃しが起きないと客にも約束しましょう', '境目を下げれば減りますが、誤報が増え、見直す靴も増えます。何足まで見直せるかを教えてください。その範囲で、見逃しが一番少ない線を選びます', 'AI が決める事なので、だれにも変えられません。見逃しが出たら、客に謝るしかありません'], ans: 1, why: '見逃しと誤報は、片方を減らすともう片方が増えやすい。できる事と、かわりに増える手間を言い、現場の人に決めてもらう数を聞く。新しい靴でも 0 が続くとは、約束しない。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { shoes: '靴：黄色が、傷あり', head: '検品の AI', score: '正解と比べた結果', cm: '行：本当 ／ 列：答え', guest: '客', staff: '検品の係', pre: '「あり」の答えの正しさ', rec: '見つけた多さ', two: '2 つの割合', f1: '1 つにまとめた数', line: '右ほど、傷らしい点', roc: '横：誤報 ／ 縦：再現率', auc: '点の付け方の良さ', mic: '1 件ずつ、同じ重さ', kinds: '3 種類の結果', mac: '種類ごとに、同じ重さ' };
  const hide = (t, ...n) => ({ t, rows: n.map((x) => [x, '？']) }), BOX = { m: { tp: 8, fn: 8, fp: 2, tn: '？' }, names: ['tp', 'fn', 'fp'] };
  const PLAIN = { shoes: {}, score: hide('結果', '当たり', '外れ'), cm: { open: [] }, pre: hide('適合率', '割合'), rec: hide('再現率', '割合'), two: hide('2 つの割合', '適合率', '再現率'), f1: hide('まとめ方', '平均', 'F 値'), line: { plain: true, small: true }, roc: { n: 0 }, auc: hide('AUC', '割合'), mic: hide('マイクロ', '平均'), mac: hide('マクロ', '平均') };
  const ALL = ['cm', 'line', 'roc', 'kinds'], ROCQ = ['line', 'roc', 'auc'];
  const Q_FIG = [[1, ['shoes', 'head', 'score']], [2, ['shoes', 'head', 'cm'], (a) => ({ cm: a ? { names: ['tp', 'tn'], hot: ['tp', 'tn'] } : { open: [] } })], [3, ['guest', 'cm', 'staff'], (a) => ({ cm: a ? { names: ['fn', 'fp'], hot: ['fn'] } : { open: [] } })],
    [4, ['pre', 'cm'], (a) => ({ cm: { ...BOX, hot: a ? ['tp', 'fp'] : [] }, pre: a ? { t: '適合率', rows: [['真陽性', '8'], ['「あり」', '10'], ['割合', '80%', GRN]] } : PLAIN.pre })], [4, ['cm', 'rec'], (a) => ({ cm: { ...BOX, hot: a ? ['tp', 'fn'] : [] }, rec: a ? { t: '再現率', rows: [['真陽性', '8'], ['本当', '16'], ['割合', '50%', GRN]] } : PLAIN.rec })],
    [5, ['two', 'f1'], (a) => ({ two: { t: '2 つの割合', rows: [['適合率', '50%'], ['再現率', '100%']] }, f1: a ? { t: 'まとめ方', rows: [['平均', '75%'], ['F 値', '67%', GRN]] } : PLAIN.f1 })], [6, ['line', 'cm'], (a) => (a ? { line: { cut: 80 }, cm: { m: M80, hot: ['fn'], names: ['fn', 'fp'] } } : { line: { cut: CUT } })],
    [7, ROCQ, (a) => (a ? { roc: { n: NR } } : {})], [7, ROCQ, (a) => (a ? { roc: { n: 0, pair: true }, auc: { t: 'AUC', rows: [['割合', '0.5', RED]] } } : {})], [8, ['mic', 'kinds', 'mac'], (a) => (a ? { mic: { t: 'マイクロ', rows: [['平均', pc(MICRO)]] }, mac: { t: 'マクロ', rows: [['平均', pc(MACRO), RED]] } } : {})],
    [9, ALL], [9, ALL], [4, ['pre', 'cm', 'rec']], [6, ['line', 'cm', 'staff']]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], n = ids.length, xs = n === 4 ? [128, 376, 624, 872] : n === 3 ? [180, 500, 820] : [310, 690], o = of ? of(!!ans) : {};
    return ids.map((id, i) => thing(id, xs[i], 410, OB[id].k === 'head' || OB[id].k === 'person' ? .92 : n === 4 ? .7 : .8, o[id] || PLAIN[id] || {}) + namer(id, xs[i], 520, n === 4 ? { cm: '混同行列', line: '点と境目', roc: 'ROC 曲線', kinds: '3 種類の結果' }[id] : NAME[id])).join('') +
      note(250, 70, 500, '分ける AI の評価', [no === 9 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    eval: { t: '評価', m: ['評価'], d: 'AI の答えを正解と比べ、どれだけ当たり、どう間違えたかを数えること。' },
    acc: { t: '正解率', m: ['正解率'], d: '当たった数を、全部の数で割った割合。' },
    shoes: { t: '検品する 20 足', m: [], d: '黄色でひびのある靴が、傷あり（4 足）。青い靴が、傷なし（16 足）。' },
    ai: { t: '検品の AI', m: ['検品の AI'], d: '靴を見て、「傷あり」か「傷なし」かを答える AI。' },
    score: { t: '結果の板', m: [], d: 'AI の答えを、正解と比べて数えた結果。' },
    cm: { t: '混同行列', m: ['混同行列'], d: '本当の種類と AI の答えの組ごとに、数を並べた表。ここでは、行が本当、列が AI の答え。' },
    pos: { t: '陽性・陰性', m: [], d: '見つけたい方が陽性、もう一方が陰性。良い悪いの意味ではない。' },
    tp: { t: '真陽性', m: ['真陽性'], d: '陽性を、陽性と当てた数。' },
    tn: { t: '真陰性', m: ['真陰性'], d: '陰性を、陰性と当てた数。' },
    fn: { t: '偽陰性', m: ['偽陰性'], d: '陽性なのに、陰性と答えた数。見逃し。' },
    fp: { t: '偽陽性', m: ['偽陽性'], d: '陰性なのに、陽性と答えた数。誤報。' },
    guest: { t: '客', m: [], d: '靴を買う人。見逃しがあると、傷のある靴が届く。' },
    staff: { t: '検品の係', m: [], d: '「傷あり」と言われた靴を、もう一度見る人。誤報があると、手間が増える。' },
    pre: { t: '適合率', m: ['適合率'], d: '「あり」と答えた中で、本当にありだった割合。真陽性 ÷（真陽性＋偽陽性）。' },
    rec: { t: '再現率', m: ['再現率'], d: '本当にありの中で、見つけた割合。真陽性 ÷（真陽性＋偽陰性）。' },
    rates: { t: '2 つの割合', m: [], d: '適合率（「あり」の答えの正しさ）と、再現率（見つけた多さ）。' },
    f1: { t: 'F 値', m: ['F 値'], d: '適合率と再現率を、低い方に寄せて 1 つにした数。2 × 適合率 × 再現率 ÷（適合率＋再現率）。' },
    harm: { t: '調和平均', m: ['調和平均'], d: '低い方の数に強く引かれる平均で、F 値に使う。2 × 掛けた数 ÷ 足した数で出す。' },
    fpr: { t: '偽陽性率', m: ['偽陽性率', '誤報の割合'], d: '陰性のうち、誤って陽性と答えた割合。偽陽性 ÷（偽陽性＋真陰性）。' },
    cut: { t: '境目', m: ['境目', 'しきい値'], d: 'AI の点が、何点から「あり」と答えるかを決める線。' },
    valid: { t: '検証データ', m: ['検証データ'], d: '学ばせていない、選ぶために使うデータ。第 23 回で見た。' },
    test: { t: '試験データ', m: ['試験データ'], d: '最後に 1 回だけ使って、本当の力を確かめるデータ。第 23 回で見た。' },
    roc: { t: 'ROC 曲線', m: ['ROC 曲線'], d: '境目を動かした時の、誤報の割合（横）と再現率（縦）を結んだ線。' },
    auc: { t: 'AUC', m: ['AUC'], d: 'ROC 曲線の下の広さ。陽性と陰性を 1 つずつ選んだ時、陽性の方が高い点になる割合と同じ。' },
    kinds: { t: '3 種類の結果', m: [], d: '靴の種類を当てる別の AI の、種類ごとの足数と、当たった数。' },
    micro: { t: 'マイクロ平均', m: ['マイクロ平均'], d: '全部の件数を足してから出す割合。1 件ずつ、同じ重さ。' },
    macro: { t: 'マクロ平均', m: ['マクロ平均'], d: '種類ごとに割合を出し、それを平均した数。種類ごとに、同じ重さ。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: 'コンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-010', tab: '分ける AI の評価', color: C.orange,
    kick: 'AI・機械学習 ・ 第 35 回 ／ 全 251 回', title: '分ける AI を評価する',
    goal: '見逃しと誤報を数え、任せてよい線を決めた評価表を、会議に出せる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['傷のない靴', C.blue], ['傷のある靴', C.yellow], ['AI がしていること', C.orange], ['当たり', C.green], ['外れ・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { shoes: SHOES, count, rates, loss, never: NEVER, auc: AUC, roc: ROC, micro: MICRO, macro: MACRO, best, ran }, // 頁の中の計算（ai-010.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '正解率だけで決めない。見逃しと誤報を分けて数え、損を決めてから、任せる線を引く' });
})();
