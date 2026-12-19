export const library = [
	{ id: 'A', words: '開館 時間 何時', text: 'みなと文庫は午前九時に開きます。' },
	{ id: 'B', words: '本 貸出 期間 何日', text: '貸出期間は二週間です。' },
	{ id: 'C', words: '本 返却 場所 どこ', text: '返却場所は一階の受付です。' }
];

const normalize = (value: string) => value.normalize('NFKC').toLowerCase().trim();

export function searchLibrary(docs: typeof library, question: string, minimum: number) {
	const query = normalize(question);
	const ranking = docs
		.map(({ id, words, text }) => {
			const terms = [...new Set(normalize(words).split(/\s+/).filter(Boolean))];
			// 長い語から照合し、一度使った範囲を短い語で重ねて数えない。
			let remaining = query;
			const hits = terms
				.sort((a, b) => b.length - a.length)
				.filter((term) => {
					if (!remaining.includes(term)) return false;
					remaining = remaining.replaceAll(term, ' ');
					return true;
				});
			return { id, text, hits };
		})
		.sort((a, b) => b.hits.length - a.hits.length);
	const [best, second] = ranking;
	let reason: 'empty' | 'low' | 'tie' | 'blank' | 'answer';
	if (!query) reason = 'empty';
	else if (!best || best.hits.length < minimum) reason = 'low';
	else if (second?.hits.length === best.hits.length) reason = 'tie';
	else if (!best.text.trim()) reason = 'blank';
	else reason = 'answer';
	return {
		ranking,
		reason,
		source: reason === 'answer' ? best.id : null,
		text: reason === 'answer' ? best.text : null
	};
}

// 編集できる資料とは別に、元の案内に基づく採点用の正答を固定する。
const checks = [
	{ question: '開く時間は？', source: 'A', text: library[0].text },
	{ question: '貸出の期間は？', source: 'B', text: library[1].text },
	{ question: '返却の場所は？', source: 'C', text: library[2].text },
	{ question: '返却が遅れたら料金は？', source: null, text: null }
];

export function testLibrary(docs: typeof library, minimum: number) {
	const rows = checks.map(({ question, source, text }) => {
		const result = searchLibrary(docs, question, minimum);
		return {
			question,
			expected: text,
			actual: result.text,
			ok: result.source === source && result.text === text
		};
	});
	return { rows, passed: rows.filter((row) => row.ok).length };
}
