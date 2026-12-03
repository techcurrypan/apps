import { describe, expect, it } from 'vitest';
import { checkLessonFile, normalize, type RawLesson } from './check-file.ts';

const raw = (over: Partial<RawLesson> = {}): RawLesson => ({
	id: 'x-1',
	terms: {
		js: { t: 'JavaScript', m: ['JavaScript'], d: 'Web で動く言語。' },
		arr: { t: '配列', m: ['配列'], d: '値を順番に並べた入れ物。' },
		heap: { t: 'ヒープ', m: ['ヒープ'], d: '物を置く場所。' }
	},
	metrics: [{ k: 'n', label: '配列の数' }],
	steps: [
		{
			kind: 'intro',
			title: '言葉',
			terms: ['js', 'arr', 'heap', 'js', 'arr', 'heap', 'js', 'arr', 'heap', 'js'],
			paras: [{ h: '<b>JavaScript</b> の配列。', at: 0 }],
			callout: ['たとえると', '荷物と名札。']
		},
		{ kind: 'problem', title: '問題', paras: [{ h: '配列はヒープにある。', at: 0 }] }
	],
	...over
});

const run = (r: RawLesson, jargon: string[] = []) => {
	const out: string[] = [];
	checkLessonFile(normalize(r), jargon, (n, w, m) => out.push(`${n} ${w} ${m}`));
	return out;
};

describe('normalize（レッスンのファイルの LESSONS の 1 つを、検査できる形に）', () => {
	it('本文の HTML の印を外し、言葉を ID つきの一覧に', () => {
		const n = normalize(raw());
		expect(n.steps[0]?.texts).toContain('JavaScript の配列。');
		expect(n.terms.map((t) => t.id)).toEqual(['js', 'arr', 'heap']);
	});
});

describe('checkLessonFile（検査 41〜45・47 をレッスンのファイルに）', () => {
	it('手本は落ちない', () => expect(run(raw())).toEqual([]));
	it('41：専門語が言葉の一覧に無い', () => {
		expect(run(raw(), ['GC']).length).toBe(0);
		const r = raw();
		r.steps[1]?.paras.push({ h: 'GC が片付ける。', at: 0 });
		expect(run(r, ['GC']).join()).toContain('41');
	});
	it('42：言葉がどのステップにも出ない', () => {
		const r = raw();
		r.terms.gc = { t: 'GC', m: ['GC'], d: '片付ける係。' };
		expect(run(r).join()).toContain('42');
	});
	it('43：説明が 80 字を超える・自分を使う・まだ出ていない言葉を使う', () => {
		const r = raw();
		r.terms.arr = { t: '配列', m: ['配列'], d: '配列は入れ物。' };
		r.terms.js = { t: 'JavaScript', m: ['JavaScript'], d: 'ヒープを使う言語。' + 'あ'.repeat(80) };
		const o = run(r).join('\n');
		expect(o).toContain('自分自身');
		expect(o).toContain('80 字以内');
	});
	it('44：最初は言葉をそろえるステップで、言葉 10〜16 語・たとえの囲み', () => {
		const r = raw();
		r.steps[0] = { ...(r.steps[0] as RawLesson['steps'][number]), terms: ['js'], callout: undefined };
		const o = run(r).join('\n');
		expect(o).toContain('10〜16 語');
		expect(o).toContain('たとえ');
	});
	it('47：指標の名前に吹き出しの言葉が無い', () => {
		expect(run(raw({ metrics: [{ k: 'n', label: '数' }] })).join()).toContain('47');
	});
});
