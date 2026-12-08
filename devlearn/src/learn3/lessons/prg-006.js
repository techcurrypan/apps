// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= prg-006：同じ物を指す変数（JavaScript のメモリ）—— 見せ方の型：memory。試作 learn11 の mem.js を写して始めた（learn-standard.md 22.3）。
// 図と動きは mem.js のまま、本文・コード・言葉を JavaScript に直した。数と出力は Node.js v24.19.0（V8 13.6）で走らせて取った（確認日 2026-12-03）：
//   %DebugPrint：[1, 2] は FixedArray[2]（COW）、push(3) の後 FixedArray[20]、concat([4]) は FixedArray[4]、[4] は FixedArray[1]、[] は FixedArray[0]、d.push(d) の後 FixedArray[17]、[...a]・a.slice() は長さちょうど
//   席の数の式は V8 の src/objects/js-objects.h の NewElementsCapacity：old + (old >> 1) + 16（3 + 1 + 16 = 20、1 + 0 + 16 = 17。計算で確かめた）
//   [1, 2, 3] + [4] は "1,2,34"。WeakRef で見ると、自分を指す配列は d = null の後 gc() で片付いた（--expose-gc）。対話の出力は node -i の物
(() => {
  const p = (h, at) => ({ h, at });
  const CODE = ['let a = [1, 2]', 'let b = a', 'b.push(3)', 'console.log(a)', '', 'function add(xs) {', '  xs = xs.concat([4])', '  return xs', '}', 'let c = add(a)', 'a = null', 'b = null', '', 'let d = []', 'd.push(d)', 'd = null'];
  const CX = 28, CW = 300, LY = (n) => 70 + (n - 1) * 31;
  const FX = 346, FW = 240, OX = 614, OW = 366;
  const FY = { mod: 52, add: 330 }; const OY = { L1: 104, L2: 284, T: 462, L3: 104 };
  const ID = { L1: '#1', T: '#2', L2: '#3', L3: '#4' }; // できた順（判定 1 回目：一時の [4] が先にできる）
  // 指す矢印が 0 本の物の札（JavaScript では、辿れなくなった物は GC が回った時に片付く）
  const FREED = '参照 0 ・ 辿れない';
  // 今のステップの時刻（矢印の上の点を流すため。下の steps の draw を包んで入れる）
  let STEP_T = 0;
  // 見るのステップを描く間は true：線の上の点は flow: true の矢印だけに流す（23.2。試す・思い出すの絵は今のまま全ての矢印に流す）
  let ONLY = false;
  const flows = (o) => (ONLY ? o.flow === true : o.flow !== false);
  const rowY = (f, i) => FY[f] + 50 + i * 42;
  const anchor = (k) => ANC[k] || [OX, OY[k] + 90];
  function curve(a, b, c, k = 1, o = {}) { const [x1, y1] = a, [x2, y2] = b; const dx = Math.max(40, (x2 - x1) * .45);
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    // 引き終えた矢印の上を、点が名前から物へ流れ続ける（learn-standard.md「線の上を点が流れ続ける」。STEP_T はステップの時刻）
    const bz = (u) => { const v = 1 - u; return [v * v * v * x1 + 3 * v * v * u * (x1 + dx) + 3 * v * u * u * (x2 - dx) + u * u * u * x2, v * v * v * y1 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y2]; };
    let dots = ''; if (k > .97 && flows(o)) for (let j = 0; j < 3; j++) { const [qx, qy] = bz(((STEP_T / 1600) + j / 3) % 1); dots += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="${(6.5 * UIK).toFixed(1)}" style="fill:${c};stroke:var(--ink);stroke-width:${UIK.toFixed(2)}"/>`; }
    return `<path d="${d}" pathLength="1" style="fill:none;stroke:${c};stroke-width:${o.w || 2.4};stroke-dasharray:1;stroke-dashoffset:${(1 - k).toFixed(3)};opacity:${o.op ?? 1};stroke-linecap:round"/>` + (k > .97 ? `<g style="opacity:${o.op ?? 1}">${head(x2, y2, 0, c, 10)}${dots}</g>` : ''); }
  // 自分を指す矢印：席から台の下を回り、台の左の端へ戻る（線の上を点が流れる）
  function loop(a, b, c, k = 1, o = {}) { const [x1, y1] = a, [x2, y2] = b; const p1 = [x1 + 60, y1 + 170], p2 = [x2 - 110, y2 + 70];
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    const bz = (u) => { const v = 1 - u; return [v * v * v * x1 + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * x2, v * v * v * y1 + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * y2]; };
    let dots = ''; if (k > .97 && flows(o)) for (let j = 0; j < 3; j++) { const [qx, qy] = bz(((STEP_T / 1600) + j / 3) % 1); dots += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="${(6.5 * UIK).toFixed(1)}" style="fill:${c};stroke:var(--ink);stroke-width:${UIK.toFixed(2)}"/>`; }
    const [hx, hy] = bz(.97), ang = Math.atan2(y2 - hy, x2 - hx);
    return `<path d="${d}" pathLength="1" style="fill:none;stroke:${c};stroke-width:2.4;stroke-dasharray:1;stroke-dashoffset:${(1 - k).toFixed(3)};opacity:${o.op ?? 1};stroke-linecap:round"/>` + (k > .97 ? `<g style="opacity:${o.op ?? 1}">${head(x2, y2, ang, c, 10)}${dots}</g>` : ''); }
  function code(cur, done = [], out = []) { let s = slab(CX, 20, CW, ONLY ? 530 : 552, { c: '#3a3f4a', fill: '#16181d', stroke: '#2a2e36', d: 9, r: 16 }) + T(CX + 16, 42, 'main.js', { size: 12, w: 700, mono: true, fill: '#8a93a3' });
    const curs = [].concat(cur || []);
    CODE.forEach((ln, i) => { const n = i + 1, y = LY(n); const on = curs.includes(n);
      if (on) s += R(CX + 6, y - 19, CW - 12, 28, { r: 6, fill: 'rgba(217,162,27,.22)', stroke: C.yellow, sw: 1.5 });
      s += T(CX + 30, y, n, { a: 'end', size: 12, mono: true, fill: '#5f6775' }) + T(CX + 42, y, ln, { size: 15, mono: true, w: on ? 700 : 400, fill: on ? '#fff' : done.includes(n) ? '#c9d1dc' : '#8a93a3' }); });
    out.forEach(([txt, n, op]) => { s += `<g style="opacity:${op ?? 1}">${R(CX + 160, LY(n) - 18, 128, 26, { r: 6, fill: '#2b3a2f', stroke: C.green, sw: 1 })}${T(CX + 224, LY(n), '→ ' + txt, { a: 'middle', size: 13, mono: true, w: 700, fill: '#9fd3a8' })}</g>`; });
    return s; }
  // フレーム：等角の板。名前は板の上に立つ札、矢印はその頭から出る
  const FS = .78, VC = [C.blue, C.orange, C.green];
  const fctr = (f, dy = 0) => [FX + FW / 2 + 10, FY[f] + 120 + dy];
  const varTop = (f, i, dy = 0) => { const [cx, cy] = fctr(f, dy); return localProj(cx, cy, FS)(-75 + i * 75, 15, 12 + 34); };
  function frameCard(f, vars, o = {}) { const [cx, cy] = fctr(f, o.dy || 0); const L = localProj(cx, cy, FS); let s = `<g style="opacity:${o.op ?? 1}">`;
    s += rprism(rrectPts(-130, -75, 260, 150, 26), 0, 12, o.hl ? C.blue : C.gray, { topPct: o.hl ? 16 : 8 }, L);
    vars.forEach((v, i) => { const c = v.c || VC[i % 3]; const vo = v.op ?? 1; s += `<g style="opacity:${vo}">` + rprism(rrectPts(-75 + i * 75 - 20, 15 - 20, 40, 40, 9, 3), 12, 34, c, { topPct: v.hl ? 40 : 24, shadow: false }, L);
      const tp = varTop(f, i, o.dy || 0); s += T(tp[0], tp[1] - 12, v.n, { a: 'middle', size: 19, w: 800, mono: true, halo: true });
      if (v.val !== undefined) s += badge(tp[0] + (v.vx || 0) * UIK, tp[1] - 14 - 30 * UIK, v.val, C.gray, { center: true, mono: true, size: 12.5 }); s += '</g>'; });
    const bp = L(130, 75, 12); s += tag(bp[0] - 40, bp[1] + 22, f === 'mod' ? 'フレーム（一番外）' : 'フレーム add()', { size: 13.5, dot: o.hl ? C.blue : C.gray, mono: true });
    return s + '</g>'; }
  // リストの物：等角の台に、立方体のマスが並ぶ
  // ステップのカメラ：物の並びは mem.js のまま、図の窓を物で埋めるように少し寄せる（左右の端の物が切れない所まで。試作と比べる Q-2）
  const CAM = [20, 0, 975, 585];
  // 実況（左上の「いま：〜」）を持つステップのカメラ：上に 30 空け、見出しを 40 へ下げ、コードの板を 22 短くして下を 560 で切る。
  // 実況の札がコードの板と見出しに重ならず、物の大きさ（Q-1）と図の埋まり方（Q-2）は CAM とほぼ同じ（23.3）
  const CAMN = [20, -30, 975, 590];
  const OS = .84, ANC = {}, SEAT0 = {};
  function objCard(k, o) { const capAll = o.cap ?? o.vals.length; const cap = capAll > 8 ? 7 : capAll; const more = capAll - cap; const freed = (o.ref === 0 && !o.fresh) || !!o.unreach; const Lc = (more ? 8 : Math.max(1, cap)) * 44;
const cx = OX + OW / 2 - 30, cy = OY[k] + 66 + (o.dy || 0); const L = localProj(cx, cy, OS);
    const c = freed ? C.red : o.hl ? C.blue : C.gray; let s = `<g style="opacity:${o.op ?? 1};cursor:help" data-term="list">`;
    s += rprism(rrectPts(-Lc / 2 - 14, -34, Lc + 28, 68, 18), 0, 12, c, { topPct: o.hl ? 16 : 8, dash: freed ? `${6 * UIK} ${5 * UIK}` : undefined }, L);
    for (let i = 0; i < cap; i++) { const x = -Lc / 2 + 22 + i * 44; const used = i < o.vals.length; const v = o.vals[i];
      if (used) { s += rprism(rrectPts(x - 17, -17, 34, 34, 7, 3), 12, 26, o.newIdx === i ? C.blue : C.yellow, { topPct: 34, shadow: false }, L); const tp = L(x, 0, 38);
        s += v === '↺' ? `<circle cx="${tp[0]}" cy="${tp[1]}" r="6" style="fill:${C.purple};stroke:var(--ink);stroke-width:1"/>` : T(tp[0], tp[1] + 6, v, { a: 'middle', size: 16, w: 800, mono: true, halo: true }); }
      else s += `<polygon points="${ptsS(rectPts(x - 15, -15, 30, 30).map((q) => L(q[0], q[1], 12)))}" style="fill:none;stroke:var(--dim);stroke-width:${1.2 * UIK};stroke-dasharray:${4 * UIK} ${3 * UIK}"/>`; }
    if (more) { const mp = L(-Lc / 2 + 22 + 7 * 44, 0, 12); s += T(mp[0], mp[1] + 5, `＋${more}`, { a: 'middle', size: 13, w: 800, mono: true, fill: 'var(--mut)', halo: true }); }
    const tpt = L(-Lc / 2 - 14, -34, 12), rpt = L(Lc / 2 + 14, -34, 12), bpt = L(Lc / 2 + 14, 34, 12);
    // 上の札の段：名前・長さ・席の札と、指す矢印の数の札を 1 段に並べる（図の右の端を越えない）
    const tagTxt = `配列 ${o.id ?? ID[k]} ・ 長さ ${o.vals.length} ・ 席 ${capAll}`, refTxt = freed ? (o.ref ? `参照 ${o.ref} ・ 辿れない` : FREED) : `参照 ${o.ref}`;
    const tagW = tw(tagTxt, 12.5 * UIK) + 32 * UIK, refW = tw(refTxt, 13 * UIK) + 18 * UIK, gap = 8 * UIK;
    // 札の字は見積もり（tw）より広く描かれる字の形がある（等幅の字の中の かな・漢字）。参照の札は見積もりの 1.1 倍の先に置き、字を隠さない
    const tagSpan = tagW * 1.1;
    const rx0 = Math.min(tpt[0] - 95 * UIK, 992 - tagSpan - gap - refW), ry = tpt[1] - 22;
    s += tag(rx0, ry, tagTxt, { size: 12.5, dot: c, left: true });
    s += badge(rx0 + tagSpan + gap, ry, refTxt, freed ? C.red : o.ref > 1 ? C.orange : o.ref === 0 ? C.gray : C.green, { size: 13 });
    // 下の札：空きの席と、次の push で置き場を取り直すか（下に別の物の札が来るステップでは foot: false）
    const foot = (o.foot ?? true) && capAll > 1;
    if (foot) s += T(L(-Lc / 2 - 14, 34, 12)[0] + 24, bpt[1] + 22, `空き ${capAll - o.vals.length} ・ 次の push は${capAll > o.vals.length ? '取り直さない' : '取り直す'}`, { size: 12.5, w: 700, fill: 'var(--mut)', halo: true });
    if (o.note) s += capAll <= 2 ? badge(bpt[0] + 14, bpt[1] - 22, o.note, o.noteC || C.blue, { size: 12.5 }) : badge(Math.min(bpt[0] - 10, 992 - tw(o.note, 12.5 * UIK) - 18 * UIK), bpt[1] + (foot ? 48 : 14) + (o.noteDy || 0), o.note, o.noteC || C.blue, { size: 12.5 });
    ANC[k] = L(-Lc / 2 - 14, 34, 6); SEAT0[k] = L(-Lc / 2 + 22, 0, 38);
    return s + '</g>'; }
  const ptr = (f, i, k, c = C.blue, prog = 1, o = {}) => curve(varTop(f, i, o.dy || 0), o.to || anchor(k), c, prog, o);
  // 実況の札は左上に出るので、その下になるスタックの見出しだけを 40 へ下げる（ヒープの見出しは札の右なのでそのまま）
  function heads() { return T(FX, ONLY ? 40 : 18, 'スタック（名前の置き場）', { size: 12, w: 700, fill: 'var(--mut)' }) + T(OX, 18, 'ヒープ（物の置き場）', { size: 12, w: 700, fill: 'var(--mut)' }); }
  const L12 = { vals: ['1', '2'], cap: 2 }, L123 = { vals: ['1', '2', '3'], cap: 20 };
  // 置き場を取り直す動き（V8 は新しい置き場を一度に取り、中身を写す）：a から 1.2 秒の真ん中で席の数が c0 → c1 に一度で替わり、
  // その間、物は薄くなってまた濃くなる（取り直して写す）。数え上げはしない（席 14 のような途中の数は無い）
  const capGrow = (t, a, c0, c1) => (t < a + 600 ? c0 : c1);
  const regrowOp = (t, a) => 1 - .55 * Math.sin(Math.PI * P(t, a, 1200));

  // 23.2：同じ時に動く物は 1 つ（1.2 秒で動き、0.4 秒空けて次）。線の上の点は、いま通っている矢印だけ（ptr の flow: true）
  const steps = [
    { kind: 'problem', short: '問題', title: 'b に足したのに、a も変わった', cam: CAMN, dur: 6400,
      metrics: { objs: '1', ref: '2', frames: '1', heap: '20' },
      now: [[0, '2 行目：b も a と同じ物を指す'], [1600, '3 行目：席を 20 に取り直す'], [3200, '3 が 3 つ目の席に入る'], [4800, '4 行目：a を出すと [ 1, 2, 3 ]']],
      paras: [p('<code>let a = [1, 2]</code>、<code>let b = a</code>、<code>b.push(3)</code>。<code>console.log(a)</code> は <code>[ 1, 2, 3 ]</code> を出す。b にしか足していないのに。', 0),
        p('答えは図の右側にある。<b>a と b は同じ 1 つの物を指す 2 つの名前</b>で、物はヒープに 1 つしかない。', 3200),
        p('このレッスンで答える問い：<b>名前と物はどこにあり、いつ物が増え、いつ片付くのか。</b>', 4800)],
      callout: ['ポイント', 'JavaScript の <code>=</code> は、配列を「写す」のではなく「名前を物に結ぶ」。同じ物に名前が何個付いても、物は 1 つ。'],
      changes: [['+', 'a・b → 同じ配列'], ['~', '配列 [1, 2] → [1, 2, 3]']],
      draw(t) { const ln = t < 1600 ? 2 : t < 4800 ? 3 : 4; let s = code(ln, [1, 2, 3, 4].filter((n) => n < ln), t >= 4800 ? [['[ 1, 2, 3 ]', 5, P(t, 4800, 1200)]] : []) + heads();
        s += frameCard('mod', [{ n: 'a' }, { n: 'b', op: P(t, 0, 400) }]);
        s += objCard('L1', t < 1600 ? { ...L12, ref: t < 400 ? 1 : 2 } : { vals: t >= 4400 ? ['1', '2', '3'] : ['1', '2'], cap: capGrow(t, 1600, 2, 20), ref: 2, newIdx: t >= 4400 ? 2 : -1, hl: t < 4800, op: regrowOp(t, 1600) });
        if (t >= 3200 && t < 4400) s += badge(OX + 14 + 2 * 42 + 19, OY.L1 + 57 - 40 * (1 - P(t, 3200, 1200)), '3', C.blue, { center: true, mono: true, size: 14 });
        s += ptr('mod', 0, 'L1', C.blue, 1, { flow: t >= 4800 }) + ptr('mod', 1, 'L1', C.orange, P(t, 400, 1000), { flow: t < 1400 });
        if (t >= 1600 && t < 2800) s += pulse(OX + 180, OY.L1 + 57, t, C.orange, 30);
        if (t >= 4800) s += pulse(OX + 40, OY.L1 + 57, t, C.orange, 24);
        return s; } },
    { kind: 'mech', short: '名前と物', title: '1 行目：物をヒープに作り、名前を結ぶ', cam: CAMN, dur: 4800,
      metrics: { objs: '1', ref: '1', frames: '1', heap: '2' },
      now: [[0, '[1, 2] の物をヒープに作る'], [1600, '名前 a をフレームに置く'], [3200, 'a から物へ矢印を引く（1 本）']],
      paras: [p('<code>[1, 2]</code> を評価すると、<b>ヒープ</b>に配列の物が 1 つできる。物は長さと、要素を入れる席の並びを持つ。', 0),
        p('次に <code>a</code> という<b>名前</b>が、今のフレーム（一番外）に置かれ、物を指す。名前の側には物の在りか（番地）しか入っていない。', 1600),
        p('物を指す矢印は <span class="n">1</span> 本。席の数は <span class="n">2</span> で、長さとちょうど同じ。', 3200)],
      callout: ['知っておくと便利', '中の 1 と 2 のような小さな整数は、物を作らずに席の中へ直に書かれる。文字列や配列は物で、席には在りかが入る。'],
      changes: [['+', '配列の物（#1・矢印 1）'], ['+', '名前 a']],
      deep: '<p>V8（Node.js v24.19.0 の中。版 13.6）の配列 <code>JSArray</code> は、長さ <code>length</code> と要素の置き場 <code>elements</code>（<code>FixedArray</code>）を持つ。<code>%DebugPrint([1, 2])</code> は <code>FixedArray[2]</code> と <code>PACKED_SMI_ELEMENTS (COW)</code> を出した。SMI は席に直に書く小さな整数、COW は書き換えるまで置き場を共有する印。</p>',
      draw(t) { let s = code(1) + heads(); s += objCard('L1', { ...L12, ref: t > 3200 ? 1 : 0, fresh: t < 3200, op: P(t, 0, 1200), note: t < 3200 ? 'できたて' : '', noteC: C.green });
        s += frameCard('mod', [{ n: 'a', op: P(t, 1600, 1200) }]); if (t > 3200) s += ptr('mod', 0, 'L1', C.blue, P(t, 3200, 1200), { flow: true });
        return s; } },
    { kind: 'mech', short: 'b = a', title: '2 行目：b = a は写さない。矢印が 1 本増えるだけ', cam: CAMN, dur: 4800,
      metrics: { objs: '1', ref: '2', frames: '1', heap: '2' },
      now: [[0, '名前 b をフレームに置く'], [1600, 'b を a と同じ物に結ぶ'], [3200, '矢印は 2 本、物は 1 つのまま']],
      paras: [p('<code>let b = a</code> は、a が指している物を探し、<b>b という名前を同じ物に結ぶ</b>。物は作らない。', 0),
        p('物を指す矢印が <span class="n">1 → 2</span> 本に増える。<code>a === b</code> は <code>true</code>（同じ 1 つの物か、を比べる）。', 3200)],
      callout: ['注意', '関数に渡す時も同じ。<code>f(a)</code> は物を写さず、引数の名前を同じ物に結ぶ。'],
      changes: [['+', '名前 b → 同じ物'], ['~', '矢印 1 → 2']],
      draw(t) { let s = code(2, [1]) + heads(); s += frameCard('mod', [{ n: 'a' }, { n: 'b', op: P(t, 0, 1200), hl: true }]);
        s += objCard('L1', { ...L12, ref: t > 3200 ? 2 : 1, hl: t > 3200 }) + ptr('mod', 0, 'L1');
        if (t > 1600) s += ptr('mod', 1, 'L1', C.orange, P(t, 1600, 1200), { flow: true });
        if (t > 3200) s += pulse(OX + 40, OY.L1 + 57, t, C.orange, 24);
        return s; } },
    { kind: 'inside', short: 'push', title: '3 行目：物を直す。席が足りず、置き場を取り直す', cam: CAMN, dur: 6400,
      metrics: { objs: '1', ref: '2', frames: '1', heap: '20' },
      now: [[0, 'b.push(3)：席 2 つは満杯'], [1600, '置き場を 20 席に取り直す'], [3200, '3 を 3 つ目の席に入れる'], [4800, 'a を出すと [ 1, 2, 3 ]']],
      paras: [p('<code>b.push(3)</code> は b が指す<b>物そのもの</b>を直す。名前の矢印は動かない。', 0),
        p('長さ 2・席 2 で満杯なので、置き場を取り直す。新しい席の数は <span class="n">3 + (3 &gt;&gt; 1) + 16 = 20</span>。多めに取って、次の push を速くする。', 1600),
        p('3 が入り、長さは 3。同じ物を a も指しているので、<code>console.log(a)</code> は <code>[ 1, 2, 3 ]</code>。', 3200)],
      callout: ['ポイント', '「直す」（push・sort・a[0] = …）は物を変え、全ての名前から見える。「作る」（concat・slice・スプレッド構文 [...a]）は新しい物を返す。'],
      changes: [['~', '席 2 → 20'], ['+', '3 が入った']],
      deep: '<p>V8 13.6 の <code>src/objects/js-objects.h</code> の <code>NewElementsCapacity(old) = old + (old &gt;&gt; 1) + 16</code>。push で長さ 3 が要るので 3 + 1 + 16 = 20。Node.js v24.19.0 の <code>%DebugPrint</code> で <code>FixedArray[20]</code> を確かめた。取り直すのは置き場だけで、配列の物の在りかは変わらないので、指している名前はそのまま使える。</p>',
      draw(t) { const ln = t < 4800 ? 3 : 4; let s = code(ln, [1, 2, 3].filter((n) => n < ln), t > 4800 ? [['[ 1, 2, 3 ]', 5, P(t, 4800, 1200)]] : []) + heads();
        s += frameCard('mod', [{ n: 'a' }, { n: 'b', hl: t < 1600 }]);
        const o = t >= 1600 ? { vals: t >= 4400 ? ['1', '2', '3'] : ['1', '2'], cap: capGrow(t, 1600, 2, 20), ref: 2, hl: true, newIdx: t >= 4400 ? 2 : -1, note: t < 4800 ? '新しい置き場（席 20）に写す' : '', noteC: C.orange, op: regrowOp(t, 1600) } : { ...L12, ref: 2, hl: true, note: '満杯', noteC: C.red };
        s += objCard('L1', o) + ptr('mod', 0, 'L1', C.blue, 1, { flow: t > 4800 }) + ptr('mod', 1, 'L1', C.orange, 1, { flow: t <= 4800 });
        if (t < 1200) s += pulse(OX + 40, OY.L1 + 57, t, C.red, 24);
        if (t > 1600 && t < 2800) s += pulse(OX + 180, OY.L1 + 57, t, C.orange, 30);
        if (t > 3200 && t < 4400) s += badge(OX + 14 + 2 * 42 + 19, OY.L1 + 57 - 40 * (1 - P(t, 3200, 1200)), '3', C.blue, { center: true, mono: true, size: 14 });
        return s; } },
    { kind: 'mech', short: '呼ぶ', title: '10 行目：add(a) を呼ぶとフレームを積み、xs も同じ物を指す', cam: CAMN, dur: 6400,
      metrics: { objs: '1', ref: '3', frames: '2', heap: '20' },
      now: [[0, '10 行目：add(a) を呼ぶ'], [1600, 'フレーム add() を積む（図では下）'], [3200, 'xs も同じ物を指す（矢印 3 本）'], [4800, '7 行目へ進む']],
      paras: [p('関数を呼ぶと、<b>新しいフレーム</b>がスタックに積まれる（この図では、新しいフレームを下に描く）。そこに引数の名前 <code>xs</code> ができる。', 0),
        p('<code>xs</code> は a と同じ物を指す（写さない）。矢印は <span class="n">2 → 3</span> 本。', 3200),
        p('この時 <code>xs.push(4)</code> と書けば、a にも見える。でも 7 行目は <code>xs = xs.concat([4])</code> と書いてある。次で違いを見る。', 4800)],
      callout: ['知っておくと便利', 'フレームには名前の置き場の他に「どこまで進んだか」と「呼んだ元」が入る。エラーの時に出る stack（at add (main.js:7) …）は、この積み重ねを上から読んだもの。'],
      changes: [['+', 'フレーム add()'], ['+', '名前 xs → 同じ物'], ['~', '矢印 2 → 3']],
      draw(t) { const ln = t < 1600 ? 10 : t < 4800 ? 6 : 7; let s = code(ln, [1, 2, 3, 4].concat(ln === 7 ? [6] : [])) + heads(); s += frameCard('mod', [{ n: 'a' }, { n: 'b' }]);
        s += frameCard('add', [{ n: 'xs', hl: true }], { op: P(t, 1600, 1200), dy: 30 * (1 - P(t, 1600, 1200)), hl: true });
        s += objCard('L1', { ...L123, ref: t > 3200 ? 3 : 2, hl: t > 3200 && t < 4800 }) + ptr('mod', 0, 'L1', C.blue, 1, { flow: t < 1600 }) + ptr('mod', 1, 'L1', C.orange);
        if (t > 3200) s += ptr('add', 0, 'L1', C.purple, P(t, 3200, 1200), { flow: true });
        if (t < 1200) s += pulse(CX + 130, LY(10) - 5, t, C.yellow, 12);
        if (t > 4800) s += pulse(CX + 130, LY(7) - 5, t, C.yellow, 12);
        return s; } },
    { kind: 'inside', short: 'concat', title: '7 行目：concat は新しい物を作り、xs だけが向きを変える', cam: CAMN, dur: 8000,
      metrics: { objs: '2', ref: '2', frames: '2', heap: '24' },
      now: [[0, '一時の配列 [4] ができる'], [1600, '新しい配列（席 4）ができる'], [3200, '1・2・3・4 を写す'], [4800, 'xs が新しい物へ向きを変える'], [6400, '一時の [4] は辿れなくなる']],
      paras: [p('右側の <code>xs.concat([4])</code> が先に動く。まず <code>[4]</code> の配列が一時的にでき、次に<b>新しい配列</b>（席 4）ができる。', 0),
        p('新しい配列に、元の 1・2・3 と、[4] の 4 が順に写される。長さは 4。', 3200),
        p('その後 <code>xs =</code> で、名前 xs が<b>新しい物</b>へ向きを変える。元の物を指す矢印は <span class="n">3 → 2</span> 本。a も b も何も変わらない。', 4800),
        p('一時の <code>[4]</code> は誰からも辿れなくなる。次に GC が回った時に片付く。席の合計は、残る 2 つの 20 ＋ 4 ＝ 24 で数える。', 6400)],
      callout: ['注意', '<code>xs += [4]</code> とは書かない。配列に + を使うと両方が文字に直され、<code>[1, 2, 3] + [4]</code> は <code>"1,2,34"</code> になる。中に足すなら push、新しく作るなら concat か <code>[...xs, 4]</code>。'],
      changes: [['+', '新しい配列 [1, 2, 3, 4]'], ['~', 'xs → 新しい物'], ['-', '一時の [4] が辿れなくなった']],
      deep: '<p><code>Array.prototype.concat</code> は仕様（ECMAScript 2024）で、新しい配列を作り、元の要素と引数の要素を順に足す。元の配列は変えない。Node.js v24.19.0 の <code>%DebugPrint</code> では、結果の置き場は <code>FixedArray[4]</code>（ちょうどの席）、一時の <code>[4]</code> は <code>FixedArray[1]</code>。スプレッド構文 <code>[...xs, 4]</code> の結果は <code>FixedArray[22]</code>（4 + (4 &gt;&gt; 1) + 16 = 22）だった。</p>',
      draw(t) { let s = code(7, [1, 2, 3, 4, 6, 10]) + heads(); s += frameCard('mod', [{ n: 'a' }, { n: 'b' }]) + frameCard('add', [{ n: 'xs', hl: t >= 4800 && t < 6000 }], { hl: true });
        s += objCard('L1', { ...L123, foot: false, ref: t >= 4800 ? 2 : 3 }) + ptr('mod', 0, 'L1') + ptr('mod', 1, 'L1', C.orange);
        s += objCard('T', { vals: ['4'], cap: 1, ref: t >= 6400 ? 0 : 1, op: P(t, 0, 1200) * (t >= 6400 ? 1 - P(t, 6400, 1200) : 1), note: '一時の物', noteC: C.gray });
        s += objCard('L2', { vals: ['1', '2', '3', '4'].slice(0, Math.floor(clamp((t - 3200) / 1200) * 4.99)), cap: 4, ref: t >= 4800 ? 1 : 0, fresh: t < 4800, op: P(t, 1600, 1200), hl: t >= 4800, note: t < 4800 ? 'できている途中' : '', noteC: C.green, noteDy: -5 });
        if (t < 4800) s += ptr('add', 0, 'L1', C.purple, 1, { flow: t < 1200 }); else s += ptr('add', 0, 'L2', C.purple, P(t, 4800, 1200), { flow: true });
        return s; } },
    { kind: 'mech', short: 'return', title: '8・10 行目：return でフレームが外れ、c が物を受け取る', cam: CAMN, dur: 6400,
      metrics: { objs: '2', ref: '2', frames: '1', heap: '24' },
      now: [[0, 'return xs：新しい物を返す'], [1600, 'add() のフレームが外れる'], [3200, '名前 c が新しい物を指す'], [4800, 'a・b は元の物、c は新しい物']],
      paras: [p('<code>return xs</code> は xs が指す物（新しい配列）を呼んだ元に渡す。add() のフレームは<b>外れて捨てられる</b>。中の名前 xs も消える。', 0),
        p('呼んだ元の <code>let c = …</code> で、名前 <code>c</code> が新しい物に結ばれる。新しい物を指す矢印は xs から c に移っただけで <span class="n">1</span> 本のまま。', 3200),
        p('結果：a・b は <code>[ 1, 2, 3 ]</code>、c は <code>[ 1, 2, 3, 4 ]</code>。<b>関数の中で「作った」から、外の物は無事</b>。', 4800)],
      changes: [['-', 'フレーム add()・名前 xs'], ['+', '名前 c → 新しい物']],
      draw(t) { let s = code(t < 3200 ? 8 : 10, [1, 2, 3, 4, 6, 7]) + heads();
        s += frameCard('mod', [{ n: 'a' }, { n: 'b' }, { n: 'c', op: P(t, 3200, 1200), hl: t > 3200 && t < 4800 }]);
        if (t < 2800) { const q = P(t, 1600, 1200); s += frameCard('add', [{ n: 'xs' }], { op: 1 - q, dy: -20 * q }) + ptr('add', 0, 'L2', C.purple, 1, { op: 1 - q, dy: -20 * q, flow: t < 1600 }); }
        s += objCard('L1', { ...L123, foot: false, ref: 2, hl: t > 4800 }) + objCard('L2', { vals: ['1', '2', '3', '4'], cap: 4, ref: 1, hl: t < 1600 }) + ptr('mod', 0, 'L1', C.blue, 1, { flow: t > 4800 }) + ptr('mod', 1, 'L1', C.orange);
        if (t > 3200) s += ptr('mod', 2, 'L2', C.green, P(t, 3200, 1200), { flow: t < 4800 });
        if (t > 4800) s += pulse(OX + 40, OY.L1 + 57, t, C.blue, 24);
        return s; } },
    { kind: 'mech', short: '片付く', title: '11・12 行目：最後の矢印が外れ、GC が回った時に片付く', cam: CAMN, dur: 6400,
      metrics: { objs: '1', ref: '0', frames: '1', heap: '4' },
      now: [[0, 'a = null：a の矢印が外れる'], [1600, 'b = null：最後の矢印が外れる'], [3200, '辿れないが、まだメモリに残る'], [4800, 'GC が回り、場所が空きに戻る']],
      paras: [p('<code>a = null</code> で a は null（何も指さない印）を持つ。元の配列を指す矢印は <span class="n">2 → 1</span> 本。まだ b が指している。', 0),
        p('<code>b = null</code> で最後の矢印が外れて <span class="n">0</span> 本。もう誰からも<b>辿れない</b>。でも、この時はまだメモリに残っている。', 1600),
        p('V8 の <b>GC</b> が回った時に、辿れない物の場所が空きに戻る。いつ回るかは V8 が決める。', 4800)],
      callout: ['よくある誤解', '<code>b = null</code> は「物を消す」ではなく「矢印を外す」。他の名前や配列の中から指されていれば、物は残る。JavaScript に、物を今すぐ消す命令は無い。'],
      changes: [['~', 'a → null'], ['~', 'b → null'], ['-', '元の配列（GC が片付けた）']],
      deep: '<p>V8 の GC は、根（今のフレームの名前・グローバルの物など）から矢印を辿り、届いた物に印を付け、印の無い物の場所を空ける。生まれて間もない物の場所（若い世代）は Scavenge が受け持ち、生き残りを別の半分へ写して片付ける。Node.js を <code>--trace-gc</code> で動かすと、回るたびに 1 行出る。</p>',
      draw(t) { const r = t < 300 ? 2 : t < 1900 ? 1 : 0; let s = code(t < 1600 ? 11 : 12, [1, 2, 3, 4, 6, 7, 8, 10].concat(t < 1600 ? [] : [11])) + heads();
        s += frameCard('mod', [{ n: 'a', val: t > 300 ? 'null' : undefined, vx: -8, hl: t < 1600 }, { n: 'b', val: t > 1900 ? 'null' : undefined, vx: 8, hl: t > 1600 && t < 3200 }, { n: 'c' }]);
        s += objCard('L1', { ...L123, foot: false, ref: r, op: t > 4800 ? 1 - P(t, 4800, 1200) : 1 }) + objCard('L2', { vals: ['1', '2', '3', '4'], cap: 4, ref: 1 });
        if (t < 1200) s += ptr('mod', 0, 'L1', C.blue, 1, { op: 1 - P(t, 0, 1200) });
        if (t < 2800) s += ptr('mod', 1, 'L1', C.orange, 1, { op: t > 1600 ? 1 - P(t, 1600, 1200) : 1 });
        s += ptr('mod', 2, 'L2', C.green);
        if (t > 3200 && t < 4800) s += pulse(OX + OW - 60, OY.L1 + 20, t, C.red, 18);
        return s; } },
    { kind: 'fail', short: '輪', title: '失敗：指す数で考えると、輪は片付かないと誤る', cam: CAMN, dur: 9600,
      metrics: { objs: '1', ref: '0', frames: '1', heap: '4' },
      now: [[0, 'let d = []：空の配列（席 0）'], [1600, 'd.push(d)：席を 17 に取り直す'], [3200, '1 つ目の席が自分を指す'], [4800, 'd = null：名前の矢印が外れる'], [6400, 'GC は根から辿り、輪に届かない'], [8000, 'GC が輪ごと片付ける']],
      paras: [p('<code>let d = []</code>。空の配列の席は <span class="n">0</span>。', 0),
        p('<code>d.push(d)</code> で長さ 1 が要るので、席を <span class="n">1 + (1 &gt;&gt; 1) + 16 = 17</span> に取り直す。', 1600),
        p('1 つ目の席に入るのは、配列<b>自分自身</b>の在りか。この物を指す矢印は、名前 d と自分の中の 2 本。', 3200),
        p('<code>d = null</code> で名前の矢印は外れたが、自分の中の矢印が残り <span class="n">1</span> 本。<b>指す数だけで考えると、永遠に片付かない</b>ように見える。', 4800),
        p('V8 の GC は数を見ず、<b>根から辿れるか</b>を見る。この輪は根から辿れない（参照 1・辿れない）。', 6400),
        p('だから輪ごと片付く。本当の失敗は、使い終えた物を根から辿れる所に残すこと。', 8000)],
      callout: ['代償', '根から辿れる物は、二度と使わなくても片付かない（メモリの漏れ）。大きな配列を<b>グローバル</b>の変数や、外し忘れたイベントの受け手から指したままにすると、メモリが増え続ける。'],
      changes: [['+', '自分を指す配列（席 0 → 17）'], ['~', 'd → null'], ['-', 'GC が輪を片付けた']],
      deep: '<p>Node.js v24.19.0 の <code>%DebugPrint([])</code> は <code>FixedArray[0]</code>、<code>d.push(d)</code> の後は <code>FixedArray[17]</code>（NewElementsCapacity(1) = 1 + 0 + 16）。<code>--expose-gc</code> で動かし、<code>let d = []; d.push(d); const r = new WeakRef(d); d = null</code> の後に <code>gc()</code> を呼ぶと、<code>r.deref()</code> は <code>undefined</code> になった（輪ごと片付いた）。<code>WeakRef</code> は GC の判断に数えない弱い矢印。指す数だけで片付ける作り（CPython の主な片付け方）では、輪には別の係が要る。</p>',
      draw(t) { const ln = t < 1600 ? 14 : t < 4800 ? 15 : 16; let s = code(ln, [1, 2, 3, 4, 6, 7, 8, 10, 11, 12].concat([14, 15].filter((n) => n < ln))) + heads();
        // 名前の色は凡例どおり（a・b は外した名前で灰、c は緑、d は青緑）
        s += frameCard('mod', [{ n: 'a・b', val: 'null', c: C.gray }, { n: 'c', c: C.green }, { n: 'd', c: C.teal, val: t >= 4800 ? 'null' : undefined, op: P(t, 0, 1200) }]);
        s += objCard('L2', { vals: ['1', '2', '3', '4'], cap: 4, ref: 1, dy: 60, foot: false }) + ptr('mod', 1, 'L2', C.green, 1, { dy: 0 });
        const freed = t >= 8000; const ref = t < 4400 ? (t >= 3200 ? 2 : 1) : 1; const unreach = t >= 6000;
        s += objCard('L3', { vals: t >= 3200 ? ['↺'] : [], cap: t < 1600 ? 0 : capGrow(t, 1600, 0, 17), ref, unreach, foot: false, op: (freed ? 1 - P(t, 8000, 1200) : P(t, 0, 1200)) * (t >= 1600 ? regrowOp(t, 1600) : 1), note: t >= 6000 && !freed ? '辿れないが残る' : '', noteC: C.orange });
        if (t < 6000) s += ptr('mod', 2, 'L3', C.teal, P(t, 0, 1200), { op: t >= 4800 ? 1 - P(t, 4800, 1200) : 1, flow: t < 1200 });
        // 自分を指す矢印：最初の席から、配列そのものの端へ戻る（輪が片付くまで点が流れる）
        if (t >= 3200) s += loop(SEAT0.L3, ANC.L3, C.purple, P(t, 3200, 1200), { op: freed ? 1 - P(t, 8000, 1200) : 1, flow: t < 4400 });
        if (t >= 6400 && !freed) s += badge(OX + OW / 2 - 10, OY.L3 - 16, 'GC：根から辿れない輪を発見', C.purple, { center: true, size: 12.5, h: 22 }) + pulse(OX + 180, OY.L3 + 52, t, C.purple, 30);
        return s; } },
    { kind: 'ops', short: '調べる', title: '運用：名前と物を、手で確かめる道具', cam: CAMN, dur: 8000,
      metrics: { objs: '1', ref: '2', frames: '1', heap: '3' },
      now: [[0, 'a === b は true：同じ物'], [1600, '中身が同じでも別の物は false'], [3200, 'structuredClone(a) も別の物'], [4800, '--trace-gc：GC のたびに 1 行'], [6400, '--inspect：ヒープの写真を撮る']],
      paras: [p('<code>node</code> の対話で確かめる。<code>let</code> の行は値を返さないので <code>undefined</code> と出る。<code>a === b</code>：同じ 1 つの物か。', 0),
        p('<code>a === [1, 2, 3, 4, 5]</code> は、右に新しい物をもう 1 つ作って比べるので <code>false</code>。中身が同じでも、違う物どうし。配列の中身を比べる記号は無い。', 1600),
        p('写しは <code>[...a]</code>・<code>a.slice()</code>（浅い写し）、<code>structuredClone(a)</code>（深い写し）。どれも新しい物を返す。', 3200),
        p('メモリが増え続ける時は、<code>--trace-gc</code> で GC が回るたびの 1 行を見る。', 4800),
        p('<code>node --inspect</code> で開いた <b>DevTools</b> の Memory で<b>ヒープの写真</b>を 2 回撮り、増えた物と、それを根から辿る道を見る。', 6400)],
      callout: ['目安', '関数が引数の配列を直してしまう事故は、関数の中で <code>xs = [...xs]</code> と写すか、直さずに新しい物を返すと防げる。'],
      changes: [['+', '===・写し・ヒープの写真・--trace-gc']],
      draw(t) { let s = slab(CX, 20, CW, ONLY ? 530 : 552, { c: '#3a3f4a', fill: '#16181d', stroke: '#2a2e36', d: 9, r: 16 }) + T(CX + 16, 42, '> node の対話', { size: 12, w: 700, mono: true, fill: '#8a93a3' }) + heads();
        const L = [['> let a = [1, 2, 3, 4, 5], b = a', 0], ['undefined', 300, 1], ['> a === b', 600], ['true', 900, 1], ['> a === [1, 2, 3, 4, 5]', 1600], ['false   // 中身が同じでも別の物', 2200, 1], ['> structuredClone(a) === a', 3200], ['false   // 写しは新しい物', 3800, 1], ['$ node --trace-gc main.js', 4800], ['[…] Scavenge 4.8 (6.0) -> 4.5 (7.0) MB,', 5400, 1], ['  pooled: 0 MB, 0.47 / 0.00 ms …', 5600, 1], ['$ node --inspect main.js', 6400], ['Debugger listening on ws://…', 7000, 1], ['// DevTools の Memory で写真を撮る', 7400, 1]];
        L.forEach(([x, at, out], i) => { s += T(CX + 14, 74 + i * 33, x, { size: 12.5, mono: true, w: out ? 400 : 700, fill: out ? '#9fd3a8' : '#e6e9ee', op: P(t, at, 400) }); });
        // 対話で作った配列は [1, 2, 3, 4, 5]（席 5）。名前は a と b だけ
        s += frameCard('mod', [{ n: 'a' }, { n: 'b' }]) + objCard('L1', { vals: ['1', '2', '3', '4', '5'], cap: 5, ref: 2, foot: false, hl: t < 1600, note: 'a・b が指す物', noteC: C.blue });
        // #2 と #3 は同じ段（フレームの札の下、再生の釦の帯の上）に 1 つずつ出す：#2 は 3200 から 0.4 秒で退き、#3 が 3600 から出る。
        // 何の物かは名前の札に書く（下の札が次の物の名札に見えないように）
        if (t >= 1600 && t < 3600) s += objCard('L2', { id: '#2 比べる物', vals: ['1', '2', '3', '4', '5'], cap: 5, ref: 0, fresh: t < 2800, foot: false, op: P(t, 1600, 1200) * (1 - P(t, 3200, 400)), dy: 20, note: 'a とは別に作った物', noteC: C.gray });
        if (t >= 3600) s += objCard('T', { id: '#3 写し', vals: ['1', '2', '3', '4', '5'], cap: 5, ref: 0, fresh: t < 4800, foot: false, op: P(t, 3600, 1200), dy: OY.L2 + 20 - OY.T, note: 'structuredClone の新しい物', noteC: C.gray });
        s += ptr('mod', 0, 'L1', C.blue, 1, { flow: t < 1600 }) + ptr('mod', 1, 'L1', C.orange);
        if (t >= 4800 && t < 6400) s += pulse(OX + OW - 60, OY.L2 + 20, t, C.purple, 18);
        if (t >= 6400) s += pulse(OX + OW - 60, OY.L1 + 20, t, C.blue, 18);
        return s; } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：名前・物・辿れるか', cam: CAMN, dur: 8000,
      now: [[0, '= は名前を物に結ぶ'], [1600, '直すと、全ての名前から見える'], [3200, '作ると、新しい物ができる'], [4800, '外す：a の矢印が外れる'], [6400, 'b も外れ、辿れない物は片付く']],
      paras: [p('<b>名前</b>はフレーム（スタック）に、<b>物</b>はヒープにある。<code>=</code> は名前を物に結ぶだけで写さない。', 0),
        p('<b>直す</b>（push・sort・a[i] =）は全ての名前から見え、<b>作る</b>（concat・slice・[...a]）は新しい物。関数の引数も同じ規則。', 1600),
        p('<b>片付く</b>のは、根から辿れなくなった物を GC が見つけた時。輪になっていても、辿れなければ片付く。', 4800)],
      callout: ['教えるとき', '「変数は箱」ではなく「変数は名札」と教えると、別名の事故と「null を入れれば消える」の誤解が一度に解ける。'],
      changes: [['+', '名前・物・辿れるか']],
      draw(t) { const offA = P(t, 4800, 1200), offB = P(t, 6400, 1200); let s = code([2, 3, 7, 12].filter((n, i) => t >= i * 1600)) + heads(); s += frameCard('mod', [{ n: 'a', val: t >= 4800 ? 'null' : undefined, vx: -8 }, { n: 'b', val: t >= 6400 ? 'null' : undefined, vx: 8 }, { n: 'c' }]) + objCard('L1', { ...L123, foot: false, ref: t >= 6400 ? 0 : t >= 4800 ? 1 : 2, op: t >= 6400 ? 1 - P(t, 6400, 1200) * .5 : 1 }) + objCard('L2', { vals: ['1', '2', '3', '4'], cap: 4, ref: 1 });
        // 外す（12 行目）：a・b の矢印が外れ、元の物は辿れなくなる
        if (offA < 1) s += ptr('mod', 0, 'L1', C.blue, 1, { flow: t >= 1600 && t < 3200, op: 1 - offA });
        if (offB < 1) s += ptr('mod', 1, 'L1', C.orange, 1, { flow: t < 1600, op: 1 - offB });
        s += ptr('mod', 2, 'L2', C.green, 1, { flow: t >= 3200 && t < 4800 });
        // 札は「n 行目：〜」としてヒープの下の空き（再生の釦の帯より上）に 2 つずつ並べる（コードの右に置くと、小さい窓では 7 行目の札がフレームの札に重なる）
        [['結ぶ', 2, C.orange], ['直す', 3, C.blue], ['作る', 7, C.green], ['外す', 12, C.red]].forEach(([w, n, c], i) => { s += badge(OX + 20 + (i % 2) * 175, 436 + Math.floor(i / 2) * 38, n + ' 行目：' + w, c, { size: 13, h: 24, op: P(t, i * 1600, 1200) }); });
        return s; } }
  ];
  // ---- 試す：別名・浅い写し・深い写し ----
  const MODES = ['b = a（別名）', 'b = [...a]（浅い写し）', 'b = structuredClone(a)（深い写し）'];
  function labScene(Pm) { const n = Pm.n, nested = Pm.nested === 1, mode = Pm.mode; const inner = nested ? Math.min(n, 4) : 0;
    const objs = 1 + (nested ? n : 0) + (mode === 0 ? 0 : 1) + (mode === 2 && nested ? n : 0);
    // 写した値の数：浅い写しは外の席 n 個、深い写しは中の配列の 2 つの値も写す
    const copies = mode === 0 ? 0 : n + (mode === 2 && nested ? 2 * n : 0);
    const aChanges = mode === 0 || (mode === 1 && nested);
    return { n, nested, mode, inner, objs, copies, aChanges }; }
  const lab = { title: '写したつもりが、写っていない', cam: [0, 0, 1000, 600],
    intro: 'a は長さ n の配列。中身を数にするか、小さな配列 [i, i] にするかを選び、b の作り方を変える。その後 b[0] を直す（数なら b[0] = 9、配列なら b[0].push(9)）。a が巻き込まれるかが図と表に出る。',
    params: [{ k: 'n', label: '長さ n', min: 1, max: 32, step: 1, v: 4, unit: '' }, { k: 'mode', label: 'b の作り方', min: 0, max: 2, step: 1, v: 1, show: (v) => MODES[v] }, { k: 'nested', label: '中身', min: 0, max: 1, step: 1, v: 1, show: (v) => (v ? '配列 [i, i]' : '数') }],
    results(Pm) { const r = labScene(Pm); return [['a === b', r.mode === 0 ? 'true' : 'false'], ['a[0] === b[0]', r.mode === 2 && r.nested ? 'false' : 'true'], ['b[0] を直すと a は', r.aChanges ? '変わる' : '変わらない'], ['配列の物の数', r.objs + ' 個', 'objs'], ['写した値の数', r.copies + ' 個']]; },
    preds: [{ q: '中身が配列・浅い写し。b[0].push(9) すると a[0] は？', opts: ['変わらない', '変わる'], ans: 1, why: '浅い写しは外側の席の並びだけを写す。中の配列は同じ物を共有している。', tryit: '作り方を深い写しにして「変わらない」になるのを見る' },
      { q: '中身が配列・n = 4・深い写し。配列の物は全部で何個？', opts: ['2 個', '6 個', '10 個'], ans: 2, why: 'a 側に外 1 ＋ 中 4、b 側にも外 1 ＋ 中 4 で 10 個。深い写しは手間もメモリも倍。', tryit: 'n を 32 にして物の数の増え方を見る' }],
    draw(Pm, t) { const r = labScene(Pm); let s = '';
      const k = P(t % 4200, 1800, 600); const edited = (t % 4200) > 1800;
      s += T(40, 50, MODES[r.mode] + ' → b[0] を直す', { size: 17, w: 800, mono: true });
      s += T(40, 76, r.aChanges ? 'a も巻き込まれる' : 'a は無事', { size: 14, w: 800, fill: r.aChanges ? C.red : C.green });
      // 名前
      const nameBox = (n, y, c) => slab(40, y - 22, 90, 40, { c, d: 6, r: 10 }) + T(60, y + 7, n, { size: 20, w: 800, mono: true }) + `<circle cx="112" cy="${y}" r="5" style="fill:${c}"/>`;
      s += nameBox('a', 170, C.blue) + nameBox('b', 400, C.orange);
      const cellsN = Math.min(r.n, 8);
      const outer = (y, lab2, hl) => { let q = slab(220, y - 54, 380, 100, { c: hl ? C.orange : C.gray, d: 10, r: 14, sw: hl ? 2.2 : 1.2 }) + T(234, y - 28, `配列（外）長さ ${r.n}` + lab2, { size: 12.5, w: 700, mono: true });
        for (let i = 0; i < cellsN; i++) { const x = 234 + i * 44; q += bar3d(x, y - 12, 34, 32, C.yellow, { dx: 6 }); if (!r.nested) q += T(x + 19, y + 9, i === 0 && hl && edited ? '9' : String(i), { a: 'middle', size: 15, w: 700, mono: true, fill: i === 0 && hl && edited ? C.red : 'var(--ink)' }); else q += `<circle cx="${x + 19}" cy="${y + 3}" r="4.5" style="fill:${C.purple}"/>`; }
        if (r.n > 8) q += T(586, y + 9, '…', { a: 'end', size: 16, w: 700 }); return q; };
      const aY = 170, bY = r.mode === 0 ? 170 : 400;
      s += outer(aY, ' ・ a', r.mode === 0) + curve([112, 170], [220, 170], C.blue);
      if (r.mode === 0) s += curve([112, 400], [220, 200], C.orange); else s += outer(bY, ' ・ b', true) + curve([112, 400], [220, 400], C.orange);
      if (r.nested) { const inner = (i, y, side, hl) => { const x = 660, yy = y + i * 46 - 69; const v = i === 0 && hl && edited ? `[0, 0, 9]` : `[${i}, ${i}]`; return slab(x, yy - 20, 150, 36, { c: C.purple, d: 5, r: 8, stroke: i === 0 && hl && edited ? C.red : 'var(--ln)', sw: 1.5 }) + T(x + 12, yy + 6, v, { size: 14, w: 700, mono: true, fill: i === 0 && hl && edited ? C.red : 'var(--ink)' }) + T(x + 140, yy + 6, side, { a: 'end', size: 10.5, fill: 'var(--mut)' }); };
        const shareInner = r.mode !== 2; const aIn = 170, bIn = 400;
        for (let i = 0; i < r.inner; i++) { s += inner(i, aIn, shareInner ? 'a と b で共有' : 'a の中', shareInner); s += curve([234 + i * 44 + 19, aY + 3], [660, aIn + i * 46 - 69], C.purple, 1, { w: 1.6, op: .7 }); }
        if (r.mode === 1) for (let i = 0; i < r.inner; i++) s += curve([234 + i * 44 + 19, bY + 3], [660, aIn + i * 46 - 69], C.orange, 1, { w: 1.6, op: .7 });
        if (r.mode === 2) for (let i = 0; i < r.inner; i++) { s += inner(i, bIn, 'b の中（写し）', true); s += curve([234 + i * 44 + 19, bY + 3], [660, bIn + i * 46 - 69], C.orange, 1, { w: 1.6, op: .7 }); }
        if (r.n > 4) s += T(735, 250, `…ほか ${r.n - 4} 個`, { a: 'middle', size: 12, fill: 'var(--mut)' }); }
      s += T(40, 560, `配列の物 ${r.objs} 個 ・ 写した値 ${r.copies} 個`, { size: 13, mono: true, w: 700, fill: 'var(--mut)' });
      if (edited) s += badge(40, 520, r.nested ? 'b[0].push(9)' : 'b[0] = 9', C.orange, { size: 12, mono: true, op: k });
      return s; } };
  // ---- やってみる：Node.js の対話（REPL）。出力と誤りの文は node -i（v24.19.0）と同じ ----
  const tr = { cam: [0, 0, 1000, 600], ps: '>', who: '同じ班の新人', req: '設定の配列を関数に渡したら、元の設定まで書き換わってしまった。名前と物の関係を手で確かめて、元を守る書き方を見せて。',
    cards: ['let a = [1, 2]', 'let b = a', 'b.push(3)', 'a', 'a === b', 'b = [...a]', 'b.push(4)', 'b = a.slice()', 'structuredClone(a) === a', 'b = null'],
    refs: [['MDN：Array', 'https://developer.mozilla.org/ja/docs/Web/JavaScript/Reference/Global_Objects/Array'], ['MDN：スプレッド構文', 'https://developer.mozilla.org/ja/docs/Web/JavaScript/Reference/Operators/Spread_syntax'], ['MDN：structuredClone()', 'https://developer.mozilla.org/ja/docs/Web/API/Window/structuredClone'], ['MDN：メモリー管理', 'https://developer.mozilla.org/ja/docs/Web/JavaScript/Guide/Memory_management']],
    tasks: [{ t: 'let a = [1, 2] を作り、let b = a で別名にする', ok: (s) => s.f.alias }, { t: 'b を直して、a も変わったのを見る', ok: (s) => s.f.seen }, { t: 'a === b で同じ物か確かめる', ok: (s) => s.f.is }, { t: '写しを作る（[...a]・a.slice()・Array.from(a)）', ok: (s) => s.f.copy }, { t: '写しを直しても a が変わらないのを見る', ok: (s) => s.f.safe }],
    // やってみるは模擬でなく、このブラウザの JavaScript で 1 行ずつ走らせる（decisions.md 2026-11-28）。
    // 通った行を覚えておき、毎回初めから走らせ直して、最後の行の値を Node.js の対話（REPL）と同じ書き方で出す。
    // 図は走らせた後の本物の値から描く（同じ配列を指す名前は同じ物）。繰り返し・関数・頁に触る形は使えない（止まらない・壊さないため）
    init: () => ({ lines: [{ o: '// このブラウザの JavaScript で 1 行ずつ走らせる（出力は Node.js の対話と同じ書き方）', k: 'd' }], hist: [], f: {}, src: [], vars: {}, objs: {}, dirty: {} }),
    metrics: (s) => { const live = Object.values(s.objs); return { objs: String(live.length), ref: s.vars.a ? String(s.objs[s.vars.a].ref) : '—', frames: '1', heap: '—' }; },
    run(cmd, s) { const c = cmd.trim().replace(/;$/, ''); const o = (x, k) => ({ o: x, k });
      if (!c) return { out: [] };
      if (c === 'help') return { out: [o('使える形の例：let x = [1, 2] ・ let y = x ・ y = [...x] ・ y = x.slice() ・ x.push(3) ・ x ・ x === y ・ x.length ・ console.log(x) ・ x = null')] };
      if (/\b(while|for|do|function|class|import|export|async|await|eval|Function|globalThis|window|document|localStorage|fetch|setTimeout|setInterval|constructor|prototype|__proto__)\b|=>/.test(c)) return { out: [o('この対話で使えない形（配列・数・=・push・===・写し で試す。help）', 'e')] };
      // Node.js の util.inspect と同じ書き方（配列・数・文字・真偽・null・undefined）
      const ins = (v, seen = []) => { if (Array.isArray(v)) { if (seen.includes(v)) return '[Circular *1]'; const xs = v.map((x) => ins(x, seen.concat([v]))); return xs.length ? `[ ${xs.join(', ')} ]` : '[]'; } return typeof v === 'string' ? `'${v}'` : String(v); };
      const circ = (v) => Array.isArray(v) && v.some((x) => x === v);
      const decl = /^(let|const|var)\s/.test(c);
      const names = [...new Set((s.src.concat([c]).join('\n').match(/\b(?:let|const|var)\s+[A-Za-z_$][\w$]*/g) || []).map((x) => x.split(/\s+/)[1]))];
      const snap = '{' + names.map((n) => `${n}: (() => { try { return ${n}; } catch (e) { return undefined; } })()`).join(', ') + '}';
      const logs = []; let on = false;
      const con = { log: (...xs) => { if (on) logs.push((xs.length === 1 && circ(xs[0]) ? '<ref *1> ' : '') + xs.map((x) => ins(x)).join(' ')); } };
      const body = s.src.join(';\n') + ';\n__on();\n' + (decl ? `${c};\nreturn [undefined, ${snap}];` : `const __v = (${c});\nreturn [__v, ${snap}];`);
      let v, vars;
      try { [v, vars] = new Function('console', '__on', body)(con, () => { on = true; }); }
      catch (e) { return { out: [o(`Uncaught ${e.name}: ${e.message}`, 'e')] }; }
      s.src.push(c);
      // 図の物：名前が指す配列（同じ配列は同じ物）。参照の数は、その配列を指す名前の数
      const ids = new Map(); s.vars = {}; s.objs = {};
      for (const n of names) { const a = vars[n]; if (!Array.isArray(a)) continue; if (!ids.has(a)) { const id = 'o' + (ids.size + 1); ids.set(a, id); s.objs[id] = { vals: a.map((x) => (x === a ? '↺' : ins(x))), ref: 0, id }; } const id = ids.get(a); s.vars[n] = id; s.objs[id].ref++; }
      let m;
      if ((m = c.match(/^(\w+)\.push\(/)) && s.vars[m[1]]) s.dirty = { id: s.vars[m[1]], by: m[1], len: vars[m[1]].length };
      if (vars.a && vars.a === vars.b) s.f.alias = true;
      if (/^(a === b|b === a)$/.test(c)) s.f.is = true;
      if (/^(?:let\s+)?b\s*=\s*(\[\.\.\.a\]|a\.slice\(\)|Array\.from\(a\))$/.test(c) && Array.isArray(vars.b) && vars.b !== vars.a) { s.f.copy = true; s.copied = true; s.dirty = {}; }
      const showsA = /^(a|console\.log\(a\))$/.test(c);
      if (showsA && s.dirty.by === 'b' && vars.a === vars.b) s.f.seen = true;
      if (showsA && s.f.copy && s.dirty.by === 'b' && Array.isArray(vars.b) && vars.a !== vars.b && vars.b.length > vars.a.length) s.f.safe = true;
      const out = logs.map((x) => o(x, 'h'));
      out.push(o(circ(v) ? '<ref *1> ' + ins(v) : ins(v), v === undefined ? 'd' : 'h'));
      if (/^(\w+)\s*=\s*null$/.test(c)) out.push(o('// 矢印が外れた。どこからも辿れない物は、次に GC が回った時に片付く', 'd'));
      return { out }; },
    draw(s, t) { let st = heads().replace('スタック（名前の置き場）', 'フレーム（一番外）'); const names = Object.keys(s.vars).filter((n) => s.vars[n]); const ids = [...new Set(names.map((n) => s.vars[n]))].concat(Object.keys(s.objs).filter((k) => !names.some((n) => s.vars[n] === k)));
      const oy = (i) => 60 + i * 130; const ny = (i) => 80 + i * 70;
      names.forEach((n, i) => { st += slab(200, ny(i) - 24, 220, 44, { c: [C.blue, C.orange, C.green, C.purple][i % 4], d: 6, r: 10 }) + T(220, ny(i) + 8, n, { size: 20, w: 800, mono: true }) + `<circle cx="400" cy="${ny(i)}" r="5" style="fill:${[C.blue, C.orange, C.green, C.purple][i % 4]}"/>`; });
      ids.slice(0, 4).forEach((id, i) => { const ob = s.objs[id]; if (!ob) return; const y = oy(i); st += slab(OX, y, OW, 104, { c: s.dirty.id === id ? C.blue : C.gray, d: 10, r: 14, sw: s.dirty.id === id ? 2.2 : 1.5 }) + T(OX + 14, y + 24, '配列', { size: 14, w: 800 }) + T(OX + 54, y + 24, '#' + id.slice(1), { size: 11.5, mono: true, fill: 'var(--mut)' });
        st += badge(OX + OW - 90, y + 20, `参照 ${ob.ref}`, ob.ref > 1 ? C.orange : C.green, { size: 11.5, h: 22 });
        for (let j = 0; j < Math.min(8, Math.max(ob.vals.length, 1)); j++) { const x = OX + 14 + j * 42; const used = j < ob.vals.length; st += used ? bar3d(x, y + 42, 34, 32, C.yellow, { dx: 6 }) : R(x, y + 42, 34, 32, { r: 4, fill: 'transparent', sw: 1.2, dash: used ? undefined : '3 3' }); if (used) st += T(x + 19, y + 63, ob.vals[j], { a: 'middle', size: 16, w: 700, mono: true }); }
        st += T(OX + 14, y + 94, `長さ ${ob.vals.length}`, { size: 11.5, mono: true, fill: 'var(--mut)' });
        names.forEach((n, k) => { if (s.vars[n] === id) st += curve([400, ny(k)], [OX, y + 52], [C.blue, C.orange, C.green, C.purple][k % 4]); }); });
      if (!names.length) st += T(200, 90, 'まだ名前が無い。let a = [1, 2] から始める', { size: 15, fill: 'var(--mut)' });
      return st; } };
  const quiz = [{ k: 'pick', q: '<code>let b = a</code> の後 <code>b.push(3)</code>。<code>a</code>（元は [1, 2]）は？', opts: ['[ 1, 2 ]', '[ 1, 2, 3 ]', 'エラーになる'], ans: 1, why: 'a と b は同じ 1 つの物を指す名前。push は物そのものを直す。' },
    { k: 'hit', q: '7 行目 <code>xs = xs.concat([4])</code> を終えた直後、xs が指している物はどれ？', hits: ['L1', 'L2', 'T'], ans: 'L2', why: 'concat は新しい配列を作り、xs だけがそちらへ向きを変える。元の物（a・b が指す）はそのまま。' },
    { k: 'num', q: '席 2 の配列に push して、長さ 3 が要る。V8 の新しい席の数 3 + (3 &gt;&gt; 1) + 16 はいくつ？', ans: 20, why: '3 &gt;&gt; 1 は 3 を 2 で割って切り捨てた 1。3 + 1 + 16 = 20。多めに取るので、次の 17 回の push は取り直さずに済む。' },
    { k: 'pick', q: '<code>let d = []; d.push(d); d = null</code>。この配列は？', opts: ['自分を指しているので片付かない', '根から辿れないので、GC が回った時に片付く', 'd = null の瞬間に消える'], ans: 1, why: '自分の中から指されていても、根から辿れなければ GC は輪ごと片付ける。片付くのは GC が回った時。' },
    { k: 'order', q: '<code>let c = add(a)</code> の中で起きる順に並べる', items: ['add() のフレームを積む', 'xs が a と同じ物を指す', '新しい配列を作る', 'xs が新しい物を指す', 'フレームが外れ c が受け取る'], shuffled: ['新しい配列を作る', 'フレームが外れ c が受け取る', 'add() のフレームを積む', 'xs が新しい物を指す', 'xs が a と同じ物を指す'], why: '積む → 結ぶ → 作る → 向きを変える → 外れて渡す。' }];
  function drawQuiz(t, hits, a, q) { let s = code(7, [1, 2, 3, 4, 6, 10]) + heads() + frameCard('mod', [{ n: 'a' }, { n: 'b' }]) + frameCard('add', [{ n: 'xs' }]);
    s += objCard('L1', { ...L123, foot: false, ref: 2 }) + objCard('L2', { vals: ['1', '2', '3', '4'], cap: 4, ref: 1 }) + objCard('T', { vals: ['4'], cap: 1, ref: 1, note: '一時の物', noteC: C.gray }) + ptr('mod', 0, 'L1') + ptr('mod', 1, 'L1', C.orange);
    if (!q || q.k !== 'hit' || a) s += ptr('add', 0, 'L2', C.purple);
    hits.forEach((id) => { s += R(OX - 4, OY[id] - 4, OW + 8, 112, { r: 16, fill: 'rgba(59,125,221,.06)', stroke: C.blue, sw: 2.5, id }) + pulse(OX + OW - 16, OY[id] + 12, t, C.blue, 6); });
    if (a && q && q.k === 'hit') s += R(OX - 4, OY[q.ans] - 4, OW + 8, 112, { r: 16, fill: 'transparent', stroke: C.green, sw: 3 }); return s; }
  const TERMS = {
    js: { t: 'JavaScript', m: ['JavaScript'], d: 'Web の頁や、手元の PC・サーバーで動くプログラミング言語。この教材では、その中の動きを見る。' },
    node: { t: 'Node.js', m: ['Node.js', 'node'], d: 'JavaScript をブラウザの外（手元の PC やサーバー）で動かす道具。' },
    v8: { t: 'V8', m: ['V8'], d: 'Node.js と Chrome の中で JavaScript を動かす部品。メモリの取り方や片付けの時期もここが決める。' },
    var: { t: '変数・名前', m: ['名前', '変数'], d: '物に付ける名札で、a や b のこと。名札そのものには中身は入っていない。' },
    let: { t: 'let', m: ['let'], d: '新しい名前を作る言葉。同じ名前を同じ場所で 2 度は作れない。' },
    obj: { t: '物（オブジェクト）', m: ['物'], d: 'メモリの中にある実体で、配列などのこと。名前はこれを指す。' },
    list: { t: '配列', m: ['配列'], d: '[1, 2] のように、値を順番に並べて入れておく入れ物。後から足したり変えたりできる。' },
    assign: { t: '=（代入）', m: ['='], d: '左の名前を、右の物に結ぶこと。配列を写すのではない。' },
    mem: { t: 'メモリ', m: ['メモリ'], d: 'プログラムが動いている間、データを置いておく場所。' },
    frame: { t: 'フレーム', m: ['フレーム'], d: '呼び出しのたびに作られる名前の置き場。呼び出しが終わると捨てられる。' },
    stack: { t: 'スタック', m: ['スタック', '積'], d: 'フレームを重ねていく場所。新しい呼び出しのフレームが重なり、終わると新しい物から外れる。' },
    heap: { t: 'ヒープ', m: ['ヒープ'], d: '物を置いておく場所。どの名前からも届かなくなり、片付けが回るまで残る。' },
    ref: { t: '参照・矢印', m: ['参照', '矢印', '指'], d: '名前が物と結ばれていること。図では、名前から物へ向かう線で表す。' },
    push: { t: 'push()', m: ['push'], d: '配列の最後に値を 1 つ足す命令。物そのものを書き換え、新しい長さを返す。' },
    concat: { t: 'concat()', m: ['concat'], d: '元の配列と材料をつないだ、新しい配列を作って返す命令。元の配列は変えない。' },
    fn: { t: '関数', m: ['関数', 'function'], d: '名前の付いた処理のまとまり。名前(材料) と書いて呼ぶ。' },
    arg: { t: '引数', m: ['引数'], d: '関数に渡す材料。関数の中では新しい名前（例：xs）がその物を指す。' },
    log: { t: 'console.log()', m: ['console.log'], d: '中身を画面に表示する命令。' },
    nul: { t: 'null', m: ['null'], d: '「何も指していない」を表す特別な値。名前に入れると、矢印が外れる。' },
    same: { t: '===', m: ['==='], d: '2 つが同じか比べる。配列では「同じ 1 つの物か」を比べ、中身は比べない。' },
    capacity: { t: '席', m: ['席'], d: '配列が今用意している、値の置き場の数。長さより多めに取り、足すたびに取り直さずに済ませる。' },
    gc: { t: 'GC（片付け係）', m: ['GC'], d: 'ガベージコレクションの略で、どこからも届かなくなった物を見つけて場所を空ける。いつ回るかは V8 が決める。' },
    root: { t: '根', m: ['根'], d: '片付けの時に辿り始める所。積まれている全てのフレームの名前や、グローバルの物など。' },
    reach: { t: '辿れる', m: ['辿'], d: '名前から線を順に追って、その物まで着けること。着けない物は GC が片付ける。' },
    copy: { t: '写し', m: ['写し'], d: '同じ中身の新しい物を作ること。浅いものは外側だけ、深いものは中の物まで新しく作る。' },
    spread: { t: 'スプレッド構文', m: ['スプレッド構文'], d: '[...a] のように書き、a の中身を並べ直して新しい配列を作る書き方。中の物は元と同じ物を指す。' },
    ret: { t: 'return', m: ['return'], d: '関数の仕事を終え、結果の物を呼んだ元へ渡す命令。' },
    scav: { t: 'Scavenge', m: ['Scavenge'], d: '若い物の場所を片付ける GC のやり方。生き残った物だけを別の半分へ移す。' },
    clone: { t: 'structuredClone()', m: ['structuredClone'], d: '中の物まで全て写した、新しい物を作る命令（深い写し）。' },
    eval: { t: '評価', m: ['評価'], d: '書いた式を実際に計算して、値（や物）を作ること。' },
    addr: { t: '番地', m: ['番地', '在りか'], d: 'メモリの中の場所を表す番号。名前の側には、物のこの番号だけが入っている。' },
    elem: { t: '要素', m: ['要素'], d: '配列の中に順番に入っている、1 つ 1 つの値。' },
    tf: { t: 'true・false', m: ['true', 'false'], d: '「はい」と「いいえ」を表す値。比べた結果はこのどちらかになる。' },
    slice: { t: 'slice()', m: ['slice'], d: '配列の一部（何も渡さなければ全部）と同じ中身の、新しい配列を返す命令。元は変えない。' },
    sort: { t: 'sort()', m: ['sort'], d: '配列の中の順番を並べ替える命令。新しい物は作らず、物そのものを書き換える。' },
    glob: { t: 'グローバル', m: ['グローバル'], d: 'プログラムのどこからでも見える名前の置き場。ここから指した物は、いつまでも根から辿れる。' },
    devtools: { t: 'DevTools', m: ['DevTools'], d: 'Chrome に付いている、動いているプログラムの中を調べる道具。メモリの写真も撮れる。' },
    inspect: { t: '--inspect', m: ['--inspect'], d: 'node に付ける指定。DevTools をつないで、中を調べられるようにする。' },
    tracegc: { t: '--trace-gc', m: ['--trace-gc'], d: 'node に付ける指定。GC が回るたびに、片付けた量と時間を 1 行出す。' }
  };
  const TALIAS = {};
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', cam: CAMN, dur: 8000,
    metrics: { objs: '1', ref: '1', frames: '1', heap: '2' },
    terms: ['js', 'var', 'let', 'obj', 'list', 'assign', 'mem', 'ref', 'frame', 'heap'],
    now: [[0, 'let は名前を作る'], [1600, 'a は名前（名札）'], [3200, '= は結ぶ（写さない）'], [4800, '[1, 2] は配列（物）'], [6400, '矢印で名前を物に結ぶ']],
    paras: [p('このレッスンは、JavaScript で <code>let a = [1, 2]</code> と書いた時に、メモリの中で何が起きるかを見る。上の黒い札で 4 つの部分を左から確かめる。', 0),
      p('<b>名前</b>（a）と<b>物</b>（[1, 2] という配列）は別々の場所にある。名前は左の板（フレーム）に、物は右の台（ヒープ）に置かれる。', 1600),
      p('<b>=</b> は「写す」ではなく、<b>名前を物に結ぶ</b>（矢印を引く）という意味。', 3200),
      p('この「名前と物は別」が分かると、「b に足したのに a も変わった」という不思議が解ける。', 6400)],
    callout: ['たとえると', '物は倉庫の荷物、名前は荷物に付けた名札のひも。= はひもを結ぶこと。同じ荷物に名札を何本付けても、荷物は 1 つ。'],
    changes: [['+', '名前 a と、配列 [1, 2]']],
    draw(t) { let s = code(1) + heads(); s += frameCard('mod', [{ n: 'a', op: P(t, 1600, 1200) }], { dy: 230 }) + objCard('L2', { id: '#1', vals: ['1', '2'], cap: 2, ref: t >= 6400 ? 1 : 0, fresh: t < 6400, hl: t >= 4800 && t < 6400 });
      if (t >= 4800 && t < 6400) s += pulse(OX + OW - 60, OY.L2 + 20, t, C.yellow, 18);
      if (t >= 6400) s += ptr('mod', 0, 'L2', C.blue, P(t, 6400, 1200), { dy: 230, flow: true });
      s += anatomyFit(660, 90, [['let ', '#c9a0ff', '名前を作る'], ['a', '#7fb2ff', '名前（名札）', 'var'], [' = ', '#f5b46b', '結ぶ（写さない）', 'assign'], ['[1, 2]', '#f0d27a', '配列（物）', 'list']], t, { center: true, step: 1600, size: 34, rows: [2, 0, 1, 0] });
      return s; } };
  steps.unshift(INTRO);
  for (const st of steps) { const d = st.draw; st.draw = (t) => { STEP_T = t; ONLY = true; const r = d(t); ONLY = false; return r; }; }
  withNow(steps);
  LESSONS.push({ terms: TERMS, termAlias: TALIAS, scene: true, id: 'prg-006', tab: 'JavaScript（名前と物）', color: C.purple, kick: 'プログラミング ・ 段 2（仕組み）・ 見せ方：メモリと参照', title: '同じ物を指す変数',
    goal: 'フレーム・ヒープ・根から辿れるかで、別名の事故・関数の引数・物が片付く時を説明でき、写しを正しく作れるようになる',
    metrics: [{ k: 'objs', label: '生きている配列' }, { k: 'ref', label: '元を指す矢印' }, { k: 'frames', label: 'フレーム' }, { k: 'heap', label: '席の合計' }],
    legend: [['名前 a', C.blue], ['名前 b', C.orange], ['名前 c', C.green], ['名前 d', C.teal], ['関数の中・輪', C.purple], ['片付く', C.red]], steps, lab, tr, quiz, drawQuiz, quizCam: [0, 0, 1000, 600], note: '= は名前を物に結ぶだけ。直すと全員に見え、作ると別の物になる' });
})();
