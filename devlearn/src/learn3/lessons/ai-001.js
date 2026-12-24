// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-001：AI とは何か（全 6 ステップ。最後はまとめ）。利用者が合格にした最低線の見本 learn13 の元（D-37・U-64。learn-standard.md 第 26 章） =================
// 「見る」の 6 ステップは docs/prototype/learn/learn13/src/ai-001.js と 1 字も違わない（ai-001.test.ts が確かめる）。変えるには利用者の承認が要る。
// 物は等角の立体を台に載せる。絵は立てた板の前の面に貼る。図の中の説明は note()、物の名前は tag()、図の中の大きさは fixed() で図と一緒に伸び縮みさせる。
(() => {
  const p = (h, at) => ({ h, at });
  const CAM = [0, 0, 1000, 600];
  const B = (i) => 900 + i * 1800; // i 番目の動きの始まり。1 つの動きは 1.2 秒以内で終え、次まで 0.6 秒以上あける
  const INKC = '#1d2025';
  const K = () => UIK;

  // ---- 立てた板・寝かせた面に、平らな絵を等角の向きで貼る（u は右へ、v は下へ。物の単位） ----
  const onFront = (L, x0, yp, ztop, sc, inner) => { const o = L(x0, yp, ztop); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} 0 ${sc.toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };
  const onTop = (L, x0, y0, z, sc, inner) => { const o = L(x0, y0, z); return `<g transform="matrix(${(L.ex[0] * sc).toFixed(4)} ${(L.ex[1] * sc).toFixed(4)} ${(L.ey[0] * sc).toFixed(4)} ${(L.ey[1] * sc).toFixed(4)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})">${inner}</g>`; };
  const fz = (s) => (13.5 * K()) / Math.max(.3, s); // 板に貼る字：画面の上で 13.5px 以上になる大きさ

  // ---- 絵（どれもそれと分かる形。物の単位で 0..w × 0..h に描く） ----
  const SK = `stroke="${INKC}" stroke-width="1.6" stroke-linejoin="round"`;
  const catFace = (cx, cy, r) => `<path d="M${cx - r * .95} ${cy - r * .3}L${cx - r * .8} ${cy - r * 1.28}L${cx - r * .22} ${cy - r * .86}ZM${cx + r * .95} ${cy - r * .3}L${cx + r * .8} ${cy - r * 1.28}L${cx + r * .22} ${cy - r * .86}Z" fill="#f0b765" ${SK}/>` +
    `<path d="M${cx - r * .78} ${cy - r * .42}L${cx - r * .72} ${cy - r * 1.02}L${cx - r * .38} ${cy - r * .76}ZM${cx + r * .78} ${cy - r * .42}L${cx + r * .72} ${cy - r * 1.02}L${cx + r * .38} ${cy - r * .76}Z" fill="#e8a0a8"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .86}" fill="#f0b765" ${SK}/><ellipse cx="${cx - r * .38}" cy="${cy - r * .1}" rx="${r * .12}" ry="${r * .19}" fill="${INKC}"/><ellipse cx="${cx + r * .38}" cy="${cy - r * .1}" rx="${r * .12}" ry="${r * .19}" fill="${INKC}"/>` +
    `<path d="M${cx - r * .12} ${cy + r * .16}h${r * .24}l${-r * .12} ${r * .14}z" fill="#d9707f"/><path d="M${cx - r * .22} ${cy + r * .32}l${-r * .78} ${-r * .1}M${cx - r * .22} ${cy + r * .42}l${-r * .74} ${r * .14}M${cx + r * .22} ${cy + r * .32}l${r * .78} ${-r * .1}M${cx + r * .22} ${cy + r * .42}l${r * .74} ${r * .14}" stroke="${INKC}" stroke-width="1.3" stroke-linecap="round"/>`;
  const dogFace = (cx, cy, r) => `<ellipse cx="${cx - r * .92}" cy="${cy + r * .05}" rx="${r * .3}" ry="${r * .62}" fill="#8a5a3a" ${SK} transform="rotate(18 ${cx - r * .92} ${cy})"/><ellipse cx="${cx + r * .92}" cy="${cy + r * .05}" rx="${r * .3}" ry="${r * .62}" fill="#8a5a3a" ${SK} transform="rotate(-18 ${cx + r * .92} ${cy})"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r * .82}" ry="${r * .9}" fill="#d2a679" ${SK}/><ellipse cx="${cx}" cy="${cy + r * .45}" rx="${r * .45}" ry="${r * .32}" fill="#f1dcc0" ${SK}/><ellipse cx="${cx}" cy="${cy + r * .3}" rx="${r * .17}" ry="${r * .12}" fill="${INKC}"/>` +
    `<circle cx="${cx - r * .32}" cy="${cy - r * .18}" r="${r * .12}" fill="${INKC}"/><circle cx="${cx + r * .32}" cy="${cy - r * .18}" r="${r * .12}" fill="${INKC}"/><path d="M${cx} ${cy + r * .42}v${r * .16}" stroke="${INKC}" stroke-width="1.3"/>`;
  const bearFace = (cx, cy, r) => `<circle cx="${cx - r * .72}" cy="${cy - r * .72}" r="${r * .34}" fill="#9b6b45" ${SK}/><circle cx="${cx + r * .72}" cy="${cy - r * .72}" r="${r * .34}" fill="#9b6b45" ${SK}/><circle cx="${cx - r * .72}" cy="${cy - r * .72}" r="${r * .16}" fill="#e0b88f"/><circle cx="${cx + r * .72}" cy="${cy - r * .72}" r="${r * .16}" fill="#e0b88f"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#9b6b45" ${SK}/><ellipse cx="${cx}" cy="${cy + r * .38}" rx="${r * .42}" ry="${r * .3}" fill="#e0b88f" ${SK}/><ellipse cx="${cx}" cy="${cy + r * .26}" rx="${r * .14}" ry="${r * .1}" fill="${INKC}"/>` +
    `<circle cx="${cx - r * .36}" cy="${cy - r * .12}" r="${r * .1}" fill="${INKC}"/><circle cx="${cx + r * .36}" cy="${cy - r * .12}" r="${r * .1}" fill="${INKC}"/><path d="M${cx - r * .55} ${cy + r * .95}l${r * .12} ${-r * .16}l${r * .14} ${r * .16}" fill="none" stroke="#7a4a2a" stroke-width="1.2"/>`;
  function picture(kind, w, h, o = {}) { const r = Math.min(w, h) * .3; let s = `<rect x="0" y="0" width="${w}" height="${h}" rx="5" fill="${kind === 'sign' ? '#2f9e6b' : '#dfe8f0'}"/>`;
    if (kind === 'cat') s += `<rect x="0" y="${h * .78}" width="${w}" height="${h * .22}" fill="#c9d7e3"/>` + catFace(w / 2, h * .56, r);
    else if (kind === 'dog') s += `<rect x="0" y="${h * .78}" width="${w}" height="${h * .22}" fill="#c9d7e3"/>` + dogFace(w / 2, h * .54, r);
    else if (kind === 'bear') s += `<rect x="0" y="${h * .78}" width="${w}" height="${h * .22}" fill="#c9d7e3"/>` + bearFace(w / 2, h * .58, r * .9);
    else if (kind === 'boxcat') s += catFace(w / 2, h * .46, r * .9) + `<path d="M${w * .12} ${h * .58}h${w * .76}v${h * .34}h${-w * .76}z" fill="#c9a36b" ${SK}/><path d="M${w * .12} ${h * .58}l${-w * .08} ${-h * .12}M${w * .88} ${h * .58}l${w * .08} ${-h * .12}" stroke="${INKC}" stroke-width="1.6"/><path d="M${w * .3} ${h * .72}h${w * .4}" stroke="#8a6a3b" stroke-width="2"/>`;
    else if (kind === 'sign') { const txt = o.text || '出口', f = o.fs || 30; s += `<text x="${w / 2}" y="${h / 2 + f * .36}" text-anchor="middle" style="font-size:${f}px;font-weight:800;fill:#fff">${esc(txt)}</text>`;
      if (o.box) { const bw = tw(txt, f) + 14; s += `<rect x="${w / 2 - bw / 2}" y="${h / 2 - f * .62}" width="${bw}" height="${f * 1.24}" rx="6" fill="none" stroke="${C.orange}" stroke-width="3" stroke-dasharray="${(bw * 2 + f * 2.5) * o.box} 999"/>`; } }
    return s; }

  // ---- スマホの画面（物の単位 76 × 160） ----
  const SW = 76, SH = 160;
  function screen(kind, t, o = {}) { let s = `<rect x="0" y="0" width="${SW}" height="${SH}" rx="9" fill="#fbfaf7"/><rect x="${SW / 2 - 10}" y="5" width="20" height="4" rx="2" fill="#c9c5bb"/>`;
    const area = (inner, k = 1) => `<g opacity="${k}"><g transform="translate(6 18)">${inner}</g></g>`;
    if (kind === 'home') { const T6 = [C.orange, C.orange, C.orange, C.orange, C.gray, C.gray];
      T6.forEach((c, i) => { const x = 10 + (i % 2) * 32, y = 22 + Math.floor(i / 2) * 42; s += `<rect x="${x}" y="${y}" width="24" height="24" rx="6" fill="${c}" opacity="${(o.dim || [])[i] ? .25 : .85}"/>`; }); }
    else if (kind === 'pic') s += area(picture(o.pic, SW - 12, 96), o.k ?? 1);
    else if (kind === 'sign') { const sw = o.swap ?? 0; s += area(`<rect x="0" y="0" width="${SW - 12}" height="96" rx="5" fill="#dfe8f0"/><g transform="translate(4 24)">${picture('sign', SW - 20, 48, { text: sw > .5 ? 'Exit' : '出口', fs: o.fs })}</g>`, o.k ?? 1); }
    else if (kind === 'wave') { for (let i = 0; i < 12; i++) { const hh = 6 + 26 * Math.abs(Math.sin(i * 1.3 + t / 160)) * (o.k ?? 1); s += `<rect x="${8 + i * 5}" y="${70 - hh / 2}" width="3" height="${hh}" rx="1.5" fill="${C.blue}"/>`; } }
    else if (kind === 'alarm') s += `<circle cx="${SW / 2}" cy="62" r="24" fill="${C.grn2}" stroke="${C.green}" stroke-width="2"/><path d="M${SW / 2} 62V48M${SW / 2} 62l10 6" stroke="${INKC}" stroke-width="2.4" stroke-linecap="round"/><path d="M${SW / 2 - 22} 40l-6-6M${SW / 2 + 22} 40l6-6" stroke="${INKC}" stroke-width="2.4" stroke-linecap="round"/>`;
    else if (kind === 'chat') { s += `<rect x="24" y="22" width="44" height="16" rx="8" fill="${C.blue2}" stroke="${C.blue}"/>`; const n = o.n || 0; if (n) s += `<rect x="8" y="48" width="${Math.min(52, 14 + n * 18)}" height="16" rx="8" fill="${C.grn2}" stroke="${C.green}"/>`; }
    else if (kind === 'model') s += area(`<rect x="0" y="20" width="${SW - 12}" height="56" rx="6" fill="${C.org2}" stroke="${C.orange}"/><path d="M14 70L50 26" stroke="${C.orange}" stroke-width="3"/><circle cx="16" cy="36" r="4" fill="${C.yellow}"/><circle cx="26" cy="46" r="4" fill="${C.yellow}"/><rect x="40" y="54" width="7" height="7" fill="${C.purple}"/><rect x="50" y="44" width="7" height="7" fill="${C.purple}"/>`, o.k ?? 1);
    return s; }

  // ---- 物の種類（OB）。置き場所はステップごとの layout（画面 1000 × 600） ----
  const OB = {
    person: { k: 'person', c: C.teal, f: '人', term: 'person' },
    photo: { k: 'frame', pic: 'cat', c: C.blue, f: '猫の写真', term: 'cat' },
    phone: { k: 'phone', c: C.orange, f: 'スマホ', term: 'phone' },
    calc: { k: 'calc', c: C.gray, f: '電卓', s: '人が書いた手順で動く', term: 'program' },
    boxcat: { k: 'frame', pic: 'boxcat', c: C.blue, f: '箱の中の猫', term: 'cat' },
    samples: { k: 'samples', c: C.blue, f: '見本', term: 'sample' },
    board: { k: 'board', c: C.orange, f: '見分け方の盤（モデル）', term: 'model' },
    e1: { k: 'era', era: 0, c: C.gray, term: 'search' }, e2: { k: 'era', era: 1, c: C.yellow, term: 'rule' }, e3: { k: 'era', era: 2, c: C.blue, term: 'ml' }, e4: { k: 'era', era: 3, c: C.teal, term: 'dl' }, e5: { k: 'era', era: 4, c: C.purple, term: 'genai' },
    aircon: { k: 'aircon', c: C.gray, term: 'program' }, robot: { k: 'robot', c: C.gray, f: 'ロボット', term: 'robot' }, vac: { k: 'vac', c: C.green, f: '掃除ロボット', term: 'agent' },
    tiers: { k: 'tiers', c: C.gray, term: 'nest' },
    cat: { k: 'frame', pic: 'cat', c: C.blue, f: '猫', s: '撮る物', term: 'cat' },
    sign: { k: 'sign', c: C.green, f: '看板', s: '撮る物', term: 'sign' },
    bear: { k: 'frame', pic: 'bear', c: C.red, f: 'くまのぬいぐるみ', s: '見本に無かった物', term: 'bear' }
  };
  const FOOT = { person: [120, 120], frame: [170, 110], phone: [150, 110], calc: [190, 220], board: [300, 220], sign: [170, 90], era: [150, 150], aircon: [150, 150], robot: [120, 120], vac: [170, 130] };
  const at = (id) => { const q = scnPos(id); return q && q.op > .01 ? { ...OB[id], ...q, id } : null; };
  const nameTag = (ob, o = {}) => { const [fw, fd] = FOOT[ob.k] || [120, 90]; const yb = ob.y + ((fw + fd) / 2 * ISO.ay + 6) * ob.s; let s = tag(ob.x, yb + 16 * K(), o.f || ob.f, { dot: ob.c, size: 17, op: ob.op, term: ob.term });
    const sub = o.sub ?? ob.s; if (sub && typeof sub === 'string') s += T(ob.x, yb + 48 * K(), sub, { a: 'middle', size: 17, w: 700, fill: 'var(--mut)', halo: true, op: ob.op }); return s; };
  // 物の上の点（荷物や札を出す所）
  const TOPZ = { person: 144, frame: 140, phone: 190, calc: 24, board: 14, sign: 166, era: 90 };
  const BACK = { board: 240 * ISO.ay, calc: 142 * ISO.ay, era: 0 }; // 寝かせた物は、奥の縁の上に札を出す
  const topOf = (id, up = 0) => { const q = at(id); if (!q) return [-500, -500]; return [q.x, q.y - ((TOPZ[q.k] ?? 60) + (BACK[q.k] || 0)) * q.s - up]; };
  const midOf = (id) => { const q = at(id); if (!q) return [-500, -500]; return [q.x, q.y - (TOPZ[q.k] ?? 60) * q.s * .55]; };

  // ---- 物を描く ----
  function drawPerson(ob) { const { x, y, s } = ob, c = ob.c; const L = localProj(x, y, s); const o = { shadow: false }, skin = '#f0c8a0';
    const hy = y - 116 * s, r = 23 * s;
    return padR(x, y, 120 * s, 120 * s, C.gray, { f: 7, r: 26 * s, id: ob.id }) +
      rprism(rrectPts(-19, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + rprism(rrectPts(3, -9, 17, 18, 6), 0, 34, '#4a5568', { topPct: 40 }, L) + // 脚
      rprism(rrectPts(-35, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + rprism(rrectPts(-22, -12, 44, 24, 10), 32, 58, c, { topPct: 26, ...o }, L) + rprism(rrectPts(22, -8, 13, 16, 6), 40, 44, c, { topPct: 30, ...o }, L) + // 腕と胴
      `<circle cx="${x}" cy="${hy}" r="${r}" fill="${skin}" stroke="${INKC}" stroke-width="${1.5 * s}"/>` +
      `<path d="M${x - r} ${hy + r * .1}C${x - r * 1.15} ${hy - r * 1.35} ${x + r * 1.15} ${hy - r * 1.35} ${x + r} ${hy + r * .1}C${x + r * .7} ${hy - r * .45} ${x + r * .1} ${hy - r * .3} ${x - r * .3} ${hy - r * .55}C${x - r * .55} ${hy - r * .3} ${x - r * .8} ${hy - r * .2} ${x - r} ${hy + r * .1}Z" fill="#4b3a2f" stroke="${INKC}" stroke-width="${1.4 * s}" stroke-linejoin="round"/>` +
      `<circle cx="${x - r * .3}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><circle cx="${x + r * .42}" cy="${hy + r * .15}" r="${r * .1}" fill="${INKC}"/><path d="M${x - r * .15} ${hy + r * .5}q${r * .22} ${r * .2} ${r * .45} 0" fill="none" stroke="${INKC}" stroke-width="${1.5 * s}" stroke-linecap="round"/>`; }
  // 手元を離れて動く写真そのもの（台なしの小さな額）
  const miniPhoto = (q, s, pc = 'cat') => { const L = localProj(q[0], q[1], s); return rprism(rrectPts(-58, -6, 116, 12, 5), 0, 130, C.gray, { topPct: 28, shadow: false }, L) + onFront(L, -52, 6, 124, s, picture(pc, 104, 118)); };
  function drawFrame(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return padR(x, y, 170 * s, 110 * s, C.gray, { f: 7, r: 24 * s, id: ob.id }) + rprism(rrectPts(-62, -24, 124, 48, 12), 0, 8, C.gray, { topPct: 10 }, L) + rprism(rrectPts(-58, -6, 116, 12, 5), 8, 130, C.gray, { topPct: 28, shadow: false }, L) +
      onFront(L, -52, 6, 132, s, picture(o.pic || ob.pic, 104, 118, o)); }
  function drawPhone(ob, scr) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return padR(x, y, 150 * s, 110 * s, C.gray, { f: 7, r: 24 * s, id: ob.id }) + rprism(rrectPts(-34, -30, 68, 60, 10), 0, 10, C.gray, { topPct: 12 }, L) + rprism(rrectPts(-44, -7, 88, 14, 7), 10, 180, C.gray, { topPct: 26, shadow: false }, L) +
      onFront(L, -38, 7, 184, s, scr); }
  const KEYS = 16;
  function drawCalc(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); let face = `<rect x="0" y="0" width="104" height="30" rx="6" fill="#2b2f37"/>` + (o.disp ? `<rect x="${104 - 12 - o.disp * 14}" y="10" width="${o.disp * 14}" height="10" rx="3" fill="${C.green}"/>` : '');
    for (let i = 0; i < KEYS; i++) { const kx = 8 + (i % 4) * 25, ky = 40 + Math.floor(i / 4) * 24; face += `<rect x="${kx}" y="${ky}" width="19" height="18" rx="5" fill="${o.key === i ? C.orange : i % 4 === 3 ? '#e9e6df' : '#fffdf8'}" stroke="#8a877f" stroke-width="1"/>`; }
    return padR(x, y, 190 * s, 220 * s, C.gray, { f: 7, r: 26 * s, id: ob.id }) + rprism(rrectPts(-62, -80, 124, 160, 16), 0, 22, C.gray, { topPct: 14 }, L) + onTop(L, -52, -70, 22.5, s, face); }
  // 見分け方の盤（モデル）：猫の見本は黄の球、犬の見本は紫の小箱。橙の線が分け方
  const PTS = [['c', -100, -50], ['c', -60, -78], ['c', -78, -12], ['d', 60, 40], ['d', 100, 12], ['d', 44, 78]];
  const lineDir = (a) => [Math.cos(a), Math.sin(a)];
  const missOf = (a) => PTS.filter(([w, px, py]) => { const [dx, dy] = lineDir(a); const side = -dy * px + dx * py; return w === 'c' ? side > 0 : side < 0; }).length;
  function drawBoard(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = padR(x, y, 300 * s, 220 * s, C.gray, { f: 7, r: 26 * s, id: ob.id }) + rprism(rrectPts(-140, -100, 280, 200, 24), 0, 14, C.orange, { topPct: 8 }, L);
    let grid = ''; for (let i = 1; i < 7; i++) grid += `<path d="M${i * 40} 6V194" stroke="${C.orange}" stroke-opacity=".18" stroke-width="1.2"/>`; for (let i = 1; i < 5; i++) grid += `<path d="M6 ${i * 40}H274" stroke="${C.orange}" stroke-opacity=".18" stroke-width="1.2"/>`;
    if (o.line != null) { const [dx, dy] = lineDir(o.line); grid += `<path d="M${140 - 118 * dx} ${100 - 118 * dy}L${140 + 118 * dx} ${100 + 118 * dy}" stroke="${C.orange}" stroke-width="5" stroke-linecap="round" opacity="${o.lineOp ?? 1}"/>`; }
    g += onTop(L, -140, -100, 14.5, s, grid);
    const pts = (o.pts || PTS.map(() => 1)).map((k, i) => [PTS[i], k]).concat((o.extra || []).map((e) => [e, e[3] ?? 1]));
    pts.sort((a, b) => (a[0][1] + a[0][2]) - (b[0][1] + b[0][2])).forEach(([[w, px, py], k]) => { if (k <= 0) return; const q = L(px, py, 14); g += w === 'c' || w === 'b' ? sphere(q[0], q[1] - 10 * s, 11 * s, w === 'b' ? C.red : C.yellow, { op: k }) : cube(q[0], q[1], 18, 18, C.purple, { s, op: k, shadow: false }); });
    return g; }
  const boardPt = (ob, px, py) => localProj(ob.x, ob.y, ob.s)(px, py, 14);
  // 見本：正解の札つきの写真 6 枚（ねこ 3・いぬ 3）
  const SMP = [['cat', -86, -62, 0], ['dog', 0, -62, 3], ['cat', 86, -62, 1], ['dog', -86, 74, 4], ['cat', 0, 74, 2], ['dog', 86, 74, 5]];
  function drawSamples(ob, gone = []) { let g = padR(ob.x, ob.y, 330 * ob.s, 260 * ob.s, C.gray, { f: 6, r: 28 * ob.s, id: ob.id }); let tags = '';
    SMP.forEach(([pc, dx, dy], i) => { const k = 1 - (gone[i] || 0); if (k <= .01) return; const q = { x: ob.x + dx * ob.s, y: ob.y + dy * ob.s, s: .36 * ob.s, id: '' }; g += `<g opacity="${k}">${drawFrame(q, { pic: pc })}</g>`;
      tags += tag(q.x, q.y + 34 * ob.s, pc === 'cat' ? 'ねこ' : 'いぬ', { dot: pc === 'cat' ? C.yellow : C.purple, size: 12.5, op: k * ob.op }); });
    return [g, tags]; }
  // 歩みの 5 つの時代の物
  function drawEra(ob, t, u) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = padR(x, y, 150 * s, 150 * s, C.gray, { f: 7, r: 24 * s, id: ob.id });
    if (ob.era === 0) { g += rprism(rrectPts(-60, -60, 120, 120, 12), 0, 10, C.gray, { topPct: 10 }, L); const W = [[-60, -20, 40, 6], [-20, -60, 6, 40], [20, -20, 6, 60], [-20, 20, 40, 6], [-60, 40, 50, 6]];
      W.forEach(([wx, wy, ww, wd]) => { g += rprism(rrectPts(wx, wy, ww, wd, 2, 1), 10, 14, C.gray, { topPct: 40, shadow: false, sw: 1 }, L); });
      const path = [[-40, -40], [0, -40], [0, 0], [40, 0], [40, 40]]; const k = clamp(u / 900); let d = ''; let rem = k * 4; path.forEach((q, i) => { if (i === 0) { d += `M${q[0] + 60} ${q[1] + 60}`; return; } const f = clamp(rem); if (f <= 0) return; const a = path[i - 1]; d += `L${lerp(a[0], q[0], f) + 60} ${lerp(a[1], q[1], f) + 60}`; rem -= 1; });
      g += onTop(L, -60, -60, 10.5, s, `<path d="${d}" fill="none" stroke="${C.orange}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`); }
    else if (ob.era === 1) { for (let i = 0; i < 3; i++) g += rprism(rrectPts(-52 + i * 5, -40 - i * 5, 104, 80, 8), i * 9, 6, C.yellow, { topPct: 18, shadow: i === 0 }, L);
      g += onTop(L, -38, -42, 24.5, s, [0, 1, 2].map((i) => `<rect x="0" y="${i * 18}" width="${70 - i * 14}" height="7" rx="3" fill="${C.yellow}" opacity=".7"/>`).join('')); }
    else if (ob.era === 2) { g += rprism(rrectPts(-62, -50, 124, 100, 14), 0, 10, C.blue, { topPct: 8 }, L); const a = lerp(.5, -.78, ease(clamp(u / 1000)));
      g += onTop(L, -62, -50, 10.5, s, `<path d="M${62 - 56 * Math.cos(a)} ${50 - 56 * Math.sin(a)}L${62 + 56 * Math.cos(a)} ${50 + 56 * Math.sin(a)}" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>`);
      [[-40, -25], [-25, -38], [30, 22], [42, 8]].forEach(([px, py], i) => { const q = L(px, py, 10); g += i < 2 ? sphere(q[0], q[1] - 8 * s, 9 * s, C.yellow) : cube(q[0], q[1], 14, 14, C.purple, { s, shadow: false }); }); }
    else if (ob.era === 3) { const lit = Math.floor((u % 1500) / 500); for (let i = 0; i < 3; i++) { g += rprism(rrectPts(-54, -40, 108, 80, 10), 8 + i * 30, 6, i === lit ? C.orange : C.teal, { topPct: i === lit ? 30 : 14, shadow: i === 0 }, L);
        for (let j = 0; j < 3; j++) { const q = L(-30 + j * 30, 0, 14 + i * 30); g += sphere(q[0], q[1] - 5 * s, 6 * s, i === lit ? C.orange : C.teal); } } }
    else { g += rprism(rrectPts(-50, -6, 100, 12, 5), 0, 92, C.purple, { topPct: 24 }, L); const n = Math.min(4, Math.floor(u / 260));
      g += onFront(L, -44, 6, 86, s, `<rect x="0" y="0" width="88" height="74" rx="10" fill="#f3ecfb"/>` + [0, 1, 2, 3].map((i) => (i < n ? `<rect x="8" y="${10 + i * 15}" width="${[64, 52, 70, 40][i]}" height="8" rx="4" fill="${C.purple}" opacity=".75"/>` : '')).join('')); }
    return g; }
  // 言葉の入れ子の台：AI（灰）⊃ 機械学習（青）⊃ 深層学習（青緑）⊃ 生成 AI（紫）
  const TIER = [[460, 330, C.gray, 'AI', 'ai'], [340, 240, C.blue, '機械学習', 'ml'], [230, 160, C.teal, '深層学習', 'dl'], [124, 86, C.purple, '生成 AI', 'genai']];
  const TH = 16;
  function drawTiers(ob, rise = [1, 1, 1, 1], hl = -1) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = '', tags = '';
    TIER.forEach(([w, d, c, nm, term], i) => { const k = rise[i]; if (k <= .01) return; const z0 = i * TH + (1 - k) * 40;
      g += `<g data-term="${term}" style="cursor:help;opacity:${k}">` + rprism(rrectPts(-w / 2, -d / 2, w, d, 30 - i * 5), z0, TH, c, { topPct: i === hl ? 30 : 12, id: 'tier' + i }, L) + '</g>';
      const q = L(w / 2 - 10, d / 2 - 4, i * TH + TH); tags += tag(q[0], q[1] - 4 * K(), nm, { dot: c, size: 13.5, op: k * ob.op, term }); });
    return [g, tags]; }
  const tierPt = (ob, px, py, lvl) => localProj(ob.x, ob.y, ob.s)(px, py, (lvl + 1) * TH);
  const APPSP = [['写真', -105, 20, 2], ['声で入力', -70, -66, 2], ['翻訳', 100, -40, 2], ['チャット', 15, 20, 3]];
  function drawSign(ob, o = {}) { const { x, y, s } = ob; const L = localProj(x, y, s);
    return padR(x, y, 170 * s, 90 * s, C.gray, { f: 7, r: 22 * s, id: ob.id }) + rprism(rrectPts(-50, -5, 10, 10, 3), 0, 92, C.gray, { topPct: 30 }, L) + rprism(rrectPts(40, -5, 10, 10, 3), 0, 92, C.gray, { topPct: 30 }, L) +
      rprism(rrectPts(-66, -6, 132, 12, 5), 92, 72, C.green, { topPct: 30, shadow: false }, L) + onFront(L, -60, 6, 160, s, picture('sign', 120, 62, { fs: Math.max(30, fz(s)), box: o.box })); }

  // エアコン（壁の板に付いた横長の箱。冷たい風が出る）
  function drawAircon(ob, on, t) { const { x, y, s } = ob; const L = localProj(x, y, s); let g = padR(x, y, 150 * s, 150 * s, C.gray, { f: 7, r: 24 * s, id: ob.id }) + rprism(rrectPts(-62, -40, 124, 10, 4), 0, 128, C.gray, { topPct: 14 }, L) + rprism(rrectPts(-50, -30, 100, 30, 8), 76, 40, C.blue, { topPct: 10, shadow: false }, L);
    g += onFront(L, -46, 0, 112, s, `<rect x="4" y="22" width="84" height="7" rx="3" fill="#2b2f37"/><rect x="66" y="5" width="22" height="11" rx="3" fill="${on ? C.green : '#c9c5bb'}"/>`);
    if (on) for (let i = 0; i < 3; i++) { const q = L(-26 + i * 26, 2, 74), d = 4 * Math.sin(t / 240 + i); g += `<path d="M${q[0]} ${q[1]}q${-8 * s + d} ${16 * s} 0 ${30 * s}t0 ${28 * s}" fill="none" stroke="${C.blue}" stroke-width="3" stroke-linecap="round"/>`; } return g; }
  // 体のあるロボット（四角い頭・アンテナ・腕）
  function drawRobot(ob, wave = 0) { const { x, y, s } = ob; const L = localProj(x, y, s), o = { shadow: false }; return padR(x, y, 120 * s, 120 * s, C.gray, { f: 7, r: 26 * s, id: ob.id }) +
      rprism(rrectPts(-22, -10, 18, 20, 4), 0, 30, C.gray, { topPct: 40 }, L) + rprism(rrectPts(4, -10, 18, 20, 4), 0, 30, C.gray, { topPct: 40 }, L) + rprism(rrectPts(-40, -8, 13, 16, 4), 40, 44, C.gray, { topPct: 40, ...o }, L) +
      rprism(rrectPts(-26, -14, 52, 28, 6), 28, 60, C.blue, { topPct: 18, ...o }, L) + rprism(rrectPts(27, -8, 13, 16, 4), 40 + 14 * wave, 44, C.gray, { topPct: 40, ...o }, L) + rprism(rrectPts(-20, -14, 40, 28, 6), 92, 36, C.gray, { topPct: 16, ...o }, L) +
      onFront(L, -20, 14, 126, s, `<circle cx="11" cy="13" r="5" fill="${C.orange}" stroke="${INKC}"/><circle cx="29" cy="13" r="5" fill="${C.orange}" stroke="${INKC}"/><path d="M10 25h20" stroke="${INKC}" stroke-width="2.4"/>`) +
      (() => { const a = L(0, 0, 128), b = L(0, 0, 146); return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INKC}" stroke-width="2"/><circle cx="${b[0]}" cy="${b[1]}" r="${5 * s}" fill="${C.orange}" stroke="${INKC}"/>`; })(); }
  // 掃除ロボット（平たい円盤。箱をよけて進む）
  function drawVac(ob, k = 0) { const { x, y, s } = ob; const L = localProj(x, y, s); const q = along([[-60, 34], [-20, 34], [10, 60], [60, 40], [70, 0]], k), c = L(q[0], q[1], 0);
    const box = rprism(rrectPts(0, -14, 40, 40, 5), 0, 44, C.yellow, { topPct: 20 }, L);
    const disc = cylinder(c[0], c[1], 26, 13, C.green, { s }) + `<ellipse cx="${c[0]}" cy="${c[1] - 13 * s}" rx="${13 * s}" ry="${6.5 * s}" fill="#fffdf8" stroke="${INKC}"/><circle cx="${c[0] + 22 * s}" cy="${c[1] - 7 * s}" r="${3.4 * s}" fill="${C.orange}" stroke="${INKC}"/>`;
    return padR(x, y, 190 * s, 170 * s, C.gray, { f: 7, r: 24 * s, id: ob.id }) + box + disc; }

  // 場面を描く：layout にある物を、滑って移る位置（scnPos）に描き、名前の札を物の下に出す
  function scene(t, o = {}) { let s = '', tags = ''; const ids = Object.keys(OB).filter((id) => at(id)).sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id); const vis = (o.vis || {})[id] ?? 1; if (vis <= .01) continue; const op = q.op * vis; let body = '';
      if (q.k === 'person') body = drawPerson(q);
      else if (q.k === 'frame') body = drawFrame(q);
      else if (q.k === 'phone') body = drawPhone(q, (o.screen || (() => screen('home', t)))(t));
      else if (q.k === 'calc') body = drawCalc(q, o.calc || {});
      else if (q.k === 'board') body = drawBoard(q, o.board || { line: null });
      else if (q.k === 'samples') { const [g, tg] = drawSamples({ ...q, op }, o.gone || []); body = g; tags += tg; }
      else if (q.k === 'era') body = drawEra(q, t, o.eraU ? o.eraU(q.era) : 1e9);
      else if (q.k === 'tiers') { const [g, tg] = drawTiers({ ...q, op }, o.rise, o.hl); body = g; tags += tg; }
      else if (q.k === 'aircon') body = drawAircon(q, o.cool, t);
      else if (q.k === 'robot') body = drawRobot(q, o.wave);
      else if (q.k === 'vac') body = drawVac(q, o.vacK);
      else if (q.k === 'sign') body = drawSign(q, o.sign || {});
      s += `<g data-term="${q.term}" style="cursor:help;opacity:${op.toFixed(3)}">${body}</g>`;
      if (q.f && !(o.noName || []).includes(id)) tags += nameTag({ ...q, op }, (o.names || {})[id] || {}); }
    return s + (o.links || '') + tags; }
  const seeLine = (a, b, k, c = C.blue) => (k > 0 ? line([a, mix(a, b, k)], { c, w: 2, dash: '6 5', head: k >= 1, op: .9 }) : '');
  const arc = (a, b, h = 80) => [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h], b];
  const fly = (pts, t, a, d) => along(pts, P(t, a, d));

  // ======================= ステップ =======================
  // ---- 図の中の説明：図と一緒に伸び縮みする札（窓の大きさが変わっても重ならない） ----
  // いまの動き（now の 1 つ）で出た札だけ、青い太い枠にする：ap で始まりの時刻を渡し、note がいまの動きの間かを見る（D-38・U-66）
  let BEAT = null, AT = null;
  const ap = (t, a, d = 400) => { AT = a; return P(t, a, d); };
  const fixed = (f) => function (t) { const u = UIK; UIK = 1; const n = (this && this.now) || []; let i = 0; while (i < n.length - 1 && t >= n[i + 1][0]) i++; BEAT = n.length ? [n[i][0], i < n.length - 1 ? n[i + 1][0] : Infinity] : null; try { return f.call(this, t); } finally { UIK = u; BEAT = null; AT = null; } };
  function note(x, y, w, title, lines, c, op = 1) { const on = BEAT && AT !== null && AT >= BEAT[0] && AT < BEAT[1]; AT = null; if (op <= .01) return ''; const h = 40 + lines.length * 25; let s = `<g data-note="1" style="opacity:${op.toFixed(3)}"><rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" rx="12" style="fill:var(--ink);opacity:.16"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" style="fill:var(--pn);stroke:${on ? 'var(--acc)' : 'var(--ink)'};stroke-width:${on ? 3.4 : 1.6}"/><rect x="${x + 12}" y="${y + 13}" width="6" height="18" rx="3" style="fill:${c}"/>` + T(x + 26, y + 29, title, { size: 17.5, w: 800 });
    lines.forEach((ln, i) => { const [tx, col] = Array.isArray(ln) ? ln : [ln]; s += T(x + 14, y + 55 + i * 25, tx, { size: 17, w: 600, fill: col || 'var(--ink)' }); }); return s + '</g>'; }
  const link = (a, b, da, db) => line([[a.x + da * a.s, a.y + 14], [b.x - db * b.s, b.y + 14]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 * Math.min(a.op, b.op) });

  // 1：AI とは何か（定義と具体例）
  const S_WHAT = { kind: 'intro', short: 'AI とは何か', title: 'AI とは：人の知的な働きを、コンピュータで実現する技術', cam: CAM, terms: [], dur: B(5) + 600,
    aim: 'AI は、認識・推論・判断など人の知的な働きをコンピュータで実現する技術',
    layout: { person: [160, 470, 1.02], photo: [490, 470, 1], phone: [830, 470, .98] },
    metrics: { app: 'カメラ', ai: '認識' },
    now: [[0, '結論：AI は、人の知的な働きを実現する技術', 'AI とは、人の知的な働きを、コンピュータで実現する技術です。知的な働きとは、認識・推論・判断などです。'], [B(1), '理由：見分けて決めるのは、人の頭の仕事', '写真を見て「ねこ」と決めるのは、人の頭の仕事です。同じ働きをコンピュータがするから、AI と呼びます。'], [B(2), '具体例：同じ写真をスマホに渡す', 'スマホに同じ写真を渡します。スマホには、色を表す数の並びとして入ります。'], [B(3), '具体例：AI が「ねこ」と答える', 'スマホの中の AI が、数の並びから特徴をつかみ、「ねこ」と答えを出します。'], [B(4), '結論：だから、この技術を AI と呼ぶ', '人の知的な働きをコンピュータで実現する技術が、AI（人工知能）です。ただし、統一された定義はありません。']],
    paras: [p('<b>結論：</b><b>AI（人工知能）</b>とは、見て何かを見分ける（認識）、手がかりから答えを導く（推論）、どうするか決める（判断）といった<b>人の知的な働きを、コンピュータで実現する技術</b>です。', 0),
      p('<b>理由：</b>人は、耳やひげの形を知っている猫とくらべて「ねこ」と決めます。これは頭を使う仕事です。同じ働きをコンピュータがするので、「人工の知能」と呼びます。', B(1)),
      p('<b>具体例：</b>スマホには、写真が色の数の並びとして入ります。AI はその数から特徴をつかみ、「ねこ」という答えを出します。', B(2)),
      p('<b>結論：</b>だから、AI は人の知的な働きを実現する技術です。ただし、<b>全員が一致する 1 つの定義はありません</b>。何を「知的」と考えるかが、研究者によって違うからです。', B(4))],
    callout: ['試験での問われ方', '「AI の定義は、専門家の間で統一されている」は誤りです。'],
    changes: [['+', 'AI の定義と、定義が 1 つに決まっていないこと']],
    // PREP：結論 → 理由 → 具体例（入力・答え）→ 結論
    draw: fixed((t) => { const pe = at('person'), fo = at('photo'), ph = at('phone'); if (!pe || !fo || !ph) return scene(t);
      let s = link(pe, fo, 82, 112) + link(fo, ph, 112, 98) + scene(t, { screen: () => (t < B(2) + 1200 ? screen('home', t) : screen('pic', t, { pic: 'cat' })) });
      if (t < B(1)) { const k = P(t, B(0), 1100), a = [pe.x, pe.y - 190], b = [ph.x, ph.y - 215], c = [(a[0] + b[0]) / 2, 90], q = (u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];
        if (k > 0) { const w = q(k); s += line(Array.from({ length: 25 }, (_, i) => q(k * i / 24)), { c: C.orange, w: 2.4, dash: '6 5', head: false, op: .8 }) + tag(w[0], w[1], '知的な働き', { dot: C.orange, size: 17 }); } }
      if (t >= B(1) && t < B(2)) s += seeLine([pe.x + 26, pe.y - 114], [fo.x - 60, fo.y - 100], P(t, B(1), 900), C.teal);
      if (t >= B(1)) s += tag(pe.x, 296, '判断：ねこ', { dot: C.teal, size: 17, op: P(t, B(1) + 900, 300) });
      if (t >= B(2) && t < B(2) + 1200) { const k = P(t, B(2), 1200); s += miniPhoto(along([[fo.x, fo.y - 10], [ph.x - 10, ph.y - 50]], k), lerp(fo.s, .5, k)); }
      if (t >= B(3)) s += tag(ph.x + 10, 246, '答え：ねこ', { dot: C.orange, size: 17, op: P(t, B(3), 400) });
      s += note(20, 50, 960, '結論　AI ＝ 人の知的な働きを、コンピュータで実現する技術', ['知的な働き：認識・推論・判断など'], C.orange, t >= B(4) ? ap(t, B(4), 1) : ap(t, B(0) + 1100, 400));
      if (t >= B(4)) s += T(420, 105, 'ただし、統一された定義はない', { size: 17, w: 700, fill: C.red, op: P(t, B(4), 500) });
      s += note(20, 130, 300, '理由　頭の仕事をするから', ['見分けて決めるのは頭の仕事', 'それをコンピュータがする'], C.teal, ap(t, B(1) + 1200, 400));
      s += note(350, 130, 300, '具体例　写真を渡す', ['スマホには、色を表す', '数の並びとして入る'], C.blue, ap(t, B(2) + 1200, 400));
      s += note(680, 130, 300, '具体例　AI が答える', ['数の並びから特徴を', 'つかみ「ねこ」と答える'], C.orange, ap(t, B(3) + 500, 400));
      return s; }) };

  // 2〜5 も PREP：結論 → 理由 → 具体例 → 結論（B-28・D-41）
  // 結論の札：図の一番上に出したままにし、最後の動きでもう一度青い枠にして、注意の 1 文 more を足す
  const concl = (t, end, title, line1, mx = 0, more = '', mc = C.red) => note(20, 50, 960, '結論　' + title, [line1], C.orange, t >= end ? ap(t, end, 1) : ap(t, B(0) + 1100, 400)) + (more && t >= end ? T(mx, 105, more, { size: 17, w: 700, fill: mc, op: P(t, end, 500) }) : '');

  // 2：4 つのレベル
  const LV = [['aircon', '具体例　単純な制御', ['決めた通りに動く', '例：エアコンの', '　　温度調節'], C.gray], ['e1', '具体例　古典的な AI', ['道や知識をたどり、', '答えを探す', '例：迷路・将棋'], C.yellow], ['e3', '具体例　機械学習', ['見本のデータから', '見分け方を学ぶ', '例：迷惑メール判定'], C.blue], ['e4', '具体例　深層学習', ['どこを見るか', '（特徴量）も学ぶ', '例：写真・声・翻訳'], C.teal]];
  const S_LEVEL = { kind: 'mech', short: '4つのレベル', title: 'AI と呼ばれる物は、4 つのレベルに分けられる', cam: CAM, dur: B(6) + 1800,
    aim: 'AI と呼ばれる物は、単純な制御・古典的な AI・機械学習・深層学習の 4 つに分けられる',
    layout: { aircon: [128, 378, .83], e1: [376, 372, .95], e3: [624, 372, .95], e4: [872, 372, .95] },
    metrics: { app: '—', ai: '4 つのレベル' },
    now: [[0, '結論：AI と呼ばれる物は、4 つのレベル', 'AI と呼ばれる物は、単純な制御・古典的な AI・機械学習・深層学習の 4 つのレベルに分けられます。'], [B(1), '理由：人が決める事の量が違うから', '分けるのは、人が決める事の量が違うからです。1 から 4 へ進むほど、人が決める事が減ります。'], [B(2), '具体例：レベル 1 は、決めた通りに動く', '人が決めた通りに動く、単純な制御プログラムです。例は、28 度を超えたら冷やすエアコン。'], [B(3), '具体例：レベル 2 は、道を試して答えを探す', '道を試して答えを探したり、専門家の規則をたどったりします。例は、迷路や将棋。'], [B(4), '具体例：レベル 3 は、見本から学ぶ', '見本のデータから、見分け方を学びます。どこを見るか（特徴量）は、おもに人が決めます。'], [B(5), '具体例：レベル 4 は、見る所も学ぶ', 'どこを見るか（特徴量）も、データから学びます。例は、写真・声・翻訳。'], [B(6), '結論：だから、4 つのレベルに分けられる', 'だから、4 つのレベルに分けられます。3 と 4 の分かれ目は特徴量です。4 の深層学習は、3 の機械学習の 1 つです。']],
    paras: [p('<b>結論：</b>AI と呼ばれる物は、<b>単純な制御プログラム・古典的な人工知能・機械学習・深層学習</b>の 4 つのレベルに分けられます。', 0),
      p('<b>理由：</b>人が決める事の量が違うからです。1 では手順を全て人が決めます。2 では規則を人が書き、3 では見る所を人が決め、4 では見る所もデータから学びます。', B(1)),
      p('<b>具体例：</b><b>1 単純な制御プログラム</b>は、「28 度を超えたら冷やす」のように決めた通りに動きます。家電の宣伝では、これも AI と呼ぶことがあります。<b>2 古典的な人工知能</b>は、道を試して答えを探す<b>探索</b>や、専門家の知識を規則にして答えを出す<b>推論</b>を使います。', B(2)),
      p('<b>具体例：</b><b>3 機械学習</b>は、見本のデータから見分け方を自分で作ります。ただし、どこに注目するか（<b>特徴量</b>）は、おもに人が決めます。<b>4 深層学習</b>（ディープラーニング）は、特徴量もデータから学びます。写真・声・翻訳・文章作りで広く使われています。', B(4)),
      p('<b>結論：</b>だから、AI と呼ばれる物は 4 つのレベルに分けられます。分かれ目は、<b>人が何を決め、何をデータから学ぶか</b>です。', B(6))],
    callout: ['3 と 4 の分かれ目', '特徴量を、おもに人が決めるのが 3、データから学ぶのが 4 です。なお、深層学習は機械学習の 1 つです。'],
    changes: [['+', '4 つのレベルと、その分かれ目（特徴量）']],
    draw: fixed((t) => { let s = scene(t, { eraU: (e) => t - B(e === 0 ? 3 : e + 2) - 300, cool: t > B(2) + 300 });
      LV.forEach(([id, h, ls, c], i) => { const q = at(id); if (q) s += tag(q.x, 222, 'レベル ' + (i + 1), { dot: c, size: 17, op: P(t, 200 + i * 400, 300) }); s += note(12 + i * 248, 446, 232, h, ls, c, ap(t, B(i + 2) + 1200, 400)); });
      s += concl(t, B(6), 'AI と呼ばれる物は、4 つのレベルに分けられる', '単純な制御・古典的な AI・機械学習・深層学習', 480, '4 の深層学習は、3 の機械学習の 1 つ');
      if (t >= B(1)) s += line([[60, 198], [60 + 880 * P(t, B(1), 1000), 198]], { c: C.orange, w: 3 });
      s += note(20, 122, 960, '理由　右へ行くほど、人が決める事が減るから', ['手順を全て決める → 規則を書く → 見る所を決める → 見本を渡して学ばせる'], C.teal, ap(t, B(1) + 1100, 400));
      return s; }) };

  // 3：AI効果
  const S_EFFECT = { kind: 'inside', short: 'AI効果', title: 'AI効果：仕組みが分かると「AI ではない」と思う', cam: CAM, dur: B(4) + 1200,
    aim: '仕組みが分かると、それは AI ではないと思ってしまう。これが AI効果',
    layout: { board: [200, 430, .8], phone: [510, 470, .98], person: [845, 470, 1.02] },
    metrics: { app: '文字の読み取り', ai: 'AI効果' },
    now: [[0, '結論：仕組みが分かると、AI と思わなくなる', '仕組みが分かると、「AI ではない」と思ってしまう。この心の動きを、AI効果と呼びます。'], [B(1), '理由：中身が、ただの計算に見えるから', '中では、字の形を数にして、線のどちら側かを計算しています。知能ではなく、ただの計算に見えるからです。'], [B(2), '具体例：知る前は「すごい、AI だ」', 'スマホが、看板の「出口」という字を読みました。仕組みを知らない人は「すごい、AI だ」と感じます。'], [B(3), '具体例：知った後は「AI ではない」', '中の仕組みを知ると、「ただの計算だ。AI ではない」と思い始めます。'], [B(4), '結論：だから、変わったのは人の見方', '仕組みが分かると、知能ではなく自動化だと思う。これが AI効果です。変わったのは人の見方で、技術は同じです。']],
    paras: [p('<b>結論：</b><b>仕組みが分かると、それは知能ではなく単なる自動化だと考えてしまう心の動き</b>を、<b>AI効果</b>と呼びます。', 0),
      p('<b>理由：</b>中の仕組みは、数の計算だからです。字を読む AI も、字の形を数にして、学んだ線のどちら側かを計算しています。知ってしまうと、不思議な知能には見えなくなります。', B(1)),
      p('<b>具体例：</b>スマホが看板の「出口」という字を読みました。仕組みを知らないと、「すごい、AI だ」と感じます。中の計算を知ると、「ただの計算だ。AI ではない」と思い始めます。', B(2)),
      p('<b>結論：</b>だから、AI効果で変わったのは人の見方で、<b>技術は同じ</b>です。', B(4))],
    callout: ['試験での問われ方', '「AI を使うと仕事が速くなること」は AI効果ではありません。人の感じ方についての言葉です。'],
    changes: [['+', 'AI効果：技術は同じで、人の見方が変わる']],
    draw: fixed((t) => { const pe = at('person'), ph = at('phone'), bd = at('board'); if (!pe || !ph || !bd) return scene(t);
      let s = link(bd, ph, 150, 98) + link(ph, pe, 98, 82) + scene(t, { names: { board: { f: 'スマホの中の仕組み' } }, board: { line: t >= B(1) ? lerp(.5, -Math.PI / 4, P(t, B(1), 1000)) : .5 }, screen: () => (t < B(2) ? screen('home', t) : screen('sign', t, { k: P(t, B(2) + 200, 500), fs: 21 })) });
      if (t >= B(3)) { const a = [pe.x - 34, pe.y - 116], b = [bd.x + 60, bd.y - 120], c = [(a[0] + b[0]) / 2, 172], q = (u) => [0, 1].map((n) => (1 - u) ** 2 * a[n] + 2 * u * (1 - u) * c[n] + u * u * b[n]), k = P(t, B(3), 900); if (k > .02) s += line(Array.from({ length: 25 }, (_, i) => q(k * i / 24)), { c: C.teal, w: 2.2, dash: '6 5', head: k >= 1, op: .9 }); }
      const say = t < B(1) ? (t < 800 ? ['「AI だ」', C.teal, P(t, 100, 300)] : ['「AI ではない」', C.red, P(t, 800, 300)]) : t < B(2) ? null : t < B(3) + 900 ? ['「すごい、AI だ」', C.teal, P(t, B(2) + 800, 300)] : ['「AI ではない」', C.red, P(t, B(3) + 900, 300)];
      if (say) s += tag(pe.x, 296, say[0], { dot: say[1], size: 17, op: say[2] });
      s += concl(t, B(4), 'AI効果 ＝ 仕組みが分かると「AI ではない」と思う心の動き', '知能ではなく、ただの自動化だと感じてしまう', 480, '変わったのは人の見方。技術は同じ');
      s += note(20, 130, 300, '理由　計算に見えるから', ['字の形を数にして、', '線のどちら側か計算'], C.teal, ap(t, B(1) + 1100, 400));
      s += note(350, 130, 300, '具体例　仕組みを知る前', ['看板の「出口」を読んだ', '→「すごい、AI だ」'], C.blue, ap(t, B(2) + 1200, 400));
      s += note(680, 130, 300, '具体例　仕組みを知った後', ['「ただの計算だ。', '　AI ではない」'], C.red, ap(t, B(3) + 1200, 400));
      return s; }) };

  // 4：ロボットとの違い
  const S_ROBOT = { kind: 'inside', short: 'ロボットとの違い', title: 'ロボットは体、AI は頭の働き', cam: CAM, dur: B(5) + 1200,
    aim: 'ロボットは動く体、AI は考える働き。同じ物ではない',
    layout: { robot: [168, 392, .96], phone: [500, 392, .77], vac: [832, 376, .95] },
    metrics: { app: '—', ai: '体と頭' },
    now: [[0, '結論：ロボットは体、AI は頭の働き', 'ロボットは動く体、AI は考える働きです。同じ物ではありません。'], [B(1), '理由：片方だけでも、成り立つから', 'AI の無いロボットも、体の無い AI もあります。片方だけでも成り立つので、別の物です。'], [B(2), '具体例：工場のロボットは、体だけ', '工場のロボットは、人が書いた手順で同じ動きをくり返します。AI が無くても動きます。'], [B(3), '具体例：チャットの AI は、頭だけ', '写真やチャットの AI には、動く体がありません。中で考えるだけです。'], [B(4), '具体例：掃除ロボットは、体と頭の両方', '掃除ロボットは両方を持ちます。まわりを感じ取り、判断し、行動する物を、エージェントと呼びます。'], [B(5), '結論：だから、ロボットと AI は別の物', 'ロボットは動く体、AI は考える働きです。エージェントには、体の無いソフトウェアだけの物もあります。']],
    paras: [p('<b>結論：</b><b>ロボット</b>は動く体を持つ機械、<b>AI は考える働き（ソフトウェア）</b>です。同じ物ではありません。', 0),
      p('<b>理由：</b>片方だけでも成り立つからです。AI の無いロボットも、体の無い AI もあります。', B(1)),
      p('<b>具体例：</b>工場で同じ動きをくり返すロボットは、人が書いた手順で動くので、AI が無くても働きます。反対に、写真やチャットの AI には体がありません。', B(2)),
      p('<b>具体例：</b>両方を合わせた物もあります。掃除ロボットは、まわりを感じ取り、よけ方を判断して動きます。このように、<b>まわりを感じ取り、判断して、行動する物</b>を<b>エージェント</b>と呼びます。', B(4)),
      p('<b>結論：</b>だから、ロボットと AI は別の物です。エージェントにも、体の無いソフトウェアだけの物があります。', B(5))],
    callout: ['試験での問われ方', 'ロボットの研究と AI の研究は、重なる所はあっても同じではありません。AI は、おもに目に見えない「考える」部分を扱います。'],
    changes: [['+', 'ロボットと AI の違い、エージェント']],
    draw: fixed((t) => { const ro = at('robot'), ph = at('phone'); if (!ro || !ph) return scene(t);
      const wave = t < 700 || (t >= B(2) && t < B(2) + 1100) ? Math.sin(t / 130) : 0;
      let s = scene(t, { noName: ['robot', 'phone', 'vac'], wave, screen: () => (t < B(3) ? screen('home', t) : screen('chat', t, { n: Math.min(2, 1 + Math.floor((t - B(3)) / 600)) })), vacK: P(t, B(4), 1300) });
      s += tag(ro.x, 228, '体', { dot: C.gray, size: 17, op: P(t, 100, 300) }) + tag(ph.x, 212, '頭の働き', { dot: C.orange, size: 17, op: P(t, 750, 300) });
      if (t >= B(1)) { const k = P(t, B(1), 800); s += line([[ro.x + 96, 396], [lerp(ro.x + 96, ph.x - 80, k), 396]], { c: C.red, w: 2.2, dash: '6 5', head: false }) + tag((ro.x + ph.x) / 2 + 4, 364, '別の物', { dot: C.red, size: 17, op: P(t, B(1) + 700, 300) }); }
      s += concl(t, B(5), 'ロボットは動く体、AI は考える働き', '同じ物ではない', 240, 'エージェント ＝ 感じ取り、判断し、行動する物（体の無い物もある）', C.green);
      s += note(20, 122, 960, '理由　片方だけでも成り立つから', ['AI の無いロボットも、体の無い AI もある'], C.teal, ap(t, B(1) + 1100, 400));
      s += note(20, 450, 296, '具体例　工場のロボット', ['体だけ。人が書いた手順で', '同じ動きをくり返す'], C.gray, ap(t, B(2) + 1200, 400));
      s += note(352, 450, 296, '具体例　チャットの AI', ['頭だけ。動く体は無く、', '中で考える'], C.orange, ap(t, B(3) + 1200, 400));
      s += note(684, 450, 296, '具体例　掃除ロボット', ['体と頭の両方。まわりを', '見て、よけ方を決めて動く'], C.green, ap(t, B(4) + 1300, 400));
      return s; }) };

  // 5：強い AI と弱い AI
  const S_STRONG = { kind: 'cost', short: '強い・弱いAI', title: '強い AI と弱い AI：今あるのは、決まった仕事の AI', cam: CAM, dur: B(4) + 1200,
    aim: '今ある AI は弱い AI。心を持つ強い AI は、実現していない',
    layout: { phone: [170, 474, .94], robot: [830, 462, 1.12] },
    metrics: { app: '写真', ai: '弱い AI' },
    now: [[0, '結論：今ある AI は、弱い AI', '心を持たず、道具として仕事をこなす AI を、弱い AI と呼びます。今ある AI は、これです。'], [B(1), '理由：心を持たず、道具として働くから', '今ある AI は、人のように心や意識を持ちません。学んだ仕事をこなす道具です。'], [B(2), '具体例：写真の AI は、猫を見分ける', '写真の AI は、写真の猫を見分けられます。これが、学んだ仕事です。'], [B(3), '具体例：でも、夕食は考えられない', '同じ AI に夕食を頼んでも、答えられません。猫が何かを、人のように分かっているわけでもありません。'], [B(4), '結論：だから、強い AI はまだ無い', '今あるのは弱い AI です。人のように心や意識を持ち、本当に理解する AI を強い AI と呼び、まだ実現していません。']],
    paras: [p('<b>結論：</b>今ある AI は、全て<b>弱い AI</b> です。弱い AI とは、心を持たず、知的な仕事をこなす道具としての AI です。', 0),
      p('<b>理由：</b>今ある AI は、人のように心や意識を持って理解しているのではなく、学んだ仕事をこなす道具だからです。', B(1)),
      p('<b>具体例：</b>写真の AI は、猫を見分けられます。でも「夕食を考えて」と頼んでも答えられません。猫が何かを、人のように分かっているわけでもありません。', B(2)),
      p('<b>結論：</b>だから、今あるのは弱い AI です。人のように心や意識を持ち、本当に理解する AI を<b>強い AI</b> と呼びます。考え方として論じられていますが、実現していません。', B(4))],
    callout: ['似た言葉との区別', '強い・弱いは「心や理解があるか」、汎用型・特化型は「できる仕事の広さ」の区別です。同じ意味で使う本もありますが、見る所が違います。'],
    changes: [['+', '強い AI・弱い AI と、汎用型・特化型']],
    draw: fixed((t) => { const ph = at('phone'), ro = at('robot'); if (!ph || !ro) return scene(t);
      let s = scene(t, { vis: { robot: .55 }, names: { robot: { f: '強い AI', sub: 'まだ実現していない' }, phone: { f: '弱い AI', sub: '今ある AI' } }, screen: () => (t < B(2) ? screen('home', t) : screen('pic', t, { pic: 'cat', k: P(t, B(2) + 200, 400) })) });
      const ask = (y, q, ok, k) => (k <= .01 ? '' : tag(318, y, q, { left: true, dot: ok ? C.green : C.red, size: 17, op: k }));
      if (t >= B(1)) s += tag(318, 300, '心・意識：無い', { left: true, dot: C.gray, size: 17, op: P(t, B(1), 500) });
      s += ask(352, '「何の写真？」→ 「ねこ」', true, P(t, B(2) + 700, 400)) + ask(404, '「夕食を考えて」→ できない', false, P(t, B(3) + 200, 400));
      s += tag(ph.x, 256, '今ある', { dot: C.orange, size: 17, op: P(t, 200, 400) });
      s += concl(t, B(4), '今ある AI は、弱い AI', '弱い AI：心を持たず、道具として仕事をこなす AI', 480, '強い AI は、まだ実現していない');
      s += note(20, 130, 300, '理由　道具として働くから', ['心や意識は持たず、学んだ', '仕事をこなす'], C.teal, ap(t, B(1) + 900, 400));
      s += note(350, 130, 300, '具体例　写真の AI', ['猫は見分けられる', ...(t >= B(3) + 900 ? [['夕食は考えられない', C.red]] : [])], C.blue, t >= B(3) + 900 ? ap(t, B(3) + 900, 1) : ap(t, B(2) + 1200, 400));
      s += note(680, 130, 300, '強い AI とは', ['人のように心や意識を', '持ち、本当に理解する AI'], C.purple, ap(t, B(4) + 500, 400));
      return s; }) };

  // 6：まとめ（5 つの要点を、図の物を 1 つずつ動かしながら振り返る。最後に右の欄へ一覧を出す）
  const MATOME = [['AI とは', '人の知的な働きを、コンピュータで実現する技術。統一された定義はない'],
    ['4 つのレベル', '単純な制御 → 古典的な AI → 機械学習 → 深層学習。3 と 4 の分かれ目は特徴量'],
    ['AI効果', '仕組みが分かると、知能ではなく自動化だと思う心の動き'],
    ['ロボットとの違い', 'ロボットは動く体、AI は考える働き。感じ取り、判断し、行動する物はエージェント'],
    ['弱い AI・強い AI', '今あるのは弱い AI。心を持つ強い AI は、実現していない']];
  const S_SUM = { kind: 'sum', short: 'まとめ', title: 'まとめ：AI とは何か、5 つの要点', cam: CAM, dur: B(4) + 1500,
    aim: 'AI とは何かを、定義・レベル・AI効果・ロボット・強い弱いの 5 つで言える',
    layout: { person: [130, 480, .92], phone: [370, 480, .88], e4: [620, 470, .95], robot: [870, 480, .92] },
    metrics: { app: '—', ai: 'まとめ' },
    now: [[0, '要点 1：AI とは', 'AI は、認識・推論・判断など、人の知的な働きをコンピュータで実現する技術です。統一された定義はありません。'],
      [B(1), '要点 2：4 つのレベル', '決めた通りに動く、探して答える、見本から学ぶ、見る所も学ぶ、の 4 つです。3 と 4 の分かれ目は特徴量です。'],
      [B(2), '要点 3：AI効果', '仕組みが分かると、知能ではなく自動化だと思う。これが AI効果です。変わったのは、人の見方です。'],
      [B(3), '要点 4：ロボットとの違い', 'ロボットは動く体、AI は考える働きです。感じ取り、判断し、行動する物を、エージェントと呼びます。'],
      [B(4), '要点 5：弱い AI と強い AI', '今ある AI は、心を持たない弱い AI です。心を持つ強い AI は、実現していません。']],
    paras: [p('<b>AI</b> は、人の知的な働きをコンピュータで実現する技術です。人が手順を書き切る普通のプログラムから、見る所まで自分で学ぶ深層学習まで、4 つのレベルに分けて考えると整理できます。', 0),
      p('言葉の取り違えにも気をつけます。<b>AI効果</b>は人の感じ方、<b>ロボット</b>は動く体、<b>強い AI</b> は心を持つ AI のことです。', B(2)),
      p('次の回では、レベル 3 の機械学習を小さく作り、見本から学ぶ様子を自分で動かして確かめます。', B(4))],
    callout: ['この回のまとめ', `<ol class="dl-matome">${MATOME.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`],
    changes: [['+', 'AI とは何かを、5 つの要点で説明できる']],
    draw: fixed((t) => { const ph = at('phone'), pe = at('person'), ro = at('robot'), dl = at('e4');
      let s = scene(t, { screen: () => (t < B(0) ? screen('home', t) : screen('pic', t, { pic: 'cat', k: P(t, B(0), 500) })), eraU: () => (t < B(1) ? -1 : Math.min(t - B(1), 1400)), wave: t >= B(3) && t < B(4) ? Math.sin((t - B(3)) / 200) * (1 - P(t, B(3) + 1000, 500)) : 0, names: { e4: {} } });
      if (dl) s += tag(dl.x, 562, '深層学習', { dot: C.teal, size: 17, op: dl.op, term: 'dl' });
      if (ph && t >= B(0) + 500) s += tag(ph.x, 288, t < B(4) + 300 ? '答え：ねこ' : '弱い AI', { dot: C.orange, size: 17, op: P(t, B(0) + 500, 300) });
      if (pe && t >= B(2)) s += tag(pe.x, 318, 'ただの計算だ', { dot: C.red, size: 17, op: P(t, B(2), 400) });
      if (ro && t >= B(3)) s += tag(ro.x, 306, '動く体', { dot: C.gray, size: 17, op: P(t, B(3) + 300, 400) });
      s += note(20, 56, 304, '① AI とは', ['人の知的な働きを、', 'コンピュータで実現'], C.orange, ap(t, B(0) + 1200, 400));
      s += note(348, 56, 304, '② 4 つのレベル', ['制御 → 古典的な AI', '→ 機械学習 → 深層学習'], C.blue, ap(t, B(1) + 1200, 400));
      s += note(676, 56, 304, '③ AI効果', ['仕組みが分かると、', 'AI ではないと思う'], C.red, ap(t, B(2) + 700, 400));
      s += note(184, 158, 304, '④ ロボットとの違い', ['ロボットは動く体、', 'AI は考える働き'], C.gray, ap(t, B(3) + 1000, 400));
      s += note(512, 158, 304, '⑤ 弱い AI・強い AI', ['今あるのは弱い AI。', ['強い AI はまだ無い', C.red]], C.purple, ap(t, B(4) + 700, 400));
      return s; }) };

  const STEPS = [S_WHAT, S_LEVEL, S_EFFECT, S_ROBOT, S_STRONG, S_SUM];
  withNow(STEPS); // 図の左上に「いま：〜」

  // ---- 「試す」「やってみる」「思い出す」の図も、「見る」と同じ濃い輪郭・同じ大きさで描く ----
  const inked = (f) => function (...a) { const u = UIK, k = INK; UIK = 1; INK = true; try { return f.apply(this, a); } finally { UIK = u; INK = k; } };
  const thing = (kind, x, y, s, t, o = {}) => { const ob = { x, y, s, op: 1, id: '', c: C.gray, ...o }; const u = o.u ?? 1e6;
    const body = kind === 'calc' ? drawCalc(ob, { disp: 2 }) : kind === 'aircon' ? drawAircon(ob, true, t) : kind === 'robot' ? drawRobot(ob, o.wave || 0) : kind === 'phone' ? drawPhone(ob, o.scr || screen('home', t))
      : drawEra({ ...ob, era: { maze: 0, line: 2, layers: 3 }[kind], c: { maze: C.gray, line: C.blue, layers: C.teal }[kind] }, t, kind === 'layers' ? t : u);
    return `<g data-term="${o.term || 'ai'}" style="cursor:help">${body}</g>`; };

  // ---- 試す：作り方を変えると、4 つのレベルのどれになるか ----
  const LEVELS = [null,
    { n: '1 単純な制御', head: 'calc', human: '手順を全部', ex: ['電卓', '同じ動きをくり返す工場のロボット'], c: C.gray },
    { n: '2 古典的な AI', head: 'maze', human: '規則や、探し方', ex: ['迷路を解くプログラム', '道を計算して荷物を運ぶロボット'], c: C.yellow },
    { n: '3 機械学習', head: 'line', human: '注目する所（特徴量）と見本', ex: ['迷惑メールの判定', '床の種類を学んだ掃除ロボット'], c: C.blue },
    { n: '4 深層学習', head: 'layers', human: '見本（特徴量は自分で学ぶ）', ex: ['写真に名前を付けるアプリ', '物を見分けてつかむロボット'], c: C.teal }];
  const levelOf = (q) => (q.data ? (q.feat ? 4 : 3) : q.find ? 2 : 1);
  const lab = { title: '作り方を変えて、どのレベルになるかを確かめる', cam: CAM, layout: {},
    intro: 'つまみは 0 が「しない」、1 が「する」です。1 つずつ動かして、レベルと、人が決める事の変わり方を見ます。',
    params: [{ k: 'find', label: '規則や探索で答えを探す', min: 0, max: 1, step: 1, v: 0, unit: '' }, { k: 'data', label: '見本のデータから学ぶ', min: 0, max: 1, step: 1, v: 0, unit: '' }, { k: 'feat', label: '特徴量も自分で学ぶ', min: 0, max: 1, step: 1, v: 0, unit: '' }, { k: 'body', label: '動く体を付ける', min: 0, max: 1, step: 1, v: 0, unit: '' }],
    results(q) { const l = LEVELS[levelOf(q)]; return [['レベル', l.n], ['人が決める事', l.human], ['体', q.body ? 'あり（ロボット）' : 'なし'], ['例', l.ex[q.body ? 1 : 0]], ['気づき', q.feat && !q.data ? '特徴量はデータから学ぶ物。「見本のデータから学ぶ」も 1 にする' : q.body ? '体を付けても、レベルは変わらない' : '—']]; },
    preds: [{ q: '「見本のデータから学ぶ」だけを 1 にすると、レベルは？', opts: ['2 古典的な AI', '3 機械学習', '4 深層学習'], ans: 1, why: 'データから学ぶので機械学習。特徴量は、まだ人が決めている。', tryit: '「見本のデータから学ぶ」だけを 1 にする' },
      { q: '「動く体を付ける」を 1 にすると、レベルは？', opts: ['1 つ上がる', '変わらない'], ans: 1, why: 'レベルは答えの出し方で決まる。体は、ロボットかどうかの話。', tryit: '「動く体を付ける」を 0 と 1 で比べる' }],
    draw: inked((q, t) => { const n = levelOf(q), l = LEVELS[n], hx = 250, bx = 750, y = 420;
      let s = line([[hx + 110, y + 14], [bx - 110, y + 14]], { c: 'var(--ink)', w: 1.8, head: false, op: .7 });
      s += thing(l.head, hx, y, n === 1 ? .95 : 1.3, t, { u: t }) + tag(hx, 540, '答えの出し方（頭）', { dot: l.c, size: 17 });
      s += q.body ? thing('robot', bx, y, 1.15, t, { term: 'robot', wave: Math.sin(t / 260) }) : thing('phone', bx, y + 10, .98, t, { term: 'phone' });
      s += tag(bx, 540, q.body ? 'ロボット（体あり）' : '動く体なし', { dot: C.gray, size: 17 });
      s += note(40, 40, 420, `レベル ${l.n}`, [`人が決める事：${l.human}`], l.c) + note(540, 40, 420, '例', [l.ex[q.body ? 1 : 0]], C.green);
      if (q.feat && !q.data) s += note(180, 122, 640, '特徴量だけは学べない', [['「見本のデータから学ぶ」も 1 にする', C.red]], C.red);
      return s; }) };

  // ---- やってみる：「AI 搭載」とうたう製品の説明を読み、レベルを判定する（この頁の中だけの模擬） ----
  const GOODS = [null,
    { n: 'エアコン', th: 'aircon', spec: ['室温が 28 度を超えたら冷やす。', '温度と動きは、人が決めた。'], lv: 1, why: '決めた通りに動くだけ。宣伝で AI と呼んでも、レベル 1' },
    { n: '迷惑メールよけ', th: 'line', spec: ['仕分け済みのメール 1 万通から学ぶ。', '注目する言葉は、人が選んだ。'], lv: 3, why: 'データから学ぶが、特徴量（注目する言葉）は人が選んだ' },
    { n: '料理の写真アプリ', th: 'phone', spec: ['写真 100 万枚から、見る所も', '自分で学び、料理の名前を当てる。'], lv: 4, why: '見る所（特徴量）もデータから学んでいる' },
    { n: '乗り換え案内', th: 'maze', spec: ['路線図の道を 1 つずつ試し、', '一番早く着く道を探す。'], lv: 2, why: '道を試して答えを探す（探索）。データからは学んでいない' },
    { n: '部品を置くロボット', th: 'robot', spec: ['決めた場所に部品を置く。', '手順は、全部人が書いた。'], lv: 1, why: '体はあるが、書かれた手順どおり。ロボットでも AI とは限らない' }];
  // 料理の写真（皿・ごはん・カレー・にんじん）
  const dish = `<rect x="0" y="0" width="${SW}" height="${SH}" rx="9" fill="#fbfaf7"/><rect x="${SW / 2 - 10}" y="5" width="20" height="4" rx="2" fill="#c9c5bb"/><g transform="translate(6 24)"><rect x="0" y="0" width="64" height="84" rx="5" fill="#e7d3b8"/><ellipse cx="32" cy="44" rx="29" ry="25" fill="#fffdf8" ${SK}/><path d="M32 24C14 24 9 38 11 47C14 60 26 63 32 63Z" fill="#fff" ${SK}/><path d="M32 24C50 24 55 38 53 47C50 60 38 63 32 63Z" fill="#b9742b" ${SK}/><circle cx="42" cy="38" r="4" fill="#e8852f" stroke="${INKC}"/><circle cx="44" cy="51" r="4" fill="#e8852f" stroke="${INKC}"/><rect x="35" y="43" width="7" height="6" rx="2" fill="#efd27a" stroke="${INKC}"/></g>`;
  const LVN = ['', '単純な制御', '古典的な AI', '機械学習', '深層学習'];
  const tr = { cam: [0, 0, 820, 600], layout: {}, ps: 'you@pc:~/ai$', who: '先輩', req: '「AI 搭載」と書いてある製品が 5 つ届いた。説明を読んで、4 つのレベルのどれかを判定して。1 単純な制御、2 古典的な AI、3 機械学習、4 深層学習。',
    cards: ['show 1', 'judge 1 4', 'show 2', 'show 3', 'show 4', 'show 5'], refs: [],
    tasks: [1, 2, 3, 4, 5].map((i) => ({ t: `製品 ${i} を判定する（show ${i} で読み、予想してから judge ${i} レベル）`, ok: (s) => !!s.f['g' + i] })),
    init: () => ({ lines: [{ o: '# この端末はこの頁の中だけの模擬。show 番号 で説明を読み、judge 番号 レベル で判定する', k: 'd' }], hist: [], f: {}, last: 1 }),
    metrics: () => ({ app: '—', ai: 'レベルの判定' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k });
      let m = /^show ([1-5])$/.exec(c);
      if (m) { const g = GOODS[+m[1]]; s.last = +m[1]; return { out: [o(`製品 ${m[1]}：${g.n}`), ...g.spec.map((x) => o(x, 'h')), o(`# 予想してから judge ${m[1]} レベル（1〜4）`, 'd')] }; }
      m = /^judge ([1-5]) ([1-4])$/.exec(c);
      if (m) { const g = GOODS[+m[1]], v = +m[2]; s.last = +m[1]; if (v === g.lv) { s.f['g' + m[1]] = true; return { out: [o(`正しい：レベル ${v} ${LVN[v]}`), o(`理由：${g.why}`, 'h')] }; }
        return { out: [o(`違う：レベル ${v} ${LVN[v]} ではない`, 'e'), o(v > g.lv ? 'ヒント：データから学んでいるか、見る所も学んでいるかを、説明の文で確かめる' : 'ヒント：人が決めていない事が、説明の文に書いてある', 'd')] }; }
      if (c === 'help') return { out: [o('show 番号（1〜5） ／ judge 番号 レベル（1〜4）。例：judge 1 4')] };
      return { out: [o('使えるのは show 番号 と judge 番号 レベル（help で例が出る）', 'e')] }; },
    draw: inked((s, t) => { const i = s.last || 1, g = GOODS[i], done = s.f['g' + i];
      let out = thing(g.th, 200, 455, g.th === 'maze' || g.th === 'line' ? 1.3 : 1, t, { term: g.th === 'robot' ? 'robot' : g.th === 'phone' ? 'phone' : 'ai', scr: dish, wave: Math.sin(t / 260) }) + tag(200, 560, `製品 ${i}：${g.n}`, { dot: C.blue, size: 18 });
      out += note(30, 60, 350, '説明の文', g.spec, C.blue) + (done ? tag(200, 200, `レベル ${g.lv} ${LVN[g.lv]}`, { dot: C.green, size: 18 }) : tag(200, 200, 'レベル：？', { dot: C.gray, size: 18 }));
      out += note(430, 60, 360, '4 つのレベル', ['1 決めた通りに動く', '2 道や規則をたどって探す', '3 データから学ぶ', '4 見る所（特徴量）も学ぶ'], C.orange);
      out += note(430, 250, 360, '判定した製品', [1, 2, 3, 4, 5].map((k) => [`${k} ${GOODS[k].n}：${s.f['g' + k] ? 'レベル ' + GOODS[k].lv : '？'}`, s.f['g' + k] ? C.green : 'var(--mut)']), C.green);
      return out; }) };

  const quiz = [{ k: 'pick', q: 'AI の定義について、正しいのは？', opts: ['専門家の間で 1 つに統一されている', '専門家の間でも統一されていない', '深層学習を使う物だけを AI と呼ぶ'], ans: 1, why: '何を「知的」と考えるかが研究者で違い、統一された定義は無い。' },
    { k: 'order', q: '4 つのレベルを、1 から順に並べる', items: ['単純な制御プログラム', '古典的な人工知能', '機械学習', '深層学習'], shuffled: ['機械学習', '単純な制御プログラム', '深層学習', '古典的な人工知能'], why: '後のレベルほど、人が決める事が減る。' },
    { k: 'pick', q: '機械学習のうち、深層学習の特徴は？', opts: ['人が全ての規則を書く', '特徴量もデータから学ぶ', 'データを使わない'], ans: 1, why: '深層学習は、どこに注目するか（特徴量）もデータから学ぶ。' },
    { k: 'pick', q: 'AI効果の説明として、正しいのは？', opts: ['AI で仕事が速くなること', '仕組みが分かると、AI ではないと思うこと', 'AI が人の知能を超えること'], ans: 1, why: 'AI効果は、人の感じ方についての言葉。技術は変わっていない。' },
    { k: 'pick', q: 'ロボットと AI の違いとして、正しいのは？', opts: ['ロボットには、必ず AI が入っている', 'ロボットは動く体、AI は考える働き', 'AI には、必ず動く体がある'], ans: 1, why: '書かれた手順だけで動くロボットも、体の無い AI もある。' },
    { k: 'pick', q: '強い AI の説明として、正しいのは？', opts: ['計算が速い AI', '心や意識を持ち、本当に理解する AI', '1 つの仕事だけが得意な AI'], ans: 1, why: '強い AI は、心や理解があるかの話。今ある AI は弱い AI。' },
    { k: 'pick', q: 'エージェントの説明として、正しいのは？', opts: ['人の質問に、文で答える物だけを指す', 'まわりを感じ取り、判断して、行動する物', '必ず、動く体を持つ機械'], ans: 1, why: '感じ取り、判断し、行動する物がエージェント。体の無い、ソフトウェアだけの物もある。' },
    // 発表できる所まで（B-32・U-73）：1 分の説明を PREP で組み立てる・聞き手の質問に答える
    { k: 'order', role: 'talk', q: 'セミナーで「AI とは何か」を 1 分で説明する。結論 → 理由 → 具体例 → 結論 の順に並べる', items: ['AI は、人の知的な働きをコンピュータで実現する技術です', '見分けて決めるのは人の頭の仕事で、それをコンピュータがするからです', '例えば写真のアプリは、特徴をつかんで「ねこ」と答えます', 'だから AI と呼びます。ただし、統一された定義はありません'], shuffled: ['例えば写真のアプリは、特徴をつかんで「ねこ」と答えます', 'だから AI と呼びます。ただし、統一された定義はありません', 'AI は、人の知的な働きをコンピュータで実現する技術です', '見分けて決めるのは人の頭の仕事で、それをコンピュータがするからです'], why: '結論を先に言うと、聞き手は残りを「そのわけ」として聞ける。' },
    { k: 'pick', role: 'qa', q: '聞き手の質問「うちのエアコンにも AI と書いてあります。本物の AI ですか」。一番よい答えは？', opts: ['はい。書いてあるので、深層学習を使っています', '決めた通りに動くだけなら、単純な制御です。データから学ぶかを、製品の説明で確かめましょう', 'いいえ。家電に AI が入ることはありません'], ans: 1, why: '結論 → 確かめ方の順で答え、分からない事を言い切らない。' }];
  const drawQuiz = inked((t) => thing('phone', 260, 420, 1.15, t, { term: 'phone' }) + thing('robot', 700, 420, 1.25, t, { term: 'robot', wave: Math.sin(t / 260) }) + tag(260, 540, 'スマホ', { dot: C.orange, size: 17 }) + tag(700, 540, 'ロボット', { dot: C.gray, size: 17 }) + note(270, 70, 460, 'AI とは何か', ['まとめの 5 つの要点を思い出して答える'], C.orange));

  const TERMS = {
    ai: { t: 'AI（人工知能）', m: ['AI', '人工知能'], d: '人が頭を使ってする仕事（見分ける・聞き取る・訳す・書く など）を、コンピュータにさせる技術の総称。' },
    input: { t: '入力', m: [], d: 'AI が受け取る物。写真・声・質問の文など。' },
    output: { t: '出力', m: [], d: 'AI が返す物。名前・文字・答えの文など。' },
    rule: { t: '規則', m: ['規則'], d: '「もし〜なら〜」と人が書いた決まり。1980 年代の AI はこれで作った。' },
    ml: { t: '機械学習', m: ['機械学習'], d: '規則を人が書く代わりに、正解の付いた見本から見分け方を作る方法。' },
    dl: { t: '深層学習', m: ['深層学習'], d: '機械学習の 1 つ。計算を何層も重ねて、写真や声を扱う。' },
    genai: { t: '生成 AI', m: [], d: '文・画像・音などを新しく作る AI。チャットの AI がこれ。' },
    narrow: { t: '特化型 AI', m: ['特化型 AI', '特化型'], d: '決まった 1 つの仕事だけをする AI。今ある AI はすべてこれ。' },
    general: { t: '汎用型 AI', m: ['汎用型 AI', '汎用型'], d: '人のように、初めての仕事も含めて何でもこなす AI。まだ無い。' },
    nest: { t: '入れ子', m: [], d: '大きな台の上に小さな台が載る形。下の広い台ほど広い言葉。' },
    program: { t: 'プログラム', m: ['プログラム'], d: 'コンピュータにさせることを、人が手順として書いた物。電卓や時計がそう。' },
    sample: { t: '見本', m: ['見本'], d: '正解の付いたデータ。AI はこれから学ぶ（「ねこ」と書いた猫の写真など）。' },
    model: { t: 'モデル', m: [], d: '見本から学んで作った見分け方（答え方）。猫と犬を分ける線など。' },
    train: { t: '学習', m: [], d: '見本を使って、外れが減るように見分け方を直し、モデルを作ること。' },
    infer: { t: '推論', m: [], d: 'できたモデルを使って、新しい入力に答えること。' },
    search: { t: '探索', m: ['探索'], d: '道を 1 つずつ試して、答えにたどり着くやり方。迷路やパズルで使った。' },
    aieffect: { t: 'AI効果', m: ['AI効果'], d: '仕組みが分かると、それは知能ではなく単なる自動化だと思ってしまう、人の心の動き。' },
    feature: { t: '特徴量', m: ['特徴量'], d: '見分ける時に注目する所を、数で表した物。耳の形やひげの有無など。' },
    agent: { t: 'エージェント', m: ['エージェント'], d: 'まわりを感じ取り、判断して、行動する物。体のある物も、ソフトウェアだけの物もある。' },
    robot: { t: 'ロボット', m: ['ロボット'], d: '動く体を持つ機械。AI が無くても、書かれた手順で動ける。' },
    weak: { t: '弱い AI', m: ['弱い AI'], d: '心は持たず、知的な仕事をこなす道具としての AI。今ある AI はこれ。' },
    strong: { t: '強い AI', m: ['強い AI'], d: '人のように心や意識を持ち、本当に理解する AI。実現していない。' },
    // 図の物だけの言葉（本文では印を付けない。乗せると説明が出る）
    phone: { t: 'スマホ', m: [], d: '手で持つ小さなコンピュータ。中で、いくつもの AI がアプリとして働いている。' },
    cat: { t: '猫（写す物）', m: [], d: 'カメラで撮る物。写真のアプリの入力になる。' },
    person: { t: '人', m: [], d: '見て・聞いて・考える人。スマホに話しかけたり、質問を書いたりもする。' },
    sign: { t: '看板', m: [], d: '字が書いてある板。翻訳のカメラの入力になる。' },
    bear: { t: 'くまのぬいぐるみ', m: [], d: '見本に無かった物。写真の AI が「ねこ」と間違えた。' }
  };

  LESSONS.push({ terms: TERMS, termAlias: {}, id: 'ai-001', tab: 'AI とは何か', color: C.orange,
    kick: 'AI・機械学習 ・ 第 1 回 ／ 全 251 回', title: 'AI とは何か',
    goal: 'AI の定義・4 つのレベル・AI効果・ロボットとの違い・強い AI と弱い AI を、例を挙げて説明できる',
    metrics: [{ k: 'app', label: '開いているアプリ（AI）' }, { k: 'ai', label: 'AI の働き' }],
    legend: [['人', C.teal], ['入力', C.blue], ['AI がしていること', C.orange], ['出力', C.green], ['誤り', C.red]],
    matome: MATOME, // 「思い出す」の結果の画面にも出す（host.js。U-67）
    beat: true, // 1 つ動くたびに止まり、右の欄はその動きの短い文だけにする（host.js。D-38・U-66）
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: {},
    note: 'AI ＝ 人の知的な働きをコンピュータで実現する技術。定義は 1 つに決まっていない' });
})();
