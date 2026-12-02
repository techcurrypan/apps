// @ts-nocheck -- 試作 learn11 の core.js と同じ 1 つの頁の中で、core.js の名前を使って動く JavaScript（D-28。型は持たない）
// 学習画面に足す形・札の関数（learn-standard.md 22.3）。凍結した core.js の後に読まれる。
// core.js にある名前（関数・const）を定め直さない・代入しない（scripts/build-learn3.test.ts で確かめる）。
// let の状態（PJ・LIFT・ISOK・UIK・INK・NOW・HOV）は core.js と同じ使い方だけ。

// 式の分解の札（core.js の anatomy）を、字の形によらず重ならないようにした物。
// anatomy は部分の字を tw（英数は字の大きさの 0.6 倍）で見積もった幅で並べる。手元の字は見積もりどおりでも、
// Linux の等幅の字は少し広く、隣の部分に数 px 重なる（CI の試作と比べる Q-4）。部分の字ごとに見積もった幅を
// textLength に入れて、描く幅を並べた幅に合わせる。絵は anatomy と同じ（textLength のほかは変えない）
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 同じ頁のレッスンのファイルから呼ぶ
function anatomyFit(x, y, parts, t, o = {}) {
	const unesc = (s) =>
		s
			.replace(/&lt;/g, '<')
			.replace(/&gt;/g, '>')
			.replace(/&quot;/g, '"')
			.replace(/&#39;/g, "'")
			.replace(/&amp;/g, '&');
	return anatomy(x, y, parts, t, o).replace(
		/<text ([^>]*?)class="m" style="font-size:([\d.]+)px;font-weight:800;([^"]*)">([^<]*)<\/text>/g,
		(all, pre, size, rest, txt) =>
			`<text ${pre}class="m" textLength="${tw(unesc(txt), Number(size))}" lengthAdjust="spacingAndGlyphs" style="font-size:${size}px;font-weight:800;${rest}">${txt}</text>`
	);
}
