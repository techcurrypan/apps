import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DONE } from './done.ts';

// AI の分野の目次（docs/ai-curriculum.json。D-45）：出題範囲の言葉が 1 つも漏れず、
// 作ったレッスンの中で「説明され、使われている」こと（learn-standard.md B-31・検査 74）を確かめる。

type Lesson = {
	n: number;
	make: number;
	id: string;
	part: number;
	title: string;
	what: string;
	do: string;
	terms: string[];
	extra: string[];
	biz: boolean;
	exam: string[];
	/** 本文での書き方が違う言葉（全てが出てくること） */
	as?: Record<string, string[]>;
};
type Plan = {
	survey: { date: string; topics: Record<string, string[]> };
	syllabus: Record<'G' | 'E', Record<string, string[]>>;
	/** E資格の公式 PDF の言葉（「公式=目次」。同じなら 1 つ）。optional は公式の「出題対象外」 */
	officialE: { part: string; optional: boolean; words: string[] }[];
	lessons: Lesson[];
};

const plan = JSON.parse(readFileSync('docs/ai-curriculum.json', 'utf8')) as Plan;
/** 印（<b> など）だけを除く。コードの比べる記号（t < B(1)）から後ろの本文まで消さない */
const flat = (s: string): string => s.replace(/<\/?[a-zA-Z][^<>]*>/g, '').replace(/\s/g, '');

/** 言葉が文の中にあるか。「A・B」は両方、「A (B)」はどちらかの書き方があればよい */
export function has(text: string, term: string, as?: string[]): boolean {
	const t = flat(text);
	if (as) return as.every((x) => t.includes(flat(x)));
	return term.split('・').every((one) => {
		const m = /^(.*?)[（(](.*?)[）)](.*)$/.exec(one);
		const ways = m ? [`${m[1]}${m[3]}`, m[2] ?? ''] : [one];
		return ways.map(flat).some((w) => w.length > 0 && t.includes(w));
	});
}

describe('AI の分野の目次（docs/ai-curriculum.json）', () => {
	it('回の番号・作る順は 1 から抜けなく、id は重ならない', () => {
		const seq = plan.lessons.map((_, i) => i + 1);
		expect(plan.lessons.map((l) => l.n)).toEqual(seq);
		expect(plan.lessons.map((l) => l.make).sort((a, b) => a - b)).toEqual(seq);
		expect(new Set(plan.lessons.map((l) => l.id)).size).toBe(plan.lessons.length);
	});
	it('G検定・E資格の言葉は、どれも、どこかの回で教える（漏れ 0）', () => {
		const taught = new Set(plan.lessons.flatMap((l) => l.terms));
		const all = Object.values(plan.syllabus).flatMap((s) => Object.values(s).flat());
		expect(all.length).toBeGreaterThanOrEqual(600);
		expect(all.filter((t) => !taught.has(t))).toEqual([]);
	});
	it('E資格の公式 PDF（E2026#2〜 第 1.0 版）の言葉は、どれも、目次のどこかの回にある（10-AI 手順 0）', () => {
		const taught = new Set(plan.lessons.flatMap((l) => [...l.terms, ...l.extra]));
		const all = plan.officialE.flatMap((o) => o.words);
		expect(all.length).toBeGreaterThanOrEqual(280);
		expect(all.filter((w) => !taught.has(w.split('=').pop() ?? ''))).toEqual([]);
		const words = new Set(all.map((w) => w.split('=').pop()));
		const marked = plan.lessons.filter((l) => [...l.terms, ...l.extra].some((t) => words.has(t)));
		expect(marked.filter((l) => !l.exam.includes('E')).map((l) => l.id)).toEqual([]);
	});
	it('いまの AI の調査で要ると決めた言葉も、どれも、どこかの回で教える（D-47・B-33）', () => {
		const taught = new Set(plan.lessons.flatMap((l) => [...l.terms, ...l.extra]));
		const all = Object.values(plan.survey.topics).flat();
		expect(all.length).toBeGreaterThanOrEqual(250);
		expect(all.filter((t) => !taught.has(t))).toEqual([]);
	});
	it('1 回に詰め込まない（教える言葉は 1〜10 個）。最初の結論と、やってみるがある', () => {
		for (const l of plan.lessons) {
			const k = l.terms.length + l.extra.length;
			expect(k >= 1 && k <= 10 ? '' : `${l.id} ${k}`).toBe('');
			expect(l.what.length > 0 && l.do.length > 0).toBe(true);
		}
	});
	it('会社に提案・導入・発表する道に、埋め込み・リランカー・MCP・ハーネス・サブエージェント・FDE・提案書・導入・発表がある', () => {
		const biz = plan.lessons.filter((l) => l.biz).flatMap((l) => l.extra);
		for (const t of [
			'埋め込み',
			'リランカー',
			'MCP',
			'ハーネス',
			'サブエージェント',
			'FDE（Forward Deployed Engineer）',
			'1 枚の要約',
			'受け入れ試験',
			'想定質問'
		])
			expect(biz.includes(t) ? '' : t).toBe('');
	});
	it('地図の題は、目次の題と同じ', () => {
		for (const d of DONE.filter((x) => x.id.startsWith('ai-')))
			expect(plan.lessons.find((l) => l.id === d.id)?.title).toBe(d.title);
	});
});

describe('検査 74・75：作ったレッスンで、言葉が説明され、使われている（B-31・B-32）', () => {
	for (const d of DONE.filter((x) => x.id.startsWith('ai-'))) {
		const l = plan.lessons.find((x) => x.id === d.id);
		const src = readFileSync(`src/learn3/lessons/${d.id}.js`, 'utf8');
		const cut = src.indexOf('const lab = {');
		const terms = src.indexOf('const TERMS = {');
		it(`${d.id}：教える言葉が全て、「見る」の文と、試す・やってみる・思い出すの両方に出る`, () => {
			expect(cut > 0 && terms > cut).toBe(true);
			const all = [...(l?.terms ?? []), ...(l?.extra ?? [])];
			expect(all.filter((t) => !has(src.slice(0, cut), t, l?.as?.[t]))).toEqual([]);
			expect(all.filter((t) => !has(src.slice(cut, terms), t, l?.as?.[t]))).toEqual([]);
		});
		it(`${d.id}：1 分の説明を組み立てる問い（talk）と、聞き手の質問に答える問い（qa）がある`, () => {
			const quiz = src.slice(src.indexOf('const quiz = ['), terms);
			expect(quiz.includes("role: 'talk'")).toBe(true);
			expect(quiz.includes("role: 'qa'")).toBe(true);
		});
	}
});

describe('has（言葉が出ているかの見方）', () => {
	it('空白と印を除いて見る。「・」は全部、かっこはどちらか', () => {
		expect(has('<b>AI効果</b>とは', 'AI 効果')).toBe(true);
		expect(has("t < B(1) ? 0 : 1; '特徴量とは'; (a) => 1", '特徴量')).toBe(true);
		expect(has('SVM は', 'サポートベクターマシン (SVM)')).toBe(true);
		expect(has('適合率だけ', '適合率・再現率')).toBe(false);
	});
});
