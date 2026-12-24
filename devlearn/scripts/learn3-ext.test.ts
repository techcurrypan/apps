// src/learn3/ext.js の形の関数を、凍結した core.js と一緒に node:vm で読んで確かめる（learn-standard.md 22.3）
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 頁の DOM の代わり（core.js が読み込みの時に触る物を、何でも受け流す） */
const stub = (): unknown =>
	new Proxy(function () {}, {
		get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : stub()),
		apply: () => stub(),
		set: () => true
	});

type Seq = {
	lanes: (string | [string, string])[];
	msgs: {
		from: string;
		to: string;
		label: string;
		at: number;
		step: number;
		c?: string;
		d?: string;
		lost?: boolean;
		only?: boolean;
	}[];
	marks?: { step: number; at: number; msg: number; still?: boolean }[];
};
type Fns = {
	anatomy: (...a: unknown[]) => string;
	anatomyFit: (...a: unknown[]) => string;
	tw: (s: string, size: number) => number;
	nowAt: (t: number, now: [number, string][]) => [number, string] | null;
	nowLine: (t: number, now: [number, string][], o?: { right?: boolean }) => string;
	withNow: (
		steps: { draw: (t: number) => string; now?: [number, string][] }[],
		o?: { right?: boolean }
	) => void;
	seqDraw: (seq: Seq, step: number, t: number, w: number, h: number) => string;
	S: { cam: number[] };
	speedFrom: (s: string | null) => number;
	analogyBox: (a: { text: string; limit: string } | undefined) => string;
	bridgeBox: (b: { id: string; t?: string; lines: string[] }[] | undefined) => string;
	beatHalt: (t: number, end: number, speed: number, reduced: boolean) => boolean;
	SPEED_UNIT: number;
	SPEEDS: number[];
};

function load(): Fns {
	const ctx: Record<string, unknown> = {
		console,
		document: stub(),
		window: stub(),
		localStorage: stub(),
		matchMedia: stub(),
		location: stub(),
		getComputedStyle: stub(),
		addEventListener() {},
		requestAnimationFrame() {},
		performance: { now: () => 0 }
	};
	vm.createContext(ctx);
	vm.runInContext(
		readFileSync('docs/prototype/learn/learn11-src/core.js', 'utf8') +
			'\n' +
			readFileSync('src/learn3/ext.js', 'utf8') +
			'\n;globalThis.__f = { anatomy, anatomyFit, tw, nowAt, nowLine, withNow, seqDraw, S, speedFrom, beatHalt, SPEED_UNIT, SPEEDS, analogyBox, bridgeBox };',
		ctx
	);
	return ctx.__f as Fns;
}

describe('anatomyFit（式の分解の字の幅を、字の形によらず並べた幅に合わせる）', () => {
	const f = load();
	const parts = [
		['send', '#7fb2ff', '送ってと頼む関数', 'send'],
		['(', null],
		['fd', '#f5b46b', 'どの接続か', 'fd'],
		['平均 ', '#f5b46b', '足して割る', 'mean']
	];
	it('部分の字ごとに、tw で見積もった幅を textLength に入れる（隣どうしが重ならない）', () => {
		const s = f.anatomyFit(500, 74, parts, 1e9, { center: true });
		const lens = [
			...s.matchAll(/class="m" textLength="([\d.]+)" lengthAdjust="spacingAndGlyphs"/g)
		].map((m) => Number(m[1]));
		expect(lens).toEqual([f.tw('send', 30), f.tw('(', 30), f.tw('fd', 30), f.tw('平均 ', 30)]);
	});
	it('textLength のほかは anatomy と同じ絵', () => {
		const a = f.anatomy(500, 74, parts, 1e9, { center: true, size: 34 });
		const b = f.anatomyFit(500, 74, parts, 1e9, { center: true, size: 34 });
		expect(b.replace(/ textLength="[\d.]+" lengthAdjust="spacingAndGlyphs"/g, '')).toBe(a);
	});
});

describe('nowLine（いま何が起きているかの 1 行。learn-standard.md 23.3）', () => {
	const f = load();
	const now: [number, string][] = [
		[0, 'アプリが send() を呼ぶ'],
		[1600, 'データが送信キューに入る']
	];
	it('時刻 t までで一番新しい実況を選ぶ', () => {
		expect(f.nowAt(0, now)?.[1]).toBe('アプリが send() を呼ぶ');
		expect(f.nowAt(1599, now)?.[1]).toBe('アプリが send() を呼ぶ');
		expect(f.nowAt(1600, now)?.[1]).toBe('データが送信キューに入る');
		expect(f.nowAt(-1, now)).toBeNull();
		expect(f.nowAt(0, [])).toBeNull();
	});
	it('「いま：」で始まる 1 行を、図の上の端（今の構図の左上）に 16px で出す', () => {
		f.S.cam = [100, 50, 1000, 600];
		const s = f.nowLine(2000, now);
		expect(s).toContain('いま：データが送信キューに入る');
		expect(s).toMatch(/font-size:16px/);
		const y = Number(/<text [^>]*y="([\d.]+)"/.exec(s)?.[1]);
		expect(y).toBeGreaterThan(50);
		expect(y).toBeLessThan(50 + 50);
		expect(f.nowLine(0, [])).toBe('');
	});
	it('withNow は各ステップの絵の後に実況を足す（now の無いステップはそのまま）', () => {
		const steps: { draw: (t: number) => string; now?: [number, string][] }[] = [
			{ draw: () => '<g id="a"/>', now: now },
			{ draw: () => '<g id="b"/>' }
		];
		f.withNow(steps);
		expect(steps[0]!.draw(0)).toMatch(/^<g id="a"\/>.*いま：アプリが/);
		expect(steps[1]!.draw(0)).toBe('<g id="b"/>');
	});
	it('right を渡すと、今の構図の右上に置く（左上に題を持つ図のため）', () => {
		f.S.cam = [100, 50, 1000, 600];
		const s = f.nowLine(2000, now, { right: true });
		const x = Number(/<rect x="([\d.]+)"/.exec(s)?.[1]);
		const w = Number(/<rect [^>]*width="([\d.]+)"/.exec(s)?.[1]);
		expect(x + w).toBeGreaterThan(100 + 1000 - 30);
		expect(x + w).toBeLessThanOrEqual(100 + 1000);
		const steps: { draw: (t: number) => string; now?: [number, string][] }[] = [
			{ draw: () => '', now: now }
		];
		f.withNow(steps, { right: true });
		const x2 = Number(/<rect x="([\d.]+)"/.exec(steps[0]!.draw(2000))?.[1]);
		expect(x2).toBeCloseTo(x, 3);
	});
});

describe('seqDraw（シーケンス図。learn-standard.md 23.4）', () => {
	const f = load();
	const seq: Seq = {
		lanes: [
			['クライアント', '#3b7ddd'],
			['サーバー', '#7a4cc2']
		],
		msgs: [
			{ from: 'クライアント', to: 'サーバー', label: 'SYN', at: 600, step: 1, c: '#3b7ddd' },
			{ from: 'サーバー', to: 'クライアント', label: 'SYN-ACK', at: 2400, step: 1, c: '#2f9e6b' },
			{ from: 'クライアント', to: 'サーバー', label: 'ACK', at: 600, step: 2, c: '#3b7ddd' }
		]
	};
	const arrows = (s: string) => [...s.matchAll(/data-msg="(\d+)"/g)].map((m) => Number(m[1]));
	it('レーンの縦の線と名前を、レーンの色で描く', () => {
		const s = f.seqDraw(seq, 1, 0, 380, 520);
		expect(s).toContain('クライアント');
		expect(s).toContain('サーバー');
		expect((s.match(/data-lane=/g) ?? []).length).toBe(2);
		expect(s).toContain('#7a4cc2');
	});
	it('まだ起きていない矢印は出さない。前のステップの矢印は薄く残す', () => {
		expect(arrows(f.seqDraw(seq, 1, 0, 380, 520))).toEqual([]);
		expect(arrows(f.seqDraw(seq, 1, 700, 380, 520))).toEqual([0]);
		expect(arrows(f.seqDraw(seq, 1, 3000, 380, 520))).toEqual([0, 1]);
		const s2 = f.seqDraw(seq, 2, 0, 380, 520);
		expect(arrows(s2)).toEqual([0, 1]);
		expect(s2).toMatch(/data-msg="0"[^>]*style="[^"]*opacity:0\.3/);
	});
	it('いまの矢印は図の荷物と同じ色で、時刻とともに伸びる', () => {
		const len = (s: string) => {
			const m = /data-msg="1"[\s\S]*?<path d="M([\d.]+) [\d.]+L([\d.]+) /.exec(s);
			return m ? Math.abs(Number(m[2]) - Number(m[1])) : 0;
		};
		const a = f.seqDraw(seq, 1, 2400 + 300, 380, 520);
		const b = f.seqDraw(seq, 1, 2400 + 1100, 380, 520);
		expect(len(a)).toBeGreaterThan(0);
		expect(len(b)).toBeGreaterThan(len(a));
		expect(a).toMatch(/data-msg="1"[\s\S]*?stroke:#2f9e6b/);
	});
	it('矢印の札は 12px 以上で、指を置くと説明が出る（data-d）', () => {
		const s = f.seqDraw(seq, 2, 3000, 380, 520);
		for (const m of s.matchAll(/font-size:([\d.]+)px/g))
			expect(Number(m[1])).toBeGreaterThanOrEqual(12);
		expect((s.match(/data-d="[^"]+"/g) ?? []).length).toBeGreaterThanOrEqual(3);
	});
	// 4 レーンを狭い幅（1280 × 720 の右 38% ≒ 320px）で描いても、名前の札どうしが触れない
	const four: Seq = {
		lanes: [
			['アプリ', '#3b7ddd'],
			['カーネル', '#2a9d8f'],
			['NIC', '#7a4cc2'],
			['相手', '#888']
		],
		msgs: Array.from({ length: 12 }, (_, i) => ({
			from: 'アプリ',
			to: 'カーネル',
			label: 'M' + i,
			at: 0,
			step: 1
		}))
	};
	it('狭い幅でもレーンの名前の札どうしが 4px 以上離れる', () => {
		const s = f.seqDraw(four, 1, 0, 320, 386);
		const rects = [...s.matchAll(/<rect x="([\d.-]+)" y="10" width="([\d.]+)"/g)].map((m) => [
			Number(m[1]),
			Number(m[1]) + Number(m[2])
		]);
		expect(rects.length).toBe(4);
		for (let i = 1; i < rects.length; i++)
			expect((rects[i]?.[0] ?? 0) - (rects[i - 1]?.[1] ?? 0)).toBeGreaterThanOrEqual(4);
	});
	// 6 レーン（k8s-101）を狭い幅で描くと、名前の字が隣の間より広い → 札を 2 段に互い違いに置く
	const six: Seq = {
		lanes: [
			['kubectl', '#888'],
			['API', '#2a9d8f'],
			['etcd', '#7a4cc2'],
			['controller', '#3b7ddd'],
			['scheduler', '#3b7ddd'],
			['kubelet', '#2f9e6b']
		],
		msgs: [{ from: 'kubectl', to: 'API', label: 'apply', at: 0, step: 1 }]
	};
	const pills = (s: string) =>
		[...s.matchAll(/<rect x="([\d.-]+)" y="(\d+)" width="([\d.]+)"/g)].map((m) => ({
			l: Number(m[1]),
			r: Number(m[1]) + Number(m[3]),
			y: Number(m[2])
		}));
	it('名前の字が隣の間に入らない時は、札を 2 段に互い違いに置き、同じ段の札どうしは 4px 以上離れる', () => {
		const s = f.seqDraw(six, 1, 0, 320, 386);
		const ps = pills(s);
		expect(ps.length).toBe(6);
		expect(new Set(ps.map((p) => p.y)).size).toBe(2);
		const names = ['kubectl', 'API', 'etcd', 'controller', 'scheduler', 'kubelet'];
		ps.forEach((p, i) => expect(p.r - p.l).toBeGreaterThanOrEqual(f.tw(names[i] ?? '', 13) + 8));
		for (let i = 2; i < ps.length; i++)
			expect((ps[i]?.l ?? 0) - (ps[i - 2]?.r ?? 0)).toBeGreaterThanOrEqual(4);
		// 矢印は 2 段目の札より下から
		const y = Number(
			/data-msg="0"[\s\S]*?<path d="M[\d.]+ ([\d.]+)/.exec(f.seqDraw(six, 1, 5000, 320, 386))?.[1]
		);
		expect(y).toBeGreaterThan(Math.max(...ps.map((p) => p.y)) + 26);
	});
	it('名前が間に入る時（4 レーン）は 1 段のまま', () => {
		expect(new Set(pills(f.seqDraw(four, 1, 0, 320, 386)).map((p) => p.y)).size).toBe(1);
	});
	// 判定 J-3（2026-12-07）：前のステップの矢印が上に残り、時の順が逆に見えた・いまの出来事の矢印が目立たない
	const ys = (s: string) =>
		new Map(
			[...s.matchAll(/data-msg="(\d+)"[^>]*>\s*<path d="M[\d.]+ ([\d.]+)/g)].map((m) => [
				Number(m[1]),
				Number(m[2])
			])
		);
	it('矢印は時の順（ステップ、その中の時刻）に上から下へ並ぶ。msgs の並びによらない', () => {
		const mixed: Seq = {
			lanes: seq.lanes,
			msgs: [
				{ from: 'クライアント', to: 'サーバー', label: 'B', at: 1600, step: 2 },
				{ from: 'サーバー', to: 'クライアント', label: 'A', at: 0, step: 1 },
				{ from: 'クライアント', to: 'サーバー', label: 'C', at: 0, step: 2 }
			]
		};
		const y = ys(f.seqDraw(mixed, 2, 5000, 380, 520));
		expect(y.get(1)!).toBeLessThan(y.get(2)!);
		expect(y.get(2)!).toBeLessThan(y.get(0)!);
	});
	it('いまのステップで一番新しい矢印だけを data-cur で強め、同じステップの前の矢印は少し薄い', () => {
		const s = f.seqDraw(seq, 1, 3000, 380, 520);
		expect(s).toMatch(/data-msg="1" data-cur="1"/);
		expect(s).not.toMatch(/data-msg="0" data-cur="1"/);
		expect(s).toMatch(/data-msg="0"[^>]*style="[^"]*opacity:0\.6/);
	});
	it('自分への矢印（from と to が同じ）は、レーンの右へ出て戻る輪で描く', () => {
		const self: Seq = {
			lanes: seq.lanes,
			msgs: [{ from: 'サーバー', to: 'サーバー', label: '受ける', at: 0, step: 1 }]
		};
		const s = f.seqDraw(self, 1, 5000, 380, 520);
		const d = /data-msg="0"[\s\S]*?<path d="([^"]+)"/.exec(s)?.[1] ?? '';
		const xs = [...d.matchAll(/[ML]([\d.]+) /g)].map((m) => Number(m[1]));
		expect(xs.length).toBeGreaterThanOrEqual(4);
		expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20);
		expect(xs[0]).toBeCloseTo(xs[xs.length - 1]!, 1);
	});
	it('marks：いまのステップに矢印が無い時、前のステップの矢印を時刻とともに強める（まとめ・実際には のステップ）', () => {
		const mk: Seq = { ...seq, marks: [{ step: 3, at: 1600, msg: 1 }] };
		expect(f.seqDraw(mk, 3, 1000, 380, 520)).not.toMatch(/data-cur="1"/);
		const s = f.seqDraw(mk, 3, 2000, 380, 520);
		expect(s).toMatch(/data-msg="1" data-cur="1"[^>]*style="[^"]*opacity:1/);
		expect(s).toMatch(/data-msg="0"[^>]*style="[^"]*opacity:0\.3/);
	});
	it('lost：途中で捨てられた矢印は、相手のレーンに届かず途中で × で止まる', () => {
		const ls: Seq = {
			lanes: seq.lanes,
			msgs: [{ from: 'クライアント', to: 'サーバー', label: 'SYN', at: 0, step: 1, lost: true }]
		};
		const s = f.seqDraw(ls, 1, 5000, 380, 520);
		const m = /data-msg="0"[\s\S]*?<path d="M([\d.]+) [\d.]+L([\d.]+) /.exec(s);
		const full = f.seqDraw({ ...ls, msgs: [{ ...ls.msgs[0]!, lost: false }] }, 1, 5000, 380, 520);
		const m2 = /data-msg="0"[\s\S]*?<path d="M([\d.]+) [\d.]+L([\d.]+) /.exec(full);
		const len = Number(m![2]) - Number(m![1]),
			lenFull = Number(m2![2]) - Number(m2![1]);
		expect(len).toBeLessThan(lenFull * 0.7);
		expect(s).toContain('data-lost="1"');
	});
	it('右半分のレーンの自分への矢印は、輪と札を左へ出す（図の右の端からはみ出さない）', () => {
		const s = f.seqDraw(
			{ ...six, msgs: [{ from: 'kubelet', to: 'kubelet', label: '② イメージ', at: 0, step: 1 }] },
			1,
			5000,
			320,
			386
		);
		const m = /data-msg="0"[\s\S]*?<text x="([\d.]+)"[^>]*text-anchor="(\w+)"/.exec(s);
		expect(m?.[2]).toBe('end');
		expect(Number(m?.[1])).toBeLessThan(320 - 24);
	});
	it('矢印が多くて入らない時は、古い矢印から上へ送り、矢印の間は 22px 以上・いまの矢印は見える', () => {
		const many: Seq = {
			lanes: seq.lanes,
			msgs: Array.from({ length: 30 }, (_, i) => ({
				from: 'クライアント',
				to: 'サーバー',
				label: 'M' + i,
				at: 0,
				step: i + 1
			}))
		};
		const s = f.seqDraw(many, 30, 5000, 320, 386);
		const y = ys(s);
		expect(y.has(29)).toBe(true);
		expect(y.has(0)).toBe(false);
		const v = [...y.values()].sort((a, b) => a - b);
		for (let i = 1; i < v.length; i++) expect(v[i]! - v[i - 1]!).toBeGreaterThanOrEqual(21.9);
		expect(Math.max(...v)).toBeLessThanOrEqual(386 - 48);
	});
	it('marks：同じ時刻の marks は全て強め、指した矢印は図の荷物と同じ 1.2 秒で伸び直す（下に薄い矢印を残す）', () => {
		const mk: Seq = {
			...seq,
			marks: [
				{ step: 3, at: 1600, msg: 0 },
				{ step: 3, at: 1600, msg: 1 }
			]
		};
		const s = f.seqDraw(mk, 3, 1600 + 600, 380, 520);
		expect((s.match(/data-cur="1"/g) ?? []).length).toBe(2);
		// 伸びている途中：強めた線は半分ほど。下に薄い全体の線がある
		const cur = /data-msg="0" data-cur="1"[\s\S]*?<\/g>/.exec(s)![0];
		const paths = [...cur.matchAll(/<path d="M([\d.]+) [\d.]+L([\d.]+) /g)].map(
			(m) => Number(m[2]) - Number(m[1])
		);
		expect(paths.length).toBe(2);
		expect(Math.abs(paths[1]!)).toBeLessThan(Math.abs(paths[0]!) * 0.8);
		const done = f.seqDraw(mk, 3, 1600 + 1300, 380, 520);
		const cur2 = /data-msg="0" data-cur="1"[\s\S]*?<\/g>/.exec(done)![0];
		const p2 = [...cur2.matchAll(/<path d="M([\d.]+) [\d.]+L([\d.]+) /g)].map(
			(m) => Number(m[2]) - Number(m[1])
		);
		expect(p2[1]).toBeCloseTo(p2[0]!, 0);
	});
	it('marks：still の印は伸び直さず、その時刻からすぐ強めるだけ（状態の札と同じ時に変わる）', () => {
		const mk: Seq = { ...seq, marks: [{ step: 3, at: 1600, msg: 0, still: true }] };
		const s = f.seqDraw(mk, 3, 1600 + 100, 380, 520);
		const cur = /data-msg="0" data-cur="1"[\s\S]*?<\/g>/.exec(s)![0];
		const paths = [...cur.matchAll(/<path d="M([\d.]+) [\d.]+L([\d.]+) /g)].map(
			(m) => Number(m[2]) - Number(m[1])
		);
		expect(paths.length).toBe(1);
	});
	it('marks：指した矢印が上へ送られて見えない時は、その矢印が見える所まで戻して描く', () => {
		const many: Seq = {
			lanes: seq.lanes,
			msgs: Array.from({ length: 30 }, (_, i) => ({
				from: 'クライアント',
				to: 'サーバー',
				label: 'M' + i,
				at: 0,
				step: i + 1
			})),
			marks: [{ step: 31, at: 0, msg: 2 }]
		};
		const s = f.seqDraw(many, 31, 500, 320, 386);
		expect(s).toMatch(/data-msg="2" data-cur="1"/);
	});
	it('only：そのステップだけの矢印（起きなかったやり取り・後の出来事の先見せ）は、後のステップに残さない', () => {
		const on: Seq = {
			...seq,
			msgs: [{ ...seq.msgs[0]!, only: true, lost: true }, seq.msgs[1]!, seq.msgs[2]!]
		};
		expect(arrows(f.seqDraw(on, 1, 3000, 380, 520))).toContain(0);
		expect(arrows(f.seqDraw(on, 2, 3000, 380, 520))).not.toContain(0);
	});
	it('一番下の矢印は、再生の釦の帯（下の 48px）より上に描く', () => {
		const s = f.seqDraw(four, 1, 5000, 320, 386);
		const ys = [
			...s.matchAll(/data-msg="\d+"[\s\S]*?<path d="M[\d.]+ ([\d.]+)L[\d.]+ ([\d.]+)/g)
		].map((m) => Math.max(Number(m[1]), Number(m[2])));
		expect(ys.length).toBe(12);
		expect(Math.max(...ys)).toBeLessThanOrEqual(386 - 48);
	});
});

describe('速さ（learn-standard.md 23.1・U-49・U-68）', () => {
	const f = load();
	it('釦の 1× は core.js の速さの 0.5 倍（D-40）', () => {
		expect(f.SPEED_UNIT).toBe(0.5);
	});
	it('残した速さが無ければ 1×。釦に無い数も 1×', () => {
		expect(f.speedFrom(null)).toBe(1);
		expect(f.speedFrom('abc')).toBe(1);
		expect(f.speedFrom('4')).toBe(1);
	});
	it('残した 0.25・0.5・1・2・3・5 はそのまま（5 倍まで。U-52）', () => {
		expect(f.SPEEDS.join()).toBe('0.25,0.5,1,2,3,5');
		for (const v of f.SPEEDS) expect(f.speedFrom(String(v))).toBe(v);
	});
	it('host.js は、釦の数に SPEED_UNIT を掛けて core.js の速さにし、前の鍵を読まない', () => {
		const host = readFileSync('src/learn3/host.js', 'utf8');
		expect(host.includes('X0.S.speed = shown * SPEED_UNIT')).toBe(true);
		expect(host.includes("const SPEED_KEY = 'devlearn.speed2'")).toBe(true);
		// 「動きを減らす」設定の端末で 6 倍速になるのを打ち消す
		expect(host.includes("X0.S.mode === 'watch' && reduced.matches ? rate / 6 : rate")).toBe(true);
	});
});

describe('analogyBox・bridgeBox（たとえと前提の橋。explanation-standard.md 13.2・13.3）', () => {
	const f = load();
	it('たとえは囲みに text と「本物と違う所」の limit を並べる。無ければ空', () => {
		const h = f.analogyBox({ text: '電話の「もしもし」。', limit: '番号も運ぶ。' });
		expect(h).toMatch(/class="callout dl-analogy"/);
		expect(h).toContain('電話の「もしもし」。');
		expect(h).toContain('本物と違う所');
		expect(h).toContain('番号も運ぶ。');
		expect(f.analogyBox(undefined)).toBe('');
	});
	it('前提の橋は、前提のレッスンを開く行（ロックしない）と要点を並べる。字は逃がす', () => {
		const h = f.bridgeBox([{ id: 'net-003', t: '経路を選ぶ', lines: ['届く道を見た。', '<b>'] }]);
		expect(h).toMatch(/class="dl-bridge"/);
		expect(h).toContain('href="/lesson/net-003"');
		expect(h).toContain('経路を選ぶ');
		expect(h).toContain('届く道を見た。');
		expect(h).toContain('&lt;b&gt;');
		expect(f.bridgeBox([])).toBe('');
		expect(f.bridgeBox(undefined)).toBe('');
	});
});

describe('beatHalt（1 つ動いたら止まる。遅い端末でも、止まる所を飛び越さない。B-13・U-66）', () => {
	const f = load();
	const core = readFileSync('docs/prototype/learn/learn11-src/core.js', 'utf8');
	// core.js が 1 こまで進める時刻の上限（ミリ秒）。「動きを減らす」設定では 6 倍で進む
	const cap = Number(/last \? Math\.min\((\d+), now - last\)/.exec(core)?.[1]);
	it('こまの間が 16〜500 ミリ秒のどれでも、動きの終わりの前で必ず止まる', () => {
		expect(cap).toBe(60);
		const start = 900,
			next = 2700;
		for (const gap of [16, 33, 41, 50, 60, 120, 500])
			for (const shown of f.SPEEDS)
				for (const reduced of [false, true]) {
					// host.js は「動きを減らす」時に S.speed を 6 で割って返し、core.js が 6 倍で進める
					const speed = (shown * f.SPEED_UNIT) / (reduced ? 6 : 1);
					for (let first = 0; first < 60; first += 7) {
						let t = start + first;
						while (!f.beatHalt(t, next - 1, speed, reduced)) {
							t += Math.min(cap, gap) * speed * (reduced ? 6 : 1);
							expect(t).toBeLessThan(next);
						}
					}
				}
	});
	it('早く止めすぎない（終わりまで 1 こま分より多く残っていれば動かす）', () => {
		expect(f.beatHalt(2600, 2699, 0.5, false)).toBe(false);
	});
	it('host.js はこの関数で止める', () => {
		expect(readFileSync('src/learn3/host.js', 'utf8')).toContain('beatHalt(X.S.t, beatEnd(s, i)');
	});
});

describe('思い出すの結果の画面（1 枚の頁にレッスンは 1 本なので、次は地図で選ぶ）', () => {
	it('host.js は、同じ回を指す「次のレッスン」の釦を、地図へ行く釦に替える', () => {
		const host = readFileSync('src/learn3/host.js', 'utf8');
		expect(host).toContain('X.LESSONS.length === 1');
		expect(host).toContain("location.href = '/map'");
	});
});
