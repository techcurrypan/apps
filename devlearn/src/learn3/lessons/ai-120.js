// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-120：資料を取り込む（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：文字の取り出し・OCR・表・重複の公式の案内と論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-119.js・ai-118.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-120.test.ts が確かめる）。規程・金額・確かさは、説明のために決めた例 ----
  // 2 つの章に、同じ形の表がある。役職・日当・宿泊
  const CH = [{ c: '国内', no: 3, pg: 5, R: [['一般', 2000, 9000], ['課長', 3000, 12000], ['部長', 4000, 15000]] }, { c: '海外', no: 4, pg: 8, R: [['一般', 6000, 18000], ['課長', 7000, 20000], ['部長', 8000, 25000]] }];
  const COL = ['日当', '宿泊'], MIS = 1000, CONF = .58; // 8 頁は紙を写した絵。OCR が、課長の日当 7,000 を 1,000 と読み違えた
  const yen = (n) => `${n.toLocaleString('en-US')} 円`, num = (n) => n.toLocaleString('en-US');
  const QS = [{ n: 1, w: '課長の海外の日当は？', k: ['課長', '海外', '日当'], a: [7000] }, { n: 2, w: '課長の国内の日当と宿泊は？', k: ['課長', '国内', '日当', '宿泊'], a: [3000, 12000] }];
  // 取り込んだ文を作る。t：表を 1 升ずつの文に直したか、h：見出しを付けたか、d：重複を除いたか、o：8 頁（0 読めていない・1 読み違い・2 直した）
  const build = ({ t = 0, h = 0, d = 0, o = 2 } = {}) => CH.filter((c) => c.no === 3 || o).flatMap((c) => c.R.flatMap(([r, ...v]) => { const V = v.map((x) => (o === 1 && x === 7000 ? MIS : x)), top = h ? `${c.c}出張　` : ''; return (t ? V.map((x, i) => ({ s: `${top}${r}の${COL[i]}：${yen(x)}`, v: [x] })) : [{ s: `${top}${r} ${V.map(num).join(' ')}`, v: V }]).map((x) => ({ ...x, c: c.c, pg: c.pg, r })); })).flatMap((x) => Array.from({ length: d ? 1 : 3 }, () => x)); // 同じ PDF が 3 か所にある
  // 探す：質問の言葉が多く入っている順に、上位 3 件（同じ数なら前から）
  const find = (S, q, k = 3) => S.map((x, i) => ({ ...x, i, n: q.k.filter((w) => x.s.includes(w)).length })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, k);
  // 答えの候補：一番よく合った文に入っている数。質問 2 は、そろった数を見る
  const cand = (S, q) => { const f = S.map((x) => ({ ...x, n: q.k.filter((w) => x.s.includes(w)).length })), m = Math.max(...f.map((x) => x.n)); return [...new Set(f.filter((x) => x.n === m).flatMap((x) => x.v))]; };
  // 上位 3 件に入らなかったが、同じだけ合う文（同じ文は 1 つに）
  const rest = (S, q) => { const c = (x) => q.k.filter((w) => x.s.includes(w)).length, T = find(S, q), m = c(T[0]); return [...new Set(S.filter((x) => c(x) === m).map((x) => x.s))].filter((w) => !T.some((x) => x.s === w)); };
  const ans = (S, q) => { const top = find(S, q); if (q.n === 1) { const c = cand(S, q); return c.length === 1 ? { ok: c[0] === 7000, s: yen(c[0]), c } : { ok: false, s: `決められない（${c.length === 2 ? c.map(num).join(' か ') : `${c.length} つの数`}）`, c }; } const c = [...new Set(top.filter((x) => x.v.length === 1 && x.r === '課長' && x.s.includes('国内')).flatMap((x) => x.v))], ok = q.a.every((x) => c.includes(x)); return { ok, s: ok ? '日当と宿泊' : c.length ? (c[0] === 3000 ? '日当だけ' : '宿泊だけ') : '決められない', c }; };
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
  // 取り込む道具：上から紙を入れる箱。探す道具（o.term が seek）は、紙の代わりに虫めがね。o.rows＝正面の字、o.lit：動いている（灯りが黄）、o.warn：注意（赤）
  function drawMach(ob, o = {}) { const { x, y, s } = ob, W = 210, D = 70, L = localProj(x, y, s); BS = s; const rows = o.rows || [['取り込む'], ['道具']];
    return base(ob, W + 24, D + 50, o) + rprism(rrectPts(-W / 2 - 4, -D / 2 - 4, W + 8, D + 8, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-W / 2, -D / 2, W, D, 12), 8, 88, ob.c, { topPct: 24, shadow: false }, L) +
      rprism(rrectPts(-62, -7, 124, 14, 4), 96, 2, INKC, { topPct: 0, shadow: false }, L) + (o.term === 'seek' ? onFront(L, -52, 0, 146, s, `<path d="M60 31L75 45" stroke="#fffdf8" stroke-width="13" stroke-linecap="round"/><circle cx="47" cy="20" r="21" fill="#fffdf8"/><path d="M60 31L75 45" stroke="${INKC}" stroke-width="8" stroke-linecap="round"/><circle cx="47" cy="20" r="17" fill="#dcebfb" stroke="${INKC}" stroke-width="4"/><path d="M37 19a10 10 0 0 1 8-8" fill="none" stroke="#fffdf8" stroke-width="3.4" stroke-linecap="round"/>`) : rprism(rrectPts(-52, -3, 104, 6, 2), 98, 24, '#fffdf8', { topPct: 4, shadow: false }, L)) +
      onFront(L, -W / 2, D / 2, 96, s, `<rect x="12" y="10" width="${W - 50}" height="68" rx="8" fill="#fffdf8" ${SK}/>` + rows.map((r, i) => tx(12 + (W - 50) / 2, (rows.length > 1 ? 38 : 52) + i * 27, r[0], { a: 'middle', z: 21 })).join('') + `<circle cx="${W - 19}" cy="26" r="8" fill="${o.warn ? '#e0604c' : o.lit ? C.yellow : '#fffdf8'}" ${SK}/><path d="M${W - 27} 50h16M${W - 27} 60h16" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`); }
  // 資料の 1 頁：見出しと、表か文。scan：紙を写した絵（少し傾いて、灰色）
  const page = (title, rows, o = {}) => ({ pic: () => `<g${o.scan ? ' transform="rotate(-2.5 118 71)"' : ''}>` + (o.scan ? '<rect x="12" y="10" width="212" height="122" rx="3" fill="#ddd8cb"/>' : '') + tx(118, 29, title, { a: 'middle', z: 20 }) + rows.map((r, i) => r.map((w, j) => (r.length === 1 ? tx(118, 60 + i * 30, w, { a: 'middle', z: 20 }) : tx([40, 103, 185][j], 60 + i * 30, w, { a: 'middle', z: 20 }))).join('')).join('') + (rows[0].length > 1 ? `<path d="M14 38H222M14 68H222M14 98H222M67 38V128M140 38V128" stroke="${INKC}" stroke-width="1.3"/>` : `<path d="M30 37H206" stroke="${INKC}" stroke-width="1.3"/>`) + '</g>' });
  const DRAW = { man: drawMan, db: drawMach, doc: (ob, o) => face(drawDoc)(ob, o), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問の文: 'text', 考える所: 'q', 資料の頁: 'pg', 紙を写した頁: 'scan', 取り出した文: 'raw', 同じ資料: 'dup', 似た資料: 'dup', 取り込む道具: 'mach', 取り出す道具: 'mach', 'OCR の道具': 'ocrm', 直す道具: 'mach', 重複を除く道具: 'mach', 探す道具: 'seek' };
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
  const QT = '質問の文', TH = '考える所', PG = '資料の頁', SC = '紙を写した頁', RW = '取り出した文', DP = '同じ資料', DS = '似た資料', MK = '取り込む道具', ME = '取り出す道具', MO = 'OCR の道具', MF = '直す道具', MD = '重複を除く道具', MS = '探す道具';
  const N_IN = names(M3([TH, MK, '取り込む物'], [TH, MS, '探して読む物'], [PG, ME, '読める文'], [PG, ME, '崩れた表'], [SC, ME, '取れた字'], [TH, MK, 'これから']));
  const N_EX = names(M3([PG, ME, '写した字'], [TH, ME, 'PDF に有る物'], [PG, ME, 'そのままの文'], [PG, ME, '混ざった行'], [PG, ME, '余分な字'], [TH, ME, '見比べる所']));
  const N_OC = names(M3([SC, MO, '読んだ字'], [TH, ME, '頁の種類'], [SC, ME, '取れた字'], [SC, MO, '読めた字'], [SC, MO, '読み違い'], [TH, MO, '人が見る所']));
  const N_TB = names(M3([PG, MF, '升ごとの文'], [TH, MS, '数の意味'], [RW, MS, '答えの候補'], [PG, MF, '直した文'], [PG, MF, '続きの表'], [TH, MF, '付ける物']));
  const N_HD = names(M3([PG, MF, '文に付ける物'], [TH, MS, '同じ言葉'], [QT, MS, '章の名前無し'], [QT, MS, '章の名前有り'], [QT, MS, '答えの出所'], [TH, MF, '残す物']));
  const N_DU = names(M3([DP, MD, '残す数'], [TH, MS, '埋まる 3 件'], [QT, MS, '除く前'], [QT, MS, '除いた後'], [DS, MD, '使う版'], [TH, MD, '決める事']));
  const N_CH = names(M3([TH, MK, '頁ごとの道'], [TH, MK, '混ざった頁'], [PG, ME, '文字の頁'], [SC, MO, '絵の頁'], [PG, MK, '難しい頁'], [TH, MK, '進める順']));
  const N_CK = names(M3([TH, MS, '比べる物'], [TH, MS, '間違いの元'], [QT, MS, '数だけ直した'], [QT, MS, '表も直した'], [QT, MS, '両方直した'], [TH, MS, '先に作る質問']));
  // 図の中の動き：i 番目の動きの、始めから d ミリ秒で 0 → 1
  const go = (t, i, d = 750, a = 120) => clamp((t - B(i) - a) / d);
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k - 1e-9));
  // 1 つのステップの図：c.nm＝物の名前、c.L[i]＝左の板、c.db(i, k, g, t)＝棚の様子、c.T[i](v, k)＝結果の表
  const view = (c) => fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene();
    return chain(t, q, 6, { rows: c.rows, hop: c.hop, wait: c.wait, ab: c.ab, nm: c.nm, of: (i, k, g) => [c.L[i], c.db(i, k, g, t), c.T[i](V(k), k)] }) + cl(t, ...c.cl) + reason(t, ...c.why) + c.eg.map((e, n) => eg(t, n + 2, ...e)).join(''); });
  const LAY = Z3(['job', .84], ['db', .94], ['res', .84]);
  const oks = (k, ...a) => a.filter(([i]) => i < k); // 出た行だけに色を付ける
  // 1：資料の取り込みとは
  const T_KU = page('海外出張', [['役職', '日当', '宿泊'], ['課長', '7,000', '20,000'], ['部長', '8,000', '25,000']]), T_SC = page('海外出張', [['役職', '日当', '宿泊'], ['課長', '7,000', '20,000'], ['部長', '8,000', '25,000']], { scan: true }), T_TX = page('第 1 章 目的', [['出張の費用を'], ['正しく払うため'], ['この規程を作る']]);
  const T_NA = page('国内出張', [['役職', '日当', '宿泊'], ['課長', '3,000', '12,000'], ['部長', '4,000', '15,000']]); // 5 頁。字が入っている
  const S_IN = { kind: 'intro', short: '取り込み', title: '資料の取り込みとは：探して読める文に直して、しまう事', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '取り込みとは、資料を、探して読める文に直してしまう事',
    layout: LAY, metrics: { say: '元の資料', ans: '取れた文' },
    now: [[0, '結論：読める文に、直す', '資料の取り込みとは、PDF や表を、探して読める文に直してから、しまう事です。'],
      [B(1), '理由：後の仕事は、文しか見ない', '探す道具も、答えを作る LLM も、取り込んだ文を使います。文が崩れていれば、答えも崩れるからです。'],
      [B(2), '具体例：文だけの頁', '「第 1 章 目的」のような、文だけの頁は、そのまま読める文になりました。'],
      [B(3), '具体例：表の頁', '国内出張の表の頁は、線と見出しが外れて、「課長 3,000 12,000」という数の並びになりました。'],
      [B(4), '具体例：紙を写した頁', '紙を写した頁は、見た目は字でも、中身は 1 枚の絵です。取れた字は、0 字でした。'],
      [B(5), '結論：だから、直して確かめる', 'この回の終わりには、崩れた表と見出しを直し、答えが良くなったかを示して、会議で提案できます。']],
    paras: [p('<b>結論：</b><b>資料の取り込み</b>とは、ばらばらの形の資料を、検索と LLM が使える文にそろえる仕事です。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>RAG の答えが違う時、LLM を替える前に、取り込んだ文を見ます。文に答えが入っていなければ、どんな LLM でも、資料からは答えられないからです。', B(1)),
      p('<b>具体例：</b>同じ 1 つの PDF の中に、文の頁、表の頁、紙を写した頁が混ざっている事があります。この回の規程・金額は、説明のために決めた例です。', B(4)),
      p('<b>結論：</b>直す所は 5 つです。文字の取り出し、OCR、表の扱い、見出しと頁、重複の除去を、順に見ます。', B(5))],
    callout: ['間違えやすい所', '「PDF を入れたら、全部読まれた」とは限りません。入れた後に、取れた文を開いて見るまで、分かりません。'],
    changes: [['+', '取り込みが、答えの良し悪しを決めるわけを言える']],
    draw: view({ nm: N_IN, rows: { 0: 2, 1: 2, 2: 3, 3: 2, 4: 1, 5: 2 }, hop: { 2: [[0, 1, '文の頁', '文', U]], 3: [[0, 1, '表の頁', '表', U]], 4: [[0, 1, '写した頁', '絵', U]] },
      L: [q2('何を、', '取り込む？'), q2('元のまま', 'では？'), T_TX, T_NA, T_SC, q2('崩れた文を、', '直せる？')],
      db: (i, k, g) => ({ rows: i === 1 ? [['検索と'], ['LLM']] : [1, 5].includes(i) || !i ? [['読める文に'], ['直す']] : [['字を'], ['取り出す']], lit: i > 1 && i < 5 && g > 0, warn: i === 4 && k > 0 }),
      T: [(v, k) => T2('資料', 'すると', [['PDF', v(0, '読める文')], ['表', v(1, '読める文')]], { hl: k - 1 }), (v, k) => T2('使う所', '見る物', [['検索', v(0, '取った文')], ['LLM', v(1, '取った文')]], { hl: k - 1 }), (v, k) => one('取れた文', [v(0, '出張の費用を'), v(1, '正しく払うため'), v(2, 'この規程を作る')], { hl: k - 1, good: oks(k, [0, 0], [1, 0], [2, 0]) }), (v, k) => one('取れた文', [v(0, '課長 3,000 12,000'), v(1, '部長 4,000 15,000')], { hl: k - 1, bad: oks(k, [0, 0], [1, 0]) }), (v, k) => one('取れた文', [v(0, '0 字')], { hl: k - 1, bad: oks(k, [0, 0]) }), (v, k) => T2('する事', '見る所', [['直す', v(0, '表・見出し')], ['比べる', v(1, '答え')]], { hl: k - 1 })],
      ab: { 1: [2, '元は、見ない', R], 2: [2, 'そのまま、読める', G], 3: [2, '何の数か、不明', R], 4: [2, '中身は、絵', R], 5: [2, '答えで、確かめる', C.teal] },
      cl: ['資料の取り込み ＝ 資料を、探して読める文に直して、しまう事', 'PDF も表も、文にそろえる', '入れるだけ では、読まれない'],
      why: ['探す道具も LLM も、取り込んだ文だけを使うから', '文が崩れていれば、答えも崩れる'],
      eg: [['文の頁', ['そのまま、文になる', '→ 直さなくてよい'], G], ['表の頁', ['「課長 3,000 12,000」', ['→ 何の数か、分からない', R]], R], ['写した頁', ['中身は、1 枚の絵', ['→ 取れた字は、0 字', R]], R]] }) };

  const Q1 = q2('課長の海外の', '日当は？'), Q2 = q2('課長の国内の', '日当と宿泊は？'), yl = (a) => a.map(yen);
  // 2：文字の取り出し
  const S_EX = { kind: 'mech', short: '取り出し', title: '文字の取り出し：PDF の中に入っている字を、写す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '文字の取り出しとは、PDF に入っている字を、順に写す事',
    layout: LAY, metrics: { say: '写す頁', ans: '取れた字' },
    now: [[0, '結論：入っている字を、写す', '文字の取り出しとは、PDF の中に入っている字を、そのまま順に写す事です。字を見て読むのではありません。'],
      [B(1), '理由：PDF は、字の置き場所の紙', 'PDF に書いてあるのは、主に「どこに、どの字を置くか」です。段落や表の印は、無い事が多いからです。'],
      [B(2), '具体例：1 段の文', '上から下へ 1 段で書いた頁は、順番どおりに取れました。速く、読み違いもありません。'],
      [B(3), '具体例：2 段の文', '左右 2 段の頁は、横の 1 行としてつながり、左の文と右の文が混ざりました。'],
      [B(4), '具体例：頁の上と下の字', '全部の頁にある「社外秘」と頁の番号も、文の途中に入りました。中身ではないので、外します。'],
      [B(5), '結論：だから、元の頁と並べる', '取り出した文を、元の頁と並べて見ます。順番・混ざった字・抜けた字の 3 つを見ます。']],
    paras: [p('<b>結論：</b><b>文字の取り出し</b>は、字の情報が入っている PDF に使います。文書を作る道具から PDF にした物は、たいてい字が入っています。', 0),
      p('<b>理由：</b>2027 年 1 月に見た取り出しの道具の案内には、PDF には「意味の層が無い」とありました。どこが見出しで、どこが頁の番号かは、書かれていない事が多いのです。', B(1)),
      p('<b>具体例：</b>2 段の頁は、段ごとに分けて取り出します。頁の上と下の決まった場所を外す方法も、同じ案内に載っていました。頁の番号は、文から外しても、別に残します。', B(4)),
      p('<b>結論：</b>字が入っているかは、PDF を開いて、字を選べるかで見当が付きます。選べなければ、次の OCR を使います。', B(5))],
    callout: ['間違えやすい所', '「字が取れた」と「正しい順で取れた」は別です。字の数だけを見ると、混ざった文に気づけません。'],
    changes: [['+', '取り出した文の、どこを見ればよいかを 3 つ言える']],
    draw: view({ nm: N_EX, rows: { 0: 1, 1: 3, 2: 3, 3: 2, 4: 3, 5: 3 }, hop: { 2: [[0, 1, '1 段の頁', '文', U]], 3: [[0, 1, '2 段の頁', '2 段', U]], 4: [[0, 1, '頁ごと', '5', U]] },
      L: [T_TX, q2('PDF の', '中身は？'), T_TX, page('2 段の頁', [['日当は　　宿泊は'], ['役職で　　地域で'], ['決める　　決める']]), page('社外秘', [['日当は、次の'], ['表のとおり'], ['5']]), q2('どこを、', '見る？')],
      db: (i, k, g) => ({ rows: [['字を'], ['写す']], lit: i > 1 && i < 5 && g > 0, warn: (i === 3 || i === 4) && k > 0 }),
      T: [(v, k) => one('写した字', [v(0, '出張の費用を…')], { hl: k - 1 }), (v, k) => T2('PDF に', '有る？', [['字と場所', v(0, '有る')], ['段落の印', v(1, '無い事も')], ['表の印', v(2, '無い事も')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1], [2, 1]) }), (v, k) => one('取れた文', [v(0, '出張の費用を'), v(1, '正しく払うため'), v(2, 'この規程を作る')], { hl: k - 1, good: oks(k, [0, 0], [1, 0], [2, 0]) }), (v, k) => one('取れた文', [v(0, '日当は宿泊は'), v(1, '役職で地域で')], { hl: k - 1, bad: oks(k, [0, 0], [1, 0]) }), (v, k) => one('取れた文', [v(0, '社外秘'), v(1, '日当は、次の…'), v(2, '5')], { hl: k - 1, bad: oks(k, [0, 0], [2, 0]) }), (v, k) => one('見比べる所', [v(0, '順番'), v(1, '混ざった字'), v(2, '抜けた字')], { hl: k - 1 })],
      ab: { 1: [2, '印は、無い事も', R], 2: [2, '順番どおり', G], 3: [2, '左右が、混ざる', R], 4: [2, '余分な字', O], 5: [2, '人が、見る', C.teal] },
      cl: ['文字の取り出し ＝ PDF の中に入っている字を、順に写す事', '字を見て読むのではない', '取れた ＝ 正しい順 ではない'],
      why: ['PDF に書いてあるのは、主に、字と、置く場所だから', '段落・表・見出しの印は、無い事が多い'],
      eg: [['1 段の文', ['上から順に、取れた', '→ そのまま使える'], G], ['2 段の文', ['左と右が、1 行になる', ['→ 段ごとに、分けて取る', R]], R], ['上と下の字', ['「社外秘」と頁の番号', '→ 文からは、外す'], O]] }) };

  // 3：OCR
  const S_OC = { kind: 'mech', short: 'OCR', title: 'OCR：絵の中の字を、機械が読み取る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'OCR とは、絵の中の字を読み取って、文字に直す事',
    layout: LAY, metrics: { say: '絵の頁', ans: '読めた字' },
    now: [[0, '結論：絵の中の字を、読む', 'OCR とは、写真や、紙を写した絵の中の字を読み取って、文字に直す事です。'],
      [B(1), '理由：写した頁には、字が無いから', '紙を写した PDF の頁は、1 枚の絵です。写せる字が入っていないので、絵から読むしかありません。'],
      [B(2), '具体例：取り出すと、0 字', '海外出張の表は、紙を写した頁でした。文字の取り出しをしても、0 字です。'],
      [B(3), '具体例：OCR で、読む', '同じ頁を OCR に通すと、「部長 8,000 25,000」と、字になりました。'],
      [B(4), '具体例：読み違える', '課長の日当 7,000 を、1,000 と読みました。機械が出した確かさは、0.58 と低い値でした。'],
      [B(5), '結論：だから、確かさと金額を見る', '確かさの低い所と、金額・日付のように間違えると困る所は、人が元の頁と見比べます。']],
    paras: [p('<b>結論：</b><b>OCR</b> は、英語の「光学的な文字の読み取り」の頭の字です。結果は「読めた字」なので、読み違いがあり得ます。', 0),
      p('<b>理由：</b>取り出しは、入っている字を写すだけなので速く、読み違いません。だから、字が入っている頁に OCR を使うと、かえって間違いが増える事があります。', B(1)),
      p('<b>具体例：</b>2027 年 1 月に見た公式の案内では、確かさを 0 から 1 の数で出し、それを見て、そのまま使うか、人に回すかを決められる、とありました。0.58 と 1,000 は、説明のための例です。', B(4)),
      p('<b>結論：</b>写し方でも変わります。ある道具の案内は、1 インチ（約 2.5 cm）に 300 点以上の細かさと、傾きを直す事を勧めていました。', B(5))],
    callout: ['間違えやすい所', '「確かさが高いから、正しい」とは限りません。確かさは、機械の見積もりです。金額は、高くても見比べます。'],
    changes: [['+', '取り出しと OCR の使い分けを、わけを言って選べる']],
    draw: view({ nm: N_OC, rows: { 0: 1, 1: 2, 2: 1, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '写した頁', '絵', U]], 3: [[0, 1, '写した頁', '絵', U]], 4: [[0, 1, '7,000 の所', '7,000', U]] },
      L: [T_SC, q2('写した頁に、', '字は有る？'), T_SC, T_SC, T_SC, q2('どこを、', '人が見る？')],
      db: (i, k, g) => ({ rows: i === 1 || i === 2 ? [['字を'], ['写す']] : [['絵から'], ['字を読む']], lit: i > 1 && i < 5 && g > 0, warn: (i === 2 || i === 4) && k > 0 }),
      T: [(v, k) => T2('絵の中', '読んだ字', [['課長の形', v(0, '課長')]], { hl: k - 1 }), (v, k) => T2('頁', '使う道', [['字が有る', v(0, '取り出し')], ['絵だけ', v(1, 'OCR')]], { hl: k - 1 }), (v, k) => one('取れた字', [v(0, '0 字')], { hl: k - 1, bad: oks(k, [0, 0]) }), (v, k) => one('読めた字', [v(0, '役職 日当 宿泊'), v(1, '部長 8,000 25,000')], { hl: k - 1, good: oks(k, [0, 0], [1, 0]) }), (v, k) => T2('課長の日当', '結果', [['読んだ字', v(0, num(MIS))], ['確かさ', v(1, `${CONF}`)]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('所', 'する事', [['確かさが低い', v(0, '見比べる')], ['金額・日付', v(1, '見比べる')]], { hl: k - 1 })],
      ab: { 1: [2, '絵は、OCR で', O], 2: [2, '写せない', R], 3: [2, '字に、なった', G], 4: [2, '7 を、1 と読んだ', R], 5: [2, '人が、見比べる', C.teal] },
      cl: ['OCR ＝ 絵の中の字を読み取って、文字に直す事', '字が入っている頁には、取り出しを使う', '読み違い は、起こる'],
      why: ['紙を写した頁は 1 枚の絵で、写せる字が入っていないから', '絵の形から、どの字かを当てる'],
      eg: [['取り出す', ['写せる字が、無い', ['→ 0 字', R]], R], ['OCR で読む', ['「部長 8,000 25,000」', '→ 字に、なった'], G], ['読み違い', ['7,000 を、1,000 と', ['→ 確かさは、0.58', R]], R]] }) };

  // 4：表の扱い
  const C4 = cand(build({ h: 1, d: 1 }), QS[0]), C1 = cand(build({ t: 1, h: 1, d: 1 }), QS[0]);
  const S_TB = { kind: 'mech', short: '表', title: '表の扱い：1 升ずつ、行と列の見出しを付けて文にする', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '表の扱いとは、数の 1 つずつに、行と列の見出しを付ける事',
    layout: LAY, metrics: { say: '直す表', ans: '数の意味' },
    now: [[0, '結論：数に、見出しを付ける', '表の扱いで大事なのは、数の 1 つずつに、行と列の見出しを付けて、文に直す事です。'],
      [B(1), '理由：数だけでは、意味が無いから', '表の数の意味は、左の見出しと、上の見出しで決まります。線が消えると、そのつながりも消えるからです。'],
      [B(2), '具体例：崩れたまま', '「課長 7,000 20,000」だけでは、どちらが日当か決められません。答えの候補は 2 つです。'],
      [B(3), '具体例：1 升ずつ、文にする', '「課長の日当：7,000 円」「課長の宿泊：20,000 円」に直すと、日当の数は 1 つに決まりました。'],
      [B(4), '具体例：頁をまたぐ表', '長い表の 2 頁目には、上の見出しが無い事があります。1 頁目の見出しを、2 頁目の行にも付けます。'],
      [B(5), '結論：だから、行だけで読めるか', '直した文を 1 つだけ取り出して読みます。何の、だれの数かが分かれば、合格です。']],
    paras: [p('<b>結論：</b>直し方は、1 升ずつの文のほかに、縦線や印で表の形を残した文にする方法もあります。どちらも、見出しを数から離さない事が目的です。', 0),
      p('<b>理由：</b>後で資料を短く分けると、見出しの行と、数の行が、別々になる事があります。1 升ずつの文なら、分けても意味が残ります。', B(1)),
      p('<b>具体例：</b>2027 年 1 月に見た公式の案内では、表の升の番号、見出しの升かどうか、まとめた升（結合した升）の広さを返す道具がありました。頁をまたぐ表は、後から 1 つの表につなぐように書いてありました。', B(4)),
      p('<b>結論：</b>1 升ずつの文は、数が多い表では長くなります。合計や並べ替えをする表は、文にせず、表計算やデータベースのまま調べる方が確かです。', B(5))],
    callout: ['間違えやすい所', '「数が全部取れたから、表は大丈夫」ではありません。数と見出しがつながっているかを見ます。'],
    changes: [['+', '崩れた表を、1 つずつ読める文に直せる']],
    draw: view({ nm: N_TB, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '崩れた行', '数', R]], 3: [[0, 1, '表の頁', '表', U]], 4: [[0, 1, '2 頁目', '続き', U]] },
      L: [T_KU, q2('7,000 は、', '何の数？'), { ...one('取れた文', ['課長 7,000 20,000', '部長 8,000 25,000']) }, T_KU, page('（見出しが無い）', [['係長', '6,500', '19,000'], ['主任', '6,200', '18,500']]), q2('1 つだけで、', '読める？')],
      db: (i, k, g) => ({ rows: i === 1 || i === 2 ? [['日当を'], ['探す']] : [['見出しを'], ['付ける']], lit: i > 1 && i < 5 && g > 0, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('見出し', '付ける物', [['左（行）', v(0, '課長')], ['上（列）', v(1, '日当')]], { hl: k - 1 }), (v, k) => T2('見る所', '分かる事', [['7,000 だけ', v(0, '無い')], ['見出しも', v(1, '日当')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), (v, k) => one('日当の候補', yl(C4).map((x, j) => v(j, x)), { hl: k - 1, bad: oks(k, [0, 0], [1, 0]) }), (v, k) => one('直した文', [v(0, `課長の日当：${num(C1[0])}`), v(1, '課長の宿泊：20,000')], { hl: k - 1, good: oks(k, [0, 0]) }), (v, k) => one('直した文', [v(0, '係長の日当：6,500'), v(1, '主任の日当：6,200')], { hl: k - 1, good: oks(k, [0, 0], [1, 0]) }), (v, k) => one('付ける物', [v(0, '行の見出し'), v(1, '列の見出し'), v(2, '単位（円）')], { hl: k - 1 })],
      ab: { 1: [2, '見出しで、決まる', O], 2: [2, '2 つで、迷う', R], 3: [2, '1 つに、決まる', G], 4: [2, '見出しを、足す', G], 5: [2, '1 つで、読む', C.teal] },
      cl: ['表の扱い ＝ 数の 1 つずつに、行と列の見出しを付けて、文に直す事', '見出しと数を、離さない', '数が取れた だけでは足りない'],
      why: ['表の数の意味は、左と上の見出しで決まるから', '線が消えると、見出しとのつながりも消える'],
      eg: [['崩れたまま', ['「課長 7,000 20,000」', ['→ 候補が、2 つ', R]], R], ['1 升ずつ', ['「課長の日当：7,000 円」', '→ 1 つに、決まる'], G], ['頁をまたぐ', ['2 頁目に、見出しが無い', '→ 1 頁目の物を、付ける'], O]] }) };

  // 5：見出しと頁
  const H0 = cand(build({ t: 1, d: 1 }), QS[0]), H1 = cand(build({ t: 1, h: 1, d: 1 }), QS[0]);
  const S_HD = { kind: 'mech', short: '見出しと頁', title: '見出しと頁：どの章の、何頁の文かを、付けて残す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '見出しと頁とは、どの章の、何頁の文かを付けて残す事',
    layout: LAY, metrics: { say: '付ける物', ans: '答えの候補' },
    now: [[0, '結論：章の名前と頁を、付ける', '見出しと頁を残すとは、取った文の 1 つずつに、どの章の、何頁の文かを付けておく事です。'],
      [B(1), '理由：同じ言葉が、何度も出るから', '「課長の日当」は、国内の章にも、海外の章にもあります。章の名前が無いと、見分けられないからです。'],
      [B(2), '具体例：章の名前が無い', '「課長の海外の日当は？」で探すと、3,000 円と 7,000 円の 2 つが出て、決められません。'],
      [B(3), '具体例：章の名前を付けた', '文の頭に「海外出張」を付けました。同じ質問で、7,000 円の 1 つに決まりました。'],
      [B(4), '具体例：頁を付けた', '答えと一緒に「規程の 8 頁」と出ました。読んだ人が、元の頁を開いて確かめられます。'],
      [B(5), '結論：だから、2 つとも残す', '章の名前は、正しい文を選ぶために残します。頁は、答えを確かめるために残します。']],
    paras: [p('<b>結論：</b>ここで言う見出しは、章の名前です。文の頭に書き足します。文書の名前と頁は、前の回で学んだメタデータ（文に付ける札）にします。', 0),
      p('<b>理由：</b>人は頁をめくる時、上の見出しを覚えて読みます。取った文だけを見る検索と LLM には、その見出しが見えません。', B(1)),
      p('<b>具体例：</b>頁には 2 つの数え方があります。紙に書いてある番号と、ファイルの先頭から数えた番号です。表紙や目次の分だけずれるので、どちらかに決めて、書き添えます。', B(4)),
      p('<b>結論：</b>章の名前は、字の大きさや「第 4 章」という形から見つけます。2027 年 1 月に見た公式の案内には、章と節のつながりを返す道具もありました。', B(5))],
    callout: ['間違えやすい所', '「章の名前は飾りだから、外してよい」ではありません。章の名前は、その下の文の意味の一部です。'],
    changes: [['+', '見出しと頁を残すわけを、それぞれ言える']],
    draw: view({ nm: N_HD, rows: { 0: 2, 1: 2, 2: 2, 3: 1, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '質問', '日当？', O]], 3: [[0, 1, '質問', '日当？', O]], 4: [[0, 1, '質問', '日当？', O]] },
      L: [T_KU, q2('「課長の日当」', 'は 1 つ？'), Q1, Q1, Q1, q2('何を、', '残す？')],
      db: (i, k, g) => ({ rows: !i || i === 5 ? [['章と頁を'], ['付ける']] : i === 1 ? [['章ごとの'], ['日当']] : i === 2 ? [['章の名前'], ['無しの文']] : [['章の名前'], ['有りの文']], lit: i > 1 && i < 5 && g > 0, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('付ける物', '例', [['章の名前', v(0, '海外出張')], ['頁', v(1, '8 頁')]], { hl: k - 1 }), (v, k) => T2('章', '課長の日当', [['国内', v(0, yen(3000))], ['海外', v(1, yen(7000))]], { hl: k - 1 }), (v, k) => one('答えの候補', yl(H0).map((x, j) => v(j, x)), { hl: k - 1, bad: oks(k, [0, 0], [1, 0]) }), (v, k) => one('答えの候補', yl(H1).map((x, j) => v(j, x)), { hl: k - 1, good: oks(k, [0, 0]) }), (v, k) => T2('出所', yen(H1[0]), [['資料', v(0, '規程')], ['頁', v(1, `${CH[1].pg} 頁`)]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('残す物', '役', [['章の名前', v(0, '文を選ぶ')], ['頁', v(1, '確かめる')]], { hl: k - 1 })],
      ab: { 1: [2, '2 か所に、ある', R], 2: [2, '2 つで、迷う', R], 3: [2, '1 つに、決まる', G], 4: [2, '元を、開ける', G], 5: [2, '役が、違う', C.teal] },
      cl: ['見出しと頁 ＝ どの章の、何頁の文かを、文に付けて残す事', '章の名前は文の頭に、頁は札に', '章の名前は、飾り ではない'],
      why: ['同じ言葉の文が、いくつもの章に出てくるから', '取った文だけを見ると、どの章の文か分からない'],
      eg: [['章の名前無し', ['3,000 円と、7,000 円', ['→ 決められない', R]], R], ['章の名前有り', ['「海外出張」を、付けた', '→ 7,000 円に、決まる'], G], ['頁', ['「規程の 8 頁」と、出る', '→ 人が、確かめられる'], U]] }) };

  // 6：重複の除去
  const D0 = find(build({ t: 1, h: 1 }), QS[1]), D1 = find(build({ t: 1, h: 1, d: 1 }), QS[1]), cut = (x) => (x.s.includes('出張') ? `${x.c} ` : '') + (x.v.length > 1 ? x.s.replace(/^.*　/, '') : `${x.r} ${x.s.includes('日当') ? '日当' : '宿泊'} ${num(x.v[0])}`); // 板に入る長さの文（章の名前も残す）
  const S_DU = { kind: 'mech', short: '重複', title: '重複の除去：同じ文は、1 つだけ残す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '重複の除去とは、同じ中身の文を、1 つだけ残す事',
    layout: LAY, metrics: { say: '同じ資料', ans: '上位の文' },
    now: [[0, '結論：同じ文は、1 つだけ', '重複の除去とは、同じ中身の資料や文を見つけて、1 つだけ残す事です。'],
      [B(1), '理由：席が、埋まるから', 'LLM に渡すのは、上位 3 件のように、決まった数です。同じ文が並ぶと、ほかの要る文が入れません。'],
      [B(2), '具体例：同じ PDF が 3 か所', '「課長の国内の日当と宿泊は？」で、日当の文が 3 件並びました。宿泊の文は、入りませんでした。'],
      [B(3), '具体例：1 つだけにした', '同じ文を 1 つにすると、日当の 3,000 円と、宿泊の 12,000 円が、両方とも入りました。'],
      [B(4), '具体例：似ているが、違う資料', '2025 年の規程と今の規程は、よく似ています。同じ文ではないので、中身を見て、今の版を選びます。'],
      [B(5), '結論：だから、中身で比べる', 'ファイルの名前ではなく、中身で比べます。どこに置いた物を残すかは、資料の持ち主と決めます。']],
    paras: [p('<b>結論：</b>全く同じ文は、機械が見つけられます。似た文は、機械が候補を出し、残すか消すかを人が決めます。', 0),
      p('<b>理由：</b>上位 3 件の席は、質問に合う文から順に埋まります。同じ文は、同じだけ合うので、続けて並びます。同じ資料は、部の置き場、個人の写し、メールに付けた物と、知らないうちに増えます。1 つだけ直すと、ほかの写しは古いまま残ります。', B(1)),
      p('<b>具体例：</b>LLM の学習に使う文でも、重複は調べられています。2021 年に出た論文では、60 語ほどの同じ英文が 6 万回より多く入っていた資料がありました。', B(2)),
      p('<b>結論：</b>消すのは、検索にしまう方の写しです。元のファイルは消しません。どれを残したかを記録すると、後で戻せます。', B(5))],
    callout: ['間違えやすい所', '「名前が違うから、別の資料」ではありません。「規程.pdf」と「規程_最新.pdf」の中身が、同じ事があります。'],
    changes: [['+', '同じ文が、要る文を押し出すわけを言える']],
    draw: view({ nm: N_DU, rows: { 0: 2, 1: 2, 2: 3, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '質問', '2 つ', O]], 3: [[0, 1, '質問', '2 つ', O]], 4: [[0, 1, '2 つの版', '版', U]] },
      L: [{ ...one('同じ中身', ['部の置き場', '個人の写し', 'メールの添付']) }, q2('渡すのは、', '3 件だけ'), Q2, Q2, { ...T2('版', '課長の日当', [['2025 年', '2,500 円'], ['今の版', '3,000 円']]) }, q2('どれを、', '残す？')],
      db: (i, k, g) => ({ rows: !i || i > 3 ? [['中身を'], ['比べる']] : i === 1 ? [['上位'], ['3 件']] : i === 2 ? [['同じ文が'], ['3 つずつ']] : [['同じ文は'], ['1 つだけ']], lit: i > 1 && i < 5 && g > 0, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('同じ文', '数', [['除く前', v(0, '3 つ')], ['除いた後', v(1, '1 つ')]], { hl: k - 1 }), (v, k) => T2('3 件の中', '入る文', [['重複 有り', v(0, '同じ文')], ['重複 無し', v(1, '違う文')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), (v, k) => one('上位 3 件', D0.map((x, j) => v(j, cut(x))), { hl: k - 1, bad: oks(k, [1, 0], [2, 0]) }), (v, k) => one('上位 3 件から', D1.slice(0, 2).map((x, j) => v(j, cut(x))), { hl: k - 1, good: oks(k, [0, 0], [1, 0]) }), (v, k) => T2('版', 'する事', [['2025 年', v(0, '使わない')], ['今の版', v(1, '使う')]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('決める事', 'だれ', [['同じか', v(0, '機械')], ['残す物', v(1, '持ち主')]], { hl: k - 1 })],
      ab: { 1: [2, '席は、3 つだけ', O], 2: [2, '宿泊が、無い', R], 3: [2, '両方、そろう', G], 4: [2, '人が、選ぶ', C.teal], 5: [2, '持ち主と、決める', C.teal] },
      cl: ['重複の除去 ＝ 同じ中身の資料や文を、1 つだけ残す事', '名前でなく、中身で比べる', '似ている と 同じ は、違う'],
      why: ['渡す件数は決まっていて、同じ文が席を埋めるから', '要る文が、押し出されて入れない'],
      eg: [['3 か所に有る', ['日当の文が、3 件並ぶ', ['→ 宿泊が、入らない', R]], R], ['1 つにした', ['日当と、宿泊の文', '→ 両方が、入る'], G], ['似た資料', ['2025 年の版と、今の版', '→ 人が、今の版を選ぶ'], C.teal]] }) };

  // 7：道の選び方
  const S_CH = { kind: 'mech', short: '選び方', title: '道の選び方：頁ごとに、取り出し・OCR・人の目を選ぶ', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '取り込む道は、頁の中身を見て、頁ごとに選ぶ',
    layout: LAY, metrics: { say: '頁の種類', ans: '選ぶ道' },
    now: [[0, '結論：頁ごとに、道を選ぶ', '取り込む道は、頁ごとに選びます。字が入っていれば取り出し、絵なら OCR、難しい頁は人も見ます。'],
      [B(1), '理由：1 つの資料に、混ざるから', '文字の頁の間に、印を押した紙を写した頁が入ります。全部を同じ道に通すと、どこかが崩れます。'],
      [B(2), '具体例：文字の頁', '国内出張の 5 頁は、取り出しで字が正しく取れました。ただ、表なので、見出しは後で付けます。'],
      [B(3), '具体例：絵の頁', '海外出張の 8 頁は、取り出すと 0 字でした。字が無いと分かったので、OCR に替えます。'],
      [B(4), '具体例：図や、難しい表', '組織の図や、升をまとめた表は、絵も読める LLM に文にさせ、人が元の頁と見比べます。'],
      [B(5), '結論：だから、10 頁で試す', '全部を入れる前に、種類の違う 10 頁ほどで試します。直す手間を見てから、残りを進めます。']],
    paras: [p('<b>結論：</b>はじめから全部を OCR に通すと、字が入っている頁まで読み違いが起こり得ます。時間と料金も余計にかかります。', 0),
      p('<b>理由：</b>2027 年 1 月に見た案内には、文字の取り出し、形を見分ける道、OCR だけの道を分けて、資料に合う物を選ぶ道具がありました。', B(1)),
      p('<b>具体例：</b>絵も読める LLM の案内には、PDF の頁を絵に直し、取り出した字と一緒に読む、とありました。便利ですが、読み違いや、書いていない事を足す事があるので、金額は人が見ます。', B(4)),
      p('<b>結論：</b>10 頁は目安です。大事なのは数より種類です。文・表・写した紙・図を、必ず 1 つは入れます。', B(5))],
    callout: ['間違えやすい所', '「高い道具を買えば、全部読める」ではありません。自社の資料で試し、どの頁が崩れるかを見てから選びます。'],
    changes: [['+', '頁を見て、どの道に通すかを選べる']],
    draw: view({ nm: N_CH, rows: { 0: 3, 1: 2, 2: 1, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '5 頁', '字', U]], 3: [[0, 1, '8 頁', '絵', U]], 4: [[0, 1, '図の頁', '図', U]] },
      L: [q2('どの道に、', '通す？'), q2('全部、同じ道', 'では？'), T_NA, T_SC, page('組織の図', [['社長'], ['営業 ─ 総務'], ['（線でつなぐ）']]), q2('何頁で、', '試す？')],
      db: (i, k, g) => ({ rows: i === 2 ? [['字を'], ['写す']] : i === 3 ? [['絵から'], ['字を読む']] : i === 4 ? [['絵も読む'], ['LLM']] : [['頁ごとに'], ['分ける']], lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('頁', '道', [['字が有る', v(0, '取り出し')], ['絵だけ', v(1, 'OCR')], ['難しい表', v(2, '人も見る')]], { hl: k - 1 }), (v, k) => T2('頁', '中身', [['5 頁', v(0, '文字')], ['8 頁', v(1, '絵')]], { hl: k - 1 }), (v, k) => one('取れた行', [v(0, '課長 3,000 12,000')], { hl: k - 1, good: oks(k, [0, 0]) }), (v, k) => T2('道', '取れた字', [['取り出し', v(0, '0 字')], ['OCR', v(1, '読めた')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), (v, k) => T2('順', 'する事', [['1', v(0, '文にさせる')], ['2', v(1, '人が見る')]], { hl: k - 1 }), (v, k) => T2('順', 'する事', [['1', v(0, '10 頁で試す')], ['2', v(1, '道を決める')], ['3', v(2, '残りを通す')]], { hl: k - 1 })],
      ab: { 1: [2, '混ざっている', O], 2: [2, '字は、正しい', G], 3: [2, '0 字なら、替える', O], 4: [2, '人も、見る', C.teal], 5: [2, '小さく、試す', C.teal] },
      cl: ['道の選び方 ＝ 頁の中身を見て、取り出し・OCR・人の目を選ぶ事', '取れた字の数で、見分ける', '全部、同じ道 ではない'],
      why: ['1 つの資料の中に、文字の頁と、絵の頁が混ざっているから', '同じ道に通すと、どこかの頁が崩れる'],
      eg: [['文字の頁', ['5 頁は、字が有る', '→ 取り出し。表は後で直す'], G], ['絵の頁', ['8 頁は、0 字だった', '→ OCR に、替える'], O], ['難しい頁', ['図や、まとめた升の表', '→ LLM と、人の目'], C.teal]] }) };

  // 8：答えの確かめ
  const K0 = cand(build({ d: 1 }), QS[0]), K1 = H0, K2 = H1;
  const S_CK = { kind: 'mech', short: '確かめ', title: '答えの確かめ：直す前と後で、同じ質問の答えを比べる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '直す前と後で、同じ質問の答えを比べて確かめる',
    layout: LAY, metrics: { say: '取り込みの版', ans: '答えの候補' },
    now: [[0, '結論：同じ質問で、答えを比べる', '取り込みを直したら、直す前と後で同じ質問をして、答えが良くなったかを比べます。'],
      [B(1), '理由：間違いの元が、分かるから', '違う答えの元が、取り込みか、検索か、LLM かを、取った文を見て分けられるからです。'],
      [B(2), '具体例：数だけ直した', '8 頁を OCR で読み、数だけ直した時です。「課長の海外の日当は？」に、合う数が 4 つ出ました。表は崩れたままです。'],
      [B(3), '具体例：表も直した', '数に「日当」の見出しが付き、候補は 2 つに減りました。国内か海外かは、まだ分かりません。'],
      [B(4), '具体例：章の名前も付けた', '「海外出張」も付くと、候補は 1 つ、7,000 円になりました。元の頁の数とも合います。'],
      [B(5), '結論：だから、質問を先に決める', '直す前に、答えの分かっている質問を 10 個ほど決めます。取り込みを直すたびに、同じ質問で比べます。']],
    paras: [p('<b>結論：</b>比べるのは、答えの文と、その元になった「取った文」の 2 つです。答えが合っていても、元の文が違えば、たまたま合っただけです。', 0),
      p('<b>理由：</b>取った文に正しい答えが無ければ、取り込みを直します。取った文には有るのに検索で出なければ、検索を直します。出ているのに答えが違えば、LLM への頼み方を直します。', B(1)),
      p('<b>具体例：</b>候補がいくつもある時、LLM は、それらしい数を 1 つ選んで答える事があります。「決められない」とは言ってくれないので、候補の数を先に見ます。', B(2)),
      p('<b>結論：</b>質問には、表の数、章で違う数、写した頁の数を、1 つずつ入れます。崩れやすい所を、必ず通すためです。', B(5))],
    callout: ['間違えやすい所', '「1 つの質問で合ったから、全部よい」ではありません。別の頁や表では、崩れたままの事があります。'],
    changes: [['+', '取り込みを直した効き目を、答えの変化で示せる']],
    draw: view({ nm: N_CK, rows: { 0: 2, 1: 3, 2: 3, 3: 2, 4: 1, 5: 3 }, hop: { 2: [[0, 1, '質問', '日当？', O]], 3: [[0, 1, '質問', '日当？', O]], 4: [[0, 1, '質問', '日当？', O]] },
      L: [q2('直して、', '良くなった？'), q2('どこが、', '悪い？'), Q1, Q1, Q1, q2('いつ、', '質問を作る？')],
      db: (i, k, g) => ({ rows: i === 2 ? [['崩れた'], ['ままの文']] : i === 3 ? [['表も'], ['直した文']] : i === 4 ? [['表と章の名'], ['を直した文']] : [['取った文を'], ['探す']], lit: i > 1 && i < 5 && g > 0, warn: (i === 2 || i === 3) && k > 0 }),
      T: [(v, k) => T2('比べる', '同じ物', [['直す前', v(0, '質問')], ['直した後', v(1, '質問')]], { hl: k - 1 }), (v, k) => T2('正しい文が', '直す所', [['無い', v(0, '取り込み')], ['探せない', v(1, '検索')], ['出ている', v(2, 'LLM')]], { hl: k - 1 }), (v, k) => one(`候補 ${K0.length} つ`, [v(0, `${num(K0[0])} と ${num(K0[1])}`), v(1, num(K0[2])), v(2, num(K0[3]))], { hl: k - 1, bad: oks(k, [0, 0], [1, 0], [2, 0]) }), (v, k) => one(`候補 ${K1.length} つ`, yl(K1).map((x, j) => v(j, x)), { hl: k - 1, bad: oks(k, [0, 0], [1, 0]) }), (v, k) => one(`候補 ${K2.length} つ`, yl(K2).map((x, j) => v(j, x)), { hl: k - 1, good: oks(k, [0, 0]) }), (v, k) => one('入れる質問', [v(0, '表の数'), v(1, '章で違う数'), v(2, '写した頁の数')], { hl: k - 1 })],
      ab: { 1: [2, '元を、分ける', O], 2: [2, '決められない', R], 3: [2, 'まだ、迷う', R], 4: [2, '1 つに、決まる', G], 5: [2, '先に、決める', C.teal] },
      cl: ['答えの確かめ ＝ 直す前と後で、同じ質問の答えを比べる事', '取った文も、一緒に見る', '1 つ合った だけでは足りない'],
      why: ['違う答えの元が、取り込みか、検索か、LLM かを分けられるから', '取った文に答えが無ければ、取り込みを直す'],
      eg: [['数だけ', ['表は、崩れたまま', ['→ 候補が、4 つ', R]], R], ['表も', ['「日当」が、付いた', '→ 候補が、2 つ'], O], ['章の名前も', ['「海外出張」も、付いた', '→ 7,000 円だけ'], G]] }) };

  // 9：まとめ
  const MATOME = [['資料の取り込み', '探して読める文に直して、しまう'], ['文字の取り出し', '入っている字を写す。順番と余分な字を見る'], ['OCR', '絵の中の字を読む。確かさと金額を見る'], ['表の扱い', '数の 1 つずつに、行と列の見出しを付ける'], ['見出しと頁', '章の名前は文を選ぶため、頁は確かめるため'], ['重複の除去', '中身で比べ、1 つだけ残す。最後に答えを比べる']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：資料を取り込む 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '取り出し、読み、表と見出しを直し、重複を除き、答えを比べる',
    layout: { job: [168, 440, .78], db: [500, 440, .88], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：資料の取り込み', '資料を、探して読める文に直して、しまう事です。文が崩れていれば、答えも崩れます。'],
      [B(1), '要点 2：文字の取り出し', 'PDF に入っている字を写します。順番・混ざった字・抜けた字を、元の頁と並べて見ます。'],
      [B(2), '要点 3：OCR', '紙を写した絵から、字を読み取ります。確かさの低い所と、金額は、人が見比べます。'],
      [B(3), '要点 4：表の扱い', '数の 1 つずつに、行と列の見出しを付けます。1 つだけ取り出しても読める文にします。'],
      [B(4), '要点 5：見出しと頁', '章の名前は、正しい文を選ぶために残します。頁は、答えを確かめるために残します。'],
      [B(5), '要点 6：重複の除去', '同じ文は 1 つだけ残します。最後に、直す前と後で同じ質問をして、答えを比べます。']],
    paras: [p('<b>資料の取り込み</b>は、目立たない仕事ですが、ここで落とした見出しや数は、後の検索や LLM では戻せません。', 0),
      p('会議では、同じ質問の候補が、8 頁の数だけ直した時は 4 つ、表を直して 2 つ、章の名前も付けて 1 つになる表を見せます。次に、10 頁で試す計画を出します。規程と金額は、自社の物に替えます。', B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '取り込みの手順と、確かめ方を、会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [], g1 = on2 ? [[0, 0]] : [];
      const A = [PG, PG, SC, PG, QT, QT][i], L = [T_KU, T_TX, T_SC, T_KU, Q1, Q2][i], M = [MK, ME, MO, MF, MS, MS][i], F = [[['読める文に'], ['直す']], [['字を'], ['写す']], [['絵から'], ['字を読む']], [['見出しを'], ['付ける']], [['章の名前'], ['有りの文']], [['同じ文は'], ['1 つだけ']]][i];
      const Z = [['取った文', one('取れた文', [v('読める文')], { hl: h0, good: g1 })], ['写した字', T2('順番', '元の頁と', [['上から', v('同じ')]], { hl: h0, good: g })], ['読んだ字', T2('金額', 'する事', [['7,000', v('見比べる')]], { hl: h0, good: g })], ['直した文', one('1 升ずつ', [v(`課長の日当：${num(C1[0])}`)], { hl: h0, good: g1 })], ['答えの候補', T2('章の名前', '候補', [['有り', v(`${H1.length} つ`)]], { hl: h0, good: g })], ['入った文', T2('要る 2 つ', '結果', [['日当と宿泊', v('両方')]], { hl: h0, good: g })]][i];
      const nn = [A, M, Z[0]], of = [L, { rows: F, lit: on2 }, Z[1]];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: Object.fromEntries(q.map((ob, j) => [ob.id, { ...of[j], term: termOf(ob.id, nn[j]) }])) });
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, nn[j], { dot: COLT[termOf(ob.id, nn[j])] || ob.c, size: 17, op: nameIn() })), s);
      const NT = [['① 資料の取り込み', ['探して読める文に直す', '崩れた文は、崩れた答え'], U], ['② 文字の取り出し', ['入っている字を、写す', '順番と、余分な字を見る'], O], ['③ OCR', ['絵の中の字を、読む', '確かさと、金額を見る'], R], ['④ 表の扱い', ['数に、見出しを付ける', '1 つだけでも、読める文'], G], ['⑤ 見出しと頁', ['章の名前は、文を選ぶ', '頁は、答えを確かめる'], U], ['⑥ 重複の除去', ['同じ文は、1 つだけ', '最後に、答えを比べる'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_IN, S_EX, S_OC, S_TB, S_HD, S_DU, S_CH, S_CK, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const QCUT = [Q1, Q2];
  const short = cut;
  const fit = (x, q) => x.v.length === 1 && x.r === '課長' && (q.n === 1 ? x.c === '海外' && x.s.includes('海外') && x.s.includes('日当') : x.s.includes('国内')); // 質問に合う文

  // ---- 試す：表・見出し・重複を直し、答えの変化を見る ----
  const r1 = (x) => Math.round(x);
  const at4 = (p) => { const c = { t: r1(p.t), h: r1(p.h), d: r1(p.d), o: 2 }, q = QS[r1(p.q) - 1], S = build(c), top = find(S, q); return { ...c, q, S, top, a: ans(S, q), c: cand(S, q), same: new Set(top.map((x) => x.s)).size }; };
  const labWhy = (p) => { const b = at4(p), a = []; if (!b.t) a.push('表が崩れ、どの数が日当か、不明'); if (!b.h) a.push('国内か海外かが、文に無い'); if (!b.d && b.q.n === 2) a.push('同じ文が、3 件の席を埋めた'); if (b.q.n === 1 && rest(b.S, b.q).length) a.push('3 件の外にも、同じだけ合う文が有る'); return b.a.ok ? ['章の名前の付いた文が、見つかった', b.q.n === 1 ? '→ 海外の日当は、7,000 円' : '→ 3,000 円と、12,000 円'] : a; };
  const lab = { title: '表・章の名前・重複を直して、答えの変化を見る', cam: CAM, layout: {},
    intro: '旅費規程には、国内と海外の 2 つの表があり、同じ PDF が 3 か所に置いてあります。質問の言葉が多く入っている文から、上位 3 件を出します。同じだけ合う文は、3 件の外にも残ります。その数が 1 つに決まらない時は「決められない」と出します。規程と金額は、説明のための例です。',
    params: [{ k: 't', label: '表の扱い', min: 0, max: 1, step: 1, v: 0, unit: '', show: (x) => (r1(x) ? '1 升ずつの文' : '崩れたまま') }, { k: 'h', label: '章の名前', min: 0, max: 1, step: 1, v: 0, unit: '', show: (x) => (r1(x) ? '付ける' : '無し') }, { k: 'd', label: '重複の除去', min: 0, max: 1, step: 1, v: 0, unit: '', show: (x) => (r1(x) ? 'する' : 'しない') }, { k: 'q', label: '質問', min: 1, max: 2, step: 1, v: 1, unit: '', show: (x) => `${r1(x)}：${QS[r1(x) - 1].w}` }],
    results(p) { const b = at4(p); return [['質問', b.q.n === 1 ? '海外の日当' : '日当と宿泊', 'say'], ['答え', b.a.s.replace(/（.*）/, ''), 'ans'], ['文の種類', `3 件中 ${b.same} 種類`]]; },
    preds: [{ q: '質問 1「課長の海外の日当は？」のまま、「表の扱い」だけを「1 升ずつの文」にする。答えは？', opts: ['7,000 円に決まる', '3,000 円と 7,000 円の 2 つで、決められない', '4 つの数が出て、決められない'], ans: 1, why: '「日当」の見出しは付いたが、国内か海外かが、文に書いていない。', tryit: '「表の扱い」を「1 升ずつの文」にする' },
      { q: '「章の名前」も「付ける」にして、質問を 2「課長の国内の日当と宿泊は？」に替える。「重複の除去」はしない。何が起きる？', opts: ['日当の同じ文が 3 件並び、宿泊が出ない', '日当と宿泊が、両方とも出る', '海外の日当が出る'], ans: 0, why: '同じ PDF が 3 か所にあるので、同じ文が 3 件の席を埋める。除くと、宿泊の文も入る。', tryit: '「章の名前」を「付ける」、「質問」を 2 にする' }],
    draw: inked((p) => { const b = at4(p), y = 440, good = b.top.map((x, j) => [j, 0]).filter(([j]) => fit(b.top[j], b.q) && b.top.findIndex((z) => z.s === b.top[j].s) === j), bad = b.top.map((x, j) => [j, 0]).filter(([j]) => !good.some(([k]) => k === j) && (!b.t || !b.h || b.top.findIndex((z) => z.s === b.top[j].s) !== j));
      return lk(290, 368, 464) + lk(632, 700, 464) + thing('job', 180, y, .84, { ...QCUT[b.q.n - 1], term: 'text' }) + thing('db', 500, y, .94, { rows: [[b.t ? '1 升ずつの文' : '崩れた表'], [b.h ? '章の名前 有り' : '章の名前 無し']], lit: b.a.ok, warn: !b.a.ok, term: 'seek' }) + thing('res', 820, y, .84, one('上位 3 件', b.top.map(short), { good, bad })) +
        namer('job', 180, 550, QT) + namer('db', 500, 550, MS) + namer('res', 820, 550, '見つけた文') +
        note(20, 40, 440, `質問 ${b.q.n}：${b.q.w}`, [`答え：${b.a.s}`, `章の名前：${b.h ? '文の頭に付いた' : '無いので、国内か海外か不明'}`], b.a.ok ? G : R) + note(480, 40, 500, b.a.ok ? '決まった' : '決められないわけ', labWhy(p), b.a.ok ? G : R); }) };

  // ---- やってみる：崩れた取り込みを、OCR → 人の見比べ → 表 → 見出し → 重複 の順に直し、答えを比べる（この頁の中だけの模擬）。最後に、提案が残る ----
  const cfg = (f) => ({ t: +!!f.table, h: +!!f.head, d: +!!f.dd, o: f.fix ? 2 : f.read ? 1 : 0 });
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '総務の課長', req: '旅費規程の PDF を入れたのに、社員の質問に正しく答えられない。8 頁は紙を写した頁で、同じ PDF が 3 か所にあるらしい。取り込みを直して、直す前と後の答えを並べた提案を 1 枚にしてほしい。',
    cards: ['ask 1', 'read 8 取り出し', 'read 8 OCR', 'fix 課長 1000', 'fix 課長 7000', 'table 行だけ', 'table 見出し', 'head 外す', 'head 付ける', 'ask 2', 'dedup 名前', 'dedup 中身', 'check', 'sheet', 'list', 'reset'], refs: [],
    tasks: [{ t: '海外の日当が出るかを予想してから、質問する（ask 1）', ok: (s) => !!s.f.a1 }, { t: '写した頁に合う道と、読み違いの所を予想してから、8 頁を読んで直す（read、fix）', ok: (s) => !!s.f.fix }, { t: '候補がいくつに減るかを予想してから、表を直し、章の名前を付ける（table、head）', ok: (s) => !!(s.f.table && s.f.head) }, { t: '宿泊も出るかを予想してから、質問して、重複を除く（ask 2、dedup）', ok: (s) => !!(s.f.a2 && s.f.dd) }, { t: '答えの変化を予想してから、確かめて、提案を紙にする（check、sheet）', ok: (s) => !!(s.f.ok && s.f.sheet) }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物の資料は読まない。まず ask 1', k: 'd' }], hist: [], f: {}, q: 0 }),
    metrics: (s) => ({ say: '取り込んだ文', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.f.ok ? '両方、正しい' : s.f.dd ? '重複 なし' : s.f.head ? '章を付けた' : s.f.table ? '表を直した' : s.f.fix ? '数を直した' : s.f.read ? '読み違い' : s.f.a1 ? '答えが違う' : '直す前') : '直す前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、]+/g, ' ').replace(/(\d),(\d)/g, '$1$2').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const todo = () => (!f.a1 ? 'ask 1 で、社員の質問をしてみる' : !f.read ? 'read 8 で、写した頁を読む（取り出し・OCR）' : !f.fix ? 'fix 課長 で、元の頁の数に直す（1000・7000）' : !f.table ? 'table で、表を文に直す（行だけ・見出し）' : !f.head ? 'head で、章の名前を決める（外す・付ける）' : !f.a2 ? 'ask 2 で、日当と宿泊が出るかを見る' : !f.dd ? 'dedup で、同じ文を除く（名前・中身）' : !f.ok ? 'check で、2 つの質問を確かめる' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e')), done = (x) => next(o(`${x}は、もう済んでいる`), step());
      const show = (n) => { const S = build(cfg(f)), q = QS[n - 1], a = ans(S, q), w = n === 1 && !a.ok ? rest(S, q) : []; return [...find(S, q).map((x, j) => o(`${j + 1}. ${x.s}`)), ...(w.length ? [o(`3 件の外にも、同じだけ合う文：${w.join('／')}`)] : []), o(`答え：${a.s}`, a.ok ? 'h' : 'e')]; };
      if (c === 'list') return next(o('取り込んだ文（重複は 1 つだけ出す）', 'h'), ...[...new Set(build({ ...cfg(f), d: 1 }).map((x) => x.s))].map((x) => o(x)), ...(f.read ? [] : [o('8 頁：0 字（読めていない）', 'e')]), step());
      m = /^ask (1|2)$/.exec(c);
      if (m) { const n = Number(m[1]); s.q = n; if (n === 1) f.a1 = true; else if (f.head) f.a2 = true; return next(o(`質問：${QS[n - 1].w}`, 'h'), ...show(n), ...(f.read ? [] : [o('海外の表がある 8 頁は、0 字のまま。出ているのは、国内の数', 'e')]), step()); }
      if (/^ask/.test(c)) return next(o('例：ask 1（1：課長の海外の日当は？　2：課長の国内の日当と宿泊は？）', 'd'));
      m = /^read 8 (取り出し|ocr)$/i.exec(c);
      if (m) { if (!f.a1) return early(); if (f.read) return done('8 頁の読み取り'); s.q = 0;
        if (m[1] === '取り出し') return wrong('取れた字は、0 字', '8 頁は紙を写した絵で、写せる字が入っていない', '絵の中の字を読む道を選ぶ');
        f.read = true; return next(o('正しい：OCR で、8 頁を読んだ', 'h'), o('一般 6,000 18,000　確かさ 0.97'), o(`課長 ${num(MIS)} 20,000　確かさ ${CONF}（低い）`, 'e'), o('部長 8,000 25,000　確かさ 0.96'), o('理由：絵の中の字は、OCR で読む。確かさの低い行は、元の頁と見比べる'), step()); }
      if (/^read/.test(c)) return next(o('例：read 8 OCR。道は 取り出し・OCR のどちらか', 'd'));
      m = /^fix 課長 (1000|7000)$/.exec(c);
      if (m) { if (!f.read) return early(); if (f.fix) return done('課長の日当の直し'); s.q = 0;
        if (m[1] === '1000') return wrong('1,000 円は、OCR の読み違い', `確かさが ${CONF} と低い。一般の 6,000 円より課長が少ないのも、おかしい`, '元の頁の絵を見て、数を選ぶ');
        f.fix = true; s.q = 1; return next(o('正しい：元の頁を見て、7,000 に直した', 'h'), o('理由：確かさの低い所と金額は、人が見比べて直す'), o('質問 1 を、もう一度', 'h'), ...show(1), o('海外の数も入り、候補は 4 つ。ここから減らす'), step()); }
      if (/^fix/.test(c)) return next(o('例：fix 課長 7000（元の頁を見て、数を打つ）', 'd'));
      m = /^table (行だけ|見出し)$/.exec(c);
      if (m) { if (!f.fix) return early(); if (f.table) return done('表の直し'); s.q = 0;
        if (m[1] === '行だけ') return wrong('「課長 7,000 20,000」のままでは、どちらが日当か分からない', '上の見出しが、数から離れている', '数の 1 つずつに、見出しを付ける');
        f.table = true; s.q = 1; return next(o('正しい：1 升ずつ、行と列の見出しを付けた', 'h'), ...show(1), o('理由：日当の数だけになったが、国内と海外が、まだ分からない'), step()); }
      if (/^table/.test(c)) return next(o('例：table 見出し。直し方は 行だけ・見出し のどちらか', 'd'));
      m = /^head (外す|付ける)$/.exec(c);
      if (m) { if (!f.table) return early(); if (f.head) return done('章の名前の直し'); s.q = 1;
        if (m[1] === '外す') return wrong('章の名前を外すと、国内と海外を見分けられない', '「課長の日当」の文が、2 つの章にある', '文の頭に、章の名前を付ける');
        f.head = true; return next(o('正しい：文の頭に、章の名前を付けた', 'h'), ...show(1), o('理由：「海外」の言葉が文に入り、1 つに決まった。頁の番号も、札に残した'), step()); }
      if (/^head/.test(c)) return next(o('例：head 付ける。外す・付ける のどちらか', 'd'));
      m = /^dedup (名前|中身)$/.exec(c);
      if (m) { if (!f.a2) return early(); if (f.dd) return done('重複の除去'); s.q = 2;
        if (m[1] === '名前') return wrong('1 つも減らない', '「規程.pdf」「規程_写し.pdf」「規程_最新.pdf」と、名前が違う。中身は同じ', '名前ではない物で、比べる');
        f.dd = true; return next(o('正しい：中身が同じ文を、1 つだけ残した', 'h'), ...show(2), o('理由：同じ文が席を空けたので、宿泊の文も入った'), step()); }
      if (/^dedup/.test(c)) return next(o('例：dedup 中身。比べる物は 名前・中身 のどちらか', 'd'));
      if (c === 'check') { if (!f.dd) return early(); f.ok = true; s.q = 2; return next(o('直す前と、直した後の答え', 'h'), o(`質問 1：${QS[0].w}`), ...[['直す前（8 頁は 0 字）', { o: 0 }], ['8 頁の数を直した後', {}], ['表を直した後', { t: 1 }], ['章の名前も付けた後', { t: 1, h: 1 }]].map(([w, x]) => { const a = ans(build(x), QS[0]); return o(`${w}：${a.s}`, a.ok ? 'h' : 'e'); }), o(`質問 2：${QS[1].w}`), o(`直す前：${ans(build({ o: 0 }), QS[1]).s}`, 'e'), o(`全部直した後：${QS[1].a.map(yen).join(' と ')}`, 'h'), o('元の頁（国内は 5 頁、海外は 8 頁）の数とも合った'), step()); }
      if (c === 'sheet') { if (!f.ok) return early(); f.sheet = true;
        return next(o('資料の取り込みを直す提案（会議に出す形）', 'h'), o('結論：LLM を替える前に、規程の取り込みを直します。2 つの質問に、正しく答えられるようになりました'), o('1. わけ', 'h'), o('海外の表の頁は 0 字、国内の表は見出しが外れ、同じ PDF が 3 か所にあった'), o('2. 直した事', 'h'), o('写した頁は OCR で読み、確かさの低い数は、人が元の頁を見て直した'), o('表は、1 升ずつ行と列の見出しを付けた。章の名前と、頁も残した'), o('同じ中身の文は、1 つだけ残した'), o('3. 答えの変化', 'h'), o('海外の日当：決められない → 7,000 円（8 頁）'), o('国内の日当と宿泊：決められない → 3,000 円と 12,000 円（5 頁）'), o('4. 進め方', 'h'), o('文・表・写した紙・図を入れた 10 頁ほどで試し、直す手間を測ってから、残りを入れる'), o('5. 決める人', 'h'), o('残す資料は、規程の持ち主。金額の見比べは、総務の 2 人で行う'), o('6. 残る心配', 'h'), o('確かさが高くても、読み違いはある。答えに頁を出し、社員が元を開けるようにする'), o('# 規程・金額・確かさは例。自社の資料と質問に替える', 'd'), o('結果：取り込みを直した効き目を、答えの変化で示せる', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, q: 0 }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('ask 番号 ／ read 8 道 ／ fix 課長 数 ／ table 直し方 ／ head 付けるか ／ dedup 比べる物 ／ check ／ list ／ sheet ／ reset'));
      return next(o('使えるのは ask・read・fix・table・head・dedup・check・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f, q = s.q ? QS[s.q - 1] : null, S = build(cfg(f)), a = q ? ans(S, q) : null, top = q ? find(S, q) : [];
      const left = q ? QCUT[q.n - 1] : f.a1 && !f.fix ? T_SC : f.a1 ? T_KU : q2('まだ、', '聞いていない'), ln = q || !f.a1 ? QT : !f.fix ? SC : PG, mn = q || !f.a1 ? MS : f.read ? MO : ME;
      const r8 = [f.a1 ? '0 字' : '？', num(MIS), '7,000'][cfg(f).o], res = q ? one('上位 3 件', top.map(short), { good: a.ok ? top.map((x, j) => [j, 0]).filter(([j]) => fit(top[j], q)) : [] }) : T2('8 頁の課長', '日当', [['読んだ字', r8]], { bad: f.a1 && !f.fix ? [[0, 1]] : [], good: f.fix ? [[0, 1]] : [] });
      return lk(226, 270, 424) + lk(530, 566, 424) + thing('job', 124, 400, .8, { ...left, term: termOf('job', ln) }) + thing('db', 400, 400, .86, { rows: q ? [[f.table ? '1 升ずつの文' : '崩れた表'], [f.head ? '章の名前 有り' : '章の名前 無し']] : f.read ? [['絵から'], ['字を読む']] : f.a1 ? [['字を'], ['写す']] : [['取った文を'], ['探す']], lit: !!(a ? a.ok : f.fix), warn: a ? !a.ok : f.a1 && !f.fix, term: termOf('db', mn) }) + thing('res', 674, 400, .8, res) +
        namer('job', 124, 482, ln) + namer('db', 400, 482, mn) + namer('res', 674, 482, q ? '見つけた文' : '読んだ数') +
        note(24, 40, 772, q ? `質問 ${q.n}：${q.w}` : '取り込んだ文', [q ? `答え：${a.s}` : f.fix ? '8 頁の数を、直した' : f.read ? '8 頁の数に、読み違いがある' : f.a1 ? '8 頁は、まだ 0 字' : 'まだ、質問していない'], q ? (a.ok ? G : R) : f.fix ? G : C.gray) +
        note(20, 506, 780, '直した事', [`8 頁：${f.fix ? '直した' : f.read ? '読んだ' : '？'}　表：${f.table ? '1 升ずつ' : '？'}　章の名前：${f.head ? '付けた' : '？'}　重複：${f.dd ? '除いた' : '？'}`], f.ok ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: '紙を写した頁の表を、検索に使える文にする。この回の手順の順に並べる', items: ['取り出しで 0 字と分かり、絵の頁だと見分ける', 'OCR で、絵の中の字を読む', '確かさの低い所と金額を、元の頁と見比べて直す', '数の 1 つずつに、行と列の見出しと、章の名前を付ける'], shuffled: ['OCR で、絵の中の字を読む', '数の 1 つずつに、行と列の見出しと、章の名前を付ける', '取り出しで 0 字と分かり、絵の頁だと見分ける', '確かさの低い所と金額を、元の頁と見比べて直す'], why: '見分ける → 読む → 数を直す → 見出しを付ける。読み違えた数のまま文にすると、間違いに気づきにくくなる。' },
    { k: 'pick', q: '「資料の取り込み」の説明で、正しい物は？', opts: ['資料を、LLM に覚え込ませる事', '資料を、探して読める文に直して、しまう事', '資料の題だけを、一覧にする事'], ans: 1, why: 'LLM の中身は変わらない。後で探して、読ませるための文を用意する。' },
    { k: 'pick', q: '2 段で書いた頁の「文字の取り出し」で、起こりやすい事は？', opts: ['左の段と右の段の文が、1 行に混ざる', '字が、全部絵になる', '金額だけが、消える'], ans: 0, why: 'PDF には、主に字と置き場所だけがある。横に並んだ字を、1 行とみなす事がある。段ごとに分けて取り出す。' },
    { k: 'pick', q: '文字の取り出しをしたら、0 字だった。次にする事は？', opts: ['もう一度、同じ取り出しをする', '中身が無い頁として、捨てる', '頁を開いて絵だと確かめ、OCR で読む'], ans: 2, why: '紙を写した頁は、見た目は字でも 1 枚の絵。写せる字が無いので、絵から読む。' },
    { k: 'pick', q: '「OCR」で読んだ「課長の日当 1,000」の確かさが 0.58 だった。どうする？', opts: ['元の頁と見比べて、違えば直す', '確かさは気にせず、そのまま使う', '課長の行を、消す'], ans: 0, why: '確かさの低い所は、読み違いの疑いがある。金額は、確かさが高くても見比べる。' },
    { k: 'pick', q: '「表の扱い」で、後から探しやすい文は？', opts: ['課長 7,000 20,000', '7,000 20,000 8,000 25,000', '海外出張　課長の日当：7,000 円'], ans: 2, why: 'どの章の、だれの、何の数かが、その 1 つの文だけで分かる。' },
    { k: 'pick', q: '「課長の海外の日当は？」で、3,000 円と 7,000 円の 2 つが出た。直す所は？', opts: ['文に、章の名前を付ける', '重複の除去をする', 'OCR を、もう一度かける'], ans: 0, why: '「課長の日当」は、国内の章にも海外の章にもある。「海外出張」が文に無いので、見分けられない。' },
    { k: 'pick', q: '「見出しと頁」のうち、頁の番号を残すわけは？', opts: ['文を、短くするため', '答えを読んだ人が、元の頁を開いて確かめるため', '同じ文を、3 つに増やすため'], ans: 1, why: '章の名前は文を選ぶため、頁は答えを確かめるために残す。' },
    { k: 'pick', q: '「重複の除去」をしないと、答えが足りなくなるわけは？', opts: ['同じ文があると、OCR が止まるから', '同じ文は、LLM が読めないから', '渡す件数は決まっていて、同じ文が席を埋めるから'], ans: 2, why: '上位 3 件が同じ日当の文で埋まると、宿泊の文が入らない。' },
    { k: 'pick', q: '2025 年の規程と、今の規程がある。よく似ているが、日当が違う。どうする？', opts: ['似ているので、機械に任せてどちらかを消す', '中身を見て、今の版を使うと決める', '両方を、そのまま入れる'], ans: 1, why: '似ている物は、同じ物ではない。どちらを使うかは、資料の持ち主と決める。' },
    { k: 'pick', q: '答えが違う。取った文を開くと、正しい数が入っていなかった。直す所は？', opts: ['LLM を、新しい物に替える', '質問の打ち方を、替えてもらう', '資料の取り込み'], ans: 2, why: '文に無い数は、どの LLM でも、資料からは答えられない。取った文に有るのに出ない時は、検索を見る。' },
    { k: 'pick', q: '社内の PDF が 3,000 頁ある。はじめにする事は？', opts: ['全部の頁を、OCR に通す', '文・表・写した紙・図を入れた 10 頁ほどで試す', '一番高い道具を買う'], ans: 1, why: '頁の種類ごとに、崩れる所が違う。小さく試し、道と、直す手間を決めてから進める。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「取り込みを直す」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['LLM を替える前に、規程の取り込みを直しましょう', 'なぜなら、検索も LLM も取り込んだ文だけを使うので、文が崩れていれば、答えも崩れるからです', '例えば、課長の海外の日当は、8 頁の数を直しただけでは候補が 4 つで決められず、表を直し、章の名前を付けると 7,000 円に決まりました', 'だから、まず 10 頁で取り込みを直し、同じ質問で答えを比べてから、残りへ広げます'], shuffled: ['例えば、課長の海外の日当は、8 頁の数を直しただけでは候補が 4 つで決められず、表を直し、章の名前を付けると 7,000 円に決まりました', 'だから、まず 10 頁で取り込みを直し、同じ質問で答えを比べてから、残りへ広げます', 'LLM を替える前に、規程の取り込みを直しましょう', 'なぜなら、検索も LLM も取り込んだ文だけを使うので、文が崩れていれば、答えも崩れるからです'], why: '結論を先に言い、わけ、答えの変化、次にする事と並べる。数は、自社で比べた物に替える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「新しい LLM にすれば、直るのではないか」。一番よい答えは？', opts: ['はい。新しい LLM は、どんな資料も正しく読めます', '取った文に正しい数が無ければ、LLM を替えても直りません。先に、取った文を見て、元を分けます', 'いいえ。LLM は、どれも同じです'], ans: 1, why: '違う答えの元が、取り込みか、検索か、LLM かを、取った文を見て分ける。' },
    { k: 'pick', role: 'qa', q: '総務の人の質問「OCR の読み違いで、違う金額を案内しないか」。一番よい答えは？', opts: ['確かさの低い所と金額は、人が元の頁と見比べます。答えには頁も出し、元を開けるようにします', '確かさが出るので、読み違いは起きません', '読み違いは仕方ないので、そのまま使います'], ans: 0, why: '読み違いは起こり得る。見比べる所を決め、読んだ人も確かめられる形にする。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「同じ PDF を消されると困る。なぜ減らすのか」。一番よい答えは？', opts: ['置き場所が足りないので、元のファイルから消します', '同じ物は、いつも無駄だからです', '元のファイルは残します。検索にしまう写しだけを 1 つにし、ほかの要る文が出るようにします'], ans: 2, why: '除くのは検索の側の写し。どれを残したかを記録し、残す物は持ち主と決める。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 道具の字, その名前, 右の表]
  const yes = (h1, h2, x, w, a, bad) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [] });
  const F2 = (...x) => x.map((w) => [w]);
  const Q_FIG = [(a) => [3, T_SC, SC, F2('絵から', '字を読む'), MO, one('最後は', [a ? '見出しを付ける' : '？'])], (a) => [1, T_KU, PG, F2('取り込む'), MK, yes('する事', 'もう 1 つ', a ? '文に直す' : '？', 'しまう', a)],
    (a) => [2, page('2 段の頁', [['日当は　　宿泊は'], ['役職で　　地域で'], ['決める　　決める']]), PG, F2('字を', '写す'), ME, one('取れた文', [a ? '日当は宿泊は' : '？'], { bad: a ? [[0, 0]] : [] })], (a) => [3, T_SC, SC, a ? F2('絵から', '字を読む') : F2('字を', '写す'), a ? MO : ME, yes('取り出し', '次は', '0 字', 'OCR', a)],
    (a) => [3, T_SC, SC, F2('絵から', '字を読む'), MO, yes('読んだ字', 'する事', '1,000', '見比べる', a)], (a) => [4, T_KU, PG, F2('表を', '文に'), MF, yes('文だけで', '分かる？', a ? '見出し 有り' : '？', '分かる', a)],
    (a) => [5, Q1, QT, a ? F2('章の名前', '有りの文') : F2('章の名前', '無しの文'), MS, one('答えの候補', a ? yl(H1) : yl(H0), a ? { good: [[0, 0]] } : {})], (a) => [5, q2('頁は、', '何のため？'), TH, F2('頁を', '付ける'), MF, yes('残す物', '役', '頁', '確かめる', a)],
    (a) => [6, Q2, QT, F2('同じ文が', '3 つずつ'), MS, one('上位 3 件', a ? D0.map(cut) : ['？', '？', '？'], a ? { bad: [[1, 0], [2, 0]] } : {})], (a) => [6, { ...T2('版', '課長の日当', [['2025 年', '2,500 円'], ['今の版', '3,000 円']]) }, DS, F2('中身を', '比べる'), MD, yes('使う版', '決める人', a ? '今の版' : '？', '持ち主', a)],
    (a) => [8, q2('取った文に、', '数が無い'), TH, F2('取った文を', '見る'), MS, yes('文に', '直す所', '無い', '取り込み', a)], (a) => [7, q2('3,000 頁を、', 'どう始める？'), TH, F2('頁ごとに', '分ける'), MK, yes('はじめは', '頁の数', a ? '試す' : '？', '10 頁ほど', a)],
    () => [8, Q1, QT, F2('取った文を', '探す'), MS, T2('直した所', '候補', [['数だけ', `${K0.length} つ`], ['表も', `${K1.length} つ`], ['章の名前も', `${K2.length} つ`]])], () => [8, q2('新しい LLM で、', '直る？'), TH, F2('取った文を', '見る'), MS, one('答え方は', ['？'])],
    () => [3, T_SC, SC, F2('絵から', '字を読む'), MO, one('答え方は', ['？'])], () => [6, { ...one('同じ中身', ['部の置き場', '個人の写し', 'メールの添付']) }, DP, F2('中身を', '比べる'), MD, one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans2, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans2);
    return lk(290, 368, 434) + lk(632, 700, 434) + thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('db', 500, 410, .94, { rows: m, lit: !!ans2, term: termOf('db', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('db', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '資料を取り込む', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ing: { t: '資料の取り込み', m: ['資料の取り込み', '取り込み'], d: '資料を、探して読める文に直して、しまう事。' },
    ext: { t: '文字の取り出し', m: ['文字の取り出し'], d: 'PDF の中に入っている字を、そのまま順に写す事。' },
    ocr: { t: 'OCR', m: ['OCR'], d: '写真や、紙を写した絵の中の字を読み取って、文字に直す事。' },
    tbl: { t: '表の扱い', m: ['表の扱い'], d: '表の数の 1 つずつに、行と列の見出しを付けて、文に直す事。' },
    headp: { t: '見出しと頁', m: ['見出しと頁'], d: '文に付けて残す、章や節の名前と、頁の番号。' },
    dedup: { t: '重複の除去', m: ['重複の除去'], d: '同じ中身の資料や文を見つけて、1 つだけ残す事。' },
    conf: { t: '確かさ', m: ['確かさ'], d: '読んだ字がどのくらい合っていそうかを、機械が見積もった数。1 に近いほど、自信がある。' },
    pdf: { t: 'PDF', m: ['PDF'], d: 'どの機械で開いても、同じ見た目になるように作った、書類のファイル。' },
    masu: { t: '升（ます）', m: ['1 升', '升'], d: '表の中の、1 つの四角。1 つの数や言葉が入る。' },
    metad: { t: 'メタデータ', m: ['メタデータ'], d: '文に付ける札。だれに見せるか、どの文書か、いつの版かを書く。' },
    topk: { t: '上位 3 件', m: ['上位 3 件'], d: '質問に合う順に並べ、前から 3 件だけ取り出した文。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    rag: { t: 'RAG', m: ['RAG'], d: '先に資料を探し、それを読ませて LLM に答えさせる仕組み。' },
    pg: { t: '資料の頁', m: [], d: '取り込む資料の 1 頁。文だけの頁、表の頁、図の頁がある。' },
    scan: { t: '紙を写した頁', m: [], d: '紙を、写真のように写した頁。見た目は字でも、中身は 1 枚の絵。' },
    raw: { t: '取り出した文', m: [], d: '資料から取った、直す前の文。' },
    dup: { t: '同じ資料', m: [], d: 'いくつもの所に置かれた、同じ中身や、よく似た資料。' },
    mach: { t: '取り込む道具', m: [], d: '資料の頁を受け取り、字を写したり、見出しを付けたりする道具。' },
    ocrm: { t: 'OCR の道具', m: [], d: '絵の中の形を見て、どの字かを当てる道具。' },
    seek: { t: '探す道具', m: [], d: '取った文の中から、質問に合う文を探す道具。' },
    text: { t: '質問の文', m: [], d: '社員が打った質問。' },
    ask: { t: '調べる物', m: [], d: 'その場面で、比べたり、渡したりする物。' },
    person: { t: '決める人', m: [], d: '残す資料や、使ってよいかを決める人。' },
    cmp: { t: '比べ方', m: [], d: '2 つのやり方を、どう比べるか。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。取れた文、答えの候補、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で見ている、頁や文。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る頁・質問・文。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-120', tab: '取り込む', color: C.orange,
    kick: 'AI・機械学習 ・ 第 121 回 ／ 全 251 回', title: '資料を取り込む',
    goal: '崩れた表と見出しを直し、答えの変化を示して、取り込みの直し方を提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['資料・質問', C.blue], ['取り込む道具', C.orange], ['読める文・正しい', C.green], ['人が決める事', C.teal], ['崩れた文・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { CH, QS, MIS, CONF, build, find, rest, cand, ans, at4, labWhy, NM, termOf, TERM_OF, K0, K1, K2, C4, D0, D1 }, // 頁の中の計算（ai-120.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'LLM を替える前に、取り込んだ文を見る。数に見出しを付け、章と頁を残し、同じ文を 1 つにして、同じ質問で答えを比べる' });
})();
