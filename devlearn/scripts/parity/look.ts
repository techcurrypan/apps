// 足す機械の確かめ Q-9〜Q-11（learn-standard.md 25.5。R-1〜R-3・R-6）。
//   npx tsx scripts/parity/look.ts --base <URL> [--lessons ai-184,ai-038] [--frames <置き場>]
// Q-9 ：図の物が、明るさの違う 3 つ以上の面を持つ（疑似 3D）。説明の札・名前の札・数の札は対象外
// Q-10：保存が空で、端末が暗の設定でも、図の地が明のまま
// Q-11：同じ時に変わっている所が 1 つ以下のコマが、全ステップの 95% 以上
// 時刻は S.t を直に置く。撮るだけで待たないので、同じ版なら同じ結果になる。
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright';
import { PNG } from 'pngjs';
import { DONE, TRIAL, trialPath } from '../../src/lib/learn3/done.ts';
import { blobs, movingPlaces, type Box } from './look-measure.ts';

const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const BASE = (opt('--base') ?? 'http://localhost:4173').replace(/\/$/, '');
const FRAMES = opt('--frames');
const ids = opt('--lessons')?.split(',') ?? TRIAL.map((l) => l.id);
/** 1× は 0.5 倍の時計で進む（host.js）。見る人の 100 ミリ秒 = レッスンの 50 ミリ秒 */
const TICK = 50;
/** 場面が入れ替わる間（25.4）は、物が一度に滑るので測らない */
const SCENE = 900;
const LINE = 0.95;
/** 並べて開く頁とブラウザの数。手元で急ぐ時は --browsers 8（時刻を直に置くので、結果は変わらない） */
const PAGES = Number(opt('--pages') ?? 8);
const BROWSERS = Number(opt('--browsers') ?? 3);

const pathOf = (id: string) =>
	TRIAL.some((l) => l.id === id) ? trialPath(id).replace(/\.html$/, '') : `lesson/${id}`;

async function open(browser: Browser, id: string): Promise<Page> {
	const ctx = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		colorScheme: 'dark',
		deviceScaleFactor: 0.5 // 大きな塊だけを見るので、半分の大きさで足りる
	});
	await ctx.addInitScript(() => localStorage.setItem('dl11.guide', '1'));
	const page = await ctx.newPage();
	await page.goto(`${BASE}/${pathOf(id)}`);
	await page.waitForFunction('window.__s && window.__s.LESSONS.length');
	return page;
}

/** 時刻を置き、次のこまで描き終わるのを待つ */
const seek = (page: Page, t: number) =>
	page.evaluate(
		`new Promise((r) => { const S = window.__s.S; S.playing = false; S.t = ${t}; requestAnimationFrame(() => requestAnimationFrame(r)); })`
	);

/** 物ごとの、面の明るさの数。多角形の無い組（札・字）は物ではない */
const FACES = `(() => { const lum = (c) => { const m = (c.match(/[\\d.]+/g) || []).map(Number); const k = c.startsWith('color(') ? 255 : 1; return .2126 * m[0] * k + .7152 * m[1] * k + .0722 * m[2] * k; };
	const all = [...document.querySelectorAll('#svg [data-term]')].filter((g) => !g.parentElement.closest('[data-term]') && g.querySelector('polygon'));
	return all.map((g) => { const set = new Set(); for (const p of g.querySelectorAll('polygon,path,rect,circle')) { const f = getComputedStyle(p).fill; if (f && f !== 'none') set.add(Math.round(lum(f) / 6)); } const b = g.getBoundingClientRect(); return { term: g.dataset.term, faces: set.size, w: b.width, h: b.height }; }).filter((o) => o.w > 4 && o.h > 4); })()`;

type Bad = { step: number; beat: number; t: number; places: Box[] };

async function lesson(browsers: Browser[], id: string) {
	const first = await open(browsers[0] as Browser, id);
	const bg = (await first.evaluate(
		`(() => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); })()`
	)) as number[];
	const steps = (await first.evaluate(
		'window.__s.L().steps.map((s) => ({ dur: s.dur, now: (s.now || []).map((n) => n[0]) }))'
	)) as { dur: number; now: number[] }[];
	await first.context().close();
	const flat: string[] = [];
	const bad: Bad[] = [];
	let frames = 0;
	const todo = steps.map((s, i) => ({ ...s, i }));
	const work = async (_: unknown, n: number) => {
		const page = await open(browsers[n % browsers.length] as Browser, id);
		for (let s = todo.shift(); s; s = todo.shift()) {
			await page.evaluate(`window.__s.go(${s.i})`);
			await page.waitForTimeout(1100);
			const box = await page.locator('#svg').boundingBox();
			if (!box) throw new Error(`${id} ステップ ${s.i + 1}：図が無い`);
			// 左上の「いま」の札と、下の釦は、図の中身ではない
			const clip = { x: box.x, y: box.y + 72, width: box.width, height: box.height - 112 };
			let prev: PNG | null = null;
			for (let t = SCENE; t <= s.dur; t += TICK) {
				await seek(page, t);
				const shot = PNG.sync.read(await page.screenshot({ clip, type: 'png' }));
				const beat = s.now.filter((n) => n <= t).length;
				// 動きの変わり目は、前の動きの札が一度に消えるので、次のこまから測る
				const edge = s.now.some((n) => n > t - TICK && n <= t);
				if (prev && !edge) {
					frames++;
					const places = movingPlaces(blobs(prev, shot));
					if (places.length > 1) {
						bad.push({ step: s.i + 1, beat, t, places });
						if (FRAMES) writeFileSync(`${FRAMES}/${id}-s${s.i + 1}-${t}.png`, PNG.sync.write(shot));
					}
				}
				prev = shot;
			}
			for (const o of (await page.evaluate(FACES)) as { term: string; faces: number }[])
				if (o.faces < 3) flat.push(`ステップ ${s.i + 1} ${o.term}（${o.faces} 面）`);
		}
		await page.context().close();
	};
	await Promise.all(Array.from({ length: Math.min(PAGES, steps.length) }, work));
	return { id, bg, flat, bad: bad.sort((a, b) => a.step - b.step || a.t - b.t), frames };
}

if (FRAMES) mkdirSync(FRAMES, { recursive: true });
const browsers = await Promise.all(Array.from({ length: BROWSERS }, () => chromium.launch()));
let failed = 0;
for (const id of ids) {
	if (![...DONE, ...TRIAL].some((l) => l.id === id)) throw new Error(`done.ts に無い：${id}`);
	const r = await lesson(browsers, id);
	const light = r.bg.every((v) => v > 200);
	const share = r.frames ? 1 - r.bad.length / r.frames : 0;
	const row = (q: string, ok: boolean, text: string) => {
		if (!ok) failed++;
		console.log(`${ok ? '合格' : '不合格'} ${id} ${q} ${text}`);
	};
	row('Q-9', !r.flat.length, r.flat.length ? r.flat.join('・') : '全ての物が 3 面以上');
	row('Q-10', light, `端末が暗でも、地は rgb(${r.bg.join(', ')})`);
	row(
		'Q-11',
		share >= LINE,
		`1 か所以下のコマ ${(share * 100).toFixed(1)}%（${r.frames} コマ中 ${r.bad.length} コマで 2 か所以上）`
	);
	const beats = new Map<string, number[]>();
	for (const b of r.bad) {
		const k = `${b.step}-${b.beat}`;
		beats.set(k, [...(beats.get(k) ?? []), b.t]);
	}
	for (const [k, ts] of beats)
		if (ts.length > 1)
			console.log(
				`   動き ${k}：${ts.length} コマ（${ts[0]}〜${ts.at(-1)}）${args.includes('--where') ? JSON.stringify(r.bad.find((b) => `${b.step}-${b.beat}` === k)?.places.map((p) => [p.x, p.y, p.w, p.h])) : ''}`
			);
}
await Promise.all(browsers.map((b) => b.close()));
process.exitCode = failed ? 1 : 0;
