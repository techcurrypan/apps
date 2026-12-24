import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessons } from '#lib/content/lessons.ts';
import { DONE } from './done.ts';
import { aiMapRows, type PlanRow } from './ai-map.ts';

const plan = (JSON.parse(readFileSync('docs/ai-curriculum.json', 'utf8')) as { lessons: PlanRow[] })
	.lessons;
const old = lessons.filter((l) => l.field === 'ai').map((l) => ({ id: l.id, title: l.title }));
const rows = aiMapRows(old, DONE, plan);

describe('地図の AI の並び（plan.md 10-AI 完成条件 1）', () => {
	it('「回」の番号の順に並ぶ', () => {
		const ns = rows.map((r) => r.n);
		expect(ns).toEqual([...ns].sort((a, b) => a - b));
		expect(rows[0]?.id).toBe('ai-001');
	});
	it('新しい画面の AI のレッスンは、旧版に同じ id が無くても全て出る', () => {
		const ids = rows.filter((r) => r.done).map((r) => r.id);
		for (const d of DONE.filter((x) => x.id.startsWith('ai-'))) expect(ids).toContain(d.id);
	});
	it('旧版も 1 つも減らさず、同じ id は新しい方だけを 1 回出す', () => {
		const ids = rows.map((r) => r.id);
		for (const l of old) expect(ids).toContain(l.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
	it('新しい画面の題は done.ts の題', () => {
		const made = aiMapRows(
			[{ id: 'ai-b', title: '旧' }],
			[
				{ id: 'ai-b', type: 'other', title: '新 b', steps: 6 },
				{ id: 'ai-a', type: 'other', title: '新 a', steps: 8 },
				{ id: 'net-005', type: 'stack', title: '網' }
			],
			[
				{ n: 1, id: 'ai-a' },
				{ n: 2, id: 'ai-b' }
			]
		);
		expect(made).toEqual([
			{ id: 'ai-a', title: '新 a', n: 1, done: true },
			{ id: 'ai-b', title: '新 b', n: 2, done: true }
		]);
	});
	it('目次に無い id は落とさずに、最後に回す', () => {
		const r = aiMapRows([{ id: 'ai-x', title: 'x' }], [], [{ n: 1, id: 'ai-a' }]);
		expect(r).toEqual([{ id: 'ai-x', title: 'x', n: 9999, done: false }]);
	});
});
