// 地図の AI の並び（plan.md 10-AI 完成条件 1）：docs/ai-curriculum.json の「回」の番号の順に、
// 新しい画面のレッスン（done.ts）と、まだ書き直していない旧版を 1 つの一覧にする。
import type { DoneLesson } from './done.ts';

export type PlanRow = { n: number; id: string };
export type AiMapRow = { id: string; title: string; n: number; done: boolean };

/** 目次に無い物の番号（最後に回す） */
const LAST = 9999;

export function aiMapRows(
	old: readonly { id: string; title: string }[],
	done: readonly DoneLesson[],
	plan: readonly PlanRow[]
): AiMapRow[] {
	const no = new Map(plan.map((p) => [p.id, p.n]));
	const made = done.filter((d) => d.id.startsWith('ai-'));
	const has = new Set(made.map((d) => d.id));
	const row = (l: { id: string; title: string }, isNew: boolean): AiMapRow => ({
		id: l.id,
		title: l.title,
		n: no.get(l.id) ?? LAST,
		done: isNew
	});
	return [
		...made.map((d) => row(d, true)),
		...old.filter((l) => !has.has(l.id)).map((l) => row(l, false))
	].sort((a, b) => a.n - b.n);
}
