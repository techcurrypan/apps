// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-121：資料を分ける（チャンク）（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：かけらの長さ・重なり・見出し・親の文書の公式の案内と報告。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-120.js・ai-119.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-121.test.ts が確かめる） ----
  // 規程：[見出し, [文, 文]]。金額も決まりも、説明のために作った例
  const SEC = [
    ['日当', ['国内の日当は 1 日 3,000 円です。', '半日の時は、半分の 1,500 円です。']],
    ['宿泊', ['宿は 1 泊 12,000 円までです。', '超える時は、先に課長の許しが要ります。']],
    ['電車', ['電車は普通の席を使います。', '片道 3 時間を超える時だけ、指定の席を使えます。']],
    ['飛行機', ['飛行機は、片道 4 時間を超える時に使えます。', '予約は総務がします。']],
    ['タクシー', ['タクシーは、終電の後だけ使えます。', '領収書の裏に、わけを書きます。']],
    ['車', ['自分の車は使えません。', '会社の車は、前の日までに予約します。']],
    ['領収書', ['領収書は、帰ってから 5 日以内に出します。', '3,000 円より安い物は、要りません。']],
    ['前払い', ['費用は、先に受け取れます。', '出発の 7 日前までに、総務へ頼みます。']],
    ['取り消し', ['取り消しの料金は、会社が払います。', 'ただし、自分の都合の時は、自分で払います。']],
    ['報告', ['報告書は、帰ってから 3 日以内に出します。', '日帰りの時は、口で伝えるだけでよいです。']],
    ['有休', ['有休は、3 日前までに頼みます。', '急な病気の時は、後からでもよいです。']],
    ['在宅', ['在宅は、週に 2 日まで選べます。', '朝と夕方に、課長へ報告します。']],
    ['残業', ['残業は、先に課長の許しが要ります。', '夜 10 時を超える時は、総務にも伝えます。']],
    ['備品', ['備品は、総務が買います。', '急ぐ時は自分で買い、領収書を出します。']],
    ['会議室', ['会議室は、2 週間前から予約できます。', '使わない時は、前の日までに取り消します。']],
    ['来客', ['来客は、前の日までに受付へ伝えます。', '車で来る時は、番号も伝えます。']]
  ];
  // 質問：[文, 答えのある節の番号, 答えの字]
  const QS = [
    ['日当は、半日だといくら？', 0, '半分の 1,500 円'], ['宿が 12,000 円を超える時は？', 1, '先に課長の許し'], ['電車で指定の席を使えるのは？', 2, '片道 3 時間を超える時だけ'],
    ['飛行機の予約は、だれがする？', 3, '予約は総務'], ['タクシーの領収書に書く事は？', 4, '裏に、わけを'], ['会社の車の予約は、いつまで？', 5, '前の日まで'],
    ['安い物の領収書は要る？', 6, '3,000 円より安い物は、要りません'], ['費用を先に受け取るには、いつ頼む？', 7, '7 日前まで'], ['自分の都合で取り消した時の料金は？', 8, '自分で払います'], ['日帰りの時の報告は？', 9, '口で伝えるだけ']
  ];
  const DOC = SEC.map(([, b]) => b.join('')).join(''), LEN = DOC.length;
  const POS = SEC.map((x, i) => SEC.slice(0, i).reduce((n, [, b]) => n + b.join('').length, 0)); // 節の始まりの字の番号
  const APOS = QS.map(([, n, a]) => DOC.indexOf(a, POS[n]) + a.length / 2); // 答えのある所
  // 近さ：2 字ずつのつながりが、質問とかけらでどれだけ重なるか（0〜1。本物は、埋め込みの数の並びで比べる）
  const bi = (s) => { const t = s.replace(/[\s、。？「」]/g, ''), m = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const near = (a, b) => { let d = 0, x = 0, y = 0; for (const [g, n] of a) { x += n * n; d += n * (b.get(g) || 0); } for (const n of b.values()) y += n * n; return x && y ? d / Math.sqrt(x * y) : 0; };
  // 分け方。s：探す文、g：LLM に渡す文、a〜b：資料の中の場所
  const cut = (L, o = 0) => { const r = []; for (let i = 0; i < LEN; i += L - o) { const s = DOC.slice(i, i + L); r.push({ s, g: s, a: i, b: Math.min(LEN, i + L) }); if (i + L >= LEN) break; } return r; };
  const byHead = () => SEC.map(([h, b], i) => { const s = `${h}：${b.join('')}`; return { s, g: s, a: POS[i], b: POS[i] + b.join('').length }; });
  const byOne = (parent) => SEC.flatMap(([h, b], i) => b.map((x, j) => ({ s: x, g: parent ? `${h}：${b.join('')}` : x, a: POS[i] + (j ? b[0].length : 0), b: POS[i] + (j ? b[0].length : 0) + x.length })));
  // 1 番近いかけらを 1 つ渡し、答えの字が全部入っていれば「当たり」
  const rank = (C, q) => C.map((c, i) => ({ ...c, i, n: near(bi(q), bi(c.s)) })).sort((x, y) => y.n - x.n || x.i - y.i);
  const test = (C) => { const r = QS.map(([q, , a]) => { const t = rank(C, q)[0]; return { q, t, ok: t.g.includes(a) }; }), avg = (f) => r.reduce((m, x) => m + f(x), 0) / r.length; return { C, r, n: C.length, hit: r.filter((x) => x.ok).length, len: Math.round(avg((x) => x.t.g.length)), near: avg((x) => x.t.n) }; };
  const RUN = { c20: test(cut(20)), c60: test(cut(60)), c200: test(cut(200)), l6: test(cut(60, 6)), l15: test(cut(60, 15)), l20: test(cut(60, 20)), hd: test(byHead()), one: test(byOne(false)), par: test(byOne(true)) };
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
  // 道具の箱：分ける道具は、はさみ。探す道具（o.term が seek）は、虫めがね。o.rows＝正面の字、o.lit：動いている（灯りが黄）、o.warn：注意（赤）
  function drawMach(ob, o = {}) { const { x, y, s } = ob, W = 210, D = 70, L = localProj(x, y, s); BS = s; const rows = o.rows || [['取り込む'], ['道具']];
    return base(ob, W + 24, D + 50, o) + rprism(rrectPts(-W / 2 - 4, -D / 2 - 4, W + 8, D + 8, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-W / 2, -D / 2, W, D, 12), 8, 88, ob.c, { topPct: 24, shadow: false }, L) +
      rprism(rrectPts(-62, -7, 124, 14, 4), 96, 2, INKC, { topPct: 0, shadow: false }, L) + (o.term === 'seek' ? onFront(L, -52, 0, 146, s, `<path d="M60 31L75 45" stroke="#fffdf8" stroke-width="13" stroke-linecap="round"/><circle cx="47" cy="20" r="21" fill="#fffdf8"/><path d="M60 31L75 45" stroke="${INKC}" stroke-width="8" stroke-linecap="round"/><circle cx="47" cy="20" r="17" fill="#dcebfb" stroke="${INKC}" stroke-width="4"/><path d="M37 19a10 10 0 0 1 8-8" fill="none" stroke="#fffdf8" stroke-width="3.4" stroke-linecap="round"/>`) : onFront(L, -52, 0, 146, s, `<g fill="none" stroke-linecap="round"><path d="M42 33L64 5M58 33L36 5" stroke="#fffdf8" stroke-width="13"/><circle cx="38" cy="38" r="8" stroke="#fffdf8" stroke-width="11"/><circle cx="62" cy="38" r="8" stroke="#fffdf8" stroke-width="11"/><path d="M42 33L64 5M58 33L36 5" stroke="${INKC}" stroke-width="6"/><circle cx="38" cy="38" r="8" stroke="#2f6fe0" stroke-width="5"/><circle cx="62" cy="38" r="8" stroke="#2f6fe0" stroke-width="5"/></g>`)) +
      onFront(L, -W / 2, D / 2, 96, s, `<rect x="12" y="10" width="${W - 50}" height="68" rx="8" fill="#fffdf8" ${SK}/>` + rows.map((r, i) => tx(12 + (W - 50) / 2, (rows.length > 1 ? 38 : 52) + i * 27, r[0], { a: 'middle', z: 21 })).join('') + `<circle cx="${W - 19}" cy="26" r="8" fill="${o.warn ? '#e0604c' : o.lit ? C.yellow : '#fffdf8'}" ${SK}/><path d="M${W - 27} 50h16M${W - 27} 60h16" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`); }
  // 資料の帯：規程の 575 字を、端から 3 段に並べた図。色の替わる所が切れ目、濃い所が重なり。点は、10 問の答えがある所（緑＝当たり、赤＝外れ）
  const PER = 192, BW = 1.1;
  const strip = (a, b, f) => [0, 1, 2].map((r) => { const s = Math.max(a, r * PER), e = Math.min(b, (r + 1) * PER); return s < e ? f(12 + (s - r * PER) * BW, 42 + r * 32, (e - s) * BW) : ''; }).join('');
  const band = (title, run, o = {}) => ({ pic: () => tx(118, 28, title, { a: 'middle', z: 20 }) + `<path d="M12 35H224" stroke="${INKC}" stroke-width="1.3"/>` +
    run.C.slice(0, o.n ?? run.C.length).map((c, i) => strip(c.a, c.b, (x, y, w) => `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="25" fill="${i % 2 ? '#f3c998' : '#a9c8f5'}" stroke="${INKC}" stroke-width="1.1"/>`)).join('') +
    run.C.slice(1, o.n ?? run.C.length).map((c, i) => (run.C[i].b > c.a ? strip(c.a, run.C[i].b, (x, y, w) => `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="25" fill="#5f9e8f" stroke="${INKC}" stroke-width="1.1"/>`) : '')).join('') +
    (o.mk || []).map((i) => strip(APOS[i], APOS[i] + 1, (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y + 12.5}" r="6.5" fill="${run.r[i].ok ? '#1f9d57' : '#e0604c'}" stroke="#fffdf8" stroke-width="2"/>`)).join('') });
  const ALL = QS.map((x, i) => i), WHOLE = { C: [{ a: 0, b: LEN }], r: QS.map(() => ({ ok: true })) };
  const DRAW = { man: drawMan, db: drawMach, doc: (ob, o) => face(drawDoc)(ob, o), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問の文: 'text', 考える所: 'q', 資料の帯: 'band', 資料の形: 'kind', 分ける道具: 'cutm', 探す道具: 'seek', かけらの例: 'chunk' };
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
  const QT = '質問の文', TH = '考える所', BD = '資料の帯', KD = '資料の形', MC = '分ける道具', MS = '探す道具';
  const N_CH = names(M3([BD, MC, '分けた数'], [TH, MS, '見る単位'], [BD, MS, '渡す字'], [BD, MC, 'かけらの数'], [QT, MS, '出たかけら'], [TH, MC, 'これから']));
  const N_SH = names(M3([TH, MC, '離れる物'], [TH, MS, '言葉の場所'], [BD, MS, '測った結果'], [QT, MS, '出たかけら'], ['かけらの例', MS, '読んだ人'], [TH, MC, '決める線']));
  const N_LG = names(M3([TH, MC, '起きる事'], [TH, MS, '近さの平均'], [BD, MS, '測った結果'], [QT, MS, '外れた 1 問'], [QT, MS, '渡す字'], [TH, MS, '並べて見る']));
  const N_LP = names(M3([BD, MC, '両方に入る文'], [TH, MC, '切れ目の文'], [BD, MS, '重なり 無し'], [BD, MS, '重なり 15 字'], [BD, MS, '重なり 20 字'], [TH, MC, 'はじめの値']));
  const N_HD = names(M3([BD, MC, '切る所'], [TH, MC, '切れ目の違い'], [BD, MS, '測った結果'], [QT, MS, '出たかけら'], [KD, MC, '分ける順'], [TH, MC, '使う分け方']));
  const N_PR = names(M3([TH, MS, '探す物と渡す物'], [TH, MS, '合う長さ'], [BD, MS, '1 文を渡す'], [BD, MS, '親を渡す'], [QT, MS, '子と親の数'], [TH, MC, '残す札']));
  const N_WY = names(M3([TH, MC, '見る所'], [TH, MC, '形と切れ目'], [KD, MC, '規程の分け方'], [KD, MC, '会議の分け方'], [KD, MC, '問答の分け方'], [TH, MC, '残す物']));
  const N_HT = names(M3([TH, MS, '当たりの決め方'], [TH, MS, '変わる元'], [QT, MS, '長さの比べ'], [QT, MS, '分け方の比べ'], [TH, MS, '選ぶ 2 つの数'], [TH, MS, '測る時']));
  // 図の中の動き：i 番目の動きの、始めから d ミリ秒で 0 → 1
  const go = (t, i, d = 750, a = 120) => clamp((t - B(i) - a) / d);
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k - 1e-9));
  // 1 つのステップの図：c.nm＝物の名前、c.L[i]＝左の板、c.db(i, k, g, t)＝棚の様子、c.T[i](v, k)＝結果の表
  const view = (c) => fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene();
    return chain(t, q, 6, { rows: c.rows, hop: c.hop, wait: c.wait, ab: c.ab, nm: c.nm, of: (i, k, g) => [c.L[i], c.db(i, k, g, t), c.T[i](V(k), k)] }) + cl(t, ...c.cl) + reason(t, ...c.why) + c.eg.map((e, n) => eg(t, n + 2, ...e)).join(''); });
  const LAY = Z3(['job', .84], ['db', .94], ['res', .84]);
  const oks = (k, ...a) => a.filter(([i]) => i < k); // 出た行だけに色を付ける
  // 1：チャンク
  const num = (n) => n.toLocaleString('en-US'), rt = (r) => `${r.hit} 問`, Qh = q2('宿が 12,000 円を', '超える時は？'), ANS = SEC[1][1][1].length; // 宿の質問の、答えの文の字の数
  const S_CH = { kind: 'intro', short: 'チャンク', title: 'チャンクとは：資料を分けた、1 つ 1 つのかけら', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'チャンクとは、資料を、探しやすい長さに分けたかけらの事',
    layout: LAY, metrics: { say: '分ける資料', ans: '出たかけら' },
    now: [[0, '結論：資料を、かけらに分ける', 'チャンクとは、長い資料を、探しやすい長さに分けた、1 つ 1 つのかけらの事です。'],
      [B(1), '理由：かけらごとに、比べるから', '検索は、質問とかけらを 1 つずつ比べ、合う物だけを LLM に渡します。切り方で、答えが変わります。'],
      [B(2), '具体例：分けない', `1 つの規程を丸ごと渡すと、${ANS} 字の答えのために、${LEN} 字を読ませます。資料が増えると、入り切りません。`],
      [B(3), '具体例：60 字ずつ分ける', `60 字ずつに分けると、${RUN.c60.n} 個のかけらになりました。質問に一番合う 1 個だけを渡せます。`],
      [B(4), '具体例：答えが、切れた', '宿の質問で出たかけらは「12,000 円までです」で終わりました。答えの「課長の許し」は、次のかけらです。'],
      [B(5), '結論：だから、分け方を選ぶ', 'この回の終わりには、渡したかけらに答えが入る割合（当たる割合）を比べ、分け方を会議で提案できます。']],
    paras: [p('<b>結論：</b><b>チャンク</b>とは、資料を探しやすい長さに分けた、1 つ 1 つの部分です。英語で「かたまり」の意味です。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>文を数の並びに直す埋め込みのモデルには、1 度に読める長さの上限があります。上限を超えた分は、捨てられる事があります。', B(1)),
      p('<b>具体例：</b>図の帯は、規程の文を端から 3 段に並べた物です。色の替わる所が、切れ目です。字数は空白も数えます。規程と質問は、説明のために作った例です。', B(3)),
      p('<b>結論：</b>この回では、質問に一番近いかけらを 1 つだけ渡し、答えの字が全部入っていれば「当たり」と数えます。本物の検索では、何件か渡す事が多いです。', B(5))],
    callout: ['間違えやすい所', '「分ければ分けるほど、よく見つかる」ではありません。短すぎても、長すぎても困る事が起きます。次の 2 つのステップで見ます。'],
    changes: [['+', '資料を分けるわけを、答えの切れた例で言える']],
    draw: view({ nm: N_CH, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '丸ごと', '全部', R]], 3: [[0, 1, '規程', '文', U]], 4: [[0, 1, '質問', '宿？', O]] },
      L: [band('60 字ずつ', RUN.c60), q2('何を、', '比べる？'), band('分けない', WHOLE), band('60 字ずつ', RUN.c60), Qh, q2('どう', '分ける？')],
      db: (i, k, g) => ({ rows: i === 1 ? [['かけらを'], ['比べる']] : i === 2 ? [['全部を'], ['渡す']] : i === 4 ? [['一番近い'], ['1 個']] : [['かけらに'], ['分ける']], lit: i > 1 && i < 5 && g > 0, warn: (i === 2 || i === 4) && k > 0 }),
      T: [(v, k) => T2('見る物', '数', [['資料', v(0, `${LEN} 字`)], ['かけら', v(1, `${RUN.c60.n} 個`)]], { hl: k - 1 }), (v, k) => T2('仕事', '見る物', [['検索', v(0, 'かけら')], ['LLM', v(1, '渡した物')]], { hl: k - 1 }), (v, k) => T2('字', '数', [['渡す字', v(0, `${LEN} 字`)], ['要る字', v(1, `${ANS} 字`)]], { hl: k - 1, bad: oks(k, [0, 1]) }), (v, k) => T2('数える物', '数', [['かけら', v(0, `${RUN.c60.n} 個`)], ['渡す字', v(1, '60 字')]], { hl: k - 1 }), (v, k) => one('かけらの終わり', [v(0, '宿は 1 泊'), v(1, '12,000 円まで')], { hl: k - 1 }), (v, k) => T2('変える物', '見る物', [['長さ', v(0, '当たり')], ['重なり', v(1, '当たり')]], { hl: k - 1 })],
      ab: { 1: [2, 'かけらが、単位', O], 2: [2, '読む量が、多い', R], 3: [2, '1 個だけ、渡す', G], 4: [2, '答えが、無い', R], 5: [2, '測って、選ぶ', C.teal] },
      cl: ['チャンク ＝ 資料を、探しやすい長さに分けた、1 つ 1 つのかけら', '検索は、かけらを 1 つずつ比べる', '分けるだけ では、答えは届かない'],
      why: ['検索はかけらごとに比べ、合う物だけを LLM に渡すから', '切れた答えは、LLM に届かない'],
      eg: [['分けない', [`${ANS} 字の答えに、${LEN} 字`, ['→ 読む量が、多すぎる', R]], R], ['60 字ずつ', [`${RUN.c60.n} 個に、分かれた`, '→ 1 個だけ、渡せる'], G], ['切れた', ['「12,000 円までです」', ['→ 続きが、無い', R]], R]] }) };
  // 2：短すぎるかけら
  const S_SH = { kind: 'mech', short: '短すぎ', title: '短すぎるかけら：見つかっても、答えが入っていない', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '短すぎると、質問に合う文と、答えの文が離れる',
    layout: LAY, metrics: { say: '短い分け方', ans: '当たり' },
    now: [[0, '結論：短いと、答えが離れる', 'かけらが短すぎると、質問に合う文は見つかっても、答えが別のかけらに残ります。'],
      [B(1), '理由：言葉が、となりの文にあるから', '質問の言葉がある文と、答えの言葉がある文は、となりどうしに分かれている事が多いからです。'],
      [B(2), '具体例：20 字ずつで測る', `一番近い 1 個に、答えの字が全部あれば「当たり」です。20 字ずつでは、10 問中 ${RUN.c20.hit} 問でした。赤い点が、外れです。`],
      [B(3), '具体例：宿の質問', '「宿は 1 泊 12,000 円までです」が一番近い物として出ました。答えの「課長の許し」は、次のかけらです。'],
      [B(4), '具体例：読んでも、分からない', '「超える時は、先に課長の許しが要ります」だけでは、何を超える時の話かが分かりません。'],
      [B(5), '結論：だから、1 個で読める長さに', 'かけらを 1 つだけ読んで、意味が分かるかを見ます。分からなければ、長くするか、切る所を変えます。']],
    paras: [p('<b>結論：</b>短いかけらにも、良い所があります。話が 1 つだけなので、質問との近さは高くなりやすいのです。この良さは、ステップ 6 で使います。', 0),
      p('<b>理由：</b>規程の文は、「決まり。ただし、〜の時は」と続きます。質問は例外の方を聞く事が多いので、2 つの文が離れると答えられません。', B(1)),
      p('<b>具体例：</b>2027 年 1 月に見た検索の道具の案内にも、人が前後を見ずに読んで分かるかけらなら、LLM にも分かる、という目安がありました。', B(4)),
      p('<b>結論：</b>測る前に、分けた文を 10 個ほど開いて、声に出して読みます。文の途中で始まる物が多ければ、短すぎるか、切る所が悪いかです。', B(5))],
    callout: ['間違えやすい所', '「合う文が出たから、当たり」ではありません。渡した文の中に、答えの字が入っているかを見ます。'],
    changes: [['+', '短すぎる時に起きる事を、2 つ言える']],
    draw: view({ nm: N_SH, rows: { 0: 2, 1: 2, 2: 3, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '20 字', U]], 3: [[0, 1, '質問', '宿？', O]] },
      L: [q2('短いと、', 'どうなる？'), q2('答えは、', 'どこに有る？'), band('20 字ずつ', RUN.c20, { mk: ALL }), Qh, { ...one('1 つのかけら', ['。超える時は、先に', '課長の許しが要ります']) }, q2('どこまで', '長くする？')],
      db: (i, k, g) => ({ rows: !i || i === 5 ? [['短く'], ['分ける']] : i === 1 ? [['となりの'], ['文']] : i === 4 ? [['これだけ'], ['読む']] : [['一番近い'], ['1 個']], lit: (i === 2 || i === 3) && g > 0, warn: i > 1 && i < 5 && k > 0 }),
      T: [(v, k) => T2('文', '入る所', [['質問に合う', v(0, '1 個目')], ['答え', v(1, '2 個目')]], { hl: k - 1 }), (v, k) => T2('文', 'ある言葉', [['前の文', v(0, '12,000 円')], ['次の文', v(1, '課長の許し')]], { hl: k - 1 }), (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(RUN.c20))], ['外れ', v(1, `${10 - RUN.c20.hit} 問`)], ['渡す字', v(2, '20 字')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => one('出たかけら', [v(0, '宿は 1 泊'), v(1, '12,000 円まで')], { hl: k - 1 }), (v, k) => T2('知りたい事', '分かる？', [['だれの許し', v(0, '分かる')], ['何を超える', v(1, '不明')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => T2('読んで', 'する事', [['分かる', v(0, 'そのまま')], ['不明', v(1, '長くする')]], { hl: k - 1 })],
      ab: { 1: [2, 'となりに、ある', O], 2: [2, '7 問、外れた', R], 3: [2, '答えが、無い', R], 4: [2, '話が、不明', R], 5: [2, '人が、読む', C.teal] },
      cl: ['短すぎるかけら ＝ 質問に合う文と、答えの文が、別々になる長さ', '見つかっても、答えられない', '合う文が出た ＝ 当たり ではない'],
      why: ['質問の言葉と答えの言葉は、となりの文に分かれている事が多いから', '「決まり。ただし、〜の時は」と続く'],
      eg: [['20 字ずつ', [`${RUN.c20.n} 個に、分けた`, [`→ 10 問中、${RUN.c20.hit} 問だけ`, R]], R], ['宿の質問', ['「12,000 円まで」が出た', ['→ 許しの文は、次', R]], R], ['前後が無い', ['「超える時は、先に…」', ['→ 何を超えるか、不明', R]], R]] }) };

  // 3：長すぎるかけら
  const nr = (r) => r.near.toFixed(2);
  const S_LG = { kind: 'mech', short: '長すぎ', title: '長すぎるかけら：近さが薄まり、読ませる字が増える', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '長すぎると、近さが薄まり、渡す字が増える',
    layout: LAY, metrics: { say: '長い分け方', ans: '当たりと字数' },
    now: [[0, '結論：長いと、薄まる', 'かけらが長すぎると、いくつもの話が混ざり、質問との近さが薄まります。LLM に読ませる字も増えます。'],
      [B(1), '理由：近さは、かけら全体で 1 つだから', '近さは、かけら全体で 1 つの数です。関係の無い話が増えるほど、要る 1 文の重みが小さくなります。'],
      [B(2), '具体例：200 字ずつで測る', `200 字ずつにすると ${RUN.c200.n} 個です。${RUN.c200.hit} 問が当たりました。ただ、毎回 ${RUN.c200.len} 字を渡します。`],
      [B(3), '具体例：それでも、切れる', '外れたのは車の予約です。「会社の車は、」で切れ、答えの「前の日まで」は、次のかけらでした。'],
      [B(4), '具体例：要る字は、少しだけ', `宿の質問では、渡した 200 字のうち、答えの文は ${ANS} 字でした。残りは、料金と待ち時間を増やします。`],
      [B(5), '結論：だから、2 つの数を並べる', '「長くすれば安心」ではありません。当たった問いの数と、渡す字の数を、並べて見ます。']],
    paras: [p(`<b>結論：</b>この規程は ${LEN} 字しか無いので、200 字でも正しい所が見つかりました。似た資料が何千とあると、薄まった近さでは、ほかの資料に負ける事が増えます。`, 0),
      p('<b>理由：</b>この回の近さは、質問と同じ「2 字のつながり」が、かけらにどれだけあるかを 0 から 1 で出した物です。本物は、埋め込みの数の並びで比べますが、薄まる事は同じです。', B(1)),
      p('<b>具体例：</b>LLM に長い文を渡すと、真ん中に書いた事を見落としやすい、という論文もあります（2023 年）。入り切る長さでも、少ない方が答えやすいのです。', B(4)),
      p('<b>結論：</b>2027 年 1 月に見たある公式の案内は、はじめの値に 512 トークン（英語で約 2,000 字）を勧めていました。トークンは、LLM が文を数える単位です。', B(5))],
    callout: ['間違えやすい所', '「9 問も当たったから、200 字がよい」とは言えません。同じ 10 問で、渡す字がもっと少ない分け方があるかを見ます。'],
    changes: [['+', '長すぎる時に増える物を、2 つ言える']],
    draw: view({ nm: N_LG, rows: { 0: 2, 1: 3, 2: 3, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '200 字', U]], 3: [[0, 1, '質問', '車？', O]], 4: [[0, 1, '質問', '宿？', O]] },
      L: [q2('長いと、', 'どうなる？'), q2('近さは、', '何で決まる？'), band('200 字ずつ', RUN.c200, { mk: ALL }), q2('会社の車の', '予約はいつまで？'), Qh, q2('どちらの数を', '見る？')],
      db: (i, k, g) => ({ rows: !i ? [['長く'], ['分ける']] : i === 1 ? [['近さを'], ['計算']] : i === 5 ? [['10 問で'], ['測る']] : [['一番近い'], ['1 個']], lit: i > 1 && i < 5 && g > 0, warn: (i === 3 || i === 4) && k > 0 }),
      T: [(v, k) => T2('物', 'どうなる', [['近さ', v(0, '薄まる')], ['読む字', v(1, '増える')]], { hl: k - 1 }), (v, k) => T2('長さ', '近さ', [['20 字', v(0, nr(RUN.c20))], ['60 字', v(1, nr(RUN.c60))], ['200 字', v(2, nr(RUN.c200))]], { hl: k - 1, bad: oks(k, [2, 1]) }), (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(RUN.c200))], ['外れ', v(1, `${10 - RUN.c200.hit} 問`)], ['渡す字', v(2, `${RUN.c200.len} 字`)]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1], [2, 1]) }), (v, k) => one('かけらの終わり', [v(0, '自分の車は、不可'), v(1, '会社の車は、')], { hl: k - 1, bad: oks(k, [1, 0]) }), (v, k) => T2('字', '数', [['渡す字', v(0, '200 字')], ['答えの文', v(1, `${ANS} 字`)]], { hl: k - 1, bad: oks(k, [0, 1]) }), (v, k) => T2('見る数', '良い方', [['当たり', v(0, '多い')], ['渡す字', v(1, '少ない')]], { hl: k - 1 })],
      ab: { 1: [2, '長いほど、薄い', R], 2: [2, '当たるが、長い', O], 3: [2, '続きが、無い', R], 4: [2, '1 割だけ、要る', R], 5: [2, '2 つとも、見る', C.teal] },
      cl: ['長すぎるかけら ＝ いくつもの話が混ざり、近さが薄まる長さ', '読ませる字も、増える', '長くすれば 安心、ではない'],
      why: ['近さは、かけら全体で 1 つの数だから', '関係の無い話が増えるほど、要る 1 文の重みが小さくなる'],
      eg: [['200 字ずつ', [`10 問中、${RUN.c200.hit} 問`, ['→ 毎回、200 字を渡す', R]], O], ['車の予約', ['「会社の車は、」で切れた', ['→ 長くても、切れる', R]], R], ['要る字', [`200 字の中の、${ANS} 字`, ['→ 残りは、むだ', R]], R]] }) };

  // 4：重なり
  const S_LP = { kind: 'mech', short: '重なり', title: '重なり：となりのかけらに、同じ文を少し入れる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '重なりとは、となりのかけらの両方に、同じ文を少し入れる事',
    layout: LAY, metrics: { say: '重ねる字', ans: '当たり' },
    now: [[0, '結論：同じ文を、両方に入れる', '重なりとは、前のかけらの終わりを、次のかけらの頭にも入れておく事です。図の緑の帯が、重なりです。'],
      [B(1), '理由：切れ目の文が、残るから', '切れ目が文の途中に来ても、続きの文と一緒に、次のかけらの中に残りやすくなるからです。'],
      [B(2), '具体例：重なり無し', `60 字ずつ・重なり無しでは、${RUN.c60.hit} 問でした。外れた 4 問は、答えが途中で切れるか、次のかけらに残っていました。`],
      [B(3), '具体例：15 字、重ねた', `前の終わりの 15 字を、次の頭にも入れました。宿の質問で「課長の許し」まで出て、${RUN.l15.hit} 問とも当たりました。`],
      [B(4), '具体例：20 字に、増やした', `20 字にすると ${RUN.l20.hit} 問に減りました。宿の文が 2 つのかけらに入り、答えの無い方が先に出たからです。`],
      [B(5), '結論：だから、少し重ねて測る', 'はじめは、長さの 10〜25% で試します。多いほど良いとは限らないので、同じ質問で測って決めます。']],
    paras: [p(`<b>結論：</b>重なりを足すと、かけらの数が増えます。60 字ずつの時は ${RUN.c60.n} 個、15 字重ねると ${RUN.l15.n} 個でした。しまう量と、取り込みの料金も増えます。`, 0),
      p('<b>理由：</b>重なりは、切れ目の前と後ろを、のりしろのようにつなぎます。ただし、重ねた字より長い文は、やはり途中で切れる事があります。', B(1)),
      p('<b>具体例：</b>何件も渡す時は、重なった同じ文を 2 回渡す事になります。その分、ほかの文に使える字が減ります。', B(4)),
      p('<b>結論：</b>2027 年 1 月に見た同じ案内の中でも、10〜15% という例と、25% から始める勧めが並んでいました。決まった正解は無く、資料で変わります。', B(5))],
    callout: ['間違えやすい所', '「重なりを増やせば、必ず良くなる」ではありません。この規程でも、15 字で 10 問、20 字では 9 問でした。'],
    changes: [['+', '重なりの役と、増やしすぎた時に起きる事を言える']],
    draw: view({ nm: N_LP, rows: { 0: 2, 1: 2, 2: 3, 3: 3, 4: 3, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '0 字', U]], 3: [[0, 1, 'かけら', '15 字', U]], 4: [[0, 1, 'かけら', '20 字', U]] },
      L: [band('15 字、重ねる', RUN.l15), q2('切れ目は、', 'どこに来る？'), band('重なり 無し', RUN.c60, { mk: ALL }), band('重なり 15 字', RUN.l15, { mk: ALL }), band('重なり 20 字', RUN.l20, { mk: ALL }), q2('何字、', '重ねる？')],
      db: (i, k, g) => ({ rows: i < 2 || i === 5 ? [['少し'], ['重ねる']] : [['一番近い'], ['1 個']], lit: i > 1 && i < 5 && g > 0, warn: (i === 2 || i === 4) && k > 1 }),
      T: [(v, k) => T2('かけら', '入る所', [['1 個目', v(0, '終わり')], ['2 個目', v(1, '頭')]], { hl: k - 1 }), (v, k) => T2('重なり', '続きの文', [['無し', v(0, '切れる')], ['有り', v(1, '残る')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), ...[RUN.c60, RUN.l15, RUN.l20].map((r) => (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(r))], ['外れ', v(1, `${10 - r.hit} 問`)], ['かけら', v(2, `${r.n} 個`)]], { hl: k - 1, good: oks(k, ...(r.hit > 9 ? [[0, 1]] : [])), bad: oks(k, ...(r.hit < 10 ? [[1, 1]] : [])) })), (v, k) => T2('順', 'する事', [['1', v(0, '10〜25%')], ['2', v(1, '測って直す')]], { hl: k - 1 })],
      ab: { 1: [2, 'のりしろに、なる', O], 2: [2, '4 問、外れた', R], 3: [2, '全部、当たり', G], 4: [2, '1 問、減った', R], 5: [2, '測って、決める', C.teal] },
      cl: ['重なり ＝ 前のかけらの終わりを、次のかけらの頭にも入れる事', '切れ目の文を、続きと一緒に残す', '多いほど良い ではない'],
      why: ['切れ目がどこに来ても、続きと一緒の文が残りやすくなるから', '紙をつなぐ、のりしろと同じ'],
      eg: [['重なり無し', ['60 字ずつ', [`→ ${RUN.c60.hit} 問`, R]], R], ['15 字', ['長さの 25%', `→ ${RUN.l15.hit} 問、全部`], G], ['20 字', ['長さの 3 割ほど', [`→ ${RUN.l20.hit} 問に、減った`, R]], O]] }) };

  // 5：見出しで分ける
  const S_HD = { kind: 'mech', short: '見出し', title: '見出しで分ける：話の変わり目で、切る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '見出しで分けるとは、章や節の変わり目で切る事',
    layout: LAY, metrics: { say: '見出しの所', ans: '当たり' },
    now: [[0, '結論：話の変わり目で、切る', '見出しで分けるとは、章や節の変わり目で切る事です。1 つのかけらに、1 つの話だけが入ります。'],
      [B(1), '理由：見出しは、話の区切りだから', '見出しは、書いた人が付けた話の区切りです。字数で切るのと違い、文の途中では切れません。'],
      [B(2), '具体例：16 の節で切る', `規程を ${RUN.hd.n} の節で切ると、${RUN.hd.hit} 問とも当たりました。渡す字は、平均 ${RUN.hd.len} 字で済みました。`],
      [B(3), '具体例：見出しも、入れる', '「宿泊：宿は 1 泊…」と、見出しを文の頭に付けます。何の話かが、かけらだけで分かります。'],
      [B(4), '具体例：節が、長すぎる時', '1 つの節が長すぎる時は、その節の中だけを、段落や字数でもう一度分けます。見出しは、どれにも付けます。'],
      [B(5), '結論：だから、見出しを先に見る', '見出しの有る規程や手順書は、まず見出しで分けます。見出しの無い資料は、字数と重なりを使います。']],
    paras: [p('<b>結論：</b>かけらの長さは、そろいません。短い節と長い節があってよいのです。長さより、話が 1 つである事を大事にします。', 0),
      p('<b>理由：</b>2027 年 1 月に見た取り込みの道具の案内には、2 つの節の文を 1 つのかけらに混ぜない、という分け方がありました。次の節が短くても、そこで区切ります。', B(1)),
      p('<b>具体例：</b>見出しを使うには、前の回の「見出しと頁」を、取り込みで残しておく事が要ります。見出しが外れた文からは、節の変わり目が分かりません。', B(3)),
      p('<b>結論：</b>節が短すぎる時は、となりの節と一緒にする道具もあります。ただし、別の話が混ざるので、当たりを測ってから使います。', B(5))],
    callout: ['間違えやすい所', '「見出しで分ければ、いつも一番」ではありません。見出しが少なく、1 つの節が長い資料では、長すぎるかけらになります。'],
    changes: [['+', '見出しで分けるわけと、節が長い時の直し方を言える']],
    draw: view({ nm: N_HD, rows: { 0: 2, 1: 2, 2: 3, 3: 2, 4: 3, 5: 2 }, hop: { 2: [[0, 1, 'かけら', '節', U]], 3: [[0, 1, '質問', '宿？', O]], 4: [[0, 1, '長い節', '節', U]] },
      L: [band('節の変わり目', RUN.hd), q2('区切りは、', 'だれが付けた？'), band('見出しで', RUN.hd, { mk: ALL }), Qh, { ...one('長い節', ['出張の手続き', '（3,000 字）']) }, q2('見出しは、', '有る？')],
      db: (i, k, g) => ({ rows: i === 2 || i === 3 ? [['一番近い'], ['1 個']] : i === 4 ? [['節の中を'], ['分ける']] : [['見出しで'], ['切る']], lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('かけら', '入る話', [['1 個目', v(0, '日当')], ['2 個目', v(1, '宿泊')]], { hl: k - 1 }), (v, k) => T2('切り方', '切れ目', [['字数', v(0, '文の途中も')], ['見出し', v(1, '話の間')]], { hl: k - 1, bad: oks(k, [0, 1]), good: oks(k, [1, 1]) }), (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(RUN.hd))], ['渡す字', v(1, `${RUN.hd.len} 字`)], ['かけら', v(2, `${RUN.hd.n} 個`)]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => one('宿泊：', [v(0, '12,000 円まで'), v(1, '超えるなら、許し')], { hl: k - 1, good: oks(k, [1, 0]) }), (v, k) => T2('順', '分ける所', [['1', v(0, '見出し')], ['2', v(1, '段落')], ['3', v(2, '字数')]], { hl: k - 1 }), (v, k) => T2('見出し', '分け方', [['有る', v(0, '見出し')], ['無い', v(1, '字数と重なり')]], { hl: k - 1 })],
      ab: { 1: [2, '文は、切れない', G], 2: [2, '短くて、当たる', G], 3: [2, '両方、入った', G], 4: [2, '中を、もう一度', O], 5: [2, '資料を、見る', C.teal] },
      cl: ['見出しで分ける ＝ 章や節の変わり目で切り、1 つの話を 1 つのかけらにする事', '見出しは、かけらの頭に付ける', '長さをそろえる 事ではない'],
      why: ['見出しは、書いた人が付けた話の区切りだから', '字数で切ると、文の途中で切れる'],
      eg: [['16 の節', [`平均 ${RUN.hd.len} 字を、渡す`, `→ ${RUN.hd.hit} 問、全部`], G], ['頭に付ける', ['「宿泊：宿は 1 泊…」', '→ 何の話か、分かる'], G], ['長い節', ['節の中を、段落で分ける', '→ 見出しは、どれにも'], O]] }) };
  // 6：親の文書を返す
  const R3 = rank(byOne(true), QS[6][0]).slice(0, 3), P3 = new Set(R3.map((x) => x.g)).size; // 「安い物の領収書は要る？」の、近い子 3 つと、その親の数
  const S_PR = { kind: 'mech', short: '親を返す', title: '親の文書を返す：短いかけらで探し、元の節を渡す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '親の文書を返すとは、短い文で探し、元の節を渡す事',
    layout: LAY, metrics: { say: '探す物', ans: '渡す物' },
    now: [[0, '結論：短く探し、長く渡す', '親の文書を返すとは、短いかけら（子）で探し、それが入っていた元の節（親）を LLM に渡す事です。'],
      [B(1), '理由：合う長さが、違うから', '探す時は、話が 1 つの短い文が合います。答える時は、前後の分かる長い文が合います。'],
      [B(2), '具体例：1 文で探し、1 文を渡す', `1 文ずつ ${RUN.one.n} 個に分けて、その 1 文だけを渡しました。10 問のうち、当たりは ${RUN.one.hit} 問です。`],
      [B(3), '具体例：元の節を、渡す', `同じ 1 文で探し、元の節を渡しました。探し方は同じなのに、${RUN.par.hit} 問とも当たりました。`],
      [B(4), '具体例：子が 3 つ、親は 2 つ', '「安い物の領収書は要る？」で近い子を 3 つ取ると、2 つが同じ節でした。親にまとめると、2 つに減ります。'],
      [B(5), '結論：だから、親の番号を残す', '分ける時に、どの節から来たかを、札に書いておきます。節が長くて、話が薄まる資料で使います。']],
    paras: [p('<b>結論：</b>しまう物は 2 つです。探すための短いかけらと、渡すための元の節です。札に書いた番号で、2 つを結びます。', 0),
      p('<b>理由：</b>ステップ 2 では、短いかけらは話が 1 つなので近さが高くなりやすい、と学びました。その良さだけを使い、答えが離れる弱さは、親を渡して補います。', B(1)),
      p('<b>具体例：</b>2027 年 1 月に見た公式の案内にも、子のかけらで探して親と入れ替えると、出る件数が、頼んだ数より少なくなる事がある、と書いてありました。', B(4)),
      p('<b>結論：</b>親が長すぎると、渡す字が増えます。資料を丸ごと親にせず、節の大きさを親にするのが、はじめの一歩です。', B(5))],
    callout: ['間違えやすい所', '「親の文書＝資料の全部」とは限りません。親は、子より広い範囲の文の事です。節でも、頁でもかまいません。'],
    changes: [['+', '探す長さと渡す長さを、分けるわけを言える']],
    draw: view({ nm: N_PR, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '子', '1 文', U]], 3: [[0, 1, '子', '1 文', U], [1, 2, '親', '節', G]], 4: [[0, 1, '質問', '領収書', O]] },
      L: [q2('短く探すと、', '答えが無い'), q2('ちょうど良い', '長さは 1 つ？'), band('1 文ずつ', RUN.one, { mk: ALL }), band('1 文で探す', RUN.par, { mk: ALL }), q2('安い物の', '領収書は要る？'), q2('親を、どう', '見つける？')],
      db: (i, k, g) => ({ rows: i === 2 ? [['1 文を'], ['渡す']] : i === 4 ? [['近い子'], ['3 つ']] : i === 5 ? [['親の'], ['番号を書く']] : [['元の節を'], ['渡す']], lit: i > 1 && i < 5 && g > 0, warn: i === 2 && k > 0 }),
      T: [(v, k) => T2('仕事', '使う物', [['探す', v(0, '子（短い）')], ['渡す', v(1, '親（節）')]], { hl: k - 1 }), (v, k) => T2('仕事', '合う長さ', [['探す', v(0, '短い')], ['答える', v(1, '長い')]], { hl: k - 1 }), (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(RUN.one))], ['外れ', v(1, `${10 - RUN.one.hit} 問`)]], { hl: k - 1, bad: oks(k, [1, 1]) }), (v, k) => T2('測る物', '結果', [['当たり', v(0, rt(RUN.par))], ['渡す字', v(1, `${RUN.par.len} 字`)]], { hl: k - 1, good: oks(k, [0, 1]) }), (v, k) => T2('物', '数', [['近い子', v(0, `${R3.length} つ`)], ['その親', v(1, `${P3} つ`)]], { hl: k - 1 }), (v, k) => T2('札', '例', [['節の番号', v(0, '2')], ['見出し', v(1, '宿泊')]], { hl: k - 1 })],
      ab: { 1: [2, '1 つでは、足りない', O], 2: [2, '5 問、外れた', R], 3: [2, '全部、当たり', G], 4: [2, '件数が、減る', O], 5: [2, '分ける時に、書く', C.teal] },
      cl: ['親の文書を返す ＝ 短いかけらで探し、それが入っていた元の節を渡す事', '短いかけらは「子」、元の節は「親」', '見つけた文 ＝ 渡す文 とは限らない'],
      why: ['探す時に合う長さと、答える時に合う長さが、違うから', '探すのは短い方が、答えるのは長い方が合う'],
      eg: [['1 文を渡す', ['1 文で探し、1 文を渡す', [`→ ${RUN.one.hit} 問`, R]], R], ['親を渡す', ['1 文で探し、節を渡す', `→ ${RUN.par.hit} 問、全部`], G], ['件数', ['同じ節の子が、2 つ', '→ 子を、多めに取る'], O]] }) };

  // 7：分け方の選び方
  const S_WY = { kind: 'mech', short: '選び方', title: '分け方の選び方：資料の形で、切れ目を決める', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '分け方は、資料の形を見て、種類ごとに選ぶ',
    layout: LAY, metrics: { say: '資料の形', ans: '分け方' },
    now: [[0, '結論：資料の形で、選ぶ', '分け方は、資料の形で選びます。見出しの有り無しと、1 組で読めるかを見ます。'],
      [B(1), '理由：良い切れ目が、違うから', '同じ分け方でも、資料の形が違うと、話の途中で切れたり、別の話が混ざったりするからです。'],
      [B(2), '具体例：規程・手順書', '見出しが有るので、節ごとに切ります。1 つの節が長ければ、親の文書を返す形も試します。'],
      [B(3), '具体例：会議の記録', '見出しが無く、話が続きます。字数で切って、少し重ねます。話した人の名前も残します。'],
      [B(4), '具体例：よくある質問', '質問と答えの 1 組を、1 つのかけらにします。質問だけ、答えだけに分けません。'],
      [B(5), '結論：だから、種類ごとに決める', '1 つの分け方を全部に使いません。資料の種類ごとに決めて、使った分け方を札に残します。']],
    paras: [p('<b>結論：</b>はじめに、資料を種類で分けます。規程、会議の記録、よくある質問、表、のように、形の似た物をまとめると、分け方は 3 つか 4 つで足ります。', 0),
      p('<b>理由：</b>分け方を増やすほど、作る手間と直す手間が増えます。2027 年 1 月に見た公式の案内も、種類ごとの手間と、良くなる度合いを比べて決めるように書いていました。', B(1)),
      p('<b>具体例：</b>表は、前の回のように、行と列の見出しを付けた 1 升ずつの文か、1 行ずつの文にしてから分けます。表の途中で、字数で切ってはいけません。', B(4)),
      p('<b>結論：</b>札に分け方と日付を残すと、後で分け方を変えた時に、古いかけらだけを選んで消せます。', B(5))],
    callout: ['間違えやすい所', '「道具のはじめの設定のままで、よい」とは限りません。はじめの設定は、どんな資料が来るかを知らずに決めた値です。'],
    changes: [['+', '資料の形を見て、分け方を選べる']],
    draw: view({ nm: N_WY, rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '規程', '節', U]], 3: [[0, 1, '記録', '話', U]], 4: [[0, 1, '問答', '1 組', U]] },
      L: [q2('何を見て、', '選ぶ？'), q2('1 つの分け方で', '足りる？'), { ...one('旅費の規程', ['日当：……', '宿泊：……']) }, { ...one('会議の記録', ['それで、次の件は', 'ええと、来月から']) }, { ...one('よくある質問', ['問：領収書は？', '答：5 日以内に']) }, q2('決めたら、', '何を残す？')],
      db: (i, k, g) => ({ rows: i === 2 ? [['見出しで'], ['切る']] : i === 3 ? [['字数で切り'], ['重ねる']] : i === 4 ? [['1 組ずつ'], ['切る']] : [['形を見て'], ['選ぶ']], lit: i > 1 && i < 5 && g > 0 }),
      T: [(v, k) => T2('見る所', '例', [['見出し', v(0, '規程')], ['1 組', v(1, '質問と答え')]], { hl: k - 1 }), (v, k) => T2('形', '良い切れ目', [['規程', v(0, '節の間')], ['問答', v(1, '組の間')]], { hl: k - 1 }), (v, k) => T2('規程', '分け方', [['ふつう', v(0, '見出し')], ['長い節', v(1, '親を返す')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('会議', '分け方', [['長さ', v(0, '字数')], ['切れ目', v(1, '重なり')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('1 組', '入る物', [['問', v(0, '領収書は？')], ['答', v(1, '5 日以内')]], { hl: k - 1, good: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('残す札', '例', [['分け方', v(0, '見出し')], ['日付', v(1, '1 月 2 日')]], { hl: k - 1 })],
      ab: { 1: [2, '形で、変わる', O], 2: [2, '節ごとに、切る', G], 3: [2, '重ねて、つなぐ', G], 4: [2, '離さない', G], 5: [2, '札に、残す', C.teal] },
      cl: ['分け方の選び方 ＝ 資料の形を見て、話が切れない所を選ぶ事', '見出しの有り無しと、1 組で読めるかを見る', '全部、同じ分け方 ではない'],
      why: ['資料の形が違うと、良い切れ目が違うから', '話の途中で切れたり、別の話が混ざったりする'],
      eg: [['規程', ['見出しが、有る', '→ 節ごとに切る'], G], ['会議の記録', ['見出しが無く、話が続く', '→ 字数と、重なり'], G], ['よくある質問', ['質問と答えで、1 組', '→ 組を、離さない'], G]] }) };

  // 8：当たる割合で決める
  const S_HT = { kind: 'mech', short: '測る', title: '当たる割合：同じ質問で、分け方を比べて決める', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '当たる割合とは、渡した文に答えが入っていた問いの割合',
    layout: LAY, metrics: { say: '比べる物', ans: '当たり' },
    now: [[0, '結論：当たる割合で、決める', '当たる割合とは、渡したかけらに、答えが入っていた問いの割合です。同じ質問で、分け方を比べます。'],
      [B(1), '理由：正しい長さは、1 つでないから', 'ちょうど良い長さは、資料・質問・埋め込みのモデルで変わるからです。よその値は、はじめの目安です。'],
      [B(2), '具体例：長さだけを、変えた', `10 問で比べると、20 字は ${RUN.c20.hit} 問、60 字は ${RUN.c60.hit} 問、200 字は ${RUN.c200.hit} 問でした。3 つとも、全部は当たりません。`],
      [B(3), '具体例：分け方を、変えた', `60 字に 15 字の重なり、見出しで分ける、親を返す。この 3 つは、どれも ${RUN.hd.hit} 問とも当たりました。`],
      [B(4), '具体例：同じなら、軽い方', `渡す字は、重なりが ${RUN.l15.len} 字、見出しと親が ${RUN.hd.len} 字です。親はかけらが ${RUN.par.n} 個と多いので、${RUN.hd.n} 個の見出しを選びました。`],
      [B(5), '結論：だから、替えたら測り直す', '本物の質問を 30 問ほど集めて測ります。資料や埋め込みのモデルを替えたら、同じ質問で測り直します。']],
    paras: [p('<b>結論：</b>当たる割合は、当たった問いの数を、全部の問いの数で割った物です。10 問中 6 問なら、60% です。答えの文章の出来は、ここでは見ません。', 0),
      p('<b>理由：</b>2024 年に出たある比べ方の報告では、分け方を替えるだけで、要る文を取れた割合が、最大で 9% ほど違いました。', B(1)),
      p('<b>具体例：</b>10 問だけだと、1 問の差は 10% に見えます。差が 1 問なら、質問を増やしてから決めます。この規程は小さな例なので、数はこのまま自社に当てはめません。', B(3)),
      p('<b>結論：</b>質問には、答えが 2 つの文にまたがる物を必ず入れます。分け方の良し悪しは、切れやすい所に出るからです。', B(5))],
    callout: ['間違えやすい所', '「10 問とも当たったから、終わり」ではありません。資料が増えると、似た文に負ける事が出ます。増えた後も、同じ質問で測ります。'],
    changes: [['+', '当たる割合と渡す字で、分け方を選べる']],
    draw: view({ nm: N_HT, rows: { 0: 2, 1: 3, 2: 3, 3: 3, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '10 の質問', '10 問', O]], 3: [[0, 1, '10 の質問', '10 問', O]] },
      L: [q2('どれが、', '一番よい？'), q2('よその値を、', '使える？'), q2('10 問を、', '3 つの長さで'), q2('10 問を、', '3 つの分け方で'), q2('どれも 10 問。', 'どう選ぶ？'), q2('1 回、測れば', '終わり？')],
      db: (i, k, g) => ({ rows: i === 4 ? [['渡す字を'], ['比べる']] : [['答えが'], ['有るか見る']], lit: (i === 2 || i === 3) && g > 0 }),
      T: [(v, k) => T2('答えが', '数え方', [['有る', v(0, '当たり')], ['無い', v(1, '外れ')]], { hl: k - 1, good: oks(k, [0, 1]), bad: oks(k, [1, 1]) }), (v, k) => one('変わる元', [v(0, '資料'), v(1, '質問'), v(2, '埋め込み')], { hl: k - 1 }), (v, k) => T2('長さ', '当たり', [['20 字', v(0, rt(RUN.c20))], ['60 字', v(1, rt(RUN.c60))], ['200 字', v(2, rt(RUN.c200))]], { hl: k - 1, bad: oks(k, [0, 1], [1, 1]) }), (v, k) => T2('分け方', '当たり', [['重なり', v(0, rt(RUN.l15))], ['見出し', v(1, rt(RUN.hd))], ['親を返す', v(2, rt(RUN.par))]], { hl: k - 1, good: oks(k, [0, 1], [1, 1], [2, 1]) }), (v, k) => T2('分け方', '渡す字', [['重なり', v(0, `${RUN.l15.len} 字`)], ['見出し', v(1, `${RUN.hd.len} 字`)]], { hl: k - 1, good: oks(k, [1, 1]) }), (v, k) => T2('替えた物', 'する事', [['資料', v(0, '測り直す')], ['モデル', v(1, '測り直す')]], { hl: k - 1 })],
      ab: { 1: [2, '目安に、する', O], 2: [2, '長さだけでは', R], 3: [2, 'どれも、全部', G], 4: [2, '見出しを、選ぶ', G], 5: [2, 'また、測る', C.teal] },
      cl: ['当たる割合 ＝ 渡したかけらに、答えが入っていた問いの割合', '同じ質問で、分け方だけを変えて比べる', 'よその値 ＝ 正解 ではない'],
      why: ['ちょうど良い長さは、資料・質問・埋め込みのモデルで変わるから', 'よその値は、はじめの目安にする'],
      eg: [['長さだけ', ['20・60・200 字', [`→ ${RUN.c20.hit} 問・${RUN.c60.hit} 問・${RUN.c200.hit} 問`, R]], R], ['分け方', ['重なり・見出し・親', '→ どれも、10 問'], G], ['軽い方', [`${RUN.l15.len} 字より、${RUN.hd.len} 字`, '→ 見出しを、選ぶ'], C.teal]] }) };

  // 9：まとめ
  const MATOME = [['チャンク', '資料を、探しやすい長さに分けたかけら'], ['短すぎ・長すぎ', '短いと答えが離れ、長いと近さが薄まる'], ['重なり', '同じ文を両方に入れる。少し重ねて測る'], ['見出しで分ける', '話の変わり目で切り、見出しも付ける'], ['親の文書を返す', '短いかけらで探し、元の節を渡す'], ['当たる割合', '同じ質問で比べ、当たりが同じなら、渡す字が少ない方へ']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：資料を分ける 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '長さ・重なり・見出し・親を変え、当たる割合で選ぶ',
    layout: { job: [168, 440, .78], db: [500, 440, .88], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：チャンク', '資料を、探しやすい長さに分けたかけらです。検索は、かけらを 1 つずつ比べます。'],
      [B(1), '要点 2：短すぎ・長すぎ', '短いと、答えが別のかけらに離れます。長いと、近さが薄まり、渡す字が増えます。'],
      [B(2), '要点 3：重なり', '前の終わりを、次の頭にも入れます。多いほど良いとは限らないので、少し重ねて測ります。'],
      [B(3), '要点 4：見出しで分ける', '話の変わり目で切り、見出しを頭に付けます。長い節は、その中をもう一度分けます。'],
      [B(4), '要点 5：親の文書を返す', '短いかけらで探し、元の節を渡します。分ける時に、節の番号を札に残します。'],
      [B(5), '要点 6：当たる割合', '同じ質問で、分け方だけを変えて比べます。同じ当たりなら、渡す字が少ない方にします。']],
    paras: [p('<b>チャンク</b>の分け方は、後から変えられます。ただし、分け直すと、数の並びも全部作り直しです。はじめに小さく測ると、作り直しが減ります。', 0),
      p(`会議では、20 字・60 字・200 字で ${RUN.c20.hit}・${RUN.c60.hit}・${RUN.c200.hit} 問、見出しで ${RUN.hd.hit} 問になる表を見せます。次に、自社の資料と 30 問で測る計画を出します。`, B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '分け方を、当たる割合で選んで、会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'db', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [], mk = on2 ? { mk: ALL } : {};
      const A = [BD, BD, BD, BD, BD, QT][i], L = [band('60 字ずつ', RUN.c60), band('20 字ずつ', RUN.c20, mk), band('重なり 15 字', RUN.l15, mk), band('見出しで', RUN.hd, mk), band('1 文で探す', RUN.par, mk), q2('10 問で、', '比べる')][i], M = [MC, MS, MS, MS, MS, MS][i], F = [[['かけらに'], ['分ける']], [['一番近い'], ['1 個']], [['一番近い'], ['1 個']], [['一番近い'], ['1 個']], [['元の節を'], ['渡す']], [['答えが'], ['有るか見る']]][i];
      const Z = [['かけらの数', T2('見る物', '数', [['かけら', v(`${RUN.c60.n} 個`)]], { hl: h0 })], ['20 字の当たり', T2('長さ', '当たり', [['20 字', v(rt(RUN.c20))]], { hl: h0, bad: g })], ['重なりの当たり', T2('重なり', '当たり', [['15 字', v(rt(RUN.l15))]], { hl: h0, good: g })], ['見出しの当たり', T2('切る所', '当たり', [['見出し', v(rt(RUN.hd))]], { hl: h0, good: g })], ['親の当たり', T2('渡す物', '当たり', [['親', v(rt(RUN.par))]], { hl: h0, good: g })], ['選んだ分け方', T2('選ぶ', '渡す字', [['見出し', v(`${RUN.hd.len} 字`)]], { hl: h0, good: g })]][i];
      const nn = [A, M, Z[0]], of = [L, { rows: F, lit: on2 }, Z[1]];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: Object.fromEntries(q.map((ob, j) => [ob.id, { ...of[j], term: termOf(ob.id, nn[j]) }])) });
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, nn[j], { dot: COLT[termOf(ob.id, nn[j])] || ob.c, size: 17, op: nameIn() })), s);
      const NT = [['① チャンク', ['分けた、かけら', '1 つずつ、比べられる'], U], ['② 短すぎ・長すぎ', ['短いと、答えが離れる', '長いと、近さが薄まる'], R], ['③ 重なり', ['同じ文を、両方に入れる', '少し重ねて、測る'], O], ['④ 見出しで分ける', ['話の変わり目で、切る', '見出しも、頭に付ける'], G], ['⑤ 親の文書を返す', ['短いかけらで、探す', '元の節を、渡す'], U], ['⑥ 当たる割合', ['同じ質問で、当たりを比べる', '同じなら、渡す字が少ない方'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_CH, S_SH, S_LG, S_LP, S_HD, S_PR, S_WY, S_HT, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const miss = (r) => r.r.filter((x) => !x.ok).map((x) => x.q);
  const res3 = (r) => T2('測る物', '結果', [['当たり', rt(r)], ['渡す字', `${r.len} 字`], ['かけら', `${r.n} 個`]], { good: r.hit > 9 ? [[0, 1]] : [], bad: r.hit < 9 ? [[0, 1]] : [] });

  // ---- 試す：分ける長さと重なり、分け方を変え、当たる割合を比べる ----
  const r1 = (x) => Math.round(x), LS = [20, 60, 200], OS = [0, .1, .25], ONAME = ['無し', '10%', '25%'], MEMO = {};
  const at4 = (p) => { const m = r1(p.m), L = LS[r1(p.L)], o = Math.round(L * OS[r1(p.o)]), key = m ? `m${m}` : `${L}-${o}`; return { m, L, o, run: (MEMO[key] ||= m === 1 ? RUN.hd : m === 2 ? RUN.par : test(cut(L, o))) }; };
  const wayName = (b) => (b.m === 1 ? '見出しで分ける' : b.m === 2 ? '1 文で探し、親を返す' : `${b.L} 字ずつ、重なり ${b.o ? `${b.o} 字` : '無し'}`);
  const labWhy = (p) => { const b = at4(p), x = miss(b.run); return x.length ? [x[0], x.length > 1 ? `ほかに、${x.length - 1} 問` : 'この 1 問だけ'] : ['外れは、無い', `渡す字は、平均 ${b.run.len} 字`]; };
  const lab = { title: '分ける長さと重なりを変え、当たる割合を比べる', cam: CAM, layout: {},
    intro: `${LEN} 字の規程を分け、10 の質問を試します。質問に一番近いかけらを 1 つ渡し、答えの字が全部入っていれば「当たり」です。帯の点は答えの場所で、緑が当たり、赤が外れです。「見出し」と「親」では、長さと重なりは使いません。規程と質問は、説明のための例です。`,
    params: [{ k: 'm', label: '分け方', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => ['字数で', '見出しで', '親を返す'][r1(x)] }, { k: 'L', label: '分ける長さ', min: 0, max: 2, step: 1, v: 1, unit: '', show: (x) => `${LS[r1(x)]} 字` }, { k: 'o', label: '重なり', min: 0, max: 2, step: 1, v: 0, unit: '', show: (x) => ONAME[r1(x)] }],
    results(p) { const b = at4(p).run; return [['当たる割合', `${b.hit * 10}%`, 'ans'], ['渡す字', `平均 ${b.len} 字`], ['かけら', `${b.n} 個`]]; },
    preds: [{ q: '初めは「60 字・重なり無し」で、10 問中 6 問。「分ける長さ」だけを 20 字にすると？', opts: ['短い方が探しやすいので、増える', '答えが離れて、3 問に減る', '変わらず、6 問'], ans: 1, why: '合う文は見つかっても、答えの字が次のかけらに残る。', tryit: '「分ける長さ」を 20 字にする' },
      { q: '20 字のまま、「重なり」を 25% にすると？', opts: ['切れ目が消えて、10 問になる', '60 字と同じ、6 問になる', '2 問で、良くならない'], ans: 2, why: '20 字の 25% は、5 字だけ。答えの文が入り切らないままなので、重ねても直らない。先に長さを直す。', tryit: '「重なり」を 25% にする' }],
    draw: inked((p) => { const b = at4(p), y = 440, full = b.run.hit > 9;
      return lk(290, 368, 464) + lk(632, 700, 464) + thing('job', 180, y, .84, { ...band(b.m === 1 ? '見出しで' : b.m === 2 ? '1 文で探す' : `${b.L} 字ずつ`, b.run, { mk: ALL }), term: 'band' }) + thing('db', 500, y, .94, { rows: b.m === 2 ? [['元の節を'], ['渡す']] : [['一番近い'], ['1 個']], lit: full, warn: !full, term: 'seek' }) + thing('res', 820, y, .84, res3(b.run)) +
        namer('job', 180, 550, BD) + namer('db', 500, 550, MS) + namer('res', 820, 550, '測った結果') +
        note(20, 40, 440, '分け方', [wayName(b), `当たり：10 問中、${b.run.hit} 問`], full ? G : R) + note(480, 40, 500, full ? '全部、当たった' : '外れた質問', labWhy(p), full ? G : R); }) };

  // ---- やってみる：今の分け方を測り、長さ → 重なり → 渡す物 の順に 1 つずつ変え、当たりと渡す字で選ぶ（この頁の中だけの模擬）。最後に、提案が残る ----
  const KEYS = [['t', '60 字', RUN.c60], ['s20', '20 字', RUN.c20], ['s200', '200 字', RUN.c200], ['l15', '60 字＋重なり 15 字', RUN.l15], ['l20', '60 字＋重なり 20 字', RUN.l20], ['one', '1 文を渡す', RUN.one], ['par', '親を返す', RUN.par], ['hd', '見出しで分ける', RUN.hd]];
  const KEY = Object.fromEntries(KEYS.map(([k, w, r]) => [k, { w, r }]));
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '総務の課長', req: '社員の質問に、答えが途中で切れて出る。今は、規程を 60 字ずつ、重なり無しで分けているらしい。同じ 10 の質問で分け方を比べて、どれにするかを、数とわけで 1 枚にしてほしい。',
    cards: ['ask', 'test', 'size 20', 'size 200', 'lap 15', 'lap 20', 'way 1文', 'way 親', 'way 見出し', 'pick 200字', 'pick 重なり', 'pick 親', 'pick 見出し', 'sheet', 'list', 'reset'], refs: [],
    tasks: [{ t: '答えが出るかを予想してから、今の分け方で質問し、10 問を測る（ask、test）', ok: (s) => !!(s.f.ask && s.f.t) }, { t: '当たりが増えるか減るかを予想してから、短くした時と長くした時を測る（size 20、size 200）', ok: (s) => !!(s.f.s20 && s.f.s200) }, { t: '多いほど良いかを予想してから、重なり 2 つを測る（lap 15、lap 20）', ok: (s) => !!(s.f.l15 && s.f.l20) }, { t: '渡す物を替えた時の差を予想してから、3 つを測る（way 1文、way 親、way 見出し）', ok: (s) => !!(s.f.one && s.f.par && s.f.hd) }, { t: 'どれがよいかを予想してから、選んで、提案を紙にする（pick、sheet）', ok: (s) => !!(s.f.pick && s.f.sheet) }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物の資料は読まない。まず ask', k: 'd' }], hist: [], f: {}, c: 't', m: 0 }),
    metrics: (s) => ({ say: '分け方', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.m ? rt(KEY[s.c].r) : s.f.ask ? '答えが切れた' : '測る前') : '測る前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、]+/g, ' ').replace(/(\d) (字|文)/g, '$1$2').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const todo = () => (!f.ask ? 'ask で、宿の質問をしてみる' : !f.t ? 'test で、10 問を測る' : !f.s20 ? 'size 20 で、短くして測る' : !f.s200 ? 'size 200 で、長くして測る' : !f.l15 ? 'lap 15 で、60 字に 15 字重ねて測る' : !f.l20 ? 'lap 20 で、重なりを増やして測る' : !f.one ? 'way 1文 で、1 文で探して 1 文を渡す' : !f.par ? 'way 親 で、元の節を渡す' : !f.hd ? 'way 見出し で、節ごとに分ける' : !f.pick ? 'pick で、1 つ選ぶ（200字・重なり・見出し）' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      const meas = (k, why) => { f[k] = true; s.c = k; s.m = 1; const r = KEY[k].r, x = miss(r); return next(o(`${KEY[k].w}：かけら ${r.n} 個`, 'h'), o(`当たり：10 問中 ${r.hit} 問（${r.hit * 10}%）`, r.hit > 9 ? 'h' : r.hit < 7 ? 'e' : undefined), o(`渡す字：平均 ${r.len} 字`), ...(x.length ? [o(`外れた質問：${x[0]}${x.length > 1 ? `　ほか ${x.length - 1} 問` : ''}`, 'e')] : []), o(`わけ：${why}`), step()); };
      if (c === 'list') { const d = KEYS.filter(([k]) => f[k]); return next(o('測った分け方', 'h'), ...(d.length ? d.map(([, w, r]) => o(`${w}：${r.hit} 問・${r.len} 字・${r.n} 個`)) : [o('まだ、測っていない')]), step()); }
      if (c === 'ask') { f.ask = true; s.c = 't'; s.m = 0; return next(o(`質問：${QS[1][0]}`, 'h'), o('一番近いかけら（60 字ずつ・重なり無し）'), o(`…${RUN.c60.r[1].t.g.slice(-32)}`), o('答えの「先に課長の許し」が、入っていない', 'e'), o(`次のかけら：${cut(60)[1].s.slice(0, 21)}…`), step()); }
      if (c === 'test') { if (!f.ask) return early(); return meas('t', '答えの文の前か途中で切れると、渡した字に答えが残らない'); }
      m = /^size (\d+)$/.exec(c);
      if (m) { if (!f.t) return early(); if (m[1] === '60') return meas('t', '初めの分け方と同じ'); if (m[1] === '20') return meas('s20', '話が 1 つで見つけやすいが、答えの文が別のかけらになる'); if (m[1] === '200') return meas('s200', '答えは入りやすいが、渡す字が 3 倍あまり。切れ目の 1 問は残る'); return next(o('測れるのは size 20・size 60・size 200', 'd')); }
      if (/^size/.test(c)) return next(o('例：size 20（字ずつ、重なり無しで分けて測る）', 'd'));
      m = /^lap (\d+)$/.exec(c);
      if (m) { if (!f.s20 || !f.s200) return early(); if (m[1] === '0') return meas('t', '重なり無し。初めの分け方と同じ'); if (m[1] === '15') return meas('l15', '切れ目の文が、続きと一緒に次のかけらへ残った'); if (m[1] === '20') return meas('l20', '宿の文が 2 つのかけらに入り、答えの無い方が先に出た。多いほど良いとは限らない'); return next(o('測れるのは lap 0・lap 15・lap 20', 'd')); }
      if (/^lap/.test(c)) return next(o('例：lap 15（60 字ずつに、15 字重ねて測る）', 'd'));
      m = /^way (1文|親|見出し)$/.exec(c);
      if (m) { if (!f.l15 || !f.l20) return early(); if (m[1] === '1文') return meas('one', '1 文だけでは、ただし書きや続きの文が渡らない'); if (m[1] === '親') return meas('par', '探し方は 1 文のまま。渡す物を元の節にしたので、続きの文も入った'); return meas('hd', '1 つの話が 1 つのかけらに入り、文の途中で切れない'); }
      if (/^way/.test(c)) return next(o('例：way 親。1文・親・見出し のどれか', 'd'));
      m = /^pick (200字|重なり|見出し|親)$/.exec(c);
      if (m) { if (!f.one || !f.par || !f.hd) return early();
        if (m[1] === '200字') return wrong('9 問当たるが、渡す字が平均 200 字', '40 字で 10 問とも当たる分け方が、ほかにある', 'list で、当たりと渡す字を並べて見る');
        if (m[1] === '重なり') return wrong('10 問当たるが、渡す字が平均 60 字', '見出しで分けると、同じ 10 問が 40 字で済む', '見出しの有る資料に合う分け方を選ぶ');
        if (m[1] === '親') return wrong('当たりと渡す字は、見出しと同じ', `かけらが ${RUN.par.n} 個と多く、元の節もしまう。この規程は節が短いので、そこまで要らない`, '同じ結果なら、仕組みが簡単な方を選ぶ');
        f.pick = true; s.c = 'hd'; s.m = 1; return next(o('正しい：見出しで分ける', 'h'), o(`理由：${RUN.hd.hit} 問とも当たり、渡す字は平均 ${RUN.hd.len} 字、かけらは ${RUN.hd.n} 個。規程に見出しが有る`), step()); }
      if (/^pick/.test(c)) return next(o('例：pick 見出し。200字・重なり・親・見出し のどれか', 'd'));
      if (c === 'sheet') { if (!f.pick) return early(); f.sheet = true; s.c = 'hd'; s.m = 1;
        return next(o('規程の分け方を変える提案（会議に出す形）', 'h'), o('結論：規程は、60 字ずつをやめ、見出しごとに分けます。10 問の当たりが、6 問から 10 問になりました'), o('1. わけ', 'h'), o('今は文の途中で切れ、宿の質問で「12,000 円まで」だけが出て、「課長の許し」が落ちていた'), o('2. 比べた結果（当たり・渡す字）', 'h'), ...KEYS.map(([, w, r]) => o(`${w}：${r.hit} 問・平均 ${r.len} 字`)), o('3. 選んだわけ', 'h'), o('10 問とも当たる分け方のうち、渡す字が少なく、仕組みも簡単'), o('4. ほかの資料', 'h'), o('会議の記録は、字数と重なり。よくある質問は、1 組ずつ。節の長い手順書は、親を返す形も測る'), o('5. 進め方', 'h'), o('社員の本物の質問を 30 問集め、答えの場所を付けて測る。資料かモデルを替えたら、測り直す'), o('6. 残る心配', 'h'), o('10 問の小さな例なので、数はこのまま当てはまらない。分け直すと、数の並びも作り直しになる'), o('# 規程・質問・数は例。自社の資料と質問に替える', 'd'), o('結果：分け方を、当たりと渡す字で説明できる', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, c: 't', m: 0 }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('ask ／ test ／ size 字数 ／ lap 字数 ／ way 渡す物 ／ pick 分け方 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは ask・test・size・lap・way・pick・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f, K = KEY[s.c], r = K.r, asked = f.ask && !s.m, done = KEYS.filter(([k]) => f[k]), full = s.m && r.hit > 9;
      const nm3 = asked ? '出たかけら' : '測った結果', rb = s.m ? res3(r) : asked ? one('かけらの終わり', ['宿は 1 泊', '12,000 円まで']) : T2('測る物', '結果', [['当たり', '？'], ['渡す字', '？']]);
      return lk(226, 270, 424) + lk(530, 566, 424) + thing('job', 124, 400, .8, { ...band({ t: '60 字ずつ', s20: '20 字ずつ', s200: '200 字ずつ', l15: '重なり 15 字', l20: '重なり 20 字', one: '1 文ずつ', par: '1 文で探す', hd: '見出しで' }[s.c], r, { mk: s.m ? ALL : asked ? [1] : [] }), term: 'band' }) + thing('db', 400, 400, .86, { rows: s.c === 'par' ? [['元の節を'], ['渡す']] : [['一番近い'], ['1 個']], lit: !!full, warn: asked || (s.m && !full), term: 'seek' }) + thing('res', 674, 400, .8, rb) +
        namer('job', 124, 482, BD) + namer('db', 400, 482, MS) + namer('res', 674, 482, nm3) +
        note(24, 40, 772, `分け方：${K.w}`, [s.m ? `当たり：10 問中 ${r.hit} 問　渡す字：平均 ${r.len} 字` : asked ? '宿の質問の答えが、入っていない' : 'まだ、測っていない'], full ? G : s.m || asked ? R : C.gray) +
        note(20, 506, 780, '測った分け方', [done.length ? `${done.length} 通り　一番多い当たり：${Math.max(...done.map(([, , x]) => x.hit))} 問` : 'まだ、無い'], f.pick ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: '規程の分け方を決める。この回の手順の順に並べる', items: ['本物の質問と、答えの有る場所を集める', '集めた質問に合いそうな分け方を 3 つ選び、資料を分ける', '同じ質問で、当たりと渡す字を測る', '当たりが同じ物の中から、渡す字の少ない方を選ぶ'], shuffled: ['同じ質問で、当たりと渡す字を測る', '本物の質問と、答えの有る場所を集める', '当たりが同じ物の中から、渡す字の少ない方を選ぶ', '集めた質問に合いそうな分け方を 3 つ選び、資料を分ける'], why: '質問を集める → 分ける → 測る → 選ぶ。先に質問を決めておくと、分け方の都合のよい質問だけを選ばずに済む。' },
    { k: 'pick', q: '「チャンク」の説明で、正しい物は？', opts: ['LLM が作った、短い要約', '資料を、探しやすい長さに分けた、1 つ 1 つのかけら', '質問と答えを、しまう場所の名前'], ans: 1, why: '検索は、質問とチャンクを 1 つずつ比べ、合う物だけを LLM に渡す。' },
    { k: 'pick', q: '20 字ずつに分けたら、合う文は出るのに、答えが無い。わけは？', opts: ['答えの文が、別のかけらに離れたから', '近さの計算が、止まったから', 'かけらが、少なすぎるから'], ans: 0, why: '質問の言葉と答えの言葉は、となりの文に分かれている事が多い。短いと、2 つが別々のかけらになる。' },
    { k: 'pick', q: '200 字ずつで、10 問中 9 問が当たった。次に見る事は？', opts: ['9 問なら十分なので、これに決める', 'もっと長くして、10 問にする', '渡す字がもっと少なくて、同じか多く当たる分け方があるか'], ans: 2, why: '長いと、読ませる字が増え、近さも薄まる。当たりと渡す字を、並べて見る。' },
    { k: 'pick', q: '「重なり」を付ける目的は？', opts: ['かけらの数を、減らすため', '切れ目の文を、続きと一緒に、どちらかのかけらに残すため', '質問の言葉を、増やすため'], ans: 1, why: '前の終わりを、次の頭にも入れる。かけらの数は、むしろ増える。' },
    { k: 'pick', q: '重なりを 15 字から 20 字に増やしたら、10 問から 9 問に減った。わけは？', opts: ['同じ文が 2 つのかけらに入り、答えの無い方が先に出たから', '重なりは、使うと必ず悪くなるから', '20 字が、かけらの長さより長いから'], ans: 0, why: '切れ目も動くので、多いほど良いとは限らない。同じ質問で測って決める。' },
    { k: 'pick', q: '「見出しで分ける」と、字数で切るより良い所は？', opts: ['全部のかけらが、同じ長さになる', '見出しを、消せる', '1 つの話が 1 つのかけらに入り、文の途中で切れない'], ans: 2, why: '見出しは、書いた人が付けた話の区切り。長さは、そろわなくてよい。' },
    { k: 'pick', q: '見出しで分けたら、1 つの節が 3,000 字あった。どうする？', opts: ['そのまま、1 つのかけらにする', 'その節の中だけを、段落や字数で分け、見出しはどれにも付ける', '節の後ろを、捨てる'], ans: 1, why: '長すぎるかけらは、話が混ざって近さが薄まる。中を分けても、見出しを付ければ何の話か分かる。' },
    { k: 'pick', q: '「親の文書を返す」の説明で、正しい物は？', opts: ['短いかけらで探し、それが入っていた元の節を、LLM に渡す', '長い節で探し、短い 1 文だけを渡す', '資料を、いつも丸ごと渡す'], ans: 0, why: '探す時に合う長さと、答える時に合う長さが違う。探し方は変えず、渡す物だけを長くする。' },
    { k: 'pick', q: '近い子を 3 つ取り、親に替えたら、2 つに減った。足りない時は？', opts: ['親の番号を、消す', '子を、もっと短くする', '子を多めに取ってから、親にまとめる'], ans: 2, why: '同じ節から 2 つの子が出ると、親は 1 つになる。頼んだ数より少なくなる事がある。' },
    { k: 'pick', q: '見出しの無い、会議の記録がある。初めに試す分け方は？', opts: ['見出しで分ける', '字数で切って、少し重ねる', '分けずに、全部渡す'], ans: 1, why: '話が続き、切れ目の印が無い。重なりで、切れ目の前と後ろをつなぐ。' },
    { k: 'pick', q: '当たる割合は、A も B も 100%。渡す字は、A が平均 60 字、B が平均 40 字。どちらにする？', opts: ['字の多い A', '字の少ない B', 'どちらも使えない'], ans: 1, why: '同じ当たりなら、読ませる字が少ない方が、料金も待ち時間も少ない。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「規程の分け方を変える」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['規程は、60 字ずつをやめて、見出しごとに分けましょう', 'なぜなら、字数で切ると、決まりと「ただし」の文が別々になり、答えが途中で切れるからです', '例えば、同じ 10 の質問で比べると、60 字ずつは 6 問、見出しごとは 10 問とも当たり、渡す字も 60 字から 40 字に減りました', 'だから、まず規程だけを分け直し、社員の質問 30 問で測ってから、ほかの資料へ広げます'], shuffled: ['例えば、同じ 10 の質問で比べると、60 字ずつは 6 問、見出しごとは 10 問とも当たり、渡す字も 60 字から 40 字に減りました', '規程は、60 字ずつをやめて、見出しごとに分けましょう', 'だから、まず規程だけを分け直し、社員の質問 30 問で測ってから、ほかの資料へ広げます', 'なぜなら、字数で切ると、決まりと「ただし」の文が別々になり、答えが途中で切れるからです'], why: '結論を先に言い、わけ、比べた数、次にする事の順に話す。最後は、小さく始める提案で終える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「長い文を読める LLM なら、分けなくてよいのではないか」。一番よい答えは？', opts: ['はい。長く読める LLM なら、いつも全部渡すのが一番です', 'いいえ。長い文を読める LLM は、有りません', '資料が少なければ、それもできます。多いと、読ませる字の料金と待ち時間が増え、途中の事を見落とす心配もあるので、分けて要る所だけ渡します'], ans: 2, why: '「少なければ、全部渡す」も正しい選び方の 1 つ。資料の量と料金で、分けて言う。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「案内に 512 トークンとあった。その通りでよいか」。一番よい答えは？', opts: ['はじめの目安にします。ちょうど良い長さは資料と質問で変わるので、自社の質問で測って決めます', 'はい。公式の値なので、測らなくてよいです', 'いいえ。公式の値は、使ってはいけません'], ans: 0, why: 'よその値は、始める所。決めるのは、自社の資料と質問で測った当たる割合。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「後から分け方を変えられるか」。一番よい答えは？', opts: ['変えられません。はじめに決めたら終わりです', '変えられます。ただ、数の並びも作り直すので、古いかけらを札で選んで消し、同じ質問で測り直します', '変えられます。新しいかけらを足すだけで済みます'], ans: 1, why: '足すだけだと、古いかけらが残り、古い切れ方の文も出る。前の回の「更新と削除」と同じ。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 道具の字, その名前, 右の表]
  const yes = (h1, h2, x, w, a, bad) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [] });
  const F2 = (...x) => x.map((w) => [w]), NEAR1 = F2('一番近い', '1 個'), SEE = F2('答えが', '有るか見る');
  const Q_FIG = [(a) => [8, q2('規程の分け方を', '決めたい'), TH, SEE, MS, one('最後は', [a ? '1 つ選ぶ' : '？'])], (a) => [1, band('60 字ずつ', RUN.c60), BD, F2('かけらに', '分ける'), MC, yes('分けた物', '使う所', 'かけら', '比べる', a)],
    (a) => [2, band('20 字ずつ', RUN.c20, { mk: a ? ALL : [] }), BD, NEAR1, MS, yes('合う文', '答え', '出た', '別の所', a, true)], (a) => [3, band('200 字ずつ', RUN.c200, { mk: ALL }), BD, NEAR1, MS, yes('当たり', '渡す字', '9 問', '200 字', a, true)],
    (a) => [4, a ? band('重なり 15 字', RUN.l15) : band('重なり 無し', RUN.c60), BD, F2('少し', '重ねる'), MC, yes('切れ目の文', '続き', '両方に', '残る', a)], (a) => [4, band('重なり 20 字', RUN.l20, { mk: ALL }), BD, NEAR1, MS, yes('先に出た方', '答え', '1 個目', '無い', a, true)],
    (a) => [5, a ? band('見出しで', RUN.hd) : band('字数で', RUN.c60), BD, F2('見出しで', '切る'), MC, yes('1 個に', '入る話', '見出し', '1 つ', a)], (a) => [5, { ...one('長い節', ['出張の手続き', '（3,000 字）']) }, KD, F2('節の中を', '分ける'), MC, yes('次に切る所', '付ける物', a ? '段落' : '？', '見出し', a)],
    (a) => [6, band('1 文で探す', RUN.par), BD, a ? F2('元の節を', '渡す') : F2('何を', '渡す？'), MS, yes('探す物', '渡す物', '子', '親', a)], (a) => [6, q2('安い物の', '領収書は要る？'), QT, F2('近い子', '3 つ'), MS, yes('その親', 'する事', `${P3} つ`, '多めに取る', a)],
    (a) => [7, { ...one('会議の記録', ['それで、次の件は', 'ええと、来月から']) }, KD, F2('形を見て', '選ぶ'), MC, yes('切る所', '足す物', a ? '字数' : '？', '重なり', a)], (a) => [8, q2('どちらも', '100%'), TH, F2('渡す字を', '比べる'), MS, T2('分け方', '渡す字', [['A', '60 字'], ['B', '40 字']], { good: a ? [[1, 1]] : [], hl: a ? 1 : -1 })],
    () => [8, q2('10 問で、', '比べた'), TH, SEE, MS, T2('分け方', '当たり', [['60 字', rt(RUN.c60)], ['見出し', rt(RUN.hd)]])], () => [3, q2('全部渡せば、', '済む？'), TH, F2('渡す字を', '比べる'), MS, one('答え方は', ['？'])],
    () => [8, q2('512 で、', '決まり？'), TH, SEE, MS, one('答え方は', ['？'])], () => [7, q2('後から、', '変えられる？'), TH, F2('かけらに', '分ける'), MC, one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans2, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans2);
    return lk(290, 368, 434) + lk(632, 700, 434) + thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('db', 500, 410, .94, { rows: m, lit: !!ans2, term: termOf('db', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('db', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '資料を分ける', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    chunk: { t: 'チャンク', m: ['チャンク', 'かけら'], d: '資料を、探しやすい長さに分けた、1 つ 1 つの部分。' },
    lap: { t: '重なり', m: ['重なり'], d: '前のかけらの終わりを、次のかけらの頭にも入れておく事。' },
    byh: { t: '見出しで分ける', m: ['見出しで分ける'], d: '章や節の変わり目で切り、1 つの話を 1 つのかけらにする事。' },
    parent: { t: '親の文書を返す', m: ['親の文書を返す'], d: '短いかけらで探し、それが入っていた元の節を LLM に渡す事。' },
    hit: { t: '当たる割合', m: ['当たる割合'], d: '渡したかけらに、答えが入っていた問いの割合。' },
    nearw: { t: '近さ', m: ['近さ'], d: '質問とかけらが、どのくらい似ているかを表す数。大きいほど、似ている。' },
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文を、意味がどのくらい似ているかを比べられる、数の並びに直す事。' },
    tok: { t: 'トークン', m: ['トークン'], d: 'LLM が文を数える時の、単語や字の小さな単位。' },
    child: { t: '子', m: ['子のかけら'], d: '探すために短く分けたかけら。元の、広い範囲の文は「親」と呼ぶ。' },
    metad: { t: '札', m: ['札'], d: 'かけらに付けておく、出所・節の番号・日付などの情報。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    band: { t: '資料の帯', m: [], d: '規程の文を、端から 3 段に並べた図。色の替わる所が切れ目、点が答えの場所。' },
    kind: { t: '資料の形', m: [], d: '分ける資料の例。見出しの有る物、話が続く物、問いと答えの組がある。' },
    cutm: { t: '分ける道具', m: [], d: '決めた長さや見出しの所で、資料を切って、かけらにする道具。' },
    seek: { t: '探す道具', m: [], d: 'かけらの中から、質問に一番近い物を探して、LLM に渡す道具。' },
    text: { t: '質問の文', m: [], d: '社員が打った質問。' },
    ask: { t: '調べる物', m: [], d: 'その場面で、比べたり、渡したりする物。' },
    cmp: { t: '比べ方', m: [], d: '2 つのやり方を、どう比べるか。' },
    person: { t: '決める人', m: [], d: '分け方や、使ってよいかを決める人。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。当たった数、渡す字、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で見ている、資料や分け方。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る資料・質問・かけら。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-121', tab: '分ける', color: C.orange,
    kick: 'AI・機械学習 ・ 第 122 回 ／ 全 251 回', title: '資料を分ける（チャンク）',
    goal: '分ける長さと重なりを変え、当たる割合を比べて、分け方を提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['資料・質問', C.blue], ['分ける・探す道具', C.orange], ['当たり・良い', C.green], ['人が決める事', C.teal], ['外れ・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { SEC, QS, DOC, LEN, cut, byHead, byOne, rank, test, RUN, at4, labWhy, NM, termOf, TERM_OF, P3, ANS }, // 頁の中の計算（ai-121.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '短いと答えが離れ、長いと近さが薄まる。重なり・見出し・親を試し、同じ質問の当たる割合と渡す字で選ぶ' });
})();
