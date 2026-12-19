import { describe, expect, it } from 'vitest';
import { library, searchLibrary, testLibrary } from './project.ts';

describe('みなと文庫の検索', () => {
	it('本文は採用した資料からそのまま返す。質問を変えても資料を変更しない', () => {
		const before = structuredClone(library);
		const answer = searchLibrary(library, '貸出は何日ですか？', 2);
		expect(answer.source).toBe('B');
		expect(answer.text).toBe(library[1].text);
		expect(answer.ranking[0].hits).toEqual(['貸出', '何日']);
		expect(library).toEqual(before);
	});

	it('候補が同点、空欄、基準未満なら保留する', () => {
		expect(searchLibrary(library, '本', 1).reason).toBe('tie');
		expect(searchLibrary(library, '　 ', 1).reason).toBe('empty');
		expect(searchLibrary(library, '貸出料金は？', 2).reason).toBe('low');
		expect(searchLibrary(library, '新聞', 1).source).toBeNull();
		const blank = library.map((doc) => ({ ...doc, text: ' ' }));
		expect(searchLibrary(blank, '開館時間', 1).reason).toBe('blank');
	});

	it('表記の揺れ、重複、同じ場所に含まれる短い語で水増ししない', () => {
		const item = { ...library[0], words: 'ＡＩ ai AI講座 講座' };
		const result = searchLibrary([item], 'AI講座', 2);
		expect(result.ranking[0].hits).toHaveLength(1);
		expect(result.source).toBeNull();
	});

	it('基準と資料の改善を区別し、本文の改変も検出する', () => {
		expect(testLibrary(library, 1).passed).toBe(3);
		expect(testLibrary(library, 2).passed).toBe(3);
		const revised = structuredClone(library);
		revised[0].words += ' 開く';
		expect(testLibrary(revised, 2).passed).toBe(4);
		revised[0].text = '間違った開館時刻';
		expect(testLibrary(revised, 2).passed).toBe(3);
	});
});
