// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-116：埋め込みとは（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：埋め込みの公式の案内、文の埋め込みの論文、数を減らせる並びの論文、絵と文を比べる論文、否定と元の文の復元を調べた論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-042.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-116.test.ts が確かめる）。文と数の並びは、説明のために決めた例（本物のモデルの数ではない） ----
  // 会社の資料 3 つ。v：埋め込み（長さをそろえる前）、w：資料に出てくる大事な言葉
  const DOCS = [{ n: '結婚の休み', t: '結婚の休みは、7 日とする', w: ['結婚', '休み'], v: [4, 3] }, { n: '食堂の案内', t: '食堂は、土曜と日曜が休み', w: ['食堂', '休み'], v: [5, 12] }, { n: '名刺の頼み方', t: '名刺は、総務に申し込む', w: ['名刺'], v: [-4, 3] }];
  // 質問 6 つ。k：質問の中の大事な言葉、want：正しい資料（空＝どの資料にも無い）
  const QS = [{ w: '式を挙げる時、何日休める？', k: ['式', '休める'], v: [12, 5], want: '結婚の休み' }, { w: '食堂の休みはいつ？', k: ['食堂', '休み'], v: [8, 15], want: '食堂の案内' }, { w: '紹介カードが欲しい', k: ['紹介カード'], v: [-12, 5], want: '名刺の頼み方' }, { w: 'ランチが出ない日はいつ？', k: ['ランチ'], v: [7, 24], want: '食堂の案内' }, { w: '結婚の休みは何日？', k: ['結婚', '休み'], v: [15, 8], want: '結婚の休み' }, { w: '家の電気代は出る？', k: ['電気代'], v: [-5, 12], want: '' }].map((q, i) => ({ n: i + 1, ...q }));
  // 落とし物の写真 3 枚。文「赤い傘」の並びは [1, 0]
  const PICS = [{ n: '傘', v: [3, 4] }, { n: '財布', v: [7, 24] }, { n: '鍵', v: [0, 1] }];
  const PARTS = [[8, 15], [6, 15], [10, 14]], NOT = [[4, 3], [15, 8]]; // 品番の質問・A-100・A-101。「休みは、有る」・「休みは、無い」
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1]; // 同じ番目どうしを掛けて、足す
  const len = (a) => Math.sqrt(dot(a, a));
  const unit = (a) => a.map((x) => x / len(a)); // 正規化：長さを 1 にそろえる
  const cos = (a, b) => dot(a, b) / (len(a) * len(b)); // コサイン類似度
  const f2 = (x) => (x < -.004 ? '−' : '') + Math.abs(x).toFixed(2);
  // 設定 c：word＝同じ言葉の数で探す（偽なら意味で探す）、dim＝使う数の個数、norm＝長さをそろえる
  const rank = (q, c) => DOCS.map((d) => { if (c.word) return { d, p: d.w.filter((w) => q.k.includes(w)).length }; let a = q.v.slice(0, c.dim), b = d.v.slice(0, c.dim); if (c.dim === 1) { a = [a[0], 0]; b = [b[0], 0]; } if (c.norm) { a = unit(a); b = unit(b); } return { d, p: dot(a, b) }; }).sort((x, y) => y.p - x.p);
  const pick = (q, c) => { const r = rank(q, c); return (c.word && !r[0].p) || Math.abs(r[0].p - r[1].p) < 1e-9 ? '' : r[0].d.n; }; // 0 点や同点なら、選べない
  const good = (c) => QS.filter((q) => q.want && pick(q, c) === q.want).map((q) => q.n);
  const gb = (dim, n) => dim * n * 4 / 1e9; // 1 つの数は 4 バイト
  const NM = []; // 各ステップの、物の名前（動きごと。最後の 1 つは結果の板）
  const names = (a) => { NM.push(a); return (i) => a[i]; };

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    job: { k: 'doc', c: C.blue, term: 'ask' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    tool: { k: 'doc', c: C.orange, term: 'cmp' },
    man: { k: 'man', c: C.teal, term: 'person' },
    emb: { k: 'emb', c: C.orange, term: 'model' },
    map: { k: 'map', c: C.green, term: 'map' },
    pics: { k: 'pics', c: C.blue, term: 'pics' },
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
  // 埋め込みモデル：上から文の紙を入れ、前の口から数の並びの紙が出る機械。o.out：出た並び、o.lit：動いている
  function drawEmb(ob, o = {}) { const { x, y, s } = ob, c = ob.c, L = localProj(x, y, s); BS = s; const out = o.out || ['？', '？'];
    return base(ob, 156, 124, o) + rprism(rrectPts(-64, -34, 128, 68, 12), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-58, -28, 116, 56, 12), 8, 100, c, { topPct: 20, shadow: false }, L) + rprism(rrectPts(-34, -8, 68, 16, 5), 108, 10, C.gray, { topPct: 20, shadow: false }, L) +
      onFront(L, -58, 28, 108, s, `<rect x="10" y="9" width="96" height="30" rx="7" fill="${o.lit ? '#ffe9a8' : '#fffdf8'}" ${SK}/>` + tx(58, 31, o.pic2 ? '絵も文も' : '文 → 数', { a: 'middle', z: o.pic2 ? 18 : 20 }) + `<rect x="10" y="48" width="96" height="6" rx="3" fill="${INKC}"/><path d="M16 52h84v40H16Z" fill="#fffdf8" ${SK}/>` + out.map((w, i) => tx(i ? 81 : 37, 80, w, { a: 'middle', z: 18 })).join('')); }
  // 意味の地図：立てた地図の板。o.pin＝[[名前, 並び, 色, 字の置き方], …]。点は、長さを 1 にそろえた場所。o.raw：長さをそろえない、o.k：長さ 1 の大きさ、o.ghost：そろえる前の矢印を点線で残す、o.one：点線に「長さ 1」と書く
  const MO = [97, 120], MR = 88; // 地図の真ん中と、長さ 1 の大きさ
  const PINS = { 式: [[12, 5], '#d69e00', 9, 11], 結婚: [[4, 3], C.blue, 8, -4], 食堂: [[5, 12], C.blue, -10, 4, 'end'], 短い結婚: [[4, 3], C.blue, 3, -13, 'start', '結婚'], 前: [[4, 3], C.blue, -10, -6, 'end', '長さ 5'], 後: [[4, 3], C.blue, 8, 27, 'start', '長さ 1'], 名刺: [[-4, 3], C.blue, -2, 30, 'middle'], カード: [[-12, 5], '#d69e00', -6, 29, 'start', '紹介'], 名刺右: [[-4, 3], C.blue, 12, 3, 'start', '名刺'], 品番: [PARTS[0], '#d69e00', 2, -11, 'middle', '質問'], 百: [PARTS[1], C.blue, -10, 24, 'end', 'A-100'], 百一: [PARTS[2], C.blue, 10, 24, 'start', 'A-101'] };
  function drawMap(ob, o = {}) { BS = ob.s; const K = o.k || MR, X = (v, raw) => { const u = raw ? v : unit(v); return [MO[0] + u[0] * K, MO[1] - u[1] * K]; };
    const grid = `<path d="M12 ${MO[1]}H218M${MO[0]} 12V138" stroke="${INKC}" stroke-width="1.2" opacity=".5"/><path d="M${MO[0] - K} ${MO[1]}A${K} ${K} 0 0 1 ${MO[0] + K} ${MO[1]}" fill="none" stroke="${INKC}" stroke-width="1.2" stroke-dasharray="4 5" opacity="${K < 10 ? 0 : .5}"/>` + (o.one ? tx(40, 108, '長さ 1', { a: 'middle', z: 15 }) : '') + (o.ghost ? ((g) => `<path d="M${MO[0]} ${MO[1]}L${g[0].toFixed(1)} ${g[1].toFixed(1)}" stroke="${C.blue}" stroke-width="2.4" stroke-dasharray="5 5" opacity=".55"/>`)(X(DOCS[0].v, true)) : '');
    return drawBoard(ob, 236, 148, grid + (o.pin || []).map((k) => { const [v, c, dx, dy, a, w] = PINS[k], [px, py] = X(v, o.raw); return `<path d="M${MO[0]} ${MO[1]}L${px.toFixed(1)} ${py.toFixed(1)}" stroke="${c}" stroke-width="3.4"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${o.ghost ? 4 : 6.5}" fill="${c}" ${SK}/>` + tx(px + dx, py + dy, w || k, { a, z: 19 }); }).join(''), { ...o, c: ob.c }); }
  // 落とし物の写真：傘・財布・鍵の写真を貼った板。o.pick：選ばれた写真の番号（黄色い縁）
  const ART = [`<path d="M8 32a23 22 0 0 1 46 0q-5.700 -7 -11.500 0q-5.700 -7 -11.500 0q-5.700 -7 -11.500 0q-5.700 -7 -11.500 0Z" fill="#d9534a" ${SK}/><path d="M31 30V54q0 7 -8 5" fill="none" stroke="${INKC}" stroke-width="3" stroke-linecap="round"/>`,
    `<rect x="8" y="20" width="46" height="34" rx="6" fill="#5b8fd9" ${SK}/><path d="M8 30H54" stroke="${INKC}" stroke-width="1.6"/><rect x="38" y="34" width="16" height="11" rx="4" fill="#fffdf8" ${SK}/>`,
    `<circle cx="20" cy="26" r="11" fill="#e0b040" ${SK}/><circle cx="20" cy="26" r="4" fill="#fffdf8" ${SK}/><path d="M27 34L48 56M40 48l6 -6M45 53l5 -5" fill="none" stroke="${INKC}" stroke-width="4" stroke-linecap="round"/>`];
  function drawPics(ob, o = {}) { const n = o.only === undefined ? [0, 1, 2] : [o.only], W = n.length > 1 ? 222 : 104; BS = ob.s;
    return drawBoard(ob, W, 112, n.map((i, j) => { const on2 = [].concat(o.pick ?? []).includes(i), bx = 12 + j * 68; return `<g transform="translate(${bx + (n.length > 1 ? 0 : 9)} 18)"><rect x="0" y="0" width="62" height="72" rx="5" fill="#e8f0f8" stroke="${on2 ? '#d69e00' : INKC}" stroke-width="${on2 ? 5 : 1.4}"/>${ART[i]}</g>`; }).join(''), { ...o, c: ob.c }); }
  const DRAW = { man: drawMan, emb: drawEmb, map: drawMap, pics: drawPics, doc: (ob, o) => (o.as ? DRAW[o.as]({ ...ob, s: ob.s * 1.1 }, o) : face(drawDoc)(ob, o)), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => (o.pin ? drawMap(ob, o) : face(drawT)(ob, o)) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 文: 'text', 質問: 'text', 質問の文: 'text', 資料の文: 'text', '2 つの文': 'text', 似た文の組: 'pair', 埋め込みモデル: 'model', 意味の地図: 'map', 考える所: 'q', 比べ方: 'cmp', 数の並び: 'vec', 落とし物の写真: 'pics', 傘の写真: 'pics', 決める人: 'person', 仕事: 'work', 絵と文のモデル: 'mm' };
  const termOf = (id, w) => TERM_OF[w] || OB[id].term;
  const COLT = { vec: C.green, pics: C.blue, model: C.orange, mm: C.orange }; // 真ん中の物の色も、意味で決める（B-6）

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
  // 物が 2〜4 個ならぶ場面。o.hop[i]＝[[渡す物の番号, 受ける物の番号, 札, 小さい字, 色], …]：順に 1 つずつ渡る。全部渡ってから、右の表が 1 行ずつ埋まる
  // o.of(i, k, g)＝物ごとの様子。i：いまの動き、k：出した行の数、g：着いた札の数。o.rows[i]：その動きで出す行の数、o.ab[i]＝[物の番号, 真上の札, 色]
  const HALF = { man: 80, doc: 125, head: 92, any: 125, emb: 84, map: 125, pics: 118 };
  const chain = (t, q, n, o) => { let i = 0; while (i < n - 1 && t >= B(i + 1)) i++;
    const hs = (o.hop || {})[i] || [], rows = (o.rows || {})[i] || 1, b0 = i ? B(i) : 950, d = hs.length > 2 ? 270 : 390, k = stepN(t, hs.length ? b0 + hs.length * (d + 15) + 20 : i ? B(i) + 250 : 1850, rows, hs.length ? 60 : rows > 3 ? 190 : 280), g = hs.filter((h, j) => t >= b0 + (j + 1) * (d + 15) - 15).length;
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
  const EM = '埋め込みモデル', MP = '意味の地図', MM = '絵と文のモデル';
  const N_IN = names(M3(['文', EM, '式の場所'], ['考える所', EM, '比べられる物'], ['文', EM, '結婚の場所'], ['文', EM, '食堂の場所'], ['文', EM, '名刺の場所'], ['考える所', EM, '4 つの場所']));
  const N_NR = names(M3(['考える所', MP, '点の意味'], ['考える所', MP, '並べ方'], ['2 つの文', MP, '近さの点'], ['2 つの文', MP, '近さの点'], ['2 つの文', MP, '近さの点'], ['考える所', MP, '近い順']));
  const N_MD = names(M3(['文', EM, '出てくる物'], ['似た文の組', EM, '学び方'], ['似た文の組', EM, '学んだ後'], ['資料の文', EM, 'しまう並び'], ['考える所', EM, '2 つの地図'], ['質問の文', EM, '守る事']));
  const N_DM = names(M3(['文', EM, '数の個数'], ['考える所', EM, '増やすと'], ['2 つの文', EM, '1 つの数'], ['2 つの文', EM, '2 つの数'], ['考える所', EM, 'しまう量'], ['考える所', EM, '決め方']));
  const N_NO = names(M3(['数の並び', MP, 'そろえた後'], ['考える所', MP, '長さの働き'], ['数の並び', MP, '長さ 1 の並び'], ['質問の文', MP, '掛けて足した点'], ['質問の文', MP, 'そろえた点'], ['考える所', MP, '確かめる事']));
  const N_PA = names(M3(['2 つの文', MP, '見つかる？'], ['考える所', MP, '探し方の違い'], ['質問の文', MP, '式の質問'], ['質問の文', MP, 'カードの質問'], ['質問の文', MP, '品番の質問'], ['考える所', MP, '使い分け']));
  const N_PX = names([['文', MM, '落とし物の写真', '比べられる物'], ['考える所', MM, '落とし物の写真', '学んだ組'], ['文', MM, '落とし物の写真', '傘との近さ'], ['文', MM, '落とし物の写真', '残りの近さ'], ['考える所', MM, '落とし物の写真', '点の高さ'], ['仕事', MM, '落とし物の写真', '使い方']]);
  const N_CA = names(M3(['考える所', '決める人', '思い込み'], ['考える所', '決める人', '分かる事'], ['2 つの文', '決める人', '反対の文'], ['質問の文', '決める人', '無い事の質問'], ['数の並び', '決める人', '戻せた文'], ['考える所', '決める人', '決めておく事']));

  // 1：埋め込みとは
  const S_IN = { kind: 'intro', short: '埋め込みとは', title: '埋め込みとは：文の意味を、数の並びに直した物', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '埋め込みとは、文の意味を、数の並びに直した物',
    layout: Z3(['job', .84], ['emb', 1.06], ['res', .86]), metrics: { say: '直す文', ans: '置く場所' },
    now: [[0, '結論：意味を、数の並びに直す', '埋め込みとは、文の意味を、数の並びに直した物です。数の並びは、意味の地図の上の、場所になります。'],
      [B(1), '理由：数なら、近さを計算できる', 'コンピュータは、文の意味が似ているかを、字のままでは計算できません。数の並びなら、近さを計算できます。'],
      [B(2), '具体例：「結婚の休みは、7 日とする」', '「式を挙げる時、何日休める？」と比べます。大事な言葉は 1 つも重ならないのに、意味が近いので、すぐ隣です。'],
      [B(3), '具体例：「食堂は、土日が休み」', '休みの話ですが、結婚の話ではありません。「式を挙げる時」からは、少し離れた所に来ます。'],
      [B(4), '具体例：「名刺は、総務に申し込む」', '休みとは、関係の無い文です。「式を挙げる時」とは、反対の側に来ます。'],
      [B(5), '結論：だから、近さで意味を比べる', 'この回の終わりには、文の近い順を当て、言い換えに強い検索を、測った数で会社に提案できます。']],
    paras: [p('<b>結論：</b><b>埋め込み</b>とは、文の意味を、数の並びに直した物です。英語で embedding（エンベディング）と言い、文を地図の中の 1 点に「埋め込む」と見た名前です。数の並びは、ベクトルとも言います。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>前の回では、「式を挙げる時」と聞くと、同じ言葉が規程に無く、0 点で見つかりませんでした。埋め込みは、言葉ではなく意味の近さで比べるので、この外れを直せます。', B(1)),
      p('<b>具体例：</b>この回の文と数は、説明のために決めた例です。地図に描けるように、1 つの文を 2 つの数にしました。矢印の先が、その文の場所です。図の 0.9 と 0.4 は、元の数（12、5）の矢印の長さを 1 にそろえて、短く書いた数です（そろえ方はステップ 5）。本物では、関係の無い文が、いつもきれいに反対側へ来るとは限りません。', B(2)),
      p('<b>結論：</b>埋め込みは、検索のほかに、似た問い合わせをまとめる、ふだんと違う文を見つける、近い商品を勧める、という仕事にも使えます。', B(5))],
    callout: ['似た言葉との区別', '第 72 回の「単語埋め込み」は、語を 1 つずつ数の並びにします。この回の埋め込みは、文を丸ごと 1 つの並びにします。'],
    changes: [['+', '埋め込みを、意味の地図の場所として説明できる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene();
      const OUT = [['0.9', '0.4'], 0, ['0.8', '0.6'], ['0.4', '0.9'], ['−0.8', '0.6']];
      let s = chain(t, q, 6, { rows: { 0: 1, 1: 2, 2: 1, 3: 1, 4: 1, 5: 1 }, hop: { 0: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '0.9…', G]], 2: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '0.8…', G]], 3: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '0.4…', G]], 4: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '−0.8…', G]] },
        nm: N_IN,
        of: (i, k, g) => [[q2('式を挙げる時、', '何日休める？'), q2('字のまま、', '比べられる？'), q2('結婚の休みは、', '7 日とする'), q2('食堂は、', '土日が休み'), q2('名刺は、', '総務に申し込む'), q2('どれが', '近い？')][i], { lit: g === 1, out: OUT[i] && g ? OUT[i] : undefined },
          i === 1 ? T2('比べる物', '計算', [['字のまま', V(k)(0, 'できない')], ['数の並び', V(k)(1, 'できる')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : { pin: ['式', '結婚', '食堂', '名刺'].slice(0, i === 0 ? k : i === 5 ? 4 : i - 1 + k) }],
        ab: { 1: [2, '数なら、比べられる', G], 2: [2, 'すぐ、隣', G], 3: [2, '少し、離れた', O], 4: [2, '反対の側', R], 5: [2, '近い物ほど、似ている', G] } });
      s += cl(t, '埋め込み ＝ 文の意味を、数の並びに直した物', '数の並びは、意味の地図の上の場所になる', '近い物ほど、意味が似ている');
      s += reason(t, 'コンピュータは、字のままでは意味の近さを計算できないから', '数の並びなら、計算で比べられる');
      s += eg(t, 2, '結婚の休み', ['大事な言葉は、別', '→ 意味は、近い'], G) + eg(t, 3, '食堂の休み', ['休みの話だが、別の話', '→ 少し離れる'], O) + eg(t, 4, '名刺の頼み方', ['関係の無い話', '→ 反対の側'], R);
      return s; }) };

  // 2：近さの測り方（コサイン類似度）
  const S_NR = { kind: 'mech', short: '近さを測る', title: '近さの測り方：向きが、どれだけそろうか', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '2 つの埋め込みの近さは、向きのそろい方（コサイン類似度）で測る',
    layout: Z3(['job', .84], ['map', .84], ['res', .84]), metrics: { say: '比べる文', ans: '近さの点' },
    now: [[0, '結論：向きのそろい方で測る', '近さは、2 つの矢印の向きのそろい方で測ります。これがコサイン類似度で、1 に近いほど似ています。'],
      [B(1), '理由：点にすると、順に並べられる', '地図を目で見るだけでは、何千もの文を比べられません。1 つの点にすると、近い順に並べられます。'],
      [B(2), '具体例：「式」と「結婚」', '「式を挙げる時、何日休める？」と「結婚の休みは、7 日とする」は、ほぼ同じ向きで、0.97 です。'],
      [B(3), '具体例：「式」と「食堂」', '「食堂は、土日が休み」とは、向きが少し開きます。0.71 で、結婚より低い点です。'],
      [B(4), '具体例：「式」と「名刺」', '「名刺は、総務に申し込む」とは、反対の側を向きます。点は −0.51 で、一番低くなりました。'],
      [B(5), '結論：だから、点の高い順に並べる', '近い順は、結婚、食堂、名刺です。意味で探す時は、この点の高い文から取り出します。']],
    paras: [p('<b>結論：</b><b>コサイン類似度</b>は、第 24 回で学んだ測り方です。同じ向きなら 1、直角なら 0、反対向きなら −1 になります。', 0),
      p('<b>理由：</b>人は、地図の上の 2 つの点を見て「近い」と言えます。しかし、本物の並びは数が何百個もあり、絵に描けません。計算なら、数が何個あっても同じ式で測れます。', B(1)),
      p('<b>具体例：</b>計算は、同じ番目の数どうしを掛けて足し、2 つの矢印の長さで割ります。「式」は（12、5）で長さ 13、「結婚」は（4、3）で長さ 5 です。図の 0.9、0.4 や 0.8、0.6 は、この矢印の長さを 1 にそろえた数で、向きは同じです。12 × 4 ＋ 5 × 3 ＝ 63 を、13 × 5 ＝ 65 で割ると、0.97 になります。', B(2)),
      p('<b>結論：</b>点の高さは、モデルごとに違います。本物のモデルでは、関係の無い文どうしでも、0 より高い点が出る事があります。同じモデルの中で、順を比べます。', B(5))],
    callout: ['間違えやすい所', '「0.97 だから、97% の確率で正しい」ではありません。点は、向きのそろい方です。答えが正しい確率ではありません。'],
    changes: [['+', '2 つの文の近さを、点で比べて並べられる']],
    draw: fixed((t) => { const q = D3('job', 'map', 'res'); if (!q) return scene();
      const two = (w, v, c) => (k) => T2('式と', '点', [[w, V(k)(0, v)]], { hl: k - 1, [c]: k ? [[0, 1]] : [] });
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 1, 3: 1, 4: 1, 5: 3 }, hop: { 2: [[0, 1, '2 つの文', '紙', U], [1, 2, '向き', '近い', G]], 3: [[0, 1, '2 つの文', '紙', U], [1, 2, '向き', '開く', O]], 4: [[0, 1, '2 つの文', '紙', U], [1, 2, '向き', '反対', R]] },
        nm: N_NR,
        of: (i, k, g) => [[q2('どれだけ', '似ている？'), q2('何千もの文を、', '比べるには？'), q2('式を挙げる時', '結婚の休み'), q2('式を挙げる時', '食堂の休み'), q2('式を挙げる時', '名刺の頼み方'), q2('どれから', '取り出す？')][i], { pin: i < 2 ? ['式', '結婚', '食堂', '名刺'] : i === 5 ? ['式', '結婚', '食堂', '名刺'] : g ? ['式', ['結婚', '食堂', '名刺'][i - 2]] : ['式'] },
          i === 0 ? T2('向き', '点', [['同じ', V(k)(0, '1')], ['直角', V(k)(1, '0')], ['反対', V(k)(2, '−1')]], { hl: k - 1 }) : i === 1 ? T2('比べ方', '何千の文', [['目で見る', V(k)(0, 'できない')], ['点にする', V(k)(1, '並べられる')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 5 ? T2('近い順', '点', [['結婚', V(k)(0, f2(cos(QS[0].v, DOCS[0].v)))], ['食堂', V(k)(1, f2(cos(QS[0].v, DOCS[1].v)))], ['名刺', V(k)(2, f2(cos(QS[0].v, DOCS[2].v)))]], { hl: 0, good: k ? [[0, 1]] : [] }) : two(['結婚', '食堂', '名刺'][i - 2], f2(cos(QS[0].v, DOCS[i - 2].v)), i === 4 ? 'bad' : 'good')(k)],
        ab: { 1: [2, '点なら、並べられる', G], 2: [2, 'ほぼ、同じ向き', G], 3: [2, '少し、開く', O], 4: [2, '反対の側', R], 5: [2, '高い順に、取り出す', C.teal] } });
      s += cl(t, '近さ ＝ 2 つの矢印の、向きのそろい方（コサイン類似度）', '同じ向きは 1、直角は 0、反対は −1', '正しい確率では、ない');
      s += reason(t, '目で見るだけでは、何千もの文を比べられないから', '1 つの点にすると、近い順に並べられる');
      s += eg(t, 2, '式と結婚', ['ほぼ同じ向き', '→ 0.97'], G) + eg(t, 3, '式と食堂', ['少し開く', '→ 0.71'], O) + eg(t, 4, '式と名刺', ['反対の側', '→ −0.51'], R);
      return s; }) };

  // 3：埋め込みモデル
  const S_MD = { kind: 'mech', short: 'モデル', title: '埋め込みモデル：文を渡すと、数の並びが返る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '埋め込みモデルとは、文を渡すと、埋め込み（数の並び）を返すモデル',
    layout: Z3(['job', .84], ['emb', 1.06], ['res', .84]), metrics: { say: '渡す文', ans: '返る物' },
    now: [[0, '結論：文を、数の並びに直すモデル', '埋め込みモデルとは、文を渡すと、数の並びを返すモデルです。LLM と違い、答えの文は作りません。'],
      [B(1), '理由：似た文を、近くに置くように学ぶ', '似た意味の文の組を、たくさん学んであるからです。似た組は近く、違う文は遠くなるように、中の数を直します。'],
      [B(2), '具体例：1 つの組で学ぶ', '学ぶ前は 0.20 だった「式を挙げる」と「結婚する」が、組で学んだ後は 0.97 に近付きました。'],
      [B(3), '具体例：資料を、前もって直す', '会社の資料 3 つを、前もって数の並びに直し、しまっておきます。質問が来た時に直すのは、質問だけです。'],
      [B(4), '具体例：別のモデルの並びと比べる', 'モデルが違うと、地図も違います。別のモデルで作った並びとは比べられず、資料を全部、作り直します。'],
      [B(5), '結論：だから、質問も資料も同じモデルで', '資料と質問は、必ず同じモデルで直します。モデルを替える時は、全部の資料を作り直す費用も見ます。']],
    paras: [p('<b>結論：</b><b>埋め込みモデル</b>は、LLM とは別に用意するモデルです。文を 1 語ずつ作らないので、答えの文を書かせるより、速く安く済む事が多いです。', 0),
      p('<b>理由：</b>2019 年の論文は、1 万の文から一番似た組を探す仕事を比べました。2 つの文を毎回一緒に読ませる作り方では約 65 時間、文ごとに埋め込みを作って比べる作り方では約 5 秒でした。文ごとに 1 度だけ直せばよいからです。', B(1)),
      p('<b>具体例：</b>0.20 と 0.97 は、説明のための例です。本物のモデルは、質問とその答え、同じ意味の 2 つの文など、とても多くの組で学びます。', B(2)),
      p('<b>結論：</b>同じ会社のモデルでも、版が変わると、並びを比べられなくなる事があります。使っているモデルの名前と版を、並びと一緒にしまっておきます。', B(5))],
    callout: ['似た言葉との区別', 'LLM は、文を読んで文を作ります。埋め込みモデルは、文を読んで数の並びを返します。RAG では、探す所が埋め込みモデル、答える所が LLM です。'],
    changes: [['+', '埋め込みモデルの役目を、LLM と分けて説明できる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 3, 4: 2, 5: 2 }, hop: { 0: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '0.9…', G]], 1: [[0, 1, '似た組', '紙', U]], 2: [[0, 1, '似た組', '紙', U]], 3: [[0, 1, '資料', '紙', U], [1, 2, '数の並び', '0.8…', G]], 5: [[0, 1, '質問', '？', U], [1, 2, '数の並び', '0.9…', G]] },
        nm: N_MD,
        of: (i, k, g) => [[q2('式を挙げる時、', '何日休める？'), q2('式を挙げる', '結婚する'), q2('式を挙げる', '結婚する'), q2('結婚・食堂・', '名刺の資料'), q2('別のモデルに', '替えたい'), q2('式を挙げる時、', '何日休める？')][i], { lit: g === 1 || (i < 3 && i > 0 && g > 0), out: g && (i === 0 || i === 5) ? ['0.9', '0.4'] : g && i === 3 ? ['0.8', '0.6'] : undefined },
          ((v) => (i === 0 ? T2('モデル', '返す物', [['LLM', v(0, '答えの文')], ['埋め込み', v(1, '数の並び')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('学ぶ組', '置く所', [['似た文', v(0, '近く')], ['違う文', v(1, '遠く')]], { hl: k - 1 }) : i === 2 ? T2('式と結婚', '近さ', [['学ぶ前', v(0, '0.20')], ['学んだ後', v(1, '0.97')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 3 ? T2('資料', '並び', [['結婚', v(0, '0.8、0.6')], ['食堂', v(1, '0.4、0.9')], ['名刺', v(2, '−0.8、0.6')]], { hl: k - 1 }) : i === 4 ? T2('並びの元', '比べる', [['同じモデル', v(0, 'できる')], ['別のモデル', v(1, 'できない')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : T2('直す物', 'モデル', [['資料', v(0, '同じ物')], ['質問', v(1, '同じ物')]], { hl: [0, 1].slice(0, k), good: [[0, 1], [1, 1]].slice(0, k) })))(V(k))],
        ab: { 1: [2, '組で、置き方を学ぶ', O], 2: [2, '組が、近付いた', G], 3: [2, '前もって、しまう', G], 4: [2, '地図が、別になる', R], 5: [2, '同じモデルで、直す', C.teal] } });
      s += cl(t, '埋め込みモデル ＝ 文を渡すと、数の並びを返すモデル', '答えの文は作らない', '質問も資料も、同じモデルで');
      s += reason(t, '似た意味の文の組をたくさん学び、似た組を近くに置くから', '違う文は、遠くに置くように学ぶ');
      s += eg(t, 2, '組で学ぶ', ['式を挙げる・結婚する', '→ 0.20 から 0.97'], G) + eg(t, 3, '前もって直す', ['資料は、先に直す', '→ 後は質問だけ'], U) + eg(t, 4, '別のモデル', ['地図が違う', ['→ 全部、作り直す', R]], R);
      return s; }) };

  // 4：次元数
  const S_DM = { kind: 'mech', short: '次元数', title: '次元数：1 つの埋め込みに入る、数の個数', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '次元数とは、1 つの埋め込みに入っている、数の個数',
    layout: Z3(['job', .84], ['emb', 1.06], ['res', .84]), metrics: { say: '変える物', ans: '変わる事' },
    now: [[0, '結論：並びに入る、数の個数', '次元数とは、1 つの埋め込みに入っている、数の個数です。この回の地図は 2、本物は数百から数千です。'],
      [B(1), '理由：細かさと、しまう量が変わる', '数が多いほど、細かい違いを置き分けられます。その分、しまう量と、比べる計算が増えます。'],
      [B(2), '具体例：数が 1 つだけ', '地図の縦の場所だけで表すと、結婚の休みも名刺の頼み方も 0.6。同じ場所になり、区別できません。'],
      [B(3), '具体例：数を 2 つにする', '横の場所も足すと、結婚は 0.8、名刺は −0.8。2 つの文を、別の場所に置けました。'],
      [B(4), '具体例：100 万の文をしまう', '3,072 個の数なら約 12 GB、768 個なら約 3 GB です。個数を 4 分の 1 にすると、量も 4 分の 1 です。'],
      [B(5), '結論：だから、多ければ良いではない', '多くしても、当たりがほとんど増えない事もあります。自分の資料で測り、足りる中で小さい物を選びます。']],
    paras: [p('<b>結論：</b><b>次元数</b>の「次元」は、並びの中の、数の置き場所の事です。2027 年 1 月に見た公式の案内では、3,072 や 1,536 が標準のモデルがありました。', 0),
      p('<b>理由：</b>縦と横は、地図に描くための例です。本物の並びでは、数百の方向があり、1 つずつの数に、人が読める名前は付いていない事が多いです。', B(3)),
      p('<b>具体例：</b>数 1 つを 4 バイトでしまうと、3,072 × 4 × 100 万で、約 12 GB です。探すための目次を足すと、もっと増えます。', B(4)),
      p('<b>結論：</b>並びの後ろの数を捨てて、個数を減らしても使えるように学んだモデルもあります（2022 年の論文の作り方）。そうでないモデルで減らすと、意味が崩れます。減らしてよいかは、モデルの説明で確かめます。', B(5))],
    callout: ['間違えやすい所', '「次元数が大きいモデルほど、正しく探せる」とは限りません。学んだ文や、使う言語の方が、大きく効く事もあります。'],
    changes: [['+', '次元数を変えると、細かさと費用がどう変わるかを言える']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 0: [[0, 1, '文', '紙', U], [1, 2, '数の並び', '0.9…', G]], 2: [[0, 1, '2 つの文', '紙', U], [1, 2, '数が 1 つ', '0.6', O]], 3: [[0, 1, '2 つの文', '紙', U], [1, 2, '数が 2 つ', '0.8…', G]] },
        nm: N_DM,
        of: (i, k, g) => [[q2('式を挙げる時、', '何日休める？'), q2('数を', '増やすと？'), q2('結婚の休み', '名刺の頼み方'), q2('結婚の休み', '名刺の頼み方'), q2('100 万の文を、', 'しまうには？'), q2('次元数は、', '多いほど良い？')][i], { lit: g === 1, out: g && i === 0 ? ['0.9', '0.4'] : undefined },
          ((v) => (i === 0 ? T2('地図', '数の個数', [['この回', v(0, '2')], ['本物', v(1, '数百〜数千')]], { hl: k - 1 }) : i === 1 ? T2('見る所', '増やすと', [['細かさ', v(0, '上がる')], ['しまう量', v(1, '増える')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('文', '縦の数', [['結婚', v(0, '0.6')], ['名刺', v(1, '0.6')]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k) }) : i === 3 ? T2('文', '横の数', [['結婚', v(0, '0.8')], ['名刺', v(1, '−0.8')]], { hl: k - 1, good: [[0, 1], [1, 1]].slice(0, k) }) : i === 4 ? T2('数の個数', '量', [['3,072', v(0, `約 ${Math.round(gb(3072, 1e6))} GB`)], ['768', v(1, `約 ${Math.round(gb(768, 1e6))} GB`)]], { hl: k - 1 }) : T2('順', 'する事', [['1', v(0, '自分で測る')], ['2', v(1, '小さい方を選ぶ')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '良い事と、増える物', O], 2: [2, '区別、できない', R], 3: [2, '区別、できた', G], 4: [2, '量は、4 分の 1', G], 5: [2, '測って、決める', C.teal] } });
      s += cl(t, '次元数 ＝ 1 つの埋め込みに入っている、数の個数', 'この回の地図は 2、本物は数百〜数千', '多ければ良い、ではない');
      s += reason(t, '多いほど細かい違いを置き分けられるが、しまう量と計算も増えるから', '細かさと費用の、釣り合いで決める');
      s += eg(t, 2, '数が 1 つ', ['縦だけだと、どちらも 0.6', ['→ 区別できない', R]], R) + eg(t, 3, '数が 2 つ', ['横の 0.8 と −0.8 を足す', '→ 区別できる'], G) + eg(t, 4, '100 万の文', ['3,072 個は約 12 GB', '→ 768 個は約 3 GB'], O);
      return s; }) };

  // 5：正規化
  const S_NO = { kind: 'mech', short: '正規化', title: '正規化：矢印の長さを、1 にそろえる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '正規化とは、向きを変えずに、矢印の長さを 1 にそろえる事',
    layout: Z3(['job', .84], ['map', .84], ['res', .84]), metrics: { say: '比べる並び', ans: '一番の資料' },
    now: [[0, '結論：長さを、1 にそろえる', '正規化とは、向きを変えずに、矢印の長さを 1 にそろえる事です。数の個数も、意味を表す向きも変わりません。'],
      [B(1), '理由：長い矢印が、得をしてしまう', '掛けて足すだけで、速く比べる道具があります。矢印の長さがばらばらだと、向きが違っても、長い矢印の点が高くなります。'],
      [B(2), '具体例：（4、3）をそろえる', '（4、3）の矢印は、長さ 5 です。どちらの数も 5 で割ると（0.8、0.6）。ステップ 1 の図と同じ数で、長さは 1 です。'],
      [B(3), '具体例：そろえずに比べる', '「式を挙げる時」と掛けて足すと、結婚は 63、食堂は 120。食堂が一番になり、外れました。'],
      [B(4), '具体例：そろえてから比べる', '長さを 1 にすると、結婚は 0.97、食堂は 0.71 です。掛けて足すだけで、コサイン類似度と同じ点になります。'],
      [B(5), '結論：だから、そろっているかを確かめる', '初めから長さ 1 で返すモデルも多くあります。数の個数を減らした後は、もう一度そろえます。']],
    paras: [p('<b>結論：</b><b>正規化</b>という言葉は、第 49 回では、学ぶ途中で層を通る値の大きさをそろえる意味でした。埋め込みの正規化は、矢印の長さを 1 にする事です。数の個数を減らす事ではありません。', 0),
      p('<b>理由：</b>矢印の長さは、それぞれの数を 2 回掛けて足し、その平方根を取った物です。（4、3）なら、16 ＋ 9 ＝ 25 の平方根で 5 です。', B(2)),
      p('<b>具体例：</b>「式」は（12、5）、「食堂」は（5、12）です。12 × 5 ＋ 5 × 12 ＝ 120 で、「結婚」（4、3）の 63 より高くなります。食堂の矢印は、長さが 13 と長いからです。', B(3)),
      p('<b>結論：</b>長さが 1 なら、コサイン類似度で並べても、まっすぐの距離の近い順で並べても、同じ順になります。どれを使うかで迷う必要が無くなります。', B(5))],
    callout: ['間違えやすい所', '「正規化すると、意味が変わる」ではありません。向きはそのままです。変わるのは長さだけなので、コサイン類似度も変わりません。'],
    changes: [['+', '正規化の要る時と、そろえ方を説明できる']],
    draw: fixed((t) => { const q = D3('job', 'map', 'res'); if (!q) return scene(); const qv = QS[0].v, [d1, d2] = DOCS.map((d) => d.v);
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 0: [[0, 1, '並び', '4、3', U], [1, 2, '長さ 1', '0.8…', G]], 2: [[0, 1, '並び', '4、3', U], [1, 2, '5 で割る', '0.8…', G]], 3: [[0, 1, '質問', '？', U], [1, 2, '掛けて足す', '120', R]], 4: [[0, 1, '質問', '？', U], [1, 2, '掛けて足す', '0.97', G]] },
        nm: N_NO,
        of: (i, k, g) => [[q2('（4、3）', '長さ 5'), q2('長さが、', 'ばらばらだと？'), q2('（4、3）', '長さ 5'), q2('式を挙げる時、', '何日休める？'), q2('式を挙げる時、', '何日休める？'), q2('長さは、', '1 になっている？')][i], i === 0 || i === 2 ? { pin: [g ? '後' : '前'], k: 17.6, raw: !g, ghost: g > 0 } : i === 1 || i === 3 ? { pin: ['式', '短い結婚', '食堂'], k: MR / 13, raw: true } : { pin: ['式', '結婚', '食堂'], one: true },
          ((v) => (i === 0 ? T2('見る所', 'そろえた後', [['長さ', v(0, '1 になる')], ['向き', v(1, 'そのまま')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('矢印', '点', [['短い矢印', v(0, '低く出る')], ['長い矢印', v(1, '高く出る')]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k) }) : i === 2 ? T2('計算', '結果', [['4 ÷ 5', v(0, '0.8')], ['3 ÷ 5', v(1, '0.6')]], { hl: k - 1, good: [[0, 1], [1, 1]].slice(0, k) }) : i === 3 ? T2('資料', '点', [['結婚', v(0, `${dot(qv, d1)}`)], ['食堂', v(1, `${dot(qv, d2)}`)]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('資料', '点', [['結婚', v(0, f2(dot(unit(qv), unit(d1))))], ['食堂', v(1, f2(dot(unit(qv), unit(d2))))]], { hl: k ? 0 : -1, good: k ? [[0, 1]] : [] }) : T2('いつ', 'する事', [['使う前', v(0, '長さを見る')], ['減らした後', v(1, 'そろえ直す')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '長いだけで、高い', R], 2: [2, '長さが、1 に', G], 3: [2, '食堂が、一番に', R], 4: [2, '結婚が、一番に', G], 5: [2, '先に、確かめる', C.teal] } });
      s += cl(t, '正規化 ＝ 向きを変えずに、矢印の長さを 1 にそろえる事', '長さで割るだけ', '意味（向き）は、変わらない');
      s += reason(t, '掛けて足すだけの道具では、長い矢印の点が高くなるから', '長さをそろえると、向きだけで比べられる');
      s += eg(t, 2, '（4、3）', ['長さ 5 で割る', '→（0.8、0.6）'], G) + eg(t, 3, 'そろえない', ['結婚 63・食堂 120', ['→ 食堂が一番', R]], R) + eg(t, 4, 'そろえる', ['結婚 0.97・食堂 0.71', '→ 結婚が一番'], G);
      return s; }) };

  // 6：言い換え
  const S_PA = { kind: 'mech', short: '言い換え', title: '言い換え：違う言葉でも、意味が近ければ見つかる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '言い換えとは、同じ意味を違う言葉で言う事。埋め込みは見つけられる',
    layout: Z3(['job', .84], ['map', .84], ['res', .84]), metrics: { say: '探す質問', ans: '見つけ方' },
    now: [[0, '結論：違う言葉でも、見つかる', '言い換えとは、同じ意味を、違う言葉で言う事です。埋め込みを使うと、言い換えた質問でも資料が見つかります。'],
      [B(1), '理由：言葉でなく、場所で比べるから', '同じ言葉の数で探すと、言葉が違えば 0 点です。埋め込みは、意味の地図の近さで比べるので、見つかります。'],
      [B(2), '具体例：「式を挙げる時、何日休める？」', '同じ言葉は 0 個でした。意味の近さなら、「結婚の休み」が 0.97 で一番に見つかります。'],
      [B(3), '具体例：「紹介カードが欲しい」', '資料にある言葉は「名刺」です。同じ言葉は 0 個でも、近さは 0.97 で、「名刺の頼み方」が見つかります。'],
      [B(4), '具体例：品番「A-100」', '「A-101」の資料も、ほとんど同じ場所に来ます。1 字違いの別の品を分けたい時は、言葉で探す方が確かです。'],
      [B(5), '結論：だから、意味と言葉を使い分ける', '話し言葉の質問は意味で、品番や名前は言葉で探します。両方を合わせる作り方は、第 124 回で作ります。']],
    paras: [p('<b>結論：</b><b>言い換え</b>は、英語で paraphrase（パラフレーズ）と言います。社員の話し言葉と、規程の書き言葉は違うので、社内の検索ではよく起きます。', 0),
      p('<b>理由：</b>言い換えの表を人が作る手もありますが、全部の言い方は書き切れません。埋め込みモデルは、たくさんの文の組から、言い方の違いを学んであります。', B(1)),
      p('<b>具体例：</b>5 つの質問で測ると、同じ言葉の数では 2 問、意味の近さでは 5 問が、正しい資料を一番に選びました。質問と数は、この回の例です。', B(3)),
      p('<b>結論：</b>品番・型番・人の名前・社内だけの略語は、埋め込みが外しやすい言葉です。意味の近さより、字が同じかどうかが大事だからです。', B(4))],
    callout: ['間違えやすい所', '「埋め込みがあれば、言葉の検索は要らない」ではありません。1 字の違いが大事な物は、言葉の検索が得意です。'],
    changes: [['+', '意味で探す質問と、言葉で探す質問を分けられる']],
    draw: fixed((t) => { const q = D3('job', 'map', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '質問', '？', U], [1, 2, '一番近い', '結婚', G]], 3: [[0, 1, '質問', '？', U], [1, 2, '一番近い', '名刺', G]], 4: [[0, 1, '質問', '？', U], [1, 2, '近い物', '2 つ', R]] },
        nm: N_PA,
        of: (i, k, g) => [[q2('式を挙げる', '結婚する'), q2('言葉が違うと、', '見つからない？'), q2('式を挙げる時、', '何日休める？'), q2('紹介カードが', '欲しい'), q2('A-100 の', '保証は？'), q2('どちらで', '探す？')][i], { pin: i === 3 ? (g ? ['カード', '名刺右'] : ['名刺右']) : i === 4 ? (g ? ['品番', '百', '百一'] : ['百', '百一']) : i === 2 ? (g ? ['式', '結婚'] : ['結婚']) : ['式', '結婚'] },
          ((v) => (i === 0 ? T2('違う言葉', '見つかる？', [['同じ言葉', v(0, '外れる')], ['意味', v(1, '見つかる')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('探し方', '比べる物', [['言葉', v(0, '同じ字')], ['埋め込み', v(1, '場所')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 2 || i === 3 ? T2('探し方', '点', [['同じ言葉', v(0, '0 個')], ['意味', v(1, f2(cos(QS[i === 2 ? 0 : 2].v, DOCS[i === 2 ? 0 : 2].v)))]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('資料', '近さ', [['A-100', v(0, f2(cos(PARTS[0], PARTS[1])))], ['A-101', v(1, f2(cos(PARTS[0], PARTS[2])))]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k) }) : T2('質問', '探し方', [['話し言葉', v(0, '意味')], ['品番・名前', v(1, '言葉')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '場所なら、比べられる', G], 2: [2, '式から、結婚へ', G], 3: [2, 'カードから、名刺へ', G], 4: [2, '別の品と、同じ点', R], 5: [2, '質問で、使い分ける', C.teal] } });
      s += cl(t, '言い換え ＝ 同じ意味を、違う言葉で言う事', '埋め込みなら、言い換えた質問でも見つかる', '品番や名前は、苦手');
      s += reason(t, '同じ言葉の数ではなく、意味の地図の近さで比べるから', '言葉が 1 つも重ならなくても、近い所にある');
      s += eg(t, 2, '式を挙げる', ['同じ言葉は 0 個', '→ 近さ 0.97'], G) + eg(t, 3, '紹介カード', ['資料の言葉は名刺', '→ 近さ 0.97'], G) + eg(t, 4, '品番 A-100', ['A-101 も同じ点', ['→ 言葉で探す', R]], R);
      return s; }) };

  // 7：絵と文を同じ地図に置く
  const S_PX = { kind: 'mech', short: '絵と文', title: '絵と文を同じ地図に置く埋め込み：文で、写真を探せる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '絵と文を、同じ地図に置く埋め込みは、文と写真の近さを直に測れる',
    layout: X4(['job', .76], ['emb', .92], ['pics', .8], ['res', .76]), metrics: { say: '探す文', ans: '近い写真' },
    now: [[0, '結論：絵も文も、同じ地図に置く', '絵と文を同じ地図に置く埋め込みとは、絵も文も、比べられる数の並びに直す物です。文で写真を探せます。'],
      [B(1), '理由：絵と説明の文を、組で学ぶから', '写真と、その説明の文の組を、たくさん学んだ専用のモデルだからです。合う組は近く、合わない組は遠くに置きます。'],
      [B(2), '具体例：「赤い傘」で、傘の写真を探す', '落とし物の写真に、説明の文は付いていません。それでも「赤い傘」との近さは、傘の写真が 0.60 で一番です。'],
      [B(3), '具体例：財布と鍵の写真', '同じ「赤い傘」と比べると、財布は 0.28、鍵は 0.00 でした。傘の写真だけが、高い点です。'],
      [B(4), '具体例：点の高さは、文どうしと違う', '文どうしの 0.97 と比べると、0.60 は低く見えます。絵と文は離れて置かれやすいので、点の線は別に決めます。'],
      [B(5), '結論：だから、写真のまま探せる', '故障の写真、図面、画面の写しを、説明を書かずに探せます。文とは別に測り、点の線を決めます。']],
    paras: [p('<b>結論：</b><b>絵と文を同じ地図に置く埋め込み</b>は、「マルチモーダル埋め込み」とも呼びます。2027 年 1 月に見た公式の案内には、文・絵・動画・音声・書類を、1 つの地図に置くモデルもありました。', 0),
      p('<b>理由：</b>2021 年の論文は、ネットで集めた、絵と文の 4 億の組で学ばせました。学ぶ事は「どの文が、どの絵に付いていたか」を当てる事だけです。それで、初めて見る物も、文で見分けられるようになりました。', B(1)),
      p('<b>具体例：</b>絵と文の並びが、同じ地図の中でも少し離れた所に集まる事は、2022 年の論文で調べられています。絵と文の点を、文どうしの点と、そのまま比べないようにします。', B(4)),
      p('<b>結論：</b>写真の中の細かい字や数は、読み落とす事があります。字が大事な書類は、字を取り出してから文として直す手も比べます（第 121 回）。', B(5))],
    callout: ['間違えやすい所', '「写真を探すには、先に 1 枚ずつ説明の文を書く」とは限りません。絵と文のモデルなら、写真をそのまま直せます。文だけの埋め込みモデルには、写真を渡せません。'],
    changes: [['+', '文で写真を探す仕組みと、点の見方を説明できる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'pics', 'res'); if (!q) return scene(); const pc = PICS.map((x) => f2(cos([1, 0], x.v)));
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 1, 3: 2, 4: 2, 5: 2 }, hop: { 0: [[0, 1, '文', '紙', U], [2, 1, '写真', '写真', U], [1, 3, '数の並び', '0.6…', G]], 1: [[2, 1, '写真と文の組', '組', U]], 2: [[0, 1, '赤い傘', '傘', U], [1, 2, '一番近い', '0.60', G]], 3: [[0, 1, '赤い傘', '傘', U], [1, 2, '比べる', '低い', O]] },
        nm: N_PX,
        of: (i, k, g) => [[q2('赤い傘'), q2('なぜ、', '比べられる？'), q2('赤い傘'), q2('赤い傘'), q2('0.60 は、', '低い？'), q2('故障の写真を', '探す')][i], { lit: g > 0 && g < 3 && i < 4, out: undefined, pic2: true }, { pick: (i === 2 || i === 3) && (g > 1 || i === 3) ? 0 : i === 4 || i === 5 ? 0 : -1 },
          ((v) => (i === 0 ? T2('渡す物', '直した物', [['文', v(0, '数の並び')], ['写真', v(1, '数の並び')]], { hl: k - 1, good: [[0, 1], [1, 1]].slice(0, k) }) : i === 1 ? T2('学ぶ組', '置く所', [['合う', v(0, '近く')], ['合わない', v(1, '遠く')]], { hl: k - 1 }) : i === 2 ? T2('写真', '近さ', [['傘', v(0, pc[0])]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : i === 3 ? T2('写真', '近さ', [['財布', v(0, pc[1])], ['鍵', v(1, pc[2])]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k) }) : i === 4 ? T2('合う組', '近さ', [['文と文', v(0, '0.97')], ['文と絵', v(1, '0.60')]], { hl: k - 1 }) : T2('順', 'する事', [['1', v(0, '別に測る')], ['2', v(1, '線を決める')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [3, '組で、学んである', O], 2: [3, '傘が、一番', G], 3: [3, '傘より、低い', R], 4: [3, '高さが、違う', O], 5: [3, '写真のまま、探す', C.teal] } });
      s += cl(t, '絵と文を同じ地図に置く埋め込み ＝ 絵も文も、比べられる並びに直す物', '文で、写真を探せる', '点の線は、文どうしと別に決める');
      s += reason(t, '写真と、その説明の文の組を、たくさん学んであるから', '合う組は近く、合わない組は遠くに置く');
      s += eg(t, 2, '傘の写真', ['文「赤い傘」と比べる', '→ 0.60 で、一番'], G) + eg(t, 3, '財布と鍵', ['財布 0.28・鍵 0.00', '→ 傘より低い'], O) + eg(t, 4, '点の高さ', ['文どうしは 0.97', '→ 線は、別に決める'], O);
      return s; }) };

  // 8：使う前の注意
  const S_CA = { kind: 'fail', short: '注意する事', title: '使う前の注意：近くても、正しいとは限らない', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '近い＝正しい でも、数だから安全 でもない。人が線と扱いを決める',
    layout: Z3(['job', .84], ['man', 1], ['res', .84]), metrics: { say: '困る場面', ans: '決める事' },
    now: [[0, '結論：近い＝正しい、ではない', '埋め込みの点が高くても、答えが正しいとは限りません。数の並びだから見られても安全、でもありません。'],
      [B(1), '理由：表しているのは、意味の近さだけ', '点が表すのは、話の中身の近さだけです。本当の事か、資料に答えがあるかは、点には入っていません。'],
      [B(2), '具体例：反対の事を言う文', '「結婚の休みは、有る」と「結婚の休みは、無い」は、話が同じなので 0.99。反対でも、近くに来る事があります。'],
      [B(3), '具体例：資料に無い事を聞く', '「家の電気代は出る？」でも、一番近い名刺の資料が 0.86 で出ます。無い時に止める線が要ります。'],
      [B(4), '具体例：数の並びから、文に戻す', '2023 年の論文は、短い文の 92% を、数の並びから元どおりに戻しました。並びが漏れると、中身も漏れます。'],
      [B(5), '結論：だから、読む・線を測る・守る', '見つけた文は読んで確かめ、点の線は自分の質問で測ります。数の並びは、元の文と同じ社外秘にします。']],
    paras: [p('<b>結論：</b>埋め込みの仕事は、候補を集める所までです。選んだ文が答えになるかは、LLM か人が読んで確かめます。並べ直す専用の道具もあります（第 125 回）。', 0),
      p('<b>理由：</b>「無い」「しない」の一言で意味が逆になっても、ほかの言葉はほとんど同じです。2025 年の論文は、多くの埋め込みモデルが、言い換えた文より、否定した文の方を近いと出す例を示しました。', B(2)),
      p('<b>具体例：</b>この回の 5 つの質問では、正しい資料の点はどれも 0.9 より上、答えの無い質問は 0.86 でした。だから 0.9 で線を引けます。本物では、この差が小さく、線を引いても外れが残ります。', B(3)),
      p('<b>結論：</b>戻せたのは、32 トークン（語のかけら 32 個）の短い文です。長い文では難しくなりますが、安全とは言えません。見てよい人・消す決まり・しまう国を、元の文と同じにします。', B(4))],
    callout: ['間違えやすい所', '「数の並びは人に読めないので、社外に出してもよい」ではありません。元の文に戻す方法が、論文で示されています。'],
    changes: [['+', '点の線・読む人・守り方を決めて、導入を提案できる']],
    draw: fixed((t) => { const q = D3('job', 'man', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '2 つの文', '紙', U], [1, 2, '比べる', '0.99', R]], 3: [[0, 1, '質問', '？', U], [1, 2, '一番近い', '名刺', R]], 4: [[0, 1, '数の並び', '0.8…', G], [1, 2, '戻した文', '紙', R]] },
        nm: N_CA,
        of: (i, k) => [[q2('点が高ければ、', '正しい？'), q2('点は、何を', '表す？'), q2('休みは、有る', '休みは、無い'), q2('家の電気代は', '出る？'), q2('0.8、0.6、', '…'), q2('会社で使う前に、', '決める事は？')][i], {},
          ((v) => (i === 0 ? T2('思い込み', '本当は', [['近い＝正しい', v(0, '違う')], ['数＝安全', v(1, '違う')]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k) }) : i === 1 ? T2('知りたい事', '点で', [['話の近さ', v(0, '分かる')], ['本当か', v(1, '分からない')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('見る所', '結果', [['近さ', v(0, f2(cos(...NOT)))], ['意味', v(1, '反対')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 3 ? T2('見る所', '結果', [['一番近い', v(0, `名刺 ${f2(rank(QS[5], { dim: 2, norm: true })[0].p)}`)], ['答え', v(1, '資料に無い')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('短い文', '割合', [['戻せた', v(0, '92%')], ['残り', v(1, '8%')]], { hl: k ? 0 : -1, bad: k ? [[0, 1]] : [] }) : T2('決める事', 'どうする', [['見つけた文', v(0, '読む')], ['点の線', v(1, '測る')], ['数の並び', v(2, '社外秘')]], { hl: [0, 1, 2].slice(0, k) })))(V(k))],
        ab: { 1: [2, '近さだけが、分かる', O], 2: [2, '反対なのに、近い', R], 3: [2, '無いのに、出てくる', R], 4: [2, '中身が、戻る', R], 5: [2, '3 つを、先に決める', C.teal] } });
      s += cl(t, '近い＝正しい でも、数だから安全 でもない', '埋め込みは、候補を集める所まで', '読む・線を測る・守る、を決める');
      s += reason(t, '点が表すのは、意味の近さだけだから', '本当の事か、答えがあるかは、点に入っていない');
      s += eg(t, 2, '反対の文', ['「有る」と「無い」', ['→ 近さ 0.99', R]], R) + eg(t, 3, '無い事の質問', ['電気代を聞いた', ['→ 名刺が 0.86', R]], R) + eg(t, 4, '元に戻す', ['短い文の 92%', ['→ 中身が漏れる', R]], R);
      return s; }) };

  // 9：まとめ
  const MATOME = [['埋め込み', '文の意味を数の並びに直した物。近さは向きのそろい方で測る'], ['埋め込みモデル', '文を渡すと数の並びを返す。質問も資料も同じモデルで'], ['次元数', '並びに入る数の個数。細かさと、しまう量の釣り合いで選ぶ'], ['正規化', '向きを変えずに矢印の長さを 1 に。掛けて足すだけで比べられる'], ['言い換えと、絵と文', '違う言葉でも、写真でも、意味が近ければ見つかる'], ['使う前の注意', '近い＝正しい、ではない。読む・線を測る・社外秘で守る']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：埋め込みとは、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '文の意味を数の並びに直し、近さで探し、読んで確かめる',
    layout: { job: [168, 440, .78], emb: [500, 440, .96], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：埋め込み', '埋め込みは、文の意味を、数の並びに直した物です。近さは、向きのそろい方（コサイン類似度）で測ります。'],
      [B(1), '要点 2：埋め込みモデル', '埋め込みモデルは、文を渡すと数の並びを返します。質問も資料も、同じモデルで直します。'],
      [B(2), '要点 3：次元数', '次元数は、並びに入る数の個数です。多いほど細かく置けますが、しまう量と計算も増えます。'],
      [B(3), '要点 4：正規化', '正規化は、向きを変えずに、矢印の長さを 1 にする事です。掛けて足すだけで、正しく比べられます。'],
      [B(4), '要点 5：言い換えと、絵と文', '言い換えた質問でも、意味が近ければ見つかります。絵と文を同じ地図に置けば、文で写真も探せます。'],
      [B(5), '要点 6：使う前の注意', '近くても、正しいとは限りません。読んで確かめ、点の線を測り、数の並びも社外秘として守ります。']],
    paras: [p('<b>埋め込み</b>は、RAG の「検索」を強くする部品です。同じ言葉の数で外れた質問を、意味の近さで拾います。', 0),
      p('会議では、「式を挙げる時、何日休める？」で規程が見つかる所を見せます。その後に、5 問が 2 問から 5 問に増えたような、測った数を見せます。数は、自社の質問で測った物に替えます。', B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '埋め込みの仕組みと限界を、例を使って会議で説明できる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [];
      const L = [['文', q2('式を挙げる時、', '何日休める？')], ['質問の文', q2('質問も、', '資料も')], ['考える所', q2('数の個数は、', 'いくつ？')], ['数の並び', q2('（4、3）', '長さ 5')], ['文', q2('赤い傘')], ['考える所', q2('見つかったら、', '終わり？')]][i];
      const Z = [['近い場所', { pin: on2 ? ['式', '結婚'] : ['式'] }], ['使うモデル', T2('直す物', 'モデル', [['質問と資料', v('同じ物')]], { hl: h0, good: g })], ['増える物', T2('数を増やす', '量も', [['細かくなる', v('増える')]], { hl: h0 })], ['そろえた後', T2('長さ', '並び', [['1', v('0.8、0.6')]], { hl: h0, good: g })], ['一番近い物', T2('探した物', '近さ', [['傘の写真', v('0.60')]], { hl: h0, good: g })], ['決める事', T2('見つけた文', 'する事', [['候補', v('読む')]], { hl: h0, good: g })]][i];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: { job: { ...L[1], term: termOf('job', L[0]) }, emb: { lit: on2, pic2: i === 4, term: i === 4 ? 'mm' : 'model' }, res: Z[1] } });
      const N = [L[0], i === 4 ? MM : EM, Z[0]];
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, N[j], { op: nameIn(), dot: COLT[termOf(ob.id, N[j])] || ob.c, size: 17 })), s);
      const NT = [['① 埋め込み', ['意味を、数の並びに', '近い物ほど似ている'], O], ['② モデル', ['文 → 数の並び', '質問も資料も同じ物'], O], ['③ 次元数', ['数の個数', '細かさと量の釣り合い'], U], ['④ 正規化', ['矢印の長さを 1 に', '向きはそのまま'], G], ['⑤ 言い換え・絵', ['違う言葉でも見つかる', '文で写真も探せる'], G], ['⑥ 注意', ['近い＝正しい ではない', '読む・測る・守る'], R]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_IN, S_NR, S_MD, S_DM, S_NO, S_PA, S_PX, S_CA, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const QCUT = { 1: q2('式を挙げる時、', '何日休める？'), 2: q2('食堂の休みは', 'いつ？'), 3: q2('紹介カードが', '欲しい'), 4: q2('ランチが出ない', '日はいつ？'), 5: q2('結婚の休みは', '何日？'), 6: q2('家の電気代は', '出る？') };
  const pt = (c, x) => (c.word ? `${x} 個` : c.norm ? f2(x) : `${x < 0 ? '−' : ''}${Math.abs(x)}`);

  // ---- 試す：探し方・次元数・正規化を動かし、5 つの質問で正しい資料を選べるかを見る ----
  const r1 = (x) => Math.round(x);
  const at3 = (p) => { const c = { word: !r1(p.w), dim: r1(p.d), norm: !!r1(p.n) }, q = QS[Math.max(0, Math.min(4, r1(p.q) - 1))]; return { c, q, r: rank(q, c), top: pick(q, c), n: good(c).length }; };
  // 当たり外れのわけ。点が並んで選べない時と、選んで外れた時と、矢印が長いだけで当たった時を分ける
  const labWhy = (p) => { const b = at3(p); return b.top === b.q.want ? (b.c.word ? ['同じ言葉が、資料にある'] : pick(b.q, { ...b.c, norm: true }) !== b.q.want ? ['長い矢印が、たまたま正しい', '→ 正規化して確かめる'] : ['意味が、一番近い']) : b.c.word ? ['同じ言葉が、0 個', '→ 意味の近さで探す'] : !b.top ? ['点が同じで、選べない', '→ 次元数を増やす'] : ['長い矢印の点が、高い', '→ 正規化する']; };
  const sw = (a, b) => (x) => (r1(x) ? b : a);
  const lab = { title: '探し方を変えて、5 つの質問で正しい資料を選べるかを比べる', cam: CAM, layout: {},
    intro: '5 つの質問に合う資料を、3 つの中から選びます。「探し方」を「意味の近さ」にすると、埋め込みの近さで選びます。次元数と正規化は、意味の近さの時だけ効きます。文と数は、説明のための例です。',
    params: [{ k: 'w', label: '探し方', min: 0, max: 1, step: 1, v: 0, unit: '', show: sw('同じ言葉の数', '意味の近さ') }, { k: 'd', label: '次元数', min: 1, max: 2, step: 1, v: 2, unit: '', show: (x) => `${r1(x)}` }, { k: 'n', label: '正規化', min: 0, max: 1, step: 1, v: 1, unit: '', show: sw('しない', 'する') }, { k: 'q', label: '質問', min: 1, max: 5, step: 1, v: 1, unit: '', show: (x) => `${r1(x)}：${QS[r1(x) - 1].w}` }],
    results(p) { const b = at3(p); return [['5 問で正しい', `${b.n} 問`, 'ans'], ['選んだ資料', b.top || '選べない', 'say'], ['正しい資料', b.q.want]]; },
    preds: [{ q: '「探し方」を「同じ言葉の数」から「意味の近さ」に変える。5 問で正しい数は？', opts: ['2 問のまま変わらない', '2 問から 5 問に増える', '2 問から 0 問に減る'], ans: 1, why: '言い換えた 3 つの質問は、同じ言葉が 0 個。意味の近さなら、どれも正しい資料が一番になる。', tryit: '「探し方」だけを「意味の近さ」にする' },
      { q: '「意味の近さ」のまま、「正規化」を「しない」にする。5 問で正しい数は？', opts: ['5 問のまま変わらない', '5 問から 0 問に減る', '5 問から 3 問に減る'], ans: 2, why: '食堂の矢印は長いので、掛けて足した点が高くなる。結婚の休みを聞いた 2 問で、食堂が一番になってしまう。', tryit: '「正規化」を「しない」にして、質問を 1 と 5 にする' }],
    draw: inked((p) => { const b = at3(p), y = 440, ok = b.top === b.q.want;
      return lk(290, 404, 464) + lk(600, 690, 464) + thing('job', 180, y, .84, { ...QCUT[b.q.n], term: 'text' }) + thing('emb', 500, y, 1.06, { lit: !b.c.word, out: b.c.word ? undefined : b.c.dim > 1 ? ['2 つ', 'の数'] : ['1 つ', 'の数'], term: 'model' }) + thing('res', 820, y, .84, T2('資料', b.c.word ? '同じ言葉' : '点', b.r.map((x) => [x.d.n.slice(0, 2), pt(b.c, x.p)]), { hl: b.top ? 0 : -1, good: ok ? [[0, 1]] : [], bad: ok ? [] : [[0, 1]] })) +
        namer('job', 180, 550, '質問の文') + namer('emb', 500, 550, EM) + namer('res', 820, 550, '点の高い順') +
        note(20, 40, 560, `質問 ${b.q.n}：${b.q.w}`, [`選んだ資料：${b.top || '選べない'}`, `正しい資料：${b.q.want}`], ok ? G : R) + note(600, 40, 380, ok ? '正しい' : '外れた', labWhy(p), ok ? G : R); }) };

  // ---- やってみる：言葉と意味で測り比べ、外れたわけを直し、点の線を決める（この頁の中だけの模擬）。最後に、提案の紙が残る ----
  const has = (o, k) => Object.hasOwn(o, k);
  const cOf = (s) => ({ word: false, dim: 2, norm: !!s.f.norm });
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '総務の課長', req: '社内の検索で「式を挙げる時、何日休める？」と打っても、規程が出ない。言い換えに強い検索を入れると良くなるのかを、5 つの質問で確かめてほしい。外れたら直し、資料に無い事を聞かれた時の線も決めて、会議に出す提案を 1 枚にして。',
    cards: ['embed 1', 'near 1', 'test 言葉', 'test 意味', 'fix 次元', 'fix モデル', 'fix 正規化', 'near 6', 'line 0.5', 'line 0.9', 'line 0.99', 'list', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '「式を挙げる時、何日休める？」に近い順を予想してから、3 つの資料と比べる（near 1）', ok: (s) => !!s.f.near }, { t: '5 問のうち何問が正しいかを予想してから、言葉と意味で測る（test 言葉、test 意味）', ok: (s) => !!(s.f.tw && s.f.tm) }, { t: '意味で外れたわけを予想してから、直して測り直す（fix 直し方、test 意味）', ok: (s) => !!s.f.t5 }, { t: '資料に無い質問の点を予想してから、止める線を決める（near 6、line 点）', ok: (s) => !!s.f.line }, { t: '会議で聞かれる事を予想してから、提案を紙にする（sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物のモデルにはつながない。まず embed 1', k: 'd' }], hist: [], f: {}, q: 0 }),
    metrics: (s) => ({ say: '5 つの質問', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.f.line ? '止める線' : s.f.t5 ? '直した' : s.f.tm ? '測った' : s.f.near ? '近い順' : '比べる前') : '比べる前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、,]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }); let m;
      const todo = () => (!s.f.near ? 'near 1 で、3 つの資料と比べる' : !s.f.tw ? 'test 言葉 で、同じ言葉の数で測る' : !s.f.tm ? 'test 意味 で、意味の近さで測る' : !s.f.norm ? 'fix で、直す（次元・モデル・正規化 のどれか）' : !s.f.t5 ? 'test 意味 で、もう一度測る' : !s.f.n6 ? 'near 6 で、資料に無い質問の点を見る' : !s.f.line ? 'line で、止める線を決める（例：line 0.5）' : s.f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      const NUM = (v) => `（${v.map((x) => (x < 0 ? `−${-x}` : x)).join('、')}）`;
      m = /^(embed|near) (\d+)$/.exec(c);
      if (m) { const q = QS[Number(m[2]) - 1]; if (!q) return next(o('質問の番号は 1〜6。list で一覧が出る', 'e')); s.q = q.n;
        if (m[1] === 'embed') return next(o(`文：${q.w}`, 'h'), o(`埋め込み：${NUM(q.v)}　長さ ${len(q.v)}`), o(`長さを 1 にそろえると：（${unit(q.v).map(f2).join('、')}）`), step());
        if (q.n === 1) s.f.near = true; if (q.n === 6) s.f.n6 = true;
        return next(o(`近い順（コサイン類似度）：${q.w}`, 'h'), ...rank(q, { dim: 2, norm: true }).map((x, i) => o(`${i + 1}. ${x.d.n}　${f2(x.p)}`)), ...(q.want ? [] : [o('正しい資料は、無い。それでも、一番近い物は出る', 'e')]), step()); }
      if (c === 'list') return next(...QS.map((q) => o(`${q.n}. ${q.w}${q.want ? '' : '（資料に無い）'}`)), step());
      m = /^test (言葉|意味)$/.exec(c);
      if (m) { if (!s.f.near) return early(); const word = m[1] === '言葉', cf = word ? { word: true } : cOf(s), ok = good(cf); s.f[word ? 'tw' : 'tm'] = true; if (!word && s.f.norm) s.f.t5 = true; s.q = s.q || 1; s.m = word ? 'w' : 'm';
        return next(o(word ? '同じ言葉の数で、5 問を探した' : `意味の近さで、5 問を探した（掛けて足すだけの道具。長さは、${s.f.norm ? '1 にそろえた' : 'そろえていない'}）`, 'h'), o(`正しい：${ok.length} 問`), ...QS.filter((q) => q.want && !ok.includes(q.n)).map((q) => { const r = rank(q, cf); return o(`外れ ${q.n}. ${q.w} → ${word ? '同じ言葉が 0 個' : `${r[0].d.n} ${pt(cf, r[0].p)}、${r[1].d.n} ${pt(cf, r[1].p)}`}`, 'e'); }), step()); }
      if (/^test/.test(c)) return next(o('例：test 言葉（同じ言葉の数）、test 意味（意味の近さ）', 'd'));
      m = /^fix (\S+)$/.exec(c);
      if (m) { if (!['次元', 'モデル', '正規化'].includes(m[1])) return next(o('直し方は 次元・モデル・正規化 のどれか。例：fix 次元', 'e')); if (!s.f.tw || !s.f.tm) return early();
        const FACT = `質問 1 の点は、結婚が ${dot(QS[0].v, DOCS[0].v)}、食堂が ${dot(QS[0].v, DOCS[1].v)}。食堂の矢印は長さ ${len(DOCS[1].v)}、結婚は ${len(DOCS[0].v)} で、長い方の点が高く出た`;
        if (m[1] === '次元') return wrong('次元数を減らしたり増やしたりしても、ここは直らない', FACT, '長さの違いを消す直し方を選ぶ');
        if (m[1] === 'モデル') return wrong('モデルを替えるのは、まだ早い。資料も全部、作り直しになる', FACT, '長さの違いを消す直し方を選ぶ');
        s.f.norm = true; return next(o('正しい：全部の並びを、長さ 1 にそろえた', 'h'), o(`理由：${FACT}`), step()); }
      if (/^fix/.test(c)) return next(o('直し方の候補', 'h'), o('次元：並びに入る数の個数を変える'), o('モデル：別の埋め込みモデルに替える'), o('正規化：矢印の長さを 1 にそろえる'), o('# 例：fix 次元', 'd'));
      m = /^line (0?\.\d+|1(?:\.0+)?)$/.exec(c);
      if (m) { if (!s.f.t5 || !s.f.n6) return early(); const v = Number(m[1]), tops = QS.map((q) => rank(q, { dim: 2, norm: true })[0].p), cutN = tops.slice(0, 5).filter((x) => x < v).length;
        const FACT = `正しい 5 問の一番の点は ${f2(Math.min(...tops.slice(0, 5)))}〜${f2(Math.max(...tops.slice(0, 5)))}、資料に無い質問は ${f2(tops[5])}`;
        if (tops[5] >= v) return wrong(`${m[1]} では、資料に無い質問も通ってしまう`, FACT, '2 つの間に、線を引く');
        if (cutN) return wrong(`${m[1]} では、正しい ${cutN} 問まで止めてしまう`, FACT, '2 つの間に、線を引く');
        s.f.line = m[1]; return next(o(`正しい：${m[1]} より低い時は、「資料に見つかりません」と返す`, 'h'), o(`理由：${FACT}`), o('# 線の高さは、モデルと資料で変わる。自社の質問で測って決める', 'd'), step()); }
      if (/^line/.test(c)) return next(o('例：line 0.5（0 から 1 の点）', 'd'));
      if (c === 'sheet') { if (!s.f.line) return early(); s.f.sheet = true;
        return next(o('社内の検索に、意味の検索を足す提案（会議に出す形）', 'h'), o(`結論：規程の検索に、埋め込みを使う検索を足して試します。5 問で、正しい資料は、同じ言葉の数で ${good({ word: true }).length} 問 → 意味の近さで ${good(cOf(s)).length} 問です`), o('1. 仕組み', 'h'), o('埋め込みモデルで、資料と質問を数の並びに直し、近い順に選ぶ。言い換えた質問でも見つかる'), o('2. 作る時の決まり', 'h'), o('質問も資料も同じモデルで直す。正規化を済ませてから比べる'), o('3. 見つからない時', 'h'), o(`一番の点が ${s.f.line} より低ければ、「資料に見つかりません」と返す`), o('4. 苦手な事', 'h'), o('品番や名前は、言葉の検索を残す。反対の事を言う文も近く出るので、見つけた文は読んで確かめる'), o('5. 守り方', 'h'), o('数の並びは、元の文と同じ社外秘にする。見てよい人も、元の資料にそろえる'), o('6. 次にする事', 'h'), o('本物の質問を 20 問より多く集め、モデルを 2 つ比べ、次元数と費用も見て決める'), o('# 文・数・線は例。自社の質問で測り直す', 'd'), o('結果：言い換えに強くなった差を、数で言える', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, q: 0, m: '' }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('embed 1〜6（数の並び）／ near 1〜6（近い順）／ test 言葉・意味 ／ fix 直し方 ／ line 点 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは embed・near・test・fix・line・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const q = s.q ? QS[s.q - 1] : null;
      return thing('job', 140, 400, .76, { ...(q ? QCUT[q.n] : q2('質問', '？')), term: 'text' }) + thing('emb', 410, 400, .95, { lit: !!q, out: q ? (s.f.norm ? unit(q.v) : q.v).map((x) => (x < 0 ? '−' : '') + (s.f.norm ? Math.abs(x).toFixed(1) : Math.abs(x))) : undefined, term: 'model' }) + thing('res', 680, 400, .78, T2('5 問で', '正しい', [['言葉', s.f.tw ? '2 問' : '？'], ['意味', s.f.tm ? '3 問' : '？'], ['直した後', s.f.t5 ? '5 問' : '？']], { hl: s.f.t5 ? 2 : s.f.tm ? 1 : s.f.tw ? 0 : -1, good: s.f.t5 ? [[2, 1]] : [] })) +
        namer('job', 140, 482, '質問の文') + namer('emb', 410, 482, EM) + namer('res', 680, 482, '測った結果') +
        note(24, 40, 772, q ? `質問 ${q.n}：${q.w}` : '質問', [q ? `近い順　${rank(q, { dim: 2, norm: true }).map((x) => `${x.d.n.slice(0, 2)} ${f2(x.p)}`).join('　')}` : 'まだ比べていない'], q ? (q.want ? G : R) : C.gray) +
        note(20, 506, 780, '決めた事', [`直し方：${s.f.norm ? '正規化' : '？'}　　止める線：${s.f.line || '？'}`], s.f.sheet ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: '意味で資料を探す時の順に並べる', items: ['資料を、埋め込みモデルで数の並びに直して、しまう', '質問が来る', '質問を、同じモデルで数の並びに直す', '質問と資料の近さを、点にする', '点の高い資料を選び、読んで確かめる'], shuffled: ['質問と資料の近さを、点にする', '資料を、埋め込みモデルで数の並びに直して、しまう', '点の高い資料を選び、読んで確かめる', '質問が来る', '質問を、同じモデルで数の並びに直す'], why: '資料は前もって直しておく。質問が来たら、質問だけを同じモデルで直し、近い順に選ぶ。' },
    { k: 'pick', q: '「埋め込み」の説明で、正しい物は？', opts: ['文の意味を、数の並びに直した物', '文に出てくる言葉の数を、数えた物', '文の字を、別の言語に直した物'], ans: 0, why: '意味の近い文が、近い場所に来るように直した数の並び。' },
    { k: 'pick', q: '「式を挙げる時、何日休める？」と、一番近い文は？', opts: ['食堂は、土日が休み', '名刺は、総務に申し込む', '結婚の休みは、7 日とする'], ans: 2, why: '0.97 で一番近い。食堂は 0.71、名刺は −0.51。同じ言葉が無くても、意味が近い。' },
    { k: 'pick', q: '近さの点が 0.97 だった。正しい読み方は？', opts: ['97% の確率で、答えが正しい', '向きが、ほぼ同じで、意味が近い', '同じ言葉が、97% ある'], ans: 1, why: 'コサイン類似度は、向きのそろい方。答えが正しい確率でも、同じ言葉の割合でもない。' },
    { k: 'pick', q: '「埋め込みモデル」が返す物は？', opts: ['数の並び', '答えの文', '資料の名前と頁'], ans: 0, why: '文を渡すと、数の並びが返る。答えの文を作るのは、LLM。' },
    { k: 'pick', q: '埋め込みモデルを、別の物に替える。資料の並びは、どうする？', opts: ['そのまま使う', '質問だけを、新しいモデルで直す', '全部の資料を、新しいモデルで作り直す'], ans: 2, why: 'モデルが違うと、地図も違う。別のモデルの並びどうしは、比べられない。' },
    { k: 'pick', q: '「次元数」を 3,072 から 768 に減らす。正しい物は？', opts: ['しまう量が、4 分の 1 になる', 'しまう量は変わらず、速さだけ上がる', '必ず、まったく探せなくなる'], ans: 0, why: '数の個数が 4 分の 1 なので、しまう量も 4 分の 1。当たりがどれだけ減るかは、自分の資料で測る。' },
    { k: 'pick', q: '「正規化」で変わる物は？', opts: ['矢印の向き', '矢印の長さ', '数の個数'], ans: 1, why: '長さを 1 にそろえる。向きはそのままなので、意味は変わらない。' },
    { k: 'pick', q: '「紹介カードが欲しい」で、名刺の資料が見つかった。わけは？', opts: ['同じ字が、入っているから', '言い換えでも、意味の場所が近いから', '人が、言い換えの表を作ったから'], ans: 1, why: '同じ言葉は 0 個。埋め込みは、意味の近さで比べるので、言い換えを見つけられる。' },
    { k: 'pick', q: '品番「A-100」の資料だけを、確かに出したい。向く手は？', opts: ['埋め込みだけで探す', '次元数を増やす', '同じ言葉で探す'], ans: 2, why: '「A-101」も、ほぼ同じ場所に来る。1 字の違いが大事な物は、言葉の検索が得意。' },
    { k: 'pick', q: '「絵と文を同じ地図に置く埋め込み」で、できる事は？', opts: ['写真の色を、直せる', '「赤い傘」という文で、傘の写真を探せる', '写真を、文より小さくしまえる'], ans: 1, why: '絵も文も、比べられる数の並びに直す。写真に説明を書いておかなくても、文で探せる。' },
    { k: 'pick', q: '資料に無い事を聞いたのに、0.86 の資料が出た。する事は？', opts: ['止める線を、自分の質問で測って決める', '0.86 は高いので、そのまま答える', '資料を、全部消す'], ans: 0, why: '無い事を聞いても、一番近い物は必ず出る。線より低ければ「見つかりません」と返す。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「社内の検索に、埋め込みを使う」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['規程の検索に、意味の近さで探す仕組みを足しましょう', 'なぜなら、社員の言葉と規程の言葉が違い、同じ言葉の検索では見つからないからです', '例えば「式を挙げる時」でも規程が見つかり、5 問の正しい数は 2 問から 5 問に増えました', 'だから、1 つの窓口で試し、見つけた文を読んで確かめながら、測って広げます'], shuffled: ['例えば「式を挙げる時」でも規程が見つかり、5 問の正しい数は 2 問から 5 問に増えました', 'だから、1 つの窓口で試し、見つけた文を読んで確かめながら、測って広げます', '規程の検索に、意味の近さで探す仕組みを足しましょう', 'なぜなら、社員の言葉と規程の言葉が違い、同じ言葉の検索では見つからないからです'], why: '結論を先に言い、わけ、測った数、次の一歩と続ける。数は、自社の質問で測った物に替える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「意味で探せるなら、いつも正しい資料が出るのですか」。一番よい答えは？', opts: ['はい、意味が分かるので、いつも正しいです', '分かりません。使ってみてください', 'いいえ。近い候補が出るだけです。読んで確かめ、自社の質問で測った数をお見せします'], ans: 2, why: '点が表すのは、近さだけ。反対の事を言う文や、無い事の質問でも、近い物は出る。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「数の並びなら、社外に置いても漏れませんよね」。一番よい答えは？', opts: ['はい、ただの数なので安全です', 'いいえ。元の文に戻す方法が示されています。元の資料と同じ社外秘として守ります', '数を見ても、だれも興味を持ちません'], ans: 1, why: '短い文の 92% を、元どおりに戻せた論文がある。見てよい人も、元の資料にそろえる。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「今の言葉の検索は、もう要らないのですか」。一番よい答えは？', opts: ['残します。話し言葉は意味で、品番や名前は言葉で探すのが確かです', '要りません。意味の検索だけにします', '意味の検索は使わず、言葉の検索だけにします'], ans: 0, why: '得意な質問が違う。両方を使い、どちらで見つかったかを測る。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 真ん中の板, その名前, 右の表]
  const QQ = q2('？');
  const yes = (h1, h2, x, w, a, bad, o = {}) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [], ...o });
  const Q_FIG = [(a) => [3, q2('会社の', '資料'), '資料の文', a ? q2('先に直す', '→ 後で比べる') : QQ, '比べ方', one('最後は', [a ? '読んで確かめる' : '？'])], (a) => [1, q2('式を挙げる時、', '何日休める？'), '文', QQ, '考える所', yes('直す前', '直した後', '文の意味', '数の並び', a)],
    (a) => [2, q2('式を挙げる時、', '何日休める？'), '質問の文', QQ, '考える所', yes('一番近い', '点', a ? '結婚' : '？', '0.97', a)], (a) => [2, q2('点は', '0.97'), '考える所', QQ, '比べ方', yes('点は', '表す物', '0.97', '向きの近さ', a)],
    (a) => [3, q2('式を挙げる時、', '何日休める？'), '文', QQ, '考える所', yes('渡す物', '返る物', '文', '数の並び', a)], (a) => [3, q2('モデルを', '替える'), '仕事', QQ, '考える所', yes('資料の並び', 'する事', '全部', '作り直す', a)],
    (a) => [4, q2('3,072 個を、', '768 個に'), '数の並び', QQ, '考える所', yes('見る物', '変わり方', 'しまう量', '4 分の 1', a)], (a) => [5, q2('（4、3）', '長さ 5'), '数の並び', QQ, '比べ方', yes('見る物', '変わる？', '長さ', '1 になる', a)],
    (a) => [6, q2('紹介カードが', '欲しい'), '質問の文', q2('名刺の', '頼み方'), '資料の文', yes('探し方', '結果', a ? '意味' : '？', '近い', a)], (a) => [6, q2('A-100 の', '保証は？'), '質問の文', QQ, '考える所', yes('探す物', '向く手', '品番', '同じ言葉', a)],
    (a) => [7, q2('赤い傘'), '文', QQ, '考える所', yes('渡す物', '探せる物', '文', '写真', a)], (a) => [8, q2('家の電気代は', '出る？'), '質問の文', q2('名刺の資料が', '0.86'), '比べ方', yes('決める物', '決め方', '止める線', '測る', a)],
    () => [6, q2('規程の', '検索'), '仕事', q2('5 つの質問で', '測った'), '比べ方', T2('探し方', '正しい', [['言葉', '2 問'], ['意味', '5 問']])], () => [8, q2('いつも', '正しい？'), '質問の文', q2('近い候補が', '出る'), '考える所', one('答え方は', ['？'])],
    () => [8, q2('数なら、', '漏れない？'), '質問の文', q2('元の文に', '戻せる'), '考える所', one('答え方は', ['？'])], () => [6, q2('言葉の検索は、', '要らない？'), '質問の文', q2('得意な質問が', '違う'), '考える所', one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans);
    return thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('tool', 500, 410, .84, { ...m, term: termOf('tool', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('tool', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '埋め込みとは', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文の意味を、数の並びに直した物。意味が近い文は、近い並びになる。' },
    model: { t: '埋め込みモデル', m: ['埋め込みモデル'], d: '文を渡すと、数の並びを返すモデル。答えの文は作らない。' },
    mm: { t: '絵と文のモデル', m: [], d: '絵も文も、同じ地図の上の、数の並びに直すモデル。文だけの埋め込みモデルとは、別の物。' },
    vec: { t: '数の並び', m: ['数の並び', 'ベクトル'], d: 'いくつかの数を、決まった順に置いた物。矢印や、地図の場所として見る事もできる。' },
    map: { t: '意味の地図', m: ['意味の地図'], d: '数の並びを、場所として見た物。近い所にある文ほど、意味が似ている。' },
    cosine: { t: 'コサイン類似度', m: ['コサイン類似度'], d: '2 つの矢印の、向きのそろい方。同じ向きは 1、直角は 0、反対は −1。' },
    dim: { t: '次元数', m: ['次元数'], d: '1 つの埋め込みに入っている、数の個数。' },
    norm: { t: '正規化', m: ['正規化'], d: '向きを変えずに、矢印の長さを 1 にそろえる事。' },
    para: { t: '言い換え', m: ['言い換え'], d: '同じ意味を、違う言葉で言う事。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    rag: { t: 'RAG', m: ['RAG'], d: '先に資料を探し、それを読ませて LLM に答えさせる仕組み。' },
    gb: { t: 'GB', m: ['GB'], d: 'しまう量の、大きい単位。写真なら、数百枚が入る量。' },
    byte: { t: 'バイト', m: ['バイト'], d: 'しまう量の、小さい単位。半角の英字 1 つが、ちょうど入る量。' },
    token: { t: 'トークン', m: ['トークン'], d: '文を、モデルが扱う小さなかけらに分けた物。' },
    secret: { t: '社外秘', m: ['社外秘'], d: '会社の外に出してはいけない物。' },
    text: { t: '文', m: [], d: '数の並びに直す前の、質問や資料の文。' },
    pair: { t: '似た文の組', m: [], d: '同じ意味の 2 つの文。モデルは、この組から置き方を学ぶ。' },
    pics: { t: '落とし物の写真', m: [], d: '総務に届いた、傘・財布・鍵の写真。説明の文は付いていない。' },
    person: { t: '決める人', m: [], d: '見つけた文を読み、点の線と守り方を決める人。' },
    work: { t: '仕事', m: [], d: '埋め込みを使う仕事。' },
    cmp: { t: '比べ方', m: [], d: '数の並びを、どう計算して比べるか。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。場所、点、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で、調べている文や並び。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る文・写真・数の並び。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-116', tab: '埋め込みとは', color: C.orange,
    kick: 'AI・機械学習 ・ 第 117 回 ／ 全 251 回', title: '埋め込み（embedding）とは',
    goal: '文の近い順を当て、言い換えに強い検索を、測った数と注意を添えて提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['文・写真', C.blue], ['埋め込みモデル', C.orange], ['結果・正しい', C.green], ['人が決める事', C.teal], ['外れた・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { QS, DOCS, PICS, PARTS, NOT, cos, dot, unit, rank, pick, good, gb, labWhy, NM, termOf, TERM_OF }, // 頁の中の計算（ai-116.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '文の意味を数の並びに直し、近さで探す。近くても正しいとは限らないので、読んで確かめ、線を測り、元の文と同じに守る' });
})();
