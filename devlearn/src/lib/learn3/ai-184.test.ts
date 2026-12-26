import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

// ai-184（AI 分野の第 2 回：いまの AI の全体図。D-47）の並びと、試す・やってみるの答え、頁の中の計算を確かめる。
// core.js の描く関数は中身に関わらないので、空の文字列を返す物で置き換えて読み込む（ai-001.test.ts と同じ）。

type State = { f: Record<string, boolean>; last: string };
type Lesson = {
	id: string;
	steps: {
		short: string;
		title: string;
		kind: string;
		layout: Record<string, number[]>;
		paras: { h: string }[];
		now: [number, string, string][];
		callout?: [string, string];
	}[];
	calc: { past: number[]; next: number };
	lab: {
		params: { k: string; v: number }[];
		results: (p: Record<string, number>) => [string, string, string?][];
	};
	tr: {
		init: () => State;
		run: (cmd: string, s: State) => { out: { o: string }[] };
		tasks: { ok: (s: State) => boolean }[];
	};
	quiz: { q: string; k: string; role?: string; ans?: number; opts?: string[]; why?: string }[];
};

const stub: () => string = new Proxy(() => '', { get: () => '' });
const lessons: Lesson[] = [];
const base: Record<string, unknown> = {
	LESSONS: lessons,
	Math,
	JSON,
	Object,
	Array,
	String,
	Number
};
const ctx = new Proxy(base, {
	has: () => true,
	get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
});
runInNewContext(`with (ctx) {\n${readFileSync('src/learn3/lessons/ai-184.js', 'utf8')}\n}`, {
	ctx
});
const lesson = lessons[0] as Lesson;
const out = (cmd: string, s: State) =>
	lesson.tr
		.run(cmd, s)
		.out.map((o) => o.o)
		.join(' | ');

it('とは → 部品 → 種類 → エージェント → 役割 → 変わる所 → まとめ、の順', () => {
	expect(lesson.id).toBe('ai-184');
	expect(lesson.steps.map((s) => s.short)).toEqual([
		'6 つの部品',
		'中の 3 つの層',
		'まわりの 3 つ',
		'作ると当てる',
		'エージェント',
		'3 つの立場',
		'変わる・残る',
		'まとめ'
	]);
	expect(lesson.steps[0]?.paras[0]?.h).toMatch(/とは/);
});

it('予測の AI の数は、過去 3 か月の増え方から計算した数と同じ', () => {
	const { past, next } = lesson.calc;
	const [a = 0, b = 0, c = 0] = past;
	// 3 点を通る直線（最小二乗）の次の点
	expect(next).toBe((a + b + c) / 3 + 2 * ((c - a) / 2));
	const say = lesson.steps[3]?.now.map((n) => n[2]).join('') ?? '';
	expect(say).toContain(`${past.join('・')} 件`);
	expect(say).toContain(`${next} 件`);
});

it('試す：部品を足すと答えが変わる。同じつまみなら、いつも同じ結果', () => {
	const ask = (ask: number, data = 0, tool = 0, harness = 0, guard = 0, human = 0) =>
		Object.fromEntries(
			lesson.lab.results({ ask, data, hand: tool + harness, stop: guard + human })
		);
	expect(ask(0)['答え']).toContain('店による');
	expect(ask(0, 1)['答え']).toContain('30 日');
	expect(ask(1, 1)['答え']).toContain('書くだけ');
	expect(ask(1, 0, 1, 1)['困り事']).toContain('決まり');
	// 道具は、ハーネスがつないで初めて使える（本文と同じ）
	expect(ask(1, 1, 1)['困り事']).toContain('ハーネス');
	expect(ask(2, 0, 1)['答え']).not.toContain('名簿');
	expect(ask(2, 0, 1, 1)['答え']).toContain('名簿');
	expect(ask(1, 1, 1, 1)['困り事']).toContain('人');
	expect(ask(1, 1, 1, 1, 1, 1)['困り事']).toBe('—');
	expect(ask(2, 1, 1, 1)['困り事']).not.toBe('—');
	expect(ask(2, 1, 1, 1, 1, 1)['困り事']).toBe('—');
	expect(ask(2, 1, 1, 1, 1, 1)).toEqual(ask(2, 1, 1, 1, 1, 1));
});

it('やってみる：6 つの相談を正しい部品に置くと課題が済み、仕分け表が残る', () => {
	const s = lesson.tr.init();
	const right = ['モデル', 'データ', '道具', 'ハーネス', '守り', '人'];
	expect(out('table', s)).toContain('まだ');
	right.forEach((_, i) => expect(out(`put ${i + 1} ${right[(i + 1) % 6]}`, s)).toContain('違う'));
	expect(lesson.tr.tasks.some((t) => t.ok(s))).toBe(false);
	right.forEach((p, i) => expect(out(`put ${i + 1} ${p}`, s)).toContain('正しい'));
	const t = out('table', s);
	for (const p of right) expect(t).toContain(`→ ${p}`);
	// 会議で使えるよう、相談・部品・理由・次に決める事の 4 つがそろう（B-32）
	expect(t.match(/理由：/g)).toHaveLength(6);
	expect(t.match(/次に決める事：/g)).toHaveLength(6);
	expect(lesson.tr.tasks.every((x) => x.ok(s))).toBe(true);
});

it('思い出す：5 問以上。答えの番号は選択肢の中にあり、同じ位置に片寄らない（B-25・B-32）', () => {
	const picks = lesson.quiz.filter((x) => x.k === 'pick');
	expect(lesson.quiz.length).toBeGreaterThanOrEqual(5);
	for (const q of picks) expect((q.opts?.[q.ans ?? -1] ?? '').length > 0).toBe(true);
	for (const i of [0, 1, 2])
		expect(picks.filter((q) => q.ans === i).length).toBeLessThanOrEqual(picks.length / 2);
	expect(lesson.quiz.some((q) => q.role === 'talk')).toBe(true);
	expect(lesson.quiz.some((q) => q.role === 'qa')).toBe(true);
});

it('具体例と使わせる問いの無い言葉を出さない（B-31）。6 つの分け方が教材の物だと、見える文で言う（B-23）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	for (const w of ['ワークフロー', '業務外利用者', '評価用のハーネス', '権限'])
		expect(src).not.toContain(w);
	expect(lesson.steps[0]?.callout?.[1]).toContain('この教材の');
	const who = lesson.quiz.find((q) => q.q.includes('だれが決めた'));
	expect(who?.role).toBe('qa');
	expect(who?.opts?.[who.ans ?? -1]).toContain('この教材');
});

it('判定 4 回目の直し：結論の札は aim を言い、具体例の札は「具体例」で始まる（B-9・B-28・B-21・B-32）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// ステップ 3・6 の結論の札
	expect(src).toContain("'ハーネスは回し、守りは止め、人は決める'");
	expect(src).toContain("'作る側は作って届け、使う側は仕事で正しく使う'");
	// 国の指針は、見える文で初めて出る所で、何かを言う
	const role = lesson.steps[5]?.now[0]?.[2] ?? '';
	expect(role).toContain('作って届け');
	expect(role).toMatch(/手引き「AI 事業者ガイドライン」/);
	expect(src).toContain("'具体例　変わらない所'");
	// ステップ 4：理由を 2 つの動きに分け、資料は渡す所を見せる
	expect(lesson.steps[3]?.now).toHaveLength(7);
	// 仕分け表の 1 行だけを読んでも、何と何を比べるかが分かる
	expect(src).toContain('今のモデルと別のモデルに、同じ問いを解かせて比べる');
});

it('判定 5 回目の直し：ハーネスは「道具につなぐ」と言い、次を決めるのはだれかが食い違わない（B-14・B-20・B-28）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const say = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
	// ハーネスの 2 つの仕事（つなぐ・回す）を、出て来る所の短い文で言う
	for (const [i, j] of [
		[0, 3],
		[2, 0],
		[2, 2]
	] as const)
		expect(say(i, j)).toMatch(/道具につな/);
	// 順番を先に決める形（ステップ 3）と、モデルに選ばせる形（ステップ 5）を言い分ける
	expect(say(2, 2)).toContain('先に決めた順');
	expect(say(4, 1)).toContain('次の一手はモデルが選びます');
	expect(say(4, 1)).toContain('同じハーネス');
	expect(src).not.toContain('ハーネスが覚えています');
	// 順番の表は上から下。下から上へ戻る矢印を描かない
	expect(src).not.toContain('M97 100V20');
});

it('判定 6 回目の直し：守りはモデルの手前に置き、道具の動きはハーネスの横で言う。立場の呼び方の出どころを見える文で言う（R-5・B-23）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const line = /const S_AROUND = [\s\S]*?layout: (\{.*\}),/.exec(src)?.[1] ?? '';
	const x = (id: string) => Number(new RegExp(`${id}: \\[(\\d+),`).exec(line)?.[1]);
	// 頼みは左から来る：守り → モデル → ハーネス → 人
	const xs = ['gate', 'head', 'board', 'person'].map(x);
	expect(xs.every((v) => v > 0)).toBe(true);
	expect([...xs].sort((a, b) => a - b)).toEqual(xs);
	expect(lesson.steps[2]?.now[4]?.[2]).toContain('モデルに届かず');
	expect(src).toContain('注文の日を調べる');
	// つぶれて ≠ に見える記号を使わない
	expect(src).not.toContain('⇄');
	expect(src).toContain("part: 'モデルと道具'");
	expect(lesson.steps[5]?.callout?.[1]).toContain('この教材の言い方');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
	// 相談 1 は、渡し方（ハーネス）の話とも取れる言い方をしない
	expect(src).not.toContain('長い相談');
});

it('判定 7 回目の直し：比べてから入れ替える。輪を回すのはハーネス（B-23・B-27・B-32）', () => {
	const title = (i: number, j: number) => lesson.steps[i]?.now[j]?.[1] ?? '';
	expect(title(6, 2)).toContain('替える前に');
	expect(title(6, 3)).toContain('入れ替える');
	const sum = lesson.steps[7]?.paras.map((x) => x.h).join('') ?? '';
	expect(sum).toContain('ハーネスが回す、モデルと道具の輪が');
	// 全体図でも、守りのある台はスマホとモデルの間（R-5）
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	expect(src).toContain('phone: [88, 442, .76], around: [378, 442, .76], core: [764');
	// つまみは 4 つまで。開いた時に、予想の答えが見えていない（第 19 章・U-45）
	const ps = lesson.lab.params;
	expect(ps.length).toBeLessThanOrEqual(4);
	const first = lesson.lab.results(Object.fromEntries(ps.map((x) => [x.k, x.v])));
	expect(Object.fromEntries(first)['困り事']).not.toContain('データ');
});

it('判定 8 回目の直し：エージェントは結果で道が分かれる。図と文と試すが食い違わない（R-5・B-8・B-21・B-26）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const say = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
	expect(say(1, 4)).toContain('つなぐのは、ハーネスです');
	expect(say(4, 4)).toContain('道が変わります');
	// 用が済んだら、モデルの札も替わる
	expect(src).toContain("'用は済んだ'");
	// 「決まり」は店の返品の決まりだけに使う
	expect(src).not.toContain('決まりの版');
	// 客のスマホを、利用者の台に載せない
	expect(src).toMatch(/user: \{ k: 'role', w: 'desk'/);
	// 1 問目は、答えるまで部品の名前を出さない
	expect(src).toContain('n === 0 && !ans');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 9 回目の直し：エージェントの例は客のわけで道が分かれる。答えの確かめ方と、客の頼みが食い違わない（B-28・B-32・R-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const say = (i: number, j: number) => lesson.steps[i]?.now[j]?.[2] ?? '';
	// ステップ 5：理由（わけは書き切れない）と同じわけを、例の最後まで使う
	for (const j of [1, 2]) expect(say(4, j)).toContain('色が違う');
	expect(say(4, 3)).toContain('茶色');
	expect(say(4, 4)).toContain('交換');
	expect(src).not.toContain('40 日前');
	expect(lesson.steps[4]?.callout?.[1]).toContain('30 日');
	// 何周するかを、先に決めてあるように見せない
	expect(src).not.toContain("rows: ['1 周目', '2 周目', '止める']");
	expect(src).toContain("'次は？'");
	// ステップ 4：人が送る前に読む時と、自動で返す時を言い分ける
	expect(say(3, 6)).not.toContain('自動で返す'); // 結論に足す注意は 1 つだけ（B-28 の 4。判定 19 回目）
	// 先に問いで試す事は、図に無いので「くわしく読む」で言う（判定 17 回目）
	expect(lesson.steps[3]?.paras.map((q) => q.h).join('')).toContain(
		'答えの分かっている問いで先に試し'
	);
	// ステップ 3：理由の困り事は、後の 3 つの例で防ぐ物だけ
	expect(src).not.toContain('90 日');
	// ステップ 1：頼みは「返品したい」の 1 通で、受付まで進む。ステップ 2：受付の前に、客が「返品して」と頼む
	expect(say(0, 1)).toContain('「返品したい」');
	expect(say(0, 3)).not.toContain('頼まれました');
	expect(say(1, 4)).toContain('「返品して」');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 10 回目の直し：手引きは名前で言い、エージェントの線引きには範囲を付ける（B-23・B-32・B-33）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// 「指針」という名の別の文書（AI の法律に基づく物）があるので、縮めて「国の指針」と呼ばない
	expect(src).not.toContain('国の指針');
	for (const q of lesson.quiz.filter((x) => /1\.2 版|3 つの立場/.test(JSON.stringify(x))))
		expect(JSON.stringify(q)).toContain('AI 事業者ガイドライン');
	expect(lesson.steps[5]?.callout?.[1]).toContain('AI 事業者ガイドライン');
	// 第 1 回の広い意味（感じ取り、判断し、行動する物）と食い違わない
	const c = lesson.steps[4]?.callout?.[1] ?? '';
	expect(c).toContain('この回で言う');
	expect(c).toContain('広い意味');
	expect(c).not.toContain('エージェントではありません');
});

it('判定 11 回目の直し：動く所は 1 つずつで、文と同じ順。試すで使う事は、見るで教える（R-5・R-6・B-14・B-26）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	expect(src).not.toContain('hump(t, B(3) + 550, 500)');
	// 結果の紙と札は、道具が働き終わってから出る（ステップ 2・動き 5、ステップ 5・動き 4 と 6）
	expect(src).toContain('t < a + 350 || t >= till');
	expect(src).toContain('18 * hump(t, B(4) + 1050, 250)');
	// 知らない事を作って答える事があると、見るで教えてから、試すと 1 分の話で使う
	expect(lesson.steps[3]?.now[1]?.[2]).toContain('知らない事も、それらしく作って');
	expect(lesson.steps[3]?.paras[1]?.h).toContain('それらしく作って');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 12 回目の直し：1 つの動きは 1 か所の出来事。渡る紙には、必ず札と説明が付く（B-13・R-6・U-05・U-11）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// 紙を札なしで直に描かない。paper() を呼ぶのは、札つきで運ぶ部品（thingOf）だけ
	const bare = src
		.split('\n')
		.filter((l) => /(?<![\w.])paper\(/.test(l) && !l.includes('const thingOf'));
	expect(bare).toEqual([]);
	// まとめの棒にも説明が付く
	expect(src).toContain('<g data-term="predict"');
});

it('判定 13 回目の直し：文に「道具につなぐ」とあれば道具が動く。「決める」は人だけ、モデルは「選ぶ」（R-5・B-21）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// ステップ 1・動き 4：頼みがハーネスへ → 「登録して」が道具へ → 道具が上がる → 受付ずみ
	expect(lesson.steps[0]?.now[3]?.[2]).toContain('登録して');
	expect(src).toContain('tools: { up: 40 * hump(t, B(3) + 860, 260) }');
	expect(src).toContain("'ハーネスが道具につなぐ'");
	// モデルが「決める」と言わない。責任を持って決めるのは人
	expect(src).not.toMatch(/モデルが(その場で|次を)?決める/);
	expect(src).toContain('モデルは答えを出すだけで、動かす・止める・責任を持つ事ができないから');
	expect(src).toContain('責任を持って決めるのは、エージェントでも人です');
	// 終わりは、用が済むか、決めた回数か（判定 15 回目で言葉を右の文とそろえた）
	expect(src).toContain("['用が済んだら、止める', '済まない時も、回数で止める']");
});

it('判定 14 回目の直し：道具へは、いつもモデル → ハーネス → 道具。守りは客のすぐ隣（R-5・B-28・B-31・B-33）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// 全体図の台は、頼みが通る順：守り → ハーネス → 人
	expect(src).toContain("set: ['gate', 'board', 'person']");
	// ステップ 1・動き 4：モデルの「登録して」が、ハーネスを通って道具へ
	expect(src).toContain("send(t, B(3) + 120, 360, [hd[0] + 20, 316], bo, '登録して'");
	expect(src).toContain("send(t, B(3) + 480, 360, bo, tl, '登録して'");
	// ステップ 3：表の印が進むと、次の行の道具箱が出る
	expect(src).toContain("'次は、受付を登録', C.orange");
	// ステップ 5：ハーネスは、モデルと道具の間。最後の輪で「止める」を残さない
	expect(Object.keys(lesson.steps[4]?.layout ?? {})).toEqual(['head', 'board', 'tools']);
	expect(src).toContain("t >= B(6) ? ['次の用']");
	// ステップ 4：分けて考えるわけだと言い、結論に確かめ方も入れる
	expect(lesson.steps[3]?.now[1]?.[2]).toMatch(/^2 つを分けるのは、確かめ方が違うから/);
	expect(lesson.steps[3]?.now[6]?.[2]).toContain('確かめ方');
	// 4 つを満たせない言葉と、出典の無い話を出さない
	expect(src).not.toContain('自律的');
	expect(src).not.toContain('「指針」という名の');
	// 試す：データは店の決まり。名簿は道具で調べる先
	expect(src).toContain('道具で名簿を調べて');
	expect(src).not.toContain('注文の記録など');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('まとめの輪も、モデル → ハーネス → 道具 → モデル と通る（R-5。ステップ 1・5 と同じ道）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const sum = src.slice(src.indexOf('const S_SUM = '), src.indexOf('const STEPS = '));
	expect(sum).toContain('arc(up, bd,');
	expect(sum).toContain('arc(bd, tl,');
	expect(sum).toContain('[mb, bt, rev(bt), rev(mb)]'); // 帰りの結果も、ハーネスを通る
});

it('最後の動きの赤い 1 文は、右の短い文と同じ事を言う（B-28 の 4。判定 15 回目）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const pairs: [number, string, RegExp][] = [
		[0, '「AI が悪い」で終わらせない', /「AI が悪い」で終わらせず/],
		[1, '困った時は、足りない層を先に見る', /困った時は、どの層が足りないかを先に見/],
		[2, 'モデルを選ぶ時に、この 3 つも先に決める', /モデルを選ぶ時に、この 3 つも先に決め/],
		[3, '欲しい物で選び、確かめ方も先に決める', /欲しい物で選び、確かめ方も先に決め/],
		[
			4,
			'手順が決まった仕事は、決めた通りに動かす方が確か',
			/手順が決まった仕事なら、決めた通りに動かす方が確か/
		],
		[5, '1 つの会社が、2 つ以上を兼ねることもある', /2 つ以上を兼ねることもあります/],
		[6, 'モデルは、替えられる形で組む', /モデルを替えられる形で組み/]
	];
	for (const [i, red, right] of pairs) {
		expect(src).toContain(`'${red}'`);
		expect(lesson.steps[i]?.now.at(-1)?.[2]).toMatch(right);
	}
	// 札の「決めた回数で止める」は、同じ動きの右の文にもある
	expect(lesson.steps[4]?.now[5]?.[2]).toContain('決めた回数で止め');
	expect(src).not.toContain('上限で止める');
});

it('判定 16 回目の直し：試すの図は、下の「ある部品」と同じ物を出す（54 通り。R-5・B-26）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// 描く関数の代わりに、呼ばれた札の言葉を集める
	const tags: string[] = [];
	const got: Lesson[] = [];
	const own: Record<string, unknown> = {
		...base,
		LESSONS: got,
		tag: (_x: number, _y: number, w: string) => (tags.push(w), ''),
		localProj: () => Object.assign(() => [0, 0], { ex: [1, 0], ey: [0, 1] })
	};
	const c = new Proxy(own, {
		has: () => true,
		get: (t, k) => (k in t ? t[k as string] : k === Symbol.unscopables ? undefined : stub)
	});
	runInNewContext(`with (ctx) {\n${src}\n}`, { ctx: c });
	const lab = (got[0] as Lesson).lab as Lesson['lab'] & {
		draw: (p: Record<string, number>) => string;
	};
	const names = ['モデル', 'データ', '道具', 'ハーネス', '守り', '人'];
	let seen = 0;
	for (const ask of [0, 1, 2])
		for (const data of [0, 1])
			for (const hand of [0, 1, 2])
				for (const stop of [0, 1, 2]) {
					const p = { ask, data, hand, stop };
					tags.length = 0;
					lab.draw(p);
					const on = names.filter((n) => tags.includes(n));
					expect(names.filter((n) => tags.includes(`${n}：なし`)).length + on.length).toBe(6);
					expect(on.join('・')).toBe(Object.fromEntries(lab.results(p))['ある部品']);
					seen++;
				}
	expect(seen).toBe(54);
});

it('判定 16 回目の直し：文に無い出来事を図に出さない。動く物は 1 つずつ。立場の 3 つを使う問いがある（B-13・B-31・R-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// ステップ 1：返金は「よし」と決めた所まで
	expect(src).not.toContain('返金できた');
	// ステップ 7・動き 4：前のモデルがどき終わってから、新しいモデルが台に載る
	expect(src).toContain('ow = P(t, B(3), 600), sw = P(t, B(3) + 650, 600)');
	// 開発者と提供者を、答えとして選ばせる
	const q = lesson.quiz.find((x) => x.q.startsWith('A 社はデータを集めて'));
	expect(q?.opts?.[q.ans ?? -1]).toBe('A 社が AI 開発者、B 社が AI 提供者');
	// 打つ見本に、間違いの答えを出さない
	expect(src).not.toContain('put 1 守り');
});

it('判定 17 回目の直し：自分の会社の相談を、本当に表へ書き足せる。まとめの棒も台に載る（B-3・B-32）', () => {
	const tr = (lesson as unknown as { tr: Tr17 }).tr;
	const s = tr.init();
	const out = (c: string) =>
		tr
			.run(c, s)
			.out.map((o) => o.o)
			.join(' | ');
	expect(out('add 道具 在庫の数を調べてほしい')).toContain('先に');
	['モデル', 'データ', '道具', 'ハーネス', '守り', '人'].forEach((w, i) =>
		out(`put ${i + 1} ${w}`)
	);
	expect(out('table')).toContain('add 場所 相談');
	expect(out('add 倉庫 在庫の数')).toContain('という場所は無い');
	expect(out('add 道具 在庫の数を調べてほしい')).toContain('書き足した');
	const t = out('table');
	expect(t).toContain('7 在庫の数を調べてほしい → 道具');
	expect(t.match(/次に決める事/g)?.length).toBe(7);
	expect(readFileSync('src/learn3/lessons/ai-184.js', 'utf8')).toMatch(
		/要点 2[^\n]*\n[^\n]*rprism\(rrectPts\(-54, -18, 108, 36, 10\)/
	);
});
type Tr17 = {
	init: () => object;
	run: (c: string, s: object) => { out: { o: string }[] };
};

it('判定 17 回目の直し：返品係は出た所で AI だと言う。動き・札・文が同じ事を言う（B-8・B-21・R-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	expect(lesson.steps[0]?.now[1]?.[2]).toContain('「返品係」は、返品を受け付ける AI');
	expect(lesson.steps[3]?.now[4]?.[2]).toMatch(
		/返事の下書きを.*新しく書きました.*店員が読んでから/
	);
	expect(src).toContain("['返事の下書きを書く', '店員が読んでから送る']");
	expect(lesson.steps[6]?.callout?.[1]).not.toContain('「変わらない所」は');
});

it('場面が入れ替わる 0.9 秒の間は、物を動かさない（R-6。第 21 回の判定 1 回目と同じ所）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	expect(src).not.toMatch(/B\(0\) - \d/);
	expect(src).not.toMatch(/P\(t, [2-8]\d\d, /);
	expect(src).not.toMatch(/\(t - [1-8]\d\d\) \/ /);
});

it('判定 18 回目の直し：動く所は 1 つずつ。消える物は、前のステップの最後の中身のまま消える（R-5・R-6・25.4・B-20）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 5：ハーネスの表は、紙がハーネスを通る時に替わる（モデルの札と同じ瞬間に替えない）
	expect(step('AGENT')).not.toMatch(/rows = .*B\(2\) \+ 550/);
	expect(step('AGENT')).not.toMatch(/const n = .*B\(5\) \+ 950/);
	// ステップ 6：答えの紙は、返品係の画面から出て、右の外の客へ向かう
	expect(step('ROLE')).not.toContain('[770, 330]');
	// 境目：消えていく物の中身と、名前の札
	expect(step('ROLE')).toContain("board: { rows: ['次は？'] }");
	expect(step('KIND')).toContain('board: { n: 3 }');
	expect(step('AGENT')).toContain('chart: { k: 1, lit: true }');
	expect(step('SUM')).toContain("guide: { ver: '1.2' }");
	// 人が読む返事は、店員の下書き。自動で返す時の確かめ方は「くわしく読む」で言う（判定 19 回目）
	const kind = lesson.steps[3];
	expect(kind?.now[3]?.[2]).toContain('店員');
	expect(kind?.now[6]?.[2]).toMatch(/作り.*当て.*確かめ方も先に決め/);
	expect(src).toContain("label: 'いまの仕事'");
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
	// やってみる：指標は、いま見ている相談を置いた部品
	const tr = (lesson as unknown as { tr: Tr18 }).tr;
	const s = tr.init();
	expect(tr.metrics(s).part).toBe('？');
	tr.run('put 1 モデル', s);
	expect(tr.metrics(s).part).toBe('モデル');
	tr.run('show 2', s);
	expect(tr.metrics(s).part).toBe('？');
});
type Tr18 = Tr17 & { metrics: (s: object) => { part: string } };

it('物の名前は物の真下、答えと結果の札は真上に置く（B-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const see = src.slice(src.indexOf('const S_LAYER'), src.indexOf('const S_SUM'));
	const names = [...see.matchAll(/tagS\((?:\w+\.)?x, (\d+), (?:'|w)/g)].map((m) => +(m[1] ?? 0));
	expect(names.length).toBeGreaterThanOrEqual(16);
	for (const v of names) expect(v).toBe(440);
	expect(see).toContain('say([x, 209], w, c'); // 「変わる」「残す」は結果なので、真上
	expect(see).toContain('say([h.x, 228], ');
});

it('判定 19 回目の直し：1 つずつ動いてから札が出る。試す・やってみるの返事が、見るの説明と合う（B-14・B-26・B-28・R-5・R-6）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 2：客の頼みを読む間がある
	expect(step('LAYER')).toContain("send(t, B(4), 600, OUT, hd, '返品して'");
	// ステップ 3：まわりの 3 つは、場面が落ち着いてから 1 つずつ応える。返金の前に、受付が済む所を見せる
	expect(step('AROUND')).toContain('1 - P(t, B(0) + 420, 250)');
	expect(step('AROUND')).toContain("'別の客：受付ずみ'");
	expect(lesson.steps[2]?.now[5]?.[2]).toContain('別の客の受付');
	// ステップ 6：モデルは提供者の所まで、返品係は利用者の所まで届く
	expect(step('ROLE')).toContain("[v.x + 42, 306], 'モデル'");
	expect(step('ROLE')).toContain("[u.x + 42, 306], '返品係'");
	// ステップ 7：結論で動くのはモデルだけ（判定 24 回目）。ガイドラインは動き 5 で動く
	expect(step('CHANGE')).toContain('-hop(t, B(4) + 100, 34)');
	// 登録が進まないわけは、道具につなぐ物が無い事。試すの答えも同じ
	expect(lesson.steps[2]?.now[1]?.[2]).toContain('道具につなぐ物が無い');
	const lab = (hand: number) =>
		Object.fromEntries(lesson.lab.results({ ask: 1, data: 0, hand, stop: 0 }));
	for (const h of [0, 1]) expect(lab(h)['答え']).toContain('「受け付けました」と書くだけ');
	// やってみる：間違えた時に、わけが分かる。ヒントは相談ごとに違う
	const s = lesson.tr.init();
	expect(out('put 3 ハーネス', s)).toMatch(/つなぐ.*登録する手/);
	const hints = [1, 2, 3, 4, 5, 6].map((i) => out(`put ${i} ${i === 5 ? 'モデル' : '守り'}`, s));
	expect(new Set(hints.map((h) => h.split('ヒント：')[1])).size).toBe(6);
	expect(out('put １ モデル', s)).toContain('正しい'); // 全角の数字でも通る
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 20 回目の直し：理由は「なぜ」に答え、図と文が同じ事を言う。会社の立場は部品「人」の内訳ではない（B-28・R-4・R-5・U-05）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	// ステップ 7：責任が変わらないわけ（売るのは店）を、文・札・くわしく読むの 3 つで言う
	const change = lesson.steps[6];
	expect(change?.now[1]?.[2]).toMatch(/靴を売るのも店.*責任も店/);
	expect(change?.paras.map((q) => q.h).join('')).toContain('お金を受け取るのも、モデルではなく店');
	expect(src).toContain('靴を売ってお金を受け取るのは店。だから、責任も店のまま');
	// ステップ 3：図には守りもハーネスもあるので、「モデルだけだと」と条件を言う
	expect(lesson.steps[2]?.now[1]?.[2]).toMatch(/^モデルだけだと/);
	expect(src).toContain("'モデルだけだと、「受け付けました」と書いても登録は無い");
	// ステップ 6：上の欄に、部品「人」を出さない
	expect(src).not.toContain("part: '人の立場'");
	expect(lesson.steps[5]?.now[0]?.[2]).toContain('6 つの部品とは別の、会社の分け方');
	// 答えと結果の札にも、指を置くと説明が出る
	expect(src).toContain("mark: { t: '答えと結果の札'");
	expect(src).toContain("term = 'mark'");
	for (const n of lesson.steps.flatMap((q) => q.now)) {
		expect(n[1].length).toBeLessThanOrEqual(30);
		expect(n[2].length).toBeLessThanOrEqual(70);
	}
});

it('判定 21 回目の直し：届く前の物を置かない。答えは出した物の真上。紙は来た道を戻る（B-5・B-14・B-20・B-32・R-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 6：モデルも返品係も、届いた時に現れる
	expect(step('ROLE')).toMatch(/empty: .*: t < B\(3\) \+ 600/);
	expect(step('ROLE')).toMatch(/none: .*: t < B\(3\) \+ 1250/);
	expect(lesson.steps[5]?.paras.map((q) => q.h).join('')).toMatch(
		/できているモデルを使って.*開発者も兼ね/
	);
	// ステップ 2・4：答えの札は、出した物の真上
	expect(step('LAYER')).not.toMatch(/\[(334|668), 284\]/);
	expect(step('KIND')).not.toMatch(/say\(\[(334|668), 284\]/);
	// ステップ 3：順番に「何を」がある
	expect(lesson.steps[2]?.now[2]?.[2]).toContain(
		'注文の日を調べる → 30 日以内かを見る → 受付を登録'
	);
	// ステップ 7：頼みは新しいモデルに入る
	expect(step('CHANGE')).toContain("OUT, [h.x, 266], '返品できる？'");
	for (const q of lesson.quiz.filter((v) => v.k === 'order'))
		expect(q.why).toMatch(/^正しい順は、/);
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 22 回目の直し：1 つの動きの出来事を減らす。役目を 1 つずつ演じる。まだ渡していない物を札に出さない（B-13・B-14・R-5・R-6）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 1：行きの道だけ。結果は、動いた道具の真上に出す。スマホには、通っていない物を出さない
	expect(step('MAP')).not.toMatch(/send\([^;]*'受付ずみ'/);
	expect(step('MAP')).toContain("say([tl[0], 318], '受付ずみ', C.green");
	expect(step('MAP')).not.toContain("say(top, '受付ずみ'");
	expect(lesson.steps[0]?.now[3]?.[2]).toContain('受付を登録しました');
	// ステップ 3：表に印が付く → 棒が下りる → 人が「よし」。はねるだけにしない
	expect(step('AROUND')).not.toContain('const bow');
	expect(step('AROUND')).toContain('gate: { open: t < B(1) ? 1 - P(t, B(0) + 420, 250)');
	// ステップ 4：毎月の件数は、紙が届いてから札に足す
	expect(step('KIND')).toContain('.slice(0, t < B(5) + 1000 ? 1 : 2)');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
	// やってみる：help に例がある
	expect(out('help', lesson.tr.init())).toContain('例：');
});

it('試す：上の欄「見ている部品」「いまの仕事」に、空の印ではなく、いまの値が出る（B-20）', () => {
	const row = (p: Record<string, number>) =>
		Object.fromEntries(lesson.lab.results(p).flatMap((r) => (r[2] ? [[r[2], r[1]]] : [])));
	expect(row({ ask: 1, data: 0, hand: 0, stop: 0 })).toEqual({
		part: '6 つのうち 1 つ',
		job: '返品して'
	});
	const all = row({ ask: 2, data: 1, hand: 2, stop: 2 });
	expect(all.part).toBe('6 つのうち 6 つ');
	// スマホの窓でも切れない長さ
	for (const v of Object.values(all)) expect(v?.length).toBeLessThanOrEqual(12);
});

it('判定 23 回目の直し：動き終わってから印と札。戻す時は札で言う。表の印は本当に済んだ行だけ（B-5・B-6・B-13・B-14・B-23・R-5・R-6・R-8）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 1：道具が働き終わってから、表の印が付く
	expect(step('MAP')).toContain('n: t >= B(3) + 1140 ? 3 : 0');
	// 結論で演じた姿を戻す所には、札がある
	for (const n of ['AROUND', 'KIND', 'CHANGE']) expect(step(n)).toContain('はじめから');
	// ステップ 3：失敗の札は、道具が動いてから。返金は、受付が済んだ所から始める
	expect(step('AROUND')).toContain("failed ? say([TX, 206], '3 回とも失敗', C.red)");
	expect(step('AROUND')).toContain("say([b.x, 224], '別の客：受付ずみ'");
	expect(lesson.steps[2]?.now[1]?.[2]).toContain('責任');
	// ステップ 4：読むのは人
	expect(lesson.steps[3]?.now[1]?.[2]).toContain('人が読んで確かめ');
	// ステップ 5・8：道具から戻る結果は緑
	expect(src).toContain("g < .5 ? '頼み' : '結果', g < .5 ? C.orange : C.green");
	expect(step('SUM')).toContain("'rolehead' : 'desk'");
	// 言い切らない
	expect(src).not.toContain('しか言えな');
	// 試す：止めた頼み・答えるだけの頼みでは、受付の表に印が付かない
	expect(src).toContain('board: { on: doneOf(q) }');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 24 回目の直し：図に無い物の話をしない。札と図が逆にならない。まとめで、作る AI と当てる AI を 1 つのモデルに見せない（B-14・B-27・R-5）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	// ステップ 6：結論で作って届け、その返品係の答えがおかしい、と続ける。具体例の前に、札で言って戻す
	expect(step('ROLE')).toContain('const made = t < B(2)');
	expect(step('ROLE')).toContain("'はじめから：作る前'");
	expect(step('ROLE')).toContain("'30 日以内なら可'");
	// ステップ 4：過去の棒は、毎月の件数の紙が届いてから立つ（25 回目：4-6 の始めに戻す）
	expect(step('KIND')).toContain('past: t < B(5) ? 1 : P(t, B(5) + 1000, 150)');
	// まとめ：2 つの別の AI として出す
	expect(step('SUM')).toContain("'生成 AI：文'");
	expect(step('SUM')).toContain("'予測の AI：来月の数'");
	// 図に出る順と、文の順をそろえる。守りは答えも止める
	expect(lesson.steps[4]?.now[1]?.[2]).toMatch(/^「きつい」「色が違う」/);
	expect(lesson.steps[2]?.now[0]?.[2]).toContain('危ない頼みや答えを止める');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 24 回目の直し（もう 1 人）：1 つの動きの出来事を 3 つまでに。止めた結果は、止めた物の真上。まとめの札は図の並びと同じ順（B-5・B-13・R-6・R-8）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	expect(step('AROUND')).not.toContain('tries');
	expect(step('MAP')).toContain("say([g[0] + 22, 296], '通さない'");
	expect(step('MAP')).not.toContain('住所：通さない');
	expect(step('CHANGE')).not.toContain("'1.0 版から'");
	const set = /around: \{ k: 'group', set: \[(.*?)\]/.exec(src)?.[1];
	expect(set).toBe("'gate', 'board', 'person'");
	expect(step('SUM')).toContain("'左：止める・回す・決める', '右：考える・知る・動く'");
	expect(src).toContain('回すハーネス・止める守り・決める人が組み合わさって');
	expect(lesson.steps[6]?.now[6]?.[2]).toContain('資料と問いをモデルの外に置き');
});

it('判定 25 回目の直し：結果は物の真上、名前は真下に残す。戻すのは、これから使う所だけ（B-5・B-13・R-6）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const step = (n: string) => src.split(`const S_${n} = `)[1]?.split('\n  const S_')[0] ?? '';
	expect(step('AROUND')).toContain("carry([TX, 300], '道具'");
	expect(step('CHANGE')).toContain("carry([256, 300], '新しいモデル', C.purple, 1, 'newhead')");
	expect(step('CHANGE')).toContain("say([256, 206], '新：正しい', C.green)");
	// 4-4 で戻すのは文だけ、4-6 で戻すのは棒だけ。札を 1 秒読ませてから、紙を動かす
	expect(step('KIND')).toContain(
		"t >= B(3) && t < B(3) + 500) s += say([g.x, 228], 'はじめから：白紙'"
	);
	expect(step('KIND')).toContain(
		"t >= B(5) && t < B(5) + 500) s += say([ch.x, 228], 'はじめから：まだ空'"
	);
	expect(step('KIND')).toContain('send(t, B(3) + 500, 750');
	expect(step('KIND')).toContain('send(t, B(5) + 500, 480');
	// 7-2：モデルだけを戻し、札が読めてから、新しいモデルが来る
	expect(step('CHANGE')).toContain('t >= B(1) + 550 && t < B(2)');
	for (const n of lesson.steps.flatMap((q) => q.now)) expect(n[2].length).toBeLessThanOrEqual(70);
});

it('判定 25 回目の直し：思い出すの図は、問いに当たるステップの物だけ。答えが分かる物は、答えるまで描かない（learn-standard.md 第 19 章）', () => {
	const src = readFileSync('src/learn3/lessons/ai-184.js', 'utf8');
	const line = src.slice(src.indexOf('const Q_FIG = '), src.indexOf('const drawQuiz'));
	const no = [...line.matchAll(/\[(\d), [['][^']/g)].map((m) => Number(m[1]));
	expect(no.length).toBe(lesson.quiz.length);
	expect(new Set(no).size).toBeGreaterThanOrEqual(7);
	expect(src).toContain('none: !ans');
	expect(src).toContain('past: ans ? 1 : 0, k: ans ? 1 : 0');
});
