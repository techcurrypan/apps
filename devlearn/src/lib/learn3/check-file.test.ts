import { describe, expect, it } from 'vitest';
import {
	checkBase,
	checkLessonFile,
	checkMotion,
	checkPlain,
	normalize,
	type PlainOptions,
	type RawLesson
} from './check-file.ts';

const raw = (over: Partial<RawLesson> = {}): RawLesson => ({
	id: 'x-1',
	terms: {
		js: { t: 'JavaScript', m: ['JavaScript'], d: 'Web で動く言語。' },
		arr: { t: '配列', m: ['配列'], d: '値を順番に並べた入れ物。' },
		heap: { t: 'ヒープ', m: ['ヒープ'], d: '物を置く場所。' }
	},
	metrics: [{ k: 'n', label: '配列の数' }],
	steps: [
		{
			kind: 'intro',
			title: '配列とは',
			paras: [{ h: '<b>JavaScript</b> の配列とは、値を順番に並べた物。', at: 0 }],
			callout: ['たとえると', 'にもつに付ける名前のふだ。']
		},
		{ kind: 'problem', title: '問題', paras: [{ h: '配列はヒープにある。', at: 0 }] }
	],
	...over
});

/** 検査 57〜62 の手本だけが使う言葉（最初のステップに一覧を置かない形になったので、checkLessonFile の手本には入れない） */
const W_TERMS: RawLesson['terms'] = Object.fromEntries(
	['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'].map((w) => [
		w,
		{ t: `言葉${w}`, m: [`言葉${w}`], d: '手本の言葉。' }
	])
);
const rawW = (over: Partial<RawLesson> = {}): RawLesson =>
	raw({ ...over, terms: { ...raw().terms, ...W_TERMS, ...(over.terms ?? {}) } });

const run = (r: RawLesson, jargon: string[] = []) => {
	const out: string[] = [];
	checkLessonFile(normalize(r), jargon, (n, w, m) => out.push(`${n} ${w} ${m}`));
	return out;
};

describe('normalize（レッスンのファイルの LESSONS の 1 つを、検査できる形に）', () => {
	it('本文の HTML の印を外し、言葉を ID つきの一覧に', () => {
		const n = normalize(raw());
		expect(n.steps[0]?.texts).toContain('JavaScript の配列とは、値を順番に並べた物。');
		expect(n.terms.map((t) => t.id).slice(0, 3)).toEqual(['js', 'arr', 'heap']);
	});
	it('変わったこと・中身までも本文として読む（検査 41 の「本文」）', () => {
		const r = raw();
		const s1 = r.steps[1] as RawLesson['steps'][number];
		r.steps[1] = {
			...s1,
			changes: [['+', '配列 a']],
			deep: '<p>V8 の <code>FixedArray</code>。</p>'
		};
		const n = normalize(r);
		expect(n.steps[1]?.texts).toContain('配列 a');
		expect(n.steps[1]?.texts).toContain('V8 の FixedArray。');
	});
});

describe('checkLessonFile（検査 41〜45・47 をレッスンのファイルに）', () => {
	it('手本は落ちない', () => expect(run(raw())).toEqual([]));
	it('41：専門語が言葉の一覧に無い', () => {
		expect(run(raw(), ['GC']).length).toBe(0);
		const r = raw();
		r.steps[1]?.paras.push({ h: 'GC が片付ける。', at: 0 });
		expect(run(r, ['GC']).join()).toContain('41');
	});
	it('42：言葉がどのステップにも出ない', () => {
		const r = raw();
		r.terms.gc = { t: 'GC', m: ['GC'], d: '片付ける係。' };
		expect(run(r).join()).toContain('42');
	});
	it('42：本文の書き方を持たない言葉（図の物の吹き出しだけの言葉）は数えない', () => {
		const r = raw();
		r.terms.n1 = { t: 'node-1', m: [], d: '1 台目のサーバ。' };
		expect(run(r)).toEqual([]);
	});
	it('43：説明が 80 字を超える・自分を使う・まだ出ていない言葉を使う', () => {
		const r = raw();
		r.terms.arr = { t: '配列', m: ['配列'], d: '配列は入れ物。' };
		r.terms.js = { t: 'JavaScript', m: ['JavaScript'], d: 'ヒープを使う言語。' + 'あ'.repeat(80) };
		const o = run(r).join('\n');
		expect(o).toContain('自分自身');
		expect(o).toContain('80 字以内');
	});
	it('44：最初の段落は「〜とは」で始め、言葉の一覧を並べない（U-47）', () => {
		const r = raw();
		r.steps[0] = {
			...(r.steps[0] as RawLesson['steps'][number]),
			terms: ['js'],
			paras: [{ h: 'JavaScript の配列。', at: 0 }]
		};
		const o = run(r).join('\n');
		expect(o).toContain('とは');
		expect(o).toContain('言葉の一覧');
	});
	it('44：前の形のまま残すレッスン（INTRO_PENDING）には「とは」と一覧の検査を当てない', () => {
		const r = raw({ id: 'net-005' });
		r.steps[0] = {
			...(r.steps[0] as RawLesson['steps'][number]),
			terms: ['js'],
			paras: [{ h: 'JavaScript の配列。', at: 0 }]
		};
		expect(run(r).join('\n')).not.toContain('44');
	});
	it('47：指標の名前に吹き出しの言葉が無い', () => {
		expect(run(raw({ metrics: [{ k: 'n', label: '数' }] })).join()).toContain('47');
	});
});

describe('検査 64〜67（動きが何を示すか分かる。learn-standard.md 23.6）', () => {
	type M = { check: number; msg: string };
	const run = (r: RawLesson): M[] => {
		const out: M[] = [];
		checkMotion(r, (check, _w, msg) => out.push({ check, msg }));
		return out;
	};
	const step = (over: Partial<RawLesson['steps'][number]> = {}): RawLesson['steps'][number] => ({
		kind: 'mech',
		title: '仕組み',
		paras: [{ h: '本文。', at: 0 }],
		now: [
			[0, 'アプリが送る'],
			[1600, 'キューに入る']
		],
		...over
	});
	const intro = (h = 'これは C 言語の関数の形。OS に頼む時はこの形になるため、この分野で見る。') =>
		step({ kind: 'intro', now: undefined, paras: [{ h, at: 0 }], draw: () => 'anatomy' });
	const ok = (over: Partial<RawLesson> = {}): RawLesson =>
		raw({ id: 'prg-1', steps: [intro(), step(), step()], ...over });

	it('手本は通る', () => {
		expect(run(ok())).toEqual([]);
	});
	it('64：言葉をそろえるステップ以外は now を持ち、30 字以内・時刻が増えていく', () => {
		const bad = run(
			ok({
				steps: [
					intro(),
					step({ now: undefined }),
					step({
						now: [
							[2000, 'あ'.repeat(31)],
							[0, '戻る']
						]
					})
				]
			})
		);
		expect(bad.filter((m) => m.check === 64).length).toBe(3);
	});
	it('65：now の時刻の間は 1.6 秒以上', () => {
		const bad = run(
			ok({
				steps: [
					intro(),
					step({
						now: [
							[0, 'a'],
							[1000, 'b']
						]
					})
				]
			})
		);
		expect(bad.map((m) => m.check)).toEqual([65]);
	});
	const seq = {
		lanes: ['クライアント', ['サーバー', '#7a4cc2']] as (string | [string, string])[],
		msgs: [
			{ from: 'クライアント', to: 'サーバー', label: 'SYN', at: 0, step: 1 },
			{ from: 'サーバー', to: 'クライアント', label: 'SYN-ACK', at: 1600, step: 1 }
		]
	};
	it('66：ネットワークの分野のレッスンに seq。from・to が lanes にあり、label 12 字以内、at が同じステップの now の時刻', () => {
		expect(run(ok({ id: 'net-005' })).map((m) => m.check)).toEqual([66]);
		expect(run(ok({ id: 'net-005', seq }))).toEqual([]);
		const bad = run(
			ok({
				id: 'net-005',
				seq: {
					lanes: seq.lanes,
					msgs: [
						{ from: 'ブラウザ', to: 'サーバー', label: 'SYN', at: 0, step: 1 },
						{ from: 'サーバー', to: 'クライアント', label: 'あ'.repeat(13), at: 0, step: 2 },
						{ from: 'サーバー', to: 'クライアント', label: 'ACK', at: 900, step: 1 }
					]
				}
			})
		);
		expect(bad.map((m) => m.check)).toEqual([66, 66, 66]);
	});
	it('66：marks（前の矢印を指す印）は、msg が msgs にあり、at が同じステップの now の時刻', () => {
		expect(
			run(ok({ id: 'net-005', seq: { ...seq, marks: [{ step: 1, at: 1600, msg: 0 }] } }))
		).toEqual([]);
		const bad = run(
			ok({
				id: 'net-005',
				seq: {
					...seq,
					marks: [
						{ step: 1, at: 1600, msg: 9 },
						{ step: 1, at: 700, msg: 0 }
					]
				}
			})
		);
		expect(bad.map((m) => m.check)).toEqual([66, 66]);
	});
	it('67：最初のステップで式の分解を見せるなら、言語の名前とこの分野で見る理由を書く', () => {
		expect(run(ok({ steps: [intro('send(fd, buf) の形。'), step()] })).map((m) => m.check)).toEqual(
			[67]
		);
		const noAnatomy = { ...intro('send の形。'), draw: () => '' };
		expect(run(ok({ steps: [noAnatomy, step()] }))).toEqual([]);
	});
});

describe('検査 57〜62（初心者から。explanation-standard.md 第 13 章。本文 paras が「はじめて」、deep が「中身まで」）', () => {
	type M = { check: number; msg: string };
	const opt = (over: Partial<PlainOptions> = {}): PlainOptions => ({
		jargon: ['ヒープ', 'カーネル'],
		prereq: [],
		prereqTerms: [],
		known: (id) => id === 'x-0',
		...over
	});
	const run = (r: RawLesson, o: PlainOptions = opt()): M[] => {
		const out: M[] = [];
		checkPlain(r, o, (check, _w, msg) => out.push({ check, msg }));
		return out;
	};
	const ok = rawW({
		steps: [
			rawW().steps[0]!,
			{
				kind: 'problem',
				title: '問題',
				paras: [{ h: '配列はヒープにある。', at: 0 }],
				analogy: { text: '物を棚にしまうのと同じ。', limit: 'しまうのは自動で、人は片付けない。' }
			}
		]
	});
	it('手本は通る', () => {
		expect(run(ok)).toEqual([]);
	});
	it('57：初めて出る言葉が 1 ステップに 4 つ以上', () => {
		const r = rawW({
			steps: [
				{
					...rawW().steps[0]!,
					terms: ['js', 'arr', 'heap', 'w5', 'w6', 'w7', 'w1', 'w2', 'w3', 'w4']
				},
				{ ...ok.steps[1]!, paras: [{ h: '言葉w1 と言葉w2。', at: 0 }] }
			]
		});
		expect(run(r).filter((m) => m.check === 57)).toEqual([]);
		const r2 = rawW({
			steps: [
				{
					...rawW().steps[0]!,
					terms: ['js', 'arr', 'heap', 'w5', 'w6', 'w7', 'w1', 'w2', 'w3', 'w4'].slice(0, 6)
				},
				{ ...ok.steps[1]!, paras: [{ h: '言葉w1 と言葉w2 と言葉w3 と言葉w4。', at: 0 }] }
			]
		});
		expect(run(r2).map((m) => m.check)).toContain(57);
	});
	it('58：1 文が 50 字を超える・漢字が 40% を超える（中身までは 50%）', () => {
		const long = 'あ'.repeat(51) + '。';
		const r = rawW({ steps: [rawW().steps[0]!, { ...ok.steps[1]!, paras: [{ h: long, at: 0 }] }] });
		expect(run(r).map((m) => m.check)).toContain(58);
		const kan = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: '配列確保領域拡張処理実行。', at: 0 }] }
			]
		});
		expect(run(kan).map((m) => m.check)).toContain(58);
		const deep = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, deep: '<p>配列確保領域拡張処理を実行する。</p>' }
			]
		});
		expect(run(deep).map((m) => m.check)).toContain(58);
		const deepOk = rawW({
			steps: [rawW().steps[0]!, { ...ok.steps[1]!, deep: '<p>配列の席をふやしてから写す。</p>' }]
		});
		expect(run(deepOk)).toEqual([]);
	});
	it('59・60：図の実況（now）も「はじめて」。数を数え、言葉は本文・題でこのステップまでに出た物だけ', () => {
		const n = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: '3 回やる。', at: 0 }], now: [[0, '10 秒待つ']] }
			]
		});
		expect(run(n).map((m) => m.check)).toContain(59);
		const intro0 = { ...rawW().steps[0]!, terms: ['js', 'arr', 'heap'] };
		const w = rawW({
			steps: [intro0, { ...ok.steps[1]!, now: [[0, '言葉w1 が動く']] }]
		});
		expect(
			run(w)
				.filter((m) => m.check === 60)
				.map((m) => m.msg)
				.join()
		).toContain('実況');
		const wOk = rawW({
			steps: [
				intro0,
				{ ...ok.steps[1]!, paras: [{ h: '言葉w1 を使う。', at: 0 }], now: [[0, '言葉w1 が動く']] }
			]
		});
		expect(run(wOk)).toEqual([]);
	});
	it('59：数が 2 つ以上・コードがある（中身までは数えない）', () => {
		const n = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: 'まず 3 回、次に 2 回。', at: 0 }] }
			]
		});
		expect(run(n).map((m) => m.check)).toContain(59);
		const c = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: '<code>a.push(1)</code> で足す。', at: 0 }] }
			]
		});
		expect(run(c).map((m) => m.check)).toContain(59);
		const d = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, deep: '<p><code>a.push(1)</code> を 3 回。</p>' }
			]
		});
		expect(run(d)).toEqual([]);
	});
	it('59：言葉の一覧にある名前（SYN-ACK など、英字を - でつないだ物）は式に数えない', () => {
		const base = rawW();
		const r = rawW({
			terms: { ...base.terms, sa: { t: 'SYN-ACK', m: ['SYN-ACK'], d: '受けたと答える印。' } },
			steps: [
				base.steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: 'サーバーは SYN-ACK を返す。', at: 0 }] }
			]
		});
		expect(run(r).filter((m) => m.check === 59)).toEqual([]);
		const nm = rawW({
			steps: [
				base.steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: 'web-a は node-2 で動く。', at: 0 }] }
			]
		});
		expect(run(nm).filter((m) => m.check === 59)).toEqual([]);
		const x = rawW({
			steps: [base.steps[0]!, { ...ok.steps[1]!, paras: [{ h: 'cwnd=10 で送る。', at: 0 }] }]
		});
		expect(run(x).map((m) => m.check)).toContain(59);
	});
	it('60：専門語が、前提のレッスンの言葉か、そのステップまでに出た言葉', () => {
		const r = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, paras: [{ h: '配列はカーネルが作る。', at: 0 }] }
			]
		});
		expect(run(r).map((m) => m.check)).toContain(60);
		expect(run(r, opt({ prereqTerms: ['カーネル'] })).filter((m) => m.check === 60)).toEqual([]);
	});
	it('61：問題と仕組みのステップに、たとえ（text 80 字・limit 60 字）', () => {
		const r = rawW({ steps: [rawW().steps[0]!, { ...ok.steps[1]!, analogy: undefined }] });
		expect(run(r).map((m) => m.check)).toContain(61);
		const long = rawW({
			steps: [
				rawW().steps[0]!,
				{ ...ok.steps[1]!, analogy: { text: 'あ'.repeat(81), limit: '違う。' } }
			]
		});
		expect(run(long).map((m) => m.check)).toContain(61);
		const lim = rawW({
			steps: [rawW().steps[0]!, { ...ok.steps[1]!, analogy: { text: '同じ。', limit: '' } }]
		});
		expect(run(lim).map((m) => m.check)).toContain(61);
	});
	it('62：推奨前提があれば、前提ごとに橋（id は実在・1〜3 行・各 40 字）', () => {
		expect(run(ok, opt({ prereq: ['x-0'] })).map((m) => m.check)).toContain(62);
		const b = rawW({ ...ok, bridge: [{ id: 'x-0', lines: ['前のレッスンで、配列を見た。'] }] });
		expect(run(b, opt({ prereq: ['x-0'] }))).toEqual([]);
		const bad = rawW({ ...ok, bridge: [{ id: 'x-9', lines: ['あ'.repeat(41)] }] });
		const ms = run(bad, opt({ prereq: ['x-0'] }));
		expect(ms.filter((m) => m.check === 62).length).toBeGreaterThanOrEqual(3);
	});
});

describe('checkBase（最低線の見本 learn13。検査 69・70。D-37）', () => {
	const ok = (): RawLesson => {
		const r = raw({
			beat: true,
			matome: [
				['あ', 'あの事'],
				['い', 'いの事'],
				['う', 'うの事']
			],
			last: () => '<g data-note="1"></g><g data-note="1"></g>'
		});
		r.steps = r.steps.slice(0, 1).map((s) => ({
			...s,
			kind: 'sum',
			short: '配列とは',
			aim: '配列は、値を順番に並べた物',
			layout: { a: [0, 0], b: [0, 0] },
			now: [
				[0, 'あ', 'あを見る。'],
				[1800, 'い', 'いを見る。'],
				[3600, 'う', 'うを見る。']
			]
		}));
		return r;
	};
	const base = (r: RawLesson) => {
		const out: string[] = [];
		checkBase(r, (n, w, m) => out.push(`${n} ${w} ${m}`));
		return out;
	};
	it('見本の形なら落ちない', () => {
		expect(base(ok())).toEqual([]);
	});
	it('69：aim が無い・帯の題が長いと落ちる', () => {
		const r = ok();
		const s = r.steps[0] as RawLesson['steps'][number];
		r.steps[0] = { ...s, aim: undefined, short: '長すぎる帯の題です' };
		expect(base(r).filter((x) => x.startsWith('69')).length).toBe(2);
	});
	it('70：図の中の札が 1 枚・物が 1 つだと落ちる', () => {
		const r = ok();
		r.last = () => '<g data-note="1"></g>';
		const s = r.steps[0] as RawLesson['steps'][number];
		r.steps[0] = { ...s, layout: { a: [0, 0] } };
		expect(base(r).filter((x) => x.startsWith('70')).length).toBe(2);
	});
	it('71：止まらない・動きの短い文が無い・長いと落ちる', () => {
		const r = ok();
		r.beat = false;
		const s = r.steps[0] as RawLesson['steps'][number];
		r.steps[0] = {
			...s,
			now: [
				[0, 'あ'],
				[1800, 'い', 'い'.repeat(71)],
				[3600, 'う', 'うを見る。']
			]
		};
		expect(base(r).filter((x) => x.startsWith('71')).length).toBe(3);
	});
	it('72：まとめのステップと一覧が無いと落ちる', () => {
		const r = ok();
		const s = r.steps[0] as RawLesson['steps'][number];
		r.steps[0] = { ...s, kind: 'mech' };
		r.matome = [];
		expect(base(r).filter((x) => x.startsWith('72')).length).toBe(2);
	});
	const prep = (): RawLesson => {
		const r = ok();
		const s = r.steps[0] as RawLesson['steps'][number];
		const roles = ['結論', '理由', '具体例', '具体例', '結論'];
		r.steps[0] = {
			...s,
			kind: 'mech',
			now: roles.map((x, i) => [i * 1800, `${x}：あ`, 'あを見る。']),
			paras: roles.map((x, i) => ({ h: `<b>${x}：</b>あ`, at: i * 1800 }))
		};
		r.last = () =>
			['結論', '理由', '具体例']
				.map((x) => `<g data-note="1"><text>${x}\u3000あ</text></g>`)
				.join('');
		return r;
	};
	it('73：結論 → 理由 → 具体例 → 結論の順なら落ちない（具体例は続けてよい）', () => {
		expect(base(prep()).filter((x) => x.startsWith('73'))).toEqual([]);
	});
	it('73：順が違う・役割が書いていない・図の札に無いと落ちる', () => {
		const r = prep();
		const s = r.steps[0] as RawLesson['steps'][number];
		r.steps[0] = {
			...s,
			now: (s.now ?? []).slice(1),
			paras: s.paras.map((q) => ({ ...q, h: 'あ' }))
		};
		r.last = () => '<g data-note="1"></g><g data-note="1"></g>';
		expect(base(r).filter((x) => x.startsWith('73')).length).toBe(3);
	});
	it('前の形のまま残すレッスンには当てない', () => {
		expect(base(raw({ id: 'net-005' }))).toEqual([]);
	});
});
