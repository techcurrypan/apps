// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-118：意味で探す（ベクトル検索）（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：HNSW の論文、HNSW の道具の説明、全件比較と近道の公式の案内。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-117.js・ai-116.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-118.test.ts が確かめる）。30 の資料・8 問・場所は、説明のために決めた例（本物の埋め込みの値ではない） ----
  // 資料：[題, 地図の横（0〜160）, 縦（0〜100）]
  const DOCS = [['夏季休業の知らせ', 13, 30], ['休日出勤の決まり', 47, 38], ['有休の規程', 29, 41], ['育児休業の規程', 25, 19], ['副業の届け', 60, 50], ['経費の精算', 56, 26], ['工場の連絡先', 99, 26], ['出張の規程', 82, 16], ['異音がした時', 106, 43], ['外出の届け', 85, 37], ['交通費の申請', 106, 13], ['交際費の決まり', 67, 14], ['在宅勤務の決まり', 48, 75], ['会社に戻らず帰る時', 77, 53], ['始業と終業の時刻', 42, 57], ['服装の決まり', 87, 77], ['残業の申請', 71, 70], ['勤務時間の記録', 89, 61], ['文具の注文', 137, 86], ['倉庫の使い方', 109, 71], ['部品の注文', 110, 57], ['個人情報の扱い', 150, 62], ['備品の置き場所', 109, 91], ['ウイルスの知らせ', 133, 52], ['機械の点検表', 121, 39], ['ソフトの申請', 123, 12], ['迷惑メールの対応', 139, 39], ['パスワードの変更', 151, 30], ['無線 LAN の使い方', 146, 9], ['社外での PC 利用', 132, 25]].map(([d, x, y], i) => ({ i, d, p: [x, y] }));
  const QS = [['お盆は休める？', 12, 36], ['直帰の日の勤務時間は？', 82, 49], ['機械から変な音がする', 110, 38], ['怪しいメールが来た', 143, 44], ['コピー用紙はどこ？', 116, 88], ['家で働ける？', 50, 67], ['客先へ出かける時は？', 79, 32], ['家の PC で仕事できる？', 137, 29]].map(([w, x, y], i) => ({ n: i + 1, w, p: [x, y] }));
  const NEED = [13, 17]; // 2 番の質問に答えるのに要る資料
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const order = (p, ids) => [...ids].sort((a, b) => dist(DOCS[a].p, p) - dist(DOCS[b].p, p) || a - b); // 近い順
  const ALL = DOCS.map((d) => d.i), UPF = [14, 3, 7, 20, 27, 24]; // 上の階に置く資料（本物ではくじ引きで決まる。ここでは決めてある）。初めの 1 つが入口
  const graph = (ids, m) => { const E = Object.fromEntries(ids.map((i) => [i, []])); ids.forEach((i) => order(DOCS[i].p, ids.filter((j) => j !== i)).slice(0, m).forEach((j) => { if (!E[i].includes(j)) E[i].push(j); if (!E[j].includes(i)) E[j].push(i); })); return E; }; // 近い m 個と、線でつなぐ
  const EU = graph(UPF, 2), EL = graph(ALL, 2);
  const edges = (E) => Object.keys(E).flatMap((a) => E[a].filter((b) => b > +a).map((b) => [+a, b]));
  const full = (q, k) => order(q.p, ALL).slice(0, k); // 全件比較：30 と比べ、近い順に k 件
  // HNSW：上の階は、つながる資料のうち一番近い物へ移る。もっと近い物が無ければ下の階へ。下の階では、近い候補を ef 件まで残して広げる（論文の alg. 2・5 と同じ形）
  const hnsw = (q, k, ef0) => { const ef = Math.max(ef0, k), D = (i) => dist(DOCS[i].p, q.p); let cur = UPF[0]; const u = [cur], path = [cur];
    for (;;) { for (const e of EU[cur]) if (!u.includes(e)) u.push(e); const n = order(q.p, EU[cur])[0]; if (D(n) < D(cur)) { cur = n; path.push(cur); } else break; }
    const l = [cur], done = []; let W = [cur];
    for (;;) { const c = W.find((i) => !done.includes(i)); if (!(c >= 0)) break; done.push(c); for (const e of EL[c]) if (!l.includes(e)) { l.push(e); W.push(e); } W = order(q.p, W).slice(0, ef); }
    return { u, path, l, top: W.slice(0, k), n: new Set([...u, ...l]).size }; }; // u・l：上と下の階で比べた資料、n：比べた資料の数（同じ資料は 1 回と数える）
  const hits = (q, k, ef) => { const f = full(q, k); return hnsw(q, k, ef).top.filter((i) => f.includes(i)).length; };
  const sum8 = (ef, k = 3) => ({ hit: QS.reduce((a, q) => a + hits(q, k, ef), 0), of: QS.length * k, avg: QS.reduce((a, q) => a + hnsw(q, k, ef).n, 0) / QS.length }); // 8 問で、見つけた数と、比べた数の平均
  const pct = (r) => Math.round((100 * r.hit) / r.of);
  const DIM = 768, mul = (n) => n * DIM; // 全件比較の掛け算の数
  const NM = []; // 各ステップの、物の名前（動きごと。最後の 1 つは結果の板）
  const names = (a) => { NM.push(a); return (i) => a[i]; };

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    job: { k: 'doc', c: C.blue, term: 'ask' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    tool: { k: 'doc', c: C.orange, term: 'cmp' },
    man: { k: 'man', c: C.teal, term: 'person' },
    emb: { k: 'emb', c: C.orange, term: 'model' },
    up: { k: 'net', c: C.orange, term: 'upf', up: true },
    net: { k: 'net', c: C.blue, term: 'map' },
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
  // 埋め込みモデル：上から文の紙を入れ、前の口から数の並びの紙が出る機械。o.face：正面の字、o.out：出た並び、o.big：真ん中に大きく出す結果、o.lit：動いている
  function drawEmb(ob, o = {}) { const { x, y, s } = ob, c = ob.c, L = localProj(x, y, s); BS = s; const out = o.out || ['？', '？'];
    return base(ob, 156, 124, o) + rprism(rrectPts(-64, -34, 128, 68, 12), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-58, -28, 116, 56, 12), 8, 100, c, { topPct: 20, shadow: false }, L) + rprism(rrectPts(-34, -8, 68, 16, 5), 108, 10, C.gray, { topPct: 20, shadow: false }, L) +
      onFront(L, -58, 28, 108, s, `<rect x="10" y="9" width="96" height="30" rx="7" fill="${o.lit ? '#ffe9a8' : '#fffdf8'}" ${SK}/>` + tx(58, 31, o.face || '文 → 数', { a: 'middle', z: 20 }) + `<rect x="10" y="48" width="96" height="6" rx="3" fill="${INKC}"/><path d="M16 52h84v40H16Z" fill="#fffdf8" ${SK}/>` + (o.big ? tx(58, 82, o.big, { a: 'middle', z: 24, c: o.big === '外れ' ? '#c0392b' : /^(当たり|\d 問)$/.test(o.big) ? '#1f7a4d' : INKC }) : out.map((w, i) => tx(i ? 81 : 37, 80, w, { a: 'middle', z: 18 })).join(''))); }
  // 資料の地図：寝かせた板の上に、30 の資料の点を置く（近い点ほど、意味が近い）。up：柱で持ち上げた上の階（6 つだけ）
  // o.q：質問の場所（黄色いピン）、o.line：資料どうしの線、o.ray：質問から引く線の先、o.cmp：比べた資料（橙）、o.path：通った道、o.hit：出てきた資料（緑）、o.miss：取りこぼした資料（赤い輪）、o.skip：まだ無い資料、o.cut：まだ線の無い資料
  function drawNet(ob, o = {}) { const { x, y, s } = ob, L = localProj(x, y, s), Z = ob.up ? 46 : 0, top = Z + 18, W = 212, D = 138, at3 = (q, z = 0) => L(q[0] * 1.25 - 100, q[1] * 1.25 - 62.5, top + z), pt = (i, z) => at3(DOCS[i].p, z), f1 = (q) => q.map((v) => v.toFixed(1)).join(' ');
    const ids = ob.up ? UPF : ALL, E = ob.up ? EU : EL, has = (a, i) => (a || []).includes(i), pillar = (a, b) => rprism(rrectPts(a, b, 14, 14, 4), 8, Z, C.gray, { topPct: 20, shadow: false }, L);
    let g = base(ob, W + 14, D + 14, o) + (ob.up ? rprism(rrectPts(-W / 2, -D / 2, W, D, 16), 0, 8, C.gray, { topPct: 10 }, L) + pillar(-W / 2 + 6, D / 2 - 22) + pillar(W / 2 - 20, -D / 2 + 8) + pillar(W / 2 - 20, D / 2 - 22) : '') + rprism(rrectPts(-W / 2, -D / 2, W, D, 16), ob.up ? Z + 8 : 0, ob.up ? 10 : 18, ob.c, { topPct: 14, shadow: !ob.up }, L);
    const ln = (a, b, c, w, d = '', op = 1) => `<path d="M${f1(a)}L${f1(b)}" stroke="${c}" stroke-width="${w}" ${d ? `stroke-dasharray="${d}"` : ''} opacity="${op}" fill="none" stroke-linecap="round"/>`;
    if (o.line !== false && o.line) g += edges(E).filter((e) => !(o.cut || []).some((i) => e.includes(i))).map(([a, b]) => ln(pt(a), pt(b), 'var(--ink)', 1.5, '', .55)).join('');
    if (o.q) g += (o.ray || []).map((i) => ln(at3(o.q), pt(i), C.orange, 1.6, '4 3', .8)).join('');
    for (let i = 1; i < (o.path || []).length; i++) g += ln(pt(o.path[i - 1]), pt(o.path[i]), '#c05a00', 4.6);
    const dot = (i) => { const [a, b] = pt(i, 3), on = has(o.hit, i), c = on ? C.green : has(o.cmp, i) ? C.orange : '#8fb3e8', r = (on ? 8 : has(o.cmp, i) ? 6.6 : 5.4) * s; return `<ellipse cx="${a.toFixed(1)}" cy="${(b + r * .8).toFixed(1)}" rx="${r}" ry="${(r * .45).toFixed(1)}" fill="#000" opacity=".2"/><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" stroke="${INKC}" stroke-width="1.4"/><circle cx="${(a - r * .3).toFixed(1)}" cy="${(b - r * .35).toFixed(1)}" r="${(r * .28).toFixed(1)}" fill="#fff" opacity=".85"/>` + (has(o.miss, i) ? `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${(11.5 * s).toFixed(1)}" fill="none" stroke="#c0392b" stroke-width="3.2"/>` : ''); };
    const pin = o.q ? (() => { const [a, b] = at3(o.q), h = 30 * s; return `<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${(a - 9 * s).toFixed(1)} ${(b - h).toFixed(1)}A${9.6 * s} ${9.6 * s} 0 1 1 ${(a + 9 * s).toFixed(1)} ${(b - h).toFixed(1)}Z" fill="${C.yellow}" stroke="${INKC}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${a.toFixed(1)}" cy="${(b - h - 2 * s).toFixed(1)}" r="${(3.6 * s).toFixed(1)}" fill="${INKC}"/>`; })() : '';
    const sorted = ids.filter((i) => !has(o.skip, i)).sort((a, b) => DOCS[a].p[0] + DOCS[a].p[1] - DOCS[b].p[0] - DOCS[b].p[1]), front = (i) => has(o.hit, i) || has(o.miss, i); // 出てきた資料と見落とした資料は、ピンに隠れないように前に描く
    return g + sorted.filter((i) => !front(i)).map(dot).join('') + pin + sorted.filter(front).map(dot).join(''); }
  const DRAW = { man: drawMan, emb: drawEmb, net: drawNet, doc: (ob, o) => face(drawDoc)(ob, o), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問の文: 'text', 埋め込みモデル: 'model', 資料の地図: 'map', 上の階: 'upf', 下の階: 'lowf', 考える所: 'q', 比べ方: 'cmp', 決める人: 'person', 仕事: 'work', 測る質問: 'set8', 資料の題: 'title' };
  const termOf = (id, w) => TERM_OF[w] || OB[id].term;
  const COLT = { model: C.orange, upf: C.orange, map: C.blue, lowf: C.blue }; // 真ん中の物の色も、意味で決める（B-6）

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
  const HALF = { man: 80, doc: 125, head: 92, any: 125, emb: 84, net: 138 };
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
  const QT = '質問の文', TH = '考える所', MP = '資料の地図', UF = '上の階', LF = '下の階', EM = '埋め込みモデル', DM = '決める人';
  const M4 = (...r) => r.map(([a, b]) => [a, UF, LF, b]); // 左の板・上の階・下の階・結果の板
  const N_IN = names([[TH, EM, MP, '探し方'], [TH, EM, MP, '言葉の違い'], ['資料の題', EM, MP, '字で探す'], [QT, EM, MP, 'した事'], [QT, EM, MP, '近い順'], [TH, EM, MP, 'これから']]);
  const N_TK = names(M3([TH, MP, 'k とは'], [TH, MP, '切らないと'], [QT, MP, '上位 1 件'], [QT, MP, '上位 3 件'], [QT, MP, '上位 10 件'], [TH, MP, '決め方']));
  const N_FL = names(M3([TH, MP, '比べる数'], [TH, MP, '良い所と弱い所'], [QT, MP, '近い順'], ['仕事', MP, '1 万の並び'], ['仕事', MP, '100 万の並び'], [TH, MP, '使い道']));
  const N_HN = names(M4([TH, '2 つの階'], [TH, '進む向き'], [TH, '上の階の数'], [TH, '下の階の数'], [TH, 'しまう時'], [TH, '得る物と払う物']));
  const N_GO = names(M4([QT, '進む順'], [TH, '線の長さ'], [QT, '上の階の道'], [QT, '降りる時'], [QT, '集めた物'], [QT, '比べた数']));
  const N_MI = names(M4([TH, '取りこぼし'], [TH, '見る所'], [QT, '止まった所'], [QT, '見落とし'], ['測る質問', '8 問の合計'], [TH, '測る物']));
  const N_EF = names(M4([TH, '候補の数'], [TH, '残す物'], ['測る質問', '候補が 3'], ['測る質問', '候補が 6'], ['測る質問', '候補が 12'], [TH, '決め方']));
  const N_DC = names(M3([TH, DM, '使い分け'], [TH, DM, '手間'], ['仕事', DM, '1 万の時'], ['仕事', DM, '100 万の時'], ['測る質問', DM, '答え合わせ'], [TH, DM, '進める順']));
  // 地図の上の動き：i 番目の動きの、始めから d ミリ秒で 0 → 1
  const go = (t, i, d = 750, a = 120) => clamp((t - B(i) - a) / d);
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k - 1e-9));
  const walk = (r, k) => r.path.slice(0, 1 + Math.floor((r.path.length - 1) * k + 1e-9)); // 通った道
  const dn = (a) => a.map((i) => DOCS[i].d);

  // 1：ベクトル検索とは
  const S_IN = { kind: 'intro', short: '意味で探す', title: 'ベクトル検索とは：意味の近い資料を、数の並びで探す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'ベクトル検索とは、質問に意味が近い資料を、数の並びの近さで探す事',
    layout: X4(['job', .76], ['emb', .9], ['net', .82], ['res', .76]), metrics: { say: '渡す質問', ans: '近い資料' },
    now: [[0, '結論：意味の近い資料を、数で探す', 'ベクトル検索とは、質問を数の並びに直し、それに近い並びを持つ資料を探す事です。'],
      [B(1), '理由：言葉が、違う事が多い', '社員が打つ言葉と、資料に書かれた言葉は、違う事が多いからです。字だけで探すと、意味が同じでも見つかりません。'],
      [B(2), '具体例：字で探すと、0 件', '30 の資料の題に「お盆」という字はありません。同じ字を探すやり方では、0 件です。'],
      [B(3), '具体例：質問を、地図に置く', '埋め込みモデルが、質問を数の並びに直します。並びは、地図の 1 点です。資料も、同じモデルで先に置いてあります。'],
      [B(4), '具体例：一番近い点を、取り出す', '質問に一番近い点は「夏季休業の知らせ」です。字は違っても、意味が近いので見つかりました。'],
      [B(5), '結論：だから、意味で探せる', 'この回の終わりには、全部と比べる探し方と、近道の探し方を測り比べ、選んだわけを会議で言えます。']],
    paras: [p('<b>結論：</b><b>ベクトル検索</b>とは、質問の数の並びに近い並びを持つ資料を、探す事です。「ベクトル」は、数の並びの事です。前の前の回で、文の意味を数の並びに直す<b>埋め込み</b>を学びました。この回は、その並びを使って、たくさんの資料から探す所です。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>社内の資料は、決まりの言葉で書かれています。社員は、ふだんの言葉で聞きます。RAG では、ここで見つけた資料を LLM に読ませるので、見つからなければ、正しく答えられません。', B(1)),
      p('<b>具体例：</b>この回の地図は、点の場所を 2 つの数で表した、説明のための小さい例です。本物の並びは数百から数千個の数ですが、「近い物ほど意味が似ている」という見方は同じです。', B(3)),
      p('<b>結論：</b>資料が増えると、全部と比べるのに時間がかかります。この回では、全部と比べる全件比較と、近道の HNSW を比べ、近道で起きる取りこぼしを測ります。', B(5))],
    callout: ['似た言葉との区別', '「意味検索」「セマンティック検索」は、意味で探す事の広い名前です。ベクトル検索は、それを数の並びの近さで行う方法です。'],
    changes: [['+', '言葉が違っても資料が見つかるわけを、地図で説明できる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'net', 'res'); if (!q) return scene(); const Q = QS[0], h = full(Q, 1);
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 1, 3: 2, 4: 1, 5: 2 }, hop: { 3: [[0, 1, '質問', 'お盆', U], [1, 2, '数の並び', '並び', O]] }, wait: { 4: 800 },
        nm: N_IN,
        of: (i, k, g) => [[q2('意味で', '探すとは？'), q2('なぜ、字では', 'だめ？'), q2('夏季休業の', '知らせ'), q2('お盆は', '休める？'), q2('お盆は', '休める？'), q2('どう', '探す？')][i], { lit: g === 1, big: i === 3 && g ? '並び' : '' },
          { q: (i === 3 && g > 1) || i > 3 ? Q.p : null, ray: i === 4 ? part(h, go(t, 4)) : [], hit: (i === 4 && go(t, 4) >= 1) || i === 5 ? h : [] },
          ((v) => (i === 0 ? T2('順', 'する事', [['1', v(0, '数に直す')], ['2', v(1, '近い物を探す')]], { hl: k - 1 }) : i === 1 ? T2('だれ', '言葉', [['社員', v(0, 'お盆')], ['資料', v(1, '夏季休業')]], { hl: k - 1 }) : i === 2 ? T2('探す字', '結果', [['お盆', v(0, '0 件')]], { hl: k - 1, bad: k ? [[0, 1]] : [] }) : i === 3 ? T2('順', 'した事', [['1', v(0, '数に直した')], ['2', v(1, '地図に置いた')]], { hl: k - 1 }) : i === 4 ? one('一番近い', [v(0, DOCS[h[0]].d)], { hl: k - 1, good: k ? [[0, 0]] : [] }) : T2('探し方', '特徴', [['全件比較', v(0, '全部と比べる')], ['HNSW', v(1, '近道をする')]], { hl: k - 1 })))(V(k))],
        ab: { 1: [3, '同じ意味でも', O], 2: [3, '字では、出ない', R], 3: [3, '1 つの点に', O], 4: [3, '意味で、見つかる', G], 5: [3, '比べて、選ぶ', C.teal] } });
      s += cl(t, 'ベクトル検索 ＝ 意味の近い資料を、数の並びの近さで探す事', 'ベクトルは、数の並びの事', '答えの文は、まだ作らない');
      s += reason(t, '社員が打つ言葉と、資料に書かれた言葉は、違う事が多いから', '同じ字を探すだけでは、意味が同じでも見つからない');
      s += eg(t, 2, '字で探す', ['「お盆」の字は、無い', ['→ 0 件', R]], R) + eg(t, 3, '地図に置く', ['質問も、1 つの点に', '→ 資料と、比べられる'], O) + eg(t, 4, '近い点', ['「夏季休業の知らせ」', '→ 意味で、見つかった'], G);
      return s; }) };

  // 2：上位 k 件
  const S_TK = { kind: 'mech', short: '上位 k 件', title: '上位 k 件：近い順に並べて、前から k 件だけ取り出す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '上位 k 件とは、質問に近い順に、前から k 件だけ取り出した資料',
    layout: Z3(['job', .84], ['net', .98], ['res', .84]), metrics: { say: '取り出す数', ans: '足りるか' },
    now: [[0, '結論：近い順に、前から k 件', '上位 k 件とは、質問に近い順に並べ、前から k 件だけ取り出した資料です。k は、人が決める数です。'],
      [B(1), '理由：切らないと、全部が出る', 'ベクトル検索は、どの資料にも近さを付けます。切る所を決めないと、遠い資料まで全部が出てきます。'],
      [B(2), '具体例：k が 1 だと、足りない', '「直帰の日の勤務時間は？」には、帰り方と勤務時間の、2 つの資料が要ります。1 件では、片方だけです。'],
      [B(3), '具体例：k が 3 だと、そろう', '3 件にすると、「会社に戻らず帰る時」と「勤務時間の記録」がそろいました。要らない物は 1 件です。'],
      [B(4), '具体例：k が 10 だと、余る', '10 件にすると、そろいますが、要らない物が 8 件に増えます。LLM に読ませる量と料金も増えます。'],
      [B(5), '結論：だから、k は測って決める', 'k が小さいと足りず、大きいと余ります。自社の質問で、要る資料がそろう一番小さい k を選びます。']],
    paras: [p('<b>結論：</b>k は「件数」を表す文字です。英語の画面では top-k や topK と書かれます。2027 年 1 月に見た公式の案内では、初めの値が 5 件の道具がありました。', 0),
      p('<b>理由：</b>「一番近い」は「正しい」とは違います。答えの資料が 1 つも無い質問でも、一番近い資料は必ず出てきます。だから、出てきた資料に答えがあるかを、LLM か人が確かめます。', B(1)),
      p('<b>具体例：</b>この回の地図では、2 番目に近いのは「外出の届け」でした。似ていますが、この質問の答えには要りません。3 件まで見ると、3 番目の「勤務時間の記録」に届きます。', B(3)),
      p('<b>結論：</b>k を大きくして多めに取り、後から並べ直して絞るやり方もあります。その並べ直しをするのがリランカーで、第 125 回で使います。', B(5))],
    callout: ['間違えやすい所', '「k を大きくするほど、答えが良くなる」とは限りません。関係の無い資料が混ざり、LLM が取り違える事があります。'],
    changes: [['+', '要る資料がそろう k を、質問を使って決められる']],
    draw: fixed((t) => { const q = D3('job', 'net', 'res'); if (!q) return scene(); const Q = QS[1], K = { 2: 1, 3: 3, 4: 10 };
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, wait: { 2: 820, 3: 820, 4: 820 },
        nm: N_TK,
        of: (i, k) => [[q2('何件、', '取り出す？'), q2('切らないと、', 'どうなる？'), q2('直帰の日の', '勤務時間は？'), q2('直帰の日の', '勤務時間は？'), q2('直帰の日の', '勤務時間は？'), q2('k を', 'どう決める？')][i],
          K[i] ? ((g) => ({ q: Q.p, ray: part(full(Q, K[i]), g), hit: part(full(Q, K[i]), g) }))(go(t, i)) : i === 1 ? { q: Q.p, ray: part(full(Q, 30), go(t, 1)) } : i === 0 ? { q: Q.p, hit: k ? full(Q, 3).slice(0, k) : [] } : { q: Q.p, hit: full(Q, 3) },
          ((v) => { const e = NEED.filter((d) => full(Q, K[i] || 3).includes(d)).length; return i === 0 ? T2('近い順', 'k が 3', [['1 番目', v(0, '取る')], ['2 番目', v(1, '取る')], ['3 番目', v(2, '取る')]], { hl: k - 1 }) : i === 1 ? T2('資料', '近さ', [['近い物', v(0, '付く')], ['遠い物', v(1, '付く')]], { hl: k - 1 }) : i === 5 ? T2('k', '起きる事', [['小さい', v(0, '足りない')], ['大きい', v(1, '余る')]], { hl: [0, 1].slice(0, k), bad: [[0, 1], [1, 1]].slice(0, k) }) : T2('資料', '数', [['要る物', v(0, `2 つ中 ${e}`)], ['要らない物', v(1, `${K[i] - e} 件`)]], { hl: k - 1, ...(e === 2 ? { good: k ? [[0, 1]] : [] } : { bad: k ? [[0, 1]] : [] }), ...(K[i] - e > 1 ? { bad: k > 1 ? [[1, 1]] : [] } : {}) }); })(V(k))],
        ab: { 1: [2, '全部に、付く', O], 2: [2, '1 つ、足りない', R], 3: [2, '2 つとも、ある', G], 4: [2, '8 件は、要らない', R], 5: [2, '質問で、測る', C.teal] } });
      s += cl(t, '上位 k 件 ＝ 質問に近い順に、前から k 件だけ取り出した資料', 'k は、人が決める', '大きいほど良い ではない');
      s += reason(t, 'どの資料にも近さが付くので、切らないと、遠い物まで全部が出るから', 'LLM に読ませる量も、k で決まる');
      s += eg(t, 2, 'k が 1', ['帰り方の決まりだけ', ['→ 時間の記録が、無い', R]], R) + eg(t, 3, 'k が 3', ['要る 2 つが、そろう', '→ 余りは、1 件'], G) + eg(t, 4, 'k が 10', ['要る 2 つと、余り 8', ['→ 読む量が、増える', R]], R);
      return s; }) };

  // 3：全件比較
  const S_FL = { kind: 'mech', short: '全件比較', title: '全件比較：全部と 1 つずつ比べて、近い順を正確に出す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '全件比較とは、質問を全部の資料と比べ、近い順を正確に出す探し方',
    layout: Z3(['job', .84], ['net', .98], ['res', .84]), metrics: { say: '比べる資料', ans: '比べる数' },
    now: [[0, '結論：全部と、1 つずつ比べる', '全件比較とは、質問の並びを、全部の資料の並びと 1 つずつ比べる探し方です。近い順が、正確に出ます。'],
      [B(1), '理由：1 つも、飛ばさないから', '全部を見るので、近い資料を見落としません。その代わり、資料が増えた分だけ、比べる数も増えます。'],
      [B(2), '具体例：30 の資料', '「怪しいメールが来た」を、30 の資料の全部と比べました。30 回で、近い 3 件が正確に出ました。'],
      [B(3), '具体例：1 万の並び', '1 つの並びが 768 個の数なら、掛け算は 768 万回です。ある PC で測ると、約 0.01 秒でした。'],
      [B(4), '具体例：100 万の並び', '並びが 100 倍になると、掛け算も 100 倍の 7 億 6,800 万回です。同じ PC なら、約 1 秒の見積もりです。'],
      [B(5), '結論：だから、少ないうちは全件', '数が少ないうちは、全件比較で足ります。近道の探し方の答え合わせにも使います。']],
    paras: [p('<b>結論：</b><b>全件比較</b>は、総当たり、完全一致の最近傍探索、brute force（ブルートフォース）、Flat などとも呼ばれます。どれも、全部と比べる事です。', 0),
      p('<b>理由：</b>1 組を比べる時は、同じ順番の数どうしを掛けて、足します。768 個の数なら、掛け算が 768 回です。この回の掛け算の数は、768 × 並びの数です。', B(1)),
      p('<b>具体例：</b>0.01 秒は、2027 年 1 月 2 日に、1 台の PC で、1 つの計算の列だけを使って測った中央の値です。機械や道具で変わります。100 万の方は、その 100 倍とした見積もりで、測った値ではありません。', B(3)),
      p('<b>結論：</b>大勢が同時に聞くと、この計算が人数分、重なります。1 回の速さだけでなく、一番混む時の待ち時間を測ります。', B(5))],
    callout: ['間違えやすい所', '正確なのは「近い順」だけです。埋め込みモデルが、合う資料を近くに置けていなければ、全件比較でも前に出てきません。'],
    changes: [['+', '資料の数から、比べる数を見積もれる']],
    draw: fixed((t) => { const q = D3('job', 'net', 'res'); if (!q) return scene(); const Q = QS[3], f = full(Q, 3);
      let s = chain(t, q, 6, { rows: { 0: 1, 1: 2, 2: 3, 3: 2, 4: 2, 5: 2 }, wait: { 2: 1000 },
        nm: N_FL,
        of: (i, k) => [[q2('どう', '比べる？'), q2('見落とし', 'は？'), q2('怪しいメール', 'が来た'), q2('1 万の', '並び'), q2('100 万の', '並び'), q2('いつ', '使う？')][i],
          i === 2 ? ((g) => ({ q: Q.p, ray: g < 1 ? part(ALL, g) : f, cmp: part(ALL, g), hit: g < 1 ? [] : f.slice(0, k || 0) }))(go(t, 2, 820, 60)) : i > 2 && i < 5 ? { cmp: ALL } : i === 5 ? { q: Q.p, cmp: ALL, hit: f } : { q: Q.p, ray: i ? ALL : [], cmp: i ? ALL : [] },
          ((v) => (i === 0 ? T2('資料', '比べる数', [['30', v(0, '30 回')]], { hl: k - 1 }) : i === 1 ? T2('見る所', '全件は', [['見落とし', v(0, '無い')], ['比べる数', v(1, '増える')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? one('近い順', dn(f).map((w, j) => v(j, w)), { hl: k - 1 }) : i === 3 ? T2('見る所', '1 万なら', [['掛け算', v(0, `${mul(1e4) / 1e4} 万回`)], ['時間', v(1, '約 0.01 秒')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('見る所', '100 万なら', [['掛け算', v(0, '約 7.7 億回')], ['見積もり', v(1, '約 1 秒')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : T2('使い道', 'する事', [['少ない時', v(0, 'ふだん使う')], ['近道の時', v(1, '答え合わせ')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '確かだが、増える', O], 2: [2, '30 回で、正確', G], 3: [2, 'まだ、軽い', G], 4: [2, '100 倍に、増える', R], 5: [2, 'まず、ここから', C.teal] } });
      s += cl(t, '全件比較 ＝ 質問を全部の資料と比べ、近い順を正確に出す探し方', '比べる数は、資料の数と同じ', '正確なのは、近い順だけ');
      s += reason(t, '1 つも飛ばさないので、近い資料を見落とさないから', 'その代わり、資料が増えた分だけ、比べる数も増える');
      s += eg(t, 2, '30 の資料', ['30 回、比べる', '→ 3 件が、正確'], G) + eg(t, 3, '1 万の並び', ['768 × 1 万＝768 万回', '→ 約 0.01 秒'], U) + eg(t, 4, '100 万の並び', ['100 倍の、計算', ['→ 約 1 秒の見積もり', R]], R);
      return s; }) };

  const X4N = X4(['job', .76], ['up', .82], ['net', .82], ['res', .76]);
  // 4：HNSW
  const S_HN = { kind: 'mech', short: 'HNSW', title: 'HNSW：近い資料を線でつなぎ、上の階から近づく近道', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'HNSW とは、近い資料を線でつなぎ、上の階から近づく近道の探し方',
    layout: X4N, metrics: { say: '見る階', ans: '階の役' },
    now: [[0, '結論：線をたどる、近道の探し方', 'HNSW とは、近い資料どうしを線でつないでおき、上の階から下の階へ、質問に近い方へたどる探し方です。'],
      [B(1), '理由：遠い資料は、見なくてよい', 'ほとんどの資料は、質問から遠くにあるからです。近い方へだけ進めば、全部と比べなくても、近い資料に着けます。'],
      [B(2), '具体例：上の階は、高速道路', '上の階には、30 の資料のうち 6 つだけがあり、長い線でつながります。少ない歩数で、遠くまで進めます。'],
      [B(3), '具体例：下の階は、近所の道', '下の階には、30 の資料が全部あり、近い物どうしが短い線でつながります。ここで、細かく探します。'],
      [B(4), '具体例：道は、先に作っておく', '道は、資料をしまう時に作ります。新しい資料が来るたびに、近い資料を探して、線でつなぎます。'],
      [B(5), '結論：だから、速さを、手間で買う', '探すのは速くなります。その代わり、道を作る時間と、線をしまう場所が要ります。']],
    paras: [p('<b>結論：</b><b>HNSW</b> は、2016 年に出た論文の方法で、Hierarchical Navigable Small World の頭の字です。「階に分けた、たどりやすい網」という意味合いです。エイチ・エヌ・エス・ダブリューと読みます。', 0),
      p('<b>理由：</b>論文では、資料が増えても、比べる数はゆるやかにしか増えないと説明しています。資料が 10 倍になっても、比べる数は 10 倍になりません。', B(1)),
      p('<b>具体例：</b>どの資料を上の階にも置くかは、くじ引きのように、乱数で決まります。上の階ほど数が減ります。この回の地図では、説明のために、階を 2 つにし、上に置く 6 つも決めてあります。', B(2)),
      p('<b>結論：</b>ある道具の案内では、1 つの並びに線を 16 本付ける時、768 個の数で 3,072 バイト、線で 128 バイトが目安です。線は並びより小さいですが、速く探すには、全部をメモリに置きます。', B(5))],
    callout: ['似た言葉との区別', '近道で近い物を探す方法をまとめて、近似最近傍探索（ANN）と呼びます。HNSW は、その中の 1 つです。'],
    changes: [['+', 'HNSW が速いわけを、2 つの階で説明できる']],
    draw: fixed((t) => { const q = D3('job', 'up', 'net', 'res'); if (!q) return scene(); const nw = 9; // しまう時の例：9 番の資料を入れて、線をつなぐ
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 4: [[0, 2, '新しい資料', '資料', U]] },
        nm: N_HN,
        of: (i, k, g) => [[q2('近道とは、', '何？'), q2('全部、', '見る？'), q2('上の階は、', '何のため？'), q2('下の階は、', '何のため？'), i === 4 ? q2('外出の', '届け') : q2(''), q2('ただで、', '速くなる？')][i],
          { line: true, cmp: i === 2 && k ? UPF : [] }, { line: true, cmp: i === 3 && k ? ALL : i === 1 && k ? full(QS[3], 8) : [], q: i === 1 ? QS[3].p : null, hit: i === 4 && g ? [nw] : [], skip: i === 4 && !g ? [nw] : [], cut: i === 4 && k < 2 ? [nw] : [] },
          ((v) => (i === 0 ? T2('順', '階', [['1', v(0, '上の階')], ['2', v(1, '下の階')]], { hl: k - 1 }) : i === 1 ? T2('資料', '見る？', [['近い物', v(0, '見る')], ['遠い物', v(1, '見ない')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : i === 2 ? T2('上の階', '中身', [['資料', v(0, `${UPF.length} つ`)], ['線', v(1, '長い')]], { hl: k - 1 }) : i === 3 ? T2('下の階', '中身', [['資料', v(0, `${ALL.length}`)], ['線', v(1, '短い')]], { hl: k - 1 }) : i === 4 ? T2('順', 'する事', [['1', v(0, '近い物を探す')], ['2', v(1, '線でつなぐ')]], { hl: k - 1 }) : T2('物', '変化', [['探す時間', v(0, '減る')], ['作る手間', v(1, '増える')]], { hl: [0, 1].slice(0, k), good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] })))(V(k))],
        ab: { 1: [3, '近い方へ、だけ', O], 2: [3, '大きく、進む', O], 3: [3, '細かく、探す', U], 4: [3, 'しまう時に、作る', O], 5: [3, '手間で、買う', C.teal] } });
      s += cl(t, 'HNSW ＝ 近い資料を線でつなぎ、上の階から近づく近道の探し方', '上は長い線、下は短い線', '道を作る手間が、要る');
      s += reason(t, 'ほとんどの資料は質問から遠く、近い方へ進めば、見なくてよいから', '全部と比べなくても、近い資料に着ける');
      s += eg(t, 2, '上の階', ['6 つだけ、長い線', '→ 高速道路の役'], O) + eg(t, 3, '下の階', ['30 の全部、短い線', '→ 近所の道の役'], U) + eg(t, 4, '道を作る', ['新しい資料が来たら', '→ 近い物と、つなぐ'], G);
      return s; }) };

  // 5：進み方
  const S_GO = { kind: 'mech', short: '進み方', title: 'HNSW の進み方：大きく近づき、降りて、細かく集める', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'HNSW は、上の階で大きく近づき、下の階で近い資料を集める',
    layout: X4N, metrics: { say: 'いまいる階', ans: '比べた数' },
    now: [[0, '結論：大きく近づき、細かく集める', 'HNSW は、上の階で質問の近くまで進み、下の階へ降りて、近い資料を集めます。'],
      [B(1), '理由：長い線で、歩数が減るから', '先に長い線で大きく動くと、歩数が減ります。短い線だけで進むと、遠い資料まで、何歩もかかります。'],
      [B(2), '具体例：上の階を、3 歩進む', '入口から、つながる資料のうち、質問に一番近い物へ移ります。3 歩で「パスワードの変更」に着きました。'],
      [B(3), '具体例：下の階へ、降りる', '上の階には、もっと近い資料が無くなりました。同じ「パスワードの変更」のまま、下の階へ降ります。'],
      [B(4), '具体例：下の階で、集める', '線でつながる近所を調べます。「迷惑メールの対応」など、近い 3 件が集まりました。'],
      [B(5), '結論：だから、11 の資料で済む', '比べた資料は 11 です（両方の階で比べた 2 つは、1 回と数えます）。全件比較の 30 より少なく、出た 3 件は同じでした。']],
    paras: [p('<b>結論：</b>電車で遠くへ行く時に似ています。先に急行で近くの駅まで行き、各駅停車に乗り換えて、降りる駅を探します。', 0),
      p('<b>理由：</b>上の階では、いつも「今より近い物」だけへ移ります。遠くなる方へは進みません。だから、迷わず、短い歩数で近づけます。', B(1)),
      p('<b>具体例：</b>上の階で、入口の「始業と終業の時刻」から、「出張の規程」「機械の点検表」「パスワードの変更」の順に進みました。題は関係が無さそうでも、地図の上では、1 歩ずつ質問に近づいています。', B(2)),
      p('<b>結論：</b>光った点は、上の階に 6 つ、下の階に 7 つです。「機械の点検表」と「パスワードの変更」は、両方の階で比べました。同じ資料なので、1 回と数えます。だから 11 です。30 の資料では、全件比較との差は 19 です。資料が多いほど、差は大きくなります。', B(5))],
    callout: ['間違えやすい所', '「上の階に無い資料は、見つからない」ではありません。下の階には、全部の資料があります。上の階は、近くまで行くための物です。'],
    changes: [['+', '質問から資料に着くまでを、1 歩ずつ追える']],
    draw: fixed((t) => { const q = D3('job', 'up', 'net', 'res'); if (!q) return scene(); const Q = QS[3], r = hnsw(Q, 3, 3), g2 = go(t, 2), g4 = go(t, 4), low = r.path.at(-1);
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 2, 3: 1, 4: 3, 5: 2 }, hop: { 3: [[1, 2, '降りる', '質問', O]] }, wait: { 2: 850, 4: 850 },
        nm: N_GO,
        of: (i, k, g) => [[q2('怪しいメール', 'が来た'), q2('短い線だけ', 'では？'), q2('怪しいメール', 'が来た'), q2('怪しいメール', 'が来た'), q2('怪しいメール', 'が来た'), q2('何回、', '比べた？')][i],
          { line: true, q: Q.p, ...(i === 2 ? { path: walk(r, g2), cmp: part(r.u, g2) } : i > 2 ? { path: r.path, cmp: r.u } : {}) },
          { line: true, q: Q.p, ...(i === 3 && g ? { cmp: [low] } : i === 4 ? { cmp: part(r.l, g4), hit: g4 >= 1 ? r.top.slice(0, k) : [] } : i === 5 ? { cmp: r.l, hit: r.top } : {}) },
          ((v) => (i === 0 ? T2('順', 'する事', [['1', v(0, '上で近づく')], ['2', v(1, '降りる')], ['3', v(2, '下で集める')]], { hl: k - 1 }) : i === 1 ? T2('線', '歩数', [['短いだけ', v(0, '多い')], ['長い線も', v(1, '少ない')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('見る所', '上の階', [['歩数', v(0, `${r.path.length - 1} 歩`)], ['比べた数', v(1, String(r.u.length))]], { hl: k - 1 }) : i === 3 ? T2('もっと近い物', 'する事', [['上に無い', v(0, '降りる')]], { hl: k - 1 }) : i === 4 ? one('近い順', dn(r.top).map((w, j) => v(j, w)), { hl: k - 1 }) : T2('探し方', '比べた数', [['全件比較', v(0, '30')], ['HNSW', v(1, `${r.n}`)]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] })))(V(k))],
        ab: { 1: [3, '長い線が、先', O], 2: [3, '3 歩で、近くへ', O], 3: [3, '同じ所へ、降りる', O], 4: [3, '3 件、集まった', G], 5: [3, '同じ 3 件', G] } });
      s += cl(t, 'HNSW の進み方 ＝ 上の階で大きく近づき、下の階で近い資料を集める', '今より近い物へだけ、移る', '下の階には、全部の資料がある');
      s += reason(t, '先に長い線で動くと、少ない歩数で、質問の近くまで行けるから', '短い線だけでは、何歩もかかる');
      s += eg(t, 2, '上の階', ['近い物へ、3 歩', '→ 質問の、近くまで'], O) + eg(t, 3, '降りる', ['もっと近い物が、無い', '→ 同じ所から、下へ'], U) + eg(t, 4, '集める', ['近所を、調べる', '→ 近い 3 件'], G);
      return s; }) };

  // 6：取りこぼし
  const S_MI = { kind: 'mech', short: '取りこぼし', title: '取りこぼし：全件比較なら出る資料を、近道が見落とす', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '取りこぼしとは、全件比較なら出る近い資料を、近道が見落とす事',
    layout: X4N, metrics: { say: '調べる質問', ans: '見落とした物' },
    now: [[0, '結論：近い資料を、見落とす事', '取りこぼしとは、全件比較なら上位に出る資料を、近道の探し方が見落とす事です。'],
      [B(1), '理由：通った道しか、見ないから', 'HNSW が比べるのは、通った道と、線でつながる資料だけです。手前で止まると、その先の近い資料に気付きません。'],
      [B(2), '具体例：手前で、止まった', '「直帰の日の勤務時間は？」は、下の階の「異音がした時」で止まりました。もっと近い資料へ行く線が、無いからです。'],
      [B(3), '具体例：3 件とも、取りこぼす', '赤い輪が、全件比較で出る 3 件です。1 つも出ていません。要る「勤務時間の記録」が、LLM に届きません。'],
      [B(4), '具体例：8 問で数えると', '全件比較で出る上位 3 件は、8 問を合わせて 24 件です。HNSW が見つけたのは 20 件、83% でした。'],
      [B(5), '結論：だから、割合で測る', '全件比較で出る物のうち、見つけた割合を、再現率と言います。見落としても、誤りの知らせは出ません。']],
    paras: [p('<b>結論：</b>HNSW は「近似」の探し方です。近似は、速さのために、小さな外れを許すという事です。取りこぼしは故障ではなく、初めから起きうる物として扱います。', 0),
      p('<b>理由：</b>「今いる所より近い資料が、つながる先に無い」と、そこが一番近いように見えます。山の途中のくぼみを、谷底と間違えるのに似ています。', B(1)),
      p('<b>具体例：</b>公式の用語集にある例では、近い 20 件を頼んで、本当に近い物が 19 件なら、再現率は 95% です。計算は、見つけた数 ÷ 全件比較で出る数です。再現率が高くても、出た資料が、答えに要る物とは限りません。全件比較と、どれだけ同じ物が出たかの数です。', B(4)),
      p('<b>結論：</b>83% は、この小さい例の数です。本物の道具の成績ではありません。自社の並びと質問で測ります。', B(5))],
    callout: ['似た言葉との区別', '全件比較でも出てこないのは、埋め込みモデルの外れです。全件比較なら出るのに、近道で出ないのが、取りこぼしです。直す所が違います。'],
    changes: [['+', '見つからないわけを、モデルの外れと取りこぼしに分けられる']],
    draw: fixed((t) => { const q = D3('job', 'up', 'net', 'res'); if (!q) return scene(); const Q = QS[1], r = hnsw(Q, 3, 3), f = full(Q, 3), g2 = go(t, 2), a3 = sum8(3);
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 3, 4: 2, 5: 2 }, wait: { 2: 850 },
        nm: N_MI,
        of: (i, k) => [[q2('何を、', '見落とす？'), q2('なぜ、', '見落とす？'), q2('直帰の日の', '勤務時間は？'), q2('直帰の日の', '勤務時間は？'), q2('8 つの', '質問'), q2('どう、', '気付く？')][i],
          { line: true, ...(i > 0 && i < 4 ? { q: Q.p } : {}), ...(i === 2 ? { path: walk(r, clamp(g2 * 2)), cmp: part(r.u, clamp(g2 * 2)) } : i === 3 ? { path: r.path, cmp: r.u } : {}) },
          { line: true, ...(i > 0 && i < 4 ? { q: Q.p } : {}), ...(i === 2 ? { cmp: part(r.l, clamp(g2 * 2 - 1)) } : i === 3 ? { cmp: r.l, miss: k ? f : [] } : {}) },
          ((v) => (i === 0 ? T2('探し方', '上位の資料', [['全件比較', v(0, '必ず出る')], ['HNSW', v(1, '抜けうる')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('資料', '比べる？', [['線の先', v(0, '比べる')], ['線が無い', v(1, '比べない')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('見る所', 'いま', [['比べた数', v(0, `${r.n}`)], ['止まった', v(1, '手前')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 3 ? one('見落とした物', dn(f).map((w, j) => v(j, w)), { hl: k - 1, bad: f.map((_, j) => [j, 0]).slice(0, k) }) : i === 4 ? T2('見る所', '8 問で', [['見つけた', v(0, `${a3.of} 中 ${a3.hit}`)], ['割合', v(1, `${pct(a3)}%`)]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : T2('する事', '使う物', [['比べる', v(0, '全件比較')], ['測る', v(1, '再現率')]], { hl: [0, 1].slice(0, k), good: k > 1 ? [[1, 1]] : [] })))(V(k))],
        ab: { 1: [3, '道の先だけ', O], 2: [3, '線が、無い', R], 3: [3, '3 件とも、無い', R], 4: [3, '4 件、見落とした', R], 5: [3, '黙って、抜ける', C.teal] } });
      s += cl(t, '取りこぼし ＝ 全件比較なら出る近い資料を、近道が見落とす事', '見つけた割合 ＝ 再現率', '誤りの知らせは、出ない');
      s += reason(t, 'HNSW は、通った道と、線でつながる資料だけを比べるから', '手前で止まると、その先の近い資料に気付かない');
      s += eg(t, 2, '止まった', ['「異音がした時」で停止', ['→ 近い方への線が無い', R]], R) + eg(t, 3, '見落とし', ['全件比較の 3 件が、0 件', ['→ LLM に、届かない', R]], R) + eg(t, 4, '8 問で', ['24 件のうち、20 件', '→ 再現率は、83%'], O);
      return s; }) };

  // 7：候補の数
  const S_EF = { kind: 'mech', short: '候補の数', title: '候補の数：増やすと、取りこぼしが減り、比べる数が増える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '候補の数を増やすと、取りこぼしは減り、比べる数は増える',
    layout: X4N, metrics: { say: '候補の数', ans: '見つけた割合' },
    now: [[0, '結論：増やすと、見落としが減る', '候補の数とは、下の階で探す間、手元に残す近い資料の数です。増やすと取りこぼしが減り、比べる数が増えます。'],
      [B(1), '理由：少し遠い道も、調べるから', '候補が多いと、一番近い物だけでなく、少し遠い資料からの道も調べます。だから、手前で止まりにくくなります。'],
      [B(2), '具体例：候補が 3', '8 問で測ると、比べた数は平均 9.6 でした。見つけたのは 24 件中 20 件、83% です。'],
      [B(3), '具体例：候補が 6', '比べた数は平均 14.5 に増え、見つけたのは 23 件、96% です。「直帰」の 3 件も、全部出ました。'],
      [B(4), '具体例：候補が 12', '比べた数は平均 18.9 で、24 件を全部見つけました。それでも、全件比較の 30 より少ない数です。'],
      [B(5), '結論：だから、目標を先に決める', '「再現率 95% 以上」のように目標を決め、それを満たす一番小さい候補の数を選びます。ここでは 6 です。']],
    paras: [p('<b>結論：</b>道具の設定では、ef や ef_search という名前です。2027 年 1 月に見た、あるデータベースの部品の案内では、初めの値は 40 でした。', 0),
      p('<b>理由：</b>下の階では、候補の中の近い物から順に、つながる資料を調べます。候補を全部調べ終え、もっと近い物が出なくなったら、止まります。', B(1)),
      p('<b>具体例：</b>「直帰の日の勤務時間は？」では、候補が 3 だと 9 つ、6 だと 20 の資料を比べました。候補が 3 の時は捨てた、少し遠い「備品の置き場所」を残したので、「服装の決まり」「勤務時間の記録」とたどり、全件比較と同じ 3 件に着きました。比べた数は、両方の階で比べた資料を、1 回と数えています。', B(3)),
      p('<b>結論：</b>候補の数は、質問のたびに変えられます。道の線の数など、作る時の設定を変えるには、道を作り直します。まず、候補の数から試します。', B(5))],
    callout: ['間違えやすい所', '「候補の数」と「上位 k 件の k」は、別の数です。候補は探す途中で残す数、k は最後に渡す数です。候補は、k 以上にします。'],
    changes: [['+', '目標の再現率から、候補の数を選べる']],
    draw: fixed((t) => { const q = D3('job', 'up', 'net', 'res'); if (!q) return scene(); const EF = { 2: 3, 3: 6, 4: 12 }, Q = QS[1], f = full(Q, 3);
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, wait: { 2: 850, 3: 850, 4: 850 },
        nm: N_EF,
        of: (i, k) => { const r = hnsw(Q, 3, EF[i] || 3), g = EF[i] ? go(t, i) : 0, a = EF[i] ? sum8(EF[i]) : null; return [[q2('候補の数', 'とは？'), q2('なぜ、', '減る？'), q2('8 つの質問', '候補 3'), q2('8 つの質問', '候補 6'), q2('8 つの質問', '候補 12'), q2('いくつに', 'する？')][i],
          { line: true, ...(EF[i] ? { q: Q.p, path: r.path, cmp: r.u } : {}) },
          { line: true, ...(EF[i] ? { q: Q.p, cmp: part(r.l, g), hit: g >= 1 ? r.top.filter((x) => f.includes(x)) : [], miss: g >= 1 ? f.filter((x) => !r.top.includes(x)) : [] } : {}) },
          ((v) => (i === 0 ? T2('増やすと', '変化', [['見落とし', v(0, '減る')], ['比べる数', v(1, '増える')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('候補', '調べる道', [['少ない', v(0, '近い道だけ')], ['多い', v(1, '回り道も')]], { hl: k - 1 }) : i === 5 ? T2('候補', '見つけた', [['3', v(0, `${pct(sum8(3))}%`)], ['6', v(1, `${pct(sum8(6))}%`)], ['12', v(2, `${pct(sum8(12))}%`)]], { hl: k > 2 ? 1 : -1, good: k > 2 ? [[1, 1]] : [], bad: k ? [[0, 1]] : [] }) : T2('見る所', '8 問で', [['比べた', v(0, `平均 ${a.avg.toFixed(1)}`)], ['見つけた', v(1, `${pct(a)}%`)]], { hl: k - 1, ...(a.hit < 22 ? { bad: k > 1 ? [[1, 1]] : [] } : { good: k > 1 ? [[1, 1]] : [] }) })))(V(k))]; },
        ab: { 1: [3, '道を、残す', O], 2: [3, '速いが、抜ける', R], 3: [3, '1 件だけ、抜けた', G], 4: [3, '全部、見つけた', G], 5: [3, '95% 以上で、最小', C.teal] } });
      s += cl(t, '候補の数 ＝ 下の階で探す間、手元に残す近い資料の数', '増やすと、見落としが減る', '比べる数は、増える');
      s += reason(t, '候補が多いと、少し遠い資料からの道も調べ、手前で止まりにくいから', '図は「直帰の日の勤務時間は？」で、比べた資料');
      s += eg(t, 2, '候補が 3', ['平均 9.6 と、比べる', ['→ 83%（24 中 20）', R]], R) + eg(t, 3, '候補が 6', ['平均 14.5 と、比べる', '→ 96%（24 中 23）'], G) + eg(t, 4, '候補が 12', ['平均 18.9 と、比べる', '→ 100%（24 中 24）'], U);
      return s; }) };

  // 8：使い分け
  const S_DC = { kind: 'mech', short: '使い分け', title: '使い分け：全件比較で始め、間に合わなければ HNSW', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '全件比較で始め、待ち時間が目標を超えたら HNSW に替える',
    layout: Z3(['job', .84], ['man', 1.06], ['res', .84]), metrics: { say: '見る仕事', ans: '選ぶ探し方' },
    now: [[0, '結論：全件で始め、足りなければ近道', '資料が少ない時は全件比較で始めます。数が増え、待ち時間が目標を超えたら、HNSW に替えます。'],
      [B(1), '理由：近道には、手間がかかるから', 'HNSW は、道を作り、取りこぼしを測り続ける手間がかかります。全件比較で間に合えば、その手間は要りません。'],
      [B(2), '具体例：社内の決まり、1 万の並び', '1 日 100 件の質問なら、全件比較で足ります。近い資料を見落とさず、道を作る手間も要りません。'],
      [B(3), '具体例：問い合わせ、100 万の並び', '大勢が同時に使い、全件比較では待たされました。HNSW にして、候補の数を測って決めます。'],
      [B(4), '具体例：HNSW の答え合わせ', '同じ質問を両方で探し、上位 k 件の重なりを数えます。資料が増えたら、もう一度測ります。'],
      [B(5), '結論：だから、2 つの数を紙に残す', '一番混む時の待ち時間と、再現率の 2 つを、選んだわけと一緒に残します。']],
    paras: [p('<b>結論：</b>公式の案内でも、全件比較は、資料が少ない時、先に絞った後、正確さが要る時に向くとしています。近道は、数が多く、速さが要る時に向くとしています。', 0),
      p('<b>理由：</b>「先に絞った後」とは、例えば、部署を選んで 100 万の並びを 2,000 に減らした後です。2,000 なら、全件比較でも軽く済みます。', B(1)),
      p('<b>具体例：</b>答え合わせに使う質問は、社員が本当に打った物から選びます。全件比較は遅くてもよいので、夜にまとめて動かせます。', B(4)),
      p('<b>結論：</b>答えが出ない時は、同じ質問を全件比較で探します。出てきたら取りこぼしなので、候補の数を増やします。出てこなければ、埋め込みモデルか、資料の分け方を見直します。', B(5))],
    callout: ['間違えやすい所', '「ベクトル検索なら、初めから HNSW」ではありません。この回の測り方なら、5 万の並びでも約 0.05 秒の見積もりです。先に、自社で測ります。'],
    changes: [['+', '全件比較と HNSW を、数と待ち時間で選べる']],
    draw: fixed((t) => { const q = D3('job', 'man', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '1 万の並び', '1 万', U]], 3: [[0, 1, '100 万の並び', '100 万', U]], 4: [[0, 1, '8 問', '8 問', U]] },
        nm: N_DC,
        of: (i, k) => [[q2('どちらから', '始める？'), q2('なぜ、全件', 'から？'), q2('社内の決まり', '1 日 100 件'), q2('問い合わせ', '大勢が同時に'), q2('同じ 8 問を、', '両方で'), q2('後で、', '聞かれたら？')][i], {},
          ((v) => (i === 0 ? T2('待ち時間', '探し方', [['目標の内', v(0, '全件比較')], ['超えた', v(1, 'HNSW')]], { hl: k - 1 }) : i === 1 ? T2('探し方', '手間', [['全件比較', v(0, '少ない')], ['HNSW', v(1, '道と測定')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('見る所', '決めた事', [['並び', v(0, '1 万')], ['探し方', v(1, '全件比較')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 3 ? T2('見る所', '決めた事', [['並び', v(0, '100 万')], ['探し方', v(1, 'HNSW')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('候補 6', '8 問で', [['重なり', v(0, `24 中 ${sum8(6).hit}`)], ['再現率', v(1, `${pct(sum8(6))}%`)]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : one('残す数', [v(0, '待ち時間'), v(1, '再現率')], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '楽な方から', O], 2: [2, '見落とし、無し', G], 3: [2, '待てないので', O], 4: [2, '測って、安心', G], 5: [2, 'わけを、残す', C.teal] } });
      s += cl(t, '使い分け ＝ 全件比較で始め、待ち時間が目標を超えたら HNSW', '数と、待ち時間で決める', '初めから近道 ではない');
      s += reason(t, 'HNSW は、道を作り、取りこぼしを測り続ける手間がかかるから', '全件比較で間に合えば、その手間は要らない');
      s += eg(t, 2, '1 万の並び', ['1 日 100 件の質問', '→ 全件比較で、足りる'], G) + eg(t, 3, '100 万の並び', ['大勢が、同時に使う', '→ HNSW に、替える'], O) + eg(t, 4, '答え合わせ', ['両方で、同じ質問', '→ 重なりを、数える'], U);
      return s; }) };

  // 9：まとめ
  const MATOME = [['ベクトル検索', '意味の近い資料を、数の並びの近さで探す'], ['上位 k 件', '近い順に前から k 件。要る資料がそろう数に'], ['全件比較', '全部と比べる。正確だが、数だけ増える'], ['HNSW', '線をたどり、上の階から近づく近道'], ['取りこぼし', '近道の見落とし。再現率で測る'], ['候補の数と使い分け', '全件で始め、HNSW は候補の数で調整']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：ベクトル検索の 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '全件比較で始め、増えたら HNSW にして、取りこぼしを測る',
    layout: { job: [168, 440, .78], net: [500, 440, .9], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：ベクトル検索', 'ベクトル検索は、質問を数の並びに直し、意味の近い資料を探す事です。字が違っても、見つけられます。'],
      [B(1), '要点 2：上位 k 件', '近い順に、前から k 件を取り出します。小さいと足りず、大きいと、要らない物が混ざります。'],
      [B(2), '要点 3：全件比較', '全部と比べるので、近い順が正確に出ます。比べる数は、資料の数と同じだけ増えます。'],
      [B(3), '要点 4：HNSW', '近い資料を線でつなぎ、上の階で大きく近づき、下の階で細かく集める、近道の探し方です。'],
      [B(4), '要点 5：取りこぼし', '全件比較なら出る資料を、近道が見落とす事です。見つけた割合を、再現率で測ります。'],
      [B(5), '要点 6：候補の数と使い分け', '全件比較で始め、待ち時間が目標を超えたら HNSW へ。候補の数を増やすと、見落としが減ります。']],
    paras: [p('<b>ベクトル検索</b>は、RAG の入口で資料を見つける所です。全件比較を物差しにすると、近道を使ってよいかを、数で決められます。', 0),
      p('会議では、「直帰の日の勤務時間は？」で、近道が 3 件とも見落とす図を見せます。次に、候補を 3 から 6 に増やすと、83% が 96% になる表を出します。数は、自社で測った物に替えます。', B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '全件比較と HNSW の選び方を、数で会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'net', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [], g1 = on2 ? [[0, 0]] : [];
      const r3 = hnsw(QS[3], 3, 3), r1 = hnsw(QS[1], 3, 3), r6 = hnsw(QS[1], 3, 6);
      const A = [QT, TH, QT, QT, QT, TH][i], L = [q2('お盆は', '休める？'), q2('何件、', '取り出す？'), q2('怪しいメール', 'が来た'), q2('怪しいメール', 'が来た'), q2('直帰の日の', '勤務時間は？'), q2('候補を、', '6 に増やす')][i];
      const M = [{ q: QS[0].p, hit: on2 ? full(QS[0], 1) : [] }, { q: QS[1].p, hit: on2 ? full(QS[1], 3) : [] }, { q: QS[3].p, cmp: on2 ? ALL : [], hit: on2 ? full(QS[3], 3) : [] }, { line: true, q: QS[3].p, cmp: on2 ? r3.l : [], hit: on2 ? r3.top : [] }, { line: true, q: QS[1].p, cmp: on2 ? r1.l : [], miss: on2 ? full(QS[1], 3) : [] }, { line: true, q: QS[1].p, cmp: on2 ? r6.l : [], hit: on2 ? r6.top : [] }][i], MN = i > 2 ? LF : MP;
      const Z = [['見つけた物', one('一番近い', [v(DOCS[0].d)], { hl: h0, good: g1 })], ['取り出す数', T2('k', '要る物', [['3', v('そろう')]], { hl: h0, good: g })], ['比べる数', T2('資料', '比べる数', [['30', v('30')]], { hl: h0 })], ['比べた数', T2('数える所', '比べた数', [['上と下の階', v(`${r3.n}`)]], { hl: h0, good: g })], ['見落とし', T2('全件の上位', '出た数', [['3 件', v('0 件')]], { hl: h0, bad: g })], ['再現率', T2('候補', '再現率', [['6', v(`${pct(sum8(6))}%`)]], { hl: h0, good: g })]][i];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: { job: { ...L, term: termOf('job', A) }, net: { ...M, term: termOf('net', MN) }, res: Z[1] } });
      const N = [A, MN, Z[0]];
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, N[j], { op: nameIn(), dot: COLT[termOf(ob.id, N[j])] || ob.c, size: 17 })), s);
      const NT = [['① ベクトル検索', ['意味の近い資料を探す', '字が違っても、よい'], O], ['② 上位 k 件', ['近い順に、前から k 件', '要る物が、そろう数に'], U], ['③ 全件比較', ['全部と比べる', '正確だが、数だけ増える'], G], ['④ HNSW', ['線をたどる、近道', '上の階から、下の階へ'], O], ['⑤ 取りこぼし', ['近道の、見落とし', '再現率で測る'], R], ['⑥ 使い分け', ['全件で始め、後で HNSW', '候補の数で、調整する'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_IN, S_TK, S_FL, S_HN, S_GO, S_MI, S_EF, S_DC, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const QCUT = [q2('お盆は', '休める？'), q2('直帰の日の', '勤務時間は？'), q2('機械から', '変な音がする'), q2('怪しいメール', 'が来た'), q2('コピー用紙は', 'どこ？'), q2('家で働ける？'), q2('客先へ', '出かける時は？'), q2('家の PC で', '仕事できる？')];
  const netOf = (q, r, k) => ({ line: true, q: q.p, cmp: r.l, hit: r.top.filter((x) => full(q, k).includes(x)), miss: full(q, k).filter((x) => !r.top.includes(x)) });

  // ---- 試す：探し方・候補の数・k・質問を動かし、見つけた数と、比べた数を見る ----
  const r1 = (x) => Math.round(x), EFS = [3, 6, 12];
  const at4 = (p) => { const near = r1(p.m) === 1, ef = EFS[Math.max(0, Math.min(2, r1(p.e)))], k = Math.max(1, Math.min(5, r1(p.k))), q = QS[Math.max(0, Math.min(7, r1(p.q) - 1))], f = full(q, k), r = near ? hnsw(q, k, ef) : { u: [], path: [], l: ALL, top: f, n: ALL.length }; return { near, up: near && k > ef, ef: Math.max(ef, k), k, q, f, r, hit: r.top.filter((i) => f.includes(i)).length, all: near ? sum8(ef, k) : { hit: QS.length * k, of: QS.length * k, avg: ALL.length } }; };
  const labWhy = (p) => { const b = at4(p), up = b.up ? [`候補は k 以上にするので、${b.ef} で探した`] : []; return !b.near ? ['全部と比べたので、見落とし無し', `その代わり、${b.r.n} と比べた`] : b.hit === b.k ? [`${b.r.n} と比べて、同じ ${b.k} 件`, '→ 全件の 30 より、少ない', ...up] : [`${b.k - b.hit} 件を、見落とした`, b.ef < 12 ? '→ 候補の数を、増やす' : '→ 全件比較で、確かめる', ...up]; };
  const lab = { title: '探し方と候補の数を変えて、見落としと比べる数を見る', cam: CAM, layout: {},
    intro: '30 の資料から、質問に近い上位 k 件を探します。「探し方」は全件比較か HNSW、「候補の数」は HNSW が途中で残す数です。赤い輪は、取りこぼした資料です。比べた資料の数は、両方の階で比べた物を 1 回と数えます。資料と場所は、説明のための例です。',
    params: [{ k: 'm', label: '探し方', min: 0, max: 1, step: 1, v: 0, unit: '', show: (x) => (r1(x) ? 'HNSW' : '全件比較') }, { k: 'e', label: '候補の数', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => `${EFS[r1(x)]}` }, { k: 'k', label: '上位 k 件', min: 1, max: 5, step: 1, v: 3, unit: '', show: (x) => `${r1(x)} 件` }, { k: 'q', label: '質問', min: 1, max: 8, step: 1, v: 2, unit: '', show: (x) => `${r1(x)}：${QS[r1(x) - 1].w}` }],
    results(p) { const b = at4(p); return [['見つけた数', `${b.k} 件中 ${b.hit} 件`, 'ans'], ['比べた資料', `${b.r.n}`, 'say'], ['8 問の再現率', `${pct(b.all)}%`]]; },
    preds: [{ q: '質問 2「直帰の日の勤務時間は？」のまま、「探し方」を HNSW にする（候補の数は 3、k は 3 件）。見つけた数は？', opts: ['3 件中 3 件', '3 件中 2 件', '3 件中 0 件'], ans: 2, why: '「異音がした時」の所で止まり、全件比較の 3 件とつながる所まで行けない。比べた資料は 9 だけ。', tryit: '「探し方」を「HNSW」にする' },
      { q: 'そのまま「候補の数」を 6 に増やす。見つけた数と、比べた資料は？', opts: ['3 件とも見つかり、比べた資料は 20 に増える', '3 件とも見つかり、比べた資料は 9 のまま', '0 件のままで、比べた資料だけ増える'], ans: 0, why: '少し遠い資料からの道も調べるので、回り道をして全件比較の 3 件に着く。その分、比べる資料が増える。', tryit: '「候補の数」を 6 にする' }],
    draw: inked((p) => { const b = at4(p), y = 440, ok = b.hit === b.k, res = T2('見る所', 'いま', [['見つけた', `${b.k} 件中 ${b.hit}`], ['比べた', `${b.r.n}`], ['再現率', `${pct(b.all)}%`]], { hl: 0, ...(ok ? { good: [[0, 1]] } : { bad: [[0, 1]] }) });
      const nt = note(20, 40, 560, `質問 ${b.q.n}：${b.q.w}`, [`近い順：${DOCS[b.f[0]].d}${b.k > 1 ? ' ほか' : ''}`, `8 問の再現率：${pct(b.all)}%（${b.all.of} 中 ${b.all.hit}）`], ok ? G : R) + note(600, 40, 380, ok ? '見落とし無し' : '取りこぼし', labWhy(p), ok ? G : R);
      return b.near ? lk(212, 240, 464) + lk(480, 490, 464) + lk(728, 745, 464) + thing('job', 116, y, .76, { ...QCUT[b.q.n - 1], term: 'text' }) + thing('up', 356, y, .82, { line: true, q: b.q.p, path: b.r.path, cmp: b.r.u, term: 'upf' }) + thing('net', 604, y, .82, { ...netOf(b.q, b.r, b.k), term: 'lowf' }) + thing('res', 858, y, .76, res) + namer('job', 116, 550, '質問の文') + namer('up', 356, 550, UF) + namer('net', 604, 550, LF) + namer('res', 858, 550, '測った結果') + nt
        : lk(290, 360, 464) + lk(640, 700, 464) + thing('job', 180, y, .84, { ...QCUT[b.q.n - 1], term: 'text' }) + thing('net', 500, y, .98, { q: b.q.p, cmp: ALL, hit: b.f }) + thing('res', 820, y, .84, res) + namer('job', 180, 550, '質問の文') + namer('net', 500, 550, MP) + namer('res', 820, 550, '測った結果') + nt; }) };

  // ---- やってみる：全件比較を物差しに、HNSW の取りこぼしを測り、候補の数を決める（この頁の中だけの模擬）。最後に、提案の紙が残る ----
  const GOAL = 95, sums = (e) => { const a = sum8(e); return { ...a, p: pct(a), t: `再現率 ${pct(a)}%（${a.of} 件中 ${a.hit} 件）、比べた資料は平均 ${a.avg.toFixed(1)}` }; };
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '情報システムの課長', req: '問い合わせの記録が増え、全件比較では待たされるようになった。HNSW に替えたいが、見落としが心配だ。再現率 95% 以上で、比べる数が一番少ない設定を選び、会議に出す提案を 1 枚にして。',
    cards: ['full 2', 'hnsw 2 3', 'why 2 モデル', 'why 2 近道', 'hnsw 2 6', 'test 3', 'test 6', 'test 12', 'pick 3', 'pick 6', 'pick 12', 'list', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '何回比べるかを予想してから、2 番の質問を全件比較で探す（full 2）', ok: (s) => !!s.f.full }, { t: '同じ 3 件が出るかを予想してから、HNSW で探す（hnsw 2 3）', ok: (s) => !!s.f.near }, { t: '見つからなかったわけを予想してから、確かめる（why 2 わけ）', ok: (s) => !!s.f.why }, { t: '候補を増やすと再現率がどう変わるかを予想してから、8 問で測る（test 3、test 6、test 12）', ok: (s) => !!(s.f.t3 && s.f.t6 && s.f.t12) }, { t: '95% 以上で一番軽い設定を予想してから、決めて、提案を紙にする（pick、sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物の検索にはつながない。まず full 2', k: 'd' }], hist: [], f: {}, q: 0, e: 0 }),
    metrics: (s) => ({ say: '2 つの探し方', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.f.pick ? '決めた' : s.f.t3 || s.f.t6 || s.f.t12 ? '測った' : s.f.why ? 'わけ' : s.f.near ? '近道' : s.f.full ? '全件' : '探す前') : '探す前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、,]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const todo = () => (!f.full ? 'full 2 で、全件比較の 3 件を出す' : !f.near ? 'hnsw 2 3 で、近道でも探す' : !f.why ? 'why 2 で、わけを選ぶ（モデル・近道）' : !f.t3 ? 'test 3 で、候補 3 を 8 問で測る' : !f.t6 ? 'test 6 で、候補 6 を測る' : !f.t12 ? 'test 12 で、候補 12 を測る' : !f.pick ? 'pick で、候補の数を決める（3・6・12）' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      const ask = (n) => QS[Number(n) - 1], noQ = () => next(o('質問の番号は 1〜8。list で一覧が出る', 'e'));
      if (c === 'list') return next(...QS.map((q) => o(`${q.n}. ${q.w}`)), step());
      m = /^full (\d+)$/.exec(c);
      if (m) { const q = ask(m[1]); if (!q) return noQ(); if (q.n === 2) f.full = true; s.q = q.n; s.e = 0;
        return next(o(`全件比較で探した：${q.w}`, 'h'), ...full(q, 3).map((i, j) => o(`${j + 1}. ${DOCS[i].d}`)), o(`比べた資料：${ALL.length}（全部）`), step()); }
      if (/^full/.test(c)) return next(o('例：full 2', 'd'));
      m = /^hnsw (\d+) (3|6|12)$/.exec(c);
      if (m) { const q = ask(m[1]); if (!q) return noQ(); if (!f.full) return early(); const e = Number(m[2]), r = hnsw(q, 3, e), h = hits(q, 3, e); if (q.n === 2 && e === 3) f.near = true; s.q = q.n; s.e = e;
        return next(o(`HNSW で探した（候補の数 ${e}）：${q.w}`, 'h'), ...r.top.map((i, j) => o(`${j + 1}. ${DOCS[i].d}${full(q, 3).includes(i) ? '' : '（全件比較の 3 件に無い）'}`, full(q, 3).includes(i) ? undefined : 'e')), o(`比べた資料：${r.n}　全件比較の 3 件のうち、見つけたのは ${h} 件`), step()); }
      if (/^hnsw/.test(c)) return next(o('例：hnsw 2 3（2 番の質問を、候補の数 3 で探す）。候補の数は 3・6・12', 'd'));
      m = /^why (\d+) (モデル|近道)$/.exec(c);
      if (m) { if (!f.near) return early(); if (m[1] !== '2') return next(o('わけを調べるのは 2 番。例：why 2 近道', 'e'));
        if (m[2] === 'モデル') return wrong('埋め込みモデルのせいではない', '全件比較では、同じ並びから、要る資料が出た。並びは合っている', '全件比較では出て、HNSW で出ない時のわけを選ぶ');
        f.why = true; return next(o('正しい：近道の取りこぼし', 'h'), o('理由：全件比較では出た。HNSW は「異音がした時」の所で止まり、全件比較の 3 件とつながる所まで行けなかった'), step()); }
      if (/^why/.test(c)) return next(o('例：why 2 近道。わけは モデル・近道 のどちらか', 'd'));
      m = /^test (3|6|12)$/.exec(c);
      if (m) { if (!f.why) return early(); const e = Number(m[1]), a = sums(e); f[`t${e}`] = true; s.q = 2; s.e = e;
        const ng = QS.filter((q) => hits(q, 3, e) < 3);
        return next(o(`候補の数 ${e} で、8 問を全件比較と比べた`, 'h'), o(a.t), ...ng.map((q) => o(`取りこぼし ${q.n}. ${q.w}：${3 - hits(q, 3, e)} 件`, 'e')), o(a.p >= GOAL ? `目標の ${GOAL}% 以上` : `目標の ${GOAL}% に届かない`, a.p >= GOAL ? undefined : 'e'), step()); }
      if (/^test/.test(c)) return next(o('例：test 6。候補の数は 3・6・12', 'd'));
      m = /^pick (3|6|12)$/.exec(c);
      if (m) { if (!(f.t3 && f.t6 && f.t12)) return early(); const e = Number(m[1]);
        if (e === 3) return wrong('候補 3 では、目標に届かない', sums(3).t, '95% 以上の中から選び直す');
        if (e === 12) return wrong('候補 12 でも目標は満たすが、一番軽くはない', `候補 6 は ${sums(6).t}。候補 12 は平均 ${sums(12).avg.toFixed(1)} と、多く比べる`, '95% 以上で、比べる数が一番少ない物を選ぶ');
        f.pick = e; s.e = e; s.q = 2; return next(o('正しい：候補の数は 6 に決める', 'h'), o(`理由：${sums(6).t}。目標の ${GOAL}% 以上で、一番少ない`), step()); }
      if (/^pick/.test(c)) return next(o('例：pick 6。候補の数は 3・6・12', 'd'));
      if (c === 'sheet') { if (!f.pick) return early(); f.sheet = true;
        return next(o('探し方を替える提案（会議に出す形）', 'h'), o('結論：問い合わせの記録の検索を、全件比較から HNSW に替えます。候補の数は 6 です'), o('1. 替えるわけ', 'h'), o('記録が増え、全件比較では待たされるようになった'), o('2. 測り方', 'h'), o('同じ 8 問を、全件比較と HNSW で探し、上位 3 件の重なりを数えた'), o('3. 測った数', 'h'), ...EFS.map((e) => o(`候補 ${e}：${sums(e).t}`)), o('全件比較：再現率 100%、比べた資料は 30'), o('4. 残る心配', 'h'), o('24 件のうち 1 件を見落とす。見つからない時は、全件比較で確かめる'), o('5. 続ける事', 'h'), o('資料が増えた時と、モデルを替えた時に、同じ質問で測り直す。一番混む時の待ち時間も測る'), o('6. 次にする事', 'h'), o('社員が本当に打った質問をもっと集め、上位 k 件の k も決める'), o('# 30 の資料・8 問・数は例。自社で測った数に替える', 'd'), o('結果：近道を使ってよいわけを、数で言える', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, q: 0, e: 0 }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('full 番号（全件比較）／ hnsw 番号 候補の数 ／ why 2 わけ ／ test 候補の数（8 問で測る）／ pick 候補の数 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは full・hnsw・why・test・pick・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f, q = s.q ? QS[s.q - 1] : null, r = q && s.e ? hnsw(q, 3, s.e) : null, cell = (e) => (f[`t${e}`] ? `${sums(e).p}%` : '？');
      return thing('up', 136, 400, .84, { line: true, term: 'upf', ...(q ? { q: q.p } : {}), ...(r ? { path: r.path, cmp: r.u } : {}) }) + thing('net', 400, 400, .84, { line: true, term: 'lowf', ...(r ? netOf(q, r, 3) : q ? { q: q.p, cmp: ALL, hit: full(q, 3), line: false } : {}) }) + thing('res', 665, 400, .84, T2('候補', '再現率', EFS.map((e) => [`${e}`, cell(e)]), { hl: f.pick ? 1 : -1, good: f.pick ? [[1, 1]] : [], bad: f.t3 ? [[0, 1]] : [] })) +
        namer('up', 136, 482, UF) + namer('net', 400, 482, r || !q ? LF : MP) + namer('res', 665, 482, '8 問で測った') +
        note(24, 40, 772, q ? `質問 ${q.n}：${q.w}` : '全件比較と HNSW', [q ? (r ? `HNSW（候補 ${s.e}）：3 件中 ${hits(q, 3, s.e)} 件を見つけ、${r.n} と比べた` : '全件比較：3 件中 3 件を見つけ、30 と比べた') : 'まだ、探していない'], q ? (r && hits(q, 3, s.e) < 3 ? R : U) : C.gray) +
        note(20, 506, 780, '決めた事', [`わけ：${f.why ? '取りこぼし' : '？'}　　目標：再現率 ${GOAL}% 以上　　候補の数：${f.pick || '？'}`], f.sheet ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: 'HNSW が、質問に近い資料を見つける順に並べる', items: ['上の階の入口から始める', '長い線をたどり、質問に近い資料へ移る', 'もっと近い物が無くなったら、下の階へ降りる', '近所の資料を調べ、上位 k 件を出す'], shuffled: ['もっと近い物が無くなったら、下の階へ降りる', '上の階の入口から始める', '近所の資料を調べ、上位 k 件を出す', '長い線をたどり、質問に近い資料へ移る'], why: '上の階で大きく近づき、同じ資料のまま下の階へ降りて、細かく集める。' },
    { k: 'pick', q: '「ベクトル検索」の説明で、正しい物は？', opts: ['同じ字を含む資料を探す事', '質問に意味が近い資料を、数の並びの近さで探す事', '質問の答えの文を、作る事'], ans: 1, why: 'ベクトルは、数の並びの事。字が違っても、意味が近ければ見つかる。答えの文を作るのは、後の LLM。' },
    { k: 'pick', q: '「お盆は休める？」で「夏季休業の知らせ」が見つかるわけは？', opts: ['題に「お盆」の字があるから', '一番新しい資料だから', '意味が近く、地図の上でも近い所にあるから'], ans: 2, why: '題に「お盆」の字は無い。埋め込みモデルが、意味の近い文を、近い並びにしている。' },
    { k: 'pick', q: '「上位 k 件」の k を、1 から 3 に増やすと、起きやすい事は？', opts: ['要る資料がそろいやすくなるが、要らない物も混ざる', '全件比較で比べる資料の数が、3 倍になる', '出てくる資料が、全部正しくなる'], ans: 0, why: 'k は取り出す件数で、比べる資料の数は変わらない。大きいほど良いのではなく、要る資料がそろう一番小さい数を選ぶ。' },
    { k: 'pick', q: '「全件比較」で、正確だと言えるのは？', opts: ['LLM が作る答えの文', '質問に近い資料の、順', '資料に書かれた中身'], ans: 1, why: '全部と比べるので、近い順は正確。埋め込みモデルが合う資料を近くに置けていなければ、前に出てこない。' },
    { k: 'pick', q: '1 つの並びは 768 個の数。1 万の並びと全件比較する時の、掛け算の数は？', opts: ['768 万回', '1 万回', '7 億 6,800 万回'], ans: 0, why: '768 × 1 万 ＝ 768 万。並びが 100 万に増えると、100 倍の 7 億 6,800 万回になる。' },
    { k: 'pick', q: '「HNSW」で、上の階があるわけは？', opts: ['大事な資料だけを、守るため', '古い資料を、しまうため', '長い線で、少ない歩数で質問の近くへ行くため'], ans: 2, why: '上の階は資料が少なく、線が長い。下の階には全部の資料があり、短い線で細かく探す。' },
    { k: 'pick', q: '「取りこぼし」の例は？', opts: ['全件比較でも HNSW でも、合う資料が前に出てこない', '全件比較なら上位に出る資料が、HNSW では出てこない', '資料を、しまい忘れていた'], ans: 1, why: '全件比較でも前に出ない時は、埋め込みモデルの外れ。直す所が違うので、分けて考える。' },
    { k: 'pick', q: 'HNSW に近い 20 件を頼んだら、全件比較の 20 件と同じ物は 19 件だった。再現率は？', opts: ['95%', '19%', '105%'], ans: 0, why: '見つけた数 ÷ 全件比較で出る数 ＝ 19 ÷ 20 ＝ 95%。' },
    { k: 'pick', q: 'HNSW の取りこぼしを減らすのに、まず試す事は？', opts: ['上位 k 件の k を、1 にする', '資料を、半分に減らす', '候補の数を、増やす'], ans: 2, why: '候補が多いと、少し遠い資料からの道も調べる。作り直さずに、質問のたびに変えられる。その分、比べる数は増える。' },
    { k: 'pick', q: '候補 3 で 83%、6 で 96%、12 で 100%。目標は再現率 95% 以上。選ぶのは？', opts: ['3。比べる数が一番少ない', '6。目標を満たす中で、比べる数が一番少ない', '12。再現率が一番高い'], ans: 1, why: '目標を先に決め、それを満たす一番軽い設定を選ぶ。' },
    { k: 'pick', q: '社内の決まりは 1 万の並びで、質問は 1 日 100 件。はじめに選ぶ探し方は？', opts: ['全件比較。見落としが無く、手間も少ない', 'HNSW。ベクトル検索では、いつも HNSW を使う', 'どちらも使わず、人が探す'], ans: 0, why: 'HNSW は、道を作り、取りこぼしを測り続ける手間がかかる。全件比較で間に合えば、要らない。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「検索を HNSW に替える」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['問い合わせの記録の検索を、全件比較から HNSW に替えましょう', 'なぜなら、記録が増え、全部と比べる今のやり方では、待たされるからです', '例えば、8 問で測ると、比べる数は 30 から平均 14.5 に減り、全件比較で出る資料の 96% が、同じように出ました', 'だから HNSW に替え、見落としは、全件比較と比べて測り続けます'], shuffled: ['例えば、8 問で測ると、比べる数は 30 から平均 14.5 に減り、全件比較で出る資料の 96% が、同じように出ました', 'だから HNSW に替え、見落としは、全件比較と比べて測り続けます', '問い合わせの記録の検索を、全件比較から HNSW に替えましょう', 'なぜなら、記録が増え、全部と比べる今のやり方では、待たされるからです'], why: '結論を先に言い、わけ、測った数、続ける事と並べる。数は、自社で測った物に替える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「見落とすかもしれない物を、使ってよいのか」。一番よい答えは？', opts: ['見落としは起きないので、心配いりません', '見落としが怖いので、検索をやめます', '見つける割合の目標を決めて測り、外せない調べ物は全件比較で確かめます'], ans: 2, why: '近道の見落としは、起きうる物。割合を測り、外せない仕事には全件比較を残す。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「最初から HNSW にしないのは、なぜ」。一番よい答えは？', opts: ['数が少ないうちは、全件比較で間に合い、見落としも、測り続ける手間も無いからです', 'HNSW は、古い方法だからです', 'HNSW は、料金が必ず高いからです'], ans: 0, why: '待ち時間が目標を超えたら替える。その時も、全件比較が答え合わせの物差しになる。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「あるはずの資料が出てこない。どこが悪いのか」。一番よい答えは？', opts: ['質問の打ち方が、悪いです', '同じ質問を全件比較で探します。出れば近道の取りこぼし、出なければ埋め込みモデルか資料の分け方です', 'LLM を、新しい物に替えれば直ります'], ans: 1, why: '全件比較で探すと、直す所が分かる。取りこぼしなら、候補の数を増やす。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 地図の様子, その名前, 右の表]
  const QQ = q2('？');
  const yes = (h1, h2, x, w, a, bad, o = {}) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [], ...o });
  const on1 = (n, e, a) => { const q = QS[n - 1]; return a ? netOf(q, hnsw(q, 3, e), 3) : { line: true, q: q.p }; };
  const Q_FIG = [(a) => [5, QCUT[3], QT, on1(4, 3, a), LF, one('最後は', [a ? '3 件を出す' : '？'])], (a) => [1, QCUT[0], QT, { q: QS[0].p, hit: a ? full(QS[0], 1) : [] }, MP, yes('探す物', '頼る物', a ? '意味' : '？', '並びの近さ', a)],
    (a) => [1, QCUT[0], QT, { q: QS[0].p, hit: a ? full(QS[0], 1) : [] }, MP, yes('題の字', '近い物', a ? '無い' : '？', '意味', a)], (a) => [2, QCUT[1], QT, { q: QS[1].p, hit: full(QS[1], a ? 3 : 1) }, MP, yes('k', '要る 2 つ', '3', 'そろう', a)],
    (a) => [3, q2('全件比較', ''), TH, { q: QS[3].p, cmp: ALL }, MP, yes('見る所', '正確？', a ? '近い順' : '？', '正確', a)], (a) => [3, q2('1 万の', '並び'), '仕事', { cmp: ALL }, MP, yes('1 つの並び', '掛け算', '768 個', '768 万回', a)],
    (a) => [4, q2('上の階は、', '何のため？'), TH, { line: true }, UF, yes('上の階', '役', a ? '長い線' : '？', '近くへ行く', a)], (a) => [6, QCUT[1], QT, on1(2, 3, a), LF, yes('探し方', '出る？', 'HNSW', '出ない', a, true)],
    (a) => [6, q2('20 件中', '19 件'), TH, {}, MP, yes('見つけた', '再現率', '19 ÷ 20', '95%', a)], (a) => [7, QCUT[1], QT, a ? on1(2, 6, true) : on1(2, 3, true), LF, yes('する事', '変化', a ? '候補を増やす' : '？', '減る', a)],
    (a) => [7, q2('目標は', '95% 以上'), TH, {}, MP, yes('候補', '決めた', a ? '6' : '？', '一番軽い', a)], (a) => [8, q2('1 万の並び', '1 日 100 件'), '仕事', { cmp: a ? ALL : [] }, MP, yes('並び', '探し方', '1 万', '全件比較', a)],
    () => [8, q2('記録の', '検索'), '仕事', { line: true }, LF, T2('探し方', '比べた', [['全件比較', '30'], ['HNSW', '14.5']])], () => [6, q2('見落とす', 'かも？'), TH, on1(2, 3, true), LF, one('答え方は', ['？'])],
    () => [8, q2('なぜ、', '全件から？'), TH, { cmp: ALL }, MP, one('答え方は', ['？'])], () => [6, q2('資料が、', '出てこない'), TH, {}, MP, one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans);
    return thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing(mn === UF ? 'up' : 'net', 500, 410, .98, { ...m, term: termOf('net', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer(mn === UF ? 'up' : 'net', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '意味で探す', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    vs: { t: 'ベクトル検索', m: ['ベクトル検索'], d: '質問を数の並びに直し、それに近い並びを持つ資料を探す事。' },
    topk: { t: '上位 k 件', m: ['上位 k 件'], d: '質問に近い順に並べ、前から k 件だけ取り出した資料。k は、人が決める件数。' },
    flat: { t: '全件比較', m: ['全件比較'], d: '質問を、全部の資料と 1 つずつ比べる探し方。近い順が正確に出る。' },
    hnsw: { t: 'HNSW', m: ['HNSW'], d: '近い資料どうしを線でつないでおき、質問に近い方へたどる、近道の探し方。' },
    missd: { t: '取りこぼし', m: ['取りこぼし'], d: '全件比較なら上位に出る資料を、近道の探し方が見落とす事。' },
    ef: { t: '候補の数', m: ['候補の数'], d: '下の階で探す間、手元に残しておく、近い資料の数。' },
    recall: { t: '再現率', m: ['再現率'], d: '全件比較で出る物のうち、近道でも見つけられた割合。' },
    ann: { t: '近似最近傍探索（ANN）', m: ['近似最近傍探索'], d: '少しの見落としを許して、近い物を速く探す方法の、まとめた呼び名。' },
    vec: { t: '数の並び（ベクトル）', m: ['数の並び', 'ベクトル'], d: 'いくつかの数を、決まった順に置いた物。' },
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文の意味を、数の並びに直した物。意味が近い文は、近い並びになる。' },
    model: { t: '埋め込みモデル', m: ['埋め込みモデル'], d: '文を渡すと、意味を表す数の並びを返すモデル。答えの文は作らない。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    rag: { t: 'RAG', m: ['RAG'], d: '先に資料を探し、それを読ませて LLM に答えさせる仕組み。' },
    rer: { t: 'リランカー', m: ['リランカー'], d: '見つけた資料を、質問に合う順に並べ直すモデル。' },
    byte: { t: 'バイト', m: ['バイト'], d: 'しまう量の、小さい単位。半角の英字 1 つが、ちょうど入る量。' },
    mem: { t: 'メモリ', m: ['メモリ'], d: 'コンピュータが、仕事中の物をすぐ使えるように置いておく所。' },
    map: { t: '資料の地図', m: [], d: '30 の資料を、意味が近いほど近くに置いた板。点は 1 つの資料、黄色いピンは質問。' },
    upf: { t: '上の階', m: ['上の階'], d: '一部の資料だけを、長い線でつないだ階。質問の近くまで、少ない歩数で行く。' },
    lowf: { t: '下の階', m: ['下の階'], d: '全部の資料を、短い線でつないだ階。ここで、近い資料を細かく集める。' },
    title: { t: '資料の題', m: [], d: '資料の名前。字で探す時は、この字の中に、打った言葉があるかを見る。' },
    text: { t: '質問の文', m: [], d: '社員が打った質問。数の並びに直してから、地図に置く。' },
    set8: { t: '測る質問', m: [], d: '取りこぼしを測るために決めた、8 つの質問。' },
    ask: { t: '調べる物', m: [], d: 'その場面で、比べたり、渡したりする物。' },
    person: { t: '決める人', m: [], d: '待ち時間と再現率を見て、探し方を決める人。' },
    work: { t: '仕事', m: [], d: '検索を使う仕事や、その資料の量。' },
    cmp: { t: '比べ方', m: [], d: '2 つの探し方を、どう測って比べるか。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。近い順、比べた数、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で、調べている質問や階。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る質問・資料・数の並び。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-118', tab: '意味で探す', color: C.orange,
    kick: 'AI・機械学習 ・ 第 119 回 ／ 全 251 回', title: '意味で探す（ベクトル検索）',
    goal: '全件比較と近道を同じ質問で測り比べ、選んだわけを数で提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['質問・資料', C.blue], ['比べた・通った道', C.orange], ['出てきた・正しい', C.green], ['人が決める事', C.teal], ['見落とし・注意', C.red], ['質問の場所', C.yellow]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { DOCS, QS, NEED, ALL, UPF, EU, EL, full, hnsw, hits, sum8, pct, mul, labWhy, NM, termOf, TERM_OF }, // 頁の中の計算（ai-118.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'ベクトル検索は、全件比較で始め、待ち時間が目標を超えたら HNSW に替える。取りこぼしは、全件比較と比べて測り続ける' });
})();
