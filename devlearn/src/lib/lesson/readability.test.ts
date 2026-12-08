import { describe, expect, it } from 'vitest';
import {
	codeChunks,
	firstPerStep,
	kanjiRatio,
	longSentences,
	numberCount,
	splitSentences
} from './readability.ts';

describe('readability（検査 57〜59 の数え方。mastery-standard.md 9.2）', () => {
	it('文は「。」「！」「？」と改行で分ける。空の文は数えない', () => {
		expect(splitSentences('送る。待つ！\n届いた？')).toEqual(['送る。', '待つ！', '届いた？']);
		expect(splitSentences('  ')).toEqual([]);
	});

	it('50 字を超える文だけを返す（字はコードポイントで数える）', () => {
		const long = 'あ'.repeat(51) + '。';
		expect(longSentences(`短い。${long}`, 50)).toEqual([long]);
		expect(longSentences('𠮷'.repeat(50), 50)).toEqual([]);
	});

	it('漢字の割合は、コード・記号・数・英字を除いた字で割る', () => {
		// 送る（漢字 1・かな 1）。TCP と 10 と「。」は数えない
		expect(kanjiRatio('TCP で 10 送る。')).toBeCloseTo(1 / 3);
		// `` の中はコードなので数えない
		expect(kanjiRatio('`send(fd)` を呼ぶ')).toBeCloseTo(1 / 3);
		expect(kanjiRatio('123 abc')).toBe(0);
	});

	it('数は数字と単位の組で数える（検査 28 と同じ単位）', () => {
		expect(numberCount('10 個送り、200 ms 待つ')).toBe(2);
		expect(numberCount('二つ送る')).toBe(0);
		expect(numberCount('1,460 バイトと 3 回')).toBe(2);
	});

	it('式・コードの塊を見つける（() {} [] => == | ; と、英字と演算の記号の並び）', () => {
		expect(codeChunks('send(fd, buf) を呼ぶ')).toEqual(['send(fd,', 'buf)']);
		expect(codeChunks('cwnd=10 にする')).toEqual(['cwnd=10']);
		expect(codeChunks('a => b')).toEqual(['=>']);
		expect(codeChunks('TCP と ACK は言葉')).toEqual([]);
		expect(codeChunks('送る量が増える（返事が来るたび）')).toEqual([]);
	});

	it('ステップごとの初めて出る言葉を数える（前のステップで出た言葉は数えない）', () => {
		expect(
			firstPerStep([
				['tcp', 'ack'],
				['ack', 'syn', 'fin'],
				['tcp', 'rst']
			])
		).toEqual([['tcp', 'ack'], ['syn', 'fin'], ['rst']]);
	});
});
