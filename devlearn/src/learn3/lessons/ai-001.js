// @ts-nocheck -- learn11 の core.js と同じページで描画用の関数を共有する（D-28）
(() => {
  // 教材用の小さな分類器。見本の文に各語があるかを一度だけ数える。
  const samples = [['予約したい','予約係'],['予約を変更','予約係'],['配送の予定','配送係'],['配送で届けて','配送係'],['いつ届ける','配送係']];
  const words = ['予約','配送','届け'];
  const teams = ['予約係','配送係'];
  const trainMail = (rows) => words.map(word => teams.map(team =>
    rows.filter(([text, answer]) => answer === team && text.includes(word)).length));
  const learned = trainMail(samples);
  function classify(text, table = learned) {
    const scores = teams.map((_, k) => words.reduce((v, word, i) =>
      v + (text.includes(word) ? table[i][k] : 0), 0));
    const label = scores[0] === scores[1] ? '人に確認' : teams[Number(scores[1] > scores[0])];
    return { scores, label };
  }

  const p = (h, at) => ({ h, at });
  const normal = '明日届けて';
  const wrong = '予約を変更。配送も届け先もそのまま';
  const tie = '予約の配送';
  const desks = ['予約係', '配送係'];
  const colors = [C.blue, C.teal];
  const metricsFor = (text) => {
    const { scores, label } = classify(text);
    return { r: String(scores[0]), d: String(scores[1]), out: label };
  };
  const blank = { r: '—', d: '—', out: '未判定' };
  // 文章と図の時刻を共用する。各動作は1.2秒かけ、その後に読む間を置く。
  const beat = 1800;
  const phase = (t, i) => P(t, i * beat, 1200);
  const atBeat = (t, n) => Math.min(n - 1, Math.floor(t / beat));
  const now = (...lines) => lines.map((s, i) => [i * beat, s]);
  const labelAt = (x, y, text, maxWidth, size = 20, fill) =>
    T(x, y, text, { a: 'middle', size: Math.max(12.5, Math.min(size, 46 / UIK, maxWidth / UIK / (text.length + .2))), w: 800, fill });
  // 角を丸めた台紙。文字と絵のどちらを指しても同じ用語を引ける。
  function card(term, x, y, w, h, c, content) {
    const facePts = ptsS(rrectPts(x, y, w, h, 22));
    return '<g data-term="' + term + '" style="cursor:help">' +
      '<polygon points="' + facePts + '" transform="translate(0 9)" fill="' + c + '" opacity=".4"/>' +
      '<polygon points="' + facePts + '" fill="var(--pn)" stroke="' + c + '" stroke-width="3"/>' +
      content + '</g>';
  }
  function sweep(x, y, w, k, c) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w * k + '" height="12" rx="6" fill="' + c + '"/>';
  }
  const envelope = (x, y, c) =>
    '<g transform="translate(' + x + ' ' + y + ')" stroke="' + c + '" stroke-width="7" stroke-linejoin="round">' +
    '<rect x="-92" y="-59" width="184" height="118" rx="14" fill="var(--pn)"/>' +
    '<path d="M-87 47 L-26 -1 M87 47 L26 -1 M-90 -46 L0 18 L90 -46" fill="none"/></g>';
  const colX = [161, 500, 839];
  function pathView(t, rows) {
    let s = '';
    rows.forEach(([term, heading, detail, c], i) => {
      const x = colX[i];
      let art = '';
      if (i === 0) art = envelope(x, 306, c);
      else if (i === 1) {
        for (let j = 0; j < 3; j++) {
          const y = 244 + j * 63;
          const scan = Lin(t, beat + j * 600, 600);
          const hit = normal.includes(words[j]);
          const ink = hit ? C.teal : c;
          art += '<rect x="386" y="' + (y-35) + '" width="' + 228*scan + '" height="54" rx="10" fill="' + ink + '" opacity=".32"/>';
          art += labelAt(x-47,y,words[j],108,19);
          art += labelAt(x+60,y,scan<1?'…':hit?'あり':'なし',106,18,hit?C.teal:undefined);
        }
      } else {
        art = '<g transform="translate(' + x + ' 298)" stroke="' + c + '" stroke-width="7" stroke-linejoin="round">' +
          '<path d="M-98 64 V-66 H-32 L-10 -41 H98 V64 Z" fill="var(--pn)"/>' +
          '<path d="M-98 -17 H98 V64 H-98 Z" fill="' + c + '" fill-opacity=".18"/>' +
          '<path d="M-32 20 L-10 40 L34 -1" fill="none"/></g>';
      }
      s += card(term, x-143, 96, 286, 463, c,
        labelAt(x,171,heading,259,22) + art + labelAt(x,464,detail,266,20) +
        sweep(x-112,506,224,phase(t,i),c));
      if (i < 2) s += line([[x+149,305],[x+186,305]], { c, w: 2.8 });
    });
    return s;
  }
  function inputView(t, rule) {
    const first = rule ? '配送はいつ？' : normal;
    let s = card('input', 20, 94, 960, 172, C.blue,
      envelope(152,177,C.blue) + labelAt(593,197,first,683,26) +
      sweep(336,222,514,phase(t,0),C.blue));
    const captions = rule ? ['「配送」がある', '「配送」がない'] : ['文にある言葉', '文にない言葉'];
    const details = rule ? ['配送係へ', '明日届けて'] : ['届け', '予約・配送'];
    for (let i=0; i<2; i++) {
      const x = 250 + i*500;
      const c = i ? C.orange : C.teal;
      s += card(rule ? 'rule' : 'input', x-230,313,460,246,c,
        labelAt(x,387,captions[i],424) + labelAt(x,477,details[i],414,24,c) +
        sweep(x-176,509,352,phase(t,i+1),c));
    }
    return s;
  }
  // 左の正解例を順に読み、読み終えた行だけから右の表を作る。
  function trainingView(t) {
    const idx = atBeat(t,samples.length);
    const done = idx + (phase(t,idx) === 1 ? 1 : 0);
    let examples = labelAt(244,198,'メールと正しい係',416);
    samples.forEach(([mail, desk],i) => {
      const y = 246 + 68*i;
      const c = colors[desks.indexOf(desk)];
      examples += labelAt(159,y,mail,267,18) + labelAt(395,y,desk,149,18,c) +
        sweep(47,y+16,403,phase(t,i),c);
    });
    let counts = labelAt(744,198,'その言葉を含む件数',418);
    const xs = [611,756,904];
    ['言葉',...desks].forEach((name,i) => { counts += labelAt(xs[i],251,name,138,17); });
    words.forEach((word,i) => {
      const y = 324 + i*91;
      counts += labelAt(xs[0],y,word,130,19);
      desks.forEach((desk,j) => {
        const count = samples.slice(0,done).filter(([mail,owner]) => owner === desk && mail.includes(word)).length;
        counts += labelAt(xs[j+1],y,String(count),117,24,colors[j]);
      });
    });
    return card('train',18,91,462,471,C.blue,examples) + card('model',510,91,472,471,C.teal,counts);
  }
  function decideView(t,text) {
    const { scores, label } = classify(text);
    const changed = text === wrong;
    const lines = changed ? ['予約を変更。','配送も届け先もそのまま'] : [text];
    let s = card('input',18,103,964,173,C.blue,
      lines.map((str,i) => labelAt(500,changed ? 195+i*56 : 197,str,874,22)).join('') +
      sweep(159,262,682,phase(t,0),C.blue));
    let chart = '';
    for (let j=0;j<2;j++) {
      const y=344+j*75;
      const k = phase(t,j+1);
      chart += labelAt(134,y,desks[j],195,20,colors[j]) +
        '<rect x="246" y="' + (y-32) + '" width="530" height="39" rx="13" fill="' + colors[j] + '" opacity=".14"/>' +
        (scores[j] ? bar3d(246,y-29,530*scores[j]*k/4,34,colors[j],{dx:4,dy:3}) : sweep(54,y+13,160,k,colors[j])) +
        labelAt(877,y,k===1 ? scores[j]+'点' : '…',166,22);
    }
    s += card('score',18,296,964,154,C.teal,chart);
    const result = t<3*beat ? '点の多い係は？' : changed ? label + 'と判定。正しくは予約係' : label;
    const c = changed || text===tie ? C.orange : C.teal;
    return s + card(text===tie?'hold':'output',18,470,964,100,c,
      labelAt(500,530,result,914,22) + sweep(258,545,484,phase(t,3),c));
  }
  const steps = [
    { kind: 'problem', role: 'what', short: '全体像', title: '問い合わせを予約係か配送係にどう振り分ける？', terms: [],
      cam: [0,0,1000,600], dur: 5600, metrics: blank,
      now: now('お店にメールが届く','文の手がかりを探す','担当の候補を出す'),
      paras: [
        p('お店に「明日届けて」とメールが来た。読む人が足りず、返事を待たせている。',0),
        p('予約係は予約の変更に、配送係は品物を届ける日時の相談に答える。',beat),
        p('担当を間違えると、別の係が読み直すことになる。<b>どんな時に機械がまちがうか</b>も確かめよう。',2*beat)],
      analogy: { text: '受付の人が用件を聞き、担当の窓口を案内するのに似ている。', limit: 'この仕組みは、気になる点をその場で聞き返せない。' },
      callout: ['AI研究の歩み','1950〜60年代には候補を探す方法、1980年代には専門家の規則を使う方法、2010年代には大量の例から学ぶ方法が注目された。情報を何層にも渡しながら特徴を学ぶ深層学習もその一つだ。今回は規則と学習を比べる。'],
      changes: [['+','メールを読んで、担当の候補を出す']],
      draw(t) { return pathView(t,[['input','メール','明日届けて',C.blue],['category','手がかり','届け',C.orange],['output','担当の候補','配送係',C.teal]]); } },
    { kind: 'intro', short: '言葉', title: '渡すのはメール、受け取るのは係の名前', cam: [0,0,1000,600], dur: 5600,
      terms: ['input','category','output'], metrics: blank,
      now: now('入力はメールの本文','種類を選ぶのが分類','出力は係の名前'),
      paras: [
        p('コンピューターに渡すものを<b>入力</b>という。この例では「明日届けて」という文だ。',0),
        p('あらかじめ決めた種類の中から選ぶことを<b>分類</b>という。ここでは予約係か配送係を選ぶ。',beat),
        p('受け取る結果を<b>出力</b>という。今回は「配送係」という名前が返ってくる。',2*beat)],
      callout: ['たとえると','郵便物の宛先を読んで、決まった箱に仕分けるようなもの。今回は文の中に係の名前が書かれていない。'],
      changes: [['+','入力・分類・出力']],
      draw(t) { return pathView(t,[['input','入力','明日届けて',C.blue],['category','分類','係を選ぶ',C.orange],['output','出力','配送係',C.teal]]); } },
    { kind: 'mech', short: '入力', title: '文の中にある言葉を調べる', cam: [0,0,1000,600], dur: 5600, metrics: blank,
      now: now('調べる文は「明日届けて」','「届け」が見つかる','「予約」と「配送」はない'),
      paras: [
        p('人なら「明日届けて」を読んで、品物を運ぶ話だと気づける。機械には何を調べさせようか。',0),
        p('まず、人が「予約」「配送」「届け」を手がかりに選ぶ。文の途中に「届け」がある。',beat),
        p('「予約」と「配送」はない。このように、<b>言葉があるかどうか</b>を順に調べる。',2*beat)],
      callout: ['予想しよう','「配送」の文字がある時だけ配送係に回すと、「明日届けて」はどうなるだろう。'],
      changes: [['+','「届け」だけが見つかる']],
      draw(t) { return inputView(t,false); } },
    { kind: 'mech', short: '規則', title: '人が決めた規則だけで分けてみる', cam: [0,0,1000,600], dur: 5600,
      terms: ['rule'], metrics: blank,
      now: now('「配送はいつ？」を読む','「配送」があるので配送係へ','「明日届けて」は拾えない'),
      paras: [
        p('「配送」があれば配送係に回す。こんなふうに、人が決めた条件と動作の組を<b>規則</b>という。',0),
        p('「配送はいつ？」ならうまくいく。ところが「明日届けて」はこの規則に合わない。',beat),
        p('言い方が増えるたびに規則を足すのは大変だ。過去に正しく分けたメールから学べないだろうか。',2*beat)],
      callout: ['AIの歩み','第1次AIブームでは、答えを探す方法や、筋道を立てて考える方法が注目された。第2次AIブームでは専門家の知識を規則にして使う方法が広がった。人が書いた規則を組み合わせるAIもある。'],
      changes: [['+','規則に合わない言い方が残る']],
      draw(t) { return inputView(t,true); } },
    { kind: 'mech', short: '学習', title: '正しく分けたメールを数え、手がかりの表を作る', cam: [0,0,1000,600], dur: 9200,
      terms: ['ml','train','model'], metrics: blank,
      now: now('予約係で「予約」を数える','「予約」がもう一度出る','配送係で「配送」を数える','「配送」と「届け」を数える','「届け」がもう一度出る'),
      paras: [
        p('担当がわかる過去のメールを用意する。コンピューターが例から判断の仕方を学ぶ方法を<b>機械学習</b>という。',0),
        p('言葉ごとに、その言葉を含むメールがどの係に何件あるか数える。これが今回の<b>学習</b>だ。',beat),
        p('「配送で届けて」には「配送」と「届け」がある。配送係の列で、両方の件数を増やす。',3*beat),
        p('学習でできた、答えを出すための仕組みを<b>モデル</b>という。ここでは、できた表を使って係を選ぶ。',4*beat)],
      callout: ['第3次AIブーム','大量の例から、何を手がかりにするかも学ぶ「深層学習」が注目された。ここで使う方法では、調べる言葉は人が選んでいる。'],
      changes: [['+','係ごとに、各語を含むメールの件数を記録']],
      draw: trainingView },
    { kind: 'mech', short: '推論', title: '「明日届けて」はどの係に回す？', cam: [0,0,1000,600], dur: 7400,
      terms: ['infer','score'], metrics: metricsFor(normal),
      now: now('「届け」の行を使う','予約係では見つからない','配送係に2点が入る','点が多い配送係を選ぶ'),
      paras: [
        p('学んだ仕組みで、新しい文から答えを出すことを<b>推論</b>という。「明日届けて」には「届け」がある。',0),
        p('見つけた語の行を係ごとに足して<b>点数</b>にする。同じ語が何度出ても、その行は一度だけ足す。「届け」は予約係のメールにはなかった。',beat),
        p('配送係では「届け」を含むメールが2件あった。だから配送係には2点が入る。',2*beat),
        p('点が多い方の係を選ぶ。今回は<b>配送係</b>だ。',3*beat)],
      callout: ['予想しよう','「予約を変更。配送も届け先もそのまま」と書き換えたら、どの係の点が高くなるだろう。'],
      changes: [['+','予約係は0点、配送係は2点']],
      draw(t) { return decideView(t,normal); } },
    { kind: 'mech', short: '誤分類', title: '点が高いのに、なぜまちがえた？', cam: [0,0,1000,600], dur: 7400, metrics: metricsFor(wrong),
      now: now('メールの文だけを変える','「予約」で予約係に2点','「配送」と「届け」で4点','本当の用件は予約の変更'),
      paras: [
        p('表は変えずに、文を「予約を変更。配送も届け先もそのまま」に変える。',0),
        p('「予約」があるので、予約係には2点が入る。',beat),
        p('配送係は「配送」で2点。「届け先」にも「届け」があるので、さらに2点が入る。',2*beat),
        p('機械は配送係を選ぶ。でも変えたいのは予約だ。この方法では<b>「そのまま」の意味を使っていない</b>。',3*beat)],
      callout: ['確かめ方','両方の用件が書かれたメールを別に集め、人が選んだ係と比べる。点に差があっても、正しいとは限らない。'],
      changes: [['+','予約係は2点、配送係は4点'],['-','正しい担当と食い違う']],
      draw(t) { return decideView(t,wrong); } },
    { kind: 'mech', short: '保留', title: '同点のときは自動で送らない', cam: [0,0,1000,600], dur: 7400,
      terms: ['hold'], metrics: metricsFor(tie),
      now: now('「予約の配送」に変更','「予約」で予約係に2点','「配送」で配送係に2点','同点なので人に確認'),
      paras: [
        p('入力を「予約の配送」にする。今度は点数だけで係を選べるだろうか。',0),
        p('「予約」があるので、予約係は2点。',beat),
        p('「配送」があるので、配送係も2点。同じ点になった。',2*beat),
        p('同点の時は行き先を決めず、人に回す。このように判断を待つことを<b>保留</b>という。',3*beat)],
      callout: ['実際に使う前に','同点だけを保留にしても、先ほどのまちがいは防げない。両方の係に点が入ったら人に回す方法も試せる。'],
      changes: [['+','同点なら「人に確認」と返す']],
      draw(t) { return decideView(t,tie); } },
    { kind: 'sum', short: 'まとめ', title: '例から学ぶ。新しい文で試す。まちがいに備える', cam: [0,0,1000,600], dur: 5600,
      terms: ['gen'], metrics: blank,
      now: now('正解がわかる例を用意する','例から学んだ表で点を出す','人に回す条件を決める'),
      paras: [
        p('どの係が正しいか、過去のメールに印を付けた。その例から言葉ごとの件数を数えたのが<b>学習</b>だ。',0),
        p('新しい文にある言葉を探し、表から点を出して係を選んだ。これが<b>推論</b>だ。',beat),
        p('学習に使った文だけでは、新しい問い合わせで起きる間違いを見つけられない。次の「試す」では、<b>文を変える前に結果を予想</b>し、人に回す条件を考えよう。',2*beat)],
      callout: ['生成AIとの違い','今回は決まった種類から選んだ。返事の文などを新しく作るAIは「生成AI」と呼ぶ。文章を作るものは、途中までの文に続く言葉を予測し、少しずつ文を伸ばす。'],
      changes: [['+','学習・推論・人による確認']],
      draw(t) { return pathView(t,[['input','新しい文','明日届けて',C.blue],['infer','推論','届けで２点',C.teal],['output','出力','配送係',C.teal]]); } }
  ];
  steps.unshift({kind:'intro', short:'AIとは', title:'AIはメールの担当をどう選ぶのか', terms:['ai','input','category','output','rule','ml','train','model','infer','score','hold','gen'], cam:[0,0,1000,600],dur:5600,metrics:blank,
    now:now('届いた文を渡す','文から用件を見分ける','担当の候補を返す'),
    paras:[p('人がふだん行う判断や予測をコンピューターで実現する技術を<b>AI（人工知能）</b>と呼びます。',0),
      p('この回では、お店の問い合わせを読む仕事のうち、<b>予約係と配送係のどちらが答えるかを選ぶ</b>部分を作ります。',beat),
      p('「明日届けて」には「配送」と書いてありません。過去に配送係が答えたメールから、ほかの手がかりを探します。',2*beat)],
    callout:['たとえると','受付で用件を聞き、窓口を案内する役目です。図は左から、届いた文（入力）、種類を選ぶ処理（分類）、担当の候補（出力）の順に読みます。'],
    changes:[['+','AIに任せる判断']],draw(t){return pathView(t,[['input','入力','明日届けて',C.blue],['category','分類','用件を見分ける',C.orange],['output','出力','配送係',C.teal]]);}
  });
  withNow(steps,{right:true});
  const TERMS = {
    ai: { t:'AI（人工知能）', m:['AI','人工知能'], d:'人が見分けたり考えたりする働きを、コンピューターで実現する技術の総称。' },
    input: { t:'入力', m:['入力'], d:'コンピューターに渡すもの。ここでは新しく届いたメールの本文。' },
    category: { t:'分類', m:['分類'], d:'あらかじめ用意した種類のうち、どれに当てはまるかを選ぶこと。' },
    output: { t:'出力', m:['出力','振り分け先'], d:'処理を終えて返す答え。ここでは係の名前か、人に確認するという知らせ。' },
    rule: { t:'規則', m:['規則'], d:'この条件に合えばこうする、と人が決めた手順。' },
    ml: { t:'機械学習', m:['機械学習'], d:'コンピューターが例から判断の仕方を学ぶ方法。AIを実現する方法の一つ。' },
    train: { t:'学習', m:['学習'], d:'例を使って、判断に使う仕組みを作ること。今回は係ごとに言葉を含むメールを数えた。' },
    model: { t:'モデル', m:['モデル'], d:'学習で得た、入力から答えを出すための仕組み。ここでは表の件数を使って点を出す。' },
    infer: { t:'推論', m:['推論'], d:'学習したモデルを使って、新しい入力に対する答えを出すこと。' },
    score: { t:'点数', m:['点数','予約係の点','配送係の点'], d:'入力の中で見つけた言葉について、表の件数を係ごとに足した値。正解する確率を表すものではない。' },
    hold: { t:'保留', m:['保留'], d:'すぐに係を決めず、人に確認を頼むこと。今回は同点の時に使う。' },
    gen: { t:'生成AI', m:['生成AI'], d:'文章や画像などを新しく作るAI。例えば、問い合わせの返事を下書きする。' }
  };
  // 実験と課題は「見る」と同じ表を使う。正解を付けた見本の追加と入力変更は別の操作。
  const mailTexts = ['明日届けて','予約を変更','予約の配送','予約を変更。配送も届け先もそのまま','いつ着く？'];
  const extraMail = ['予約済み、配送は不要','予約係'];
  const modelFor = extra => extra ? trainMail([...samples,extraMail]) : learned;
  function reportMail(text, table) {
    const { scores, label } = classify(text, table);
    return {r:String(scores[0]),d:String(scores[1]),out:label};
  }
  function board(text, table, t, show = true) {
    const frame = (x,y,w,h,c) => R(x,y,w,h,{flat:true,r:14,stroke:c,sw:2});
    const tag = (x,y,s,c='var(--ink)',size=22) => T(x,y,s,{flat:true,a:'middle',size,w:750,fill:c,k:Math.min(UIK,1.4)});
    let s = frame(35,28,930,90,C.blue) + tag(105,82,'入力',C.blue)
      + T(550,82,text,{flat:true,a:'middle',size:Math.min(22*Math.min(UIK,1.4),770/text.length),w:750,k:1});
    const { scores,label } = classify(text,table);
    s+=tag(168,169,'手がかり')+tag(405,169,'予約係の点',C.blue)+tag(610,169,'配送係の点',C.teal)+tag(838,169,'入力にある？');
    words.forEach((word,i)=>{
      const y=190+i*78,active=show && text.includes(word);
      s+=R(35,y,930,65,{flat:true,fill:active?'var(--pn)':'none',stroke:active?C.orange:'var(--ln)',sw:active?3:1});
      s+=tag(168,y+41,word)+tag(838,y+41,active?'あり':'—',active?C.orange:'var(--mut)');
      [405,610].forEach((x,k)=>{
        const c=k?C.teal:C.blue;
        s+=tag(x,y+41,String(table[i][k]),c,26);
        if(active)s+=R(x+22,y+25,table[i][k]*17*Lin(t,0,500),15,{flat:true,fill:c,stroke:c,sw:0});
      });
    });
    s+=frame(35,451,930,110,C.orange)+tag(168,516,'合計',C.orange);
    if(show) s+=tag(405,518,String(scores[0]),C.blue,34)+tag(610,518,String(scores[1]),C.teal,34)+tag(838,517,label,C.orange,27);
    else s+=tag(620,516,'答えを考えよう');
    return s;
  }
  const lab = {
    title:'文を変える？　見本を増やす？', cam:[0,0,1000,600],
    intro:'「届いた文」で調べる文を選ぶ。表のうち、文にある語の行だけを足す。次に文を「予約の配送」に固定して、見本「予約済み、配送は不要」を予約係の正解として追加する。得点は確率ではない。',
    params:[
      {k:'mail',label:'届いた文',min:0,max:4,step:1,v:0,show:v=>mailTexts[v]},
      {k:'extra',label:'見本を追加',min:0,max:1,step:1,v:0,show:v=>v?'あり（6件）':'なし（5件）'}
    ],
    results(p){
      const v=reportMail(mailTexts[p.mail],modelFor(p.extra));
      return [['予約係の合計',v.r,'r'],['配送係の合計',v.d,'d'],['判定',v.out,'out']];
    },
    preds:[
      {q:'元の見本で「予約の配送」を判定すると？',opts:['予約係','配送係','人に確認'],ans:2,why:'「予約」で予約係に2点、「配送」で配送係に2点。同点は人に戻す。',tryit:'見本を「なし」にして、届いた文を「予約の配送」にする。'},
      {q:'「予約の配送」のまま、見本を追加すると？',opts:['予約係','配送係','人に確認'],ans:0,why:'新しい見本には「予約」と「配送」が両方ある。予約係に1点ずつ加わり、合計は4対2になる。',tryit:'追加のあり・なしを切り替えて、表のどの数字が変わるか確かめる。'},
      {q:'見本を増やした後も「いつ着く？」を人に戻す理由は？',opts:['質問が短い','手がかりが一つもない'],ans:1,why:'「着く」と「届け」は似た意味でも別の文字列。この仕組みは言い換えを認識しない。',tryit:'届いた文を最後まで動かして、両方の得点を見る。'}
    ],
    draw(p,t){return board(mailTexts[p.mail],modelFor(p.extra),t);}
  };
  const tr = {
    cam:[0,0,1000,600],ps:'判定 >',who:'問い合わせの担当者',
    req:'初めて届く文でも使えるか、学習に使わなかった3件で人の判断と比べます。下の見本を選んで Enter で実行。最後は人が読むべき理由を選ぼう。',
    cards:[mailTexts[0],mailTexts[2],mailTexts[3],'理由：文が長すぎる','理由：変更しない意味を読み取れない'],
    refs:[['AIの歴史（NEDO、2026年12月20日確認）','https://www.nedo.go.jp/activities/introduction_100028_01.html'],['文書分類の実装例（scikit-learn 1.7.2）','https://scikit-learn.org/1.7/auto_examples/text/plot_document_classification_20newsgroups.html'],['機械学習と分類（Google、2026年12月20日確認）','https://developers.google.com/machine-learning/intro-to-ml/what-is-ml']],
    tasks:[
      {t:'「明日届けて」を判定する',ok:s=>s.f.normal},
      {t:'「予約の配送」で同点を確かめる',ok:s=>s.f.tie},
      {t:'予約の変更を配送係に回してしまう文を試す',ok:s=>s.f.fail},
      {t:'「そのまま」を見落とす直接の原因を選ぶ',ok:s=>s.f.reason}
    ],
    init:()=>({lines:[{o:'見本5件で判定します。実在の個人情報は入力しないでください。',k:'d'}],hist:[],f:{},text:''}),
    metrics:s=>s.text?reportMail(s.text,learned):{r:'—',d:'—',out:'未判定'},
    run(cmd,s){
      const text=cmd.trim();
      const feedback=(o,k='d')=>({out:[{o,k}]});
      if(text.startsWith('理由：')){
        if(!s.f.normal||!s.f.tie)return feedback('先に明日届けて、予約の配送の2件を試してください。','e');
        if(s.text!==mailTexts[3])return feedback('先に予約変更の誤りを再現してください。','e');
        if(text!==tr.cards[4])return feedback('短い文でも三つの語しか調べなければ「そのまま」は判定に使えません。','e');
        s.f.reason=true;
        return feedback('その通り。「配送も届け先もそのまま」は変更不要という意味。3件のうち正解1件、保留1件、誤送1件。両方の係に点が入ったら人が読む運用なら、誤送は0件、確認は2件に増えます。','h');
      }
      if(!text || text.length>29)return feedback('29文字以内の問い合わせを入力してください。','e');
      s.text=text;
      const v=reportMail(text,learned);
      if(text===mailTexts[0])s.f.normal=true;
      if(text===mailTexts[2])s.f.tie=true;
      if(text===mailTexts[3])s.f.fail=true;
      return {out:[{o:'予約係 '+v.r+'点 / 配送係 '+v.d+'点 → '+v.out,k:'h'},
      {o:text===mailTexts[3]?'本来の用件は予約の変更です。なぜ配送係が選ばれたのでしょう？':v.out==='人に確認'?'同点なので自動で送りません。':'文にある語の行だけを合計しました。',k:'d'}]};
    },
    draw(s,t){return board(s.text||'まだ判定していません',learned,t,!!s.text);}
  };
  const quiz=[
    {k:'pick',q:'この仕組みが「学習」で作るものは？',opts:['問い合わせの返信','語ごとの担当別件数の表','人が決めた担当者の名簿'],ans:1,why:'正解付きの見本から表を作るのが学習。その表で新しい文の担当を選ぶのが推論。'},
    {k:'num',q:'元の見本で「明日届けて。必ず届けて」と同じ語が繰り返された。配送係の点は？',ans:2,tol:0.001,why:'「届け」を含む配送係の見本は2件。一つの文に同じ語が何回出ても、行を足すのは一度だけ。'},
    {k:'pick',q:'「配送は不要です」を配送係に回す理由は？',opts:['配送という語があり、不要という意味を調べないから','依頼の意味を理解したから','例が少ないと必ず配送係になるから'],ans:0,why:'文字列の有無だけで判定するため、否定している文でも点が入る。'},
    {k:'order',q:'AI研究で注目された方法を、古い順に並べよう。',items:['候補を探す','専門家の規則を使う','大量の例から学ぶ'],shuffled:['大量の例から学ぶ','候補を探す','専門家の規則を使う'],why:'探索・推論、知識を使う方法、機械学習の順に注目が集まった。今も目的に応じて使い分ける。'},
    {k:'pick',q:'社内で使う前に、振り分けの誤りを調べるには？',opts:['見本だけで正解を確認する','学習に使っていない文を人の判定と比べる'],ans:1,why:'学習に使った文だけでは新しい文での誤りが分からない。誤送と保留の件数を分けて調べる。'}
  ];
  function drawQuiz(t,hits,a,q){
    return board(q===quiz[2]?'配送は不要です':q===quiz[1]?'明日届けて。必ず届けて':'見本から作った表',learned,t,false);
  }
  LESSONS.push({id:'ai-001',tab:'AI（分類）',title:'AI とは何か',kick:'AI・機械学習 ・ 段 1（入門）・ 問い合わせの分類',
    goal:'メールを担当の係に振り分けるAIを作り、判断の根拠と、間違えたときに人が確認する条件を説明できる。',
    terms:TERMS,termAlias:{},color:C.orange,scene:true,steps,lab,tr,quiz,drawQuiz,quizCam:[0,0,1000,600],
    metrics:[{k:'r',label:'予約係の点'},{k:'d',label:'配送係の点'},{k:'out',label:'振り分け先'}],
    legend:[['予約係',C.blue],['配送係',C.teal],['判定',C.orange]],
    note:'実務で使うソフトウェア scikit-learn の文書分類例でも、学習用と評価用の文書を分ける。この教材では仕組みを追えるよう、3語の件数だけで判定した。'
  });
})();
