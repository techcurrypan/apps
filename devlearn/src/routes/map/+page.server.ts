// 地図の AI の並びを、組み立てる時に目次から作る（目次の全文はブラウザに送らない）。
import plan from '../../../docs/ai-curriculum.json';
import { lessons } from '#lib/content/lessons.ts';
import { aiMapRows } from '#lib/learn3/ai-map.ts';
import { DONE } from '#lib/learn3/done.ts';

export const load = () => ({
	ai: aiMapRows(
		lessons.filter((l) => l.field === 'ai').map((l) => ({ id: l.id, title: l.title })),
		DONE,
		plan.lessons
	)
});
