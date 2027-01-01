// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-117：埋め込みモデルを選ぶ（全 9 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：埋め込みモデルの公式の案内・料金・終わりの予定、公開モデルの説明の頁、日本語と多くの言語の測り比べの論文。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-116.js・ai-042.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-117.test.ts が確かめる）。2 つのモデル・8 問・当たり外れは、説明のために決めた例（本物の製品の成績ではない） ----
  // ja：日本語の言い回しを近くに置ける、en：英語の資料を近くに置ける、max：1 度に読める長さ（トークン）、dim：返す数の個数、price：100 万トークンの料金（ドル）
  const MODELS = { 甲: { n: '甲', ja: false, en: true, max: 512, dim: 1024, price: .02 }, 乙: { n: '乙', ja: true, en: false, max: 8192, dim: 768, price: .13 } };
  // need：見つけるのに要る物（ja＝日本語の言い回し、long＝長い資料の後ろ、tag＝質問の目印、en＝英語の資料）。pos：答えのある所（初めから何トークン目か）
  const QS = [{ w: '有休は何日もらえる？', d: '休暇の規程', need: '', pos: 100 }, { w: '出張の宿代はいくらまで？', d: '出張の規程', need: '', pos: 200 }, { w: '直帰してもよい？', d: '会社に戻らずに帰る時の決まり', need: 'ja', pos: 100 }, { w: 'お盆は休める？', d: '夏季休業の知らせ', need: 'ja', pos: 100 }, { w: '副業は、届けが要る？', d: '就業規則の後ろの頁', need: 'long', pos: 6000 }, { w: '保守の連絡先は？', d: '機械の手引きの後ろの頁', need: 'long', pos: 3000 }, { w: '経費は？', d: '経費の精算の決まり', need: 'tag', pos: 100 }, { w: '海外の機械の止め方は？', d: '英語の手引き', need: 'en', pos: 300 }].map((q, i) => ({ n: i + 1, ...q }));
  // 設定 c：tag＝質問用と文書用の目印を付ける、cut＝資料を先に分ける。外れたわけを返す（空＝当たり）
  const miss = (m, c, q) => (q.need === 'ja' && !m.ja ? 'ja' : q.need === 'en' && !m.en ? 'en' : !c.cut && q.pos > m.max ? 'long' : q.need === 'tag' && !c.tag ? 'tag' : '');
  const good = (m, c) => QS.filter((q) => !miss(m, c, q)).map((q) => q.n);
  const PAGES = 10000, PER = 800; // 社内の資料 1 万頁、1 頁を約 800 トークンとする
  const fee = (m) => (PAGES * PER * m.price) / 1e6; // 全部を並びに直す料金（ドル）
  const mb = (m, n = PAGES) => (m.dim * 4 * n) / 1e6; // しまう量（MB）。1 つの数は 4 バイト
  const lost = (m, c, day = 100) => (day * (QS.length - good(m, c).length)) / QS.length; // 1 日 100 件の質問のうち、外れる数
  const RAW = { tag: false, cut: false }, BEST = { tag: true, cut: true };
  const NM = []; // 各ステップの、物の名前（動きごと。最後の 1 つは結果の板）
  const names = (a) => { NM.push(a); return (i) => a[i]; };

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    job: { k: 'doc', c: C.blue, term: 'ask' },
    head: { k: 'head', c: C.orange, term: 'llm' },
    tool: { k: 'doc', c: C.orange, term: 'cmp' },
    man: { k: 'man', c: C.teal, term: 'person' },
    emb: { k: 'emb', c: C.orange, term: 'model' },
    kou: { k: 'emb', c: C.orange, term: 'kou' },
    otsu: { k: 'emb', c: C.orange, term: 'otsu' },
    long: { k: 'long', c: C.blue, term: 'long' },
    old: { k: 'shelf', c: C.blue, term: 'old' },
    neu: { k: 'shelf', c: C.purple, term: 'neu' },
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
  // 資料の棚：背の付いた本棚。o.pick：選ばれた資料の番号（光る）、o.gray：古い版の番号、o.off：外した番号
  function drawShelf(ob, o = {}) { const { x, y, s } = ob, c = ob.c; const L = localProj(x, y, s), W = 148, H = 132, HT = [44, 40, 46, 42, 45, 39, 43], CL = Array(7).fill(C.blue);
    const book = (i) => { const r = i < 4 ? 0 : 1, j = r ? i - 4 : i, bx = 14 + j * 30 + (r ? 10 : 0), b = r ? 124 : 62, on = [].concat(o.pick ?? []).includes(i), h = HT[i]; return [].concat(o.off ?? []).includes(i) ? '' : `<rect x="${bx}" y="${b - h - (on ? 4 : 0)}" width="23" height="${h}" rx="3" fill="${on ? C.yellow : [].concat(o.gray ?? []).includes(i) ? '#c9c5bb' : CL[i]}" fill-opacity="${on ? 1 : .5}" ${SK}/><path d="M${bx + 6} ${b - h + 10 - (on ? 4 : 0)}h11M${bx + 6} ${b - h + 17 - (on ? 4 : 0)}h11" stroke="${INKC}" stroke-width="1.8"/>`; };
    return base(ob, W + 20, 120, o) + rprism(rrectPts(-W / 2 - 4, -26, W + 8, 52, 10), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-W / 2, -20, W, 40, 6), 8, H, c, { topPct: 30, shadow: false }, L) +
      onFront(L, -W / 2, 20, H + 8, s, `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="4" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${HT.map((h, i) => book(i)).join('')}<path d="M6 64H${W - 6}M6 126H${W - 6}" stroke="${INKC}" stroke-width="3.4"/>`); }
  // 長い資料：10 頁を並べた板。o.read：読めた頁の数（途中までなら小数）、o.mark：答えのある頁の番号（黄色）。読まれない所は灰色
  function drawLong(ob, o = {}) { BS = ob.s; const R0 = o.read ?? 10;
    return drawBoard(ob, 236, 142, Array.from({ length: 10 }, (_, i) => { const x = 14 + (i % 5) * 42, y = 12 + (i > 4 ? 62 : 0), k = Math.max(0, Math.min(1, R0 - i)); return `<rect x="${x}" y="${y}" width="36" height="54" rx="3" fill="#dedad0" ${SK}/>` + (k > 0 ? `<rect x="${x + 1}" y="${y + 1}" width="34" height="${(52 * k).toFixed(1)}" rx="2" fill="${o.mark === i && k === 1 ? C.yellow : '#fffdf8'}"/>` : '') + `<path d="M${x + 7} ${y + 12}h22M${x + 7} ${y + 21}h22M${x + 7} ${y + 30}h22M${x + 7} ${y + 39}h14" stroke="${INKC}" stroke-width="1.8" opacity="${k > 0 ? .8 : .3}"/>` + (k > 0 && k < 1 ? `<path d="M${x - 4} ${y + 1 + 52 * k}h44" stroke="#c0392b" stroke-width="3"/>` : '') + (o.mark === i ? `<rect x="${x - 2}" y="${y - 2}" width="40" height="58" rx="4" fill="none" stroke="#d69e00" stroke-width="3.6"/>` : ''); }).join(''), { ...o, c: ob.c }); }
  const DRAW = { man: drawMan, emb: drawEmb, long: drawLong, shelf: drawShelf, doc: (ob, o) => (o.as ? DRAW[o.as]({ ...ob, s: ob.s * 1.1 }, o) : face(drawDoc)(ob, o)), head: (ob, o) => drawHead(ob, { ...o, c: ob.c }), any: (ob, o) => face(drawT)(ob, o) };

  // 指を置いた時の説明は、板の名前で決める（同じ板でも、写っている物で説明を替える。ai-113 の判定 2 回目）
  const TERM_OF = { 質問: 'text', 質問の文: 'text', 資料の文: 'text', 長い資料: 'long', 甲: 'kou', 乙: 'otsu', '甲：多言語用': 'kou', '乙：日本語用': 'otsu', 埋め込みモデル: 'model', 考える所: 'q', 比べ方: 'cmp', 前の棚: 'old', 新しい棚: 'neu', 決める人: 'person', 仕事: 'work', 候補: 'cand' };
  const termOf = (id, w) => TERM_OF[w] || OB[id].term;
  const COLT = { model: C.orange, kou: C.orange, otsu: C.orange, neu: C.purple }; // 真ん中の物の色も、意味で決める（B-6）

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
  const HALF = { man: 80, doc: 125, head: 92, any: 125, emb: 84, long: 125, shelf: 96 };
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
  const EM = '埋め込みモデル', KO = '甲：多言語用', OT = '乙：日本語用';
  const M4 = (...r) => r.map(([a, b]) => [a, KO, OT, b]); // 左の板・甲・乙・結果の板
  const N_IN = names(M4(['考える所', '選ぶ目'], ['考える所', '検索の大事さ'], ['質問の文', '言葉の差'], ['質問の文', '長さの差'], ['仕事', '料金の差'], ['考える所', 'これから測る']));
  const N_JA = names(M4(['考える所', '足りる？'], ['考える所', '学んだ組'], ['質問の文', 'お盆の質問'], ['質問の文', '直帰の質問'], ['質問の文', '英語の資料'], ['考える所', '向く資料']));
  const LD = '長い資料';
  const N_LN = names(M3([LD, EM, '数え方'], [LD, EM, '超えた所'], [LD, KO, '甲の上限'], [LD, OT, '乙の上限'], [LD, OT, '後ろの質問'], [LD, EM, 'する事']));
  const N_TG = names(M3(['考える所', EM, '目印の役'], ['考える所', EM, '形の違い'], ['質問の文', OT, '質問の目印'], ['資料の文', OT, '文書の目印'], ['質問の文', OT, '付け忘れ'], ['考える所', EM, '守る事']));
  const N_FE = names(M4(['考える所', '見る所'], ['考える所', '大きい方'], ['仕事', '作る料金'], ['仕事', 'しまう量'], ['仕事', '外れの手間'], ['考える所', '決める順']));
  const SO = '前の棚', SN = '新しい棚';
  const N_RE = names([[SO, EM, SN, '替える仕事'], [SO, EM, SN, '比べられる？'], [SO, EM, SN, '止まった例'], [SO, EM, SN, '進め方'], [SO, EM, SN, 'かかる物'], [SO, EM, SN, '残す物']]);
  const N_MS = names(M4(['考える所', 'そろえる物'], ['考える所', '順位の意味'], ['質問の文', 'そのまま'], ['質問の文', '目印の後'], ['質問の文', '分けた後'], ['考える所', '測る決まり']));
  const N_DC = names(M3(['考える所', '決める人', '3 つの段'], ['考える所', '決める人', '手間の大小'], ['候補', '決める人', '落とした物'], ['候補', '決める人', '測った数'], ['候補', '決める人', '決めた物'], ['考える所', '決める人', '残す紙']));

  // 1：埋め込みモデルを選ぶとは
  const KF = { face: '甲' }, OF = { face: '乙' };
  const S_IN = { kind: 'intro', short: '選ぶとは', title: '埋め込みモデルを選ぶとは：資料に合う物を、測って決める', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '埋め込みモデルを選ぶとは、自分の資料に合う物を、測って決める事',
    layout: X4(['job', .76], ['kou', .92], ['otsu', .92], ['res', .76]), metrics: { say: '見る所', ans: 'モデルの差' },
    now: [[0, '結論：資料に合う物を、測って決める', '埋め込みモデルを選ぶとは、自分の資料の言語・長さ・費用に合う物を、測って決める事です。'],
      [B(1), '理由：外れると、LLM では直せない', '埋め込みモデルは、検索の入口です。正しい資料が出てこなければ、後の LLM が賢くても、正しく答えられません。'],
      [B(2), '具体例：言語の差', '「お盆は休める？」の答えは「夏季休業の知らせ」です。日本語に強い乙だけが、見つけました。'],
      [B(3), '具体例：長さの差', '「副業は、届けが要る？」の答えは、長い就業規則の後ろです。長く読める乙だけが、見つけました。'],
      [B(4), '具体例：費用の差', '1 万頁を数の並びに直す料金は、甲が 0.16 ドル、乙が 1.04 ドルです。安い方が、合う方とは限りません。'],
      [B(5), '結論：だから、2 つを測り比べる', 'この回の終わりには、2 つのモデルを自社の質問で測り、選んだわけを会議で言えます。']],
    paras: [p('<b>結論：</b><b>埋め込みモデルを選ぶ</b>とは、自分の資料に合う物を、測って決める事です。<b>埋め込みモデル</b>は、文を渡すと、意味を表す数の並びを返すモデルです（前の回）。種類が多く、得意な言語、読める長さ、返す数の個数、料金が違います。図の上には、見ている物と、分かる事を出します。', 0),
      p('<b>理由：</b>RAG は、先に資料を探し、それを LLM に読ませて答えさせます。探す所で外れた資料は、LLM に届きません。だから、埋め込みモデル選びが、答えの良し悪しに大きく効きます。', B(1)),
      p('<b>具体例：</b>この回の甲と乙、8 つの質問、当たり外れは、説明のために決めた例です。本物の製品の成績ではありません。料金は、2027 年 1 月に見た公式の料金表にある、安い物と高めの物の値です。', B(2)),
      p('<b>結論：</b>選ぶ時は、日本語対応、最大の長さ、接頭辞（目印）、費用、作り直しの費用を見ます。この回で、1 つずつ学びます。', B(5))],
    callout: ['似た言葉との区別', '第 114 回の「モデルを選ぶ」は、答えの文を書く LLM を選ぶ話でした。この回で選ぶのは、資料を探す所で使う、埋め込みモデルです。'],
    changes: [['+', '埋め込みモデルを選ぶ時に、何を見るかを言える']],
    draw: fixed((t) => { const q = D3('job', 'kou', 'otsu', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 2, 3: 2, 4: 2, 5: 1 }, hop: { 2: [[0, 1, '質問', 'お盆', U], [0, 2, '質問', 'お盆', U]], 3: [[0, 1, '質問', '副業', U], [0, 2, '質問', '副業', U]], 4: [[0, 1, '1 万頁', '紙', U], [0, 2, '1 万頁', '紙', U]] },
        nm: N_IN,
        of: (i, k, g) => [[q2('どちらが', '合う？'), q2('検索が', '外れると？'), q2('お盆は', '休める？'), q2('副業は、', '届けが要る？'), q2('資料', '1 万頁'), q2('どう', '決める？')][i], { ...KF, lit: g === 1, big: (i === 2 || i === 3) && k ? '外れ' : '' }, { ...OF, lit: g === 2, big: (i === 2 || i === 3) && k > 1 ? '当たり' : '' },
          ((v) => (i === 0 ? T2('見る所', '合う？', [['言語', v(0, '測る')], ['長さ', v(1, '測る')], ['費用', v(2, '測る')]], { hl: k - 1 }) : i === 1 ? T2('検索', '答え', [['当たり', v(0, '正しい')], ['外れ', v(1, '間違える')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('モデル', '料金', [['甲', v(0, `${fee(MODELS.甲).toFixed(2)} ドル`)], ['乙', v(1, `${fee(MODELS.乙).toFixed(2)} ドル`)]], { hl: k - 1 }) : i === 5 ? T2('する事', '何で', [['測る', v(0, '8 問')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : T2('モデル', '結果', [['甲', v(0, '外れ')], ['乙', v(1, '当たり')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] })))(V(k))],
        ab: { 1: [3, '入口で、決まる', R], 2: [3, '言語で、分かれた', O], 3: [3, '長さで、分かれた', O], 4: [3, '料金も、違う', O], 5: [3, '自社の質問で', C.teal] } });
      s += cl(t, '埋め込みモデルを選ぶ ＝ 資料に合う物を、測って決める事', '見る所は、言語・長さ・費用', '評判だけで決めない');
      s += reason(t, '検索の入口で外れると、LLM は正しい資料を読めないから', '後ろの LLM を良くしても、直らない');
      s += eg(t, 2, '言語の差', ['「お盆」と「夏季休業」', '→ 乙だけ、当たり'], O) + eg(t, 3, '長さの差', ['答えが、規則の後ろ', '→ 乙だけ、当たり'], O) + eg(t, 4, '費用の差', ['甲 0.16・乙 1.04 ドル', '→ 安い＝合う ではない'], U);
      return s; }) };

  // 2：日本語対応
  const QA = (a, b) => [[0, 1, '質問', a, U], [0, 2, '質問', a, U]];
  const S_JA = { kind: 'mech', short: '日本語対応', title: '日本語対応：日本語の意味の近さを、正しく測れるか', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '日本語対応とは、日本語の文の意味の近さを、正しく測れる事',
    layout: X4(['job', .76], ['kou', .92], ['otsu', .92], ['res', .76]), metrics: { say: '渡す質問', ans: '見つかるか' },
    now: [[0, '結論：日本語の近さを、測れる事', '日本語対応とは、日本語の文どうしの意味の近さを、正しく測れる事です。「日本語を入れられる」だけでは、足りません。'],
      [B(1), '理由：学んだ日本語の量が違う', '日本語の文の組を少ししか学んでいないと、日本語の言い回しを、同じ意味の文の近くに置けないからです。'],
      [B(2), '具体例：「お盆は休める？」', '正しい資料は「夏季休業の知らせ」です。「お盆」と「夏季休業」を近くに置けない甲は外れ、乙は見つけました。'],
      [B(3), '具体例：「直帰してもよい？」', '資料には「会社に戻らずに帰る時」とあります。これも甲は外れ、乙は見つけました。'],
      [B(4), '具体例：答えが、英語の手引き', '「海外の機械の止め方は？」の答えは、英語の資料です。今度は、多言語用の甲が見つけ、日本語用の乙が外れました。'],
      [B(5), '結論：だから、資料の言語で決める', '日本語の資料が中心なら日本語に強い物、英語も多いなら多言語用です。混ざる時は、両方の質問で測ります。']],
    paras: [p('<b>結論：</b>説明の頁に「多言語」とあっても、言語ごとの得意さは違います。日本語の点が別に書かれているかを見ます。', 0),
      p('<b>理由：</b>日本語の埋め込みモデルを測る公開のテストがあります。2026 年の論文では、5 種類の仕事に、28 の資料の集まりを使います。全部の言語をまとめた点だけでは、日本語の得意さは分かりません。', B(1)),
      p('<b>具体例：</b>日本語用に作られた、ある公開モデルの説明の頁（2027 年 1 月に見た）では、日本語の検索の点が約 82、同じ表の多言語用のモデルは約 71 でした。作った側が測った表なので、自社の資料でも確かめます。', B(3)),
      p('<b>結論：</b>英語の資料が少しだけなら、日本語の要約を付けて探せるようにする手もあります。モデルを 1 つに決めやすくなります。', B(5))],
    callout: ['間違えやすい所', '「多言語用なら、日本語も同じように得意」とは限りません。「日本語用の方が、いつも良い」でもありません。資料の言語しだいです。'],
    changes: [['+', '日本語の資料に合うモデルかを、質問を使って確かめられる']],
    draw: fixed((t) => { const q = D3('job', 'kou', 'otsu', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: QA('お盆'), 3: QA('直帰'), 4: QA('止め方') },
        nm: N_JA,
        of: (i, k, g) => [[q2('「対応」とは、', 'どこまで？'), q2('なぜ、', '差が出る？'), q2('お盆は', '休める？'), q2('直帰しても', 'よい？'), q2('海外の機械の', '止め方は？'), q2('どちらを', '選ぶ？')][i], { ...KF, lit: g === 1, big: i > 1 && i < 5 && k ? (i === 4 ? '当たり' : '外れ') : '' }, { ...OF, lit: g === 2, big: i > 1 && i < 5 && k > 1 ? (i === 4 ? '外れ' : '当たり') : '' },
          ((v) => (i === 0 ? T2('できる事', '足りる？', [['入れられる', v(0, '足りない')], ['近さを測れる', v(1, '足りる')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 1 ? T2('モデル', '日本語の組', [['甲', v(0, '少ない')], ['乙', v(1, '多い')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : i === 5 ? T2('資料', '向く物', [['日本語', v(0, '日本語用')], ['英語も多い', v(1, '多言語用')]], { hl: [0, 1].slice(0, k) }) : T2('モデル', '結果', [['甲', v(0, i === 4 ? '当たり' : '外れ')], ['乙', v(1, i === 4 ? '外れ' : '当たり')]], { hl: k - 1, ...(i === 4 ? { good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] } : { bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) })))(V(k))],
        ab: { 1: [3, '学んだ量の差', O], 2: [3, '言い回しに、強い', G], 3: [3, '字が、違っても', G], 4: [3, '今度は、逆', R], 5: [3, '資料で、決める', C.teal] } });
      s += cl(t, '日本語対応 ＝ 日本語の文の意味の近さを、正しく測れる事', '日本語を入れられるだけでは、足りない', '日本語用が、いつも良い でもない');
      s += reason(t, '日本語の文の組を少ししか学んでいないと、言い回しを近くに置けないから', '字が読めても、意味の場所が外れる');
      s += eg(t, 2, 'お盆', ['資料は「夏季休業」', '→ 乙だけ、当たり'], G) + eg(t, 3, '直帰', ['「会社に戻らずに帰る」', '→ 乙だけ、当たり'], G) + eg(t, 4, '英語の手引き', ['答えが、英語の資料', ['→ 甲だけ、当たり', R]], R);
      return s; }) };

  // 3：最大の長さ
  const S_LN = { kind: 'mech', short: '最大の長さ', title: '最大の長さ：1 度に読める、文の長さの上限', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '最大の長さとは、1 度に読める文の長さの上限',
    layout: Z3(['long', .86], ['emb', 1.06], ['res', .84]), metrics: { say: '渡す資料', ans: '読める所' },
    now: [[0, '結論：1 度に読める、長さの上限', '最大の長さとは、埋め込みモデルが 1 度に読める文の長さの上限です。トークン（語のかけら）の数で数えます。'],
      [B(1), '理由：超えた所は、読まれない', '上限を超えた所は、切り捨てられる事があるからです。並びに入らなかった文は、探しても見つかりません。'],
      [B(2), '具体例：上限が 512 の甲', '甲の上限は 512 トークンです。1 頁が約 800 トークンなら、1 頁目の途中までしか読めません。'],
      [B(3), '具体例：上限が 8,192 の乙', '乙の上限は 8,192 トークンです。同じ資料なら、10 頁分を 1 度に読めます。'],
      [B(4), '具体例：「副業は、届けが要る？」', '答えは、初めから 6,000 トークン目、8 頁目です。甲は届かずに外れ、乙は見つけました。'],
      [B(5), '結論：だから、長い資料は先に分ける', '資料を先に分ければ、甲でも後ろの頁を読めます。乙でも、長いまま 1 つの並びにすると、細かい話が薄まります。']],
    paras: [p('<b>結論：</b>上限は、モデルの説明の頁に「最大の長さ」「最大の入力」などと書かれています。2027 年 1 月に見た公式の案内では、512・2,048・8,192・32,000 トークンの物がありました。', 0),
      p('<b>理由：</b>超えた時の動きは、モデルや道具で違います。黙って後ろを捨てる物も、誤りを返して止まる物もあります。黙って捨てる物は、外れて初めて気付くので、先に長さを数えます。', B(1)),
      p('<b>具体例：</b>日本語の 1 頁が何トークンになるかは、字の数と、モデルの区切り方で変わります。この回では 1 頁を約 800 トークンとしました。自社の資料で、実際に数えます。', B(3)),
      p('<b>結論：</b>1 つの並びは、読んだ文全体の意味を 1 か所にまとめた物です。10 頁をまとめると、8 頁目の 1 文だけを聞いた質問とは、近くなりにくくなります。分け方は、第 122 回で学びます。', B(5))],
    callout: ['間違えやすい所', '「最大の長さが長いほど、よく見つかる」ではありません。読める事と、細かい話を見つけられる事は、別です。'],
    changes: [['+', '資料の長さと、モデルの上限を比べて、分けるかを決められる']],
    draw: fixed((t) => { const q = D3('long', 'emb', 'res'); if (!q) return scene(); const a = MODELS.甲.max / PER, pg = Math.floor(QS[4].pos / PER);
      let s = chain(t, q, 6, { rows: { 0: 1, 1: 2, 2: 1, 3: 1, 4: 2, 5: 2 }, hop: { 1: [[0, 1, '資料', '紙', U]], 2: [[0, 1, '資料', '紙', U], [1, 2, '読めた所', '512', R]], 3: [[0, 1, '資料', '紙', U], [1, 2, '読めた所', '全部', G]], 4: [[1, 2, '8 頁目', '届く？', O]] },
        nm: N_LN,
        of: (i, k, g) => [{ read: i === 1 && g ? 6 : i === 2 && g ? a : 10, mark: i === 4 ? pg : -1 }, { face: i === 2 ? '甲' : i === 3 || i === 4 ? '乙' : undefined, lit: g === 1 && i !== 4, big: i === 2 && k ? '512' : i === 3 && k ? '8,192' : i === 4 && k > 1 ? '当たり' : '' },
          ((v) => (i === 0 ? T2('数える物', '何で', [['長さ', v(0, 'トークン')]], { hl: k - 1 }) : i === 1 ? T2('資料の所', '読まれる？', [['上限まで', v(0, '読まれる')], ['超えた所', v(1, '読まれない')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('上限', '頁なら', [['512', v(0, '1 頁の途中')]], { hl: k - 1, bad: k ? [[0, 1]] : [] }) : i === 3 ? T2('上限', '頁なら', [['8,192', v(0, '10 頁')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : i === 4 ? T2('モデル', '8 頁目', [['甲', v(0, '届かない')], ['乙', v(1, '届く')]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : T2('順', 'する事', [['1', v(0, '長さを数える')], ['2', v(1, '先に分ける')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '後ろは、消える', R], 2: [2, '1 頁も、入らない', R], 3: [2, '10 頁、入る', G], 4: [2, '8 頁目で、差', O], 5: [2, '分けてから、渡す', C.teal] } });
      s += cl(t, '最大の長さ ＝ 1 度に読める、文の長さの上限', 'トークン（語のかけら）の数で数える', '長く読める＝よく見つかる ではない');
      s += reason(t, '上限を超えた所は切り捨てられ、探しても見つからない事があるから', '黙って捨てる物もあるので、先に数える');
      s += eg(t, 2, '甲は 512', ['1 頁は約 800', ['→ 1 頁の途中まで', R]], R) + eg(t, 3, '乙は 8,192', ['10 頁で約 8,000', '→ 全部、読める'], G) + eg(t, 4, '副業の質問', ['答えは、8 頁目', '→ 乙だけ、当たり'], O);
      return s; }) };

  // 4：接頭辞
  const S_TG = { kind: 'mech', short: '接頭辞', title: '接頭辞：質問か文書かを知らせる、文の頭の目印', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '接頭辞とは、質問か文書かを知らせるために、文の頭に付ける目印',
    layout: Z3(['job', .84], ['emb', 1.06], ['res', .84]), metrics: { say: '渡す文', ans: '目印の働き' },
    now: [[0, '結論：文の頭に付ける、目印', '接頭辞とは、文の頭に付ける短い目印です。「これは質問」「これは文書」と、モデルに知らせます。'],
      [B(1), '理由：質問と文書は、形が違う', '質問は短く、文書は長い文です。目印を付けて学んだモデルは、目印があると、質問を、答えの文の近くに置けます。'],
      [B(2), '具体例：質問用の目印', '社員が打った「経費は？」の頭に、「検索クエリ: 」を付けてから、数の並びに直します。'],
      [B(3), '具体例：文書用の目印', '資料の頭には、「検索文書: 」を付けてから直し、しまいます。質問とは、違う目印です。'],
      [B(4), '具体例：付け忘れると', '目印を忘れると、乙でも「経費は？」が外れました。付けると、8 問のうち正しい数が、6 問から 7 問になりました。'],
      [B(5), '結論：だから、説明のとおりに付ける', '目印の言葉は、モデルごとに決まっています。要らないモデルもあるので、説明の頁のとおりに付けます。']],
    paras: [p('<b>結論：</b><b>接頭辞</b>は、英語で prefix（プレフィックス）と言います。クエリは、探す時に打つ質問の事です。目印は、画面に出すためではなく、モデルに渡す文にだけ付けます。', 0),
      p('<b>理由：</b>公開されている、ある多言語用のモデルの説明の頁は、「目印は要るか」という問いに「要る。そう学ばせたので、付けないと成績が下がる」と答えています。', B(1)),
      p('<b>具体例：</b>日本語のモデルには、「検索クエリ: 」「検索文書: 」のほかに、話題で分ける時の「トピック: 」を決めた物もあります。仕事によって、付ける目印が変わります。', B(3)),
      p('<b>結論：</b>目印を文に付ける代わりに、「質問用・文書用」を設定で選ぶサービスもあります。形は違っても、質問と文書を分けて知らせる役は同じです。', B(5))],
    callout: ['間違えやすい所', '「質問にも資料にも、同じ目印を付ける」ではありません。検索では、質問用と文書用を、分けて付けるモデルが多くあります。'],
    changes: [['+', '質問用と文書用の目印を、正しく付けられる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene(); const nT = (c) => `${good(MODELS.乙, c).length} 問`;
      const Y = { '0-0': C.yellow };
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 1, 3: 1, 4: 2, 5: 2 }, hop: { 2: [[0, 1, '目印と質問', '経費', U]], 3: [[0, 1, '目印と資料', '紙', U]], 4: [[0, 1, '目印なし', '経費', R]] },
        nm: N_TG,
        of: (i, k, g) => [[q2('目印は、', '何のため？'), q2('質問と文書は、', '何が違う？'), { rows: [['検索クエリ:'], ['経費は？']], lit: Y }, { rows: [['検索文書:'], ['経費の精算は'], ['月末までに…']], lit: Y }, q2('（目印なし）', '経費は？'), q2('どの目印を、', '付ける？')][i], { face: i > 1 && i < 5 ? '乙' : undefined, lit: g === 1, big: i === 2 && k ? '当たり' : i === 4 && k ? '外れ' : '' },
          ((v) => (i === 0 ? T2('目印', '知らせる事', [['質問用', v(0, 'これは質問')], ['文書用', v(1, 'これは文書')]], { hl: k - 1 }) : i === 1 ? T2('文', '形', [['質問', v(0, '短い')], ['文書', v(1, '長い')]], { hl: k - 1 }) : i === 2 ? T2('質問用', '結果', [['検索クエリ:', v(0, '当たり')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : i === 3 ? T2('文書用', 'する事', [['検索文書:', v(0, 'しまう')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : i === 4 ? T2('目印', '8 問で', [['なし', v(0, nT(RAW))], ['あり', v(1, nT({ tag: true, cut: false }))]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : T2('順', 'する事', [['1', v(0, '説明を読む')], ['2', v(1, '分けて付ける')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [2, '形が、違う', O], 2: [2, '質問と、知らせた', G], 3: [2, '文書と、知らせた', G], 4: [2, '忘れると、外れる', R], 5: [2, '決まった言葉で', C.teal] } });
      s += cl(t, '接頭辞 ＝ 質問か文書かを知らせるために、文の頭に付ける目印', 'モデルに渡す文にだけ、付ける', '質問と文書で、目印を分ける');
      s += reason(t, '目印を付けて学んだモデルは、目印で質問と文書を見分けるから', '短い質問を、長い答えの文の近くに置ける');
      s += eg(t, 2, '質問用', ['「検索クエリ: 」', '→ 質問に付ける'], U) + eg(t, 3, '文書用', ['「検索文書: 」', '→ 資料に付ける'], U) + eg(t, 4, '付け忘れ', ['「経費は？」が外れた', ['→ 7 問が、6 問に', R]], R);
      return s; }) };

  // 5：費用
  const S_FE = { kind: 'mech', short: '費用', title: '費用：作る料金・しまう量・外れの手間で見る', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '埋め込みの費用は、作る料金・しまう量・外れの手間の 3 つで見る',
    layout: X4(['job', .76], ['kou', .92], ['otsu', .92], ['res', .76]), metrics: { say: '比べる物', ans: '費用の差' },
    now: [[0, '結論：料金・量・手間の 3 つで見る', '埋め込みの費用は、並びを作る料金、しまう量、外れた時の手間の 3 つで見ます。料金だけを見ません。'],
      [B(1), '理由：料金より、手間が大きい', '数の並びを作る料金は小さく、外れた時に人が探し直す手間の方が、大きくなりやすいからです。'],
      [B(2), '具体例：1 万頁を作る料金', '1 万頁は約 800 万トークンです。100 万で 0.02 ドルの甲は 0.16 ドル、0.13 ドルの乙は 1.04 ドルです。'],
      [B(3), '具体例：1 万の並びをしまう量', '甲は 1,024 個、乙は 768 個の数を返します。1 万の並びをしまうと、甲は約 41 MB、乙は約 31 MB です。'],
      [B(4), '具体例：1 日 100 件の質問なら', '良い使い方にした後でも、甲は 1 日 25 件、乙は約 12 件が外れる計算です。外れた分は、人が探し直します。'],
      [B(5), '結論：だから、先に当たり、次に費用', '料金の差は 1 ドルほど、外れの差は毎日 12 件ほどです。先に当たりで選び、次に費用で決めます。']],
    paras: [p('<b>結論：</b>料金は、社外のサービスを使う時の値段です。公開されているモデルを自社の機械で動かす時は、料金の代わりに、機械と世話の費用がかかります。', 0),
      p('<b>理由：</b>2027 年 1 月に見た公式の料金表では、文の埋め込みは 100 万トークンで 0.02〜0.20 ドルでした。答えの文を書く LLM より、ずっと安い値段です。', B(1)),
      p('<b>具体例：</b>しまう量は、数の個数（次元数）× 4 バイト × 並びの数です。甲は 1,024 × 4 × 1 万で約 41 MB です。資料を細かく分けると、並びの数が増え、量も増えます。質問を直す料金も、毎日少しずつかかります。', B(3)),
      p('<b>結論：</b>8 問のうち 2 問が外れる甲なら、100 件で 25 件。1 問が外れる乙なら、12.5 件です。8 問は少ないので、本物の割合は、もっと多くの質問で測ります。', B(4))],
    callout: ['間違えやすい所', '「1 トークンの値段が安いモデルほど、全体も安い」とは限りません。外れを人が直す時間も、費用に入れます。'],
    changes: [['+', '料金・しまう量・外れの手間を、数で比べられる']],
    draw: fixed((t) => { const q = D3('job', 'kou', 'otsu', 'res'); if (!q) return scene(); const K = MODELS.甲, Z = MODELS.乙;
      const P1 = [[0, 1, '1 万頁', '紙', U], [0, 2, '1 万頁', '紙', U]];
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: P1, 3: [[1, 3, '並び', '1,024', O], [2, 3, '並び', '768', O]], 4: [[0, 1, '100 件', '質問', U], [0, 2, '100 件', '質問', U]] },
        nm: N_FE,
        of: (i, k, g) => [[q2('何に、', 'お金がかかる？'), q2('どれが、', '大きい？'), q2('資料', '1 万頁'), q2('1 万の', '並び'), q2('質問', '1 日 100 件'), q2('安い方で、', 'よい？')][i], { ...KF, lit: g === 1, big: i === 3 && k ? '1,024' : '' }, { ...OF, lit: g === 2, big: i === 3 && k > 1 ? '768' : '' },
          ((v) => (i === 0 ? T2('見る所', 'いつ', [['料金', v(0, '作る時')], ['量', v(1, 'しまう間')], ['手間', v(2, '外れた時')]], { hl: k - 1 }) : i === 1 ? T2('費用', '大きさ', [['料金', v(0, '小さい')], ['手間', v(1, '大きい')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('モデル', '料金', [['甲', v(0, `${fee(K).toFixed(2)} ドル`)], ['乙', v(1, `${fee(Z).toFixed(2)} ドル`)]], { hl: k - 1 }) : i === 3 ? T2('モデル', '量', [['甲', v(0, `約 ${Math.round(mb(K))} MB`)], ['乙', v(1, `約 ${Math.round(mb(Z))} MB`)]], { hl: k - 1 }) : i === 4 ? T2('モデル', '外れ', [['甲', v(0, `${lost(K, BEST)} 件`)], ['乙', v(1, `約 ${Math.floor(lost(Z, BEST))} 件`)]], { hl: k - 1, bad: k ? [[0, 1]] : [], good: k > 1 ? [[1, 1]] : [] }) : T2('順', '見る物', [['1', v(0, '当たり')], ['2', v(1, '費用')]], { hl: [0, 1].slice(0, k) })))(V(k))],
        ab: { 1: [3, '手間が、大きい', R], 2: [3, '差は、1 ドルほど', G], 3: [3, 'どちらも、小さい', G], 4: [3, '差は、毎日', R], 5: [3, '当たりが、先', C.teal] } });
      s += cl(t, '埋め込みの費用 ＝ 作る料金・しまう量・外れの手間', '3 つを、数で比べる', '安い＝得 ではない');
      s += reason(t, '並びを作る料金は小さく、外れた時に人が探し直す手間が大きいから', '手間は、毎日かかる');
      s += eg(t, 2, '作る料金', ['甲 0.16・乙 1.04 ドル', '→ 差は、1 ドルほど'], U) + eg(t, 3, 'しまう量', ['甲 41・乙 31 MB', '→ どちらも、小さい'], U) + eg(t, 4, '外れの手間', ['甲 25・乙 12 件', ['→ 毎日の、差になる', R]], R);
      return s; }) };

  // 6：作り直しの費用
  const S_RE = { kind: 'mech', short: '作り直し', title: '作り直しの費用：モデルを替えると、全部をもう一度直す', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '作り直しの費用とは、モデルを替える時に、全部の資料をもう一度直す費用',
    layout: X4(['old', .86], ['emb', .92], ['neu', .86], ['res', .76]), metrics: { say: '替える物', ans: 'かかる物' },
    now: [[0, '結論：替えると、全部をもう一度直す', '作り直しの費用とは、モデルを替える時に、全部の資料をもう一度並びに直し、測り直し、切り替える費用です。'],
      [B(1), '理由：地図が、別になるから', 'モデルが違うと、意味の地図も違うからです。前の棚の並びと、新しいモデルで直した質問は、比べられません。'],
      [B(2), '具体例：使えなくなる日が来る', '2024 年 4 月に出て、2026 年 1 月に止まった埋め込みモデルがあります。約 1 年 9 か月で、替える事になりました。'],
      [B(3), '具体例：新しい棚を、横に作る', '前の棚で検索を続けたまま、新しいモデルで、横に新しい棚を作ります。測り直して良ければ、切り替えます。'],
      [B(4), '具体例：料金より、人の時間', '1 万頁の料金は 1 ドルほどでも、測り直し、切り替え、だめな時に戻す用意に、人の時間がかかります。'],
      [B(5), '結論：だから、元の文と版を残す', '作り直せるように、元の文、モデルの名前と版、目印の付け方を、並びと一緒に残します。']],
    paras: [p('<b>結論：</b>社外のサービスのモデルには、終わりの日が決まる事があります。選ぶ時に、終わりの予定と、知らせ方を、公式の頁で確かめます。', 0),
      p('<b>理由：</b>意味の地図は、モデルが学んだ文で決まります。同じ系列の中なら比べられる、と説明するモデルもあります。それでも、替える時は全部の資料をもう一度直す事を勧めています。', B(1)),
      p('<b>具体例：</b>棚が 2 つある間は、しまう量も 2 倍になります。新しく届いた資料は、両方の棚に入れます。切り替えた後も、問題が無いと分かるまで、前の棚を残します。', B(3)),
      p('<b>結論：</b>並びだけを残して元の文を捨てると、作り直せません。終わりの日を自分で決めたい時は、公開されているモデルを自社で動かす手もあります。その代わり、機械の世話が要ります。', B(5))],
    callout: ['間違えやすい所', '「新しい資料だけ、新しいモデルで直せばよい」ではありません。1 つの棚に、2 つのモデルの並びを混ぜると、正しく比べられません。'],
    changes: [['+', 'モデルを替える時の手順と費用を、先に見積もれる']],
    draw: fixed((t) => { const q = D3('old', 'emb', 'neu', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 2, 3: 3, 4: 2, 5: 3 }, hop: { 0: [[0, 1, '元の文', '紙', U], [1, 2, '新しい並び', '全部', C.purple]], 3: [[0, 1, '元の文', '紙', U], [1, 2, '新しい並び', '全部', C.purple]] },
        nm: N_RE,
        of: (i, k, g) => [{ gray: i === 2 && k ? [0, 1, 2, 3, 4, 5, 6] : [], pick: (i === 0 || i === 3) && g ? [0, 1, 2, 3, 4, 5, 6] : [] }, { lit: g === 1, face: i === 0 || i === 3 ? '新しい' : undefined }, { off: i === 0 || i === 3 ? (g > 1 ? [] : [0, 1, 2, 3, 4, 5, 6]) : i < 3 ? [0, 1, 2, 3, 4, 5, 6] : [] },
          ((v) => (i === 0 ? T2('順', 'する事', [['1', v(0, 'もう一度直す')], ['2', v(1, '測り直す')], ['3', v(2, '切り替える')]], { hl: k - 1 }) : i === 1 ? T2('棚と質問', '比べる', [['同じモデル', v(0, 'できる')], ['違うモデル', v(1, 'できない')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('できた事', 'いつ', [['出た', v(0, '24 年 4 月')], ['止まった', v(1, '26 年 1 月')]], { hl: k - 1, bad: k > 1 ? [[1, 1]] : [] }) : i === 3 ? T2('順', 'する事', [['1', v(0, '横に作る')], ['2', v(1, '測り直す')], ['3', v(2, '切り替える')]], { hl: k - 1 }) : i === 4 ? T2('かかる物', '大きさ', [['料金', v(0, '1 ドルほど')], ['人の時間', v(1, '大きい')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : one('残す物', [v(0, '元の文'), v(1, '名前と版'), v(2, '目印')], { hl: [0, 1, 2].slice(0, k) })))(V(k))],
        ab: { 1: [3, '地図が、別', R], 2: [3, '1 年 9 か月で', R], 3: [3, '止めずに、替える', G], 4: [3, '手間が、大きい', R], 5: [3, '作り直せる形で', C.teal] } });
      s += cl(t, '作り直しの費用 ＝ モデルを替える時に、全部の資料をもう一度直す費用', 'もう一度直す・測り直す・切り替える', '新しい分だけ、では済まない');
      s += reason(t, 'モデルが違うと意味の地図も違い、前の並びとは比べられないから', '前の棚を、そのまま使えない');
      s += eg(t, 2, '止まったモデル', ['2024 年 4 月に出た', ['→ 2026 年 1 月に終了', R]], R) + eg(t, 3, '横に作る', ['前の棚で、続ける', '→ 測ってから、切替'], G) + eg(t, 4, 'かかる物', ['料金は、1 ドルほど', '→ 人の時間が、大きい'], O);
      return s; }) };

  // 7：測り比べ
  const S_MS = { kind: 'mech', short: '測り比べ', title: '測り比べ：同じ質問と資料で、当たりの数を比べる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '測り比べは、同じ質問と資料で、正しい使い方にそろえて行う',
    layout: X4(['job', .76], ['kou', .92], ['otsu', .92], ['res', .76]), metrics: { say: '測る質問', ans: '当たりの数' },
    now: [[0, '結論：同じ質問と資料で、数を比べる', '測り比べとは、同じ質問と同じ資料で、2 つのモデルが正しい資料を見つけた数を比べる事です。'],
      [B(1), '理由：公開の順位は、自社の順位でない', '2022 年の論文は 33 のモデルを測り、どの仕事でも一番の物は無いとしました。公開の順位は、候補を絞る所まで使います。'],
      [B(2), '具体例：そのまま測る', '8 問で測ると、甲は 3 問、乙は 6 問でした。目印を付けず、長い資料も分けていない時の数です。'],
      [B(3), '具体例：目印を付けて測る', '質問用と文書用の目印を付けると、「経費は？」が当たり、甲は 4 問、乙は 7 問になりました。'],
      [B(4), '具体例：資料も分けて測る', '長い資料を先に分けると、甲は 6 問に増え、乙は 7 問のままです。差は 3 問から、1 問に縮みました。'],
      [B(5), '結論：だから、使い方をそろえてから', '間違った使い方のまま比べると、差を大きく見誤ります。両方を正しい使い方にして、同じ 8 問で比べます。']],
    paras: [p('<b>結論：</b>質問ごとに「正しい資料」を先に決めておくと、だれが測っても同じ数になります。第 115 回の、問いの組を作る考え方と同じです。', 0),
      p('<b>理由：</b>その論文は、8 種類の仕事、58 の資料の集まりで測りました。似た文を見つける仕事で強いモデルが、検索でも強いとは限りませんでした。', B(1)),
      p('<b>具体例：</b>乙に残った外れは、英語の手引きの 1 問です。甲に残った外れは、日本語の言い回しの 2 問です。数だけでなく、どの質問が外れたかを見ると、次の手が決まります。', B(4)),
      p('<b>結論：</b>8 問は、説明のための小さい例です。1 問の差は、たまたまかもしれません。会社で決める時は、本物の質問を、もっと多く集めて測ります。', B(5))],
    callout: ['間違えやすい所', '「公開の順位表で 1 位なら、自社でも 1 位」とは限りません。テストの資料と、自社の資料は、言葉も長さも違います。'],
    changes: [['+', '2 つのモデルを、同じ条件で測り比べられる']],
    draw: fixed((t) => { const q = D3('job', 'kou', 'otsu', 'res'); if (!q) return scene(); const SET = { 2: RAW, 3: { tag: true, cut: false }, 4: BEST }, n = (m, i) => good(MODELS[m], SET[i]).length;
      const H8 = [[0, 1, '8 問', '8 問', U], [0, 2, '8 問', '8 問', U]];
      let s = chain(t, q, 6, { rows: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, hop: { 2: H8, 3: H8, 4: H8 },
        nm: N_MS,
        of: (i, k, g) => [[q2('何を、', 'そろえる？'), q2('1 位なら、', '安心？'), q2('8 問を、', 'そのまま'), q2('8 問と、', '目印'), q2('8 問と目印、', '分けた資料'), q2('いつ、', '比べる？')][i], { ...KF, lit: g === 1, big: SET[i] && k ? `${n('甲', i)} 問` : '' }, { ...OF, lit: g === 2, big: SET[i] && k > 1 ? `${n('乙', i)} 問` : '' },
          ((v) => (i === 0 ? T2('そろえる物', '同じ？', [['質問', v(0, '同じ 8 問')], ['資料', v(1, '同じ物')]], { hl: k - 1, good: [[0, 1], [1, 1]].slice(0, k) }) : i === 1 ? T2('順位', '使い道', [['公開の表', v(0, '絞るまで')], ['自社の数', v(1, '決める')]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 5 ? T2('順', 'する事', [['1', v(0, '使い方を直す')], ['2', v(1, '同じ問で測る')]], { hl: [0, 1].slice(0, k) }) : T2('モデル', '8 問で', [['甲', v(0, `${n('甲', i)} 問`)], ['乙', v(1, `${n('乙', i)} 問`)]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] })))(V(k))],
        ab: { 1: [3, '順位は、参考', O], 2: [3, '差は、3 問', O], 3: [3, '両方、1 問増えた', G], 4: [3, '差は、1 問', G], 5: [3, '直して、測る', C.teal] } });
      s += cl(t, '測り比べ ＝ 同じ質問と資料で、正しい資料を見つけた数を比べる事', '使い方も、そろえる', '公開の 1 位が、自社の 1 位とは限らない');
      s += reason(t, '仕事や資料が変わると、強いモデルも変わるから', '公開の順位は、候補を絞る所まで');
      s += eg(t, 2, 'そのまま', ['甲 3 問・乙 6 問', '→ 差は、3 問'], O) + eg(t, 3, '目印を付ける', ['甲 4 問・乙 7 問', '→ 両方、増えた'], U) + eg(t, 4, '資料も分ける', ['甲 6 問・乙 7 問', '→ 差は、1 問'], G);
      return s; }) };

  // 8：決め方
  const S_DC = { kind: 'mech', short: '決め方', title: '決め方：落とす → 測る → 費用で決める', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: '決め方は、使えない物を落とし、測り、費用と替えやすさで決める',
    layout: Z3(['job', .84], ['man', 1.06], ['res', .84]), metrics: { say: '見る候補', ans: '決めた事' },
    now: [[0, '結論：落とす・測る・決める、の 3 段', '決め方は 3 段です。条件に合わない物を落とし、残りを測り、最後に費用と替えやすさで決めます。'],
      [B(1), '理由：測るのが、一番手間だから', '候補を全部測ると、日がかかります。使えないと決まっている物を先に落とせば、測る物が減ります。'],
      [B(2), '具体例：条件で落とす', '候補 5 つのうち、資料を社外に送る決まりに合わない 2 つと、仕事での利用が許されない 1 つを、落としました。'],
      [B(3), '具体例：残りを測る', '残った甲と乙を、正しい使い方で測りました。甲は 6 問、乙は 7 問で、乙の外れは英語の手引きだけです。'],
      [B(4), '具体例：費用と替えやすさで決める', '正しい数が多く、料金の差も 1 ドルほどの乙に決めました。英語の手引きには、日本語の要約を付けて補います。'],
      [B(5), '結論：だから、選んだわけを紙に残す', '落としたわけ、測った数、費用、見直す日を、1 枚に残します。次に替える時も、同じ質問で測れます。']],
    paras: [p('<b>結論：</b>先に落とす条件は、資料を社外に送れるか、仕事で使ってよい決まりか、資料の言語と長さに合うか、の 3 つから見ます。', 0),
      p('<b>理由：</b>公開されているモデルにも、使い方の決まり（ライセンス）があります。研究だけに許す物もあるので、仕事で使う前に、説明の頁で確かめます。', B(1)),
      p('<b>具体例：</b>要約を付けるのは、英語の手引きの頭に、日本語で何の資料かを書き足す事です。日本語の質問でも近くなります。直した後は、8 問をもう一度測ります。', B(4)),
      p('<b>結論：</b>見直す日は、終わりの予定が出た時と、半年や 1 年ごとなど、自分で決めた日にします。新しいモデルが出るたびに替えると、作り直しの費用がかさみます。', B(5))],
    callout: ['間違えやすい所', '「一番新しいモデルに、いつも替える」ではありません。測った差が、作り直しの費用に見合う時に、替えます。'],
    changes: [['+', '選んだわけを、数と条件で説明できる']],
    draw: fixed((t) => { const q = D3('job', 'man', 'res'); if (!q) return scene();
      let s = chain(t, q, 6, { rows: { 0: 3, 1: 2, 2: 3, 3: 2, 4: 2, 5: 3 }, hop: { 2: [[0, 1, '候補', '5 つ', U], [1, 2, '残り', '2 つ', G]], 3: [[1, 2, '測る', '8 問', O]] },
        nm: N_DC,
        of: (i, k) => [[q2('どの順で、', '決める？'), q2('なぜ、先に', '落とす？'), q2('候補', '5 つ'), q2('甲 と 乙'), q2('甲 と 乙'), q2('後で、', '聞かれたら？')][i], {},
          ((v) => (i === 0 ? T2('段', 'する事', [['1', v(0, '落とす')], ['2', v(1, '測る')], ['3', v(2, '決める')]], { hl: k - 1 }) : i === 1 ? T2('する事', '手間', [['落とす', v(0, '小さい')], ['測る', v(1, '大きい')]], { hl: k - 1, good: k ? [[0, 1]] : [], bad: k > 1 ? [[1, 1]] : [] }) : i === 2 ? T2('わけ', '数', [['社外に送る', v(0, '2 つ落ち')], ['仕事で不可', v(1, '1 つ落ち')], ['残り', v(2, '2 つ')]], { hl: k - 1, bad: [[0, 1], [1, 1]].slice(0, k), good: k > 2 ? [[2, 1]] : [] }) : i === 3 ? T2('モデル', '8 問で', [['甲', v(0, `${good(MODELS.甲, BEST).length} 問`)], ['乙', v(1, `${good(MODELS.乙, BEST).length} 問`)]], { hl: k - 1, good: k > 1 ? [[1, 1]] : [] }) : i === 4 ? T2('決めた事', '中身', [['モデル', v(0, '乙')], ['英語', v(1, '要約で補う')]], { hl: k - 1, good: k ? [[0, 1]] : [] }) : one('紙に残す', [v(0, '落としたわけ'), v(1, '測った数・費用'), v(2, '見直す日')], { hl: [0, 1, 2].slice(0, k) })))(V(k))],
        ab: { 1: [2, '測る物を、減らす', O], 2: [2, '5 つが、2 つに', G], 3: [2, '乙が、1 問多い', G], 4: [2, '弱い所は、補う', G], 5: [2, 'わけを、残す', C.teal] } });
      s += cl(t, '決め方 ＝ 使えない物を落とす → 測る → 費用と替えやすさで決める', '手間の小さい順に、進める', '新しい物に、いつも替える でもない');
      s += reason(t, '測るのが一番手間なので、先に落とすと、測る物が減るから', '使えない物を測っても、選べない');
      s += eg(t, 2, '落とす', ['5 つのうち、3 つ', '→ 2 つが、残った'], O) + eg(t, 3, '測る', ['甲 6 問・乙 7 問', '→ 乙の外れは、英語'], U) + eg(t, 4, '決める', ['料金の差は 1 ドルほど', '→ 乙に、決めた'], G);
      return s; }) };

  // 9：まとめ
  const MATOME = [['日本語対応', '日本語の文の意味の近さを、正しく測れる事'], ['最大の長さ', '1 度に読める上限。長ければ分ける'], ['接頭辞', '質問か文書かの目印。説明どおりに'], ['費用', '料金・しまう量・外れの手間で見る'], ['作り直しの費用', '全部をもう一度直す。元の文と版を残す'], ['決め方', '落とす → 測る → 費用で決める']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：選び方の 6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: '条件で落とし、正しい使い方で測り、費用と替えやすさで決める',
    layout: { job: [168, 440, .78], emb: [500, 440, .96], res: [832, 440, .8] },
    metrics: { say: '見る所', ans: '要点' },
    now: [[0, '要点 1：日本語対応', '日本語対応は、日本語の文の意味の近さを、正しく測れる事です。「入れられる」だけでは足りません。'],
      [B(1), '要点 2：最大の長さ', '最大の長さは、1 度に読める上限です。超えた所は読まれない事があるので、長い資料は先に分けます。'],
      [B(2), '要点 3：接頭辞', '接頭辞は、質問か文書かを知らせる、文の頭の目印です。モデルの説明のとおりに、分けて付けます。'],
      [B(3), '要点 4：費用', '作る料金、しまう量、外れた時の手間の 3 つで見ます。料金の差より、外れの差が大きくなりやすいです。'],
      [B(4), '要点 5：作り直しの費用', 'モデルを替えると、全部の資料をもう一度直します。元の文と、モデルの名前と版を残しておきます。'],
      [B(5), '要点 6：決め方', '使えない物を落とし、自社の質問で測り、費用と替えやすさで決めます。選んだわけを、紙に残します。']],
    paras: [p('<b>埋め込みモデル</b>は、検索の入口です。評判や順位は候補を絞る所まで使い、決めるのは、自社の質問で測った数です。', 0),
      p('会議では、「お盆は休める？」で、片方だけが「夏季休業の知らせ」を見つける所を見せます。その後に、正しい使い方で測った 6 問と 7 問、料金 0.16 ドルと 1.04 ドルを並べます。数は、自社で測った物に替えます。', B(5))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', '埋め込みモデルを選んだわけを、数と条件で会議に出せる']],
    draw: fixed((t) => { const q = D3('job', 'emb', 'res'); if (!q) return scene(); let i = 0; while (i < 5 && t >= B(i + 1)) i++;
      const on2 = t >= (i ? B(i) + 700 : 1500), v = (x) => (on2 ? x : '？'), h0 = on2 ? 0 : -1, g = on2 ? [[0, 1]] : [];
      const L = [['質問の文', q2('お盆は', '休める？')], ['長い資料', { as: 'long', read: on2 ? MODELS.甲.max / PER : 10 }], ['質問の文', { rows: [['検索クエリ:'], ['経費は？']], lit: { '0-0': C.yellow } }], ['考える所', q2('料金だけで、', '決める？')], ['前の棚', { as: 'shelf', gray: on2 ? [0, 1, 2, 3, 4, 5, 6] : [] }], ['候補', q2('甲 と 乙')]][i];
      const M = [[OT, { face: '乙', big: on2 ? '当たり' : '' }], [KO, { face: '甲', big: on2 ? '512' : '' }], [OT, { face: '乙', big: on2 ? '当たり' : '' }], [EM, {}], [EM, {}], [OT, { face: '乙', big: on2 ? '7 問' : '' }]][i];
      const Z = [['見つけた物', T2('言葉', '結果', [['夏季休業', v('当たり')]], { hl: h0, good: g })], ['読めた所', T2('上限', '頁なら', [['512', v('1 頁の途中')]], { hl: h0, bad: g })], ['目印の役', T2('目印', '結果', [['質問用', v('当たり')]], { hl: h0, good: g })], ['大きい方', T2('費用', '大きさ', [['外れの手間', v('大きい')]], { hl: h0, bad: g })], ['する事', T2('資料', 'する事', [['全部', v('もう一度直す')]], { hl: h0 })], ['測った数', T2('8 問で', '正しい', [['乙', v('7 問')]], { hl: h0, good: g })]][i];
      let s = q.slice(1).map((m, j) => link(q[j], m, HALF[q[j].k], HALF[m.k])).join('') + scene({ of: { job: { ...L[1], term: termOf('job', L[0]) }, emb: { lit: on2, ...M[1], term: termOf('emb', M[0]) }, res: Z[1] } });
      const N = [L[0], M[0], Z[0]];
      s = q.reduce((a, ob, j) => a.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 544, N[j], { op: nameIn(), dot: COLT[termOf(ob.id, N[j])] || ob.c, size: 17 })), s);
      const NT = [['① 日本語対応', ['意味の近さを、測れる', '資料の言語で決める'], O], ['② 最大の長さ', ['1 度に読める上限', '長い資料は、先に分ける'], O], ['③ 接頭辞', ['質問か文書かの目印', '説明のとおりに付ける'], U], ['④ 費用', ['料金・量・外れの手間', '手間が、大きい'], U], ['⑤ 作り直しの費用', ['替えると、全部直す', '元の文と版を残す'], C.purple], ['⑥ 決め方', ['落とす → 測る → 費用', 'わけを、紙に残す'], C.teal]];
      s += NT.map(([w, l, c], n) => note([20, 348, 676][n % 3], n < 3 ? 56 : 158, 304, w, l, c, n ? ap(t, B(n) + 1000, 400) : ap(t, 1700, 300))).join('');
      return s; }) };

  const STEPS = [S_IN, S_JA, S_LN, S_TG, S_FE, S_RE, S_MS, S_DC, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${o.term || OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], c: COLT[o.term] || OB[id].c, x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: COLT[termOf(id, w)] || OB[id].c, size: 17, term: termOf(id, w) });
  const lk = (a, c, y) => line([[a, y], [c, y]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
  const QCUT = [q2('有休は何日', 'もらえる？'), q2('出張の宿代は', 'いくらまで？'), q2('直帰しても', 'よい？'), q2('お盆は', '休める？'), q2('副業は、', '届けが要る？'), q2('保守の', '連絡先は？'), q2('経費は？'), q2('海外の機械の', '止め方は？')];

  // ---- 試す：モデル・目印・資料の分け方を動かし、8 つの質問で正しい資料を見つけられるかを見る ----
  const r1 = (x) => Math.round(x);
  const at4 = (p) => { const m = r1(p.m) ? MODELS.乙 : MODELS.甲, c = { tag: !!r1(p.p), cut: !!r1(p.c) }, q = QS[Math.max(0, Math.min(7, r1(p.q) - 1))]; return { m, c, q, x: miss(m, c, q), n: good(m, c).length }; };
  const labWhy = (p) => { const { c, q, x } = at4(p); return x ? { ja: ['日本語の言い回しに弱い', '→ 日本語に強い物で測る'], en: ['英語の資料に弱い', '→ 要約か、多言語用で補う'], long: ['読める長さの、外にある', '→ 資料を先に分ける'], tag: ['質問用の目印が、無い', '→ 目印を付ける'] }[x]
    : { '': ['言葉も長さも、合っている'], ja: ['日本語の言い回しに、強い'], en: ['英語の資料にも、強い'], long: [c.cut ? '分けたので、後ろも読めた' : '長いまま、後ろまで読めた'], tag: ['目印で、質問だと分かった'] }[q.need]; };
  const sw = (a, b) => (x) => (r1(x) ? b : a);
  const lab = { title: 'モデルと使い方を変えて、8 つの質問の当たりを比べる', cam: CAM, layout: {},
    intro: '8 つの質問に合う資料を、モデルが見つけるかを比べます。「目印」は、質問用と文書用の接頭辞を付けるか、「資料」は、長い資料を先に分けるかです。甲と乙、当たり外れは、説明のための例です。',
    params: [{ k: 'm', label: 'モデル', min: 0, max: 1, step: 1, v: 0, unit: '', show: sw('甲：多言語用', '乙：日本語用') }, { k: 'p', label: '目印', min: 0, max: 1, step: 1, v: 0, unit: '', show: sw('付けない', '付ける') }, { k: 'c', label: '資料', min: 0, max: 1, step: 1, v: 0, unit: '', show: sw('長いまま', '先に分ける') }, { k: 'q', label: '質問', min: 1, max: 8, step: 1, v: 5, unit: '', show: (x) => `${r1(x)}：${QS[r1(x) - 1].w}` }],
    results(p) { const b = at4(p); return [['8 問で正しい', `${b.n} 問`, 'ans'], ['この質問', b.x ? '外れ' : '当たり', 'say'], ['正しい資料', b.q.d]]; },
    preds: [{ q: '甲のまま、「目印」を「付ける」、「資料」を「先に分ける」にする。8 問で正しい数は？', opts: ['3 問のまま変わらない', '3 問から 6 問に増える', '3 問から 8 問に増える'], ans: 1, why: '目印で「経費は？」が、分けると「副業」と「保守」が当たる。「直帰」と「お盆」は、日本語の言い回しに弱いので外れたまま。', tryit: '「目印」を「付ける」、「資料」を「先に分ける」にする' },
      { q: '使い方は直したまま、「モデル」を乙に替える。8 問で正しい数は？', opts: ['7 問に増える', '6 問のまま変わらない', '8 問、全部当たる'], ans: 0, why: '「直帰」と「お盆」が当たり、代わりに、答えが英語の手引きにある「海外の機械」が外れる。どちらのモデルにも、弱い所がある。', tryit: '「モデル」を「乙」にして、質問を 4 と 8 にする' }],
    draw: inked((p) => { const b = at4(p), y = 440, ok = !b.x, M = b.m.n === '甲' ? KO : OT, id = b.m.n === '甲' ? 'kou' : 'otsu';
      return lk(290, 404, 464) + lk(600, 690, 464) + thing('job', 180, y, .84, { ...QCUT[b.q.n - 1], term: 'text' }) + thing(id, 500, y, 1.06, { face: b.m.n, lit: true, big: ok ? '当たり' : '外れ' }) + thing('res', 820, y, .84, T2('使い方', 'いま', [['目印', b.c.tag ? 'あり' : 'なし'], ['資料', b.c.cut ? '分けた' : '長いまま'], ['8 問で', `${b.n} 問`]], { hl: 2 })) +
        namer('job', 180, 550, '質問の文') + namer(id, 500, 550, M) + namer('res', 820, 550, '測った結果') +
        note(20, 40, 560, `質問 ${b.q.n}：${b.q.w}`, [`正しい資料：${b.q.d}`, `8 問で正しい：${b.n} 問`], ok ? G : R) + note(600, 40, 380, ok ? '当たり' : '外れ', labWhy(p), ok ? G : R); }) };

  // ---- やってみる：条件を見て、測り、外れたわけを直し、費用も見て決める（この頁の中だけの模擬）。最後に、提案の紙が残る ----
  const cs = (s) => ({ tag: !!s.f.tag, cut: !!s.f.cut });
  const num = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ',');
  const WHY = { 言語: 'ja', 長さ: 'long', 目印: 'tag' };
  const FACT = { ja: (q) => `資料は「${q.d}」。違う言い方なので、日本語の言い回しに弱いと近くに置けない`, long: (q) => `答えは ${num(q.pos)} トークン目。甲が 1 度に読めるのは ${num(MODELS.甲.max)} トークンまで`, tag: () => '「経費は？」は短い。質問用の目印が無いので、答えの文の近くに置けなかった' };
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '情報システムの課長', req: '社内の検索に使う埋め込みモデルを、甲と乙のどちらかに決めたい。条件を見て、8 つの質問で測り、外れたわけを直してから測り直して。費用も比べて、会議に出す提案を 1 枚にして。',
    cards: ['card 甲', 'card 乙', 'test 甲', 'test 乙', 'why 3 言語', 'why 5 目印', 'why 5 長さ', 'why 7 目印', 'fix 次元', 'fix 目印', 'fix 分ける', 'cost', 'pick 甲', 'pick 乙', 'list', 'sheet', 'reset'], refs: [],
    tasks: [{ t: '日本語の長い資料に向くのはどちらかを予想してから、2 つの条件を見る（card 甲、card 乙）', ok: (s) => !!(s.f.c甲 && s.f.c乙) }, { t: '8 問のうち何問が正しいかを予想してから、2 つを測る（test 甲、test 乙）', ok: (s) => !!(s.f.t甲 && s.f.t乙) }, { t: '甲が 3・5・7 番で外れたわけを予想してから、確かめる（why 番号 わけ）', ok: (s) => !!(s.f.ja && s.f.long && s.f.tagw) }, { t: '何問に増えるかを予想してから、使い方を直して測り直す（fix 直し方、test）', ok: (s) => !!(s.f.u甲 && s.f.u乙) }, { t: '費用の差を予想してから、比べて決め、提案を紙にする（cost、pick、sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。本物のモデルにはつながない。まず card 甲', k: 'd' }], hist: [], f: {}, q: 0 }),
    metrics: (s) => ({ say: '甲と乙', ans: s && s.f ? (s.f.sheet ? '提案の紙' : s.f.pick ? '決めた' : s.f.cost ? '費用' : s.f.u乙 ? '測り直した' : s.f.t乙 ? '測った' : s.f.c甲 ? '条件' : '比べる前') : '比べる前' }),
    run(cmd, s) { const c = cmd.replace(/[\s　、,]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }), next = (...x) => ({ out: x }), f = s.f; let m;
      const whyLeft = () => (!f.ja ? 'why 3 で、3 番が外れたわけを選ぶ（言語・長さ・目印）' : !f.long ? 'why 5 で、5 番が外れたわけを選ぶ（言語・長さ・目印）' : 'why 7 で、7 番が外れたわけを選ぶ（言語・長さ・目印）');
      const todo = () => (!f.c甲 ? 'card 甲 で、甲の条件を見る' : !f.c乙 ? 'card 乙 で、乙の条件を見る' : !f.t甲 ? 'test 甲 で、8 問を測る' : !f.t乙 ? 'test 乙 で、8 問を測る' : !(f.ja && f.long && f.tagw) ? whyLeft() : !f.tag || !f.cut ? `fix で、使い方を直す（あと ${2 - !!f.tag - !!f.cut} つ）` : !f.u甲 ? 'test 甲 で、測り直す' : !f.u乙 ? 'test 乙 で、測り直す' : !f.cost ? 'cost で、費用を比べる' : !f.pick ? 'pick で、どちらかに決める' : f.sheet ? '思い出すへ進む' : 'sheet で、提案の紙にする');
      const step = () => o(`# 次は、${todo()}`, 'd'), wrong = (a, b, d) => next(o(`違う。${a}`, 'e'), o(`理由：${b}`), o(`# 次の一手：${d}`, 'd')), early = () => next(o(`まだ早い。先に ${todo()}`, 'e'));
      m = /^card (甲|乙)$/.exec(c);
      if (m) { const x = MODELS[m[1]]; f[`c${x.n}`] = true; return next(o(`${x.n}（${x.ja ? '日本語用' : '多言語用'}）の説明の頁`, 'h'), o(`得意な言語：${x.ja ? '日本語の言い回し。英語の資料は苦手' : '英語を含む多くの言語。日本語の言い回しは苦手'}`), o(`最大の長さ：${num(x.max)} トークン（約 ${x.max < PER ? '1 頁の途中まで' : `${Math.floor(x.max / PER)} 頁`}）`), o('接頭辞：質問には「検索クエリ: 」、資料には「検索文書: 」'), o(`次元数：${num(x.dim)} 個　料金：100 万トークンで ${x.price} ドル`), step()); }
      if (/^card/.test(c)) return next(o('例：card 甲、card 乙', 'd'));
      if (c === 'list') return next(...QS.map((q) => o(`${q.n}. ${q.w} → ${q.d}`)), step());
      m = /^test (甲|乙)$/.exec(c);
      if (m) { if (!f.c甲 || !f.c乙) return early(); const x = MODELS[m[1]], cf = cs(s), ok = good(x, cf); f[`t${x.n}`] = true; if (cf.tag && cf.cut) f[`u${x.n}`] = true; s.q = 0;
        return next(o(`${x.n} で、8 問を探した（目印：${cf.tag ? 'あり' : 'なし'}、資料：${cf.cut ? '分けた' : '長いまま'}）`, 'h'), o(`正しい：${ok.length} 問`), ...QS.filter((q) => !ok.includes(q.n)).map((q) => o(`外れ ${q.n}. ${q.w}（正しい資料：${q.d}）`, 'e')), step()); }
      if (/^test/.test(c)) return next(o('例：test 甲、test 乙', 'd'));
      m = /^why (\d+) (言語|長さ|目印)$/.exec(c);
      if (m) { const q = QS[Number(m[1]) - 1]; if (!q) return next(o('質問の番号は 1〜8。list で一覧が出る', 'e')); if (!f.t甲 || !f.t乙) return early(); s.q = q.n;
        const x = miss(MODELS.甲, RAW, q); if (!x) return next(o(`${q.n} 番は、甲が初めから当たっている。外れたのは 3・4・5・6・7 番`, 'e'), step());
        if (WHY[m[2]] !== x) return wrong(`${q.n} 番が外れたのは、${m[2]}のせいではない`, FACT[x](q), `${q.n} 番の、ほかのわけを選ぶ`);
        f[x === 'tag' ? 'tagw' : x] = true; return next(o(`正しい：${q.n} 番が外れたわけは、${m[2]}`, 'h'), o(`理由：${FACT[x](q)}`), step()); }
      if (/^why/.test(c)) return next(o('例：why 3 言語。わけは 言語・長さ・目印 のどれか', 'd'));
      m = /^fix (\S+)$/.exec(c);
      if (m) { if (!['目印', '分ける', '次元'].includes(m[1])) return next(o('直し方は 目印・分ける・次元 のどれか。例：fix 目印', 'e')); if (!(f.ja && f.long && f.tagw)) return early();
        if (m[1] === '次元') return wrong('返す数の個数を変えても、この外れは直らない', '外れたわけは、言語・長さ・目印。数の個数ではない', '5 番と 7 番のわけに合う直し方を選ぶ');
        if (m[1] === '目印') { f.tag = true; return next(o('正しい：質問に「検索クエリ: 」、資料に「検索文書: 」を付けて、全部をもう一度直した', 'h'), o('理由：目印を付けて学んだモデルは、目印で質問と文書を見分ける'), step()); }
        f.cut = true; return next(o('正しい：長い資料を、読める長さに分けて、全部をもう一度直した', 'h'), o('理由：分けると、後ろの頁も、上限の中に入る'), step()); }
      if (/^fix/.test(c)) return next(o('直し方の候補', 'h'), o('目印：質問用と文書用の接頭辞を付ける'), o('分ける：長い資料を、読める長さに分ける'), o('次元：返す数の個数を変える'), o('# 例：fix 目印', 'd'));
      const A = MODELS.甲, Z = MODELS.乙;
      if (c === 'cost') { if (!f.u甲 || !f.u乙) return early(); f.cost = true;
        return next(o('費用を比べた（1 万頁＝800 万トークン、質問は 1 日 100 件とする）', 'h'), o(`作る料金：甲 ${fee(A).toFixed(2)} ドル、乙 ${fee(Z).toFixed(2)} ドル`), o(`しまう量：甲 約 ${Math.round(mb(A))} MB、乙 約 ${Math.round(mb(Z))} MB（1 万の並び）`), o(`外れの手間：甲 1 日 ${lost(A, BEST)} 件、乙 1 日 約 ${Math.floor(lost(Z, BEST))} 件`), step()); }
      m = /^pick (甲|乙)$/.exec(c);
      if (m) { if (!f.cost) return early(); const D = `正しい数は甲 ${good(A, BEST).length} 問・乙 ${good(Z, BEST).length} 問。料金の差は ${(fee(Z) - fee(A)).toFixed(2)} ドルだけで、外れは甲の方が 1 日 約 ${Math.floor(lost(A, BEST) - lost(Z, BEST))} 件多い`;
        if (m[1] === '甲') return wrong('この会社の資料は、ほとんどが日本語。甲では外れが多い', D, '外れの手間まで入れて、選び直す');
        f.pick = '乙'; return next(o('正しい：乙に決める', 'h'), o(`理由：${D}`), o('# 乙の弱い所は英語の手引き。日本語の要約を付けて補う', 'd'), step()); }
      if (/^pick/.test(c)) return next(o('例：pick 甲、pick 乙', 'd'));
      if (c === 'sheet') { if (!f.pick) return early(); f.sheet = true;
        return next(o('埋め込みモデルを選ぶ提案（会議に出す形）', 'h'), o(`結論：乙を使います。同じ 8 問で、正しい数は甲 ${good(A, BEST).length} 問、乙 ${good(Z, BEST).length} 問です`), o('1. 日本語対応', 'h'), o('「お盆」で「夏季休業の知らせ」を見つけた。違う言い方の質問に強い'), o('2. 最大の長さ', 'h'), o(`${num(Z.max)} トークン。それでも、長い資料は先に分ける`), o('3. 目印（接頭辞）', 'h'), o('質問に「検索クエリ: 」、資料に「検索文書: 」を付ける'), o('4. 費用', 'h'), o(`1 万頁で ${fee(Z).toFixed(2)} ドル（甲は ${fee(A).toFixed(2)} ドル）。しまう量は約 ${Math.round(mb(Z))} MB`), o('5. 弱い所', 'h'), o('英語の手引きを外した。日本語の要約を付けて、測り直す'), o('6. 作り直しの費用', 'h'), o('替える時は、横に新しい棚を作り、測ってから切り替える。元の文・名前と版・目印の付け方を残す'), o('7. 次にする事', 'h'), o('本物の質問をもっと多く集めて測り、見直す日を決める'), o('# 甲・乙・8 問・数は例。自社で測った数に替える', 'd'), o('結果：選んだわけを、数と条件で言える', 'h')); }
      if (c === 'reset') { Object.assign(s, { f: {}, q: 0 }); return next(o('はじめに戻した')); }
      if (c === 'help') return next(o('card 甲・乙（条件）／ test 甲・乙（8 問で測る）／ why 番号 わけ ／ fix 直し方 ／ cost ／ pick 甲・乙 ／ list ／ sheet ／ reset'));
      return next(o('使えるのは card・test・why・fix・cost・pick・list・sheet・reset（help で例が出る）', 'e')); },
    draw: inked((s) => { const f = s.f, q = s.q ? QS[s.q - 1] : null, n = (m) => (f[`t${m}`] ? `${good(MODELS[m], f[`u${m}`] ? BEST : RAW).length} 問` : ''), cell = (k, c) => ['甲', '乙'].map((m) => (f[k + m] ? good(MODELS[m], c).length : '？')).join('・');
      return thing('kou', 130, 400, .92, { face: '甲', lit: !!f.t甲, big: n('甲') }) + thing('otsu', 370, 400, .92, { face: '乙', lit: !!f.t乙, big: n('乙') }) + thing('res', 655, 400, .9, T2('8 問で', '甲・乙', [['そのまま', cell('t', RAW)], ['直した後', cell('u', BEST)]], { hl: f.u甲 || f.u乙 ? 1 : f.t甲 || f.t乙 ? 0 : -1 })) +
        namer('kou', 130, 482, KO) + namer('otsu', 370, 482, OT) + namer('res', 655, 482, '正しい数') +
        note(24, 40, 772, q ? `質問 ${q.n}：${q.w}` : '2 つのモデル', [q ? `正しい資料：${q.d}` : f.c甲 && f.c乙 ? `最大の長さ　甲 ${num(MODELS.甲.max)}・乙 ${num(MODELS.乙.max)} トークン` : 'まだ、条件を見ていない'], q || (f.c甲 && f.c乙) ? U : C.gray) +
        note(20, 506, 780, '決めた事', [`目印：${f.tag ? 'あり' : '？'}　　資料：${f.cut ? '分ける' : '？'}　　モデル：${f.pick || '？'}`], f.sheet ? G : C.gray); }) };

  const quiz = [{ k: 'order', q: '埋め込みモデルを選ぶ順に並べる', items: ['条件に合わない候補を、落とす', '自社の質問と、正しい資料の組を決める', '目印と資料の長さを、正しい使い方にそろえる', '同じ質問で、当たった数を測る', '費用と替えやすさも見て、決める'], shuffled: ['同じ質問で、当たった数を測る', '条件に合わない候補を、落とす', '費用と替えやすさも見て、決める', '目印と資料の長さを、正しい使い方にそろえる', '自社の質問と、正しい資料の組を決める'], why: '測るのが一番手間なので、先に落とす。使い方をそろえてから測り、最後に費用で決める。' },
    { k: 'pick', q: '埋め込みモデルを決める時、一番頼りになる物は？', opts: ['公開の順位表の、1 位', '自社の質問と資料で測った、当たりの数', '100 万トークンの料金'], ans: 1, why: '公開の順位は、候補を絞る所まで。資料の言葉や長さが違うと、強いモデルも変わる。' },
    { k: 'pick', q: '「日本語対応」の意味で、正しい物は？', opts: ['日本語の文の意味の近さを、正しく測れる事', '説明の頁が、日本語で書かれている事', '日本語の文を、英語に直せる事'], ans: 0, why: '日本語を入れられるだけでは足りない。言い回しが違っても、近くに置けるかを見る。' },
    { k: 'pick', q: '「お盆は休める？」で、甲は「夏季休業の知らせ」を見つけない。わけは？', opts: ['資料が長すぎて、読めなかったから', '質問用の目印が、無かったから', '日本語の言い回しを、近くに置けないから'], ans: 2, why: '答えは資料の初めにあり、目印を付けても外れた。「お盆」と「夏季休業」を近くに置けない。' },
    { k: 'pick', q: '「最大の長さ」が 512 トークンのモデルに、3,000 トークンの資料を渡す。起きやすい事は？', opts: ['全部読めるが、料金が 6 倍になる', '後ろの所が読まれず、探しても出ない', '自動で、短い要約に直される'], ans: 1, why: '上限を超えた所は、切り捨てられる事がある。誤りを返して止まる物もある。' },
    { k: 'pick', q: '8,192 トークンまで読めるモデルを選んだ。10 頁の資料は、どうする？', opts: ['先に分ける。まとめると、細かい話が薄まる', '1 つの並びにまとめる。その方がよく見つかる', '後ろの 9 頁を、捨てる'], ans: 0, why: '読める事と、細かい話を見つけられる事は別。1 つの並びは、全体の意味をまとめた物。' },
    { k: 'pick', q: '「接頭辞」の説明で、正しい物は？', opts: ['資料の名前に付ける、番号', '答えの文の頭に付ける、あいさつ', '質問か文書かを知らせる、文の頭の目印'], ans: 2, why: '目印を付けて学んだモデルは、目印で質問と文書を見分ける。' },
    { k: 'pick', q: '質問の頭に「検索クエリ: 」を付けるモデルで、資料の頭に付ける物は？', opts: ['「検索文書: 」', '「検索クエリ: 」', '何も付けない'], ans: 0, why: '質問用と文書用は、別の目印。言葉はモデルごとに決まっているので、説明のとおりに付ける。' },
    { k: 'pick', q: '1 万頁は約 800 万トークン。100 万トークンで 0.13 ドルのモデルで直すと、料金は？', opts: ['0.13 ドル', '1.04 ドル', '104 ドル'], ans: 1, why: '8 × 0.13 ＝ 1.04 ドル。料金は小さいので、外れた時の手間の方を、よく見る。' },
    { k: 'pick', q: '「作り直しの費用」に入る物は？', opts: ['新しく届いた資料だけを、直す料金', '答えの文を、書き直す時間', '全部の資料をもう一度直す事と、測り直しと、切り替え'], ans: 2, why: 'モデルが違うと、意味の地図も違う。前の並びとは比べられないので、全部をもう一度直す。' },
    { k: 'pick', q: '検索を止めずに、モデルを替えたい。よい進め方は？', opts: ['横に新しい棚を作り、測ってから切り替える', '前の棚を先に消して、空いた所に作る', '前の棚に、新しいモデルの並びを混ぜる'], ans: 0, why: '前の棚で検索を続けられ、だめな時は戻せる。2 つのモデルの並びを混ぜると、正しく比べられない。' },
    { k: 'pick', q: '目印を付けずに測ったら、甲 3 問・乙 6 問だった。次にする事は？', opts: ['差が大きいので、すぐ乙に決める', '両方を正しい使い方にして、同じ質問で測り直す', '乙だけに目印を付けて、測り直す'], ans: 1, why: '目印を付け、資料も分けると、甲 6 問・乙 7 問。間違った使い方のままでは、差を見誤る。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: '会議で「埋め込みモデルは乙にする」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['社内の検索には、日本語用の乙を使いましょう', 'なぜなら、資料のほとんどが日本語で、違う言い方の質問が多いからです', '例えば、同じ 8 問で甲は 6 問、乙は 7 問が正しく、料金の差は 1 万頁で 1 ドルほどでした', 'だから乙で始め、英語の手引きは要約で補い、もっと多くの質問で測り続けます'], shuffled: ['例えば、同じ 8 問で甲は 6 問、乙は 7 問が正しく、料金の差は 1 万頁で 1 ドルほどでした', '社内の検索には、日本語用の乙を使いましょう', 'だから乙で始め、英語の手引きは要約で補い、もっと多くの質問で測り続けます', 'なぜなら、資料のほとんどが日本語で、違う言い方の質問が多いからです'], why: '結論を先に言い、わけ、測った数、次の一歩と続ける。数は、自社で測った物に替える。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「一番安いモデルで、よいのでは」。一番よい答えは？', opts: ['はい、安い物ほど得です', '高い物の方が、いつも良いです', '料金の差は 1 万頁で 1 ドルほどです。外れて人が探し直す手間の方が、大きくなります'], ans: 2, why: '外れは、甲が 1 日 25 件、乙が約 12 件。料金だけでなく、手間まで入れて比べる。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「順位表で 1 位の物にすれば、測らなくてよいのでは」。一番よい答えは？', opts: ['順位表は候補を絞るのに使います。自社の資料では順が変わるので、同じ質問で測ります', 'はい、1 位なら、どの会社でも 1 位です', '順位表は、まったく役に立ちません'], ans: 0, why: '33 のモデルを比べた論文でも、どの仕事でも一番の物は無かった。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「モデルを替える時は、検索が止まりますか」。一番よい答えは？', opts: ['はい、直し終わるまで使えません', '止めずに替えられます。今の棚を使いながら、横に新しい棚を作り、測ってから切り替えます', '一度決めたモデルは、ずっと替えません'], ans: 1, why: 'モデルには終わりの日が来る事がある。元の文と、名前と版を残しておけば、作り直せる。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 左の板, その名前, 真ん中の板, その名前, 右の表]
  const QQ = q2('？');
  const yes = (h1, h2, x, w, a, bad, o = {}) => T2(h1, h2, [[x, a ? w : '？']], { hl: a ? 0 : -1, good: a && !bad ? [[0, 1]] : [], bad: a && bad ? [[0, 1]] : [], ...o });
  const Q_FIG = [(a) => [8, q2('候補', '5 つ'), '候補', a ? q2('先に落とす', '→ 後で測る') : QQ, '考える所', one('最後は', [a ? '費用で決める' : '？'])], (a) => [7, q2('甲 と 乙'), '候補', QQ, '比べ方', yes('頼る物', '決め方', a ? '当たりの数' : '？', '自社で測る', a)],
    (a) => [2, q2('日本語の', '文'), '質問の文', QQ, '考える所', yes('測れる物', '対応？', a ? '意味の近さ' : '？', '対応', a)], (a) => [2, q2('お盆は', '休める？'), '質問の文', q2('夏季休業の', '知らせ'), '資料の文', yes('モデル', '弱い所', '甲', '言い回し', a, true)],
    (a) => [3, q2('3,000', 'トークン'), '長い資料', q2('上限', '512'), '考える所', yes('資料の所', '読まれる？', '後ろ', '読まれない', a, true)], (a) => [3, q2('就業規則', '10 頁'), '長い資料', q2('上限', '8,192'), '考える所', yes('資料', 'する事', '10 頁', '先に分ける', a)],
    (a) => [4, q2('経費は？'), '質問の文', QQ, '考える所', yes('付ける所', '知らせる事', '文の頭', '質問か文書か', a)], (a) => [4, q2('経費の精算は', '月末までに…'), '資料の文', QQ, '考える所', yes('渡す文', '目印', '資料', '検索文書:', a)],
    (a) => [5, q2('資料', '1 万頁'), '仕事', q2('100 万で', '0.13 ドル'), '考える所', yes('トークン', '料金', '800 万', '1.04 ドル', a)], (a) => [6, q2('モデルを', '替える'), '仕事', QQ, '考える所', yes('資料', 'する事', a ? '全部' : '？', 'もう一度直す', a)],
    (a) => [6, q2('検索を', '続けたい'), '仕事', QQ, '考える所', yes('新しい棚', '作る所', '並び', '横に作る', a)], (a) => [7, q2('甲 3 問', '乙 6 問'), '考える所', q2('目印なしで', '測った'), '比べ方', yes('次に', 'する事', a ? '使い方' : '？', 'そろえる', a)],
    () => [8, q2('社内の', '検索'), '仕事', q2('8 つの質問で', '測った'), '比べ方', T2('モデル', '正しい', [['甲', '6 問'], ['乙', '7 問']])], () => [5, q2('安い物で', 'よい？'), '考える所', q2('外れの手間も', '見る'), '比べ方', one('答え方は', ['？'])],
    () => [7, q2('1 位なら、', '測らない？'), '考える所', q2('資料が', '違う'), '比べ方', one('答え方は', ['？'])], () => [6, q2('替える時、', '止まる？'), '考える所', q2('前の棚は', '残せる'), '比べ方', one('答え方は', ['？'])]];
  const drawQuiz = inked((t, hits2, ans, q) => { const [no2, l, ln, m, mn, r] = Q_FIG[Math.max(0, quiz.indexOf(q))](!!ans);
    return thing('job', 180, 410, .84, { ...l, term: termOf('job', ln) }) + thing('tool', 500, 410, .84, { ...m, term: termOf('tool', mn) }) + thing('res', 820, 410, .84, r) + namer('job', 180, 520, ln) + namer('tool', 500, 520, mn) + namer('res', 820, 520, '分かる事') +
      note(250, 70, 500, '埋め込みモデルを選ぶ', [`ステップ ${no2}「${STEPS[no2 - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ja: { t: '日本語対応', m: ['日本語対応'], d: '日本語の文どうしの、意味の近さを、正しく測れる事。' },
    maxl: { t: '最大の長さ', m: ['最大の長さ'], d: 'モデルが 1 度に読める、文の量の上限。' },
    tag: { t: '接頭辞（目印）', m: ['接頭辞', '目印'], d: '文の頭に付けて、質問か文書かをモデルに知らせる、短い言葉。' },
    redo: { t: '作り直しの費用', m: ['作り直しの費用'], d: 'モデルを替える時に、全部の資料を直し、測り、切り替えるのにかかる、お金と時間。' },
    model: { t: '埋め込みモデル', m: ['埋め込みモデル'], d: '文を渡すと、意味を表す数の並びを返すモデル。答えの文は作らない。' },
    emb: { t: '埋め込み', m: ['埋め込み'], d: '文の意味を、数の並びに直した物。意味が近い文は、近い並びになる。' },
    vec: { t: '数の並び', m: ['数の並び'], d: 'いくつかの数を、決まった順に置いた物。' },
    map: { t: '意味の地図', m: ['意味の地図'], d: '数の並びを、場所として見た物。近い所にある文ほど、意味が似ている。' },
    dim: { t: '次元数', m: ['次元数'], d: '1 つの埋め込みに入っている、数の個数。' },
    query: { t: 'クエリ', m: ['クエリ'], d: '探す時に打つ、質問の文。' },
    token: { t: 'トークン', m: ['トークン'], d: '文を、モデルが扱う小さなかけらに分けた物。' },
    llm: { t: 'LLM', m: ['LLM'], d: '大量の文で学び、次に来る語を当てて、文を作るモデル。' },
    rag: { t: 'RAG', m: ['RAG'], d: '先に資料を探し、それを読ませて LLM に答えさせる仕組み。' },
    mb: { t: 'MB', m: ['MB'], d: 'しまう量の単位。写真なら、1 枚が入るかどうかの量。' },
    byte: { t: 'バイト', m: ['バイト'], d: 'しまう量の、小さい単位。半角の英字 1 つが、ちょうど入る量。' },
    lic: { t: 'ライセンス', m: ['ライセンス'], d: '作った人が決めた、使ってよい範囲の決まり。' },
    kou: { t: '甲（多言語用）', m: [], d: 'この回の例のモデル。日本語の言い回しに弱く、1 度に読めるのは 512 トークン。' },
    otsu: { t: '乙（日本語用）', m: [], d: 'この回の例のモデル。日本語に強く、英語の資料に弱く、1 度に 8,192 トークン読める。' },
    long: { t: '長い資料', m: [], d: '就業規則のような、10 頁ほど続く資料。1 枚が 1 頁。' },
    old: { t: '前の棚', m: [], d: '今のモデルで直した、数の並びをしまってある所。' },
    neu: { t: '新しい棚', m: [], d: '新しいモデルで直した、数の並びをしまう所。' },
    cand: { t: '候補', m: [], d: '選ぶ前の、いくつかの埋め込みモデル。' },
    text: { t: '文', m: [], d: '数の並びに直す前の、質問や資料の文。' },
    ask: { t: '調べる物', m: [], d: 'その場面で、比べたり、渡したりする物。' },
    person: { t: '決める人', m: [], d: '測った数と費用を見て、使うモデルを決める人。' },
    work: { t: '仕事', m: [], d: '埋め込みモデルにさせる仕事や、その量。' },
    cmp: { t: '比べ方', m: [], d: '2 つのモデルを、どう測って比べるか。' },
    q: { t: '考える所', m: [], d: 'この場面で、決める事や、確かめる事。' },
    table: { t: '結果の板', m: [], d: 'その場面で分かった事。当たり外れ、数、決める事など。' },
    say2: { t: '見ている物', m: ['見ている物'], d: 'その場面で、調べている質問や資料。' },
    got: { t: '分かる事', m: ['分かる事'], d: 'その場面で、出てくる結果や、決まる事。' },
    input: { t: '渡す物', m: [], d: 'その場面で、次へ渡る質問・資料・数の並び。' },
    mark: { t: '結果の札', m: [], d: 'その時に、下の物で起きた事や、分かった事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-117', tab: '埋め込みモデルを選ぶ', color: C.orange,
    kick: 'AI・機械学習 ・ 第 118 回 ／ 全 251 回', title: '埋め込みモデルを選ぶ',
    goal: '2 つのモデルを自社の質問で測り比べ、選んだわけを数と費用で提案できる',
    metrics: [{ k: 'say', label: '見ている物' }, { k: 'ans', label: '分かる事' }],
    legend: [['質問・資料', C.blue], ['埋め込みモデル', C.orange], ['新しい並び', C.purple], ['結果・正しい', C.green], ['人が決める事', C.teal], ['外れた・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { QS, MODELS, RAW, BEST, miss, good, fee, mb, lost, labWhy, NM, termOf, TERM_OF }, // 頁の中の計算（ai-117.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: '埋め込みモデルは、条件で落とし、正しい使い方で測り、費用と替えやすさで決める。元の文と版を残し、作り直せる形にしておく' });
})();
