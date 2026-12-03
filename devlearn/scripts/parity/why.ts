// 試作と比べるテストで落ちたステップを詳しく見る（手元で直す時に使う。CI では走らせない）。
//   npx tsx scripts/parity/why.ts <URL（試作なら proto:tcp）> <ステップ（0 から）> [窓 1280x720]
// 出す物：12px 未満の字・重なる字の組・図からはみ出す字・落ち着いた後の 1 秒の画素の変わり方
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { coverage, median, pixelDiffRatio, type Limits, type Snap } from './measure.ts';
import { SNAP } from './page.ts';

const LIM = JSON.parse(readFileSync('docs/prototype/learn/limits.json', 'utf8')) as Limits;
const [target = '', stepS = '0', vpS = '1280x720'] = process.argv.slice(2);
const url = target.startsWith('proto:')
	? `${pathToFileURL(resolve('docs/prototype/learn/learn11.html')).href}#${target.slice(6)}-still`
	: `${target}#still`;
const [w, h] = vpS.split('x').map(Number);
const step = Number(stepS);

const b = await chromium.launch();
const ctx = await b.newContext({
	viewport: { width: w ?? 1280, height: h ?? 720 },
	colorScheme: 'light'
});
await ctx.addInitScript(() => {
	try {
		localStorage.setItem('dl11.guide', '1');
	} catch {
		/* 無くてよい */
	}
});
const p = await ctx.newPage();
await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
await p.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
await p.goto(url);
await p.clock.runFor(200);
for (let i = 0; i <= step; i++) {
	await p.evaluate(`window.__s.setMode('watch'); window.__s.go(${i})`);
	if (i < step) await p.clock.runFor(LIM.settleMs);
}
await p.clock.runFor(LIM.settleMs);
const s = (await p.evaluate(SNAP)) as Snap;
const names = (await p.evaluate(
	`(() => { const svg=document.querySelector('#svg'); const sr=svg.getBoundingClientRect(); return [...svg.querySelectorAll('text')].filter(t=>{const r=t.getBoundingClientRect(); return t.textContent.trim() && r.width>=1 && !(r.right<=sr.left||r.left>=sr.right||r.bottom<=sr.top||r.top>=sr.bottom)}).map(t=>t.textContent.slice(0,30)) })()`
)) as string[];
const T = s.texts.map((t, i) => ({ ...t, s: names[i] ?? '?' }));
const f = (x: number) => Math.round(x);
console.log(
	`図 ${f(s.svg.w)}×${f(s.svg.h)}  字 ${T.length}  物 ${s.objects.length}  広さ ${coverage(s).toFixed(3)}  物の面積 ${f(median(s.objects.map((o) => o.box.w * o.box.h)))}`
);
// Q-2 の四角の 4 つの端を決めている物（字の端か物の端か）
{
	const all = [
		...T.map((t) => ({ s: `字「${t.s}」`, b: t.box })),
		...s.objects.map((o, i) => ({ s: `物 ${i}`, b: o.box }))
	];
	const pick = (k: (b: { x: number; y: number; w: number; h: number }) => number, min: boolean) =>
		all.reduce((a, c) => ((min ? k(c.b) < k(a.b) : k(c.b) > k(a.b)) ? c : a));
	const L = pick((b) => b.x, true);
	const R = pick((b) => b.x + b.w, false);
	const U = pick((b) => b.y, true);
	const D = pick((b) => b.y + b.h, false);
	console.log(
		`  端 左 ${f(L.b.x - s.svg.x)} ${L.s} / 右 ${f(R.b.x + R.b.w - s.svg.x)} ${R.s} / 上 ${f(U.b.y - s.svg.y)} ${U.s} / 下 ${f(D.b.y + D.b.h - s.svg.y)} ${D.s}`
	);
}
for (const t of T) if (t.px < LIM.Q3_minTextPx) console.log(`  小さい ${t.px}px「${t.s}」`);
for (let i = 0; i < T.length; i++)
	for (let j = i + 1; j < T.length; j++) {
		const a = T[i]!;
		const c = T[j]!;
		const ow = Math.min(a.box.x + a.box.w, c.box.x + c.box.w) - Math.max(a.box.x, c.box.x);
		const oh = Math.min(a.box.y + a.box.h, c.box.y + c.box.h) - Math.max(a.box.y, c.box.y);
		if (ow > 0 && oh > 0)
			console.log(
				`  重なり ${f(ow * oh)}px²「${a.s}」(${f(a.box.x)},${f(a.box.y)}) と「${c.s}」(${f(c.box.x)},${f(c.box.y)})`
			);
	}
for (const t of T)
	if (
		t.box.x < s.svg.x - 0.5 ||
		t.box.y < s.svg.y - 0.5 ||
		t.box.x + t.box.w > s.svg.x + s.svg.w + 0.5 ||
		t.box.y + t.box.h > s.svg.y + s.svg.h + 0.5
	)
		console.log(
			`  はみ出し「${t.s}」(${f(t.box.x - s.svg.x)},${f(t.box.y - s.svg.y)} ${f(t.box.w)}×${f(t.box.h)})`
		);
const shot = async () => {
	const r = (await p.locator('#svg').boundingBox())!;
	return PNG.sync.read(
		await p.screenshot({
			clip: {
				x: Math.round(r.x),
				y: Math.round(r.y),
				width: Math.round(r.width),
				height: Math.round(r.height)
			}
		})
	).data as unknown as Uint8Array;
};
const base = await shot();
const mv: string[] = [];
for (let t = 250; t <= 1000; t += 250) {
	await p.clock.runFor(250);
	mv.push(`${t}:${(pixelDiffRatio(base, await shot(), 0) * 100).toFixed(3)}%`);
}
console.log(`  動き ${mv.join(' ')}（線 ${LIM.Q5_motionPixelRatio * 100}%）`);
await b.close();
