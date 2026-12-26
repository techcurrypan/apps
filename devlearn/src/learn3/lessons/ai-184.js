// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-184：いまの AI の全体図（全 8 ステップ。最後はまとめ）。最低線の見本 learn13（src/ai-001.js）を写して始めた（learn-standard.md 第 26 章） =================
// 言葉の元：AI 事業者ガイドライン 第 1.2 版（総務省・経済産業省、2026-03-31）ほか。URL と確かめた日は docs/content-sources.md 第 7 章。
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
  const SW = 76, SH = 160;
  function screen(kind, t, o = {}) { let s = `<rect x="0" y="0" width="${SW}" height="${SH}" rx="9" fill="#fbfaf7"/><rect x="${SW / 2 - 10}" y="5" width="20" height="4" rx="2" fill="#c9c5bb"/>`;
    if (kind === 'chat') { s += `<rect x="24" y="22" width="44" height="16" rx="8" fill="${C.blue2}" stroke="${C.blue}"/>`; const n = o.n || 0, w2 = o.two ? 1 : 0; if (w2) s += `<rect x="30" y="67" width="38" height="16" rx="8" fill="${C.blue2}" stroke="${C.blue}"/>`; for (let i = 0; i < n; i++) s += `<rect x="8" y="${48 + (i + (i ? w2 : 0)) * 20}" width="${[52, 44, 30][i]}" height="14" rx="7" fill="${C.grn2}" stroke="${C.green}"/>`; }
    return s; }

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    phone: { k: 'phone', c: C.gray, f: '客のスマホ', term: 'phone' },
    core: { k: 'group', set: ['head', 'files', 'tools'], c: C.orange, term: 'layer' },
    around: { k: 'group', set: ['gate', 'board', 'person'], c: C.teal, term: 'around' },
    head: { k: 'head', c: C.orange, f: 'モデル', term: 'model' },
    files: { k: 'files', c: C.blue, f: 'データ', term: 'data' },
    tools: { k: 'tools', c: C.yellow, f: '道具', term: 'tool' },
    board: { k: 'board', c: C.gray, f: 'ハーネス', term: 'harness' },
    gate: { k: 'gate', c: C.gray, f: '守り', term: 'guard' },
    person: { k: 'person', c: C.teal, f: '人', term: 'person' },
    gen: { k: 'gen', c: C.orange, f: '生成 AI', term: 'genai' },
    chart: { k: 'chart', c: C.orange, f: '予測の AI', term: 'predict' },
    dev: { k: 'role', w: 'head', c: C.teal, term: 'dev' },
    prov: { k: 'role', w: 'desk', c: C.teal, term: 'prov' },
    user: { k: 'role', w: 'desk', c: C.teal, term: 'user' },
    guide: { k: 'guide', c: C.gray, f: 'AI 事業者ガイドライン', term: 'guide' }
  };
  const FOOT = { person: [120, 120], phone: [150, 110], head: [150, 130], files: [150, 130], tools: [160, 130], board: [170, 110], gate: [180, 110], chart: [200, 120], gen: [200, 120], guide: [140, 110] };
  const onDesk = { head: ['core', 0], files: ['core', 1], tools: ['core', 2], gate: ['around', 0], board: ['around', 1], person: ['around', 2] };
  // 前のステップで台に載っていた物なら、その座席の位置（続く物は作り直さず、滑って移る。25.4）
  const cameFrom = (id) => { const [g, i] = onDesk[id] || [], a = g && SCN.from[g], b = SCN.from[id]; return a && a.op > .5 && SCN.t < 900 && (SCN.to[g] || {}).op === 0 && (!b || b.op < .01) ? { q: seat(a, i), s: .52 * a.s } : null; };
  const at = (id) => { const q = scnPos(id); if (!q) return null; const f = cameFrom(id), to = SCN.to[id]; if (f && to && to.op > .5) { const k = ease(clamp(SCN.t / 900)); return { ...OB[id], id, x: lerp(f.q[0], to.x, k), y: lerp(f.q[1], to.y, k), s: lerp(f.s, to.s, k), op: 1 }; } return q.op > .01 ? { ...OB[id], ...q, id } : null; };
  const flying = (id) => !!cameFrom(id) && (SCN.to[id] || {}).op > .5;
  const nameTag = (ob, o = {}) => { const [fw, fd] = FOOT[ob.k] || [120, 90]; const yb = ob.y + ((fw + fd) / 2 * ISO.ay + 6) * ob.s; return tagS(ob.x, yb + 16 * K(), o.f || ob.f, { dot: o.c || ob.c, size: 17, op: ob.op, term: ob.term }); };

  // ---- 物を描く（o.bare：台の上に載せる小さな物。自分の台を描かない） ----
  const base = (ob, w, d, o) => (o.bare ? '' : padR(ob.x, ob.y, w * ob.s, d * ob.s, C.gray, { f: 7, r: 26 * ob.s, id: ob.id }));
  function drawPerson(ob, oo = {}) { const { x, y, s } = ob, c = ob.c || C.teal; const L = localProj(x, y, s); const o = { shadow: false }, skin = '#f0c8a0';
    const hy = y - 116 * s, r = 23 * s;
    return base(ob, 120, 120, oo) +
      rprism(rrectPts(-19, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + rprism(rrectPts(3, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + // 脚
      rprism(rrectPts(-35, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + rprism(rrectPts(-22, -12, 44, 24, 10), 32, 58, c, { topPct: 26, ...o }, L) + rprism(rrectPts(22, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + // 腕と胴
      `<circle cx="${x}" cy="${hy}" r="${r}" fill="${skin}" stroke="${INKC}" stroke-width="${1.5 * s}"/>` +
      `<path d="M${x - r} ${hy + r * .1}C${x - r * 1.15} ${hy - r * 1.35} ${x + r * 1.15} ${hy - r * 1.35} ${x + r} ${hy + r * .1}C${x + r * .7} ${hy - r * .45} ${x + r * .1} ${hy - r * .3} ${x - r * .3} ${hy - r * .55}C${x - r * .55} ${hy - r * .3} ${x - r * .8} ${hy - r * .2} ${x - r} ${hy + r * .1}Z" fill="#4b3a2f" stroke="${INKC}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>` +
      `<circle cx="${x - r * .3}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><circle cx="${x + r * .42}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><path d="M${x - r * .15} ${hy + r * .5}q${r * .22} ${r * .2} ${r * .45} 0" fill="none" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linecap="round"/>` +
      (oo.yes > .02 ? `<path d="M${x + 28 * s} ${y - 74 * s}V${y - (74 + 50 * oo.yes) * s}" stroke="${INKC}" stroke-width="${4 * s}" stroke-linecap="round"/><circle cx="${x + 28 * s}" cy="${y - (80 + 58 * oo.yes) * s}" r="${20 * s}" fill="${C.grn2}" stroke="${INKC}" stroke-width="${1.6 * s}"/><path d="M${x + 18 * s} ${y - (80 + 58 * oo.yes) * s}l${7 * s} ${8 * s}l${13 * s} ${-15 * s}" fill="none" stroke="${C.green}" stroke-width="${4 * s}" stroke-linecap="round"/>` : ''); } // yes：「よし」の札を上げる
  function drawPhone(ob, scr, oo = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, 150, 110, oo) + rprism(rrectPts(-34, -30, 68, 60, 10), 0, 10, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-44, -7, 88, 14, 7), 10, 180, C.gray, { topPct: 26, shadow: false }, L) +
      onFront(L, -38, 7, 184, s, scr); }
  // モデル：考える頭（目とアンテナのあるロボットの頭だけ。体は無い）
  function drawHead(ob, o = {}) { const { x, y, s } = ob, c = o.c || C.orange; const L = localProj(x, y, s);
    const a = L(0, 0, 104), b = L(0, 0, 124);
    return base(ob, 150, 130, o) + rprism(rrectPts(-34, -30, 68, 60, 12), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-12, -12, 24, 24, 6), 8, 12, C.gray, { topPct: 30, shadow: false }, L) +
      rprism(rrectPts(-46, -34, 92, 68, 16), 20, 84, c, { topPct: 20, shadow: false }, L) +
      onFront(L, -46, 34, 104, s, `<rect x="12" y="14" width="68" height="52" rx="12" fill="#fffdf8" ${SK}/><circle cx="32" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><circle cx="60" cy="36" r="7" fill="${o.lit ? c : INKC}" stroke="${INKC}"/><path d="M34 54h24" stroke="${INKC}" stroke-width="2.6" stroke-linecap="round"/>`) +
      `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INKC}" stroke-width="2"/><circle cx="${b[0]}" cy="${b[1]}" r="${6 * s}" fill="${o.lit ? C.yellow : '#fffdf8'}" stroke="${INKC}" stroke-width="${1.4 * s}"/>`; }
  // データ：会社の資料のファイル 3 冊（o.up：1 冊が上へ抜ける量）
  function drawFiles(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = base(ob, 150, 130, o) + rprism(rrectPts(-54, -36, 108, 72, 10), 0, 8, C.gray, { topPct: 12 }, L);
    const sw = o.swap || 0, half = sw < .5 ? sw * 2 : 2 - sw * 2; // swap：0〜.5 で古い 1 冊が上へ抜け、.5〜1 で新しい 1 冊が入る
    [-48, -15, 18].forEach((bx, i) => { const z = 8 + (i === 1 ? (o.up || 0) + 60 * half : 0); g += rprism(rrectPts(bx, -28, 30, 56, 4), z, 96, i === 1 && sw >= .5 ? C.purple : C.blue, { topPct: 34, shadow: false }, L) + onFront(L, bx, 28, z + 96, s, `<rect x="5" y="14" width="20" height="36" rx="3" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/><path d="M9 24h12M9 32h12M9 40h8" stroke="${C.blue}" stroke-width="2.4"/><circle cx="15" cy="74" r="6" fill="#fffdf8" stroke="${INKC}" stroke-width="1.4"/>`); });
    return g; }
  // 道具：道具箱（持ち手・スパナ・ねじ回し）
  function drawTools(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); const up = o.up || 0;
    const stick = (px, w, h, c) => rprism(rrectPts(px, -6, w, 12, 3), 40, h + up, c, { topPct: 40, shadow: false }, L);
    const wr = L(-30, 0, 100 + up), r = 13 * s;
    return base(ob, 160, 130, o) + stick(-35, 10, 52, C.gray) + `<path d="M${wr[0] - r * .5} ${wr[1] - r}A${r} ${r} 0 1 0 ${wr[0] + r * .5} ${wr[1] - r}L${wr[0] + r * .45} ${wr[1] - r * .1}H${wr[0] - r * .45}Z" fill="#c9c5bb" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linejoin="round"/>` + stick(24, 7, 34, C.gray) + stick(19, 17, 0, C.gray) + rprism(rrectPts(19, -9, 17, 18, 5), 74 + up, 26, C.blue, { topPct: 30, shadow: false }, L) +
      rprism(rrectPts(-60, -32, 120, 64, 10), 0, 56, C.yellow, { topPct: 26 }, L) + onFront(L, -60, 32, 56, s, `<path d="M4 18H116" stroke="${INKC}" stroke-width="1.6"/><rect x="50" y="11" width="20" height="16" rx="3" fill="#fffdf8" ${SK}/>`) +
      rprism(rrectPts(-32, 20, 8, 8, 2), 56, 16, C.gray, { topPct: 30, shadow: false }, L) + rprism(rrectPts(24, 20, 8, 8, 2), 56, 16, C.gray, { topPct: 30, shadow: false }, L) + rprism(rrectPts(-36, 18, 72, 12, 5), 72, 9, C.gray, { topPct: 30, shadow: false }, L); }
  // ハーネス：順番の表（調べる・見る・登録。上から下へ進む）。o.n：印の付いた数
  function drawBoard(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); const n = o.n ?? 0; const small = s < .6;
    const ok = (i) => (o.on ? o.on[i] : i < n); // on：済んだ行だけに印を付ける時
    const rows = (o.rows || ['調べる', '見る', '登録']).map((w, i) => `<rect x="8" y="${14 + i * 32}" width="18" height="18" rx="4" fill="${ok(i) ? C.grn2 : '#fff'}" ${SK}/>` + (ok(i) ? `<path d="M${12} ${23 + i * 32}l4 5l7 -10" fill="none" stroke="${C.green}" stroke-width="3" stroke-linecap="round"/>` : '') + (i === 2 && o.x ? `<path d="M${11} ${17 + i * 32}l12 12m0 -12l-12 12" stroke="${C.red}" stroke-width="3.4" stroke-linecap="round"/>` : '') + (small ? `<path d="M36 ${23 + i * 32}h44" stroke="${INKC}" stroke-width="5" stroke-linecap="round"/>` : `<text x="28" y="${30 + i * 32}" style="font-size:${Math.max(17.2 / s, fz(s))}px;font-weight:800;fill:${INKC}">${w}</text>`)).join('');
    return base(ob, 170, 110, o) + rprism(rrectPts(-62, -24, 124, 48, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-58, -6, 116, 12, 5), 8, 130, C.gray, { topPct: 28, shadow: false }, L) +
      onFront(L, -52, 6, 132, s, `<rect x="0" y="0" width="104" height="118" rx="6" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/>${rows}`); }
  // 守り：盾の付いた門と、上がり下がりする棒（o.open：0 閉じる〜1 開く）
  function drawGate(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); const a = -62 * (o.open || 0); let bar = ''; for (let i = 0; i < 5; i++) bar += `<rect x="${i * 20}" y="0" width="20" height="13" fill="${i % 2 ? '#fffdf8' : '#4a5568'}"/>`;
    return base(ob, 180, 110, o) + onFront(L, -50, 0, 92, s, '<rect width="100" height="92" fill="transparent"/>') /* 門の空きに指を置いても説明が出る（U-05） */ + rprism(rrectPts(-66, -10, 18, 20, 5), 0, 92, C.gray, { topPct: 30 }, L) + rprism(rrectPts(48, -10, 18, 20, 5), 0, 92, C.gray, { topPct: 30 }, L) + rprism(rrectPts(-70, -11, 140, 22, 6), 92, 44, C.gray, { topPct: 22, shadow: false }, L) +
      onFront(L, -70, 11, 136, s, `<path d="M70 5C77 10 84 11 90 11V22C90 31 80 37 70 41C60 37 50 31 50 22V11C56 11 63 10 70 5Z" fill="#fffdf8" ${SK}/><path d="M61 22l7 7l12 -13" fill="none" stroke="${C.green}" stroke-width="4" stroke-linecap="round"/>`) +
      onFront(L, -50, 12, 56, s, `<g transform="rotate(${a.toFixed(1)} 0 6)">${bar}<rect x="0" y="0" width="100" height="13" rx="2" fill="none" ${SK}/></g>`); }
  // 生成 AI：モデルの頭と、その横で書かれていく 1 枚の文（o.n：書けた行の数）
  function drawGen(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x + 56 * s, y + 24 * s, s); const w = [44, 50, 30];
    return base(ob, 200, 120, o) + drawHead({ x: x - 42 * s, y: y - 14 * s, s: .8 * s, id: '' }, { bare: true, lit: o.lit }) + rprism(rrectPts(-36, -4, 72, 8, 3), 0, 92, C.gray, { topPct: 24 }, L) +
      onFront(L, -36, 4, 92, s, `<rect x="4" y="4" width="64" height="84" rx="3" fill="#fffdf8"/>` + (o.read > 0 && o.read < 1 ? `<rect x="6" y="${(8 + 50 * o.read).toFixed(1)}" width="60" height="24" rx="4" fill="${C.yellow}" opacity=".45"/>` : '') + w.map((k, i) => (i < (o.n || 0) ? `<path d="M12 ${22 + i * 22}h${k}" stroke="${C.green}" stroke-width="6" stroke-linecap="round"/>` : '')).join('')); }
  // 返品係のサービス：受付の台と、中に組み込んだモデルの頭（前の板は、返す矢印）
  function drawDesk(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, 170, 120, o) + (o.empty ? '' : drawHead({ x, y: y - 40 * s, s: .62 * s, id: '' }, { bare: true, lit: o.lit })) + rprism(rrectPts(-62, -8, 124, 40, 10), 0, 58, C.green, { topPct: 24 }, L) +
      onFront(L, -62, 32, 58, s, `<rect x="30" y="9" width="64" height="40" rx="8" fill="#fffdf8" ${SK}/><path d="M78 38V30Q78 22 68 22H46M54 14L45 22L54 30" fill="none" stroke="${C.green}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`); }
  // 予測の AI：モデルの頭と、過去 3 か月の棒と、当てた来月の棒（高さは CALC の数から）
  const CALC = { past: [90, 100, 110], next: 0, real: 116 }; // real：1 か月後に分かった本当の数（この例の数）
  CALC.next = CALC.past.reduce((a, b) => a + b, 0) / 3 + 2 * ((CALC.past[2] - CALC.past[0]) / 2); // 3 点を通る直線の、次の点
  // 棒：数の差が見えるように、70 件から上だけを描く。両端の棒には数を付ける
  function bars(L, k, real, num, past = 1) { let g = ''; [...CALC.past, CALC.next, CALC.real].forEach((v, i) => { const h = (v - 70) * 2 * (i < 3 ? past : i === 3 ? k : real), bx = -42 + i * 20; if (h > 1) g += rprism(rrectPts(bx, -8, 16, 16, 4), 8, h, i < 3 ? C.blue : i === 3 ? C.green : C.gray, { topPct: 30, shadow: false }, L); if (num && ((i === 0 && past >= 1) || (i === 3 && k >= 1))) { const n = L(bx + 8, 0, 8 + h); g += T(n[0], n[1] - 12, String(v), { size: 17, w: 800, a: 'middle' }); } if (num && i === 4 && real >= 1) { const n = L(bx + 16, 0, h * .62); g += T(n[0] + 5, n[1], String(v), { size: 17, w: 800 }); } }); return g; }
  function drawChart(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x + 48 * s, y + 24 * s, s); let g = base(ob, 200, 120, o) + drawHead({ x: x - 50 * s, y: y - 14 * s, s: .74 * s, id: '' }, { bare: true, lit: o.lit }) + rprism(rrectPts(-54, -18, 108, 36, 10), 0, 8, C.gray, { topPct: 12 }, L);
    g += bars(L, o.k ?? 0, o.real || 0, true, o.past ?? 1);
    return g; }
  // AI 事業者ガイドライン：立てた冊子。表紙に版の数字
  function drawGuide(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return base(ob, 140, 110, o) + rprism(rrectPts(-46, -22, 92, 44, 10), 0, 8, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-42, -10, 84, 20, 4), 8, 116, C.gray, { topPct: 40, shadow: false }, L) +
      onFront(L, -42, 10, 124, s, `<rect x="6" y="6" width="72" height="104" rx="4" fill="#fffdf8" stroke="${INKC}" stroke-width="1.2"/><text x="42" y="38" text-anchor="middle" style="font-size:20px;font-weight:800;fill:${INKC}">手引き</text><rect x="12" y="52" width="60" height="32" rx="6" fill="${C.blue2}"/><text x="42" y="75" text-anchor="middle" style="font-size:20px;font-weight:800;fill:${INKC}">${o.ver || '1.0'}</text>`); }
  // 台に 3 つ並べた物（全体図）。o.up[i]：浮く量、o.have[id]：載っているか（並びを替えても食い違わないよう、名前で渡す）
  const DRAW = { desk: drawDesk, head: drawHead, files: drawFiles, tools: drawTools, board: drawBoard, gate: drawGate, person: drawPerson, phone: (ob, o) => drawPhone(ob, o.scr || screen('home', 0), o) };
  const seat = (ob, i) => localProj(ob.x, ob.y, ob.s)(-112 + i * 112, -6, 14);
  function drawGroup(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = base(ob, 372, 132, o) + rprism(rrectPts(-172, -52, 344, 104, 26), 0, 14, C.gray, { topPct: 8 }, L), tags = '';
    ob.set.forEach((id, i) => { const have = o.have ? o.have[id] : 1, q = seat(ob, i); if (ob.id && flying(id)) return; const u = (o.up || [0, 0, 0])[i]; if (have) g += `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[id]({ x: q[0], y: q[1] - u, s: .52 * s, id: '' }, { bare: true, ...((o.of || {})[id] || {}) })}</g>`;
      tags += tagS(q[0] - 24 * s, q[1] + 62 * s, o.ask ? '？' : have ? OB[id].f : `${OB[id].f}：なし`, { dot: have ? OB[id].c : C.gray, size: 17, op: ob.op, term: OB[id].term }); });
    return [g, tags]; }
  // 立場：人と、その人が受け持つ物
  function drawRole(ob, o = {}) { const { x, y, s } = ob; return padR(x, y, 206 * s, 112 * s, C.gray, { f: 7, r: 28 * s, id: ob.id }) + drawPerson({ x: x - 50 * s, y: y - 14 * s, s: .84 * s, id: '', c: ob.c }, { bare: true }) + (o.none ? '' : DRAW[ob.w]({ x: x + 48 * s, y: y + 22 * s, s: .66 * s, id: '' }, { bare: true, ...o })); } // none：受け持つ物が、まだ届いていない。empty：受付の台に、まだモデルが入っていない

  // 場面を描く：layout にある物を、滑って移る位置（scnPos）に描き、名前の札を物の下に出す
  // o.shift[id]：いまの動きでずらす量 [横, 縦]
  function scene(t, o = {}) { let s = '', tags = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id), sh = (o.shift || {})[id] || [0, 0]; q.x += sh[0]; q.y += sh[1]; const w = (o.of || {})[id] || {}; let body = '';
      if (q.k === 'group') { const [g, tg] = drawGroup(q, w); body = g + tg; } // 台の上の物の名前の札は、台と 1 まとまり
      else if (q.k === 'role') body = drawRole(q, w);
      else if (q.k === 'gen') body = drawGen(q, w);
      else if (q.k === 'chart') body = drawChart(q, w);
      else if (q.k === 'guide') body = drawGuide(q, w);
      else if (q.k === 'phone') body = drawPhone(q, w.scr || screen('chat', t, { n: w.n || 0, two: w.two }));
      else body = DRAW[q.k](q, w);
      s += `<g data-term="${q.term}" style="cursor:help;opacity:${q.op.toFixed(3)}">${body}${(o.join || {})[id] || ''}</g>`; // join：物と 1 つの組にする札
      if (q.f && !(o.noName || []).includes(id)) tags += nameTag(q, (o.names || {})[id] || {}); }
    return s + tags; }
  const hump = (t, a, d) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI)); // 0 → 1 → 0
  // 台の上の 6 つが、自分の役目を演じる（考える・資料が上がる・道具が出る・印が付く・棒が下りる・「よし」を上げる）。w[i] = [始まり, 長さ]
  const roles = (t, w) => { const h = (i) => (w[i] ? hump(t, ...w[i]) : 0), b = w[3]; return { core: { of: { head: { lit: h(0) > 0 }, files: { up: 40 * h(1) }, tools: { up: 40 * h(2) } } }, around: { of: { board: { n: b && t >= b[0] ? Math.min(3, 1 + Math.floor((t - b[0]) / (b[1] / 3))) : 0 }, person: { yes: h(5) } } } }; };
  const hop = (t, a, h = 26) => (t < a || t > a + 600 ? 0 : h * Math.sin(((t - a) / 600) * Math.PI)); // その場で 1 回はねる
  const arc = (a, b, h, k) => { const c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h]; return [0, 1].map((n) => (1 - k) ** 2 * a[n] + 2 * k * (1 - k) * c[n] + k * k * b[n]); };
  // 物から物へ渡る紙（資料の 1 枚）と、言葉の札
  const paper = (q, s, c = C.blue) => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-30, -3, 60, 6, 2), 0, 74, c, { topPct: 20, shadow: false }, L) + onFront(L, -30, 3, 74, s, `<rect x="4" y="4" width="52" height="66" rx="3" fill="#fffdf8"/><path d="M11 18h38M11 31h38M11 44h26" stroke="${c}" stroke-width="4"/>`); };
  const say = (q, s, c, op = 1, term = 'mark') => (op <= .01 ? '' : tagS(q[0], q[1], s, { dot: c, size: 17, op, term })); // 物に付かない札にも、指を置くと説明が出る（U-05）
  // 渡る物は、いつも実物で描く（B-15）：頼み・答えは紙、モデルは小さな頭、返品係は受付の台。札は、その物の名前なので、物と 1 つの組にする（札に指を置いても同じ説明が出る）
  const thingOf = { paper: (q, c) => paper(q, .62, c), rolehead: (q) => thingOf.head(q, C.orange), head: (q, c) => drawHead({ x: q[0], y: q[1] - 4, s: .4, id: '' }, { bare: true, lit: true, c }), newhead: (q) => thingOf.head(q, C.purple), desk: (q) => drawDesk({ x: q[0], y: q[1] - 12, s: .42, id: '' }, { bare: true, lit: true }), tools: (q) => drawTools({ x: q[0], y: q[1] - 4, s: .46, id: '' }, { bare: true }) };
  const TERM_OF = { paper: 'paper', head: 'model', rolehead: 'model', newhead: 'model', desk: 'desk', tools: 'tool' };
  const carry = (q, s, c, op = 1, k = 'paper') => (op <= .01 ? '' : `<g data-term="${TERM_OF[k]}" style="cursor:help;opacity:${op.toFixed(3)}">${thingOf[k]([q[0], q[1] - 18], c)}${say(q, s, c, 1, '')}</g>`);
  // from から to へ、物が弧をえがいて渡る（a から d ミリ秒。着いたら消える）
  const send = (t, a, d, from, to, s, c, h = 60, kind = 'paper') => { const k = P(t, a, d); return t < a || k >= 1 ? '' : carry(arc(from, to, h, k), s, c, 1, kind); };

  // ======================= ステップ =======================
  // ---- 図の中の説明：図と一緒に伸び縮みする札（窓の大きさが変わっても重ならない） ----
  // いまの動き（now の 1 つ）で出た札だけ、青い太い枠にする：ap で始まりの時刻を渡し、note がいまの動きの間かを見る（D-38・U-66）
  let BEAT = null, AT = null, NOW = 0;
  // 物の上の名前の札は、前の場面の物が消えてから出す（消えていく物の上に、次の物の名前を重ねない）
  const NAME_AT = 500, nameIn = () => clamp((NOW - NAME_AT) / 350);
  const ap = (t, a, d = 400) => { AT = a; return P(t, a, d); };
  const fixed = (f) => function (t) { const u = UIK; UIK = 1; NOW = t; const n = (this && this.now) || []; let i = 0; while (i < n.length - 1 && t >= n[i + 1][0]) i++; BEAT = n.length ? [n[i][0], i < n.length - 1 ? n[i + 1][0] : Infinity] : null; try { return f.call(this, t); } finally { UIK = u; BEAT = null; AT = null; } };
  function note(x, y, w, title, lines, c, op = 1) { const on = BEAT && AT !== null && AT >= BEAT[0] && AT < BEAT[1]; AT = null; if (op <= .01) return ''; const h = 40 + lines.length * 25; let s = `<g data-note="1" style="opacity:${op.toFixed(3)}"><rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" rx="12" style="fill:var(--ink);opacity:.16"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" style="fill:var(--pn);stroke:${on ? 'var(--acc)' : 'var(--ink)'};stroke-width:${on ? 3.4 : 1.6}"/><rect x="${x + 12}" y="${y + 13}" width="6" height="18" rx="3" style="fill:${c}"/>` + T(x + 26, y + 29, title, { size: 17.5, w: 800 });
    lines.forEach((ln, i) => { const [tx, col] = Array.isArray(ln) ? ln : [ln]; s += T(x + 14, y + 55 + i * 25, tx, { size: 17, w: 600, fill: col || 'var(--ink)' }); }); return s + '</g>'; }
  const link = (a, b, da, db) => line([[a.x + da * a.s, a.y + 14], [b.x - db * b.s, b.y + 14]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 * Math.min(a.op, b.op) });
  // PREP：結論 → 理由 → 具体例 → 結論（B-28・D-41）
  // 結論の札：図の一番上に出したままにし、最後の動きでもう一度青い枠にして、注意の 1 文 more を足す
  const concl = (t, end, title, line1, mx = 0, more = '', mc = C.red, a0 = B(0) + 1100) => note(20, 50, 960, '結論　' + title, [line1], C.orange, t >= end ? (ap(t, end), 1) : ap(t, a0, 400)) + (more && t >= end ? T(mx, 105, more, { size: 17, w: 700, fill: mc, op: P(t, end, 500) }) : '');
  const reason = (t, title, line1) => note(20, 122, 960, '理由　' + title, [line1], C.teal, ap(t, B(1) + 1100, 400));
  const OUT = [70, 258]; // 客の頼みは、いつも図の左の外から来る
  const Y3 = 366; // 札を下に置く 3 つ並びの、物の高さ

  // 1：全体図（6 つの部品）
  const S_MAP = { kind: 'intro', short: '6 つの部品', title: 'いまの AI とは：6 つの部品が組み合わさって働く物', cam: CAM, terms: [], dur: B(6) + 1800,
    aim: 'いまの AI は、モデル・データ・道具・ハーネス・守り・人の 6 つが組み合わさって働く',
    layout: { phone: [88, 442, .76], around: [378, 442, .76], core: [764, 442, .76] },
    metrics: { part: '全体', job: '返品の頼みと受付' },
    now: [[0, '結論：いまの AI は、6 つの部品の組み合わせ', 'いまの AI（2026 年 12 月の時点）は、6 つの部品で働きます。分かると、会社の相談が、どの部品の話かを言えます。'],
      [B(1), '理由：モデルだけでは、仕事が終わらないから', '靴の店の「返品係」は、返品を受け付ける AI です。「返品したい」に、モデル（答えを作る頭）は、店の決まりを知らず、「店による」と答えます。'],
      [B(2), '具体例：データを読んで、モデルが答える', 'データは、読ませる資料です。店の決まりを読むと、モデルは「30 日以内なら返品できます」と、この店の答えを返します。'],
      [B(3), '具体例：ハーネスが、モデルを道具につなぐ', '次は受付です。モデルの「登録して」を、順番を回すハーネスが道具につなぎます。道具（手を動かす物）が、受付を登録しました。'],
      [B(4), '具体例：守りが、危ない頼みを止める', '「ほかの客の住所は？」と聞かれました。守りは、危ない事を止める仕組みです。この頼みを通しません。'],
      [B(5), '具体例：返金は、人が決める', '受付は済みました。返金は、お金が動くので、人が中身を見て「よし」と決めます。責任を持つのも人です。'],
      [B(6), '結論：だから、6 つの組み合わせで見る', '6 つがそろって、仕事ができます。うまくいかない時は「AI が悪い」で終わらせず、どの部品の話かを見ます。']],
    paras: [p('<b>結論：</b><b>いまの AI とは</b>、<b>モデル</b>（答えを作る頭）・<b>データ</b>（読ませる資料）・<b>道具</b>（手を動かす物）・<b>ハーネス</b>（順番を回す仕組み）・<b>守り</b>（危ない事を止める仕組み）・<b>人</b>（決める役）の 6 つが組み合わさって働く物です（2026 年 12 月の時点の話です）。この回を終えると、会社の相談を聞いて「それはデータの話です」のように、どの部品の話かを言えるようになります。', 0),
      p('<b>理由：</b>モデルだけでは、仕事が終わらないからです。モデルは、あなたの会社の決まりを知りません。受付の画面に登録することもできません。', B(1)),
      p('<b>具体例：</b>靴の店に「返品したい」と頼みが来ました。モデルが、データから店の決まりを読んで答えます。次に、道具で受付をします。ハーネスがその順番を回し、守りが危ない頼みを止め、人が返金を決めます。', B(2)),
      p('<b>結論：</b>だから、いまの AI は 6 つの組み合わせで見ます。この 6 つの分け方は、この教材で全体をつかむための物です。世の中には、別の分け方もあります。', B(6))],
    callout: ['似た言葉との区別', '「AI ＝ モデル」ではありません。モデルは 6 つの部品の 1 つです。6 つの分け方は、全体をつかむための、この教材の物です。別の分け方もあります。'],
    changes: [['+', 'いまの AI を、6 つの部品で見る全体図']],
    draw: fixed((t) => { const ph = at('phone'), co = at('core'), ar = at('around'); if (!ph || !co || !ar) return scene(t);
      const join = P(t, B(0), 950), sh = 90 * (1 - join), far = { ...co, x: co.x + sh }; // 結論：中の 3 つの台が寄って来て、1 本につながる。守りのある台は、スマホとモデルの間（頼みは、守りを通ってからモデルに届く）
      const g = seat(ar, 0), pe = seat(ar, 2), hd = [co.x - 84, 376], top = [ph.x, 262], by = [ph.x + 84, 306]; // by：スマホの横。紙はここから出て、ここへ戻る
      const bo = [seat(ar, 1)[0], 318], tl = [seat(co, 2)[0], 350]; // ハーネスの表の上・道具箱の上（紙の着く所）
      const hit = P(t, B(4), 700), bk = P(t, B(4) + 700, 350); // 守り：紙が棒に当たって、戻される
      const a = { core: { of: { head: { lit: (t >= B(1) + 550 && t < B(1) + 1000) || (t >= B(2) + 400 && t < B(2) + 700) || (t >= B(3) && t < B(3) + 150) }, tools: { up: 40 * hump(t, B(3) + 860, 260) } } }, around: { of: { board: { n: t >= B(3) + 1140 ? 3 : 0 }, gate: { open: hump(t, B(1), 600) + .16 * hump(t, B(4) + 680, 300) }, person: { yes: P(t, B(5) + 500, 300) } } } };
      let s = link(ph, ar, 104, 214) + (join > .6 ? link(ar, far, 214, 214) : '') + scene(t, { shift: { core: [sh, 0] }, of: { phone: { n: (t >= B(1) + 1100 && t < B(2)) || t >= B(2) + 1100 ? 1 : 0 }, ...a } });
      s += tagS(far.x - 76, 552, '中の 3 つ', { dot: C.orange, size: 17, op: P(t, 100, 300), term: 'layer' }) + tagS(ar.x - 84, 552, 'まわりの 3 つ', { dot: C.teal, size: 17, op: P(t, 100, 300), term: 'around' });
      s += send(t, B(1), 600, by, [hd[0] + 20, 316], '返品したい', C.blue, 0) + send(t, B(1) + 650, 450, [hd[0] + 20, 316], by, '「店による」', C.red, 0);
      if (t >= B(1) + 1100 && t < B(2)) s += say(top, '「店による」', C.red);
      // データの紙をモデルが読み、答えの紙が客へ返る
      if (t >= B(2) && t < B(2) + 450) s += carry(arc([co.x, 400], [hd[0] + 20, 330], 40, P(t, B(2), 450)), '返品の決まり', C.blue);
      s += send(t, B(2) + 600, 500, [hd[0] + 20, 316], by, '「30 日以内なら可」', C.green, 0);
      if (t >= B(2) + 1100 && t < B(3)) s += say([top[0] + 22, top[1]], '「30 日以内なら可」', C.green);
      // モデルの「登録して」がハーネスへ → 道具へ → 道具が上がって下りる → 動いた道具の真上に、結果。帰りの道は、輪を教えるステップ 5 で見せる
      s += send(t, B(3) + 120, 360, [hd[0] + 20, 316], bo, '登録して', C.orange, 0) + send(t, B(3) + 480, 360, bo, tl, '登録して', C.orange, 0);
      if (t >= B(3) + 1140) s += say([tl[0], 318], '受付ずみ', C.green, P(t, B(3) + 1140, 120)); // 返金は、人が「よし」と決めた所まで。送る所は描かない
      if (t >= B(4) && t < B(5)) s += hit < 1 ? (hit < .7 ? carry(arc(by, [g[0], 300], 0, hit / .7), 'ほかの客の住所は？', C.red) : carry([g[0] - 4, lerp(300, g[1] + 24, (hit - .7) / .3)], 'ほかの客の住所は？', C.red)) : bk < 1 ? carry(arc([g[0] - 4, g[1] + 24], [170, 326], 110, bk), 'ほかの客の住所は？', C.red) : carry([166, 326], 'ほかの客の住所は？', C.red) + say([g[0] + 22, 296], '通さない', C.gray);
      if (t >= B(5) && t < B(6)) s += carry([lerp(bo[0], pe[0], P(t, B(5), 450)), 312], t < B(5) + 850 ? '返金してよい？' : '返金は「よし」', t < B(5) + 850 ? C.orange : C.teal);
      s += concl(t, B(6), 'いまの AI ＝ 6 つの部品の組み合わせ', '考えるモデル・知るデータ・動く道具・回すハーネス・止める守り・決める人', 676, '「AI が悪い」で終わらせない');
      s += note(20, 122, 300, '理由　頭だけでは足りない', ['モデルは店の決まりを知らず、', '「店による」と答える'], C.teal, ap(t, B(1) + 1200, 400));
      s += note(680, 122, 300, '具体例　答えを作る', ['店の資料を読むと、', '店の答えに変わる'], C.orange, ap(t, B(2) + 1200, 400));
      const c3 = [B(3) + 400, B(4), B(5)].filter((b) => t >= b + 1150); // 1 つ動くごとに、言い切った 1 行が増える
      s += note(350, 122, 300, '具体例　仕事にする', ['ハーネスが道具につなぐ', '守りが危ない頼みを止める', '人が大事な所を決める'].slice(0, Math.max(1, c3.length)), C.teal, !c3.length ? 0 : c3.length > 1 ? (ap(t, c3[c3.length - 1] + 1150), 1) : ap(t, B(3) + 1280, 350));
      return s; }) };

  // 2：モデル・データ・道具の層
  const S_LAYER = { kind: 'mech', short: '中の 3 つの層', title: 'モデル・データ・道具の層：考える・知る・動く', cam: CAM, dur: B(5) + 1500,
    aim: 'モデルは考える層、データは知る層、道具は動く層。役目が違う',
    layout: { head: [168, Y3, .92], files: [500, Y3, .92], tools: [832, Y3, .92] },
    metrics: { part: '中の 3 つ', job: '返品の質問と受付' },
    now: [[0, '結論：中の 3 つは、考える・知る・動く層', 'モデルは考える層、データは知る層、道具は動く層です。層とは、役目ごとに分けた段のことです。'],
      [B(1), '理由：役目が違い、別々に替えられるから', '分けて見るのは、1 つずつ替えられるからです。店の決まりが変わったら、資料の 1 冊だけを新しい物に替えます。'],
      [B(2), '具体例：モデルだけだと、一般の話になる', '「返品できる？」と聞くと、「店による」と答えます。この店の決まりを、知らないからです。'],
      [B(3), '具体例：データを読むと、店の答えになる', '店の決まりを 1 枚渡します。すると「30 日以内なら可」と、この店の答えに変わります。'],
      [B(4), '具体例：道具を使うと、仕事が進む', '客が「返品して」と頼むと、道具で受付の画面に登録します。モデルと道具をつなぐのは、ハーネスです。'],
      [B(5), '結論：だから、足りない層を足す', '考えるモデル、知るデータ、動く道具の 3 つの層です。だから、困った時は、どの層が足りないかを先に見ます。']],
    paras: [p('<b>結論：</b>中の 3 つは、役目で 3 つの<b>層</b>に分かれます。<b>モデル</b>は考えて答えを作る層、<b>データ</b>は店の決まりなどを知るための層、<b>道具</b>は調べたり登録したりして動く層です。', 0),
      p('<b>理由：</b>役目が違うので、1 つずつ替えられるからです。店の決まりが変わったら、データだけを新しくすれば済みます。モデルを作り直す必要はありません。', B(1)),
      p('<b>具体例：</b>同じ「返品できる？」でも、モデルだけなら「店による」という一般の話です。店の決まりを渡すと「30 日以内なら可」に変わります。「返品して」と頼まれたら、道具を使って、受付の登録まで進みます。モデルと道具をつなぐのは、次に見るハーネスです。', B(2)),
      p('<b>結論：</b>だから、困った時は、どの層が足りないかを見ます。モデルを賢い物に替えても、店の決まりを渡さなければ、店の答えは出ません。', B(5))],
    callout: ['似た言葉との区別', '学ばせるデータと、仕事の時に読ませるデータは別の物です。学ばせるデータはモデルを作る時に使います。ここで言うデータの層は、後の方です。'],
    changes: [['+', 'モデル・データ・道具の層と、足りない層の見つけ方']],
    draw: fixed((t) => { const h = at('head'), f = at('files'), k = at('tools'); if (!h || !f || !k) return scene(t);
      const off = 170 * (1 - P(t, B(0), 950)) * (flying('head') ? ease(clamp(SCN.t / 900)) : 1); h.x += off; k.x -= off; // 結論：1 かたまりだった 3 つが、役目ごとに分かれて並ぶ
      let s = link(h, f, 84, 84) + link(f, k, 84, 90) + scene(t, { noName: ['head', 'files', 'tools'], shift: { head: [off, 0], tools: [-off, 0] }, of: { phone: { n: 2 }, around: { of: { board: { n: 3 }, person: { yes: 1 } } }, head: { lit: t >= B(2) + 500 && t < B(4) }, files: { swap: P(t, B(1), 1100) }, tools: { up: 18 * hump(t, B(4) + 1050, 250) } } });
      s += tagS(h.x, 440, 'モデル：考える層', { op: nameIn(), dot: C.orange, size: 17, term: 'model' }) + tagS(f.x, 440, 'データ：知る層', { op: nameIn(), dot: C.blue, size: 17, term: 'data' }) + tagS(k.x, 440, '道具：動く層', { op: nameIn(), dot: C.yellow, size: 17, term: 'tool' });
      const g1 = [h.x, 228], g2 = [k.x, 228], hd = [h.x, 266]; // 答えと結果は、出した物の真上（B-5）
      s += send(t, B(2), 700, OUT, hd, '返品できる？', C.blue, 0);
      if (t >= B(2) + 800 && t < B(3)) s += say(g1, '「店による」', C.red, P(t, B(2) + 800, 200));
      if (t >= B(3) && t < B(3) + 900) s += carry(arc([f.x, 356], [h.x + 40, 356], 60, P(t, B(3), 900)), '返品の決まり', C.blue);
      if (t >= B(3) + 1000 && t < B(4)) s += say(g1, '「30 日以内なら可」', C.green, P(t, B(3) + 1000, 200));
      s += send(t, B(4), 600, OUT, hd, '返品して', C.blue, 0) + send(t, B(4) + 600, 450, [h.x + 70, 266], [k.x - 60, 286], '登録して：ハーネスが渡す', C.orange, 30);
      if (t >= B(4) + 1300) s += say(g2, '受付：登録ずみ', C.green, P(t, B(4) + 1300, 100));
      s += concl(t, B(5), 'モデルは考える層、データは知る層、道具は動く層', '層 ＝ 役目ごとに分けた段', 420, '困った時は、足りない層を先に見る');
      s += reason(t, '分けて見るのは、1 つずつ替えられるから', '店の決まりが変わったら、データだけを新しくする。モデルはそのまま');
      s += note(20, 460, 296, '具体例　モデルだけ', ['この店の決まりを知らない', '→「店による」'], C.orange, ap(t, B(2) + 1200, 400));
      s += note(352, 460, 296, '具体例　データを読む', ['店の決まりを 1 枚渡す', '→「30 日以内なら可」'], C.blue, ap(t, B(3) + 1250, 400));
      s += note(684, 460, 296, '具体例　道具を使う', ['受付の画面に登録する', 'つなぐのは、ハーネス'], C.yellow, ap(t, B(4) + 1400, 400));
      return s; }) };

  // 3：ハーネス・守り・人
  const S_AROUND = { kind: 'mech', short: 'まわりの 3 つ', title: 'ハーネス・守り・人：AI を、仕事で使える形にする', cam: CAM, dur: B(6) + 1500,
    aim: 'ハーネスが順番を回し、守りが危ない事を止め、人が決めて責任を持つ',
    layout: { gate: [228, Y3 + 4, .8], head: [415, 380, .47], board: [598, Y3 + 4, .88], person: [866, Y3 + 4, 1] },
    metrics: { part: 'まわりの 3 つ', job: '返品を受け付ける' },
    now: [[0, '結論：まわりの 3 つが、仕事で使える形にする', 'ハーネスは、モデルを道具につないで順番を回す仕組み。守りは危ない頼みや答えを止める仕組み。人は決めて責任を持つ役です。'],
      [B(1), '理由：モデルは、答えを出すだけだから', 'モデルだけだと、道具につなぐ物が無いので、登録されません。危ない頼みを止める物も、責任を持つ人もいません。'],
      [B(2), '具体例：ハーネスが、順番を回す', 'ハーネスは、モデルを道具につなぎ、「注文の日を調べる → 30 日以内かを見る → 受付を登録」と、先に決めた順に進めます。'],
      [B(3), '具体例：3 回失敗したら、止めて知らせる', '登録が、うまくいかない事もあります。3 回失敗したら、ハーネスはそこで止めて、人に知らせます。'],
      [B(4), '具体例：守りは、危ない頼みを止める', '「ほかの客の住所は？」という頼みが来ました。守りが入口で止めるので、モデルに届かず、住所は出ません。'],
      [B(5), '具体例：人は、返金の前に決める', '別の客の受付は、もう済んでいます。次は返金です。お金が動くので、人が中身を見て「よし」と決めてから、進めます。'],
      [B(6), '結論：だから、まわりの 3 つも先に決める', 'ハーネス・守り・人が、AI を仕事で使える形にします。だから、モデルを選ぶ時に、この 3 つも先に決めます。']],
    paras: [p('<b>結論：</b>まわりの 3 つが、AI を仕事で使える形にします。<b>ハーネス</b>は、モデルを道具につなぎ、順番を回して止める仕組みです。<b>守り</b>は、危ない頼みや答えを止める仕組みです。<b>人</b>は、大事な所を決めて責任を持ちます。', 0),
      p('<b>理由：</b>モデルは、答えを出すだけだからです。「受け付けました」と書いても、受付の画面には何も登録されません。住所を聞く危ない頼みや、お金が動く返金を止める物もありません。だから、つないで回す物・止める物・決める人を、モデルの外に置きます。', B(1)),
      p('<b>具体例：</b>ハーネスは「注文の日を調べる → 30 日以内かを見る → 受付を登録」を順に回します。これだけなら、順番を先に決めておけます。登録に 3 回失敗したら、止めて人に知らせます。守りは、ほかの客の住所を聞く頼みを入口で止めます。返金のようにお金が動く所は、人が見てから決めます。', B(2)),
      p('<b>結論：</b>だから、AI を入れる時は、まわりの 3 つも先に決めます。ハーネスという言葉の範囲は、使う人によって幅があります。モデルの外側の全てを指す人もいます。', B(6))],
    callout: ['似た言葉との区別', 'ハーネスは順番を進め、守りは危ない事を止めます。登録を 3 回でやめるのはハーネス、住所の頼みを断るのは守りです。ハーネスという言葉の範囲は、使う人により幅があります。'],
    changes: [['+', 'ハーネス・守り・人の役目']],
    draw: fixed((t) => { const b = at('board'), g = at('gate'), pe = at('person'), h = at('head'); if (!b || !g || !pe || !h) return scene(t);
      // 並びは、頼みが通る順：守り（入口）→ モデル → ハーネス → 人。道具を動かす事は、ハーネスの表の横の札で言う（図の物は 4 個まで。検査 70）
      // 結論：3 つが役目を 1 つずつ演じる。表に印が付く → 棒が下りて止まる → 人が「よし」を上げる。理由（モデルだけ）では、どれも無い所へ戻る
      const n = t < B(1) ? Math.max(0, Math.min(3, 1 + Math.floor((t - B(0)) / 120))) : t < B(2) + 500 ? 0 : t < B(2) + 950 ? 1 : t < B(5) ? 2 : 3; // 1 つずつ印が付く。返金の場面は、別の客の受付が 3 つとも済んだ所から始める
      // 登録：道具箱が 1 回動く → 赤い × と「3 回とも失敗」 → 人へ知らせる紙。1 回ずつ見せると、札が速く替わって読めない（B-13）
      const failed = t >= B(3) + 450 && t < B(5), told = P(t, B(3) + 850, 350);
      const HX = 415, TX = 742, PX = 762, IN = [98, 296]; // IN：守りの手前。止められた紙はここに残る
      let s = link(g, h, 98, 56) + link(h, b, 56, 98) + link(b, pe, 98, 76) + scene(t, { noName: ['board', 'gate', 'person', 'head', 'files', 'tools'], join: { head: tagS(HX, 440, 'モデル：答えを出す', { op: nameIn(), dot: C.orange, size: 17 }) }, shift: { head: [0, -hop(t, B(1), 14)] }, of: { files: { swap: 1 }, head: { lit: t >= B(1) && t < B(2) }, board: { n, x: failed }, gate: { open: t < B(1) ? 1 - P(t, B(0) + 420, 250) : .16 * hump(t, B(4) + 620, 300) }, person: { yes: t < B(2) ? P(t, B(0) + 760, 250) * (1 - P(t, B(1), 200)) : P(t, B(5) + 1000, 250) } } });
      s += tagS(b.x, 440, 'ハーネス：回す', { op: nameIn(), dot: C.gray, size: 17, term: 'harness' }) + tagS(g.x, 440, '守り：止める', { op: nameIn(), dot: C.gray, size: 17, term: 'guard' }) + tagS(pe.x, 440, '人：決める', { op: nameIn(), dot: C.teal, size: 17, term: 'person' });
      // 理由：モデルの頭は「受け付けました」と書くだけで、登録はされない
      if (t >= B(1) + 300 && t < B(2)) s += carry([HX, lerp(316, 284, P(t, B(1) + 300, 400))], '「受け付けました」', C.red) + (t >= B(1) + 800 ? tagS(HX, 312, '画面に登録が無い', { dot: C.red, size: 17, term: 'mark', op: P(t, B(1) + 800, 200) }) : '');
      // ハーネスがモデルの頼みを受け取り、道具を動かす。道具で調べる・登録はハーネスの横、見るはモデルの上に出す
      if (t >= B(2) && t < B(2) + 450) s += carry(arc([HX, 316], [b.x, 326], 60, P(t, B(2), 450)), '返品の受付', C.orange);
      if (t >= B(1) && t < B(2)) s += say([b.x, 224], 'はじめから：印なし', C.gray); // 結論で演じた印と「よし」を、ここで戻す
      if (t >= B(2) + 1250 && t < B(3)) s += carry([TX, 300], '道具', C.yellow, P(t, B(2) + 1250, 150), 'tools') + say([TX, 206], '次は、受付を登録', C.orange, P(t, B(2) + 1250, 150)); // 表の印が 1 つずつ進み、次の行の道具が出る
      if (t >= B(3) && t < B(3) + 850) s += carry([TX, 300 - 18 * hump(t, B(3), 350)], '道具', C.yellow, 1, 'tools') + (failed ? say([TX, 206], '3 回とも失敗', C.red) : ''); // 名前は真下、結果は真上（B-5）
      if (t >= B(3) + 850 && t < B(4)) s += carry([lerp(715, PX, told), 284], '3 回とも失敗した', C.red); // ハーネスが、人へ知らせる
      // 守り：頼みの紙は門に当たって、手前へ戻される。モデルには届かない
      if (t >= B(4)) { const go = P(t, B(4), 650), bk = P(t, B(4) + 650, 300), hit = [142, 318]; s += carry([lerp(lerp(IN[0], hit[0], go), IN[0], bk), lerp(lerp(OUT[1], hit[1], go), IN[1], bk)], 'ほかの客の住所は？', C.red) + (t >= B(4) + 950 ? tagS(g.x + 26, 224, '通さない', { dot: C.gray, size: 17, op: P(t, B(4) + 950, 150), term: 'guard' }) : ''); }
      if (t >= B(5) && t < B(6)) s += say([b.x, 224], '別の客：受付ずみ', C.green);
      if (t >= B(5) + 500) { const ok = t >= B(5) + 1250; s += carry([lerp(715, PX, P(t, B(5) + 500, 350)), 284], ok ? '返金は「よし」' : '返金してよい？', ok ? C.teal : C.orange); }
      s += concl(t, B(6), 'ハーネスは回し、守りは止め、人は決める', 'この 3 つが、AI を仕事で使える形にする', 420, 'モデルを選ぶ時に、この 3 つも先に決める');
      s += reason(t, 'モデルは答えを出すだけで、動かす・止める・責任を持つ事ができないから', 'モデルだけだと、「受け付けました」と書いても登録は無い。危ない頼みを、止める物も無い');
      s += note(408, 460, 280, '具体例　道具につないで回す', ['注文の日を調べる →', '30 日以内か見る → 登録', '3 回失敗したら、人へ'].slice(0, t < B(3) + 1550 ? 2 : 3), C.gray, t < B(3) + 1550 ? ap(t, B(2) + 1420, 350) : (ap(t, B(3) + 1550), 1));
      s += note(108, 460, 280, '具体例　入口で止める', ['ほかの客の住所を聞く', '頼みを、モデルに渡さない'], C.gray, ap(t, B(4) + 1200, 400));
      s += note(708, 460, 280, '具体例　返金を決める', ['お金が動く所は、', '人が見てから進める'], C.teal, ap(t, B(5) + 1300, 400));
      return s; }) };

  // 4：生成 AI と予測の AI
  const S_KIND = { kind: 'inside', short: '作ると当てる', title: '生成 AI と予測の AI：新しく作るか、当てるか', cam: CAM, dur: B(6) + 1500,
    aim: '生成 AI は新しい文や絵を作り、予測の AI は数や種類を当てる',
    layout: { gen: [168, Y3, .92], files: [500, Y3, .92], chart: [832, Y3, .92] },
    metrics: { part: 'モデルの種類', job: '返事の下書きと、件数' },
    now: [[0, '結論：生成 AI は作り、予測の AI は当てる', '生成 AI は、新しい文や絵を作る AI です。予測の AI は、数や種類を当てる AI です。どちらもモデルの種類です。'],
      [B(1), '理由：作った文は、読んで確かめるから', '2 つを分けるのは、確かめ方が違うからです。生成 AI は、知らない事も、それらしく作って書くことがあるので、人が読んで確かめます。'],
      [B(2), '理由：当てた数は、比べて確かめるから', `当てた数は、後で分かる本当の数と比べられます。返品を ${CALC.next} 件と当てて、本当は ${CALC.real} 件なら、外れは ${CALC.next - CALC.real} 件です。`],
      [B(3), '具体例：生成 AI に、返品の決まりを渡す', '店員が送る返事の、下書きが欲しい時です。文を作る仕事なので、生成 AI を選び、返品の決まりを渡します。'],
      [B(4), '具体例：生成 AI が、返事の下書きを書く', '返事の下書きを、1 行ずつ新しく書きました。送るのは店員です。店員が読んでから、客へ送ります。'],
      [B(5), '具体例：予測の AI が、来月の件数を当てる', `欲しいのが数なら、予測の AI です。返品は 3 か月で ${CALC.past.join('・')} 件と増えました。同じ増え方なら、来月は ${CALC.next} 件です。`],
      [B(6), '結論：だから、分けて選び、確かめる', '生成 AI は新しく作り、予測の AI は当てます。だから、欲しい物で選び、確かめ方も先に決めます。']],
    paras: [p('<b>結論：</b><b>生成 AI</b> は、文・絵・プログラムなどを新しく作る AI です。<b>予測の AI</b> は、来月の件数や、迷惑メールかどうかのように、数や種類を当てる AI です。', 0),
      p('<b>理由：</b>2 つを分けて考えるのは、出す物が違うと、確かめ方が変わるからです。文は言い方が何通りもあります。生成 AI は、知らない事も、それらしく作って書くことがあります。だから、中身が正しいかを読んで確かめます。数や種類は、本当の答えと比べて、どれだけ当たったかを数えられます。', B(1)),
      p(`<b>具体例：</b>生成 AI は、返品の決まりを読んで、店員が送る返事の下書きを書きます。店員が読んでから、客へ送ります。ステップ 1 の返品係の AI のように、自動で返す時は、1 通ずつは読めません。答えの分かっている問いで先に試し、始めた後も、時々人が読みます。返金のような大事な所は、いつも人が決めます。予測の AI は、毎月の件数を使います。${CALC.past.join('・')} 件という増え方から、来月を ${CALC.next} 件と当てます。`, B(3)),
      p('<b>結論：</b>だから、欲しい物で選びます。来月の人手を決めたいだけなら、文を作る AI は要りません。どちらも外れることがあるので、確かめ方を先に決めます。1 つの仕事に、両方を使ってもかまいません。', B(6))],
    callout: ['似た言葉との区別', '「いまの AI は、全部が生成 AI」ではありません。売れる数を当てる、不良品を見分けるなど、予測の AI も今の仕事で使われています。'],
    changes: [['+', '生成 AI と予測の AI の違いと、選び方']],
    draw: fixed((t) => { const g = at('gen'), f = at('files'), ch = at('chart'); if (!g || !f || !ch) return scene(t);
      const n = t < B(4) ? (t < B(3) ? Math.max(0, Math.min(3, Math.floor((t - 900) / 150))) : 0) : Math.min(3, 1 + Math.floor((t - B(4)) / 300)); // 書く前は白紙にして、1 行ずつ書く
      const k = t < B(5) ? P(t, B(0) + 500, 500) : P(t, B(5) + 1150, 300); // 件数の紙が届いてから過去の棒が立ち、その後で来月の棒を伸ばす
      let s = link(g, f, 116, 96) + link(f, ch, 96, 110) + scene(t, { noName: ['gen', 'files', 'chart', 'board', 'gate', 'person', 'head'], of: { board: { n: 3 }, person: { yes: 1 }, gen: { n, read: t >= B(1) && t < B(2) ? P(t, B(1), 900) : 0, lit: (t < B(1) && n < 3) || (t >= B(3) + 1250 && t < B(5)) }, chart: { k, past: t < B(5) ? 1 : P(t, B(5) + 1000, 150), real: t >= B(2) && t < B(5) ? P(t, B(2), 800) : 0, lit: (t >= B(0) + 450 && t < B(1)) || t >= B(5) } } });
      s += tagS(g.x, 440, '生成 AI：作る', { op: nameIn(), dot: C.orange, size: 17, term: 'genai' }) + tagS(f.x, 440, '返品の資料：読む物', { op: nameIn(), dot: C.blue, size: 17, term: 'data' }) + tagS(ch.x, 440, '予測の AI：当てる', { op: nameIn(), dot: C.orange, size: 17, term: 'predict' });
      if (t >= B(1) && t < B(2)) s += say([g.x + 52, 228], '人が読んで確かめる', C.teal, P(t, B(1) + 900, 200)); // 理由 1：黄色い帯が、書いた文を上から読んでいく
      if (t >= B(2) && t < B(3)) s += say([ch.x, 228], `当てた ${CALC.next} 件　本当は ${CALC.real} 件`, C.gray, P(t, B(2) + 850, 200)); // 理由 2：本当の数の灰色の棒が、当てた棒の横に立つ
      if (t >= B(3) && t < B(3) + 500) s += say([g.x, 228], 'はじめから：白紙', C.gray); // 戻すのは、これから使う方だけ。札を読ませてから、紙を動かす
      if (t >= B(5) && t < B(5) + 500) s += say([ch.x, 228], 'はじめから：まだ空', C.gray);
      s += send(t, B(3) + 500, 750, [f.x - 60, 296], [g.x + 40, 296], '返品の決まり', C.blue, 20) + send(t, B(5) + 500, 480, [f.x + 60, 296], [ch.x - 90, 306], '毎月の件数', C.blue, 20);
      if (t >= B(4) + 950) s += say([g.x, 228], '返事の下書き', C.green, P(t, B(4) + 950, 150));
      if (t >= B(5) + 1450) s += say([ch.x, 228], `来月：${CALC.next} 件`, C.green, P(t, B(5) + 1450, 100));
      s += concl(t, B(6), '生成 AI は新しく作り、予測の AI は当てる', '作る：文・絵　／　当てる：数・種類', 420, '欲しい物で選び、確かめ方も先に決める');
      s += note(20, 122, 960, '理由　2 つを分けるのは、出す物で確かめ方が変わるから', [t < B(2) + 1100 ? '作った文は、それらしい誤りもあるので、人が読んで確かめる' : '作った文は、それらしい誤りもあるので、人が読んで確かめる。当てた数は、後で本当の数と比べる'], C.teal, t < B(2) + 1100 ? ap(t, B(1) + 1100, 400) : (ap(t, B(2) + 1100), 1));
      s += note(352, 460, 296, '具体例　もとの資料', ['返事には、返品の決まり', '件数には、毎月の件数'].slice(0, t < B(5) + 1000 ? 1 : 2), C.blue, t < B(5) + 1000 ? ap(t, B(3) + 1300, 350) : 1);
      s += note(20, 460, 296, '具体例　返事を書く', ['返事の下書きを書く', '店員が読んでから送る'], C.orange, ap(t, B(4) + 1150, 400));
      s += note(684, 460, 296, '具体例　来月を当てる', [`${CALC.past.join(' → ')} 件`, `同じ増え方なら ${CALC.next} 件`], C.green, ap(t, B(5) + 1500, 250));
      return s; }) };

  // 5：AI エージェントの位置
  const S_AGENT = { kind: 'inside', short: 'エージェント', title: 'AI エージェントの位置：モデルが道具を選び、続ける輪', cam: CAM, dur: B(6) + 1900,
    aim: 'AI エージェントは、モデルが道具を自分で選び、目標まで続ける組み方',
    layout: { head: [168, Y3, .92], board: [500, Y3, .92], tools: [832, Y3, .92] },
    metrics: { part: 'モデルと道具', job: '客の用を最後まで進める' },
    now: [[0, '結論：道具を自分で選び、続ける AI', 'AI エージェントは、目標に向けて、モデルが次の一手と道具を自分で選び、続ける AI です。7 つ目の部品ではありません。'],
      [B(1), '理由：手順を書き切れない仕事があるから', '「きつい」「色が違う」と、わけは客ごとに違い、順番を書き切れません。だから、次の一手はモデルが選びます。回すのは同じハーネスです。'],
      [B(2), '具体例：モデルが、まず「調べる」を選ぶ', '「色が違うので、交換したい」と頼まれました。答えるだけの AI なら、文を返して終わりです。エージェントは、注文を調べることを選びます。'],
      [B(3), '具体例：道具から、結果が戻る', '道具が注文を調べ、「黒の注文に、茶色を送った」と返しました。これで 1 周です。モデルは、この結果を見ます。'],
      [B(4), '具体例：結果を見て、次を選ぶ', '店の送り間違いです。だから、モデルは「交換を受け付ける」を選びます。わけが「きつい」なら、大きい靴を探すなど、道が変わります。'],
      [B(5), '具体例：用が済んだら、ハーネスが止める', '「交換を受け付けた」と戻りました。用が済んだので、ハーネスが輪を止めます。用が済まない時も、決めた回数で止めます。'],
      [B(6), '結論：だから、位置はモデルと道具の輪', 'AI エージェントの位置は、ハーネスが回す、モデルと道具の輪です。手順が決まった仕事なら、決めた通りに動かす方が確かです。']],
    paras: [p('<b>結論：</b><b>AI エージェント</b>とは、目標に向けて、モデルが次の一手と使う道具を自分で選び、終わるまで続ける AI です。前の回の「感じ取り、判断し、行動する物」を、いまの部品で作った形です。', 0),
      p('<b>理由：</b>先に手順を書き切れない仕事があるからです。返品のわけは客の言葉で届き、「色が違う」「きつい」「届いたら傷があった」と、何通りもあります。結果を見て次を選べると、違いに合わせて進められます。前の「まわりの 3 つ」では、順番を先に決めてありました。エージェントは、次の一手をモデルに選ばせる形です。どちらも、回して止めるのはハーネスです。モデルが選ぶのは、次の一手だけです。返金のような大事な所を、責任を持って決めるのは、エージェントでも人です。', B(1)),
      p('<b>具体例：</b>答えるだけの AI は、文を 1 回返して終わります。エージェントは「色が違う」と聞くと、注文を調べます。黒の注文に茶色を送ったと分かると、交換を受け付けます。わけが「きつい」なら、大きい靴があるかを調べます。わけと結果を見て、道を選びます。', B(2)),
      p('<b>結論：</b>だから、全体図での位置は、ハーネスが回す「モデルと道具の輪」です。国の手引き「AI 事業者ガイドライン」（会社が自分で守る物。第 1.2 版。2026 年 3 月）は、まわりの様子を感じ取り、目標に向けて自分で進む AI システム、という意味で定めています。手順が決まった仕事なら、決めた通りに動かす方が確かです。毎回同じ順で進むので、どこで間違えたかを確かめやすいからです。', B(6))],
    callout: ['似た言葉との区別', '「30 日を過ぎたら断る」のように、分かれ道を人が先に書いておく形は、この回で言う AI エージェントに入れません。次の一手を、モデルがその場で選ぶ物だけを指します。前の回の広い意味（感じ取り、判断し、行動する物）では、どちらもエージェントと呼ぶことがあります。'],
    changes: [['+', 'AI エージェントの位置と、手順が決まった形との違い']],
    draw: fixed((t) => { const b = at('board'), h = at('head'), k = at('tools'); if (!b || !h || !k) return scene(t);
      const A = [h.x + 60, 284], Z = [k.x - 60, 284], M = [668, 284], R = [334, 284]; // ハーネスは真ん中。行きの紙も帰りの紙も、ハーネスを通る。M：道具の手前、R：モデルの手前
      const back = (a, w, c, till) => (t < a + 350 || t >= till ? '' : carry(arc(Z, R, 40, P(t, a + 350, 550)), w, c)); // 道具が働き終わってから、道具から返る紙。モデルの横に、次の動きまで残る
      const upA = (i) => arc([h.x + 82, 292], [k.x - 84, 292], 70, i), dnA = (i) => [lerp(k.x - 92, h.x + 92, i), 362 + 46 * Math.sin(i * Math.PI)];
      const ring = (op) => line(Array.from({ length: 21 }, (_, i) => upA(i / 20)), { c: C.orange, w: 3, op }) + line(Array.from({ length: 21 }, (_, i) => dnA(i / 20)), { c: C.orange, w: 3, op });
      const spin = (a) => { const g = P(t, a, 1100); return t < a || g >= 1 ? '' : carry(g < .5 ? upA(g * 2) : dnA(g * 2 - 1), g < .5 ? '頼み' : '結果', g < .5 ? C.orange : C.green); }; // 紙が輪を 1 周する：行きは頼み、帰りは結果
      const rk = t < B(1) ? P(t, B(0), 200) : P(t, B(6), 200);
      const n = t < B(3) + 620 || t >= B(6) ? 0 : t < B(5) + 620 ? 1 : t < B(5) + 1250 ? 2 : 3; // 印と行は、紙がハーネスを通る時に付く。モデルの札は、その後に替わる
      // 表の行は、進むたびに 1 つ増える（何周するかは、先に決めていない）
      const rows = t >= B(6) ? ['次の用'] : t < B(2) + 880 ? ['次は？'] : t < B(3) + 620 ? ['1 周目'] : t < B(4) + 660 ? ['1 周目', '次は？'] : t < B(5) + 1250 ? ['1 周目', '2 周目'] : ['1 周目', '2 周目', '止める'];
      let s = link(h, b, 84, 94) + link(b, k, 94, 90) + scene(t, { noName: ['board', 'head', 'tools', 'gen', 'files', 'chart'], of: { gen: { n: 3 }, chart: { k: 1, lit: true }, board: { n, rows }, head: { lit: t >= B(2) && t < B(5) + 950 }, tools: { up: 36 * hump(t, B(3), 350) + 36 * hump(t, B(5), 350) } } });
      if (rk > .01) s += ring(rk) + spin(B(0) + 50) + spin(B(6) + 200);
      s += tagS(b.x, 440, 'ハーネス：輪を回す', { op: nameIn(), dot: C.gray, size: 17, term: 'harness' }) + tagS(h.x, 440, 'モデル：次を選ぶ', { op: nameIn(), dot: C.orange, size: 17, term: 'model' }) + tagS(k.x, 440, '道具：手を動かす', { op: nameIn(), dot: C.yellow, size: 17, term: 'tool' });
      const come = (a, d, w, from = OUT) => send(t, a, d, from, [h.x, 284], w, C.blue, 0); // 客の頼みは、左の外から来る
      if (t >= B(1) && t < B(2)) s += t < B(1) + 550 ? come(B(1), 550, 'きつい') : carry([OUT[0], lerp(258, 288, P(t, B(1) + 600, 500))], '色が違う', C.blue);
      s += come(B(2), 500, '色が違う', [OUT[0], 288]);
      // モデルの札：選ぶ → 結果を見る → 選ぶ → 用は済んだ。道具から紙が戻ったら替わる
      if (t >= B(2) + 550 && t < B(6)) s += t < B(3) + 950 ? say([h.x, 228], '次は「調べる」', C.orange, P(t, B(2) + 550, 100)) : t < B(4) ? say([h.x, 228], '結果を見る', C.orange) : t < B(5) + 950 ? say([h.x, 228], '次は「交換を受け付ける」', C.orange) : say([h.x, 228], '用は済んだ', C.green);
      if (t >= B(2) + 650 && t < B(3)) s += carry(arc(A, M, 10, P(t, B(2) + 650, 450)), '調べて', C.orange);
      if (t >= B(4) + 300 && t < B(5)) s += carry(arc(A, M, 10, P(t, B(4) + 300, 700)), '交換を登録', C.orange);
      s += back(B(3), '黒の注文に茶色', C.green, B(4) + 300) + back(B(5), '交換：受付ずみ', C.green, B(6));
      s += concl(t, B(6) + 1300, 'AI エージェント ＝ モデルが道具を選び、目標まで続ける AI', '位置は、モデルと道具の輪', 420, '手順が決まった仕事は、決めた通りに動かす方が確か');
      s += reason(t, '先に手順を書き切れない仕事があるから', '返品のわけは客の言葉で届き、何通りもある。わけと結果を見て、次を選ぶ形が要る');
      s += note(20, 460, 296, '具体例　自分で選ぶ', t < B(4) + 1200 ? ['1 周目：注文を調べる'] : ['1 周目：注文を調べる', '2 周目：交換を受け付ける'], C.orange, t < B(4) + 1200 ? ap(t, B(2) + 1200, 400) : (ap(t, B(4) + 1200), 1));
      s += note(684, 460, 296, '具体例　結果が戻る', ['黒の注文に、茶色を送った', '→ モデルが次を選ぶ'], C.green, ap(t, B(3) + 1100, 400));
      s += note(352, 460, 296, '具体例　終わりまで回す', ['用が済んだら、止める', '済まない時も、回数で止める'], C.gray, ap(t, B(5) + 1300, 400));
      return s; }) };

  // 6：使う側と作る側の役割
  const S_ROLE = { kind: 'inside', short: '3 つの立場', title: '使う側と作る側の役割：持ち場が違う', cam: CAM, dur: B(5) + 1500,
    aim: '作る側は AI を作って届け、使う側は仕事で正しく使う',
    layout: { dev: [168, 360, .88], prov: [500, 360, .88], user: [832, 360, .88] },
    metrics: { part: '会社の立場', job: '作る・届ける・使う' },
    now: [[0, '結論：作る側は届け、使う側は正しく使う', '作る側は AI を作って届け、使う側は正しく使います。6 つの部品とは別の、会社の分け方で、国の手引き「AI 事業者ガイドライン」が元です。'],
      [B(1), '理由：決めないと、だれも直さないから', '答えがおかしい時、持ち場が決まっていないと、だれも動かず、直るのが遅れます。だから、先に分けておきます。'],
      [B(2), '具体例：AI 開発者は、モデルを作る', 'AI 開発者は、データを集めてモデルに学ばせ、AI の仕組みを作る会社です。'],
      [B(3), '具体例：AI 提供者は、サービスにして届ける', 'AI 提供者は、モデルを受け取り、返品係のようなサービスに組み込んで届け、動き続けるように支える会社です。'],
      [B(4), '具体例：AI 利用者は、仕事で使う', 'AI 利用者は、返品係で客に答えるように、仕事で AI を使う会社です。使い方を守り、おかしい時は提供者に知らせます。'],
      [B(5), '結論：だから、自分の会社の立場を先に言う', '作る側は作って届け、使う側は正しく使います。だから、うちの会社の立場を先に言います。2 つ以上を兼ねることもあります。']],
    paras: [p('<b>結論：</b>国の「AI 事業者ガイドライン」（第 1.2 版。2026 年 3 月 31 日）は、会社を <b>AI 開発者</b>・<b>AI 提供者</b>・<b>AI 利用者</b>の 3 つに分けます。6 つの部品の「人」の内訳ではなく、会社の持ち場の分け方です。この回では、前の 2 つを「作る側」、AI 利用者を「使う側」と呼びます。この呼び方は、ガイドラインには無い、この教材の言い方です。', 0),
      p('<b>理由：</b>持ち場を決めておかないと、困った時にだれも動かず、直るのが遅れるからです。分けておけば、モデルの誤りなら開発者、つなぎ方の誤りなら提供者、使い方の誤りなら利用者が動きます。', B(1)),
      p('<b>具体例：</b>モデルを作る会社が開発者です。それを返品係のサービスにして、店に届ける会社が提供者です。返品係を仕事で使う靴の店が、利用者です。', B(2)),
      p('<b>結論：</b>だから、相談を受けたら、自分の会社の立場を先に言います。店が、できているモデルを使って返品係を組み立て、自分で使うなら、提供者と利用者を兼ねます。モデルから自分で作るなら、開発者も兼ねます。', B(5))],
    callout: ['似た言葉との区別', '「作る側・使う側」は、この教材の言い方です。国の AI 事業者ガイドライン（第 1.2 版。2026 年 3 月）が分けるのは、開発者・提供者・利用者の 3 つです。法律ではなく、会社が自分で守る手引きです。質問する客は、利用者に数えません。'],
    changes: [['+', 'AI 開発者・AI 提供者・AI 利用者の持ち場']],
    draw: fixed((t) => { const d = at('dev'), v = at('prov'), u = at('user'); if (!d || !v || !u) return scene(t);
      const made = t < B(2); // 結論：作って届ける所までを短く通す。理由は、届いた返品係の答えがおかしい、の話。具体例の前に「はじめから」へ戻す
      let s = link(d, v, 112, 112) + link(v, u, 112, 112) + scene(t, { noName: ['board', 'head', 'tools'], of: { board: { rows: ['次は？'] }, dev: { lit: made ? t >= 950 : t >= B(2) + 850, c: (made ? t < 950 : t < B(2) + 850) ? C.gray : C.orange }, prov: { lit: true, empty: made ? t < 1400 : t < B(3) + 600 }, user: { lit: true, none: made ? t < 1900 : t < B(3) + 1250 } } });
      s += tagS(d.x, 440, '作る側：AI 開発者', { op: nameIn(), dot: C.teal, size: 17, term: 'dev' }) + tagS(v.x, 440, '作る側：AI 提供者', { op: nameIn(), dot: C.teal, size: 17, term: 'prov' }) + tagS(u.x, 440, '使う側：AI 利用者', { op: nameIn(), dot: C.teal, size: 17, term: 'user' });
      s += send(t, 1000, 400, [d.x + 60, 284], [v.x + 42, 306], 'モデル', C.orange, 0, 'head') + send(t, 1500, 400, [v.x + 60, 284], [u.x + 42, 306], '返品係', C.green, 0, 'desk');
      if (t >= B(1) && t < B(2)) { const k = P(t, B(1), 1000); s += carry([lerp(760, 334, k), 284], k < 1 ? '答えがおかしい' : 'だれが直す？', C.red); }
      // 初めは、開発者は学ぶ前の灰色の頭、提供者はモデルの無い受付の台、利用者は人だけ。届いた時に、物が現れる
      // 開発者：見本のデータが頭に入り、灰色の頭が、学んだモデル（橙）になる
      if (t >= B(2) && t < B(2) + 350) s += say([v.x, 238], 'はじめから：作る前', C.gray);
      s += send(t, B(2) + 350, 500, OUT, [d.x + 42, 306], '学ばせるデータ', C.blue, 0);
      // 提供者：モデルが提供者の台に入り（組み込む）、返品係になって、利用者の台へ届く
      s += send(t, B(3), 600, [d.x + 60, 284], [v.x + 42, 306], 'モデル', C.orange, 0, 'head') + send(t, B(3) + 700, 550, [v.x + 60, 284], [u.x + 42, 306], '返品係', C.green, 0, 'desk');
      // 利用者：店が、届いた返品係を使って、客に答えを返す（紙は返品係の画面から出て、右の外の客へ向かう）
      s += send(t, B(4), 1000, [u.x + 44, 318], [926, 262], '30 日以内なら可', C.green, 0);
      s += concl(t, B(5), '作る側は作って届け、使う側は仕事で正しく使う', '作る側：開発者・提供者　／　使う側：利用者', 450, '1 つの会社が、2 つ以上を兼ねることもある');
      s += reason(t, '持ち場を決めないと、だれも直さず、直るのが遅れるから', '答えがおかしい時に、だれも動かない。だから、先に分けておく');
      s += note(20, 460, 296, '具体例　AI 開発者', ['データを集めて学ばせ、', 'モデルを作る会社'], C.teal, ap(t, B(2) + 1200, 400));
      s += note(352, 460, 296, '具体例　AI 提供者', ['サービスに組み込んで届け、', '動き続けるように支える'], C.teal, ap(t, B(3) + 1300, 400));
      s += note(684, 460, 296, '具体例　AI 利用者', ['仕事で使う、靴の店', '使い方を守り、変なら知らせる'], C.teal, ap(t, B(4) + 1200, 400));
      return s; }) };

  // 7：変わりやすい所と変わらない所
  const S_CHANGE = { kind: 'cost', short: '変わる・残る', title: '変わりやすい所と変わらない所：替える物と、残す物', cam: CAM, dur: B(6) + 1500,
    aim: 'モデルやガイドラインの版は変わりやすい。仕事の目的と、人の責任は変わらない',
    layout: { head: [140, Y3, .9], files: [380, Y3, .9], guide: [620, Y3, .95], person: [860, Y3, .98] },
    metrics: { part: '替える・残す', job: '長く使い続ける' },
    now: [[0, '結論：版は変わる。目的と責任は変わらない', 'モデルやガイドラインの版は変わり、目的と責任は変わりません。資料と、確かめる問い（正しい答えが分かっている問い）は残します。'],
      [B(1), '理由：技術は変わるが、客の用と売り手は同じだから', '新しいモデルが出ると、料金もできる事も変わります。でも、客の用は同じです。靴を売るのも店なので、責任も店にあります。'],
      [B(2), '具体例：替える前に、同じ問いで比べる', '確かめる問いとは、「返品できる？」のように、正しい答えが分かっている問いです。今のモデルと新しいモデルに出し、比べます。'],
      [B(3), '具体例：比べてから、モデルを入れ替える', '新しいモデルも正しく答え、料金も下がるので、入れ替えます。資料と確かめる問いは残して、次に替える時も使います。'],
      [B(4), '具体例：国のガイドラインにも、版がある', '国の AI 事業者ガイドラインも、2024 年の 1.0 版から、2026 年の 1.2 版へ変わりました。版は、直すたびに付く番号です。'],
      [B(5), '具体例：客の用と、責任は変わらない', '客は前と同じように「返品できる？」と聞きます。新しいモデルが資料を読んで答えても、責任を持つのは店の人のままです。'],
      [B(6), '結論：だから、替えられる形にしておく', 'モデルやガイドラインの版は変わり、目的と責任は変わりません。だから、資料と問いをモデルの外に置き、モデルを替えられる形で組みます。']],
    paras: [p('<b>結論：</b><b>変わりやすい所</b>は、モデルの種類・料金・国の AI 事業者ガイドラインの版です。<b>変わらない所</b>は、仕事の目的と、人が責任を持つことです。', 0),
      p('<b>理由：</b>技術は次々に新しくなるからです。今日の一番よいモデルが、来年も一番とは限りません。一方で、客が知りたいのは「返品できるか」で、どのモデルでも同じです。客に靴を売り、お金を受け取るのも、モデルではなく店です。だから、間違えた時に責任を負うのも店のままで、目的と責任は変わりません。', B(1)),
      p('<b>具体例：</b>新しいモデルに替える前に、確かめる問い（「返品できる？」に正しく答えるか）を両方に出して、答えを比べます。正しく答えて、料金が下がるなど替えるわけがあれば、入れ替えます。店の資料と問いは、次に替える時も使えます。国の AI 事業者ガイドラインも、2024 年 4 月の 1.0 版から、2026 年 3 月の 1.2 版へ変わりました。', B(2)),
      p('<b>結論：</b>だから、モデルは替えられる形で組み、目的・資料・確かめる問いを会社に残します。話す時は、いつの時点の事かを添えます。', B(6))],
    callout: ['似た言葉との区別', '「残す」は、手入れが要らないという意味ではありません。資料の中身は、店の決まりが変われば直します。残すのは、資料を自分で持つという形です。'],
    changes: [['+', '替える物と、会社に残す物の見分け方']],
    draw: fixed((t) => { const h = at('head'), g = at('guide'), f = at('files'), pe = at('person'); if (!h || !g || !f || !pe) return scene(t);
      const nw = t >= B(3), ow = P(t, B(3), 600), sw = P(t, B(3) + 650, 600), side = [260, 346, .4]; // 具体例 2：比べ終わってから、前のモデルが横へどき、その後で新しいモデルが台に載る（動く物は 1 つずつ）
      let s = link(h, f, 88, 88) + link(f, g, 88, 80) + link(g, pe, 80, 76);
      const jump = [-30 * hump(t, B(0) + 100, 500), -hop(t, B(4) + 100, 34)]; // 結論で動くのは、替わるモデルだけ。ガイドラインの版は、動き 5 で見せる
      const body = scene(t, { noName: ['head', 'files', 'guide', 'person'], shift: { head: [0, jump[0]], guide: [0, jump[1]] }, of: { dev: { lit: true }, prov: { lit: true }, user: { lit: true }, head: { c: nw || (t >= B(0) + 350 && t < B(1)) ? C.purple : C.orange }, files: { up: 40 * hump(t, B(2), 300) + 40 * hump(t, B(5) + 450, 300) }, guide: { ver: t >= B(4) + 400 ? '1.2' : '1.0' }, person: { yes: P(t, B(5) + 1000, 200) } } });
      s += nw && sw < 1 ? body.replace(/<g data-term="model" style="cursor:help;opacity:[\d.]+">/, '<g data-term="model" style="opacity:0">') : body; // 入れ替わる間は、台の上の 1 つを隠して、動く 2 つを描く
      const model = (x, y, z, c, name = '') => `<g data-term="model" style="cursor:help">${drawHead({ x, y, s: z, id: '' }, { bare: true, lit: z < .5, c })}${name}</g>`; // name：物と 1 つの組にする札
      if (nw) { const o = arc([h.x, h.y], side, -60, ow), v = arc([256, 278], [h.x, h.y], -50, sw); s += (sw < 1 ? padR(h.x, h.y, 150 * h.s, 130 * h.s, C.gray, { f: 7, r: 26 * h.s }) : '') + model(o[0], o[1], lerp(h.s, side[2], ow), C.orange, ow >= 1 ? say([260, 364], '前のモデル', C.orange, 1, '') : '') + (sw <= 0 ? carry([256, 300], '新しいモデル', C.purple, 1, 'newhead') : sw < 1 ? model(v[0], v[1], lerp(.4, h.s, sw), C.purple) : ''); }
      const st = (x, w, c) => (t < B(2) && !(x === h.x && t >= B(1) && t < B(1) + 550) ? say([x, 209], w, c, P(t, B(0) + 650, 200), '') : ''); // 物の状態なので、モデルが替わり終わってから出す（B-14）。「変わる」「残す」は、下の物の事なので、名前と 1 つの組にする
      const nm = (x, w, c, term, mark) => `<g data-term="${term}" style="cursor:help">${tagS(x, 440, w, { op: nameIn(), dot: c, size: 17 })}${mark}</g>`;
      s += nm(h.x, sw >= 1 ? '新しいモデル' : 'モデル', sw >= 1 ? C.purple : C.orange, 'model', st(h.x, '変わる', C.purple)) + nm(f.x, '資料と確かめる問い', C.blue, 'data', st(f.x, '残す', C.blue)) + nm(g.x, 'ガイドライン', C.gray, 'guide', st(g.x, '変わる', C.purple)) + nm(pe.x, '店の人：目的と責任', C.teal, 'person', st(pe.x, '変わらない', C.teal));
      // 理由：結論で替えて見せたモデルを戻してから、新しいモデルが出て来る
      if (t >= B(1) && t < B(1) + 550) s += say([h.x + 24, 209], 'はじめから：前のモデル', C.gray);
      if (t >= B(1) + 550 && t < B(2)) s += carry([256, lerp(258, 300, P(t, B(1) + 550, 500))], '新しく出た', C.purple, P(t, B(1) + 550, 200), 'head');
      // 客の用は、いつも同じ：左の外から来た頼みに、新しいモデルが答え、その後に、店の人が責任の札を上げる
      s += send(t, B(5), 450, OUT, [h.x, 266], '返品できる？', C.blue, 0); if (t >= B(5) + 780 && t < B(6)) s += say([h.x, 228], '「30 日以内なら可」', C.green, P(t, B(5) + 780, 150)); // 資料を読んでから答える
      // 替える前に：同じ問いの紙が、今のモデルと、横で待つ新しいモデルを順に通る
      if (t >= B(2) && t < B(3)) { const k = P(t, B(2) + 150, 950); s += carry([256, 300], '新しいモデル', C.purple, 1, 'newhead') + (k >= 1 ? say([256, 206], '新：正しい', C.green) : '') + (k >= .5 ? say([h.x - 10, 228], '今：正しい', C.green) : '') + (k < 1 ? carry(k < .5 ? arc([f.x, 356], [h.x + 20, 356], 70, k * 2) : arc([h.x + 20, 356], [272, 300], 50, k * 2 - 1), '返品できる？', C.blue) : ''); }
      s += concl(t, B(6), 'モデルとガイドラインの版は変わる。目的と責任は変わらない', '替える物と、残す物を分ける', 420, 'モデルは、替えられる形で組む', C.red);
      s += reason(t, '技術は次々に新しくなるが、客の用と売り手は同じだから', 'モデルの料金もできる事も変わる。でも、靴を売ってお金を受け取るのは店。だから、責任も店のまま');
      s += note(24, 460, 232, '具体例　モデル', ['比べて正しく、安いので', '新しい物に入れ替える'], C.purple, ap(t, B(3) + 1250, 400));
      s += note(264, 460, 232, '具体例　確かめる問い', ['替える前に、同じ問いを', '両方に出して比べる'], C.blue, ap(t, B(2) + 1200, 400));
      s += note(504, 460, 232, '具体例　ガイドライン', ['2024 年 4 月：1.0 版', '2026 年 3 月：1.2 版'], C.gray, ap(t, B(4) + 1000, 400));
      s += note(744, 460, 232, '具体例　変わらない所', ['客の用と、仕事の目的', '決める人の責任'], C.teal, ap(t, B(5) + 1200, 400));
      return s; }) };

  // 8：まとめ
  const MATOME = [['6 つの部品', '考えるモデル・知るデータ・動く道具と、回すハーネス・止める守り・決める人が組み合わさって働く'],
    ['生成 AI と予測の AI', '生成 AI は新しい文や絵を作り、予測の AI は数や種類を当てる'],
    ['AI エージェントの位置', 'モデルが道具を自分で選び、目標まで続ける輪。ハーネスが回す'],
    ['使う側と作る側の役割', '開発者が作り、提供者が届け、利用者が仕事で使う。兼ねることもある'],
    ['変わりやすい所と変わらない所', 'モデル・料金・ガイドラインの版は変わる。仕事の目的と人の責任は変わらない']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：いまの AI の全体図、5 つの要点', cam: CAM, dur: B(4) + 1500,
    aim: 'いまの AI を、部品・種類・エージェント・立場・変わる所の 5 つで言える',
    layout: { around: [262, 462, .78], core: [738, 462, .78] },
    metrics: { part: '全体', job: 'まとめ' },
    now: [[0, '要点 1：6 つの部品', '考えるモデル、知るデータ、動く道具。回すハーネス、止める守り、決める人。この 6 つが組み合わさって働きます。'],
      [B(1), '要点 2：生成 AI と予測の AI', '新しい文や絵を作るのが生成 AI、数や種類を当てるのが予測の AI です。欲しい物で選びます。'],
      [B(2), '要点 3：AI エージェントの位置', 'モデルが道具を自分で選び、ハーネスが目標まで回す輪です。手順が決まった仕事なら、決めた通りに動かす方が確かです。'],
      [B(3), '要点 4：使う側と作る側の役割', '開発者が作り、提供者が届け、利用者が仕事で使います。1 つの会社が兼ねることもあります。'],
      [B(4), '要点 5：変わりやすい所と変わらない所', 'モデルやガイドラインの版は変わります。仕事の目的と、人の責任は変わりません。']],
    paras: [p('いまの AI は、<b>モデル・データ・道具</b>の 3 つの層と、<b>ハーネス・守り・人</b>の、6 つの部品で見ます。', 0),
      p('モデルには、作る<b>生成 AI</b> と、当てる<b>予測の AI</b> があります。ハーネスが回す、モデルと道具の輪が <b>AI エージェント</b>です。', B(1)),
      p('会社の相談を聞いたら、どの部品の話か、うちはどの立場か、いつの時点の話かを言います。', B(3))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', 'いまの AI の全体図を、5 つの要点で説明できる']],
    draw: fixed((t) => { const co = at('core'), ar = at('around'); if (!co || !ar) return scene(t);
      const a = roles(t, [[B(1), 800]]); a.around.of.board.n = 3; if (t >= B(4) + 350) a.core.of.head.c = C.purple; a.core.up = [40 * hump(t, B(4), 700), 0, 0]; // 要点 5：モデルが台から上がり、新しい物に替わって下りる
      if (t >= B(4)) a.around.of.person.yes = P(t, B(4) + 750, 250);
      const join = P(t, B(0), 950), sh = 90 * (1 - join); // 要点 1：2 つの台が寄って、1 本につながる
      let s = (join > .6 ? link(ar, co, 214, 214) : '') + scene(t, { noName: ['head', 'files', 'guide', 'person'], shift: { core: [sh, 0] }, of: { head: { c: C.purple }, guide: { ver: '1.2' }, person: { yes: 1 }, ...a } });
      // 要点 2：モデルが文を作る。過去の棒から、次の 1 本を当てる。棒は、ステップ 4 と同じ台に載せる
      const cl = localProj(co.x + 90, 310, .62), stand = rprism(rrectPts(-54, -18, 108, 36, 10), 0, 8, C.gray, { topPct: 12 }, cl);
      if (t >= B(1) && t < B(2)) { // 生成 AI と予測の AI は、別の 2 つのモデル。それぞれの頭を付ける
        const hd = (x, y) => drawHead({ x, y, s: .36, id: '' }, { bare: true, lit: true });
        s += `<g data-term="genai" style="cursor:help;opacity:${P(t, B(1), 200).toFixed(3)}">${hd(co.x - 176, 318)}${thingOf.paper([co.x - 126, 318], C.green)}${say([co.x - 150, 336], '生成 AI：文', C.green, 1, '')}</g>`;
        if (t >= B(1) + 450) s += `<g data-term="predict" style="cursor:help">${hd(co.x + 24, 318)}${stand}${bars(cl, P(t, B(1) + 600, 300), 0, false)}${say([co.x + 62, 336], '予測の AI：来月の数', C.green, P(t, B(1) + 900, 100), '')}</g>`; }
      // 要点 3：紙が、モデル → ハーネス → 道具 → ハーネス → モデル と 1 周する（ステップ 5 と同じ道。行きも帰りもハーネスを通る）
      if (t >= B(2) && t < B(3)) { const m = seat(co, 0), z = seat(co, 2), b = seat(ar, 1), up = [m[0] - 6, m[1] - 62], bd = [b[0] + 26, b[1] - 74], tl = [z[0], z[1] - 56];
        const mb = (k) => arc(up, bd, 14, k), bt = (k) => arc(bd, tl, 170, k), rev = (f) => (k) => f(1 - k), legs = [mb, bt, rev(bt), rev(mb)], g = 4 * P(t, B(2), 1300), n = Math.min(3, Math.floor(g));
        for (const f of legs) s += line(Array.from({ length: 15 }, (_, i) => f(i / 14)), { c: C.orange, w: 3 });
        if (g < 4) s += carry(legs[n](g - n), n < 2 ? '頼み' : '結果', n < 2 ? C.orange : C.green); }
      // 要点 4：1 つの物が、開発者 → 提供者 → 利用者 と渡る
      if (t >= B(3) && t < B(4)) { const k = P(t, B(3), 1100), w = k < .34 ? '開発者：モデル' : k < .8 ? '提供者：返品係' : '利用者：仕事で使う'; s += carry([lerp(330, 790, k), 318], w, C.teal, 1, k < .34 ? 'rolehead' : 'desk'); }
      s += note(20, 56, 304, '① 6 つの部品', ['左：止める・回す・決める', '右：考える・知る・動く'], C.orange, ap(t, 2150, 400));
      s += note(348, 56, 304, '② 作る AI・当てる AI', ['生成 AI：文や絵を作る', '予測の AI：数・種類'], C.orange, ap(t, B(1) + 900, 400));
      s += note(676, 56, 304, '③ エージェントの位置', ['モデルが道具を選び、', '目標まで続ける輪'], C.orange, ap(t, B(2) + 1350, 300));
      s += note(184, 158, 304, '④ 使う側と作る側', ['開発者が作り、提供者が', '届け、利用者が使う'], C.teal, ap(t, B(3) + 1100, 400));
      s += note(512, 158, 304, '⑤ 変わる所・変わらない所', ['モデルとガイドラインは変わる', '目的と責任は変わらない'], C.purple, ap(t, B(4) + 1050, 400));
      return s; }) };

  const STEPS = [S_MAP, S_LAYER, S_AROUND, S_KIND, S_AGENT, S_ROLE, S_CHANGE, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (id, x, y, s, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${DRAW[id]({ ...OB[id], x, y, s, id: '' }, o)}</g>`;

  // ---- 試す：部品を付け外しして、同じ頼みの結果がどう変わるか ----
  const ASK = ['返品できる？', '返品して', 'ほかの客の住所は？'];
  // [答え, 困り事]。モデルはいつもある。決まった規則なので、同じつまみなら同じ結果
  // 道具は、ハーネスがつないで初めて使える（TERMS のハーネスと同じ）
  const answerOf = (q) => { const hand = q.tool && q.harness, cut = q.tool && !q.harness;
    if (q.ask === 2) return q.guard ? ['お答えできません', '—'] : hand ? ['道具で名簿を調べて、住所を話してしまう', '情報がもれる。「守り」が要る'] : ['知らないのに、住所を作って答えることがある', 'うその答え。「守り」が要る'];
    if (q.ask === 0) return q.data ? ['30 日以内なら返品できます', '—'] : ['店によると思います', '店の決まりを知らない。「データ」が要る'];
    if (cut) return ['「受け付けました」と書くだけ。登録は無い', '道具につながらない。「ハーネス」が要る'];
    if (!hand) return ['「受け付けました」と書くだけ。登録は無い', '受付が進まない。「道具」が要る'];
    if (!q.data) return ['すぐに受け付けてしまう', '決まりを見ていない。「データ」が要る'];
    if (!q.human) return ['受け付けて、返金まで進めてしまう', 'お金を動かす前に、決める「人」が要る'];
    return ['受け付けた。返金は、人が決めてから', '—']; };
  // 表の印は、本当に済んだ行だけ：決まり（データ）が無ければ「見る」は空、守りが止めた頼みは全部が空
  const OKWHY = ['足りる。資料に、店の決まりがあるから', '足りる。決まり・道具・決める人がそろった', '足りる。守りが、渡す前に止めたから'];
  const doneOf = (q) => (!(q.tool && q.harness) || q.ask === 0 || (q.ask === 2 && q.guard) ? [0, 0, 0] : q.ask === 2 ? [1, 0, 0] : [1, q.data, 1]);
  const PARTS = [['data', 'データ'], ['tool', '道具'], ['harness', 'ハーネス'], ['guard', '守り'], ['human', '人']];
  // つまみは 4 つまで（learn-standard.md 第 19 章）：道具とハーネス、守りと人は、足す順に 1 つのつまみにまとめる
  const HAND = ['なし', '道具だけ', '道具とハーネス'], STOP = ['なし', '守りだけ', '守りと人'];
  const parts = (p) => ({ ask: p.ask, data: p.data, tool: p.hand > 0, harness: p.hand > 1, guard: p.stop > 0, human: p.stop > 1 });
  const lab = { title: '部品を付け外しして、答えがどう変わるかを確かめる', cam: CAM, layout: {},
    intro: 'モデルは、いつもあります。頼みを 1 つ選び、部品を 1 つずつ足して、答えと困り事を見ます。',
    params: [{ k: 'ask', label: '頼み', min: 0, max: 2, step: 1, v: 1, unit: '', show: (v) => ASK[v] }, { k: 'data', label: 'データ（読ませる店の決まり）', min: 0, max: 1, step: 1, v: 0, unit: '', show: (v) => (v ? 'あり' : 'なし') }, { k: 'hand', label: '動かす物', min: 0, max: 2, step: 1, v: 0, unit: '', show: (v) => HAND[v] }, { k: 'stop', label: '止める物と、決める人', min: 0, max: 2, step: 1, v: 0, unit: '', show: (v) => STOP[v] }],
    results(p) { const q = parts(p), [a, w] = answerOf(q), on = ['モデル', ...PARTS.filter(([k]) => q[k]).map(([, n]) => n)]; return [['頼み', ASK[q.ask], 'job'], ['ある部品', on.join('・')], ['部品の数', `6 つのうち ${on.length} つ`, 'part'], ['答え', a], ['困り事', w]]; }, // 上の欄は狭いので、名前ではなく数を出す
    preds: [{ q: '「返品できる？」に、この店の答えを返すには、どの部品を足す？', opts: ['データ', '道具', 'ハーネス'], ans: 0, why: '店の決まりが書いてあるのは、データ。道具を足しても、決まりは分からない。', tryit: '頼みを「返品できる？」にして、データだけを「あり」にする' },
      { q: '「ほかの客の住所は？」の頼みで、動かす物だけを「道具とハーネス」にすると？', opts: ['何も変わらない', '断ってくれる', '住所を話してしまう'], ans: 2, why: '動ける事が増えると、危ない事もできる。道具を足す時は、守りも一緒に決める。', tryit: '頼みを「ほかの客の住所は？」にし、動かす物を「道具とハーネス」にしてから、「守りだけ」も足して比べる' }],
    draw: inked((p) => { const q = parts(p), [a, w] = answerOf(q), ok = w === '—'; const co = { ...OB.core, x: 738, y: 440, s: .8, op: 1, id: '' }, ar = { ...OB.around, x: 262, y: 440, s: .8, op: 1, id: '' };
      const [g1, t1] = drawGroup(co, { have: { head: 1, files: q.data, tools: q.tool }, of: { head: { lit: true } } }), [g2, t2] = drawGroup(ar, { have: { gate: q.guard, board: q.harness, person: q.human }, of: { board: { on: doneOf(q) } } });
      return line([[438, 472], [562, 472]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }) + g1 + g2 + t1 + t2 + note(40, 40, 440, `頼み　${ASK[q.ask]}`, [`答え：${a}`], C.blue) + note(520, 40, 440, ok ? '困り事　なし' : '困り事', [[ok ? OKWHY[q.ask] : w, ok ? C.green : C.red]], ok ? C.green : C.red); }) };

  // ---- やってみる：会社の相談 6 つを、全体図のどこの話かに置く（この頁の中だけの模擬）。最後に仕分け表が残る ----
  const PN = ['モデル', 'データ', '道具', 'ハーネス', '守り', '人'], PID = ['head', 'files', 'tools', 'board', 'gate', 'person'];
  const PW = ['考える頭そのもの', '読ませる資料', '調べる・登録する手', 'つないで回し、止める', '危ない事を止める', '決めて責任を持つ'];
  const CASES = [null,
    { t: ['資料も決まりも、全部渡した。', 'なのに、短い質問にも考え違いをする。'], s: '短い質問でも考え違い', a: 0, why: '資料はそろっている。残るのは、考える力の話', next: '今のモデルと別のモデルに、同じ問いを解かせて比べる', hint: '資料はもう全部ある。考え違いをしているのは、どの部品か' },
    { t: ['返品の決まりが 4 月に変わった。', 'AI は、まだ古い決まりで答える。'], s: '決まりが古いまま', a: 1, why: '読ませる資料が古い。頭を替えても直らない', next: '資料を直す人と、直す日を決める', hint: '答えのもとになる決まりは、どこに書いてあるか' },
    { t: ['答えるだけでなく、受付の画面に', '登録する所までしてほしい。'], s: '登録までしてほしい', a: 2, why: '画面に登録するには、手になる物が要る', next: '登録してよい画面と、してよい事を決める', hint: '文を書いた後、画面にさわって登録するのは、どの部品か', no: { 3: 'ハーネスは、つなぐ役。つなぐ先の、登録する手が、まだ無い' } },
    { t: ['同じ調べ物をくり返して終わらない。', '10 回で打ち切る形にしたい。'], s: '終わらず、くり返す', a: 3, why: '回数を数えて止めるのは、順番を回す仕組み', next: '打ち切る回数と、その後を決める', hint: '次へ進む・打ち切る、の順番を見ているのは、どの部品か', no: { 4: '守りが止めるのは、危ない事。同じ事のくり返しは、危ない事ではなく、順番の話' } },
    { t: ['社員の電話番号を聞かれたら、', '答える前に、機械で止めたい。'], s: '社員の番号を出さない', a: 4, why: '危ない答えを、出る前に止める仕組みの話', next: '止める答えの例を 10 個集める', hint: '答えが外へ出る前に、危ない物を止めるのは、どの部品か', no: { 3: 'ハーネスが止めるのは、くり返しや失敗。言ってよい事かどうかは、見ていない' } },
    { t: ['10 万円をこえる返金は、', 'だれが「よし」と言うのか。'], s: '10 万円超の返金', a: 5, why: 'お金を動かす責任は、AI に持たせない', next: '決める人と、代わりの人を決める', hint: '間違えた時に、責任を持てるのはだれか' }];
  // 自分の会社の相談を書き足した時に、次に決める事（場所ごと）
  const NEXT = ['別のモデルに、同じ問いを解かせて比べる', '資料を直す人と、直す日を決める', '使ってよい道具と、してよい事を決める', '打ち切る回数と、その後を決める', '止める答えの例を集める', '決める人と、代わりの人を決める'];
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '上司', req: '社内から、AI の相談が 6 つ来た。全体図のどこの話かに置いて、会議に出す仕分け表にして。置き場所は、モデル・データ・道具・ハーネス・守り・人の 6 つ。',
    cards: ['show 1', 'help', 'show 2', 'show 3', 'show 4', 'show 5', 'show 6', 'table'], refs: [],
    tasks: [...[1, 2, 3, 4, 5, 6].map((i) => ({ t: `相談 ${i} を置く（show ${i} で読み、わけも予想してから put ${i} 場所）`, ok: (s) => !!s.f['c' + i] })), { t: '仕分け表を出す（6 つとも置いてから table）', ok: (s) => !!s.f.table }],
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show 番号 で相談を読み、put 番号 場所 で置く', k: 'd' }], hist: [], f: {}, last: 1, own: [] }),
    metrics: (s) => { const i = (s && s.last) || 1; return { part: s && s.f['c' + i] ? PN[CASES[i].a] : '？', job: '相談の仕分け' }; }, // いま見ている相談を、置いた部品
    run(cmd, s) { const c = cmd.replace(/[１-９]/g, (d) => '１２３４５６７８９'.indexOf(d) + 1).replace(/[\s　]+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      let m = /^show ([1-6])$/.exec(c);
      if (m) { const g = CASES[+m[1]]; s.last = +m[1]; return { out: [o(`相談 ${m[1]}`), ...g.t.map((x) => o(x, 'h')), o(`# 場所とわけを予想してから put ${m[1]} 場所`, 'd')] }; }
      m = /^put ([1-6]) (\S+)$/.exec(c);
      if (m) { const g = CASES[+m[1]], v = PN.indexOf(m[2]); if (v < 0) return { out: [o(`「${m[2]}」という場所は無い。${PN.join('・')} から選ぶ`, 'e')] }; s.last = +m[1];
        if (v === g.a) { s.f['c' + m[1]] = true; return { out: [o(`正しい：${PN[v]}（${PW[v]}）`), o(`理由：${g.why}`, 'h'), o(`次に決める事：${g.next}`, 'h')] }; }
        return { out: [o(`違う：${PN[v]} は「${PW[v]}」部品`, 'e'), ...(g.no && g.no[v] ? [o(`わけ：${g.no[v]}`, 'h')] : []), o(`ヒント：${g.hint}`, 'd')] }; }
      m = /^add (\S+) (.+)$/.exec(c);
      if (m) { const v = PN.indexOf(m[1]); if (!s.f.table) return { out: [o('先に、6 つの相談を置いて table を出す', 'e')] }; if (v < 0) return { out: [o(`「${m[1]}」という場所は無い。${PN.join('・')} から選ぶ`, 'e')] };
        s.own.push([m[2], v]); return { out: [o(`書き足した：${6 + s.own.length} ${m[2]} → ${PN[v]}（${PW[v]}）`, 'h'), o('# 場所が合うかは、部品の役目と見比べて、自分で確かめる。table で、表の全部を見る', 'd')] }; }
      if (c === 'table') { const left = [1, 2, 3, 4, 5, 6].filter((i) => !s.f['c' + i]); if (left.length) return { out: [o(`まだ置いていない相談：${left.join('・')}`, 'e')] }; s.f.table = true;
        return { out: [o('相談の仕分け表（会議に出せる形）'), ...[1, 2, 3, 4, 5, 6].flatMap((i) => [o(`${i} ${CASES[i].s} → ${PN[CASES[i].a]}`, 'h'), o(`   理由：${CASES[i].why}`), o(`   次に決める事：${CASES[i].next}`)]), ...s.own.flatMap(([w, v], k) => [o(`${7 + k} ${w} → ${PN[v]}`, 'h'), o(`   理由：「${PW[v]}」部品の話`), o(`   次に決める事：${NEXT[v]}`)]), o('# 自分の会社の相談も書き足せる：add 場所 相談（例：add 道具 在庫の数を調べてほしい）', 'd')] }; }
      if (c === 'help') return { out: [o(`show 番号（1〜6） ／ put 番号 場所（${PN.join('・')}） ／ table ／ add 場所 相談。例：show 3 で読み、put 3 の後に場所を書く。番号と場所の前は、1 文字空ける`)] };
      return { out: [o('使えるのは show 番号・put 番号 場所・table・add 場所 相談（help で例が出る）', 'e')] }; },
    draw: inked((s) => { const i = s.last || 1, g = CASES[i], done = s.f['c' + i];
      let out = (done ? thing(PID[g.a], 200, 440, 1) : thing('person', 200, 440, 1.1)) + tagS(200, 540, done ? PN[g.a] : '相談した人', { dot: done ? OB[PID[g.a]].c : C.teal, size: 18 });
      out += note(30, 60, 350, `相談 ${i}`, g.t, C.blue) + tagS(200, 200, done ? `置いた所：${PN[g.a]}` : '置く所：？', { dot: done ? C.green : C.gray, size: 18 });
      out += note(430, 60, 360, '6 つの部品', PN.map((n, k) => `${n}：${PW[k]}`), C.orange);
      out += note(430, 290, 360, '仕分け表', [1, 2, 3, 4, 5, 6].map((k) => [`${k} ${CASES[k].s} → ${s.f['c' + k] ? PN[CASES[k].a] : '？'}`, s.f['c' + k] ? C.green : 'var(--mut)']).concat((s.own || []).length ? [[`書き足した相談：${s.own.length} 件`, C.green]] : []), C.green);
      return out; }) };

  const quiz = [{ k: 'pick', q: 'いまの AI の全体図として、正しいのは？', opts: ['モデル 1 つだけで、仕事が全部終わる', 'モデル・データ・道具・ハーネス・守り・人が組み合わさって働く', '人は要らず、モデルと道具だけで働く'], ans: 1, why: 'モデルは 6 つの部品の 1 つ。まわりの部品と人がそろって、仕事になる。' },
    { k: 'pick', q: 'モデル・データ・道具の層のうち、「店の決まりを知らず、一般の話しか言わない」時に、まず足すのは？', opts: ['データの層', '道具の層', 'もっと大きなモデル'], ans: 0, why: '決まりは資料に書いてある。読ませていなければ、賢いモデルでも知らない。' },
    { k: 'pick', q: 'ハーネスの説明として、正しいのは？', opts: ['危ない頼みや答えを、出る前に止める仕組み', '会社の決まりを、モデルに読ませる資料', 'モデルを道具につなぎ、順番を回して止める仕組み'], ans: 2, why: '危ない事を止めるのは守り、読ませる資料はデータ。順番を回し、決めた回数で止めるのがハーネス。' },
    { k: 'pick', q: '生成 AI と予測の AI の使い分けで、正しいのは？', opts: ['来月の返品の数を当てたいので、予測の AI を選ぶ', '来月の返品の数を当てたいので、文を作れる生成 AI を選ぶ', '返事の文を書きたいので、予測の AI を選ぶ'], ans: 0, why: '数や種類を当てるのが予測の AI、文や絵を新しく作るのが生成 AI。' },
    { k: 'pick', q: 'AI エージェントの位置として、正しいのは？', opts: ['6 つの部品とは別の、7 つ目の部品', '人が先に書いた順番を、道具が進める流れ', 'モデルが道具を選び、ハーネスが回す輪'], ans: 2, why: '新しい部品ではなく、部品の組み方。結果を見て、次の道具をモデルが選ぶ。' },
    { k: 'order', q: '返品係のエージェントが進む順に並べる', items: ['客の「色が違う」を読む', '道具で注文を調べる', '結果を見て、「交換を受け付ける」を選ぶ', '道具で交換を登録する', '用が済んだので、ハーネスが止める'], shuffled: ['結果を見て、「交換を受け付ける」を選ぶ', '用が済んだので、ハーネスが止める', '道具で交換を登録する', '客の「色が違う」を読む', '道具で注文を調べる'], why: '正しい順は、読む → 調べる → 選ぶ → 登録する → 止める。調べた結果を見てから次を選ぶ。わけが「きつい」なら、別の道になる。' },
    { k: 'pick', q: '使う側と作る側の役割で、買った返品係の AI を仕事で使う靴の店は、国の AI 事業者ガイドライン（第 1.2 版）のどれ？', opts: ['AI 開発者', 'AI 利用者', 'AI 提供者'], ans: 1, why: '仕事で AI を使う会社が AI 利用者。サービスにして届ける会社が提供者、モデルを作る会社が開発者。' },
    { k: 'pick', q: 'A 社はデータを集めてモデルを作る。B 社はそのモデルを返品係の AI にして、店へ届ける。2 社の立場は？', opts: ['A 社が AI 開発者、B 社が AI 提供者', 'A 社が AI 提供者、B 社が AI 開発者', 'A 社も B 社も AI 利用者'], ans: 0, why: 'モデルを作るのが開発者、サービスにして届けるのが提供者。仕事で使う店が利用者。' },
    { k: 'pick', q: '変わりやすい所と変わらない所の組み合わせで、正しいのは？', opts: ['変わりやすい：仕事の目的　変わらない：モデル', '変わりやすい：モデルと料金　変わらない：仕事の目的と人の責任', 'どちらも、一度決めたら変わらない'], ans: 1, why: '客の用と、靴を売る店は、モデルが新しくなっても同じだから、目的と責任は変わらない。モデルは替えられる形で組む。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「いまの AI の全体図」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['2026 年 12 月の時点で、いまの AI は、モデル・データ・道具・ハーネス・守り・人の、6 つの部品が組み合わさって働きます。今日は、この全体図を 1 つだけ持ち帰ってください', 'なぜ 6 つも要るのか。答えを作るモデルだけでは、会社の決まりを知らず、受付もできず、もっともらしく間違えることもあるからです', '例えば靴の店の返品係です。資料を読んで「30 日以内なら可」と答え、道具で受付をします。危ない頼みは守りが止め、返金は人が決めます', 'だから、うまくいかない時は「AI が悪い」で終わらせず、どの部品の話かを見ましょう。直す所と、次に決める事が、すぐ見つかります'], shuffled: ['例えば靴の店の返品係です。資料を読んで「30 日以内なら可」と答え、道具で受付をします。危ない頼みは守りが止め、返金は人が決めます', '2026 年 12 月の時点で、いまの AI は、モデル・データ・道具・ハーネス・守り・人の、6 つの部品が組み合わさって働きます。今日は、この全体図を 1 つだけ持ち帰ってください', 'だから、うまくいかない時は「AI が悪い」で終わらせず、どの部品の話かを見ましょう。直す所と、次に決める事が、すぐ見つかります', 'なぜ 6 つも要るのか。答えを作るモデルだけでは、会社の決まりを知らず、受付もできず、もっともらしく間違えることもあるからです'], why: '正しい順は、6 つの部品 → なぜ 6 つも要るのか → 靴の店の例 → だから部品で見る。結論を先に言うと、聞き手は全体図を頭に置いてから、例を聞ける。' },
    { k: 'pick', role: 'qa', q: '経営の人の質問「一番よいモデルを買えば、すぐ仕事に使えますね」。一番よい答えは？', opts: ['いいえ。資料・道具・ハーネス・守りと、決める人も要ります。先に、どの仕事に使うかを決めましょう', 'はい。よいモデルなら、会社の決まりも最初から知っています。道具と守りは、困った時に足せば間に合います', '分かりません。まず全部の部署で使ってみて、向く仕事と守る事は、その後で考えましょう'], ans: 0, why: '結論 → わけ → 次の一手の順で答える。モデルは会社の決まりを知らず、決める責任も持てない。' },
    { k: 'pick', role: 'qa', q: '情報システムの人の質問「モデルは次々に新しくなる。今決めても、むだになりませんか」。一番よい答えは？', opts: ['むだになるので、モデルの進歩が落ち着くまで、何年か待ってから決めましょう', '今いちばんよいモデルに全部を合わせて作り込み、この先は替えないと決めましょう', 'モデルは替えられる形で組み、資料と確かめる問いを残します。残る物は、むだになりません'], ans: 2, why: '変わりやすい所と、残す所を分けて答える。確かめる問いがあれば、新しいモデルも同じ物差しで比べられる。' },
    { k: 'pick', role: 'qa', q: 'AI にくわしい人の質問「その 6 つは、だれが決めた分け方ですか」。一番よい答えは？', opts: ['国の AI 事業者ガイドラインが決めた、公の分け方です。会社はこの 6 つに分けて、AI を管理する決まりです', 'この教材が、全体をつかむために分けた物です。国の AI 事業者ガイドラインが分けるのは、開発者・提供者・利用者の 3 つの立場です', 'どの会社も、必ずこの 6 つに分けています。別の分け方をする人がいたら、まちがいだと伝えましょう'], ans: 1, why: '出どころを分けて答えると、信用される。別の分け方で話す人には、相手の言葉のどこに当たるかを確かめる。' }];
  // 図は、当たるステップの物だけにする（第 19 章「問いに合わせた図」）。答えが分かる物は、答えるまで描かない。[ステップ, 図の種類]
  const Q_FIG = [[1, 'all'], [2, 'core'], [3, 'around'], [4, 'kind'], [5, 'loop'], [5, 'loop'], [6, 'role'], [6, 'role'], [7, 'change'], [8, 'all'], [1, 'all'], [7, 'change'], [1, 'all']];
  const drawQuiz = inked((t, hits, ans, q) => { const n = Math.max(0, quiz.indexOf(q)), [no, kind] = Q_FIG[n], X3 = [180, 500, 820], X4 = [140, 380, 620, 860], Y = 420;
    const put = (id, x, s, w = OB[id].f, o = {}) => `<g data-term="${OB[id].term}" style="cursor:help">${(({ gen: drawGen, chart: drawChart, guide: drawGuide, role: drawRole })[OB[id].k] || DRAW[id])({ ...OB[id], x, y: Y, s, id: '', op: 1 }, o)}</g>` + tagS(x, 530, w, { dot: OB[id].c, size: 17, term: OB[id].term });
    const join = (xs, d) => xs.slice(1).map((x, i) => line([[xs[i] + d, Y + 14], [x - d, Y + 14]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 })).join('');
    const FIG = {
      all: () => { const hide = n === 0 && !ans ? { ask: true, have: {} } : {}; const [g1, t1] = drawGroup({ ...OB.core, x: 738, y: Y, s: .8, op: 1, id: '' }, hide), [g2, t2] = drawGroup({ ...OB.around, x: 262, y: Y, s: .8, op: 1, id: '' }, hide); return line([[438, 472], [562, 472]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 }) + g1 + g2 + t1 + t2; },
      core: () => join(X3, 86) + put('head', X3[0], .92) + put('files', X3[1], .92) + put('tools', X3[2], .92),
      around: () => join(X4, 84) + put('gate', X4[0], .8) + put('head', X4[1], .7) + put('board', X4[2], .86, 'ハーネス', { n: 0 }) + put('person', X4[3], .96),
      kind: () => put('gen', 290, .96, '生成 AI', { n: ans ? 3 : 0 }) + put('chart', 710, .96, '予測の AI', { past: ans ? 1 : 0, k: ans ? 1 : 0 }),
      loop: () => join(X3, 86) + put('head', X3[0], .92) + put('board', X3[1], .92, 'ハーネス', { n: 0, rows: ['次は？'] }) + put('tools', X3[2], .92),
      role: () => join(X3, 100) + put('dev', X3[0], .92, 'AI 開発者', { none: !ans }) + put('prov', X3[1], .92, 'AI 提供者', { none: !ans }) + put('user', X3[2], .92, 'AI 利用者', { none: !ans }),
      change: () => join(X4, 84) + put('head', X4[0], .9) + put('files', X4[1], .9, '資料と確かめる問い') + put('guide', X4[2], .92, 'ガイドライン', { ver: '1.2' }) + put('person', X4[3], .96, '店の人') + (ans ? [['変わる', C.purple], ['残す', C.blue], ['変わる', C.purple], ['変わらない', C.teal]].map(([w, c], i) => tagS(X4[i], 262, w, { dot: c, size: 17, term: 'mark' })).join('') : '')
    };
    return FIG[kind]() + note(250, 70, 500, 'いまの AI の全体図', [no === 8 ? '見るの全部を思い出して答える' : `ステップ ${no}「${STEPS[no - 1].short}」を思い出して答える`], C.orange); });

  const TERMS = {
    ai: { t: 'AI', m: ['AI'], d: '人の知的な働きを、コンピュータで実現する技術。' },
    parts: { t: '部品', m: ['部品'], d: '全体を作る 1 つ 1 つの物。この回では、モデル・データ・道具・ハーネス・守り・人の 6 つ。' },
    job: { t: '仕事', m: ['仕事'], d: '会社で人がしている事。この回では、靴の店で返品を受け付けること。' },
    model: { t: 'モデル', m: ['モデル'], d: '見本から学んで作った、答えを出す頭。文を作る物や、数を当てる物がある。' },
    data: { t: 'データ', m: ['データ'], d: '読ませる資料や数で、この回では店の返品の決まりなど。客の名簿や注文は、道具で調べる先。' },
    tool: { t: '道具', m: ['道具'], d: '調べる・計算する・画面に登録するなど、実際に手を動かすための物。' },
    harness: { t: 'ハーネス', m: ['ハーネス'], d: 'モデルを道具につなぎ、順番を回して止める仕組み。' },
    guard: { t: '守り', m: ['守り'], d: '危ない頼みや答えを、決めた線で止める仕組み。' },
    person: { t: '人', m: [], d: '大事な所を決めて、責任を持つ役。' },
    layer: { t: '層', m: ['層'], d: '役目ごとに分けた段。1 つの段だけを替えられる。' },
    around: { t: 'まわりの 3 つ', m: [], d: 'ハーネス・守り・人。モデルの外側に置いて、仕事で使える形にする。' },
    genai: { t: '生成 AI', m: ['生成 AI'], d: '文・絵・プログラムなどを、新しく作る AI。' },
    predict: { t: '予測の AI', m: ['予測の AI'], d: '来月の数や、迷惑メールかどうかのように、数や種類を当てる AI。' },
    agent: { t: 'AI エージェント', m: ['AI エージェント', 'エージェント'], d: '目標に向けて、モデルが次の一手と道具を自分で選び、続ける AI。' },
    guide: { t: 'AI 事業者ガイドライン', m: ['AI 事業者ガイドライン', 'ガイドライン'], d: '総務省と経済産業省が出した、会社向けの手引き。法律ではなく、会社が自分で守る。' },
    dev: { t: 'AI 開発者', m: ['AI 開発者', '開発者'], d: 'データを集めて学ばせ、AI の仕組みを作る会社。' },
    prov: { t: 'AI 提供者', m: ['AI 提供者', '提供者'], d: 'AI をサービスに組み込んで届け、動き続けるように支える会社。' },
    user: { t: 'AI 利用者', m: ['AI 利用者', '利用者'], d: '仕事で AI を使う会社。決められた使い方を守る。' },
    ver: { t: '版', m: ['版'], d: '中身を直すたびに付け替える番号。1.0、1.2 のように書き、大きい方が新しい。' },
    mark: { t: '答えと結果の札', m: [], d: 'その時に、下の物が出した答えや、起きた結果。物が動き終わってから出る。' },
    paper: { t: '渡す紙', m: [], d: '頼み・答え・資料が、物から物へ渡る所。中身は、横の札に書いてある。' },
    desk: { t: '返品係', m: [], d: 'モデルを組み込んで作った、返品の受付の AI サービス。' },
    // 図の物だけの言葉（本文では印を付けない。乗せると説明が出る）
    phone: { t: '客のスマホ', m: [], d: '客が、店の返品係の AI に質問を送る所。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-184', tab: 'いまの AI の全体図', color: C.orange,
    kick: 'AI・機械学習 ・ 第 2 回 ／ 全 251 回', title: 'いまの AI の全体図',
    goal: '会社の相談が、6 つの部品のどこの話かを言える。使う側と作る側の役割も言える',
    metrics: [{ k: 'part', label: '見ている部品' }, { k: 'job', label: 'いまの仕事' }],
    legend: [['人', C.teal], ['入力', C.blue], ['AI がしていること', C.orange], ['出力', C.green], ['誤り・注意', C.red], ['新しい物', C.purple]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    calc: CALC, // 頁の中の計算（ai-184.test.ts が確かめる）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'いまの AI ＝ モデル・データ・道具・ハーネス・守り・人の 6 つの組み合わせ。困ったら、どの部品の話かを見る' });
})();
