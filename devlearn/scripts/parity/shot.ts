// 手元で直す時に、1 つのステップを撮る（CI では走らせない）。
//   npx tsx scripts/parity/shot.ts <URL（試作なら proto:tcp）> <ステップ（0 から）> <窓 1280x720> <出す PNG>
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [target = '', stepS = '0', vpS = '1280x720', out = 'shot.png'] = process.argv.slice(2);
const url = target.startsWith('proto:')
	? `${pathToFileURL(resolve('docs/prototype/learn/learn11.html')).href}#${target.slice(6)}-still`
	: `${target}#still`;
const [w, h] = vpS.split('x').map(Number);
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
for (let i = 0; i <= Number(stepS); i++) {
	await p.evaluate(`window.__s.setMode('watch'); window.__s.go(${i})`);
	await p.clock.runFor(2600);
}
await p.screenshot({ path: out });
await b.close();
