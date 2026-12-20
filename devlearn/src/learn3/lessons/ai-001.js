// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// ================= ai-001：AI（機械学習）で文を分類する —— 見せ方の型：other（AI 分野の見本。D-32） =================
// 進め方：とは（結論とわけ）→ 言葉 → 動作（入力と出力・特徴・学習・推論・誤り・人に回す・学び直し・コード）→ まとめ。
// 同じ時に動く物は 1 つ。各ステップに実況（now）。1 回動いたら止まる（learn12 の host.js）。
(() => {
  // ---- 教材の分類器（本文・図・試す・やってみる・思い出すの数は全てここから計算する） ----
  const SAMPLES = [['予約したい', '予約係'], ['予約を変更', '予約係'], ['配送の予定', '配送係'], ['配送で届けて', '配送係'], ['いつ届ける', '配送係']];
  const WORDS = ['予約', '配送', '届け'];
  const TEAMS = ['予約係', '配送係'];
  const train = (rows) => WORDS.map((w) => TEAMS.map((t) => rows.filter(([x, a]) => a === t && x.includes(w)).length));
  const feat = (text) => WORDS.map((w) => (text.includes(w) ? 1 : 0));
  const classify = (text, table) => { const f = feat(text); const sc = TEAMS.map((_, k) => f.reduce((v, on, i) => v + on * table[i][k], 0));
    return { f, sc, label: sc[0] === sc[1] ? '人に確認' : TEAMS[sc[1] > sc[0] ? 1 : 0] }; };
  const TABLE = train(SAMPLES);
  const NORMAL = '明日届けて', WRONG = '予約を変更。配送も届け先もそのまま', TIE = '予約の配送';
  const FIX = [...SAMPLES, [WRONG, '予約係']], TABLE2 = train(FIX);
  const r1 = classify(NORMAL, TABLE), r2 = classify(WRONG, TABLE), r3 = classify(TIE, TABLE), r4 = classify(WRONG, TABLE2);

  const OB = {
    inbox: { k: 'queue', c: C.blue, f: '入力（メール）', s: '振り分けたい文' },
    box: { k: 'func', c: C.gray, f: '分類する AI', s: '文 → 係の名前', g: 'AI' },
    feat: { k: 'func', c: C.purple, f: '特徴を取り出す', s: '文 → 単語の有無（0 か 1）', g: '0/1' },
    samples: { k: 'queue', c: C.orange, f: '見本（正解つき）', s: '訓練データ（正解つきの文）' },
    table: { k: 'db', c: C.orange, f: '点数表（モデル）', s: '見本から数えた表' },
    sum: { k: 'func', c: C.teal, f: '点数を足す', s: '係ごとに合計して比べる', g: 'Σ' },
    resv: { k: 'block', c: C.blue, f: '予約係', s: '出力の 1 つ', g: '予約' },
    deli: { k: 'block', c: C.green, f: '配送係', s: '出力の 1 つ', g: '配送' },
    human: { k: 'block', c: C.red, f: '人が確認', s: '同点・自信が無い時', g: '人' }
  };
  const TERMID = { inbox: 'input', box: 'classify', feat: 'feature', samples: 'train', table: 'model', sum: 'infer', resv: 'label', deli: 'label', human: 'review' };
  const at = (id) => { const q = scnPos(id); return q ? { ...OB[id], ...q, sub: OB[id].s, id } : null; };
  const top = (id, up = 22) => { const o = at(id); return o ? objTop(o, up) : [500, 300]; };
  const CAM = [40, 10, 920, 570];
  const MOVE = 1800, GAP = 2200;
  const COL = { mail: C.blue, vec: C.purple, cnt: C.orange, score: C.teal, ok: C.green, bad: C.red };
  const path = (a, b, lift = 70) => { const A = top(a), B = top(b); return [A, [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - lift], B]; };
  const p = (h, at) => ({ h, at });
  const base = (lay, o = {}) => ({ cam: CAM, layout: lay, ...o });
  function scene(o = {}) { let s = '';
    for (const [a, b] of o.links || []) { const A = at(a), B = at(b); if (!A || !B || A.op < .3 || B.op < .3) continue;
      const live = (o.live || []).some(([x, y]) => x === a && y === b);
      s += line([[A.x, A.y], [B.x, B.y]], { c: live ? o.liveC || 'var(--ink)' : 'var(--ink)', w: 3, head: false, op: live ? .8 : .35, flow: live, flowC: o.liveC }); }
    const ids = Object.keys(OB).filter((id) => { const q = scnPos(id); return q && q.op > .01; }).sort((a, b) => at(a).y - at(b).y);
    for (const id of ids) { const q = at(id); s += drawObj(q, { op: q.op, hl: (o.hl || []).includes(id) }); }
    for (const id of ids) { const q = at(id); if (q.op > .3) s += objLabel(q, { sub: true, op: q.op, term: TERMID[id] }); }
    return s; }
  function move(t, t0, pts, lab, c, o = {}) { if (t < t0) return ''; const k = Lin(t, t0, MOVE); if (k >= 1 && !o.stay) return '';
    return tok(along(pts, k), lab, c, { w: 104, size: 15 }); }
  const moving = (t, ...t0s) => t0s.some((t0) => t >= t0 && t < t0 + MOVE);
  const live = (t, pairs) => pairs.filter(([t0]) => t >= t0 && t < t0 + MOVE).map(([, a, b]) => [a, b]);
  const say = (id, txt, c, op = 1, up = 150, dx = 0) => { const q = top(id, up); return badge(q[0] + dx, q[1], txt, c, { center: true, size: 15, op, flat: true }); };
  const ans = (id, txt, c, op = 1) => say(id, txt, c, op, -20, -200);   // 答えの札は物の左に（上の物の名札と重ならない）
  // 特徴・点数を並べて見せる板（等幅。数は計算した物）
  const board = (x, y, title, rows, o = {}) => card(x, y, [[title, 'var(--mut)'], ...rows], { w: o.w || 300, size: 15, lh: o.lh || 25, op: o.op ?? 1 });
  const vecRows = (text, upto = 3) => WORDS.map((w, i) => [`「${w}」を含む？ ${i < upto ? (feat(text)[i] ? '1（はい）' : '0（いいえ）') : '…'}`, i < upto ? (feat(text)[i] ? C.purple : 'var(--mut)') : 'var(--mut)']);
  const tableRows = (tb, upto = 99, hiCol = -1) => [['語      予約係  配送係', 'var(--mut)'], ...WORDS.map((w, i) => [`${(w + '　　').slice(0, 2)}      ${i < upto ? tb[i][0] : '·'}       ${i < upto ? tb[i][1] : '·'}`, i < upto ? (hiCol >= 0 ? TEAMS[hiCol] === '予約係' ? C.blue : C.green : 'var(--ink)') : 'var(--mut)'])];
  const scoreRows = (r, upto = 2) => TEAMS.map((tm, k) => [`${tm}：${k < upto ? WORDS.map((w, i) => `${r.f[i]}×${TABLE[i][k]}`).join(' + ') + ' = ' + r.sc[k] : '…'}`, k < upto ? (k ? C.green : C.blue) : 'var(--mut)']);

  const L_ALL = { inbox: [180, 300, .74], feat: [345, 235, .8], table: [470, 430, .78], sum: [610, 260, .8], resv: [825, 175, .76], deli: [825, 390, .76] };
  const L_IO = { inbox: [215, 330, 1.05], box: [500, 300, 1.25], resv: [790, 200, 1], deli: [790, 420, 1] };
  const L_FEAT = { inbox: [190, 360, 1.05], feat: [470, 310, 1.25] };
  const L_LEARN = { samples: [210, 350, 1.1], table: [520, 330, 1.25] };
  const L_INFER = { feat: [170, 300, .95], table: [330, 450, .9], sum: [500, 270, 1.1], resv: [830, 180, .95], deli: [830, 400, .95] };
  const L_TIE = { sum: [300, 300, 1.05], resv: [620, 160, .85], deli: [620, 450, .85], human: [820, 310, 1.05] };
  const L_FIX = { samples: [170, 330, .95], table: [420, 330, 1.05], sum: [620, 270, .95], resv: [830, 230, .95] };
  const L_CODE = { feat: [190, 430, .72], table: [500, 445, .72], sum: [810, 430, .72] };

  const STEPS = [
    { kind: 'problem', short: 'なぜ', title: 'なぜ AI か：規則を人が書かず、見本から点数表を作る', ...base(L_ALL), dur: 3 * GAP + 2400,
      metrics: { in: '明日届けて', out: '—', samples: SAMPLES.length + ' 件' },
      now: [[0, '文を 3 つの語の「ある・ない」に直す'], [GAP, '見本から作った点数表で、係ごとに点数を足す'], [2 * GAP, '点数の大きい係を答えにする'], [3 * GAP, '結論：規則を人が書かず、見本から作る']],
      paras: [p(`<b>結論</b>：ここで作る AI は、問い合わせのメールを「予約係」か「配送係」に振り分ける。仕組みは 3 つだけ。文を数に直す → 見本から作った<b>点数表</b>で係ごとに点数を足す → 大きい方を答えにする。`, 0),
        p(`<b>なぜ要るか</b>：振り分けの規則（「届け」があれば配送係…）を人が全部書くと、言い方が増えるたびに漏れる。見本（正解つきのメール）から表を<b>数えて作れば</b>、言い方が増えても見本を足すだけで直る。これが<b>機械学習</b>の考え方。`, GAP),
        p(`この回で、入力・特徴・学習・推論・誤り・学び直しを順に動かし、最後に同じ仕組みの 10 行の JavaScript を読む。`, 3 * GAP)],
      callout: ['この回でできるようになること', '文の分類 AI が「何を入れて、何を数えて、どう答えを出すか」を数で追える。間違えた時に、見本を直すのか人に回すのかを決められる。'],
      changes: [['+', '全体の流れ：特徴 → 点数表 → 足す → 係を選ぶ']],
      draw(t) { const s0 = scene({ links: [['inbox', 'feat'], ['feat', 'sum'], ['table', 'sum'], ['sum', 'deli'], ['sum', 'resv']], live: live(t, [[0, 'inbox', 'feat'], [GAP, 'feat', 'sum'], [2 * GAP, 'sum', 'deli']]), liveC: C.teal });
        let s = s0 + nowLine(t, this.now);
        s += move(t, 0, path('inbox', 'feat', 40), NORMAL, COL.mail) + move(t, GAP, path('feat', 'sum', 40), '0 0 1', COL.vec) + move(t, 2 * GAP, path('sum', 'deli', 30), '配送係', COL.ok);
        if (t > 2 * GAP + MOVE) s += ans('deli', '答え：配送係', C.green, P(t, 2 * GAP + MOVE, 400));
        return s; } },
    { kind: 'mech', short: '入力と出力', title: '渡すのは文、受け取るのは係の名前', ...base(L_IO), dur: 2 * GAP + 2200,
      metrics: { in: NORMAL, out: '—', samples: SAMPLES.length + ' 件' },
      now: [[0, '入力：メールの文「明日届けて」を AI に渡す'], [GAP, '出力：係の名前「配送係」が返る']],
      paras: [p(`AI を 1 つの箱として見ると、<b>入力</b>は文字の並び（ここでは「${NORMAL}」）、<b>出力</b>は決まった種類の中の 1 つ（予約係か配送係）。決まった種類から選ぶことを<b>分類</b>、選ばれた名前を<b>ラベル</b>という。`, 0),
        p(`出力が「予約係」「配送係」の 2 つに限られているので、自由な文章を書く AI よりずっと単純で、正しいかを確かめやすい。仕事に入れる時の最初の題に向いている。`, GAP)],
      callout: ['エンジニアの目で', '入力の形（文字列）と出力の形（2 つのどれか）を先に決める。これが決まらないと、見本も試験も作れない。'],
      changes: [['+', '入力：文字列'], ['+', '出力：予約係 / 配送係']],
      draw(t) { let s = scene({ links: [['inbox', 'box'], ['box', 'resv'], ['box', 'deli']], live: live(t, [[0, 'inbox', 'box'], [GAP, 'box', 'deli']]), liveC: C.blue }) + nowLine(t, this.now);
        s += move(t, 0, path('inbox', 'box', 50), NORMAL, COL.mail) + move(t, GAP, path('box', 'deli', 40), '配送係', COL.ok);
        if (t > GAP + MOVE) s += say('deli', 'ラベル：配送係', C.green, P(t, GAP + MOVE, 400), -170, -40);
        return s; } },
    { kind: 'mech', short: '特徴', title: '特徴：文を「語があるか」の 0 と 1 に直す', ...base(L_FEAT), dur: GAP + 4800 + 2200,
      metrics: { in: NORMAL, out: '0 0 1', samples: SAMPLES.length + ' 件' },
      now: [[0, '文が「特徴を取り出す」に入る'], [GAP, '「予約」を含む？ → 0'], [GAP + 1600, '「配送」を含む？ → 0'], [GAP + 3200, '「届け」を含む？ → 1'], [GAP + 4800, '文が 3 つの数 [0, 0, 1] になった']],
      paras: [p(`コンピュータは文の意味を直接は扱えない。そこで決めた語（予約・配送・届け）ごとに「文に含まれるか」を調べ、含めば 1、無ければ 0 にする。この数の並びを<b>特徴</b>という。`, 0),
        p(`「${NORMAL}」は「届け」だけを含むので、特徴は <b>[0, 0, 1]</b>。`, GAP),
        p(`これ以降、AI は文ではなくこの 3 つの数だけを見る。語の順番や「〜しない」といった意味は消える。これが後で誤りの原因になる（ステップ 7）。`, GAP + 4800)],
      callout: ['実際には', '実務では語を数千〜数万に増やしたり、語の重要さで重みを付けたり、文全体を数百個の数に直す方法（埋め込み）を使う。考え方は同じで、「文 → 数の並び」に直してから計算する。'],
      changes: [['+', `特徴：[${feat(NORMAL).join(', ')}]`]],
      draw(t) { let s = scene({ links: [['inbox', 'feat']], live: live(t, [[0, 'inbox', 'feat']]), liveC: C.purple, hl: t > GAP ? ['feat'] : [] }) + nowLine(t, this.now);
        s += move(t, 0, path('inbox', 'feat', 50), NORMAL, COL.mail);
        if (t > GAP) { const up = t < GAP + 1600 ? 1 : t < GAP + 3200 ? 2 : 3; s += board(640, 150, `「${NORMAL}」の特徴`, vecRows(NORMAL, up), { op: P(t, GAP, 300) }); }
        if (t > 3 * GAP) s += say('feat', `[${feat(NORMAL).join(', ')}]`, C.purple, P(t, 3 * GAP, 400), 140);
        return s; } },
    { kind: 'mech', short: '学習', title: '学習：見本を数えて点数表（モデル）を作る', ...base(L_LEARN), dur: (SAMPLES.length + 1) * 1600 + 2600,
      metrics: { in: '見本 5 件', out: '点数表', samples: SAMPLES.length + ' 件' },
      now: [...SAMPLES.map(([x, a], i) => [i * 1600, `見本「${x}」→ ${a}：含む語の欄に +1`]), [SAMPLES.length * 1600, '点数表ができた（これがモデル）']],
      paras: [p(`<b>見本</b>（<b>訓練データ</b>）は、メールと正しい係の組。ここでは ${SAMPLES.length} 件。見本を 1 件ずつ読み、そのメールが含む語の欄の、正解の係の列に 1 を足す。`, 0),
        p(`5 件を数え終えると表ができる。「予約」は予約係で ${TABLE[0][0]} 回、「配送」「届け」は配送係で ${TABLE[1][1]} 回ずつ出た。この表が<b>モデル</b>で、表を作る作業が<b>学習</b>。`, SAMPLES.length * 1600)],
      callout: ['ポイント', '規則は 1 行も書いていない。表の数は見本だけから決まる。見本を変えると表が変わり、答えも変わる（試すで確かめる）。'],
      changes: [['+', '点数表：予約 [2, 0]・配送 [0, 2]・届け [0, 2]']],
      draw(t) { let s = scene({ links: [['samples', 'table']], live: SAMPLES.map((_, i) => [i * 1600]).some(([t0]) => t >= t0 && t < t0 + 1300) ? [['samples', 'table']] : [], liveC: C.orange, hl: ['table'] }) + nowLine(t, this.now);
        const n = Math.min(SAMPLES.length, Math.floor(t / 1600) + (t % 1600 > 1300 ? 1 : 0));
        SAMPLES.forEach(([x, a], i) => { const t0 = i * 1600; if (t >= t0 && t < t0 + 1300) s += tok(along(path('samples', 'table', 60), Lin(t, t0, 1300)), x, a === '予約係' ? C.blue : C.green, { w: 110, size: 14 }); });
        s += board(650, 150, `点数表（見本 ${n} 件を数えた）`, tableRows(train(SAMPLES.slice(0, n))).map((r, i) => (i ? [r[0], 'var(--ink)'] : r)), { w: 290 });
        if (t > SAMPLES.length * 1600) s += say('table', 'モデルができた', C.orange, P(t, SAMPLES.length * 1600, 400), 150);
        return s; } },
    { kind: 'mech', short: '推論', title: '推論：特徴と点数表を掛けて足し、大きい係を選ぶ', ...base(L_INFER), dur: 4 * GAP,
      metrics: { in: NORMAL, out: r1.label, samples: SAMPLES.length + ' 件' },
      now: [[0, '特徴 [0, 0, 1] を「点数を足す」へ渡す'], [GAP, `予約係：0×2 + 0×0 + 1×0 = ${r1.sc[0]}`], [GAP + 1600, `配送係：0×0 + 0×2 + 1×2 = ${r1.sc[1]}`], [3 * GAP, `${r1.sc[1]} > ${r1.sc[0]} なので答えは配送係`]],
      paras: [p(`新しいメールに答えを出すことを<b>推論</b>という。特徴の 1 の所だけ、点数表の数を係ごとに足す。`, 0),
        p(`「${NORMAL}」は「届け」だけが 1。予約係は <b>${r1.sc[0]}</b> 点、配送係は <b>${r1.sc[1]}</b> 点。`, GAP),
        p(`大きい方の<b>配送係</b>を出力する。学習（表を作る）は前もって 1 回、推論（表で足す）はメールが来るたびに行う。`, 3 * GAP)],
      changes: [['+', `点数：予約係 ${r1.sc[0]}・配送係 ${r1.sc[1]}`], ['+', `出力：${r1.label}`]],
      draw(t) { let s = scene({ links: [['feat', 'sum'], ['table', 'sum'], ['sum', 'resv'], ['sum', 'deli']], live: live(t, [[0, 'feat', 'sum'], [3 * GAP, 'sum', 'deli']]), liveC: C.teal, hl: t > GAP && t < 3 * GAP ? ['table', 'sum'] : [] }) + nowLine(t, this.now);
        s += move(t, 0, path('feat', 'sum', 40), '0 0 1', COL.vec);
        if (t > GAP) s += board(440, 470, '係ごとの点数', scoreRows(r1, t < GAP + 1600 ? 1 : 2), { w: 320, op: P(t, GAP, 300) });
        s += move(t, 3 * GAP, path('sum', 'deli', 30), r1.label, COL.ok);
        if (t > 3 * GAP + MOVE) s += ans('deli', `答え：${r1.label}`, C.green, P(t, 3 * GAP + MOVE, 400));
        return s; } },
    { kind: 'fail', short: '誤り', title: '誤り：語があるかだけを見るので、意味を取り違える', ...base(L_INFER), dur: 4 * GAP,
      metrics: { in: '予約を変更…', out: r2.label + '（誤り）', samples: SAMPLES.length + ' 件' },
      now: [[0, '「予約を変更…」の特徴は [1, 1, 1]'], [GAP, `予約係 ${r2.sc[0]} 点・配送係 ${r2.sc[1]} 点`], [2 * GAP, '答えは配送係。でも本当は予約の変更'], [3 * GAP, '原因：「そのまま」の意味を見ていない']],
      paras: [p(`「${WRONG}」は予約の変更の連絡。だが 3 つの語を全部含むので、特徴は <b>[1, 1, 1]</b>。`, 0),
        p(`予約係は ${r2.sc[0]} 点、配送係は ${r2.sc[1]} 点で、AI は<b>配送係</b>と答える。正解（予約係）と違う答えを<b>誤分類</b>という。`, GAP),
        p(`特徴は語の「ある・ない」だけなので、「配送も届け先も<b>そのまま</b>」という否定の意味が消えている。表を作り直すか、もっと良い特徴にしない限り、同じ間違いを繰り返す。`, 3 * GAP)],
      callout: ['ポイント', 'AI の誤りには原因がある。どの特徴とどの点数で答えが決まったかを追えば、直す場所（見本・特徴・人に回す線）を選べる。'],
      changes: [['-', `誤分類：正解は予約係、答えは ${r2.label}`]],
      draw(t) { let s = scene({ links: [['feat', 'sum'], ['table', 'sum'], ['sum', 'resv'], ['sum', 'deli']], live: live(t, [[0, 'feat', 'sum'], [2 * GAP, 'sum', 'deli']]), liveC: C.red }) + nowLine(t, this.now);
        s += move(t, 0, path('feat', 'sum', 40), '1 1 1', COL.vec);
        if (t > GAP) s += board(440, 470, '係ごとの点数', scoreRows(r2), { w: 320, op: P(t, GAP, 300) });
        s += move(t, 2 * GAP, path('sum', 'deli', 30), r2.label, COL.bad);
        if (t > 2 * GAP + MOVE) { const q = top('deli', -20); s += ans('deli', '誤り（正解は予約係）', C.red, P(t, 2 * GAP + MOVE, 400)) + cross(q[0] - 330, q[1], 14, C.red); }
        return s; } },
    { kind: 'fix', short: '人に回す', title: '同点は人に回す：自動で決めない線を作る', ...base(L_TIE), dur: 3 * GAP + 1000,
      metrics: { in: TIE, out: r3.label, samples: SAMPLES.length + ' 件' },
      now: [[0, `「${TIE}」は予約係 ${r3.sc[0]} 点・配送係 ${r3.sc[1]} 点`], [GAP, '同点なので、どちらにも送らない'], [2 * GAP, '「人が確認」へ回す']],
      paras: [p(`「${TIE}」は予約係 ${r3.sc[0]} 点、配送係 ${r3.sc[1]} 点の<b>同点</b>。表だけでは決められない。`, 0),
        p(`こういう時に無理に選ばせず、<b>人が確認</b>する所へ回す。点の差が小さい時も人に回す、と線を決めておくと、誤分類が客に届く前に止められる。`, GAP),
        p(`どこまで AI に任せ、どこから人が見るかを決めるのは、AI を仕事に入れるエンジニアの役目。`, 2 * GAP)],
      changes: [['+', '同点 → 人が確認']],
      draw(t) { let s = scene({ links: [['sum', 'resv'], ['sum', 'deli'], ['sum', 'human']], live: live(t, [[2 * GAP, 'sum', 'human']]), liveC: C.red }) + nowLine(t, this.now);
        s += board(80, 440, '係ごとの点数', scoreRows(r3), { w: 380 });
        if (t > GAP && t < 2 * GAP) s += say('resv', '？', C.gray, 1, 10, 120) + say('deli', '？', C.gray, 1, 10, 120);
        s += move(t, 2 * GAP, path('sum', 'human', 40), TIE, COL.bad);
        if (t > 2 * GAP + MOVE) s += say('human', '人が読んで決める', C.red, P(t, 2 * GAP + MOVE, 400), 130);
        return s; } },
    { kind: 'fix', short: '学び直し', title: '学び直し：間違えた文に正解を付けて見本に足す', ...base(L_FIX), dur: 4 * GAP,
      metrics: { in: '予約を変更…', out: r4.label, samples: FIX.length + ' 件' },
      now: [[0, '誤った文に正解「予約係」を付けて見本に足す'], [GAP, '6 件で数え直す：予約・配送・届けの予約係の欄が +1'], [2 * GAP, `同じ文が予約係 ${r4.sc[0]} 点・配送係 ${r4.sc[1]} 点に`], [3 * GAP, '今度は予約係と答える']],
      paras: [p(`誤分類した「${WRONG}」に正解の<b>予約係</b>を付けて、見本に加える（${FIX.length} 件）。`, 0),
        p(`数え直すと、予約・配送・届けの予約係の欄がそれぞれ 1 増える。表が変わった。`, GAP),
        p(`同じ文の点は予約係 <b>${r4.sc[0]}</b>・配送係 <b>${r4.sc[1]}</b> になり、正しく予約係と答える。ただし他の文の点も変わる（「${NORMAL}」の予約係の点は ${classify(NORMAL, TABLE2).sc[0]} に増えた）。直した後は、前に合っていた文も試し直す。`, 2 * GAP)],
      callout: ['エンジニアの目で', '見本を足して学び直したら、必ず前の試験の文も流し直す（回帰試験）。1 つ直して別の所が壊れることがある。'],
      changes: [['+', '見本 6 件目：予約を変更。配送も届け先もそのまま → 予約係'], ['~', '点数表：予約 [3, 0]・配送 [1, 2]・届け [1, 2]']],
      draw(t) { let s = scene({ links: [['samples', 'table'], ['table', 'sum'], ['sum', 'resv']], live: live(t, [[0, 'samples', 'table'], [3 * GAP, 'sum', 'resv']]), liveC: C.orange, hl: t > GAP && t < 2 * GAP ? ['table'] : [] }) + nowLine(t, this.now);
        s += move(t, 0, path('samples', 'table', 50), '予約を変更…→予約係', C.blue);
        s += board(560, 395, t > GAP ? '点数表（見本 6 件）' : '点数表（見本 5 件）', tableRows(t > GAP ? TABLE2 : TABLE), { w: 290, lh: 22 });
        if (t > 2 * GAP) s += board(80, 455, '同じ文の点数', TEAMS.map((tm, k) => [`${tm}：${r4.sc[k]}`, k ? C.green : C.blue]), { w: 260, op: P(t, 2 * GAP, 300) });
        s += move(t, 3 * GAP, path('sum', 'resv', 30), r4.label, COL.ok);
        if (t > 3 * GAP + MOVE) s += say('resv', `答え：${r4.label}`, C.blue, P(t, 3 * GAP + MOVE, 400), 120);
        return s; } },
    { kind: 'inside', short: 'コード', title: 'コードで確かめる：同じ仕組みは 10 行で書ける', ...base(L_CODE), dur: 4 * GAP,
      metrics: { in: NORMAL, out: r1.label, samples: SAMPLES.length + ' 件' },
      now: [[0, '1〜3 行目：見本と語と係を決める'], [GAP, '4〜5 行目：学習 = 見本を数えて表を作る'], [2 * GAP, '6〜8 行目：推論 = 特徴の 1 の所の点数を足す'], [3 * GAP, '9〜10 行目：大きい方、同点は人に']],
      paras: [p('図で動かした仕組みは、そのまま JavaScript で書ける。行ごとに、図のどの部品かを対応させる。', 0),
        p('<b>train</b> が学習（点数表を作る）、<b>classify</b> が推論（特徴を作り、点数を足して選ぶ）。', GAP),
        p('「やってみる」で、この 10 行を実際に動かし、誤分類と学び直しを自分で確かめる。', 3 * GAP)],
      changes: [['+', 'train（学習）と classify（推論）']],
      draw(t) { const hi = t < GAP ? [0, 3] : t < 2 * GAP ? [3, 5] : t < 3 * GAP ? [5, 8] : [8, 10];
        const code = ["const samples = [['予約したい','予約係'], …];  // 見本", "const words = ['予約','配送','届け'];", "const teams = ['予約係','配送係'];", 'const train = (rows) => words.map(w => teams.map(t =>', "  rows.filter(([x, a]) => a === t && x.includes(w)).length));", 'function classify(text, tb) {', '  const f = words.map(w => text.includes(w) ? 1 : 0);  // 特徴', '  const sc = [0, 1].map(k => f.reduce((s, x, i) => s + x * tb[i][k], 0));', "  return sc[0] === sc[1] ? '人に確認' : teams[sc[1] > sc[0] ? 1 : 0];", '}'];
        let s = card(70, 70, code.map((ln, i) => [`${String(i + 1).padStart(2)}  ${ln}`, i >= hi[0] && i < hi[1] ? '#f2c14e' : '#d7dae0', i >= hi[0] && i < hi[1] ? 1 : .55]), { w: 860, size: 14, lh: 26, dark: true });
        const part = t < GAP ? null : t < 2 * GAP ? 'table' : t < 3 * GAP ? 'feat' : 'sum';
        s += scene({ hl: part ? [part] : [] });
        return s + nowLine(t, this.now, 500, 40); } },
    { kind: 'sum', short: 'まとめ', title: 'まとめ：特徴 → 学習 → 推論 → 誤りを追って直す', ...base(L_ALL), dur: 4 * GAP,
      metrics: { in: '—', out: '—', samples: FIX.length + ' 件' },
      now: [[0, '特徴：文を語の 0 / 1 に直す'], [GAP, '学習：見本から点数表を数える'], [2 * GAP, '推論：点数を足して大きい係'], [3 * GAP, '誤りは原因を追い、見本を足すか人に回す']],
      paras: [p('文の分類 AI は、<b>特徴</b>（文 → 数）・<b>学習</b>（見本 → 点数表）・<b>推論</b>（点数を足して選ぶ）の 3 つでできている。', 0),
        p('答えは見本で決まる。誤分類したら、どの語のどの点で決まったかを追い、見本を足して学び直すか、同点・接戦を人に回す線を引く。直したら前の試験も流し直す。', 2 * GAP),
        p('次の回では、見本の一部を試験用に取っておき、AI の正しさを数（正解率）で測る。', 3 * GAP)],
      changes: [['+', '特徴 → 学習 → 推論 → 評価と学び直し']],
      draw(t) { let s = scene({ links: [['inbox', 'feat'], ['feat', 'sum'], ['table', 'sum'], ['sum', 'deli'], ['sum', 'resv']], hl: t < GAP ? ['feat'] : t < 2 * GAP ? ['table'] : t < 3 * GAP ? ['sum'] : ['resv', 'deli'] }) + nowLine(t, this.now);
        s += move(t, 0, path('inbox', 'feat', 40), NORMAL, COL.mail) + move(t, 2 * GAP, path('sum', 'deli', 30), '配送係', COL.ok);
        return s; } }
  ];

  // ---- 試す：見本を変えると表と答えが変わる ----
  const TESTS = [NORMAL, WRONG, TIE, '明日予約したい'];
  const TRUTH = ['配送係', '予約係', '人に確認', '予約係'];
  function labTable(Pm) { const rows = [...SAMPLES]; for (let i = 0; i < Pm.addR; i++) rows.push([WRONG, '予約係']); for (let i = 0; i < Pm.addD; i++) rows.push(['届け先を変えたい', '配送係']); return train(rows); }
  const lab = { title: '見本を足すと、点数表と答えはどう変わるか', cam: [0, 0, 1000, 600],
    intro: '見本の件数を変えると、点数表が数え直され、4 つの試験の文の答えが計算し直される。どの文が直り、どの文が変わったかを見る。',
    params: [{ k: 'addR', label: '「予約を変更。配送も届け先もそのまま → 予約係」を足す数', min: 0, max: 3, step: 1, v: 0, unit: ' 件' }, { k: 'addD', label: '「届け先を変えたい → 配送係」を足す数', min: 0, max: 3, step: 1, v: 0, unit: ' 件' }],
    results(Pm) { const tb = labTable(Pm); const res = TESTS.map((x) => classify(x, tb).label); const ok = res.filter((r, i) => r === TRUTH[i]).length;
      return [['見本の数', `${SAMPLES.length + Pm.addR + Pm.addD} 件`], ['試験の正解', `${ok} / ${TESTS.length}`], ['点数表「届け」', `予約係 ${tb[2][0]}・配送係 ${tb[2][1]}`], ['点数表「配送」', `予約係 ${tb[1][0]}・配送係 ${tb[1][1]}`]]; },
    preds: [{ q: '「予約を変更…→予約係」を 1 件足すと、誤分類していた文は？', opts: ['配送係のまま', '予約係に直る', '人に確認になる'], ans: 1, why: `予約係が 2+1+1+1=5 点、配送係が 0+2+2=4 点になり、予約係が上回る。`, tryit: '上の数を 1 にする' },
      { q: '「届け先を変えたい → 配送係」を 3 件足すと、直っていた文は？', opts: ['予約係のまま', '配送係に戻る'], ans: 1, why: '「届け」の配送係の点が増え、同じ文の配送係の点が予約係を上回る。見本の偏りで答えが変わる。', tryit: '下の数を 3 にする' }],
    draw(Pm, t) { const tb = labTable(Pm); const k = clamp(t / 1600); let s = slab(40, 40, 920, 520, { r: 16 }) + T(500, 78, '試験の文ごとの点数（青：予約係・緑：配送係）', { a: 'middle', size: 16, w: 800 });
      TESTS.forEach((x, i) => { const r = classify(x, tb); const y = 140 + i * 100; const ok = r.label === TRUTH[i];
        s += T(80, y + 26, x.length > 14 ? x.slice(0, 14) + '…' : x, { size: 15, w: 700 });
        r.sc.forEach((v, j) => { const w = v * 46 * k; s += `<rect x="360" y="${y + j * 26}" width="${Math.max(2, w)}" height="20" rx="6" style="fill:${j ? C.green : C.blue}"/>` + T(368 + w, y + j * 26 + 16, String(v), { size: 14, w: 800 }); });
        s += badge(820, y + 22, `${r.label} ${ok ? '○' : '×'}`, ok ? C.green : C.red, { center: true, size: 14, flat: true, k: 1 }); });
      return s; } };

  // ---- やってみる：Node の端末の模擬（10 行のファイルを動かす） ----
  const tr = { cam: CAM, layout: L_INFER, ps: 'you@pc:~/ai$', who: '先輩', req: 'classify.js（コードのステップの 10 行）で、誤分類を見つけて、見本を足して直してみて。直した後は前の文も試し直すこと。',
    cards: [`node classify.js "${NORMAL}"`, `node classify.js "${WRONG}"`, `node train.js --add "${WRONG}=予約係"`, `node classify.js "${WRONG}"`, `node classify.js "${NORMAL}"`],
    refs: [['Node.js', 'https://nodejs.org/api/cli.html']],
    tasks: [{ t: '「明日届けて」を分類する（予想：配送係。特徴は「届け」だけ 1）', ok: (s) => s.f.n1 }, { t: '誤分類する文を分類して点数を読む（予想：配送係と誤る。3 語すべて 1 になる）', ok: (s) => s.f.w1 }, { t: '正解を付けて見本に足し、同じ文を試す（予想：予約係に変わる）', ok: (s) => s.f.w2 }, { t: '「明日届けて」も試し直す（予想：配送係のまま。回帰試験）', ok: (s) => s.f.n2 }],
    init: () => ({ lines: [{ o: '# この画面の中だけの模擬。classify.js はコードのステップの 10 行と同じ', k: 'd' }], hist: [], f: {}, fixed: false }),
    metrics: (s) => ({ in: '—', out: s.f.w2 ? '予約係（直った）' : s.f.w1 ? '配送係（誤り）' : '—', samples: (s.fixed ? FIX.length : SAMPLES.length) + ' 件' }),
    run(cmd, s) { const c = cmd.replace(/\s+/g, ' ').trim(); const o = (x, k) => ({ o: x, k }); const tb = s.fixed ? TABLE2 : TABLE;
      const m = /^node classify\.js "(.+)"$/.exec(c);
      if (m) { const r = classify(m[1], tb);
        if (m[1] === NORMAL) { if (s.fixed) s.f.n2 = true; else s.f.n1 = true; }
        if (m[1] === WRONG) { if (s.fixed) s.f.w2 = true; else s.f.w1 = true; }
        return { out: [o(`特徴 [${r.f.join(', ')}]  （予約・配送・届け）`), o(`予約係 ${r.sc[0]}  配送係 ${r.sc[1]}`), o(`答え：${r.label}`, 'h'), o(`# 結果：${(m[1] === WRONG && !s.fixed) ? '予想どおり誤り（正解は予約係）' : '予想どおり ' + r.label}`, 'd')] }; }
      if (c === `node train.js --add "${WRONG}=予約係"`) { s.fixed = true; return { out: [o(`見本 ${FIX.length} 件で数え直した`), ...WORDS.map((w, i) => o(`${w}：予約係 ${TABLE2[i][0]}  配送係 ${TABLE2[i][1]}`)), o('# 表が変わった。前の文も試し直す', 'd')] }; }
      if (c === 'help') return { out: [o('使える命令：下の見本を押すと入る')] };
      return { out: [o('この場面では使えない（help）', 'e')] }; },
    draw(s, t) { let st = scene({ links: [['feat', 'sum'], ['table', 'sum'], ['sum', 'resv'], ['sum', 'deli']] });
      if (s.fixed) st += say('table', '見本 6 件で学び直した', C.orange, 1, 150);
      return st; } };

  // ---- 思い出す ----
  const quiz = [{ k: 'order', q: '新しいメールに答えを出すまでを、順に並べる', items: ['特徴を取り出す', '点数表の数を足す', '大きい係を選ぶ'], shuffled: ['大きい係を選ぶ', '特徴を取り出す', '点数表の数を足す'], why: '文を 0 / 1 に直し、1 の所の点数を係ごとに足し、大きい方を答えにする。' },
    { k: 'hit', q: '見本から数えて作った物（モデル）はどれ？', hits: ['feat', 'table', 'sum'], ans: 'table', why: '点数表が学習の結果（モデル）。特徴と足し算は推論のたびに行う。' },
    { k: 'num', q: `「${NORMAL}」の配送係の点数は？（点数表は予約 [2, 0]・配送 [0, 2]・届け [0, 2]）`, ans: r1.sc[1], why: `「届け」だけが 1 なので、配送係は 0×0 + 0×2 + 1×2 = ${r1.sc[1]}。` },
    { k: 'pick', q: `「${WRONG}」を配送係と間違えた原因は？`, opts: ['計算の誤り', '特徴が語の有無だけで、「そのまま」の意味が消えるから', '見本が多すぎるから'], ans: 1, why: '3 つの語を全部含むので特徴は [1, 1, 1]。否定の意味は特徴に残らない。' },
    { k: 'pick', q: '見本を足して学び直した後、まずすることは？', opts: ['すぐ公開する', '前に合っていた文も試し直す', '見本を全部消す'], ans: 1, why: '表が変わると他の文の点も変わる。回帰試験で、直したつもりで壊していないかを確かめる。' }];
  function drawQuiz(t, hits) { let s = scene();
    hits.forEach((id) => { const o = at(id); if (!o) return; const [fw, fd] = objFoot(o); s += pad(o.x, o.y, (fw + 70) * o.s, (fd + 70) * o.s, C.blue, { f: 14, id }) + pulse(o.x, o.y, t, C.blue, 30, { iso: true }); });
    return s; }

  const TERMS = {
    ai: { t: 'AI（人工知能）', m: ['AI'], d: '見分ける・予測する・文を書くなど、人の知的な働きをコンピュータで行う技術の総称。' },
    ml: { t: '機械学習', m: ['機械学習'], d: '規則を人が書く代わりに、見本（データ）から規則や数を作る方法。AI を作る代表的なやり方。' },
    input: { t: '入力', m: ['入力'], d: 'AI に渡す物。ここではメールの文（文字列）。' },
    output: { t: '出力', m: ['出力'], d: 'AI が返す物。ここでは係の名前。' },
    classify: { t: '分類', m: ['分類'], d: '決まった種類（ここでは予約係・配送係）の中から 1 つを選ぶこと。' },
    label: { t: 'ラベル', m: ['ラベル'], d: '分類で選ばれる種類の名前。ここでは予約係か配送係。' },
    feature: { t: '特徴', m: ['特徴'], d: '入力を計算できる数の並びに直した物。ここでは語があれば 1、無ければ 0 の 3 つの数。' },
    train: { t: '見本（訓練データ）', m: ['見本', '訓練データ'], d: '入力と正しい答えの組。学習の材料になる。' },
    learn: { t: '学習', m: ['学習'], d: '見本から、答えを出すための数（ここでは点数表）を作ること。' },
    model: { t: 'モデル', m: ['モデル', '点数表'], d: '学習で作った、答えを出すための数の集まり。ここでは語ごと・係ごとの点数の表。' },
    infer: { t: '推論', m: ['推論'], d: '学習で作ったモデルを使って、新しい入力に答えを出すこと。' },
    miss: { t: '誤分類', m: ['誤分類'], d: '正しいラベルと違う答えを出すこと。' },
    review: { t: '人が確認', m: ['人が確認'], d: 'AI が決めきれない時（同点・接戦）に、人が読んで決める所。誤りを客に届けないための線。' },
    js: { t: 'JavaScript', m: ['JavaScript'], d: 'ブラウザや Node.js の上で動くプログラムの言語。この回の最後に 10 行のコードを読む。' },
    regress: { t: '回帰試験', m: ['回帰試験'], d: '直した後に、前に合っていた入力も流し直して、別の所が壊れていないかを確かめること。' }
  };
  const INTRO = { kind: 'intro', short: '言葉', title: '始める前に：言葉をそろえる', ...base(L_ALL), dur: 2 * GAP + 1200,
    metrics: { in: '—', out: '—', samples: SAMPLES.length + ' 件' },
    terms: ['ai', 'ml', 'input', 'output', 'classify', 'label', 'feature', 'train', 'learn', 'model', 'infer', 'miss', 'review', 'regress', 'js'],
    now: [[0, '登場する部品：入力・特徴・点数表・足し算・係'], [GAP, '左から右へ、メールが係の名前に変わっていく']],
    paras: [p('<b>AI で文を分類する</b>とは、届いた文を決まった種類のどれかに振り分けることをコンピュータに任せること。この回では、問い合わせのメールを「予約係」か「配送係」に振り分ける。まず登場する物と言葉をそろえる。', 0),
      p('左の<b>入力</b>（メール）が<b>特徴</b>（0 と 1）になり、<b>モデル</b>（点数表）で<b>推論</b>され、右の<b>ラベル</b>（係の名前）になる。点数表は<b>見本</b>から<b>学習</b>で作る。', GAP)],
    callout: ['たとえると', '郵便の仕分け係が、宛名の語を見て箱を選ぶのに似ている。違いは、どの語ならどの箱かを人が教えず、正解つきの見本を数えて決めること。'],
    changes: [['+', '部品：入力・特徴・点数表・足し算・係']],
    draw(t) { return scene({ links: [['inbox', 'feat'], ['feat', 'sum'], ['table', 'sum'], ['sum', 'deli'], ['sum', 'resv']], live: live(t, [[GAP, 'inbox', 'feat']]), liveC: C.blue }) + nowLine(t, this.now) + move(t, GAP, path('inbox', 'feat', 40), NORMAL, COL.mail); } };
  // 図が止まって見えないように、そのステップで見る物に脈を打ち続ける（sta-019 の落ち続ける球と同じ役。比べるテスト Q-5）
  const FOCUS = { '入力と出力': ['box', C.blue], '特徴': ['feat', COL.vec], '推論': ['sum', C.teal], '誤り': ['sum', C.red], '人に回す': ['sum', C.red], '学び直し': ['table', C.orange], 'コード': ['table', C.orange], 'まとめ': ['sum', C.teal, 64] };
  STEPS.forEach((st) => { const f = FOCUS[st.short]; if (!f) return; const d = st.draw;
    st.draw = function (t) { const o = at(f[0]); return d.call(this, t) + (o ? pulse(o.x, o.y, t, f[1], f[2] || 44, { iso: true }) : ''); }; });
  STEPS.unshift(INTRO);   // 言葉（とは・言葉）→ なぜ → 動作の順（検査 44・45）

  LESSONS.push({ terms: TERMS, termAlias: { inbox: 'input', box: 'classify', feat: 'feature', samples: 'train', table: 'model', sum: 'infer', resv: 'label', deli: 'label', human: 'review' }, id: 'ai-001', tab: 'AI で分類する', color: C.teal,
    kick: 'AI・機械学習 ・ 段 1（はじめて）・ 見せ方：入力 → 特徴 → 点数 → 出力', title: 'AI で文を分類する：見本から学び、点数で選ぶ',
    goal: '文の分類 AI の特徴・学習・推論を数で追い、誤分類の原因を見つけて、見本を足すか人に回すかを決められる',
    metrics: [{ k: 'in', label: '入力' }, { k: 'out', label: '出力' }, { k: 'samples', label: '見本の数' }],
    legend: [['入力の文', COL.mail], ['特徴', COL.vec], ['点数表', COL.cnt], ['正しい答え', COL.ok], ['誤り', COL.bad]],
    scene: true, steps: STEPS, lab, tr, quiz, drawQuiz, quizCam: CAM, quizLayout: L_INFER,
    note: '特徴 → 学習（見本から点数表）→ 推論（点数を足す）。誤りは原因を追って直す' });
})();
