// 本文の検査をレッスンのファイルへ（learn-standard.md 22.3・plan.md 10-Q 手順 7）。
// 学習画面は試作 learn11 のファイルそのものを動かすので、言葉・本文・指標は src/learn3/lessons/<id>.js の LESSONS の中にある。
// content:check がそのファイルを node:vm で読み（scripts/lib/learn3-vm.ts）、ここで検査 41〜45・47（explanation-standard.md 第 10・11 章）を当てる。
// 検査 46・48（図の物の吹き出し・物の数と重なり）は、組み立てた頁を描いて数で測る試作と比べるテスト Q-1〜Q-7 が受け持つ（22.4）
import { firstPerStep, markTerms, type Term } from '../learn/terms.ts';
import { INTRO_PENDING } from './done.ts';
import { codeChunks, kanjiRatio, longSentences, numberCount } from '../lesson/readability.ts';

/** レッスンのファイルの LESSONS の 1 つ（検査に使う所だけ） */
export type RawLesson = {
	id: string;
	terms: Record<string, { t: string; m: string[]; d: string }>;
	metrics?: { k: string; label: string }[];
	steps: {
		kind: string;
		title: string;
		short?: string;
		/** このステップで伝えること 1 つ（検査 69） */
		aim?: string;
		/** 物の置き場所（物の ID → [x, y, 縮尺]。検査 70 は物の数を数える） */
		layout?: Record<string, number[]>;
		/** 言葉をそろえるステップの言葉（言葉の ID） */
		terms?: string[];
		paras: { h: string; at: number }[];
		callout?: [string, string];
		/** 変わったこと（[印, 文]） */
		changes?: [string, string][];
		/** 中身まで（HTML） */
		deep?: string;
		/** いま何が起きているか（[始まる時のミリ秒, 文]。learn-standard.md 23.3） */
		now?: [number, string, string?][];
		/** 図を描く関数（検査 67 は、最初のステップが式の分解 anatomy を描くかを見る） */
		draw?: (t: number) => string;
		/** たとえ（検査 61。explanation-standard.md 13.2）：text 1〜2 文・80 字以内、limit 本物と違う所 1 文・60 字以内 */
		analogy?: { text: string; limit: string };
	}[];
	/** レッスンの最後のまとめ：[言葉, 1 文]（検査 72。D-39） */
	matome?: [string, string][];
	/** 1 つ動くたびに止まる（検査 71。host.js。D-38） */
	beat?: boolean;
	/** ステップ i の最後の場面の絵（SVG の文字列）。learn3-vm.ts が付ける（検査 70） */
	last?: (i: number) => string;
	/** 前提の橋（検査 62。13.3）：推奨前提のレッスンごとに、ここで使う要点 1〜3 行 */
	bridge?: { id: string; t?: string; lines: string[] }[];
	/** シーケンス図（23.4） */
	seq?: {
		lanes: (string | [string, string])[];
		msgs: { from: string; to: string; label: string; at: number; step: number }[];
		/** いまのステップに矢印が無い時、前の矢印を時刻 at から強める印（ext.js の seqDraw） */
		marks?: { step: number; at: number; msg: number }[];
	};
};

export type FileStep = {
	kind: string;
	texts: string[];
	terms: string[];
	callout?: [string, string];
};
export type FileLesson = { id: string; terms: Term[]; metrics: string[]; steps: FileStep[] };
export type AddFile = (check: number, where: string, msg: string) => void;

/** HTML の印を外して、本文の字だけにする */
const plain = (h: string) =>
	h
		.replace(/<[^>]*>/g, '')
		.replace(/&gt;/g, '>')
		.replace(/&lt;/g, '<')
		.replace(/&amp;/g, '&');

export function normalize(r: RawLesson): FileLesson {
	return {
		id: r.id,
		terms: Object.entries(r.terms).map(([id, x]) => ({
			id,
			t: x.t,
			m: x.m,
			d: x.d,
			field: '',
			first: r.id
		})),
		metrics: (r.metrics ?? []).map((m) => m.label),
		steps: r.steps.map((s) => ({
			kind: s.kind,
			texts: [
				s.title,
				...s.paras.map((p) => plain(p.h)),
				...(s.callout ? [plain(s.callout[1])] : []),
				...(s.changes ?? []).map((c) => plain(c[1])),
				...(s.deep ? [plain(s.deep)] : [])
			],
			terms: s.terms ?? [],
			callout: s.callout
		}))
	};
}

const WORD = /[A-Za-z0-9_]/;
/** 専門語が文に出るか（英字は単語の途中では数えない） */
function hasWord(text: string, w: string): boolean {
	for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) {
		const a = i > 0 && WORD.test(w[0] ?? '') && WORD.test(text[i - 1] ?? '');
		const j = i + w.length;
		const b = j < text.length && WORD.test(w[w.length - 1] ?? '') && WORD.test(text[j] ?? '');
		if (!a && !b) return true;
	}
	return false;
}
const sentences = (d: string) => d.split(/(?<=[。！？])/).filter((x) => x.trim());

export function checkLessonFile(l: FileLesson, jargon: readonly string[], add: AddFile): void {
	const where = (i: number) => `${l.id} ステップ ${i + 1}`;
	const ids = new Set(l.terms.map((t) => t.id));
	const texts = l.steps.map((s) => s.texts);

	// 41：専門語の辞書の言葉が、このレッスンの言葉で説明されている（本文・題・囲み・指標の名前）
	const covered = (w: string) => l.terms.some((t) => t.m.some((m) => m === w || m.includes(w)));
	texts.forEach((tx, i) => {
		for (const w of jargon)
			if (tx.some((x) => hasWord(x, w)) && !covered(w))
				add(41, where(i), `専門語「${w}」が言葉の一覧に無い`);
	});
	for (const w of jargon)
		if (l.metrics.some((x) => hasWord(x, w)) && !covered(w))
			add(41, `${l.id} 指標`, `専門語「${w}」が言葉の一覧に無い`);

	// 42：一覧の言葉は、どこかのステップに出る。本文の書き方（m）を持たない言葉は図の物の吹き出しだけに使う言葉で、
	// 図に出ることと吹き出しは試作と比べる Q-7 が確かめる（learn-standard.md 22.4）ので、ここでは数えない
	const firsts = firstPerStep(texts, l.terms);
	const firstAt = new Map<string, number>();
	firsts.forEach((xs, i) => xs.forEach((id) => firstAt.set(id, i)));
	const inIntro = new Set(l.steps[0]?.terms ?? []);
	for (const t of l.terms)
		if (t.m.length > 0 && !firstAt.has(t.id) && !inIntro.has(t.id))
			add(42, `${l.id} 言葉「${t.id}」`, 'どのステップにも出ない');

	// 43：説明は 1〜2 文・80 字以内。自分を使わない。それより後で初めて出る言葉を使わない
	for (const t of l.terms) {
		const n = sentences(t.d).length;
		if (t.d.length > 80 || n < 1 || n > 2)
			add(
				43,
				`${l.id} 言葉「${t.id}」`,
				`説明が ${t.d.length} 字・${n} 文。80 字以内・1〜2 文にする`
			);
		if (t.m.some((m) => hasWord(t.d, m)))
			add(43, `${l.id} 言葉「${t.id}」`, '説明に自分自身を使っている');
		const at = inIntro.has(t.id) ? 0 : (firstAt.get(t.id) ?? Infinity);
		for (const p of markTerms(t.d, l.terms)) {
			if (!p.term || p.term === t.id) continue;
			const pAt = inIntro.has(p.term) ? 0 : (firstAt.get(p.term) ?? Infinity);
			if (pAt > at)
				add(43, `${l.id} 言葉「${t.id}」`, `説明に、まだ出ていない言葉「${p.text}」を使っている`);
		}
	}

	// 44（D-33・U-47 で改めた）：最初のステップ（kind: 'intro'）は「〜とは何か」の説明から始める。
	// 言葉の一覧を最初に並べない（terms を書かない。言葉は本文に初めて出た所で、その場の説明が出る）。
	// INTRO_PENDING（done.ts）のレッスンは、まだ前の形（言葉をそろえるステップ）なので「とは」と一覧の検査を当てない
	const s0 = l.steps[0];
	if (!s0 || s0.kind !== 'intro')
		add(44, where(0), "最初のステップを kind: 'intro'（「〜とは何か」の説明）にする");
	else {
		for (const id of s0.terms) if (!ids.has(id)) add(44, where(0), `言葉「${id}」が一覧に無い`);
		if (!INTRO_PENDING.includes(l.id)) {
			const first = s0.texts[1] ?? ''; // texts[0] は題、[1] が最初の段落
			if (!/とは/.test(first))
				add(44, where(0), '最初の段落を「〜とは」で始め、何なのかを先に言う（U-47）');
			if (s0.terms.length > 0)
				add(44, where(0), `言葉の一覧（terms）を最初に並べない（${s0.terms.length} 語ある。U-47）`);
		}
	}

	// 45：問題のステップの言葉は、言葉をそろえるステップで出たか、そのステップで初めて出る。
	// D-33 の形（言葉の一覧を並べず、初めて出た所で説明する）では、最初のステップの本文に出た言葉はそこで説明済みなので、
	// 前の形のレッスン（INTRO_PENDING）だけに当てる
	const s1 = l.steps[1];
	if (s1 && INTRO_PENDING.includes(l.id))
		for (const tx of s1.texts)
			for (const p of markTerms(tx, l.terms))
				if (p.term && !inIntro.has(p.term) && (firstAt.get(p.term) ?? 0) < 1)
					add(
						45,
						where(1),
						`言葉「${p.term}」が言葉をそろえるステップにも、このステップの初出にも無い`
					);

	// 47：指標の名前に吹き出し（名前の中の言葉の説明が吹き出しになる）
	for (const m of l.metrics)
		if (!markTerms(m, l.terms).some((p) => p.term))
			add(47, `${l.id} 指標`, `指標「${m}」に吹き出しの言葉が無い`);
}

/** 言語・形の名前（検査 67）。式の分解が何の形かを言う言葉 */
const FORM_NAMES = [
	'C 言語',
	'JavaScript',
	'TypeScript',
	'Python',
	'Go 言語',
	'Rust',
	'Java',
	'シェル',
	'YAML',
	'SQL',
	'数式',
	'コマンド'
];
/** 理由を言う書き方（検査 67） */
const REASON = /ため|ので|から|理由|なぜ/;

/** 検査 64〜67（learn-standard.md 23.6。新しい画面のレッスンのファイルに当てる） */
export function checkMotion(r: RawLesson, add: AddFile): void {
	const where = (i: number) => `${r.id} ステップ ${i + 1}`;
	r.steps.forEach((s, i) => {
		if (s.kind === 'intro') return;
		const now = s.now ?? [];
		// 64：now が 1 つ以上・各 30 字以内・時刻が増えていく
		if (now.length === 0) {
			add(64, where(i), 'now（いま何が起きているか）が無い');
			return;
		}
		now.forEach(([, tx]) => {
			if ([...tx].length > 30)
				add(64, where(i), `now「${tx}」が ${[...tx].length} 字。30 字以内にする`);
		});
		for (let j = 1; j < now.length; j++) {
			const a = now[j - 1]?.[0] ?? 0;
			const b = now[j]?.[0] ?? 0;
			if (b <= a) add(64, where(i), `now の時刻が増えていない（${a} → ${b}）`);
			// 65：1 つの動き 1.2 秒 ＋ 間 0.4 秒
			else if (b - a < 1600)
				add(65, where(i), `now の時刻の間が ${b - a} ミリ秒。1,600 以上にする`);
		}
	});
	// 66：ネットワークの分野のレッスンに seq
	if (r.id.startsWith('net-')) {
		if (!r.seq) add(66, `${r.id} seq`, 'ネットワークの分野のレッスンにシーケンス図（seq）が無い');
		else {
			const lanes = r.seq.lanes.map((x) => (Array.isArray(x) ? x[0] : x));
			r.seq.msgs.forEach((m, k) => {
				const w = `${r.id} seq の矢印 ${k + 1}「${m.label}」`;
				if (!lanes.includes(m.from) || !lanes.includes(m.to))
					add(66, w, `from・to（${m.from} → ${m.to}）が lanes に無い`);
				if ([...m.label].length > 12)
					add(66, w, `label が ${[...m.label].length} 字。12 字以内にする`);
				const st = r.steps[m.step];
				if (!st || !(st.now ?? []).some((n) => n[0] === m.at))
					add(66, w, `at ${m.at} がステップ ${m.step + 1} の now の時刻に無い`);
			});
			(r.seq.marks ?? []).forEach((k, j) => {
				const w = `${r.id} seq の印 ${j + 1}`;
				if (!r.seq?.msgs[k.msg]) add(66, w, `msg ${k.msg} の矢印が msgs に無い`);
				const st = r.steps[k.step];
				if (!st || !(st.now ?? []).some((n) => n[0] === k.at))
					add(66, w, `at ${k.at} がステップ ${k.step + 1} の now の時刻に無い`);
			});
		}
	}
	// 67：最初のステップで式の分解を見せるなら、言語の名前とこの分野で見る理由
	const s0 = r.steps[0];
	if (s0?.draw && /anatomy/.test(s0.draw.toString())) {
		const paras = s0.paras.map((p) => plain(p.h));
		const ok = paras.some((t) => FORM_NAMES.some((n) => t.includes(n)) && REASON.test(t));
		if (!ok)
			add(
				67,
				where(0),
				`式の分解を見せる。何の言語（形）か（${FORM_NAMES.join('・')} など）と、この分野で見る理由を 1 文で書く`
			);
	}
}

/** 検査 57〜62 の材料（content-report が、推奨前提と前提のレッスンの言葉を渡す） */
export type PlainOptions = {
	/** 専門語の辞書（検査 41 と同じ） */
	jargon: readonly string[];
	/** 推奨前提のレッスンの ID */
	prereq: readonly string[];
	/** 前提のレッスンで説明済みの言葉（本文の書き方） */
	prereqTerms: readonly string[];
	/** レッスンの ID が実在するか */
	known: (id: string) => boolean;
};

/** 「はじめて」の字（本文・囲み）。<code> は `` で囲んで残す（検査 59 が数える） */
const plainKeepCode = (h: string) => plain(h.replace(/<code>([^<]*)<\/code>/g, '`$1`'));

/** 検査 57〜62（explanation-standard.md 第 13 章・D-26）。学習画面のレッスンのファイルでは、
 * 本文 paras と囲み・たとえが詳しさ「はじめて」、deep が「中身まで」（試作 learn11 の core.js の形。decisions.md 2026-12-08） */
export function checkPlain(r: RawLesson, o: PlainOptions, add: AddFile): void {
	const where = (i: number) => `${r.id} ステップ ${i + 1}`;
	const terms = normalize(r).terms;
	const begin = r.steps.map((s) => [
		...s.paras.map((p) => plainKeepCode(p.h)),
		...(s.callout ? [plainKeepCode(s.callout[1])] : []),
		...(s.analogy ? [s.analogy.text, s.analogy.limit] : [])
	]);
	const intro = new Set(r.steps[0]?.kind === 'intro' ? (r.steps[0].terms ?? []) : []);
	const firsts = firstPerStep(
		begin.map((tx, i) => [r.steps[i]?.title ?? '', ...tx]),
		terms
	);
	const firstAt = new Map<string, number>();
	firsts.forEach((xs, i) => xs.forEach((id) => firstAt.set(id, i)));
	for (const id of intro) firstAt.set(id, 0);
	r.steps.forEach((s, i) => {
		const tx = begin[i] ?? [];
		const all = tx.join('\n');
		const noCode = all.replace(/`[^`]*`/g, '');
		// 57：初めて出る言葉が 3 つまで（言葉をそろえるステップは除く）
		if (s.kind !== 'intro') {
			const n = (firsts[i] ?? []).filter((id) => !intro.has(id));
			if (n.length > 3)
				add(57, where(i), `初めて出る言葉が ${n.length} 個（${n.join('・')}）。3 つまでにする`);
		}
		// 58：1 文 50 字・漢字 40%（中身までは 50%）
		for (const x of tx)
			for (const l of longSentences(x, 50))
				add(58, where(i), `「${l.slice(0, 20)}…」が ${[...l].length} 字。50 字以内にする`);
		const kr = kanjiRatio(all);
		if (kr > 0.4) add(58, where(i), `漢字の割合が ${Math.round(kr * 100)}%。40% 以下にする`);
		if (s.deep) {
			const dr = kanjiRatio(plainKeepCode(s.deep));
			if (dr > 0.5)
				add(58, where(i), `中身までの漢字の割合が ${Math.round(dr * 100)}%。50% 以下にする`);
		}
		// 図の実況（now）も「はじめて」の層（13.1）。画面では実況の言葉に説明が出ないので、言葉は本文・題で先に出す
		const nowTx = (s.now ?? []).map((e) => e[1]);
		// 59：数は 1 つまで（実況の数も入れる）。式・コードは 0
		const nums = numberCount([noCode, ...nowTx].join('\n'));
		if (nums > 1) add(59, where(i), `数が ${nums} 個。1 つまでにして、残りは中身までへ`);
		// 言葉の一覧にある名前（SYN-ACK・FIN-WAIT-1 など）と、英数字を - でつないだ名前（web-a・node-2 など。初めの塊は 2 字以上）は
		// 式ではないので、式の数え方から外す（括弧や = を含む名前は外さない）
		const masked = terms
			.flatMap((t) => t.m)
			.filter((m) => !/[()[\]{};|=]/.test(m))
			.sort((a, b) => b.length - a.length)
			.reduce((x, m) => x.split(m).join('語'), noCode)
			.replace(/\b[A-Za-z][A-Za-z0-9]+(?:-[A-Za-z0-9]+)+\b/g, '語');
		const code = [...(all.match(/`[^`]*`/g) ?? []), ...codeChunks(masked)];
		if (code.length) add(59, where(i), `式・コード（${code.slice(0, 3).join('・')}）を中身までへ`);
		// 60：専門語は、前提のレッスンの言葉か、このステップまでに出た言葉
		for (const w of o.jargon) {
			if (!tx.some((x) => hasWord(x, w)) || o.prereqTerms.includes(w)) continue;
			const t = terms.find((t) => t.m.some((m) => m === w || m.includes(w)));
			if (!t || (firstAt.get(t.id) ?? Infinity) > i)
				add(60, where(i), `専門語「${w}」が、前提のレッスンにも、このステップまでにも無い`);
		}
		// 60（実況）：実況に出る言葉の一覧の言葉は、このステップまでに本文・題で出た物
		// 長い名前から当てて消す（SYN-ACK の中の ACK を ACK と数えない）
		const nowHit = new Set<string>();
		const pats = terms
			.flatMap((t) => t.m.map((m) => [m, t.id] as const))
			.sort((a, b) => b[0].length - a[0].length);
		for (let x of nowTx)
			for (const [m, id] of pats)
				if (m && x.includes(m)) {
					nowHit.add(id);
					x = x.split(m).join('\u0000');
				}
		for (const t of terms) {
			if (!nowHit.has(t.id)) continue;
			if ((firstAt.get(t.id) ?? Infinity) > i)
				add(
					60,
					where(i),
					`実況の言葉「${t.t}」が、このステップまでの本文・題に無い（実況には説明が出ない）`
				);
		}
		// 61：問題と仕組みのステップに、たとえ
		if (s.kind === 'problem' || s.kind === 'mech') {
			const a = s.analogy;
			if (!a) add(61, where(i), 'たとえ（analogy：text と limit）が無い');
			else {
				const n = sentences(a.text).length;
				if ([...a.text].length > 80 || n < 1 || n > 2)
					add(61, where(i), 'たとえの text は 1〜2 文・80 字以内にする');
				if (!a.limit || [...a.limit].length > 60 || sentences(a.limit).length !== 1)
					add(61, where(i), 'たとえの限界 limit は 1 文・60 字以内にする');
			}
		}
	});
	// 62：推奨前提ごとに、前提の橋
	const bridge = r.bridge ?? [];
	for (const id of o.prereq)
		if (!bridge.some((b) => b.id === id)) add(62, `${r.id} 前提の橋`, `推奨前提 ${id} の橋が無い`);
	for (const b of bridge) {
		if (!o.known(b.id)) add(62, `${r.id} 前提の橋`, `${b.id} というレッスンが無い`);
		if (b.lines.length < 1 || b.lines.length > 3)
			add(62, `${r.id} 前提の橋 ${b.id}`, `要点が ${b.lines.length} 行。1〜3 行にする`);
		for (const l of b.lines)
			if ([...l].length > 40)
				add(
					62,
					`${r.id} 前提の橋 ${b.id}`,
					`「${l.slice(0, 15)}…」が ${[...l].length} 字。40 字以内にする`
				);
	}
}

/** 最低線の見本 learn13（D-37・U-64。learn-standard.md 第 26 章）の数の線 */
export const BASE = {
	aimMax: 50,
	shortMax: 8,
	objs: [2, 4],
	notesMin: 2,
	nowMin: 3,
	sayMax: 70
} as const;

/** 検査 69（伝えること 1 つ）・70（図の中の説明）・71（1 つ動くたびに止まり、右は短い文だけ）・72（最後のまとめ）・73（PREP の順）：前の形のまま残すレッスン（INTRO_PENDING）には当てない */
const PREP = ['結論', '理由', '具体例', '結論'];
/** 「結論：…」の並びから、続く同じ役割を 1 つにまとめる。役割の無い文は「？」 */
const prepOrder = (lines: string[]): string =>
	lines
		.map((x) => /^(結論|理由|具体例)：/.exec(x.replace(/<[^>]*>/g, ''))?.[1] ?? '？')
		.filter((x, i, a) => x !== a[i - 1])
		.join('→');

export function checkBase(r: RawLesson, add: AddFile): void {
	if (INTRO_PENDING.includes(r.id)) return;
	const m = r.matome ?? [];
	if (r.steps[r.steps.length - 1]?.kind !== 'sum')
		add(72, r.id, "最後のステップを、まとめ（kind: 'sum'）にする（D-39・U-67）");
	if (m.length < 3 || m.length > 6 || m.some(([a, b]) => !a || !b || [...b].length > 50))
		add(72, r.id, `matome を 3〜6 個、1 つ 50 字以内で書く（今 ${m.length} 個）`);
	if (!r.beat) add(71, r.id, 'beat: true にする（1 つ動くたびに止まる。D-38・U-66）');
	r.steps.forEach((s, i) => {
		const w = `${r.id} ステップ ${i + 1}`;
		(s.now ?? []).forEach(([, line, say], j) => {
			const n = [...(say ?? '')].length;
			if (n < 1 || n > BASE.sayMax)
				add(
					71,
					`${w} 動き ${j + 1}`,
					`「${line}」の短い文を 1〜${BASE.sayMax} 字にする（今 ${n} 字）`
				);
			if ((say ?? '').split('。').length - 1 > 3)
				add(71, `${w} 動き ${j + 1}`, '短い文は 3 文までにする');
		});
		// PREP：結論 → 理由 → 具体例 → 結論（B-28・D-41）。まとめのステップには当てない
		if (s.kind !== 'sum') {
			const want = PREP.join('→');
			const now = prepOrder((s.now ?? []).map(([, line]) => line));
			if (now !== want) add(73, w, `動き（now）を「${want}」の順にする（今「${now}」）`);
			const para = prepOrder((s.paras ?? []).map((q) => q.h));
			if (para !== want)
				add(73, w, `くわしく読む（paras）を「${want}」の順にする（今「${para}」）`);
			const fig = r.last?.(i) ?? '';
			const lack = PREP.slice(0, 3).filter((x) => !fig.includes(`${x}\u3000`));
			if (lack.length) add(73, w, `図の札の題に「${lack.join('・')}」を書く`);
		}
		const aim = [...(s.aim ?? '')].length;
		if (aim < 1 || aim > BASE.aimMax)
			add(69, w, `aim（伝えること 1 文・${BASE.aimMax} 字以内）を書く（今 ${aim} 字）`);
		const short = [...(s.short ?? '').replace(/ /g, '')].length;
		if (short < 1 || short > BASE.shortMax)
			add(69, w, `帯の題を中身の説明 ${BASE.shortMax} 字以内にする（今 ${short} 字）`);
		if (!s.callout) add(69, w, '右の欄の囲み（callout）を 1 つ置く');
		const objs = Object.keys(s.layout ?? {}).length;
		if (objs < BASE.objs[0] || objs > BASE.objs[1])
			add(70, w, `図の物を ${BASE.objs[0]}〜${BASE.objs[1]} 個にする（今 ${objs} 個）`);
		if ((s.now ?? []).length < BASE.nowMin)
			add(70, w, `動きを順に ${BASE.nowMin} つ以上に分ける（now。今 ${(s.now ?? []).length}）`);
		const notes = (r.last?.(i) ?? '').split('data-note="1"').length - 1;
		if (notes < BASE.notesMin)
			add(70, w, `図の中の説明の札（note）を ${BASE.notesMin} 枚以上置く（今 ${notes} 枚。U-63）`);
	});
}
