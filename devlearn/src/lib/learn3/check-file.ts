// 本文の検査をレッスンのファイルへ（learn-standard.md 22.3・plan.md 10-Q 手順 7）。
// 学習画面は試作 learn11 のファイルそのものを動かすので、言葉・本文・指標は src/learn3/lessons/<id>.js の LESSONS の中にある。
// content:check がそのファイルを node:vm で読み（scripts/lib/learn3-vm.ts）、ここで検査 41〜45・47（explanation-standard.md 第 10・11 章）を当てる。
// 検査 46・48（図の物の吹き出し・物の数と重なり）は、組み立てた頁を描いて数で測る試作と比べるテスト Q-1〜Q-7 が受け持つ（22.4）
import { firstPerStep, markTerms, type Term } from '../learn/terms.ts';

/** レッスンのファイルの LESSONS の 1 つ（検査に使う所だけ） */
export type RawLesson = {
	id: string;
	terms: Record<string, { t: string; m: string[]; d: string }>;
	metrics?: { k: string; label: string }[];
	steps: {
		kind: string;
		title: string;
		short?: string;
		/** 言葉をそろえるステップの言葉（言葉の ID） */
		terms?: string[];
		paras: { h: string; at: number }[];
		callout?: [string, string];
		/** 変わったこと（[印, 文]） */
		changes?: [string, string][];
		/** 中身まで（HTML） */
		deep?: string;
		/** いま何が起きているか（[始まる時のミリ秒, 文]。learn-standard.md 23.3） */
		now?: [number, string][];
		/** 図を描く関数（検査 67 は、最初のステップが式の分解 anatomy を描くかを見る） */
		draw?: (t: number) => string;
	}[];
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

	// 44：最初は言葉をそろえるステップ（言葉 10〜16 語・たとえの囲み）
	const s0 = l.steps[0];
	if (!s0 || s0.kind !== 'intro')
		add(44, where(0), "最初のステップを kind: 'intro'（言葉をそろえる）にする");
	else {
		const n = new Set(s0.terms).size;
		if (s0.terms.length < 10 || s0.terms.length > 16)
			add(44, where(0), `言葉が ${s0.terms.length} 語。10〜16 語にする`);
		if (n !== s0.terms.length) add(44, where(0), '言葉が重なっている');
		for (const id of s0.terms) if (!ids.has(id)) add(44, where(0), `言葉「${id}」が一覧に無い`);
		if (!s0.callout || !/たとえ/.test(s0.callout[0]))
			add(44, where(0), 'たとえの囲み（たとえると）を 1 つ置く');
	}

	// 45：問題のステップの言葉は、言葉をそろえるステップで出たか、そのステップで初めて出る
	const s1 = l.steps[1];
	if (s1)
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
