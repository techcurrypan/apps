import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-038（AI 分野の第 21 回：見本から学んで振り分ける）の並びと、頁の中の計算、試す・やってみるの答えを確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-184.test.ts と同じ）。

type Item = [string, number];
type State = { f: Record<string, boolean> };
type Lesson = {
	id: string;
	steps: {
		short: string;
		aim: string;
		layout: Record<string, number[]>;
		paras: { h: string }[];
		now: [number, string, string][];
		metrics: Record<string, string>;
		callout: [string, string];
	}[];
	calc: {
		samples: Item[];
		addR: Item[];
		addD: Item[];
		tests: Item[];
		tables: number[][][];
		hits: number[];
		score: (t: number[][], x: string) => number[];
		pick: (t: number[][], x: string) => number;
	};
	lab: {
		params: { k: string; max: number }[];
		results: (p: Record<string, number>) => [string, string][];
	};
	tr: {
		init: () => State;
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { t: string; ok: (s: State) => boolean }[];
		metrics: (s: State) => { say: string; ans: string };
	};
	quiz: {
		q: string;
		k: string;
		role?: string;
		ans?: number;
		opts?: string[];
		why?: string;
		items?: string[];
	}[];
};

const SRC = 'src/learn3/lessons/ai-038.js';
const stub: () => string = new Proxy(() => '', { get: () => '' });
const lessons: Lesson[] = [];
const base: Record<string, unknown> = {
	LESSONS: lessons,
	Math,
	JSON,
	Object,
	Array,
	String,
	Number,
	Boolean
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${readFileSync(SRC, 'utf8')}\n}`, { ctx });
const lesson = lessons[0] as Lesson;
const say = (i: number) => lesson.steps[i]?.now.map((n) => n[2]).join('') ?? '';
const run = (s: State, ...cmds: string[]) =>
	cmds
		.map((c) =>
			lesson.tr
				.run(c, s)
				.out.map((o) => o.o)
				.join(' | ')
		)
		.at(-1) ?? '';

it('とは → 特徴量 → 学習 → 推論 → 規則との違い → 限界 → 回帰試験 → まとめ、の順（B-19）', () => {
	expect(lesson.id).toBe('ai-038');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'機械学習とは',
		'手がかりを数に',
		'点数を決める',
		'答えを出す',
		'規則との違い',
		'間違える所',
		'全部試し直す',
		'まとめ'
	]);
	expect(lesson.steps[0]?.paras[0]?.h).toMatch(/とは/);
	// 教える 4 つの言葉は、受け持つステップの最初の動きと aim で「〜とは」と言い切る（B-31）
	for (const [i, w] of [
		[1, '特徴量'],
		[2, '学習'],
		[3, '推論'],
		[6, '回帰試験']
	] as const) {
		expect(lesson.steps[i]?.aim).toMatch(new RegExp(`^${w}とは、`));
		expect(lesson.steps[i]?.now[0]?.[2]).toMatch(new RegExp(`^${w}とは、`));
	}
});

it('点数表は、見本を数えた数と同じ（別の書き方で数え直す）', () => {
	const { samples, addR, addD, tables } = lesson.calc;
	const count = (list: Item[]) =>
		['返品', '届', 'サイズ'].map((w) =>
			[0, 1].map((k) => list.filter(([x, a]) => a === k && x.includes(w)).length)
		);
	expect(tables).toEqual([
		count(samples),
		count([...samples, ...addR]),
		count([...samples, ...addR, ...addD])
	]);
	expect(tables[0]).toEqual([
		[1, 0],
		[0, 2],
		[1, 0]
	]);
});

it('1 つ直すと 1 つ壊れ、正しい数は同じ 3 のまま。配送係の見本も足すと 4 つとも正しい', () => {
	const { tests, tables, pick, hits } = lesson.calc;
	const right = tables.map((t) => tests.map(([x, a]) => pick(t, x) === a));
	expect(right).toEqual([
		[true, true, true, false],
		[false, true, true, true],
		[true, true, true, true]
	]);
	expect(hits).toEqual([3, 3, 4]);
	expect(say(6)).toContain('3 通のまま');
	expect(say(6)).toContain('4 通とも正しい');
	expect(say(5)).toContain('返品係 1 点・配送係 2 点');
	expect(say(3)).toContain('返品係 0 点・配送係 2 点');
	// 確かめる問いを見本に入れない（覚えただけかもしれないため）
	const { samples, addR, addD } = lesson.calc;
	const learned = [...samples, ...addR, ...addD].map(([x]) => x);
	for (const [x] of tests) expect(learned).not.toContain(x);
});

it('試す：見本の数を変えると答えが変わる。予想の問いの答えと合い、同じつまみなら同じ結果', () => {
	const see = (r: number, d: number, q: number) =>
		Object.fromEntries(lesson.lab.results({ r, d, q }));
	expect(see(0, 0, 3)['答え']).toBe('配送係（間違い）');
	expect(see(1, 0, 3)['答え']).toBe('返品係（正しい）');
	expect(see(1, 0, 3)['点']).toBe('返品係 3 点・配送係 2 点');
	expect(see(3, 0, 0)['答え']).toBe('返品係（間違い）');
	expect(see(3, 0, 0)['点']).toBe('返品係 3 点・配送係 2 点');
	expect(see(3, 2, 0)['回帰試験']).toContain('4 / 4');
	expect(see(2, 0, 0)['答え']).toContain('決められない');
	expect(see(2, 2, 1)).toEqual(see(2, 2, 1));
	// 見本の台に描けるのは 9 枚まで。札の件数と絵の枚数がずれない
	const max = (k: string) => lesson.lab.params.find((x) => x.k === k)?.max ?? 99;
	expect(lesson.calc.samples.length + max('r') + max('d')).toBeLessThanOrEqual(9);
});

it('やってみる：見つける → わけ → 足して学習 → 全部通す → 記録、で課題が済む', () => {
	const s = lesson.tr.init();
	const done = () => lesson.tr.tasks.map((t) => t.ok(s));
	expect(run(s, 'record')).toContain('まだ');
	expect(run(s, 'test')).toContain('3 / 4');
	expect(run(s, 'why 4')).toContain('返品係 1 点・配送係 2 点');
	expect(run(s, 'add 1 配送係')).toContain('もう一度読む');
	expect(run(s, 'learn')).toContain('先に add');
	run(s, 'add 1 返品係', 'add 2 返品係', 'add 3 返品係');
	expect(run(s, 'test')).toContain('まだ学習していない');
	run(s, 'learn');
	// 直った所と、壊れた所が 1 つずつ見える
	expect(run(s, 'test')).toMatch(/明日届く？ → 返品係\u3000間違い（前は正しかった）/);
	expect(done()).toEqual([true, true, true, false, false]);
	run(s, 'add 4 配送係', 'add 5 配送係', 'learn');
	expect(run(s, 'test')).toContain('4 / 4');
	const rec = run(s, 'record');
	for (const w of ['起きた事', 'わけ', '足した見本', '回帰試験', '次に決める事'])
		expect(rec).toContain(w);
	expect(rec).toContain('届いた靴を返品したい：× → ○');
	expect(done()).toEqual([true, true, true, true, true]);
});

it('やってみる：どの順に打っても行き止まりにならない。試していない結果を記録に出さない（判定 1 回目）', () => {
	// 先に直してから why を打っても、直す前の点が並んで出て、課題が済む
	const s = lesson.tr.init();
	run(s, 'test', 'list', 'add 1 返品係', 'learn');
	expect(lesson.tr.tasks.map((t) => t.ok(s))[2]).toBe(false); // 店に来た返品のメールは 3 件とも足す
	run(s, 'add 2 返品係', 'add 3 返品係', 'learn');
	const why = run(s, 'why 4');
	expect(why).toContain('直す前');
	expect(why).toContain('返品係 1 点・配送係 2 点');
	run(s, 'add 4 配送係', 'add 5 配送係', 'learn');
	expect(run(s, 'test')).toContain('4 / 4');
	run(s, 'record');
	expect(lesson.tr.tasks.every((t) => t.ok(s))).toBe(true);
	// 4 / 4 の後に学習し直したら、もう一度 test するまで記録は出ない
	const u = lesson.tr.init();
	run(u, 'test', 'why 4', 'add 1 返品係', 'learn');
	expect(run(u, 'test')).toContain('4 / 4');
	run(u, 'add 2 返品係', 'learn');
	expect(run(u, 'record')).toContain('まだ記録できない');
});

it('思い出す：答えの番号は選択肢の中にあり、同じ位置に片寄らない。talk と qa がある（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	for (const q of picks) expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((q) => q.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((q) => q.role === 'talk')).toBe(true);
	expect(lesson.quiz.filter((q) => q.role === 'qa').length).toBeGreaterThanOrEqual(2);
});

it('本人の見直し：文にある人と学んだ事が図に出る。試す前の答えを出さない（R-5・B-14・B-23・U-45）', () => {
	const src = readFileSync(SRC, 'utf8');
	// ステップ 1：正解を付ける人が、初めから図にいる。学んだ事も札で出る
	expect(Object.keys(lesson.steps[0]?.layout ?? {})).toEqual([
		'person',
		'samples',
		'head',
		'truck'
	]);
	expect(src).toContain("'「届」→ 配送係'");
	// ステップ 7：直した後、試していない問いに前の○を残さない
	expect(src).toContain('rows(B(5) + 100, [], R3, 200)');
	// 使うだけでは変わらないとだけ言う（世の中の変化で当たらなくなる事はある）
	expect(src).not.toContain('悪くもならない');
	// やってみる：test の前に、答えの数を見せない。学習し直したら、前の結果を消す
	const s = lesson.tr.init();
	expect(lesson.tr.metrics(s).ans).toBe('まだ試していない');
	run(s, 'test');
	expect(lesson.tr.metrics(s).ans).toBe('3 / 4');
	run(s, 'add 1 返品係', 'learn');
	expect(lesson.tr.metrics(s).ans).toBe('まだ試していない');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('最後の動きの赤い 1 文は、右の短い文と同じ事を言う（B-28 の 4。第 2 回の判定 15 回目）', () => {
	const src = readFileSync('src/learn3/lessons/ai-038.js', 'utf8');
	const pairs: [number, string, RegExp][] = [
		[0, '見本の正解が間違うと、分け方も間違う', /見本の正解が間違っていると、分け方も間違い/],
		[1, '答えに要る手がかりが、数に入っているかを見る', /答えに要る手がかりが数に入っているか/],
		[2, '分け方を変えたい時は、見本を直す', /分け方を変えたい時は、.*見本を直し/],
		[3, '良くしたい時は、見本を足して学習し直す', /良くしたい時は、見本を足して、もう一度学習/],
		[4, '先に「決まりを全部書けますか」と聞く', /「決まりを全部書けますか」と聞/],
		[5, '始める前に、間違いを戻す道を作る', /戻せる道を、始める前に作/],
		[6, '直すたびに、同じ問いを全部試す', /直すたびに全部試/]
	];
	for (const [i, red, right] of pairs) {
		expect(src).toContain(`'${red}'`);
		expect(lesson.steps[i]?.now.at(-1)?.[2]).toMatch(right);
	}
});

it('本人の見直し 2 回目：図だけで分かる・言い切りすぎない（B-2・B-8・B-22・B-23・B-28）', () => {
	const src = readFileSync(SRC, 'utf8');
	// 床の線が傾かないように、同じステップの物は同じ高さに置く（B-2）
	for (const s of lesson.steps)
		expect(new Set(Object.values(s.layout).map((v) => v[1])).size).toBe(1);
	// ステップ 4：表はモデルの中の物。理由は、何の理由かを図の札でも言う
	expect(src).toContain("'モデルの中の点数表'");
	expect(src).toContain("'理由　分けて呼ぶのは、する時も費用も違うから'");
	// 間違える・動く は「ことがある」
	expect(lesson.steps[5]?.now[0]?.[2]).toContain('間違えることがあります');
	expect(lesson.steps[6]?.now[1]?.[2]).toContain('変わることがあります');
	// 思い出すの図に、3 問目（学習で変わる物は）の答えを書かない。指標は中身を言う
	expect(src.split('const drawQuiz')[1]?.split('\n')[0]).not.toContain('中の数');
	expect(src).not.toContain('いろいろ');
	// 囲みの題と中身が合う
	expect(lesson.steps[4]?.callout[0]).toBe('試験での問われ方');
	expect(lesson.steps[6]?.callout[1]).toContain('前にできた事が、できなくなる');
});

it('判定 1 回目の直し：だれが・なぜ・どうなったかが、文と図の両方で分かる（B-8・B-21・B-27・B-28・R-5・U-45）', () => {
	const src = readFileSync(SRC, 'utf8');
	// ステップ 1：だれが分け方を作るか。規則は、出た所で意味を言う
	expect(lesson.steps[0]?.aim).toContain('コンピュータが');
	expect(lesson.steps[0]?.now[1]?.[2]).toContain('「もし〜なら」の決まり（規則）');
	// ステップ 4：理由は、結論の言い換えでなく、する時と費用
	const cost = [1, 2].map((i) => lesson.steps[3]?.now[i]?.[2]).join('');
	expect(cost).toMatch(/時々.*まとめて.*メールのたび.*費用/);
	// ステップ 6：「届」と書いた返品の見本が無かった。計算でも本当に無い
	expect(lesson.calc.samples.some(([x, a]) => a === 0 && x.includes('届'))).toBe(false);
	expect(lesson.steps[5]?.now[1]?.[2]).toContain('返品の見本には無かった');
	expect(lesson.steps[6]?.now[2]?.[2]).toContain('「届」と書いた返品の見本');
	expect(src).toContain("'間違い：返品の話'");
	// 言い過ぎない・説明の無い言い方を使わない
	expect(src).not.toMatch(/見本に無い書き方では間違える[^こ]/);
	expect(src).not.toContain('金額の線');
	// やってみる：どの課題も、予想とわけを先に書かせる
	for (const t of lesson.tr.tasks) expect(t.t).toMatch(/予想/);
	for (const t of lesson.tr.tasks.slice(0, 4)) expect(t.t).toContain('わけ');
});

it('判定 1 回目の直し（もう 1 人）：動きの順と、図・指標・説明が食い違わない（B-14・B-15・B-26・R-5・R-6・U-05）', () => {
	const src = readFileSync(SRC, 'utf8');
	// 右上の指標に、図より先に結果を出さない：数・係の名前・問いの文を書かない
	for (const s of lesson.steps)
		for (const v of Object.values(s.metrics))
			expect(v).not.toMatch(/\d \/ \d|^(配送係|返品係)|明日届く/);
	// 試すの指標は「—」にしない（results の 3 つ目が、指標の名前）
	const keys = (lesson.lab.results({ r: 0, d: 0, q: 3 }) as string[][]).map((x) => x[2]);
	expect(keys).toEqual(expect.arrayContaining(['say', 'ans']));
	// 場面が入れ替わる 0.9 秒の間は、物を渡さない
	expect(src).not.toMatch(/send\(t, [0-8]\d{0,2}, /);
	// 「同じ点なら決められない」は、試すで出る前に見るで教える
	expect(say(3)).toContain('同じ点なら');
	// 機械学習の型は 1 つではない。定義の所と、発表の文で断る
	expect(lesson.steps[0]?.now[0]?.[2]).toContain('この回は、正解つきの見本');
	expect(lesson.quiz.find((q) => q.role === 'talk')?.items?.[0]).toContain(
		'正解つきの見本で学ぶ形'
	);
	// 「手がかり」は、特徴量のもとの意味だけに使う
	expect(say(5)).not.toContain('直す手がかり');
});

it('判定 2 回目の直し：理由は図の数で言い、店長の頼みがそろうまで記録を出さない（B-14・B-20・B-28・B-32・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const T = lesson.calc.tables as number[][][];
	// ステップ 1：だれが・いつ言えるようになるか
	expect(lesson.steps[0]?.now[0]?.[2]).toContain('学び終えると');
	// ステップ 2：分かれ目は、モデルの大きさではなく深層学習（第 1 回と同じ）
	expect(lesson.steps[1]?.callout[1]).toContain('深層学習');
	expect(lesson.steps[1]?.callout[1]).not.toContain('大きなモデル');
	// ステップ 4：費用がなぜ違うか
	const cost = [1, 2].map((i) => lesson.steps[3]?.now[i]?.[2]).join('');
	expect(cost).toMatch(/まとめて.*1 通ごと.*費用/);
	// ステップ 5：規則の板は途中で替わらない。注文は注文票、送料は値札で渡す
	expect(src).not.toContain('fee = t >=');
	expect(src).toContain("kind: 'order'");
	expect(src).toContain("kind: 'price'");
	expect(src).not.toContain("'色々な言い方', C.orange");
	// ステップ 7：なぜ変わったかを、点の数で言う（頁の中の計算と同じ）
	expect(src).toContain('`「届」：${T1[1][0]} 対 ${T1[1][1]} → ${T2[1][0]} 対 ${T2[1][1]}`'); // 判定 8 回目：動き 3 の図の札で言う
	expect(lesson.steps[6]?.paras.map((x) => x.h).join('')).toContain(
		`返品係 ${T[1]?.[1]?.[0]} 点・配送係 ${T[1]?.[1]?.[1]} 点`
	);
	expect(lesson.steps[6]?.now[4]?.[2]).toContain(`${T[2]?.[1]?.[0]} 点対 ${T[2]?.[1]?.[1]} 点`);
	// ステップ 8：最後の札が出終わってから止まる
	expect(src).toContain('dur: B(5) + 1800');
	expect(src).toContain("'答え：配送係', { dot: C.green");
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
	// やってみる：返品の 3 件がそろうまで記録を断り、残りの件数を言う
	const s = lesson.tr.init();
	run(s, 'test', 'why 4', 'add 1 返品係', 'learn');
	expect(run(s, 'test')).toContain('あと 2 件');
	expect(run(s, 'record')).toContain('あと 2 件');
	run(s, 'add 2 返品係', 'add 3 返品係', 'add 4 配送係', 'add 5 配送係', 'learn', 'test');
	expect(run(s, 'record')).toContain('直した記録');
	expect(lesson.tr.tasks.at(-1)?.ok(s)).toBe(true);
	// 学習し直す・戻すと、前の記録の印は消える
	run(s, 'reset');
	expect(lesson.tr.tasks.at(-1)?.ok(s)).toBe(false);
	// test より先に全部足しても、直す前の間違いが見えて、行き止まりにならない
	const u = lesson.tr.init();
	run(u, 'add 1 返品係', 'add 2 返品係', 'add 3 返品係', 'add 4 配送係', 'add 5 配送係', 'learn');
	expect(run(u, 'test')).toContain('（直す前は、間違い）');
	run(u, 'why 4', 'record');
	expect(lesson.tr.tasks.every((t) => t.ok(u))).toBe(true);
});

it('物の名前は物の真下、点と答えの札は真上に置く（B-5）', () => {
	const src = readFileSync(SRC, 'utf8');
	const y = [...(src.match(/const nm = .*?;\n/s)?.[0] ?? '').matchAll(/\b4\d\d\b/g)].map(
		(m) => +m[0]
	);
	expect(y.length).toBe(3);
	for (const v of y) expect(v).toBeGreaterThan(430);
	const see = src.slice(src.indexOf('const S_WHAT'), src.indexOf('const STEPS'));
	const above = [...see.matchAll(/tagS\([bdk]\.x, (\d+), (?=`|'|t )/g)].map((m) => +(m[1] ?? 0));
	expect(above.length).toBeGreaterThanOrEqual(6);
	for (const v of above) expect(v).toBeLessThan(300);
	expect(see).not.toMatch(/tagS\(\w+\.x, 222/);
});

it('判定 3 回目の直し：例はこのモデルで確かめられ、動き 1 つで言う事は 1 つ（B-13・B-27・B-28・B-32・R-5・R-6・25.4）', () => {
	const src = readFileSync(SRC, 'utf8');
	const { tables, score } = lesson.calc;
	const T = tables as number[][][];
	// ステップ 1 の「返したい」は、3 つの手がかりだけでは分けられない。その事と、どうすれば分かるかをステップ 2 で言う
	for (const x of ['返したい', '戻したい', '合わない'])
		expect(score(T[0] ?? [], x)).toEqual([0, 0]);
	expect(lesson.steps[1]?.now[4]?.[2]).toMatch(/「返したい」.*0・0・0/);
	expect(lesson.steps[1]?.now[4]?.[2]).toMatch(/手がかり.*見本.*足/);
	// ステップ 5：規則も書き足せば拾える。人が選んだのは手がかりの字、見本から決まったのは点
	expect(lesson.steps[4]?.now[2]?.[2]).toMatch(/書き足せば拾えます/);
	expect(lesson.steps[4]?.now[3]?.[2]).toMatch(/見本を足すだけ.*人が選ぶ手がかり/);
	// ステップ 4：費用を物（お金）で見せる。学習はまとめて、推論は 1 通ごと、を別の動きにする
	expect(src).toContain('const coins =');
	expect(lesson.steps[3]?.now[1]?.[1]).toMatch(/^理由：.*学習/);
	expect(lesson.steps[3]?.now[2]?.[1]).toMatch(/^理由：.*推論/);
	// ステップ 7：足して学習し直す、と、全部試す、を別の動きにする
	expect(lesson.steps[6]?.now).toHaveLength(7);
	expect(lesson.steps[6]?.now[4]?.[2]).not.toContain('通とも');
	expect(lesson.steps[6]?.now[5]?.[2]).toContain('4 通とも正しい');
	// まとめ：要点は 6 つ。規則の板が図にあり、間違いには戻す道がある
	const sum = lesson.steps[7];
	expect(sum?.now.map((n) => n[1])).toEqual([
		'要点 1：機械学習とは',
		'要点 2：特徴量',
		'要点 3：学習と推論',
		'要点 4：規則との違い',
		'要点 5：間違いと、戻す道',
		'要点 6：回帰試験'
	]);
	expect(sum?.layout).toHaveProperty('rule');
	expect(sum?.now[4]?.[2]).toMatch(/戻/);
	expect(src).not.toMatch(/5 つの要点/);
	for (const q of lesson.steps) expect(q.now.length).toBeLessThanOrEqual(7);
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 4 回目の直し：費用は表の物。0 に戻してから足す。まとめは新しい例を出さず、来た物は左の外から入る（B-5・B-13・B-23・B-27・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 4：お金は、係の上ではなく、点数表の下の札に置く
	expect(step('INFER')).not.toMatch(/coins\(\[[dk]\.x/);
	expect(step('INFER')).toContain("'理由　モデルにかかる費用'");
	// ステップ 3：表を 0 に戻す所を、札で言ってから、見本を動かす。ステップ 4 は表を 0 に戻さない（判定 8 回目）
	expect(step('TRAIN')).toContain("'0 から始める'");
	expect(step('INFER')).toContain('const tb = T1;');
	expect(step('INFER')).not.toContain('T0');
	// ステップ 7：4 問で安心だと言わない
	expect(src).not.toContain('安心して使い始め');
	expect(lesson.steps[6]?.now[5]?.[2]).toContain('もっと多くの問い');
	// まとめ：間違いの例は、ステップ 6 と同じ文と、直す前の表
	expect(src).not.toContain('届いた靴を返したい');
	expect(step('SUM')).toContain("'足す前は、配送係：間違い'");
	expect(step('SUM')).toContain('hl: miss ? [3] : []');
	expect(step('SUM')).toContain("OUT_L, hi(g), '12,000 円'");
	expect(step('SUM')).not.toContain("'正しくは、返品係'"); // 判定 8 回目：○ のままの図に、もう直った間違いの印を付け直さない
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 5 回目の直し：間違えた 1 通は試験に残す。点が付くわけを見せる。戻す道を使わせる（B-20・B-25・B-28・B-32・R-5）', () => {
	const src = readFileSync(SRC, 'utf8');
	const { samples, tests } = lesson.calc;
	// 確かめる問いは見本に入れない、と短い文・記録・問いの 3 つで同じ事を言う
	for (const [x] of tests) expect(samples.map(([y]) => y)).not.toContain(x);
	expect(lesson.steps[5]?.now[4]?.[2]).toContain('確かめる問いに使います');
	expect(lesson.steps[6]?.now[2]?.[2]).toMatch(/見本に入れず問いに残します/);
	expect(src).not.toContain('間違いに正解を付けて見本に足し');
	expect(src).toContain('（見本には入れない）');
	const qs = lesson.quiz.map((q) => q.q);
	expect(qs.some((q) => q.startsWith('間違えた 1 通'))).toBe(true);
	expect(qs.some((q) => q.includes('使い始める前に、決めておく事'))).toBe(true);
	expect(src).toContain('間違いに気づいて戻す人');
	// 並べる問題は、外した時に正しい順が分かる
	for (const q of lesson.quiz.filter((v) => v.k === 'order'))
		expect(q.why).toMatch(/^正しい順は、/);
	// ステップ 2 の最後は、とはを言い直す。ステップ 5 は、点がどの見本から付いたかを図に出す
	expect(lesson.steps[1]?.now[5]?.[2]).toMatch(/^特徴量は、手がかりを数で表した物/);
	expect(src).toContain('見本「${SAMPLES[2][0]}」で ${T1[2][0]} 点');
	// まとめの要点 5：見本も表も○も変えず、足す前に間違えた行だけを光らせる（判定 8 回目）
	expect(src).toContain('const r = t < B(5) + 250 ? R3');
	expect(src).toContain('miss ? [3] : []');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 5 回目の直し（もう 1 人）：1 つの動きでする事は 1 つ。定義を、直した後の姿で演じる。気づく人を出す（B-13・B-14・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 6：配送係の人が図に出てから、封筒が動く
	expect(step('MISS')).toContain("thing('person'");
	// ステップ 7：足して学習し直す動きでは、試さない。試すのは次の動きで、前の結果を消してから
	expect(step('REG')).not.toContain('1 通だけ');
	expect(step('REG')).toContain(
		't < 2150 ? R1 : t < B(4) + 1150 ? R2 : rows(B(5) + 100, [], R3, 200)'
	);
	expect(step('REG')).toContain("'直したので、前の結果は消す'");
	expect(step('REG')).toContain("'直す前の結果'"); // 判定 9 回目：直す前の姿から始める
	expect(lesson.steps[6]?.now[2]?.[1]).toBe('具体例：返品の見本を 3 件足した時');
	// まとめ：見本の数・表・○ を、要点 5 で変えない
	expect(step('SUM')).toContain('samples: { list: nine');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 6 回目の直し：見本は印つきの札で運ぶ。物は初めから置く。足す物は、見本だけとは限らない（B-5・B-14・B-15・B-23・R-5）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// 見本を運ぶ時は、必ず正解の印（marks）を付ける。印の無い封筒は、答えを出すメールだけ
	const see = src.slice(src.indexOf('const S_WHAT'), src.indexOf('const STEPS'));
	const carried = [...see.matchAll(/send\([^;]*?\{ term: 'sample'[^}]*\}/g)];
	expect(see).not.toMatch(/\{ term: 'sample' \}\)(?!,)/);
	expect(carried.length).toBeGreaterThanOrEqual(6);
	// ステップ 5：新しい字の言い方は、見本だけでは足りない（ステップ 2 と同じ事を言う）
	expect(lesson.steps[4]?.now[3]?.[2]).toMatch(/同じ字.*見本.*新しい字.*手がかり/);
	expect(src).not.toContain('言い方が増えたら見本を足す');
	// ステップ 6：配送係の人は初めからいて、名前がある
	expect(step('MISS')).toContain("'配送係と、係の人'");
	expect(step('MISS')).not.toMatch(/if \(t >= B\(4\)\) s \+= `<g style="opacity/);
	// ステップ 7：結論の動きで見本を足し、1 通が直って 1 通が壊れる。後で見本を戻さない（判定 8 回目）
	expect(step('REG')).not.toContain('直す前に戻す');
	// ステップ 8：途中で台を出さない。間違えた 1 通の印が、正しい係に替わる
	expect(step('SUM')).not.toContain("thing('desk'");
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
	// やってみる：途中で壊れた問いも記録に残る。書き方の間違いは、直し方を言う
	const s = lesson.tr.init();
	expect(run(s, 'add 1')).toContain('係も書く');
	expect(run(s, 'add 9 返品係')).toContain('1〜5');
	run(s, 'add 1 返品係', 'add 2 返品係', 'add 3 返品係', 'learn', 'test');
	run(s, 'add 4 配送係', 'add 5 配送係', 'learn', 'test');
	expect(run(s, 'record')).toContain('途中で壊れた問い：「明日届く？」');
});

it('判定 7 回目の直し：札は出した物の真上。結論の動きの出来事を減らす。同じ点は「間違い」と言わない（B-5・B-13・B-26・B-28・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// 札は、モデル・点数表・問いの板の真上
	expect(step('WHAT')).toContain('say([h.x, 238]');
	expect(step('INFER')).toContain("say([b.x, 222], '表は同じまま'");
	expect(step('TRAIN')).toMatch(/\[b\.x, 222\][^;]*'0 から始める'/);
	expect(step('MISS')).toContain('say([b.x, 222], ');
	expect(step('REG')).toContain("say([q.x, 212], 'どちらも「届」'");
	// 結論の動き：ステップ 5 は答え 2 つだけ、ステップ 7 は試す所だけ
	expect(step('RULE')).not.toContain('ask(900');
	expect(step('REG')).not.toContain('send(t, 900');
	// やってみる：足しただけで学習していない時は、record も「学習し直す」と言う
	const s = lesson.tr.init();
	run(s, 'add 1 返品係', 'learn', 'add 2 返品係', 'add 3 返品係', 'test');
	const got = run(s, 'record');
	expect(got).toContain('learn → test');
	expect(got).not.toContain('あと 2 件');
	expect(lesson.tr.metrics(s).ans).toBe('まだ試していない'); // 上の欄も、図と同じ
	// 試す：同じ点は、決められない
	const tie = lesson.lab.results({ r: 2, d: 0, q: 0 }).map((x) => x[1]);
	expect(tie.join()).toContain('決められない');
	expect(tie.join()).not.toContain('間違い');
	// 思い出す：質問への答えに、わけと例が入っている
	const qa = lesson.quiz.filter((q) => q.role === 'qa').map((q) => q.opts?.[q.ans ?? 0] ?? '');
	expect(qa[0]).toContain('変わらないから');
	expect(qa[1]).toContain('例えば');
});

it('判定 8 回目の直し：見本を戻さない一続きの筋。1 つの動きの出来事を 3 つまで。間違いの返事に、わけと結果がある（B-13・B-14・B-20・B-25・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 7：見本は 7 件 → 9 件に増えるだけ。表も T2 → T3 だけ
	expect(step('REG')).toContain('tb = t >= B(4) + 1000 ? T3 : t < 1500 ? T1 : T2');
	expect(lesson.steps[6]?.now[3]?.[2]).toMatch(/直りました.*間違いに変わりました.*気づけません/);
	// 下の札は、言っている物の真下に置く（左：見本、中：点数表、右：問い）
	expect(step('REG')).toContain("note(N3[2], 460, 296, '具体例　壊れた所'");
	expect(step('REG')).toContain("note(N3[1], 460, 296, '具体例　もう一度直す'");
	// ステップ 4：100 通目の 1 通だけを動かす
	expect(step('INFER')).toContain('100 通目');
	// 試す：足すのは、頁に書いてある別々のメールだけ
	expect(src).toContain('ADD_R.slice(0, q.r)');
	expect(src).toContain('ADD_D.slice(0, q.d)');
	// やってみる：違う係で足すと、足さずに、わけを返す
	const s = lesson.tr.init();
	const ng = run(s, 'add 1 配送係');
	expect(ng).toContain('違う。まだ足していない');
	expect(ng).toMatch(/理由：.*返品係の用/);
	expect(ng).toContain('もう一度読む');
	run(s, 'add 1 返品係', 'add 2 返品係', 'add 3 返品係', 'learn', 'test');
	run(s, 'add 4 配送係', 'add 5 配送係', 'learn', 'test');
	expect(run(s, 'record')).toContain('結果：');
});

it('判定 9 回目の直し：見本を足すと点が変わる所を、ステップ 6 の終わりの姿から見せる。戻す札は 1 秒読める（B-13・R-5・R-6）', () => {
	const src = readFileSync(SRC, 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 7：見本 4 件・直す前の点・直す前の○×で始まり、足す → 点が変わる → 全部試す、と 1 回だけ進む
	expect(step('REG')).toContain('list = t < 1350 ? SAMPLES');
	expect(step('REG')).toMatch(/send\(t, 950, 400, o, z, `返品の見本/);
	expect(step('REG')).toContain('t >= 1850 && t < 2150 ? [0, 1, 2, 3]');
	expect(lesson.steps[6]?.now[2]?.[2]).toContain('0 から 3 に増えました');
	// 戻す札は、レッスンの 500 ミリ秒（1× で 1 秒）以上出す
	expect(step('WHAT')).toContain("t < B(2) + 550) s += say([m.x, 238], '印を付ける前に戻す'");
	expect(step('FEAT')).toContain('t < B(2) + 550) s += say([f.x, 212]');
	expect(step('TRAIN')).toContain('t >= B(2) + 200 && t < B(2) + 750 ?');
	expect(step('SUM')).toContain("t >= 950 && t < 1450) s += up(b, 'はじめから作る'");
	// わけの文が、つながる
	for (const w of src.match(/POOL_WHY = \[(.*?)\]/)?.[1]?.split(', ') ?? [])
		expect(w).toMatch(/(いる|た)'$/);
});

it('判定 9 回目の直し：思い出すの図は、問いに当たるステップの物だけ。答えが分かる物は、答えるまで描かない（learn-standard.md 第 19 章）', () => {
	const src = readFileSync(SRC, 'utf8');
	const line = src.slice(src.indexOf('const Q_FIG = '), src.indexOf('const drawQuiz'));
	const no = [...line.matchAll(/\[(\d), \['/g)].map((m) => Number(m[1]));
	expect(no.length).toBe(lesson.quiz.length);
	expect(new Set(no).size).toBeGreaterThanOrEqual(7);
	expect(src).toContain('rule: { ask: !a }');
	expect(src).toContain('v: a ? [1, 0, 1] : [null, null, null]');
});
