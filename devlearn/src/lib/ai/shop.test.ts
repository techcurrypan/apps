import { expect, it } from 'vitest';
import { classify, days, draftReply, estimate } from './shop';

it('問い合わせに応じて担当先を選ぶ', () => {
	expect(classify('予約したい')?.desk).toBe('注文係');
	expect(classify('受け取り時間を教えて')?.desk).toBe('店頭係');
	expect(classify('味が濃かった')?.desk).toBe('調理係');
});
it('手がかりが重なるか見つからないときは人が確認する', () => {
	expect(classify('予約の受け取り時間')).toBeUndefined();
	expect(classify('何時から開きますか')).toBeUndefined();
});
it('同じ予約数で天気を変えてみる', () => {
	expect(estimate(days[0].sales, 6)).toEqual({ walkIn: 24, total: 30 });
	expect(estimate(days[1].sales, 6)).toEqual({ walkIn: 16, total: 22 });
});
it('予約分だけを加え、過去の販売記録は変えない', () => {
	expect(estimate(days[0].sales, 30).total).toBe(54);
	expect(estimate(days[0].sales, 0).total).toBe(24);
});
it('下書きの希望数と未確認の約束を見分ける', () => {
	expect(draftReply(3, true)[2]).toContain('12時に3食');
	expect(draftReply(20, false)[1]).toContain('20食');
	expect(draftReply(20, false)[2]).not.toContain('12時');
	expect(draftReply(20, false)[2]).toContain('確認');
});
