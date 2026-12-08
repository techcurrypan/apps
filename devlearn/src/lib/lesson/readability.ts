// 分かりやすさの数（mastery-standard.md 9.2・explanation-standard.md 検査 57〜59）を数える純粋な関数。

/** 数と単位の組（検査 28 と同じ数え方） */
export const UNIT = new RegExp(
	'\\d[\\d,.]*\\s*(?:ns|\\u00b5s|us|ms|s\\b|秒|分|時間|日|週|B\\b|KB|KiB|MB|MiB|GB|GiB|TB|bit|ビット|バイト|bps|Kbps|Mbps|Gbps|pps|%|％|回|個|本|件|台|行|倍|段|層|つ|人|字|文字|問|項目|番|号|桁|byte|bytes|packets|segments|Hz|GHz|ドル|円|コア|core|vCPU|MSS|RTT|ステップ|ノード|Pod|レプリカ|世代|年|か月|ページ|MTU)',
	'g'
);

/** 文に分ける。「。」「！」「？」の後と改行で切り、空の文は捨てる */
export function splitSentences(text: string): string[] {
	return text
		.split(/(?<=[。！？])|\n/)
		.map((s) => s.trim())
		.filter((s) => s.length > 0);
}

/** 上限の字数を超える文（字はコードポイントで数える） */
export function longSentences(text: string, max: number): string[] {
	return splitSentences(text).filter((s) => [...s].length > max);
}

const KANJI = /[㐀-䶿一-鿿豈-﫿\u{20000}-\u{2fa1f}々〆]/u;
const KANA = /[ぁ-ゟ゠-ヿー]/u;

/** 漢字の割合。`` で囲んだコードと、記号・数・英字は数えない（漢字とかなだけで割る） */
export function kanjiRatio(text: string): number {
	let kanji = 0;
	let all = 0;
	for (const ch of text.replace(/`[^`]*`/g, '')) {
		if (KANJI.test(ch)) {
			kanji++;
			all++;
		} else if (KANA.test(ch)) all++;
	}
	return all === 0 ? 0 : kanji / all;
}

/** 数（数字と単位の組）の数 */
export function numberCount(text: string): number {
	return (text.match(UNIT) ?? []).length;
}

const CODE_MARK = /[(){}[\];|]|=>|==/;
const OPERATOR_RUN = /[A-Za-z0-9_.]+[=+\-*/<>!&%^~]+[A-Za-z0-9_.]+/;

/** 式・コードの塊（空白で分けた塊のうち、半角の括弧・=>・==・|・; を含む物、英字と演算の記号の並び） */
export function codeChunks(text: string): string[] {
	return text
		.split(/\s+/)
		.filter((w) => w.length > 0 && (CODE_MARK.test(w) || OPERATOR_RUN.test(w)));
}

/** ステップごとに、そのステップで初めて出た言葉（前のステップで出た物を除く。順は出た順） */
export function firstPerStep(steps: readonly (readonly string[])[]): string[][] {
	const seen = new Set<string>();
	return steps.map((ids) => {
		const out: string[] = [];
		for (const id of ids) {
			if (seen.has(id)) continue;
			seen.add(id);
			out.push(id);
		}
		return out;
	});
}
