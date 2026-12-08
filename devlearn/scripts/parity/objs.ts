// 試作と比べるテストで Q-1（物の大きさ）が落ちた時に、ステップの物を 1 つずつ並べて比べる（手元で直す時に使う。CI では走らせない）。
//   npx tsx scripts/parity/objs.ts <URL（試作なら proto:mem）> <ステップ（0 から）> [窓 1440x900]
// 出す物：物（[data-hit]・[data-term] の一番外側）の印・面積・四角。面積の大きい順
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [target = '', stepS = '0', vpS = '1440x900'] = process.argv.slice(2);
const url = target.startsWith('proto:')
	? `${pathToFileURL(resolve('docs/prototype/learn/learn11.html')).href}#${target.slice(6)}-still`
	: `${target}#still`;
const [w, h] = vpS.split('x').map(Number) as [number, number];

const DUMP = `(() => {
	const svg = document.querySelector('#svg');
	const SEL = '[data-hit],[data-term]';
	const op = (el) => { let o = 1; for (let e = el; e && e !== svg; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || '1'); return o; };
	const out = [];
	for (const el of svg.querySelectorAll(SEL)) {
		if (el.parentElement && el.parentElement.closest(SEL) && svg.contains(el.parentElement.closest(SEL))) continue;
		if (op(el) < 0.05) continue;
		const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
		out.push({ id: el.getAttribute('data-hit') || el.getAttribute('data-term'), area: Math.round(r.width * r.height), box: [r.left, r.top, r.width, r.height].map(Math.round).join(',') });
	}
	return out.sort((a, b) => b.area - a.area);
})()`;

async function main() {
	const browser = await chromium.launch();
	const ctx = await browser.newContext({
		viewport: { width: w, height: h },
		deviceScaleFactor: 1,
		colorScheme: 'light',
		reducedMotion: 'no-preference'
	});
	await ctx.addInitScript(() => localStorage.setItem('dl11.guide', '1'));
	const page = await ctx.newPage();
	await page.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
	await page.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
	await page.goto(url);
	await page.clock.runFor(200);
	// run.ts と同じく、測る速さ（1 倍）にそろえる（本番は初めが 0.5 倍なので、そろえないと時刻が半分の絵になる）
	await page.evaluate('window.__s.S.speed = 1');
	// run.ts の measure と同じ順と時刻で、0 から目当てのステップまで進める（ステップを飛ばすと時刻が揃わない）
	for (let i = 0; i <= Number(stepS); i++) {
		await page.evaluate(`window.__s.setMode('watch'); window.__s.go(${i});`);
		if (i === Number(stepS)) break;
		const dur = (await page.evaluate(`window.__s.L().steps[${i}].dur || 5000`)) as number;
		await page.clock.runFor(dur + 2600 + 500);
	}
	await page.clock.runFor(2600);
	for (const o of (await page.evaluate(DUMP)) as { id: string; area: number; box: string }[])
		console.log(`${o.area}\t${o.id}\t${o.box}`);
	await browser.close();
}
main().catch((e) => {
	console.error(e);
	process.exit(1);
});
