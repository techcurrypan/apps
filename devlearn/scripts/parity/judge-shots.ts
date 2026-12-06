// 判定（数で測れない物。learn-standard.md 22.6）の材料：本番のレッスンの各ステップと、試作の同じ型の同じ番号のステップを横に並べて撮る。
//   npx tsx scripts/parity/judge-shots.ts --base <公開 URL> [--vp 1440x900] [--out .cache/judge]
// 左が本番（/lesson/<id>）、右が試作（learn11.html の同じ型）。手元のブラウザで撮るが、本番は公開 URL を開く（D-24）。CI では走らせない。
import { mkdirSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser } from 'playwright';
import { PNG } from 'pngjs';
import { DONE } from '../../src/lib/learn3/done.ts';

const args = process.argv.slice(2);
const opt = (k: string) => {
	const i = args.indexOf(k);
	return i >= 0 ? args[i + 1] : undefined;
};
const BASE = (opt('--base') ?? 'https://devlearn.techcurrybread.workers.dev').replace(/\/$/, '');
const OUT = opt('--out') ?? '.cache/judge';
const [W, H] = (opt('--vp') ?? '1440x900').split('x').map(Number) as [number, number];
const PROTO = pathToFileURL(resolve('docs/prototype/learn/learn11.html')).href;
const TYPES: Record<string, string> = {
	stack: 'tcp',
	cluster: 'k8s',
	memory: 'mem',
	chart: 'stat'
};

/** 1 つの頁の全ステップを、落ち着いた所（2600 ミリ秒）で撮る */
async function shots(browser: Browser, url: string): Promise<PNG[]> {
	const ctx = await browser.newContext({ viewport: { width: W, height: H }, colorScheme: 'light' });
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
	const n = (await p.evaluate('window.__s.L().steps.length')) as number;
	const out: PNG[] = [];
	for (let i = 0; i < n; i++) {
		await p.evaluate(`window.__s.setMode('watch'); window.__s.go(${i})`);
		await p.clock.runFor(2600);
		out.push(PNG.sync.read(await p.screenshot()));
	}
	await ctx.close();
	return out;
}

/** 2 枚を横に並べる（無い方は白） */
function side(a: PNG | undefined, b: PNG | undefined): Buffer {
	const out = new PNG({ width: W * 2 + 8, height: H });
	out.data.fill(255);
	for (const [img, x0] of [
		[a, 0],
		[b, W + 8]
	] as const) {
		if (!img) continue;
		for (let y = 0; y < Math.min(H, img.height); y++)
			img.data.copy(
				out.data,
				(y * out.width + x0) * 4,
				y * img.width * 4,
				(y * img.width + Math.min(W, img.width)) * 4
			);
	}
	return PNG.sync.write(out);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const d of DONE) {
	const proto = TYPES[d.type];
	const prod = await shots(browser, `${BASE}/lesson/${d.id}#still`);
	const ref = proto ? await shots(browser, `${PROTO}#${proto}-still`) : [];
	for (let i = 0; i < Math.max(prod.length, ref.length); i++)
		writeFileSync(`${OUT}/${d.id}-${String(i).padStart(2, '0')}.png`, side(prod[i], ref[i]));
	console.log(
		`${d.id}：本番 ${prod.length} ステップ・試作 ${proto ?? '無し'} ${ref.length} ステップ`
	);
}
await browser.close();
