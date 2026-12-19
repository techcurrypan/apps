import { expect, it } from 'vitest';
import { lessons } from '../content/lessons.ts';

it('AI の全37題は重複なく開け、公平性から運用の見直しに進める', () => {
	const ai = lessons.filter((lesson) => lesson.field === 'ai');
	expect(ai.map((l) => l.id).sort()).toEqual(
		Array.from({ length: 37 }, (_, i) => 'ai-' + String(i + 1).padStart(3, '0'))
	);
	expect(ai.find((l) => l.id === 'ai-035')?.next).toContain('ai-036');
});
