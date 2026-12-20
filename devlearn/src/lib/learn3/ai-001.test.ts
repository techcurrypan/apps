import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

type State = { text: string; f: Record<string, boolean> };
type Lesson = {
	steps: { short: string; metrics: Record<string, string> }[];
	lab: { results: (params: { mail: number; extra: number }) => string[][] };
	tr: {
		init: () => State;
		cards: string[];
		run: (cmd: string, s: State) => unknown;
		tasks: { ok: (s: State) => boolean }[];
		metrics: (s: State) => Record<string, string>;
	};
};

const lessons: Lesson[] = [];
runInNewContext(readFileSync('src/learn3/lessons/ai-001.js', 'utf8'), {
	LESSONS: lessons,
	C: {},
	withNow: () => {}
});
const { steps, lab, tr } = lessons[0];

it.each([
	[0, '推論', '0', '2', '配送係'],
	[1, '変更', '2', '0', '予約係'],
	[2, '保留', '2', '2', '人に確認'],
	[3, '誤分類', '2', '4', '配送係'],
	[4, '未知', '0', '0', '人に確認']
] as const)('見本5件の判定 %i と図の一致', (mail, short, r, d, out) => {
	expect(lab.results({ mail, extra: 0 }).map((row) => row[1])).toEqual([r, d, out]);
	if (mail !== 1 && mail !== 4)
		expect(steps.find((step) => step.short === short)?.metrics).toEqual({ r, d, out });
});

it('見本追加で2行が変わる。戻すと元の表を使う', () => {
	const score = (extra: number) => lab.results({ mail: 2, extra }).map((row) => row[1]);
	expect(score(1)).toEqual(['4', '2', '予約係']);
	expect(score(0)).toEqual(['2', '2', '人に確認']);
});
it('演習は実際に誤分類した文の理由を答えるまで完了しない', () => {
	const s = tr.init();
	const run = (i: number) => tr.run(tr.cards[i], s);
	const done = () => tr.tasks.every((t) => t.ok(s));
	[0, 1, 2, 3].forEach(run);
	expect(done()).toBe(false);
	tr.run('届けて。届けて', s);
	expect(tr.metrics(s).d).toBe('2');
	run(4);
	expect(done()).toBe(false);
	run(2);
	run(4);
	expect(done()).toBe(true);
});
