// 初回の模擬実験。判断の根拠を学習者が追えるようにする。
const rules = [
	{ word: '予約', desk: '注文係' },
	{ word: '受け取り時間', desk: '店頭係' },
	{ word: '味', desk: '調理係' }
];

export function classify(body: string) {
	const matches = rules.filter((rule) => body.includes(rule.word));
	return matches.length === 1 ? matches[0] : undefined;
}

export const days = [
	{ weather: '晴れ', sales: [22, 24, 26] },
	{ weather: '雨', sales: [14, 16, 18] }
];

export function estimate(sales: number[], booked: number) {
	const walkIn = sales.reduce((sum, count) => sum + count, 0) / sales.length;
	return { walkIn, total: walkIn + booked };
}

export function draftReply(requested: number, promise: boolean) {
	return [
		'お問い合わせありがとうございます。',
		'明日のお昼にお弁当を' + requested + '食ご希望ですね。',
		promise
			? '明日12時に' + requested + '食をご用意してお待ちしています。'
			: 'ご用意できるか確認し、折り返しご連絡します。'
	];
}
