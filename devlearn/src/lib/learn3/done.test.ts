import { describe, expect, it } from 'vitest';
import {
	DONE,
	MOTION_PENDING,
	TRIAL,
	isDone,
	motionChecked,
	mapSamples,
	newScreenPath,
	topSample,
	trialPath
} from './done.ts';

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
	it('トップの見本は新しい画面のレッスン。ネットワークの見本は net-005（learn-standard.md 23.5）', () => {
		expect(isDone(topSample().id)).toBe(true);
		expect(topSample().id).toBe('net-005');
		expect(mapSamples()[0]?.id).toBe('net-005');
		expect(topSample().title.length).toBeGreaterThan(0);
	});
	it('地図の見本は done.ts のレッスンだけ', () => {
		expect(mapSamples().length).toBeGreaterThan(0);
		for (const l of mapSamples()) expect(isDone(l.id)).toBe(true);
	});
});

describe('試し（CI で測るが、公開も見せる物も変えない）', () => {
	it('試しのレッスンは新しい画面の表に無く、/lesson/<id> は古い画面のまま', () => {
		const bad = TRIAL.filter(
			(t) =>
				isDone(t.id) || newScreenPath(`/lesson/${t.id}`) || mapSamples().some((m) => m.id === t.id)
		);
		expect(bad).toEqual([]);
	});
	it('試しの頁は /trial/<id> に置く', () => {
		expect(trialPath('prg-006')).toBe('trial/prg-006.html');
	});
});

describe('検査 64〜67 を当てる物（learn-standard.md 23.6）', () => {
	it('まだ直していない物は新しい画面のレッスンの中だけ。当てる物は残り全て', () => {
		for (const id of MOTION_PENDING) expect([...DONE, ...TRIAL].map((d) => d.id)).toContain(id);
		expect(motionChecked()).toContain('net-005');
		for (const id of MOTION_PENDING) expect(motionChecked()).not.toContain(id);
	});
});
