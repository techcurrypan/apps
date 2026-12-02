import { describe, expect, it } from 'vitest';
import { DONE, isDone, mapSamples, newScreenPath, topSample } from './done.ts';

describe('新しい画面のレッスン（learn-standard.md 22.5）', () => {
	it('見本 4 本の型は limits.json の型のどれか', () => {
		for (const d of DONE)
			expect(['stack', 'cluster', 'memory', 'chart', 'other']).toContain(d.type);
		expect(isDone('net-101')).toBe(true);
		expect(isDone('no-such')).toBe(false);
	});
	it('新しい画面のレッスンの道だけを、頁ごと読み直す道とする', () => {
		expect(newScreenPath('/lesson/net-101')).toBe(true);
		expect(newScreenPath('/lesson/net-101/')).toBe(true);
		expect(newScreenPath('/lesson/no-such')).toBe(false);
		expect(newScreenPath('/map')).toBe(false);
	});
});

describe('見せる物（learn-standard.md 22.5）', () => {
	it('トップの見本は新しい画面のレッスン', () => {
		expect(isDone(topSample().id)).toBe(true);
		expect(topSample().title.length).toBeGreaterThan(0);
	});
	it('地図の見本は done.ts のレッスンだけ', () => {
		expect(mapSamples().length).toBeGreaterThan(0);
		for (const l of mapSamples()) expect(isDone(l.id)).toBe(true);
	});
});
