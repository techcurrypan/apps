import { describe, expect, it } from 'vitest';
import { lessonFileIds, loadLessonFile } from './learn3-vm.ts';

describe('レッスンのファイルを node:vm で読む（plan.md 10-Q 手順 7・learn-standard.md 22.3）', () => {
	it('src/learn3/lessons の見本 4 本がある', () => {
		expect(lessonFileIds()).toEqual(
			expect.arrayContaining(['net-101', 'k8s-101', 'prg-006', 'sta-019'])
		);
	});
	it('凍結した core.js と ext.js の後に読み、LESSONS の中身（言葉・指標・ステップ）を返す', () => {
		const l = loadLessonFile('prg-006');
		expect(l.id).toBe('prg-006');
		expect(Object.keys(l.terms)).toContain('heap');
		expect(l.metrics?.length).toBe(4);
		expect(l.steps[0]?.kind).toBe('intro');
		expect(l.steps[0]?.terms?.length).toBeGreaterThanOrEqual(10);
		expect(l.steps[1]?.paras[0]?.h).toContain('let a');
	});
	it('ファイルが 1 本のレッスンを入れなければ失敗にする', () => {
		expect(() => loadLessonFile('no-such')).toThrow();
	});
});
