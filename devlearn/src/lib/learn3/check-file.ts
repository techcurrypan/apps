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
	}[];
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
