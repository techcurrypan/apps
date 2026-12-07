// 判定 J-1〜J-4（learn-standard.md 23.7）の材料：公開 URL のレッスンを 0.5 倍で流し、各ステップの実況（now）が変わるごとに
// 図（#svg）とシーケンス図（#seq）を撮って 1 枚に並べる。並びの順・時刻・実況・本文は同じ名前の .md に書く。
//   npx tsx scripts/parity/judge-motion.ts [--base <公開 URL>] [--vp 1280x720] [--out .cache/judge-motion] [--lessons net-005,net-101]
// 手元のブラウザで撮るが、開くのは公開 URL（D-24）。CI では走らせない。
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Page } from 'playwright';
import { PNG } from 'pngjs';
import { DONE } from '../../src/lib/learn3/done.ts';

const args = process.argv.slice(2);
const opt = (k: string) => {
	const i = args.indexOf(k);
	return i >= 0 ? args[i + 1] : undefined;
};
const BASE = (opt('--base') ?? 'https://devlearn.techcurrybread.workers.dev').replace(/\/$/, '');
const OUT = opt('--out') ?? '.cache/judge-motion';
const [W, H] = (opt('--vp') ?? '1280x720').split('x').map(Number) as [number, number];
const ONLY = opt('--lessons')?.split(',');
/** 初めの再生の速さ（23.1）。判定者はこの速さで見る */
const SPEED = 0.5;
/** 実況が変わってから撮るまで（ステップの時刻。動きの途中が写る） */
const AFTER = 700;

type StepInfo = {
	title: string;
	dur: number;
	now: [number, string][];
	paras: { at: number; text: string }[];
};

/** #svg と #seq を囲む四角（文字列で渡す。tsx が関数に足す補助は頁の中に無い） */
const REGION = `(() => {
	const bs = ['#svg', '#seq']
		.map((s) => document.querySelector(s)?.getBoundingClientRect())
		.filter((x) => x && x.width > 0 && x.height > 0);
	const x0 = Math.min(...bs.map((x) => x.x));
	const y0 = Math.min(...bs.map((x) => x.y));
	const x1 = Math.max(...bs.map((x) => x.x + x.width));
	const y1 = Math.max(...bs.map((x) => x.y + x.height));
	return { x: Math.round(x0), y: Math.round(y0), width: Math.round(x1 - x0), height: Math.round(y1 - y0) };
})()`;
const region = (p: Page) =>
	p.evaluate(REGION) as Promise<{ x: number; y: number; width: number; height: number }>;

/** 撮った絵を 2 列に並べる（間は 8px の白） */
function grid(imgs: PNG[]): Buffer {
	const w = Math.max(...imgs.map((i) => i.width));
	const h = Math.max(...imgs.map((i) => i.height));
	const cols = 2;
	const rows = Math.ceil(imgs.length / cols);
	const out = new PNG({ width: w * cols + 8 * (cols - 1), height: h * rows + 8 * (rows - 1) });
	out.data.fill(255);
	imgs.forEach((img, k) => {
		const x0 = (k % cols) * (w + 8);
		const y0 = Math.floor(k / cols) * (h + 8);
		for (let y = 0; y < img.height; y++)
			img.data.copy(
				out.data,
				((y0 + y) * out.width + x0) * 4,
				y * img.width * 4,
				(y + 1) * img.width * 4
			);
	});
	return PNG.sync.write(out);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const index: string[] = [`# 判定 J-1〜J-4 の材料（${BASE}、${W}×${H}、${SPEED} 倍）`, ''];
for (const d of DONE.filter((x) => !ONLY || ONLY.includes(x.id))) {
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
	await p.goto(`${BASE}/lesson/${d.id}`);
	await p.clock.runFor(200);
	await p.evaluate(`window.__s.S.speed = ${SPEED}`);
	const steps = (await p.evaluate(`window.__s.L().steps.map((s) => ({
		title: s.title, dur: s.dur || 5000, now: s.now || [],
		paras: (s.paras || []).map((x) => ({ at: x.at || 0, text: String(x.html || x.h || x.t || x.text || '').replace(/<[^>]+>/g, '') }))
	}))`)) as StepInfo[];
	const md: string[] = [`# ${d.id}（${BASE}/lesson/${d.id}）`, ''];
	for (let i = 0; i < steps.length; i++) {
		const s = steps[i];
		if (!s) continue;
		await p.evaluate(
			`window.__s.setMode('watch'); window.__s.go(${i}); window.__s.S.speed = ${SPEED};`
		);
		// 撮る時刻（ステップの時刻）：実況が変わるごと＋AFTER。実況が無ければ 4 つに割る
		const ts = s.now.length
			? s.now.map(([at]) => Math.min(at + AFTER, s.dur - 100))
			: [0.15, 0.4, 0.65, 0.9].map((r) => Math.round(s.dur * r));
		const imgs: PNG[] = [];
		let cur = 0;
		for (const t of ts) {
			// 0.5 倍なので、ステップの時刻を t 進めるには実の時間で t ÷ 0.5 進める
			await p.clock.runFor(Math.max(0, (t - cur) / SPEED));
			cur = t;
			const r = await region(p);
			imgs.push(PNG.sync.read(await p.screenshot({ clip: r })));
		}
		const file = `${d.id}-${String(i).padStart(2, '0')}.png`;
		writeFileSync(`${OUT}/${file}`, grid(imgs));
		md.push(
			`## ステップ ${i + 1}：${s.title}（長さ ${s.dur} ms、0.5 倍で ${(s.dur / SPEED / 1000).toFixed(1)} 秒）`,
			''
		);
		md.push(`絵：${file}（左上から右へ、上から下へ。2 列）`, '');
		ts.forEach((t, k) => {
			const n = s.now[k];
			md.push(
				`${k + 1}. ステップの時刻 ${t} ms（0.5 倍の実時間 ${(t / SPEED / 1000).toFixed(1)} 秒）${n ? `、実況「${n[1]}」（${n[0]} ms から）` : ''}`
			);
		});
		md.push('', '本文（段落が出る時刻）：', '');
		for (const q of s.paras) md.push(`- ${q.at} ms：${q.text}`);
		md.push('');
	}
	writeFileSync(`${OUT}/${d.id}.md`, md.join('\n'));
	index.push(`- ${d.id}：${d.id}.md と ${d.id}-NN.png（${steps.length} ステップ）`);
	await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/README.md`, index.join('\n') + '\n');
console.log(`撮った：${OUT}`);
