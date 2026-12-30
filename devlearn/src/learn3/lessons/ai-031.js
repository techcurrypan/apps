// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-031：データを集めて整える（全 8 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）の描き方を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：デジタル庁「オープンデータ基本指針」、国立国語研究所「コーパスとは」、Google Machine Learning Crash Course（データの質・印・分け方・偏り）、scikit-learn の手引き（欠損値・漏れ）。URL と確かめた日は docs/content-sources.md 第 7 章。
// 部品と流れの道具は ai-005.js と同じ形（同じ物は、どの回でも同じ形と色）。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const tagS = (x, y, s, o = {}) => tag(x, y, s, { mono: false, ...o }); // 札の字は本文と同じ字（Windows では等幅の代わりの字が枠からはみ出すため）

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };

  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;

  // ---- 頁の中の計算（乱数なし。ai-031.test.ts が確かめる） ----
  // 靴の店の「返品されるか」を当てる。見本は [足に合う大きさとの差（ミリ）, 返品（1 あり・0 なし）]。null は、差が書いていない所
  const DIRTY = [[2, 0], [8, 1], [8, 1], [null, 1]]; // 3 件目は、2 件目と同じ注文がもう一度入った物
  const CLEAN = [[2, 0], [8, 1]], LEATHER = [[1, 0], [5, 1]];
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // 境目：返品なしの差の平均と、返品ありの差の平均の、ちょうど真ん中。空の所は、コンピュータが 0 と読む例
  const border = (d) => (mean(d.filter((r) => !r[1]).map((r) => r[0] || 0)) + mean(d.filter((r) => r[1]).map((r) => r[0] || 0))) / 2;
  const NEW_MM = 4, B_BAD = border(DIRTY), B_OK = border(CLEAN), B_LEA = border(LEATHER);
  const byBorder = (d, b) => d.filter(([x, y]) => (x > b ? 1 : 0) === y).length; // 当たった件数
  // 訓練・検証・試験に分ける 8 件（同じ注文は、2 つの組に入れない）
  const TRAIN = [[1, 0], [3, 0], [4, 1], [12, 1]], VALID = [[7, 1], [2, 0]], TEST = [[10, 1], [0, 0]];
  const byHeart = (d, learned) => d.filter(([x, y]) => { const m = learned.find((r) => r[0] === x); return (m ? m[1] : 0) === y; }).length; // 丸暗記：覚えた差なら同じ答え、無ければ「なし」
  // 答えの漏れ：返金日は、返品された後にだけ書かれる列。known：試験の表には書いてあり、本番の注文にはまだ無い
  const LEARN = [[1, 0], [3, 0], [7, 1], [9, 1]], ORDERS = [[0, 0], [4, 0], [2, 1], [10, 1]], LIVE = [[4, 0], [6, 0], [8, 1], [12, 1]]; // 訓練・試験・本番。どれも別の注文
  const REFUND = [['—', '—', '5 日', '8 日'], ['—', '—', '6 日', '9 日']]; // 訓練の表、試験の表
  const byRefund = (d, known) => d.filter(([, y]) => (known ? y : 0) === y).length;
  // コーパス：客の声 4 件（名前と電話番号は消した後）
  const VOICES = ['サイズが小さい', '色が違う', '小さくて痛い', 'かなり小さい'], count = (w) => VOICES.filter((v) => v.includes(w)).length;
  // アノテーション：写真 4 枚の「傷」の印。[1 人目, 2 人目の初め, 2 人目が決まりを読んだ後]
  const ANN = [[1, 0, 1, 0], [1, 0, 0, 0], [1, 0, 1, 0]], same = (a, b) => a.filter((v, i) => v === b[i]).length;
  const YN = (v) => (v ? 'あり' : 'なし');

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    person: { k: 'person', c: C.teal, term: 'person' },
    person2: { k: 'person', c: C.teal, term: 'person' },
    shelf: { k: 'shelf', c: C.blue, term: 'open' },
    cond: { k: 'cond', c: C.gray, term: 'cond' },
    days: { k: 'days', c: C.blue, term: 'table' },
    voices: { k: 'voices', c: C.blue, term: 'corpus' },
    words: { k: 'words', c: C.green, term: 'words' },
    labels: { k: 'labels', c: C.blue, term: 'label' },
    guide: { k: 'guide', c: C.gray, term: 'guide' },
    tbl: { k: 'tbl', c: C.blue, term: 'sample' },
    head: { k: 'head', c: C.orange, term: 'model' },
    train: { k: 'pair', c: C.blue, term: 'train' },
    valid: { k: 'pair', c: C.blue, term: 'valid' },
    test: { k: 'pair', c: C.blue, term: 'test' },
    leak: { k: 'leak', c: C.blue, term: 'refund' },
    score: { k: 'score', c: C.green, term: 'score' }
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
  const mm = (v) => (v === null ? '空' : String(v));
  // 返品の表：注文の番号・差（ミリ）・返品。o.d：中身の形（'dirty' 欠けと重なりのある 4 行、'known' 欠けを外した 3 行、'clean' 2 行、'lea' 革靴を足した 4 行）
  const T_ROWS = { dirty: [['1', 2, 0], ['2', 8, 1], ['2', 8, 1], ['3', null, 1]], known: [['1', 2, 0], ['2', 8, 1], ['2', 8, 1]], clean: [['1', 2, 0], ['2', 8, 1]], one: [['1', 2, 0], ['2', 8, 1], ['3', null, 1]], lea: [['1', 2, 0], ['2', 8, 1], ['革 4', 1, 0], ['革 5', 5, 1]] };
  const drawRet = (ob, o = {}) => drawTbl(ob, 186, [['注文', 34], ['差', 93], ['返品', 150]], T_ROWS[o.d || 'dirty'].slice(0, o.n ?? 4).map(([a, b, y]) => [a, mm(b), YN(y)]), { bad: (o.d || 'dirty') === 'dirty' ? [[3, 1]] : o.d === 'one' ? [[2, 1]] : [], ...o });
  // 訓練・検証・試験の表：差と返品だけ。id で中身を決める
  const PAIRS = { train: TRAIN, valid: VALID, test: TEST };
  const drawPair = (ob, o = {}) => drawTbl(ob, 132, [['差', 34], ['返品', 90]], (o.d || PAIRS[ob.id] || TRAIN).slice(0, o.n ?? 4).map(([x, y]) => [String(x), YN(y)]), o);
  // 返金日の入った表：o.p：train 訓練データ、test 試験データ、live 本番の注文（返金日も返品も、まだ無い）、o.cut：返金日の列を外した
  const drawLeak = (ob, o = {}) => { const live = o.p === 'live', R = { train: LEARN, test: ORDERS, live: LIVE }[o.p || 'train'], F = REFUND[o.p === 'test' ? 1 : 0]; return o.cut ? drawTbl(ob, 186, [['差', 50], ['返品', 136]], R.map(([x, y]) => [String(x), YN(y)]), o) : drawTbl(ob, 186, [['差', 28], ['返金日', 91], ['返品', 156]], R.map(([x, y], i) => [String(x), live ? '—' : F[i], live ? '？' : YN(y)]), o); };
  // 会社の売れた数の表に、公開された気温を足す。o.n：気温が入った行の数
  const DAYS = [['1 日', '5 足', '20℃'], ['2 日', '7 足', '24℃'], ['3 日', '12 足', '28℃']];
  const drawDays = (ob, o = {}) => drawTbl(ob, 214, [['日', 34], ['売れた', 104], ['気温', 177]], DAYS.map((r, i) => [r[0], r[1], i < (o.n ?? 3) ? r[2] : '空']), { bad: [0, 1, 2].filter((i) => i >= (o.n ?? 3)).map((i) => [i, 2]), ...o });
  // 公開の棚：本棚の形。冊子の 1 つが、公開されたデータの集まり
  const drawShelf = (ob, o = {}) => { BS = ob.s; const bk = (x, y, h, c, on) => `<rect x="${x}" y="${y - h}" width="15" height="${h}" rx="2" fill="${c}" ${SK} ${on ? 'stroke-width="3"' : ''}/>`, cs = [C.blue, C.green, C.purple, C.yellow, C.orange, C.teal, C.gray];
    return drawBoard(ob, 156, 142, `<rect x="8" y="8" width="140" height="126" rx="4" fill="#efe6d6"/>` + tx(78, 30, '公開の棚', { a: 'middle' }) + [0, 1].map((r) => [0, 1, 2, 3, 4, 5, 6].map((i) => bk(14 + i * 18.6, 84 + r * 46, 30 + ((i * 5 + r * 3) % 4) * 3, cs[(i + r * 3) % 7], false)).join('') + `<path d="M8 ${85 + r * 46}H148" stroke="${INKC}" stroke-width="3"/>`).join(''), { ...o, c: '#c9a36a' }); };
  // 使う条件の板：o.v 0＝仕事で使える物、1＝研究だけの物、-1＝まだ読んでいない
  const drawCond = (ob, o = {}) => { BS = ob.s; const v = o.v ?? 0; return drawBoard(ob, 176, 142, tx(88, 30, '使う条件', { a: 'middle' }) + `<path d="M10 38H166" stroke="${INKC}" stroke-width="1.4"/>` + (v < 0 ? tx(88, 76, 'まだ、', { a: 'middle' }) + tx(88, 104, '読んでいない', { a: 'middle' }) : tx(12, 66, '仕事で使う') + tx(164, 66, v ? '×' : '○', { a: 'end', c: v ? '#c0392b' : '#1f7a4d' }) + tx(12, 94, '研究で使う') + tx(164, 94, '○', { a: 'end', c: '#1f7a4d' }) + tx(12, 122, '出どころ') + tx(164, 122, '書く', { a: 'end' })), { ...o, c: C.gray }); };
  // コーパスの板：客の声を 1 行に 1 件。o.n：入った件数、o.w：光らせる言葉
  const drawVoices = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 186, 142, tx(93, 29, '客の声', { a: 'middle' }) + `<path d="M10 36H176" stroke="${INKC}" stroke-width="1.4"/>` + VOICES.slice(0, o.n ?? 4).map((v, i) => (o.w && v.includes(o.w) ? row(38 + i * 24.5, 170, C.yellow) : '') + tx(14, 58 + i * 24.5, v)).join(''), { ...o, c: C.blue }); };
  // 言葉の表：コーパスから数えた回数。o.n：数えた言葉の数
  const WORDS = [['小さい', '小さ'], ['色', '色'], ['痛い', '痛']];
  const drawWords = (ob, o = {}) => drawTbl(ob, 150, [['言葉', 46], ['回数', 112]], WORDS.map(([w, k], i) => [w, i < (o.n ?? 3) ? `${count(k)} 回` : '？']), { ...o, c: C.green });
  // 写真の小さい絵：番号と靴。1 枚目は長い傷、3 枚目は短い擦れた跡
  const shot = (i) => { const y = 38 + i * 25; return tx(8, y + 21, String(i + 1)) + `<rect x="26" y="${y}" width="42" height="22" rx="3" fill="#dfe8ef" stroke="${INKC}" stroke-width="1.2"/><path d="M31 ${y + 17}v-11q5 4 9 2q4 6 17 6q6 1 6 3Z" fill="#e8b04a" stroke="${INKC}" stroke-width="1.2" stroke-linejoin="round"/>` + (i === 0 ? `<path d="M36 ${y + 13}l14 2" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/>` : i === 2 ? `<path d="M44 ${y + 13}l5 1" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/>` : ''); };
  // 印の表：写真 4 枚に、2 人が付けた印。o.a・o.b：付けた枚数、o.fix：決まりを読んだ後
  const drawLabels = (ob, o = {}) => drawTbl(ob, 236, [['写真', 40], ['1 人目', 118], ['2 人目', 195]], [0, 1, 2, 3].map((i) => ['', i < (o.a ?? 4) ? YN(ANN[0][i]) : '', i < (o.b ?? 4) ? YN(ANN[o.fix ? 2 : 1][i]) : '']), { bad: !o.fix && (o.b ?? 4) > 2 && (o.a ?? 4) > 2 ? [[2, 1], [2, 2]] : [], ...o, over: [0, 1, 2, 3].map(shot).join('') });
  // 決まりの紙：印の付け方。o.on：書いてある
  const drawGuide = (ob, o = {}) => { BS = ob.s; return drawBoard(ob, 176, 142, tx(88, 30, '付け方の決まり', { a: 'middle', z: 18 }) + `<path d="M10 38H166" stroke="${INKC}" stroke-width="1.4"/>` + (o.on === false ? tx(88, 90, '（空）', { a: 'middle' }) : tx(12, 68, '1cm より長い') + tx(12, 95, '擦れた跡は、') + tx(12, 122, '傷「あり」')), { ...o, c: C.gray }); };
  // 結果の板：rows＝[[名前, 字, 色], …]
  const drawScore = (ob, o = {}) => { BS = ob.s; const r = o.rows || [], w = 170; return drawBoard(ob, w, 142, tx(w / 2, 28, o.t || '確かめ', { a: 'middle' }) + `<path d="M10 38H${w - 10}" stroke="${INKC}" stroke-width="1.4"/>` + r.map(([a, b, c], i) => tx(12, 75 + i * 29.5, a) + tx(w - 12, 75 + i * 29.5, b, { a: 'end', c: c || INKC })).join(''), { ...o, c: C.green }); };
  const DRAW = { person: drawPerson, shelf: drawShelf, cond: drawCond, days: drawDays, voices: drawVoices, words: drawWords, labels: drawLabels, guide: drawGuide, tbl: drawRet, head: drawHead, pair: drawPair, leak: drawLeak, score: drawScore };
  const RED = '#c0392b', GRN = '#1f7a4d';

  // 場面を描く：o.of[id]：その物の様子
  function scene(o = {}) { let s = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).x - at(b).x);
    for (const id of ids) { const q = at(id); s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${DRAW[q.k](q, (o.of || {})[id] || {})}<!--${id}--></g>`; } // <!--id-->：名前の札が入る所（named）
    return s; }
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は実物で描く（B-15）：封筒・字の札。札は物と 1 つの組にする
  const env = (q, s = .62) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-36, -4, 72, 8, 3), 0, 52, C.blue, { topPct: 30, shadow: false }, L) + onFront(L, -36, 4, 52, s, `<rect x="3" y="3" width="66" height="46" rx="3" fill="#fffdf8" ${SK}/><path d="M4 5L36 28L68 5" fill="none" ${SK}/>`); };
  const slip = (q, w, c = C.blue, s = .62) => { BS = 1; const L = localProj(q[0], q[1], s); return rprism(rrectPts(-50, -4, 100, 8, 3), 0, 50, c, { topPct: 30, shadow: false }, L) + onFront(L, -50, 4, 50, s, `<rect x="3" y="3" width="94" height="44" rx="3" fill="#fffdf8" ${SK}/>` + tx(50, 35, w, { a: 'middle', z: 27 })); };
  const carry = (q, w, c, o = {}) => { const g = [q[0], q[1] - 18]; return `<g data-term="${o.term || 'input'}" style="cursor:help">${o.kind === 'mail' ? env(g) : slip(g, o.w || '', c)}${say(q, w, c, 1, '')}</g>`; };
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
  const OUT = [70, 258]; // 客の頼みは、いつも図の左の外から来る
  const N4 = [24, 264, 504, 744], N3 = [20, 352, 684]; // 下の札の左の端
  const TOP = 208; // 答え・渡す物の札：物の真上
  const Z3 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[168, 500, 832][i], 370, s]])), Z4 = (...a) => Object.fromEntries(a.map(([id, s], i) => [id, [[140, 380, 620, 860][i], 364, s]])); // 板は高く、床は広いので、物ごとに大きさを決める
  const num = (n) => String(Math.round(n * 10) / 10);

  const on = (t, i) => t >= B(i) && t < B(i + 1);
  const D3 = (...ids) => ids.map((id) => at(id)).reduce((a, q) => (a && q ? [...a, q] : null), []);
  const N_BAD = num(B_BAD), N_OK = num(B_OK), N_LEA = num(B_LEA), of4 = (n) => `${n} / 4`;

  // 1：データの質とは
  const S_Q = { kind: 'intro', short: 'データの質', title: 'データの質：AI の良し悪しは、渡すデータで決まる', cam: CAM, terms: [], dur: B(5) + 1500,
    aim: 'AI の良し悪しは、渡すデータの質で決まる',
    layout: Z3(['tbl', .78], ['head', .97], ['score', .78]),
    metrics: { say: '返品の表', ans: '返品の予想' },
    now: [[0, '結論：AI の良し悪しは、データの質で決まる', 'データの質とは、したい事に役立ち、信じて使えることです。学び終えると、欠け・偏り・答えの漏れを見つけて直せます。'],
      [B(1), '理由：書いてある事だけから、学ぶから', '表には、足と靴の大きさの差と、返品の有無があります。差が空の所を、この例では 0 と読みました。モデルは気づきません。'],
      [B(2), '具体例：欠けた表で学ぶと、外れる', `境目は ${N_BAD} ミリになりました。差が境目より大きいと「返品あり」と答えます。${NEW_MM} ミリの靴は返品されないのに、外れです。`],
      [B(3), '具体例：表を整えて、学び直す', `空の行と、重なった行を外して学び直します。モデルの作りは同じなのに、境目は ${N_OK} ミリに変わりました。`],
      [B(4), '具体例：同じ 4 ミリを、今度は当てる', `${NEW_MM} ミリは、境目の ${N_OK} ミリより小さいので「返品なし」と答えます。本当も「なし」なので、当たりです。`],
      [B(5), '結論：だから、モデルより先に表を見る', 'AI の良し悪しは、データの質で決まります。だから、モデルを替える前に、渡した表を人が見ます。']],
    paras: [p('<b>結論：</b>AI の良し悪しは、渡すデータの質で決まります。<b>データの質</b>とは、したい事に役立ち、信じて使えることです。この回を終えると、集めた表の欠け・偏り・答えの漏れを見つけて直し、直した事を会議で説明できるようになります。', 0),
      p('<b>理由：</b><b>モデル</b>は、渡されたデータから答え方を作るからです。靴の店で「この注文は返品されるか」を当てる例で見ます。学ばせる 1 件 1 件を<b>見本</b>と呼びます。見本には、足に合う大きさと送った靴との<b>差</b>（ミリ）と、返品の有無が書いてあります。学ぶ時に入れるのが<b>渡す物</b>、答えとして出るのが<b>出てくる物</b>です。', B(1)),
      p(`<b>具体例：</b>この例のモデルは、返品なしの差の平均と、返品ありの差の平均の真ん中を<b>境目</b>にします。空の所を 0 と読むと、境目は ${N_BAD} ミリです。表を整えると ${N_OK} ミリになり、${NEW_MM} ミリの注文を正しく「なし」と答えます。`, B(2)),
      p('<b>結論：</b>だから、答えがおかしい時は、モデルを替える前に、渡した表を人が見ます。', B(5))],
    callout: ['試験での問われ方', '「データは多いほど、必ず良い AI になる」は誤りです。間違いや偏りのあるデータを増やすと、間違いも増えます。量と質の両方を見ます。'],
    changes: [['+', '答えがおかしい時に、最初に見る所：渡した表']],
    draw: fixed((t) => { const q = D3('tbl', 'head', 'score'); if (!q) return scene(); const [d, h, r] = q;
      const a = [d.x + 50, 290], z = [h.x - 40, 290], out = [h.x + 40, 290], y = [r.x - 30, 290], ok = t >= B(3), done = t >= B(2) + 1050;
      const rows = t >= B(4) + 1050 ? [['答え', 'なし', GRN], ['本当', 'なし'], ['→', '当たり', GRN]] : ok ? [['答え', '？'], ['本当', 'なし']] : done ? [['答え', 'あり', RED], ['本当', 'なし'], ['→', '外れ', RED]] : [['答え', '？'], ['本当', 'なし']];
      let s = link(d, h, 100, 84) + link(h, r, 84, 92) + scene({ of: { tbl: { d: ok ? 'clean' : 'dirty', hl: on(t, 1) ? 3 : -1 }, head: { lit: (t >= 1650 && t < B(1)) || (t >= B(1) + 850 && t < B(2)) || (t >= B(2) + 450 && t < B(2) + 800) || (t >= B(3) + 750 && t < B(4)) || (t >= B(4) + 450 && t < B(4) + 800) }, score: { rows } } });
      s = named(s, [d, '見本：返品の表'], [h, 'モデル：当てる頭'], [r, '答え合わせ：4 ミリの靴']);
      s += send(t, 950, 650, a, z, '見本', C.blue, { w: '表', term: 'sample' }) + (t >= 1650 && t < B(1) ? say([h.x, TOP], '表から学ぶ', C.orange) : '');
      if (on(t, 1)) s += (t >= B(1) + 200 ? say([d.x, TOP], '差が、空', C.red) : '') + send(t, B(1) + 350, 500, a, z, '空の行', C.blue, { w: '空', term: 'missing' }) + (t >= B(1) + 850 ? say([h.x, TOP], '0 と読む', C.red) : '');
      if (t >= B(2)) s += say([h.x, TOP], `境目：${t >= B(3) + 750 ? N_OK : N_BAD} ミリ`, C.orange);
      const ask = (b, w, c) => send(t, b, 450, OUT, z, '新しい注文', C.blue, { w: `${NEW_MM} ミリ` }) + send(t, b + 550, 450, out, y, '答え', c, { w, term: 'output' });
      s += ask(B(2), 'あり', C.red) + ask(B(4), 'なし', C.green);
      s += send(t, B(3) + 200, 550, a, z, '整えた見本', C.blue, { w: '表', term: 'sample' });
      s += concl(t, B(5), 'AI の良し悪しは、データの質で決まる', 'データの質 ＝ したい事に役立ち、信じて使えること', 560, 'モデルを替える前に、渡した表を見る');
      s += reason(t, 'モデルは、書いてある事だけから学ぶから', 'この例は、空の所を 0 と読む。おかしいとは、気づかない');
      s += note(N3[0], 470, 296, '具体例　欠けた表', [`境目が ${N_BAD} ミリになった`, ['→ 4 ミリの靴を外した', C.red]], C.red, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　整えた表', ['空と重なりを外した', `→ 境目が ${N_OK} ミリに`], C.orange, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　同じ 4 ミリ', ['モデルの作りは同じ', ['→ 今度は当たった', C.green]], C.green, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 2：オープンデータセット
  const S_OPEN = { kind: 'inside', short: '公開データ', title: 'オープンデータセット：公開されたデータを、条件を読んで使う', cam: CAM, dur: B(5) + 1500,
    aim: 'オープンデータセットとは、だれでも使えるように公開されたデータの集まり',
    layout: Z3(['shelf', .78], ['cond', .78], ['days', .78]),
    metrics: { say: '公開された気温', ans: '気温の入った表' },
    now: [[0, '結論：公開された、データの集まり', 'オープンデータセットとは、だれでも手に入れて使えるように公開された、データの集まりです。使う条件が付いています。'],
      [B(1), '理由：会社の中に、無いデータがあるから', '店の表に、売れた数はあっても気温がありません。一から測ると、時間もお金もかかります。公開された物なら、すぐに足せます。'],
      [B(2), '具体例：先に、使う条件を読む', '公開された気温の記録を見つけました。条件は「仕事に使える・出どころを書く」です。これなら使えます。'],
      [B(3), '具体例：店の表に、気温を足す', '日付をそろえて、3 日分の気温を足します。これで、気温と売れた数の関係を学ばせられます。'],
      [B(4), '具体例：研究だけの物は、使わない', '別の集まりは、条件が「研究だけ」でした。公開されていても、会社の仕事には使えません。'],
      [B(5), '結論：だから、条件と中身を先に読む', 'オープンデータセットは、公開されたデータの集まりです。だから、使う条件と、いつ・どう集めた物かを先に読みます。']],
    paras: [p('<b>結論：</b><b>オープンデータセット</b>とは、だれでも手に入れて使えるように公開された、データの集まりです。国や自治体、大学、会社などが出しています。使ってよい範囲を決めた<b>使う条件</b>（ライセンスや利用規約）が付いています。', 0),
      p('<b>理由：</b>会社の中に無いデータや、一から集めると時間とお金がかかるデータがあるからです。天気・人口・地図などは、公開された物を足す方が早く済みます。', B(1)),
      p('<b>具体例：</b>売れた数を書いた店の表に、同じ日付の気温を足しました。足す前に見るのは 3 つです。(1) 仕事に使えるか。(2) 出どころを書く決まりがあるか。(3) いつ・どこで・どう集めた物か。遠い町の気温では、店の役に立ちません。', B(2)),
      p('<b>結論：</b>だから、公開されているだけで安心せず、条件と中身を読んでから使います。使った物の名前・場所・確かめた日を、記録に残します。', B(5))],
    callout: ['似た言葉との区別', '国の指針の「オープンデータ」は、仕事でも使える・機械で読める・無料、の 3 つを満たす物です（2024 年 7 月改正）。「公開データセット」と呼ばれる物には、研究だけに限る物もあります。'],
    changes: [['+', '会社に無いデータを足す道と、先に読む条件']],
    draw: fixed((t) => { const q = D3('shelf', 'cond', 'days'); if (!q) return scene(); const [d, c, r] = q;
      const a = [d.x + 50, 290], z = [c.x - 30, 290], y = [r.x - 40, 290], v = t < B(2) + 600 ? -1 : t < B(4) + 600 ? 0 : 1, n = t < B(3) + 650 ? 0 : t < B(3) + 800 ? 1 : t < B(3) + 950 ? 2 : 3;
      let s = link(d, c, 92, 100) + link(c, r, 100, 104) + scene({ of: { cond: { v }, days: { n, hc: on(t, 1) && t >= B(1) + 200 ? 2 : -1 } } });
      s = named(s, [d, '公開の棚'], [c, '使う条件'], [r, '店の表：売れた数']);
      s += send(t, 950, 650, a, [d.x + 170, 290], 'データの集まり', C.blue, { w: '気温', term: 'open', keep: t < B(1) });
      if (on(t, 1) && t >= B(1) + 450) s += say([r.x, TOP], '気温が、店に無い', C.red);
      s += send(t, B(2), 550, a, z, '気温の記録', C.blue, { w: '気温', term: 'open' }) + (t >= B(2) + 700 && t < B(4) ? say([c.x, TOP], '仕事に使える', C.green) : '');
      s += send(t, B(3), 650, a, y, '3 日分の気温', C.blue, { w: '気温', h: 60, term: 'open' }) + (t >= B(3) + 1000 ? say([r.x, TOP], '気温が入った', C.green) : '');
      s += send(t, B(4), 550, a, z, '別の集まり', C.blue, { w: '写真', term: 'open' }) + (t >= B(4) + 700 ? say([c.x, TOP], '仕事には使えない', C.red) : '');
      s += concl(t, B(5), 'オープンデータセット ＝ だれでも使えるように公開された、データの集まり', '使う条件（ライセンス）が付いている', 480, '条件と、いつ・どう集めたかを、先に読む');
      s += reason(t, '会社の中に、無いデータがあるから', '一から集めると、時間もお金もかかる。公開された物なら、すぐに足せる');
      s += note(N3[1], 470, 296, '具体例　条件を読む', ['仕事に使える → 使う', ...(t >= B(4) + 1100 ? [['研究だけ → 使わない', C.red]] : [])], C.gray, t >= B(4) + 1100 ? (ap(t, B(4) + 1100), 1) : ap(t, B(2) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　気温を足す', ['日付をそろえて足す', '→ 気温との関係を学べる'], C.green, ap(t, B(3) + 1100, 400));
      return s; }) };

  // 3：コーパス
  const S_COR = { kind: 'mech', short: 'コーパス', title: 'コーパス：文や話し言葉を、調べられる形で集める', cam: CAM, dur: B(5) + 1500,
    aim: 'コーパスとは、文や話し言葉を大量に集め、調べられるようにしたデータ',
    layout: Z3(['person', .95], ['voices', .78], ['words', .78]),
    metrics: { say: '客の声', ans: '言葉の回数' },
    now: [[0, '結論：文を大量に集めた、調べられるデータ', 'コーパスとは、決めた方針で文や話し言葉を大量に集め、コンピュータで調べられるようにしたデータです。'],
      [B(1), '理由：1 件では、よくある言い方か不明だから', '「小さい」という声が 1 件あっても、よくある悩みかは分かりません。たくさん集めて数えると、見えてきます。'],
      [B(2), '具体例：客の声を、1 か所に集める', `客の声を ${VOICES.length} 件に増やします。本物は、何万件も集めます。名前と電話番号は、集める時に消します。`],
      [B(3), '具体例：言葉ごとに、回数を数える', `「小さい」は ${count('小さ')} 回、「色」と「痛い」は ${count('色')} 回ずつでした。大きさの悩みが一番多い、と分かります。`],
      [B(4), '具体例：集めた所で、回数は変わる', `この ${VOICES.length} 件は、苦情の窓口だけの声です。ほめ言葉は 0 回ですが、客がほめていないとは言えません。`],
      [B(5), '結論：だから、どこから集めたかを残す', 'コーパスは、文や話し言葉を集めたデータです。集めた所で中身が変わるので、どこから・いつ集めたかを書き残します。']],
    paras: [p('<b>結論：</b><b>コーパス</b>とは、決めた方針で文や話し言葉を大量に集め、コンピュータで調べられるようにしたデータです。言葉を扱う AI は、コーパスから言葉の使われ方を学びます。', 0),
      p('<b>理由：</b>1 件の文だけでは、よくある言い方か、たまたまかが分からないからです。たくさん集めて数えると、よく使われる言葉や、言葉のつながりが見えます。', B(1)),
      p(`<b>具体例：</b>客の声 ${VOICES.length} 件で数えると、「小さい」が ${count('小さ')} 回で一番でした。でも、集めた所は苦情の窓口だけです。店の感想カードも足さないと、ほめ言葉は 1 つも入りません。国の研究所のコーパスは、本・雑誌・新聞・ブログなどから、かたよらないように選んで 1 億語を集めています（2026 年 12 月に確認）。`, B(3)),
      p('<b>結論：</b>だから、どこから・いつ・何件集めたかと、名前などを消したかを書き残します。', B(5))],
    callout: ['似た言葉との区別', '「コーパス」は、文や話し言葉という「中身」の名前です。「オープンデータセット」は、公開されているという「出し方」の名前です。公開されたコーパスは、両方に当たります。'],
    changes: [['+', '言葉のデータを集め、数えて使う形']],
    draw: fixed((t) => { const q = D3('person', 'voices', 'words'); if (!q) return scene(); const [d, c, r] = q;
      const a = [d.x + 40, 290], z = [c.x - 50, 290], out = [c.x + 60, 290], y = [r.x - 30, 290];
      const n = t < 1600 ? 0 : t < B(2) + 650 ? 1 : t < B(2) + 800 ? 2 : t < B(2) + 950 ? 3 : 4, m = t < B(3) + 500 ? 0 : t < B(3) + 750 ? 1 : t < B(3) + 900 ? 2 : 3;
      let s = link(d, c, 70, 104) + link(c, r, 104, 88) + scene({ of: { voices: { n, w: on(t, 3) ? '小さ' : '' }, words: { n: m, hl: on(t, 3) && t >= B(3) + 500 ? 0 : -1 } } });
      s = named(s, [d, '集める人'], [c, 'コーパス：客の声'], [r, '言葉の回数']);
      s += send(t, 950, 650, a, z, '客の声', C.blue, { kind: 'mail' });
      if (on(t, 1)) s += say([r.x, TOP], t < B(1) + 600 ? 'よくある悩み？' : '1 件では、分からない', t < B(1) + 600 ? C.teal : C.red);
      s += send(t, B(2), 650, a, z, `残りの ${VOICES.length - 1} 件`, C.blue, { kind: 'mail' }) + (on(t, 2) && t >= B(2) + 950 ? say([c.x, TOP], '名前は、消した', C.green) : '');
      s += send(t, B(3), 500, out, y, '小さい', C.blue, { w: '小さい', term: 'corpus' }) + (on(t, 3) && t >= B(3) + 900 ? say([r.x, TOP], `「小さい」が ${count('小さ')} 回`, C.green) : '');
      if (t >= B(4)) s += say([c.x, TOP], '集めた所：苦情の窓口', C.red) + (t >= B(4) + 600 ? say([r.x, TOP], 'ほめ言葉：0 回', C.red) : '');
      s += concl(t, B(5), 'コーパス ＝ 文や話し言葉を大量に集め、調べられるようにしたデータ', '言葉を扱う AI は、ここから言葉の使われ方を学ぶ', 560, 'どこから・いつ集めたかを、書き残す');
      s += reason(t, '1 件では、よくある言い方かが分からないから', 'たくさん集めて数えると、どの言葉がよく使われるかが見える');
      s += note(N3[1], 470, 296, '具体例　集める', [`客の声を ${VOICES.length} 件`, '名前と電話番号は消す'], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　数える', [`「小さい」が ${count('小さ')} 回で一番`, '→ 大きさの悩みが多い'], C.green, ap(t, B(3) + 1100, 400));
      s += note(N3[0], 470, 296, '具体例　集めた所', ['苦情の窓口だけ', ['→ ほめ言葉は入らない', C.red]], C.red, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 4：アノテーション
  const S_ANN = { kind: 'mech', short: '印を付ける', title: 'アノテーション：1 件ごとに、正解の印を付ける', cam: CAM, dur: B(5) + 1500,
    aim: 'アノテーションとは、データの 1 件ごとに、正解になる印を付ける作業',
    layout: Z4(['person', .86], ['labels', .74], ['person2', .86], ['guide', .74]),
    metrics: { say: '靴の写真', ans: '傷の印' },
    now: [[0, '結論：1 件ごとに、正解の印を付ける', 'アノテーションとは、データの 1 件ごとに、正解になる印を付ける作業です。例では、靴の写真に「傷あり・なし」を付けます。'],
      [B(1), '理由：正解つきの見本で、学ばせるから', '正解つきの見本で学ぶ型を、教師あり学習と言います。写真に傷の有無は書いてないので、人が印を付けます。モデルは印をまねます。'],
      [B(2), '具体例：1 人目が、4 枚に印を付ける', '1 人目が、残りの写真にも印を付けます。これで 4 枚とも、正解つきの見本になりました。'],
      [B(3), '具体例：2 人目と、1 枚ずれた', `同じ写真に、2 人目も付けます。同じ印は 4 枚中 ${same(ANN[0], ANN[1])} 枚でした。3 枚目の擦れた跡で、見方が分かれました。`],
      [B(4), '具体例：決まりを書くと、印がそろう', `「1cm より長い擦れた跡は、傷あり」と決めました。2 人目が付け直すと、4 枚中 ${same(ANN[0], ANN[2])} 枚がそろいます。`],
      [B(5), '結論：だから、決まりを先に書く', 'アノテーションは、正解の印を付ける作業です。だから、付け方の決まりを先に書き、同じ物を 2 人で付けて確かめます。']],
    paras: [p('<b>結論：</b><b>アノテーション</b>とは、データの 1 件ごとに、正解になる印（<b>ラベル</b>）を付ける作業です。写真なら「傷あり・傷なし」、客の声なら「苦情・ほめ言葉」のように付けます。', 0),
      p('<b>理由：</b>写真や文は、そのままでは正解が分からないからです。正解つきの見本で学ぶ<b>教師あり学習</b>のモデルは、人が付けた印を正解と信じて学びます。印がばらばらなら、ばらばらな答え方を学びます。正解なしで、似た物をまとめる学び方なら、この印は要りません。', B(1)),
      p(`<b>具体例：</b>2 人が同じ 4 枚に印を付けると、同じ印は ${same(ANN[0], ANN[1])} 枚でした。どちらかを叱る前に、決まりを見直します。「1cm より長い擦れた跡は、傷あり」と書くと、4 枚ともそろいました。人が付ける作業には、時間とお金がかかります。先に少しだけ付けて、1 枚にかかる時間を測ると、全部の費用を見積もれます。`, B(3)),
      p('<b>結論：</b>だから、付け方の決まりを先に書き、一部を 2 人で付けて、そろうかを確かめてから、全部を始めます。', B(5))],
    callout: ['試験での問われ方', '「アノテーションは、モデルが答えを出すこと」は誤りです。学ばせる前に、正解の印を付ける作業です。ソフトに下書きをさせる時も、人が確かめます。'],
    changes: [['+', '正解つきの見本を、自分で作る道']],
    draw: fixed((t) => { const q = D3('person', 'labels', 'person2', 'guide'); if (!q) return scene(); const [u, l, w, g] = q;
      const a = [u.x + 20, 290], z = [l.x - 30, 290], b = [w.x - 20, 290], y = [l.x + 40, 290], fx = t >= B(4) + 1000;
      const n1 = t < 1600 ? 0 : t < B(2) + 500 ? 1 : t < B(2) + 700 ? 2 : t < B(2) + 900 ? 3 : 4, n2 = t < B(3) + 450 ? 0 : t < B(3) + 550 ? 1 : t < B(3) + 650 ? 2 : t < B(3) + 750 ? 3 : 4;
      let s = link(u, l, 66, 108) + link(l, w, 108, 66) + link(w, g, 66, 98) + scene({ of: { labels: { a: n1, b: n2, fix: fx, hl: on(t, 1) ? [1, 2, 3] : (t >= B(3) + 850 && t < B(5)) ? 2 : -1 }, guide: { on: t >= B(4) + 150 } } });
      s = named(s, [u, '1 人目'], [l, '写真 4 枚の印'], [w, '2 人目'], [g, '付け方の決まり']);
      s += send(t, 950, 650, a, z, '写真 1 の印', C.teal, { w: 'あり', term: 'label' });
      if (on(t, 1) && t >= B(1) + 300) s += say([l.x, TOP], '印の無い 3 枚は、正解が不明', C.red);
      s += send(t, B(2), 450, a, z, '残り 3 枚の印', C.teal, { w: '印', term: 'label' }) + (on(t, 2) && t >= B(2) + 950 ? say([l.x, TOP], '4 枚とも、正解が付いた', C.green) : '');
      s += send(t, B(3), 450, b, y, '2 人目の印', C.teal, { w: '印', term: 'label' });
      if (t >= B(3) + 850) s += say([l.x, TOP], `同じ印：4 枚中 ${same(ANN[0], ANN[fx ? 2 : 1])} 枚`, fx ? C.green : C.red);
      s += send(t, B(4) + 250, 300, [g.x - 30, 290], [w.x + 20, 290], '決まり', C.gray, { w: '1cm', term: 'guide' }) + send(t, B(4) + 600, 400, b, y, '付け直した印', C.teal, { w: 'あり', term: 'label' });
      s += concl(t, B(5), 'アノテーション ＝ データの 1 件ごとに、正解になる印を付ける作業', '印 ＝ ラベル。モデルは、この印を正解と信じて学ぶ', 520, '決まりを先に書き、2 人で付けて確かめる');
      s += reason(t, '正解つきの見本で、学ばせるから', '写真には、傷の有無は書いてない。人が付けた印を、モデルがまねる');
      s += note(N4[0], 470, 232, '具体例　1 人目', ['4 枚に印を付けた', '→ 見本が 4 件'], C.teal, ap(t, B(2) + 1100, 400));
      s += note(N4[2], 470, 232, '具体例　2 人目', [`同じ印は ${same(ANN[0], ANN[1])} 枚`, ['3 枚目がずれた', C.red]], C.red, ap(t, B(3) + 1100, 400));
      s += note(N4[3], 470, 232, '具体例　決まり', ['長さで決めた', ['→ 4 枚がそろう', C.green]], C.green, ap(t, B(4) + 1130, 400));
      return s; }) };

  // 5：整える（欠損値・重複・偏り）
  const KNOWN = DIRTY.filter((r) => r[0] !== null), YES = (d) => d.filter((r) => r[1]).length;
  const S_FIX = { kind: 'inside', short: '整える', title: '整える：欠け・重なり・偏りを直す', cam: CAM, dur: B(6) + 1500,
    aim: '学ばせる前に、欠損値・重複・偏りを見つけて直す',
    layout: Z3(['tbl', .78], ['head', .97], ['score', .78]),
    metrics: { say: '集めた表', ans: '整えた表' },
    now: [[0, '結論：学ばせる前に、欠け・重なり・偏りを直す', 'データを整えるとは、学ばせる前に、欠けた値・重なった行・偏りを見つけて直すことです。'],
      [B(1), '理由：1 行の間違いが、答えを動かすから', `欠けた 1 行を 0 と読むと、境目は ${N_BAD} ミリでした。欠けが無ければ ${num(border(KNOWN))} ミリです。たった 1 行で、答えが変わります。`],
      [B(2), '具体例：欠損値（空の所）の行を、外す', `値が書いていない所を、欠損値と言います。この行を外すと、境目は ${num(border(KNOWN))} ミリです。元の伝票で調べて、埋める手もあります。`],
      [B(3), '具体例：重複（同じ行）を、1 つにする', `注文 2 が 2 回入っています。これが重複です。注文 2 の返品は ${YES(CLEAN)} 件なのに、${YES(KNOWN)} 件と数えてしまうので、1 つにします。`],
      [B(4), '具体例：偏り。革靴の見本が無い', '見本は、運動靴だけでした。4 ミリの革靴に「なし」と答えましたが、本当は返品です。見本に無い種類で、外れます。'],
      [B(5), '具体例：革靴の見本を足す', `革靴を ${LEATHER.length} 件足し、革靴だけの境目を作ります。${N_LEA} ミリになったので、4 ミリの革靴に「あり」と答え、当たりました。`],
      [B(6), '結論：だから、直した所を書き残す', '学ばせる前に、欠損値・重複・偏りを直します。黙って消すと、後で確かめられません。だから、直した行とわけを残します。']],
    paras: [p('<b>結論：</b>データを整えるとは、学ばせる前に、欠けた値・重なった行・偏りを見つけて直すことです。', 0),
      p(`<b>理由：</b>1 行の間違いでも、答え方が変わるからです。差が空の 1 行を 0 と読むだけで、境目は ${num(border(KNOWN))} ミリから ${N_BAD} ミリへずれました。`, B(1)),
      p('<b>具体例：</b><b>欠損値</b>とは、値が書いていない所です。直し方は 3 つ。元の記録で調べて埋める、その行を外す、平均などで補う。補った時は、補った印も残します。欠けた行に共通のわけがある時は、外すと別の偏りが生まれます。', B(2)),
      p('<b>具体例：</b><b>重複</b>とは、同じ 1 件が 2 回以上入ることです。注文の番号で探します。差と返品が同じでも、番号が違えば別の注文なので、消しません。', B(3)),
      p('<b>具体例：</b><b>偏り</b>とは、見本が一部の種類に集まり、使う場面と合っていないことです。使う場面を先に書き出し、種類ごとの件数を数えると見つかります。足りない種類は、集めて足します。集められない時は「革靴には使わない」と決めて、使う人に知らせます。', B(4)),
      p('<b>結論：</b>だから、直した行・わけ・人を記録に残します。', B(6))],
    callout: ['似た言葉との区別', '欠損値と 0 は違います。0 は「差が無い」と測った値、欠損値は「書いていない」です。空の所を 0 で埋めると、測っていない事を、測った事にしてしまいます。'],
    changes: [['+', '学ばせる前の点検：欠損値・重複・偏り']],
    draw: fixed((t) => { const q = D3('tbl', 'head', 'score'); if (!q) return scene(); const [d, h, r] = q;
      const a = [d.x + 50, 290], z = [h.x - 40, 290], out = [h.x + 40, 290], y = [r.x - 30, 290];
      const dd = t < B(2) + 350 ? 'dirty' : t < B(3) + 650 ? 'known' : t < B(5) + 100 ? 'clean' : 'lea';
      const rows = t < B(3) ? [['返品', '？'], ['答え', '？']] : on(t, 3) ? [['注文 2 の返品', ''], ['→', t < B(3) + 650 ? `${YES(KNOWN)} 件` : `${YES(CLEAN)} 件`, t < B(3) + 650 ? RED : GRN]] : t < B(4) + 1050 ? [['答え', '？'], ['本当', 'あり']] : t < B(5) + 1150 ? [['答え', 'なし', RED], ['本当', 'あり'], ['→', '外れ', RED]] : [['答え', 'あり', GRN], ['本当', 'あり'], ['→', '当たり', GRN]];
      const hl = t >= 950 && t < 1400 ? 3 : t >= 1400 && t < B(1) ? [1, 2] : on(t, 1) ? 3 : t >= B(2) && t < B(2) + 350 ? 3 : t >= B(3) && t < B(3) + 650 ? [1, 2] : t >= B(5) + 100 && t < B(6) ? [2, 3] : -1;
      let s = link(d, h, 100, 84) + link(h, r, 84, 92) + scene({ of: { tbl: { d: dd, hl }, head: { lit: (t >= B(1) + 550 && t < B(2)) || (t >= B(2) + 850 && t < B(3)) || (t >= B(4) + 450 && t < B(4) + 800) || (t >= B(5) + 550 && t < B(6)) }, score: { rows } } });
      s = named(s, [d, '見本：返品の表'], [h, 'モデル：当てる頭'], [r, t >= B(4) ? '答え合わせ：革靴' : '確かめる板']);
      if (t >= 950 && t < B(1)) s += say([d.x, TOP], t < 1400 ? '欠けた値' : '重なった行', C.red);
      s += send(t, B(1), 550, a, z, '欠けた表', C.blue, { w: '表', term: 'sample' }) + send(t, B(2) + 400, 450, a, z, '欠けの無い表', C.blue, { w: '表', term: 'sample' });
      if (t >= B(1) + 550 && t < B(5) + 550) s += say([h.x, TOP], `境目：${t < B(2) + 850 ? N_BAD : num(border(KNOWN))} ミリ`, t < B(2) + 850 ? C.red : C.orange);
      if (on(t, 2)) s += say([d.x, TOP], t < B(2) + 350 ? '欠損値' : '欠けた行を外した', t < B(2) + 350 ? C.red : C.green);
      if (on(t, 3)) s += say([d.x, TOP], t < B(3) + 650 ? '注文 2 が、2 回' : '1 つにした', t < B(3) + 650 ? C.red : C.green);
      if (on(t, 4)) s += say([d.x, TOP], '運動靴だけ', C.red) + send(t, B(4), 450, OUT, z, '革靴', C.blue, { w: '4 ミリ' }) + send(t, B(4) + 550, 450, out, y, '答え', C.red, { w: 'なし', term: 'output' });
      if (t >= B(5) + 100) s += say([d.x, TOP], `革靴を ${LEATHER.length} 件足した`, C.green) + send(t, B(5) + 200, 350, a, z, '革靴の見本', C.blue, { w: '革靴', term: 'sample' }) + (t >= B(5) + 550 ? say([h.x, TOP], `革靴の境目：${N_LEA} ミリ`, C.orange) : '') + send(t, B(5) + 750, 400, out, y, '4 ミリの答え', C.green, { w: 'あり', term: 'output' });
      s += concl(t, B(6), '学ばせる前に、欠損値・重複・偏りを直す', '欠損値 ＝ 書いていない値　／　重複 ＝ 同じ行　／　偏り ＝ 一部だけの見本', 640, '直した行と、わけを書き残す', B(0) + 1200);
      s += reason(t, '1 行の間違いが、答えを動かすから', `欠けた 1 行を 0 と読むだけで、境目が ${num(border(KNOWN))} ミリから ${N_BAD} ミリへずれた`);
      s += note(N3[0], 470, 296, '具体例　欠損値', ['0 と読ませない', '→ 外すか、調べて埋める'], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　重複', ['注文 2 の返品を、2 件と数える', '→ 1 つにする'], C.orange, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　偏り', [['運動靴だけ → 革靴で外れ', C.red], ...(t >= B(5) + 1150 ? [['革靴を足す → 当たり', C.green]] : [])], C.green, t >= B(5) + 1150 ? (ap(t, B(5) + 1150), 1) : ap(t, B(4) + 1100, 400));
      return s; }) };

  // 6：訓練・検証・試験データ
  const H = byHeart, B_TR = border(TRAIN), G = byBorder;
  const S_SPLIT = { kind: 'mech', short: '3 つに分ける', title: '訓練・検証・試験データ：学ぶ・選ぶ・確かめるに分ける', cam: CAM, dur: B(5) + 1500,
    aim: 'データは、学ぶ用・選ぶ用・最後に確かめる用の 3 つに分ける',
    layout: Z4(['train', .74], ['head', .92], ['valid', .74], ['test', .74]),
    metrics: { say: '集めたデータ', ans: '確かめた点' },
    now: [[0, '結論：学ぶ用・選ぶ用・確かめる用に分ける', '訓練・検証・試験データとは、データを、学ぶ用・選ぶ用・最後に確かめる用に分けた物です。1 件は、1 つの組にだけ入れます。'],
      [B(1), '理由：学んだ問題なら、丸暗記でも満点だから', `丸暗記するモデルは、訓練データなら 4 件中 ${H(TRAIN, TRAIN)} 件当てます。新しい注文を当てられるかは、これでは分かりません。`],
      [B(2), '具体例：訓練データで、学ばせる', `訓練データは、学ぶ用です。境目で分けるモデルも学ばせました。ここでは 4 件中 ${G(TRAIN, B_TR)} 件で、丸暗記に負けています。`],
      [B(3), '具体例：検証データで、選ぶ', `検証データは、選ぶ用です。学ばせていない 2 件で比べると、丸暗記は ${H(VALID, TRAIN)} 件、境目は ${G(VALID, B_TR)} 件当たり。境目の方を選びます。`],
      [B(4), '具体例：試験データで、最後に確かめる', `試験データは、最後に確かめる用です。選んだモデルは、2 件中 ${G(TEST, B_TR)} 件当たりました。この点を、会議で報告します。`],
      [B(5), '結論：だから、試験データを見て直さない', '3 つに分けるのは、新しい注文を当てる力を知るためです。試験データを見て直すと、力を正しく測れなくなります。']],
    paras: [p('<b>結論：</b>集めたデータは、学ばせる前に 3 つに分けます。<b>訓練データ</b>は学ぶ用、<b>検証データ</b>はどのモデルにするかを選ぶ用、<b>試験データ</b>は最後に確かめる用です。同じ注文を、2 つの組に入れません。', 0),
      p('<b>理由：</b>学んだ問題で点を付けると、丸暗記でも満点になるからです。知りたいのは、まだ見ていない注文を当てる力です。', B(1)),
      p(`<b>具体例：</b>訓練データでは、丸暗記が 4 件中 ${H(TRAIN, TRAIN)} 件、境目が ${G(TRAIN, B_TR)} 件でした。検証データでは逆になり、境目を選びました。最後に試験データで 1 回だけ点を出します。例は 8 件ですが、本物は、点がたまたまで大きく動かない件数が要ります。`, B(2)),
      p('<b>結論：</b>だから、試験データは最後まで開けません。何度も見て直した時は、新しい試験データを集め直します。日付のあるデータは、昔を訓練、新しい方を試験にします。', B(5))],
    callout: ['試験での問われ方', '検証データと試験データの役目が問われます。何度も比べて選ぶのが検証データ、選び終えてから、最後に点を出すのが試験データです。'],
    changes: [['+', '新しい注文を当てる力を、正しく測る分け方']],
    draw: fixed((t) => { const q = D3('train', 'head', 'valid', 'test'); if (!q) return scene(); const [a, h, v, x] = q;
      const p0 = [a.x + 40, 290], z = [h.x - 40, 290], out = [h.x + 40, 290], n = [t < 1000 ? 0 : Math.min(4, 1 + Math.floor((t - 1000) / 80)), t < 1450 ? 0 : t < 1550 ? 1 : 2, t < 1750 ? 0 : t < 1850 ? 1 : 2];
      let s = link(a, h, 78, 82) + link(h, v, 82, 78) + link(v, x, 78, 78) + scene({ of: { train: { n: n[0], hc: on(t, 1) && t >= B(1) + 600 ? 1 : -1 }, valid: { n: n[1] }, test: { n: n[2] }, head: { lit: (t >= B(1) + 550 && t < B(2)) || (t >= B(2) + 550 && t < B(3)) } } });
      s = named(s, [a, '訓練：学ぶ用'], [h, 'モデル'], [v, '検証：選ぶ用'], [x, '試験：確かめる用']);
      if (t >= B(1)) s += say([h.x, TOP], t < B(2) + 550 ? '丸暗記' : t < B(3) + 950 ? '丸暗記と、境目' : `境目：${num(B_TR)} ミリ`, C.orange);
      s += send(t, B(1), 550, p0, z, '4 件を渡す', C.blue, { w: '4 件', term: 'train' }) + (t >= B(1) + 750 && t < B(2) + 850 ? say([a.x, TOP], `丸暗記 ${of4(H(TRAIN, TRAIN))}`, C.green) : '');
      s += send(t, B(2), 550, p0, z, '4 件を渡す', C.blue, { w: '4 件', term: 'train' }) + (t >= B(2) + 850 && t < B(3) ? say([a.x, TOP], `境目 ${of4(G(TRAIN, B_TR))}`, C.orange) : '');
      s += send(t, B(3), 420, out, [v.x - 30, 290], '2 つの答え', C.orange, { w: '答え', term: 'output' }) + (on(t, 3) && t >= B(3) + 450 ? say([v.x, TOP], t < B(3) + 950 ? `丸暗記 ${H(VALID, TRAIN)} / 2` : `境目 ${G(VALID, B_TR)} / 2 で勝ち`, t < B(3) + 950 ? C.red : C.green) : '');
      s += send(t, B(4), 650, out, [x.x - 30, 290], '選んだモデル', C.orange, { w: '答え', h: 40, term: 'output' }) + (t >= B(4) + 750 ? say([x.x, TOP], `境目 ${G(TEST, B_TR)} / 2`, C.green) : '');
      s += concl(t, B(5), '訓練・検証・試験データ ＝ 学ぶ用・選ぶ用・最後に確かめる用', '1 件は、1 つの組にだけ入れる', 520, '試験データを見て、モデルを直さない', B(0) + 1200);
      s += reason(t, '学んだ問題なら、丸暗記でも満点だから', '知りたいのは、まだ見ていない注文を当てる力');
      s += note(N4[0], 470, 232, '具体例　学ぶ', [`丸暗記 ${of4(H(TRAIN, TRAIN))}`, `境目 ${of4(G(TRAIN, B_TR))}`], C.blue, ap(t, B(2) + 1100, 400));
      s += note(N4[2], 470, 232, '具体例　選ぶ', [`丸暗記 ${H(VALID, TRAIN)} / 2`, [`境目 ${G(VALID, B_TR)} / 2 → 選ぶ`, C.green]], C.orange, ap(t, B(3) + 1130, 400));
      s += note(N4[3], 470, 232, '具体例　確かめる', [`境目 ${G(TEST, B_TR)} / 2`, '最後に 1 回だけ'], C.green, ap(t, B(4) + 1100, 400));
      return s; }) };

  // 7：データリーケージ
  const F_T = byRefund(ORDERS, true), F_R = byRefund(LIVE, false), B_LK = border(LEARN), F_OK = byBorder(ORDERS, B_LK), L_OK = byBorder(LIVE, B_LK);
  const S_LEAK = { kind: 'inside', short: '答えの漏れ', title: 'データリーケージ：答えの漏れで、点が良く見える', cam: CAM, dur: B(5) + 1500,
    aim: 'データリーケージとは、答える時に手に入らない情報が学習に混ざること',
    layout: Z3(['leak', .78], ['head', .97], ['score', .78]),
    metrics: { say: '返金日のある表', ans: '試験と本番の点' },
    now: [[0, '結論：答える時に無い情報が、混ざること', 'データリーケージとは、答えを出す時には手に入らない情報が、学習に混ざることです。「答えの漏れ」とも言えます。'],
      [B(1), '理由：試験では良く見え、本番で外れるから', '返金日は、返品された後に書かれます。学ぶ表と試験の表にはもうあるので、答えを見て解くのと同じ。本番の注文にはありません。'],
      [B(2), '具体例：試験では、満点に見える', `「返金日があれば返品あり」と覚えました。学んだ注文とは別の試験データでも、4 件中 ${F_T} 件が当たり。良すぎる点は、漏れの合図です。`],
      [B(3), '具体例：本番では、返金日がまだ無い', `注文を受けた時、返金日は全部空です。どれも「なし」と答え、当たりは 4 件中 ${F_R} 件に落ちました。`],
      [B(4), '具体例：返金日の列を外して、学び直す', `訓練データの差だけで学び直すと、試験も本番も 4 件中 ${F_OK} 件です。満点でなくても、本番と同じ点なので、信じて使えます。`],
      [B(5), '結論：だから、列ごとに「もうあるか」を聞く', 'データリーケージは、答える時に無い情報の混ざりです。だから、列ごとに「答える時に、もう手元にあるか」を聞きます。']],
    paras: [p('<b>結論：</b><b>データリーケージ</b>とは、答えを出す時には手に入らない情報が、学習に混ざることです。リーケージは「漏れ」という意味です。', 0),
      p('<b>理由：</b>試験の点が良く見えるのに、本番では外れるからです。返金日は、返品が済んでから書かれます。返品の有無を書き写したのと同じなので、試験では答えが見えています。', B(1)),
      p(`<b>具体例：</b>訓練データで学び、別の注文の試験データと、さらに別の本番の注文で確かめました。返金日を使うと、試験は 4 件中 ${F_T} 件、本番は ${F_R} 件です。学んだ注文で試したのではないのに満点なので、漏れを疑います。列を外して学び直すと、境目は ${num(B_LK)} ミリ、当たりはどちらも ${F_OK} 件です。`, B(2)),
      p('<b>具体例：</b>漏れは、列だけではありません。同じ注文が、訓練データと試験データの両方に入るのも漏れです。欠損値を補う平均を、分ける前の全部から出すのも漏れです。先に分け、平均は訓練データだけで出します。', B(4)),
      p('<b>結論：</b>だから、列ごとに「答えを出す時に、もう手元にあるか」を聞きます。点が良すぎる時は、喜ぶ前に漏れを疑います。', B(5))],
    callout: ['試験での問われ方', '「データリーケージは、データが社外へ盗まれること」は誤りです。機械学習では、学習に使ってはいけない情報が混ざることを言います。社外へ出る事故は「情報漏えい」です。'],
    changes: [['+', '良すぎる点を疑い、答えの漏れを探す']],
    draw: fixed((t) => { const q = D3('leak', 'head', 'score'); if (!q) return scene(); const [d, h, r] = q;
      const a = [d.x + 50, 290], z = [h.x - 40, 290], out = [h.x + 40, 290], y = [r.x - 30, 290], part = on(t, 2) ? 'test' : on(t, 3) ? 'live' : 'train', cut = t >= B(4) + 200;
      const rows = t < B(2) + 1000 ? [['試験', '？'], ['本番', '？']] : t < B(3) + 1000 ? [['試験', of4(F_T)], ['本番', '？']] : t < B(4) + 1050 ? [['試験', of4(F_T)], ['本番', of4(F_R), RED]] : [['試験', of4(F_OK), GRN], ['本番', of4(L_OK), GRN]];
      let s = link(d, h, 100, 84) + link(h, r, 84, 92) + scene({ of: { leak: { p: part, cut, hc: !cut && t >= 950 ? 1 : -1, hcc: C.red }, head: { lit: (t >= B(1) + 600 && t < B(2)) || (t >= B(2) + 450 && t < B(2) + 700) || (t >= B(3) + 450 && t < B(3) + 700) || (t >= B(4) + 700 && t < B(5)) }, score: { t: '当たった数', rows } } });
      s = named(s, [d, { train: '訓練データ：学ぶ用', test: '試験データ：別の注文', live: '本番：さらに別の注文' }[part]], [h, 'モデル：当てる頭'], [r, '試験と、本番の点']);
      if (t >= 1000 && t < B(1)) s += say([d.x, TOP], '返品の後に書かれる列', C.red);
      s += send(t, B(1), 600, a, z, '返金日', C.red, { w: '5 日', term: 'refund' }) + (t >= B(1) + 700 && t < B(4) + 700 ? say([h.x, TOP], '返金日があれば「あり」', C.orange) : '');
      s += send(t, B(2), 450, a, z, '試験データ', C.blue, { w: '4 件', term: 'test' }) + send(t, B(2) + 550, 450, out, y, '試験の答え', C.green, { w: '満点', term: 'output' });
      s += (on(t, 3) ? say([d.x, TOP], '返金日が、まだ無い', C.red) : '') + send(t, B(3), 450, a, z, '本番の注文', C.blue, { w: '4 件' }) + send(t, B(3) + 550, 450, out, y, '全部「なし」', C.red, { w: 'なし', term: 'output' });
      s += (t >= B(4) + 200 ? say([d.x, TOP], '返金日を外した', C.green) : '') + send(t, B(4) + 250, 450, a, z, '差だけの表', C.blue, { w: '差', term: 'sample' }) + (t >= B(4) + 700 ? say([h.x, TOP], `境目：${num(B_LK)} ミリ`, C.orange) : '');
      s += concl(t, B(5), 'データリーケージ ＝ 答える時に手に入らない情報が、学習に混ざること', '答えの漏れ。試験の点だけが、良く見える', 480, '列ごとに「答える時に、もうあるか」を聞く');
      s += reason(t, '試験では良く見え、本番で外れるから', '返金日は、返品された後に書かれる。本番の注文には、まだ無い');
      s += note(N3[0], 470, 296, '具体例　試験の点', [`返金日を使うと ${of4(F_T)}`, ['良すぎる点は、漏れの合図', C.red]], C.red, ap(t, B(2) + 1100, 400));
      s += note(N3[1], 470, 296, '具体例　本番の点', ['返金日は、まだ空', [`→ ${of4(F_R)} に落ちた`, C.red]], C.red, ap(t, B(3) + 1100, 400));
      s += note(N3[2], 470, 296, '具体例　列を外す', ['訓練データの差で学び直す', [`→ どちらも ${of4(F_OK)}`, C.green]], C.green, ap(t, B(4) + 1130, 400));
      return s; }) };

  // 8：まとめ
  const MATOME = [['データの質', 'AI の良し悪しは、渡すデータで決まる'],
    ['集める', '公開されたオープンデータセットは条件を読む。文を集めたコーパスは集めた所を残す'],
    ['アノテーション', '1 件ごとに正解の印を付ける作業。決まりを先に書く'],
    ['整える', '欠損値・重複・偏りを直し、直した所を残す'],
    ['3 つに分ける', '訓練データで学び、検証データで選び、試験データで最後に確かめる'],
    ['データリーケージ', '答える時に無い情報の混ざり。良すぎる点を疑う']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：データを集めて整える、6 つの要点', cam: CAM, dur: B(5) + 1800,
    aim: 'データを集め、印を付け、整え、分け、漏れを防ぐ流れを言える',
    layout: { shelf: [118, 440, .72], labels: [366, 440, .7], tbl: [622, 440, .7], score: [874, 440, .7] },
    metrics: { say: '集めたデータ', ans: '信じて使える点' },
    now: [[0, '要点 1：データの質', 'AI の良し悪しは、データの質で決まります。モデルは、渡された表の間違いに、自分では気づきません。'],
      [B(1), '要点 2：集める', '公開されたオープンデータセットは、使う条件を先に読みます。文を集めたコーパスは、集めた所を書き残します。'],
      [B(2), '要点 3：アノテーション', 'アノテーションは、1 件ごとに正解の印を付ける作業です。決まりを先に書くと、付ける人が違っても印がそろいます。'],
      [B(3), '要点 4：整える', '空の所の欠損値、同じ行の重複、一部だけの見本の偏りを直します。直した行と、わけを書き残します。'],
      [B(4), '要点 5：3 つに分ける', '訓練データで学び、検証データで選び、試験データで最後に確かめます。同じ 1 件を、2 つの組に入れません。'],
      [B(5), '要点 6：データリーケージ', '答える時に無い情報が混ざると、試験だけ良く見えます。列ごとに「もうあるか」を聞きます。']],
    paras: [p('AI の良し悪しは、渡すデータで決まります。公開された<b>オープンデータセット</b>は条件を読み、文を集めた<b>コーパス</b>は集めた所を残し、<b>アノテーション</b>は決まりを先に書きます。', 0),
      p('学ばせる前に、<b>欠損値</b>・<b>重複</b>・<b>偏り</b>を直し、<b>訓練データ</b>・<b>検証データ</b>・<b>試験データ</b>に分けます。最後に、<b>データリーケージ</b>が無いかを、列ごとに確かめます。', B(3))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', 'データを集めて整える流れを、6 つの要点で説明できる']],
    draw: fixed((t) => { const q = D3('shelf', 'labels', 'tbl', 'score'); if (!q) return scene(); const [a, l, d, r] = q, y = 290;
      const rows = t < B(4) + 300 ? [['試験', '？'], ['本番', '？']] : t < B(5) ? [['訓練', '学ぶ'], ['検証', t < B(4) + 550 ? '' : '選ぶ'], ['試験', t < B(4) + 800 ? '' : '確認']] : [['試験', of4(F_T)], ['本番', t < B(5) + 500 ? '？' : of4(F_R), RED]];
      let s = scene({ of: { labels: { a: 4, b: 4, fix: t >= B(2) + 550, hl: on(t, 2) ? 2 : -1 }, tbl: { d: t < B(3) + 450 ? 'dirty' : t < B(3) + 800 ? 'known' : 'clean', hl: t >= 950 && t < B(1) ? 3 : on(t, 3) && t < B(3) + 450 ? 3 : on(t, 3) && t < B(3) + 800 ? [1, 2] : -1 }, score: { t: t >= B(4) + 300 && t < B(5) ? '3 つの組' : '当たった数', rows } } });
      s = [[a, '公開の棚'], [l, '写真 4 枚の印'], [d, '返品の表'], [r, '確かめる板']].reduce((k, [ob, w]) => k.replace(`<!--${ob.id}-->`, () => tagS(ob.x, 548, w, { op: nameIn(), dot: ob.c, size: 17 })), s); // 名前は、物と 1 つの組にする
      if (t >= 950 && t < B(1)) s += say([d.x, y], '空に、気づかない', C.red);
      if (on(t, 1)) s += t < B(1) + 600 ? send(t, B(1), 600, [a.x - 20, 330], [a.x + 40, 300], '気温', C.blue, { w: '気温', term: 'open' }) : say([a.x + 20, y], '条件を読んだ', C.green);
      if (on(t, 2) && t >= B(2) + 550) s += say([l.x, y], '印がそろった', C.green);
      if (on(t, 3) && t >= B(3) + 850) s += say([d.x, y], '欠けも重なりも無い', C.green);
      if (t >= B(5) + 550) s += say([r.x, y], '返金日の漏れ', C.red);
      s += note(20, 56, 304, '① データの質', ['良し悪しは、', '渡すデータで決まる'], C.blue, ap(t, 1900, 350));
      s += note(348, 56, 304, '② 集める', ['公開データは条件を読む', 'コーパスは集めた所を残す'], C.blue, ap(t, B(1) + 1000, 400));
      s += note(676, 56, 304, '③ アノテーション', ['1 件ごとに、正解の印', '決まりを先に書く'], C.teal, ap(t, B(2) + 1000, 400));
      s += note(20, 158, 304, '④ 整える', ['欠損値・重複・偏りを直し', '直した所を残す'], C.orange, ap(t, B(3) + 1100, 400));
      s += note(348, 158, 304, '⑤ 3 つに分ける', ['訓練で学び、検証で選び', '試験で最後に確かめる'], C.green, ap(t, B(4) + 1050, 400));
      s += note(676, 158, 304, '⑥ データリーケージ', ['答える時に無い情報の混ざり', '良すぎる点を疑う'], C.red, ap(t, B(5) + 900, 400));
      return s; }) };

  const STEPS = [S_Q, S_OPEN, S_COR, S_ANN, S_FIX, S_SPLIT, S_LEAK, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[OB[id].k]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;
  const namer = (id, x, y, w) => tagS(x, y, w, { dot: OB[id].c, size: 17, term: OB[id].term });

  // ---- 試す：欠け・重なり・返金日の扱いを変えると、境目と点がどう変わるか ----
  const HOW = ['0 と読む', '外す', '平均で補う'];
  const labOf = ({ k, d, l }) => { let r = DIRTY.filter((_, i) => !(d && i === 2)); const av = mean(r.filter((v) => v[0] !== null).map((v) => v[0])), seen = r.length, yes = YES(r);
    if (k === 1) r = r.filter((v) => v[0] !== null); if (k === 2) r = r.map(([x, y]) => [x === null ? av : x, y]);
    const b = border(r), f = byBorder(ORDERS, b), g = byBorder(LIVE, b); return { b, av, share: `${seen} 件中 ${yes} 件`, inside: l ? '返金日があれば「あり」' : `境目は ${num(b)} ミリ`, test: l ? F_T : f, real: l ? F_R : g }; };
  const lab = { title: '表の直し方を変えて、点がどう変わるかを確かめる', cam: CAM, layout: {},
    intro: '欠損値・重複・返金日の扱いを選びます。モデルの作りは同じまま、境目と、試験・本番の点を見比べます。',
    params: [{ k: 'k', label: '欠損値（空の所）', min: 0, max: 2, step: 1, v: 0, unit: '', show: (v) => HOW[v] }, { k: 'd', label: '重複（同じ行）', min: 0, max: 1, step: 1, v: 0, unit: '', show: (v) => ['残す', '1 つにする'][v] }, { k: 'l', label: '返金日の列', min: 0, max: 1, step: 1, v: 0, unit: '', show: (v) => ['使わない', '使う'][v] }],
    results(q) { const r = labOf(q); return [['渡す物', `欠損値は${HOW[q.k]}・重複は${q.d ? '1 つ' : '残す'}`, 'say'], ['モデルの中', r.inside], ['集めた表の返品', r.share], ['試験の点', `4 件中 ${r.test} 件`], ['本番の点', `4 件中 ${r.real} 件`, 'ans']]; },
    preds: [{ q: '欠損値を外した表で、返金日の列も使うと、試験の点と本番の点は？', opts: ['どちらも上がる', '試験は満点、本番は下がる', 'どちらも変わらない'], ans: 1, why: '返金日は、返品の後に書かれる。試験の表にはあるが、本番の注文にはまだ無い。答えの漏れなので、試験だけ良く見える。', tryit: '欠損値を「外す」にしてから、返金日を「使う」に変える' },
      { q: '重複を 1 つにすると、変わるのは？', opts: ['集めた表の返品の割合', '本番の点', '何も変わらない'], ans: 0, why: 'この例の重複は、差が同じ 8 ミリの行。点は同じでも、返品の割合が 4 件中 3 件から 3 件中 2 件に変わる。割合を報告する時に、間違える。', tryit: '重複を「残す」と「1 つにする」で見比べる' }],
    draw: inked((q) => { const r = labOf(q), y = 440, ln = (a, b) => line([[a, 464], [b, 464]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
      return ln(310, 400) + ln(600, 700) + thing('tbl', 200, y, .84, { d: q.k === 1 ? (q.d ? 'clean' : 'known') : q.d ? 'one' : 'dirty' }) + thing('head', 500, y, 1, { lit: true }) + thing('score', 805, y, .84, { t: '当たった数', rows: [['試験', of4(r.test), r.test === 4 ? GRN : INKC], ['本番', of4(r.real), r.real < r.test ? RED : INKC]] }) +
        namer('tbl', 200, 552, q.k === 2 ? `空は ${num(r.av)} ミリで補う` : q.k ? '欠けは外した' : '空は 0 と読む') + namer('head', 500, 552, 'モデル：当てる頭') + namer('score', 805, 552, '試験と、本番の点') +
        note(40, 40, 440, '渡す物', [`欠損値：${HOW[q.k]}　重複：${q.d ? '1 つにする' : '残す'}`, `返金日の列：${q.l ? '使う' : '使わない'}`], C.blue) + note(520, 40, 440, '決まった事と、点', [r.inside, [`→ 試験 ${of4(r.test)}、本番 ${of4(r.real)}`, r.real < r.test ? RED : r.real >= 3 ? GRN : INKC]], C.green); }) };

  // ---- やってみる：集めた注文の表を点検し、直し、分ける（この頁の中だけの模擬）。最後に、会議に出せる点検表が残る ----
  // [注文, 差, 種類, 返金日, 返品]
  const BOOK = [['K1', '2', '運動靴', '—', 'なし'], ['K2', '8', '運動靴', '5 日', 'あり'], ['K2', '8', '運動靴', '5 日', 'あり'], ['K3', '空', '運動靴', '6 日', 'あり'], ['K4', '1', '運動靴', '—', 'なし'], ['K5', '9', '運動靴', '8 日', 'あり'], ['K6', '3', '運動靴', '—', 'なし'], ['K7', '10', '運動靴', '9 日', 'あり']];
  const FIND = { 4: ['欠損値', '4 行目の差が空。0 と読むと、測っていない差を「差が無い」にしてしまう'], 3: ['重複', '3 行目は、2 行目と同じ注文 K2。返品の数を、2 回数えてしまう'], 返金日: ['漏れ', '返金日は、返品の後に書かれる。注文を受けた時には、まだ無い'], 種類: ['偏り', '種類が運動靴だけ。革靴も売る店なら、革靴の見本が足りない'] };
  const KINDS = { 欠損値: '欠損値', 欠け: '欠損値', 重複: '重複', 漏れ: '漏れ', リーケージ: '漏れ', データリーケージ: '漏れ', 偏り: '偏り' };
  const restOf = (s) => Object.keys(FIND).filter((k) => !(k in s.got)).length;
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '店長', req: '返品を当てる AI を作りたい。集めた注文の表を点検して、直して、分けて。だれが何を直したかを、会議に出せる点検表にして。',
    cards: ['show', 'find 4 欠損値', 'find 3 重複', 'find 返金日 漏れ', 'find 種類 偏り', 'fix', 'split 4 2 2', 'sheet', 'reset'], refs: [],
    tasks: [{ t: 'おかしい所と、そのわけを予想してから、表を見る（show）', ok: (s) => !!s.f.show }, { t: '欠損値と重複の行と、そのわけを予想してから、見つける（find 行 わけ）', ok: (s) => '4' in s.got && '3' in s.got }, { t: '答えの漏れになる列と、そのわけを予想してから、見つける（find 列 漏れ）', ok: (s) => '返金日' in s.got }, { t: '足りない見本と、そのわけを予想してから、偏りの列を見つける（find 列 偏り）', ok: (s) => '種類' in s.got }, { t: '何件ずつに分けるかと、そのわけを予想してから、直して分け、点検表を出す（fix → split → sheet）', ok: (s) => !!s.f.sheet }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show で表を見て、find で問題を見つける', k: 'd' }], hist: [], f: {}, got: {} }),
    metrics: (s) => ({ say: '注文の表', ans: s && s.got ? (s.f.split ? '3 つに分けた' : `問題を ${4 - restOf(s)} / 4 見つけた`) : 'まだ' }),
    run(cmd, s) { const c = cmd.replace(/[\s　]+/g, ' ').trim(), o = (x, k) => ({ o: x, k }); let m;
      if (c === 'show') { s.f.show = true; return { out: [o('行　注文　差(ミリ)　種類　返金日　返品', 'h'), ...BOOK.map((r, i) => o(`${i + 1}　${r.join('　')}`)), o('# 問題は 4 つ：欠損値・重複・漏れ・偏り。行の番号か、列の名前で言う。例：find 4 欠損値', 'd')] }; }
      m = /^find (\S+) (\S+)$/.exec(c);
      if (m) { const [, w, k] = m; if (!(k in KINDS)) return { out: [o('わけは、欠損値・重複・漏れ・偏り のどれか。例：find 3 重複', 'e')] };
        const near = { 2: ['重複', '注文 K2 が最初に出た行。後から出た行の番号で言う'], 差: ['欠損値', '差の列に、空が 1 つある。空の行の番号で言う'], 注文: ['重複', '注文の列に、同じ番号 K2 が 2 回ある。後から出た行の番号で言う'] }[w], hit = near && near[0] === KINDS[k];
        if (!(w in FIND)) return { out: [o(hit ? '惜しい。わけは合っている。言う所が違う' : `違う。${w} に、${k} は無い`, 'e'), o(`理由：${near ? near[1] : w === '返品' ? '返品は、当てたい答えの列。学ぶ時の正解に使う' : 'ここには、空も、前に出た番号も無い'}`, 'h'), o('# 次の一手：show で、空の所・同じ番号・後から書く列・1 種類だけの列を探す', 'd')] };
        if (FIND[w][0] !== KINDS[k]) return { out: [o(`違う。${w} の問題は、${k} ではない`, 'e'), o(`理由：${{ 欠損値: '欠損値は、値が書いていない所', 重複: '重複は、同じ注文がもう一度出る行', 漏れ: '漏れは、答える時にまだ無い列', 偏り: '偏りは、見本が一部の種類だけになること' }[KINDS[k]]}`, 'h'), o('# 次の一手：show で見直し、わけを選び直す', 'd')] };
        s.got[w] = true; return { out: [o(`正しい：${w} は ${FIND[w][0]}`, 'h'), o(`理由：${FIND[w][1]}`), o(restOf(s) ? `# あと ${restOf(s)} つ` : '# 全部見つけた。fix で直す', 'd')] }; }
      if (/^find/.test(c)) return { out: [o('find 行の番号か列の名前 わけ。例：find 4 欠損値', 'e')] };
      if (c === 'fix') { if (restOf(s)) return { out: [o(`まだ直せない。見つけていない問題が、あと ${restOf(s)} つある`, 'e')] }; s.f.fix = true;
        return { out: [o('直した', 'h'), o('欠損値：4 行目を外した（元の伝票が見つかれば、埋めて戻す）'), o('重複：3 行目を外した'), o('漏れ：返金日の列を外した'), o('偏り：革靴の注文を 2 件足した（K8 差 1 なし、K9 差 5 あり）'), o('結果：8 行 → 6 行 → 8 行。直した所は、点検表に残す', 'h'), o('# 次は 3 つに分ける。訓練・検証・試験の件数。例：split 4 2 2', 'd')] }; }
      m = /^split (\d+) (\d+) (\d+)$/.exec(c);
      if (m) { const [a, b, d] = m.slice(1).map(Number); if (!s.f.fix) return { out: [o('先に fix で直す。重複を残したまま分けると、同じ注文が 2 つの組に入ることがある', 'e')] };
        if (a + b + d !== 8 || !a || !b || !d) return { out: [o(`違う。合計は 8 件で、どの組も 1 件以上にする（いまは ${a + b + d} 件）`, 'e'), o('理由：検証が無いとモデルを選べず、試験が無いと新しい注文での力が分からない', 'h'), o('# 次の一手：学ぶ用の訓練を一番多くする。例：split 4 2 2', 'd')] };
        if (a < b || a < d) return { out: [o('違う。訓練データが、ほかの組より少ない', 'e'), o('理由：学ぶ用が少ないと、当て方を学べない', 'h'), o('# 次の一手：訓練を一番多くする。例：split 4 2 2', 'd')] };
        s.f.split = [a, b, d]; return { out: [o(`分けた：訓練 ${a} 件・検証 ${b} 件・試験 ${d} 件`, 'h'), o('理由：訓練で学び、検証で選び、試験は最後まで開けない'), o('# 平均で補う時は、分けた後の訓練データだけで平均を出す。次は sheet', 'd')] }; }
      if (/^split/.test(c)) return { out: [o('split 訓練 検証 試験 の件数。例：split 4 2 2', 'e')] };
      if (c === 'sheet') { if (!s.f.split) return { out: [o(`まだ出せない。先に ${s.f.fix ? 'split で分ける' : 'fix で直す'}`, 'e')] }; const [a, b, d] = s.f.split; s.f.sheet = true;
        return { out: [o('データの点検表（会議に、そのまま出せる形）', 'h'), o('集めた所：自分の店の注文の記録。足りない分は、オープンデータセットも探す'), o('使う条件：店の記録は、使う目的を個人情報の担当者に確かめる。公開データは、仕事に使えるかを読む'), o('印の付け方：「返品あり」は、返品の受付が済んだ注文。写真の傷など人が付ける印は、決まりを書き、2 人で付けて確かめる'), o('直した物：欠損値 1 行と重複 1 行を外す、返金日の列を外す、革靴 2 件を足す'), o(`分け方：訓練 ${a} 件・検証 ${b} 件・試験 ${d} 件。試験は最後まで開けない`), o('決める人：表は注文の担当者、使い始めは店長'), o('# 件数や担当は例。8 件では、本物の AI には足りない。自分の会社の数に書き替えて使う', 'd'), o('結果：集めた所から分け方まで、だれでも確かめられる表になった', 'h')] }; }
      if (c === 'reset') { Object.assign(s, { got: {}, f: {} }); return { out: [o('はじめに戻した')] }; }
      if (c === 'help') return { out: [o('show ／ find 行か列 わけ ／ fix ／ split 訓練 検証 試験 ／ sheet ／ reset。例：find 4 欠損値')] };
      return { out: [o('使えるのは show・find・fix・split・sheet・reset（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const g = Object.keys(s.got), sp = s.f.split || [], done = g.map((k) => `${/\d/.test(k) ? `${k} 行目` : k}：${FIND[k][0]}`);
      return thing('tbl', 140, 400, .82, { d: s.f.fix ? 'clean' : 'dirty', hl: s.f.fix ? -1 : ['4' in s.got ? 3 : -1, '3' in s.got ? 2 : -1] }) + thing('head', 410, 400, .98, { lit: !!s.f.split }) + thing('score', 680, 400, .82, { t: '3 つの組', rows: [['訓練', sp[0] ? `${sp[0]} 件` : '？'], ['検証', sp[1] ? `${sp[1]} 件` : '？'], ['試験', sp[2] ? `${sp[2]} 件` : '？']] }) +
        namer('tbl', 140, 482, s.f.fix ? '直した表' : '集めた表の一部') + namer('head', 410, 482, 'モデル：まだ学ぶ前') + namer('score', 680, 482, '分けた件数') +
        note(24, 40, 772, '店長の頼み', ['返品を当てる AI のために、集めた表を点検して、直して、分ける'], C.teal) +
        note(20, 506, 780, `見つけた問題　${g.length} / 4`, [done.join('　') || 'まだ無い。show で表を見る'], g.length === 4 ? C.green : C.gray); }) };

  const quiz = [{ k: 'pick', q: 'AI の答えがおかしい。最初に見る物は？', opts: ['もっと大きいモデル', '新しいコンピュータ', '渡したデータの表'], ans: 2, why: 'モデルは、渡された表の間違いに気づかない。空の所や、おかしい行が無いかを先に見る。' },
    { k: 'pick', q: 'オープンデータセットを仕事に使う前に、最初にする事は？', opts: ['使う条件を読み、仕事に使えるかを確かめる', '公開されているので、そのまま使う', '件数が一番多い物を選ぶ'], ans: 0, why: '公開されていても、研究だけに限る物がある。仕事に使えるか、出どころを書くかを、先に読む。' },
    { k: 'pick', q: '「コーパス」に当たる物は？', opts: ['気温と売れた数の表', '客の声を何万件も集め、言葉を調べられるようにした物', '傷の印を付けた靴の写真'], ans: 1, why: 'コーパスは、文や話し言葉を大量に集め、調べられるようにしたデータ。数や写真の集まりは、コーパスとは呼ばない。' },
    { k: 'pick', q: 'アノテーションを 2 人に頼んだら、よくずれる。次にする事は？', opts: ['印の多い方の人に、全部任せる', '付け方の決まりを書き直し、もう一度付けて比べる', 'ずれたまま、モデルに学ばせる'], ans: 1, why: 'アノテーションのずれは、決まりがあいまいな合図。決まりを書いて付け直すと、見本の印がそろう。' },
    { k: 'pick', q: '差の欄が空の行がある。よくない直し方は？', opts: ['元の伝票で調べて埋める', 'わけを書いて、その行を外す', '0 と書いて埋める'], ans: 2, why: '0 は「差が無い」という値。測っていない事を、測った事にしてしまい、境目がずれる。' },
    { k: 'pick', q: '同じ差 8 ミリ・返品ありの行が 2 つある。注文の番号は違う。どうする？', opts: ['別の注文なので、2 つとも残す', '重複なので、1 つにする', '2 つとも消す'], ans: 0, why: '重複は、同じ 1 件が 2 回入ること。番号が違えば、別の注文。中身が似ているだけでは消さない。' },
    { k: 'order', q: 'データを、集めてから試験の点を出すまでの順に並べる', items: ['使う条件を読んで、データを集める', '付け方の決まりを書き、正解の印を付ける', '重複を直してから、訓練・検証・試験に分ける', '訓練データで学ばせ、検証データで選ぶ', '試験データで、最後に点を出す'], shuffled: ['訓練データで学ばせ、検証データで選ぶ', '使う条件を読んで、データを集める', '試験データで、最後に点を出す', '重複を直してから、訓練・検証・試験に分ける', '付け方の決まりを書き、正解の印を付ける'], why: '正しい順は、集める → 印を付ける → 直して分ける → 学ばせて選ぶ → 試験。分ける前に重複を直すと、同じ注文が 2 つの組に入らない。' },
    { k: 'pick', q: '3 つのモデルから 1 つを選びたい。点を比べるのに使うデータは？', opts: ['訓練データ', '検証データ', '試験データ'], ans: 1, why: '選ぶ用は検証データ。訓練データでは丸暗記が勝ち、試験データで選ぶと、最後に力を測る物が無くなる。' },
    { k: 'pick', q: '「入院するか」を当てるモデルに、「退院日」の列を入れた。何が起きる？', opts: ['データリーケージ。試験では当たり、本番で外れる', '欠損値が減り、本番でもよく当たる', '偏りが直り、どの人でも当たる'], ans: 0, why: '退院日は、入院した後に書かれる。答える時には、まだ無い。靴の店の返金日と同じ、答えの漏れ。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「データの質」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['AI の良し悪しは、データの質で決まります', 'なぜなら、モデルは渡された表だけから学び、間違いに自分では気づかないからです', '例えば返品の予想です。返金日の列を入れると、試験は満点、本番は半分しか当たりませんでした。返品の後に書かれる列だからです', 'だから、モデルを替える前に、表の空の所・同じ行・偏り・答えの漏れを、人が確かめてください'], shuffled: ['例えば返品の予想です。返金日の列を入れると、試験は満点、本番は半分しか当たりませんでした。返品の後に書かれる列だからです', 'AI の良し悪しは、データの質で決まります', 'だから、モデルを替える前に、表の空の所・同じ行・偏り・答えの漏れを、人が確かめてください', 'なぜなら、モデルは渡された表だけから学び、間違いに自分では気づかないからです'], why: '正しい順は、データの質で決まる → モデルは気づかない → 例えば返金日 → だから人が確かめる。最後に、聞き手が明日できる事を言う。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「試験で 100 点なら、すぐ使い始めてよいのでは」。一番よい答えは？', opts: ['はい。満点より良い点は無いからです。確かめ直すと時間が無駄になるので、明日から全部の店で使い始めましょう。困った時に考えれば間に合います', 'いいえ。良すぎる点は、答えの漏れの合図だからです。答える時に手元に無い列が無いかを調べ、新しい注文で試してから、使い始めを決めましょう', 'いいえ。AI の点は、どんな時も信じられないからです。試験の点は見ずに、これからも全部を人が決める形に戻しましょう'], ans: 1, why: '結論 → わけ → 次の一手の順で答える。満点の時ほど、列ごとに「答える時に、もうあるか」を見る。' },
    { k: 'pick', role: 'qa', q: '現場の人の質問「うちはデータが少ない。AI は無理ですか」。一番よい答えは？', opts: ['無理です。データは何万件も無いと、何の役にも立たないからです。集まるまで、何もしないで待ちましょう', '大丈夫です。足りない分は、同じ行を何回も写して増やせば、件数が増えて必ず賢くなるからです', '無理とは言えません。公開データを足せる仕事もあるからです。使う条件を読み、まず少しの見本に印を付けて試し、足りない種類から集めましょう'], ans: 2, why: '写して増やすのは重複で、新しい事は何も学べない。公開データの条件を読み、少しで試して、足りない種類を足す。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる様子は、答えるまで描かない。[ステップ, 物, 物の様子]
  const NAME = { person: '集める人', person2: '2 人目', shelf: '公開の棚', cond: '使う条件', days: '売れた数の表', voices: '客の声', words: '言葉の回数', labels: '写真の印', guide: '付け方の決まり', tbl: '返品の表', head: 'モデル', train: '訓練', valid: '検証', test: '試験', leak: '返金日のある表', score: '答え合わせ' };
  const P3 = ['train', 'valid', 'test'], F3 = ['tbl', 'head', 'score'], blank = { rows: [['試験', '？'], ['本番', '？']], t: '当たった数' }, PD = { train: { d: TRAIN }, valid: { d: VALID }, test: { d: TEST } };
  const Q_FIG = [[1, F3], [2, ['shelf', 'cond', 'days'], (a) => ({ cond: { v: a ? 1 : -1 }, days: { n: 0 } })], [3, ['person', 'voices', 'words'], (a) => ({ words: { n: a ? 3 : 0 } })], [4, ['person', 'labels', 'person2', 'guide'], (a) => ({ labels: { fix: a }, guide: { on: a } })], [5, F3], [5, F3], [8, ['shelf', 'labels', 'tbl', 'score']], [6, P3], [7, ['leak', 'head', 'score'], (a) => ({ leak: { hc: a ? 1 : -1, hcc: C.red } })], [8, ['shelf', 'labels', 'tbl', 'score']], [7, ['leak', 'head', 'score']], [2, ['shelf', 'cond', 'days'], () => ({ cond: { v: -1 }, days: { n: 0 } })]];
  const drawQuiz = inked((t, hits, ans, q) => { const [no, ids, of] = Q_FIG[Math.max(0, quiz.indexOf(q))], xs = ids.length === 4 ? [130, 375, 625, 870] : [180, 500, 820], o = of ? of(!!ans) : {}, z = { person: .9, person2: .9, head: .92 };
    return ids.map((id, i) => thing(id, xs[i], 410, z[id] || (ids.length === 4 ? .74 : .82), id === 'score' ? blank : PD[id] || o[id] || {}) + namer(id, xs[i], 520, NAME[id])).join('') +
      note(250, 70, 500, 'データを集めて整える', [no === 8 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    quality: { t: 'データの質', m: ['データの質'], d: 'したい事に役立ち、信じて使えるかどうか。' },
    model: { t: 'モデル', m: ['モデル'], d: 'データから作った、答えを出す頭。中には、答えを決めるための数が入っている。' },
    sample: { t: '見本', m: ['見本'], d: '学ばせる 1 件 1 件の例。この回では、1 つの注文の差と、返品の有無。' },
    gap: { t: '差', m: [], d: '足に合う大きさと、送った靴の大きさの違い。ミリで書く。' },
    border: { t: '境目', m: ['境目'], d: 'この例のモデルが覚える数。差がこれより大きいと「返品あり」と答える。' },
    open: { t: 'オープンデータセット', m: ['オープンデータセット'], d: 'だれでも手に入れて使えるように公開された、データの集まり。' },
    cond: { t: '使う条件', m: ['使う条件'], d: '公開した人が決めた、使ってよい範囲。ライセンスや利用規約とも言う。' },
    table: { t: '店の表', m: ['店の表'], d: '店が自分で記録した、日ごとの売れた数。気温は書いていなかった。' },
    corpus: { t: 'コーパス', m: ['コーパス'], d: '文や話し言葉を大量に集め、コンピュータで調べられるようにしたデータ。' },
    words: { t: '言葉の回数', m: [], d: '集めた客の声に、その言葉が出た件数。' },
    ann: { t: 'アノテーション', m: ['アノテーション'], d: 'データの 1 件ごとに、正解になる印を付ける作業。' },
    sup: { t: '教師あり学習', m: ['教師あり学習'], d: '正解つきの見本から学ばせる型。' },
    label: { t: '印', m: ['ラベル'], d: '1 件ごとに付けた正解。この回では、写真の「傷あり・なし」。' },
    guide: { t: '付け方の決まり', m: ['付け方の決まり'], d: 'どんな時に、どの印を付けるかを書いた紙。だれが付けても同じになるようにする。' },
    missing: { t: '欠損値', m: ['欠損値'], d: '値が書いていない所。0 とは違う。' },
    dup: { t: '重複', m: ['重複'], d: '同じ 1 件が、2 回以上入っていること。' },
    bias: { t: '偏り', m: ['偏り'], d: '例が一部の種類に集まり、使う場面と合っていないこと。' },
    train: { t: '訓練データ', m: ['訓練データ'], d: '学ばせるために使う組。' },
    valid: { t: '検証データ', m: ['検証データ'], d: 'どのモデルにするかを選ぶために使う組。' },
    test: { t: '試験データ', m: ['試験データ'], d: '最後に 1 回、新しい物を当てる力を確かめるために使う組。' },
    heart: { t: '丸暗記', m: ['丸暗記'], d: '学んだ 1 件 1 件をそのまま覚えること。覚えていない物には、うまく答えられない。' },
    leak: { t: 'データリーケージ', m: ['データリーケージ'], d: '答えを出す時には手に入らない情報が、学ばせる時に混ざること。' },
    refund: { t: '返金日', m: ['返金日'], d: 'お金を返した日。返品が済んだ後に、初めて書かれる。' },
    real: { t: '本番', m: ['本番'], d: '作ったモデルを、本物の仕事で使う時。' },
    person: { t: '人', m: [], d: 'データを集めたり、印を付けたりする役。' },
    score: { t: '答え合わせの板', m: [], d: 'モデルの答えと本当の事を比べた結果や、当たった件数。' },
    input: { t: '渡す物', m: ['渡す物'], d: '学ぶ時や、答えを出す時に、コンピュータへ入れる物。' },
    output: { t: '出てくる物', m: ['出てくる物'], d: '学んだコンピュータが出した答えや、できあがった物。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた事。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-031', tab: 'データを集めて整える', color: C.orange,
    kick: 'AI・機械学習 ・ 第 23 回 ／ 全 251 回', title: 'データを集めて整える',
    goal: '集めた表の欠け・偏り・答えの漏れを見つけて直し、会議に出せる点検表にできる',
    metrics: [{ k: 'say', label: '渡す物' }, { k: 'ans', label: '出てくる物' }],
    legend: [['人', C.teal], ['入力', C.blue], ['AI がしていること', C.orange], ['出力', C.green], ['条件・決まり', C.gray], ['誤り・注意', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: { dirty: DIRTY, clean: CLEAN, leather: LEATHER, train: TRAIN, valid: VALID, test: TEST, learn: LEARN, orders: ORDERS, live: LIVE, border, byBorder, byHeart, byRefund, voices: VOICES, count, ann: ANN, same }, // 頁の中の計算（ai-031.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'AI の良し悪しは、データの質で決まる。集める → 印を付ける → 整える → 3 つに分ける、の順に進め、答えの漏れを疑う' });
})();
