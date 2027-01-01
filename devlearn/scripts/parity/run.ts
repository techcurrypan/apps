// 試作と比べるテスト Q-1〜Q-8（learn-standard.md 第 22.4。D-28）。CI の「試作と比べる（Q-1〜Q-8）」と、配信の後に公開 URL で流す。
//   npx tsx scripts/parity/run.ts --self                 試作を試作と比べる（道具の確かめ。全て通るはず）
//   npx tsx scripts/parity/run.ts --base <URL>           本番の _proto/<題> を試作と比べる（Q-8）＋ done.ts のレッスンを Q-1〜Q-7
//   オプション：--jobs 3（同時に測るレッスンの数。1 で順に）・--lessons net-101,k8s-101（done.ts の中から選ぶ）・--vp 1440x900（窓を 1 つに）・--skip-q8（手元で急ぐ時だけ）・--out <json>
// 線は docs/prototype/learn/limits.json（凍結）。時刻は Playwright の時計で止め、試作と本番を同じだけ進める。
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { PNG } from 'pngjs';
import { DONE, TRIAL, trialPath, type DoneLesson } from '../../src/lib/learn3/done.ts';
import {
	annotations,
	coverageEdges,
	catchUpMs,
	diffBox,
	judgeCoverageMedian,
	judgeStep,
	medianMetrics,
	minMetrics,
	pixelDiffRatio,
	stepMetrics,
	textIssues,
	type Limits,
	type Snap,
	type StepMetrics,
	type Verdict
} from './measure.ts';
import { SNAP, TIPS } from './page.ts';

const LIM = JSON.parse(readFileSync('docs/prototype/learn/limits.json', 'utf8')) as Limits;
const PROTO = pathToFileURL(resolve('docs/prototype/learn/learn11.html')).href;
const PROTO_IDS = ['tcp', 'k8s', 'mem', 'stat'] as const;

const args = process.argv.slice(2);
const opt = (k: string) => {
	const i = args.indexOf(k);
	return i >= 0 ? args[i + 1] : undefined;
};
const SELF = args.includes('--self');
/** 手元で急ぐ時だけ：Q-8（試作の 4 本の組み立て）を飛ばす。CI では使わない */
const SKIP_Q8 = args.includes('--skip-q8');
const CACHE = args.includes('--cache-proto');
const BASE = (opt('--base') ?? '').replace(/\/$/, '');
const OUT = opt('--out') ?? 'docs/progress/parity/last.json';
const VPS: [number, number][] = opt('--vp')
	? [opt('--vp')!.split('x').map(Number) as [number, number]]
	: LIM.viewports;
const ONLY = opt('--lessons')?.split(',');
/** 同時に測るレッスンの数（CI の機械は 4 コアなので 3） */
const JOBS = Number(opt('--jobs') ?? 3);

type StepRec = {
	step: number;
	metrics: StepMetrics;
	png: Buffer;
	/** Q-5：落ち着いた絵から一番大きく変わった画素の割合と、それが出た時刻（落ち着いてからのミリ秒） */
	motion: number;
	motionAt: number;
	loopOk: boolean;
	/** シーケンス図が見えていた（23.4。Q-1 の線に seqSceneWidthRatio の 2 乗を掛ける） */
	seq?: boolean;
	tips: { n: number; bad: string[] };
	/** 撮った時のステップの時刻（S.t）。Q-8 が落ちた時の手がかり */
	st?: number;
	/** 落ちた時に直す手がかり（字の名前） */
	issues: Record<string, string>;
};

async function open(browser: Browser, url: string, vp: [number, number]): Promise<Page> {
	const ctx = await browser.newContext({
		viewport: { width: vp[0], height: vp[1] },
		deviceScaleFactor: 1,
		colorScheme: 'light',
		reducedMotion: 'no-preference'
	});
	await ctx.addInitScript(() => {
		try {
			localStorage.setItem('dl11.guide', '1');
		} catch {
			/* 残せなくても試作は #still で飛ばす */
		}
	});
	const page = await ctx.newPage();
	await page.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
	// 入れただけの時計は実の時間で進むので、頁を開く前に止める（止めないと試作どうしでも絵が揃わない）
	await page.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
	await page.goto(url);
	await page.clock.runFor(200);
	// 試作も本番も同じ速さで測る（learn-standard.md 23.1。本番は初めが 0.5 倍）
	// 速さの釦は図の上に重なって写るので、釦の字も同じ速さにそろえる（そろえないと Q-8 で「0.5×」と「1×」の差が出る）
	await page.evaluate(
		`window.__s.S.speed = ${LIM.measureSpeed}; document.querySelector('#speed').textContent = '${LIM.measureSpeed}×';`
	);
	return page;
}

/** n 個ずつ同時に動かし、結果を元の順で返す */
async function pool<T, R>(xs: readonly T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
	const out: R[] = [];
	let next = 0;
	const work = async () => {
		for (let i = next++; i < xs.length; i = next++) out[i] = await f(xs[i] as T);
	};
	await Promise.all(Array.from({ length: Math.max(1, Math.min(n, xs.length)) }, work));
	return out;
}

async function svgPng(page: Page): Promise<Buffer> {
	const r = await page.locator('#svg').boundingBox();
	if (!r) throw new Error('#svg が無い');
	return page.screenshot({
		clip: {
			x: Math.round(r.x),
			y: Math.round(r.y),
			width: Math.round(r.width),
			height: Math.round(r.height)
		}
	});
}

const rgba = (png: Buffer) => PNG.sync.read(png).data as unknown as Uint8Array;

/** 1 つのレッスンの全ステップを、1 つの窓で測る。試作も本番も同じ手順（同じ時刻の進め方）で測る。
 * Q-5：落ち着いた時（settleMs）の絵と、その後 1 秒の間の 250 ミリ秒ごとの絵を比べ、一番大きく変わった画素の割合を取る。
 * 続けて、ステップの再生が初めに戻る時刻（動きの長さ ＋ settleMs ＋ Q5_loopRestartExtraMs）まで進め、戻ったかを確かめる */
async function measure(browser: Browser, url: string, vp: [number, number]): Promise<StepRec[]> {
	const page = await open(browser, url, vp);
	const n = (await page.evaluate('window.__s.L().steps.length')) as number;
	const out: StepRec[] = [];
	for (let i = 0; i < n; i++) {
		await page.evaluate(`window.__s.setMode('watch'); window.__s.go(${i});`);
		const dur = (await page.evaluate(`window.__s.L().steps[${i}].dur || 5000`)) as number;
		await page.clock.runFor(LIM.settleMs);
		// コマの位相で S.t が 1 コマ違う（本番 2608・試作 2592）と Q-8 が揺れるので、届くまで進めてそろえる
		const lag = catchUpMs((await page.evaluate('window.__s.S.t')) as number, LIM.settleMs);
		if (lag) await page.clock.runFor(lag);
		const snap = (await page.evaluate(SNAP)) as Snap;
		const st0 = (await page.evaluate('window.__s.S.t')) as number;
		const png = await svgPng(page);
		const base = rgba(png);
		const total = dur + LIM.settleMs + LIM.Q5_loopRestartExtraMs;
		let motion = 0;
		let motionAt = 0;
		let t = LIM.settleMs;
		while (t < LIM.settleMs + 1000) {
			await page.clock.runFor(250);
			t += 250;
			const d = pixelDiffRatio(base, rgba(await svgPng(page)), 0);
			if (d > motion) [motion, motionAt] = [d, t - LIM.settleMs];
		}
		if (t < total) await page.clock.runFor(total - t);
		const st = (await page.evaluate('window.__s.S.t')) as number;
		const loopOk = st < total - 100;
		const tips = (await page.evaluate(TIPS)) as { n: number; bad: string[] };
		out.push({
			issues: { ...textIssues(snap, LIM.Q3_minTextPx, LIM.Q4_insetPx), 'Q-2': coverageEdges(snap) },
			step: i,
			st: st0,
			seq: !!snap.seq,
			metrics: stepMetrics(snap, LIM.Q6_roundedMinPoints, LIM.Q4_insetPx),
			png,
			motion,
			motionAt,
			loopOk,
			tips
		});
	}
	await page.context().close();
	return out;
}

type Row = {
	why?: string;
	lesson: string;
	step: number | '全';
	vp: string;
	q: string;
	prod: number | string;
	proto: number | string;
	ok: boolean;
	note?: string;
	/** done.ts の試し（落ちても公開を止めない） */
	trial?: boolean;
};
const rows: Row[] = [];
const push = (lesson: string, step: number | '全', vp: string, v: Verdict) =>
	rows.push({ lesson, step, vp, ...v });

/** 動き（Q-5）と吹き出し（Q-7）の行 */
function motionRows(lesson: string, vp: string, recs: StepRec[]) {
	for (const r of recs) {
		push(lesson, r.step, vp, {
			q: 'Q-5',
			prod: Math.round(r.motion * 1e5) / 1e5,
			proto: LIM.Q5_motionPixelRatio,
			ok: r.motion >= LIM.Q5_motionPixelRatio
		});
		push(lesson, r.step, vp, { q: 'Q-5l', prod: r.loopOk ? 1 : 0, proto: 1, ok: r.loopOk });
		rows.push({
			lesson,
			step: r.step,
			vp,
			q: 'Q-7',
			prod: r.tips.bad.join(' ') || `${r.tips.n} 件`,
			proto: '全て',
			ok: r.tips.bad.length === 0
		});
	}
}

/** 試作の測りを手元で使い回す（--cache-proto。試作は凍結しているので、凍結の一覧の sha256 ごとに置く）。CI では使わない */
async function protoOf(browser: Browser, p: string, vp: [number, number]): Promise<StepRec[]> {
	const key = createHash('sha256')
		.update(readFileSync('docs/prototype/learn/FROZEN.sha256'))
		.digest('hex')
		.slice(0, 12);
	const file = `.cache/parity/${key}-${p}-${vp[0]}x${vp[1]}.json`;
	if (CACHE && existsSync(file)) {
		const xs = JSON.parse(readFileSync(file, 'utf8')) as (Omit<StepRec, 'png'> & { png: string })[];
		return xs.map((x) => ({ ...x, png: Buffer.from(x.png, 'base64') }));
	}
	const recs = await measure(browser, `${PROTO}#${p}-still`, vp);
	if (CACHE) {
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, JSON.stringify(recs.map((r) => ({ ...r, png: r.png.toString('base64') }))));
	}
	return recs;
}

/** 字の大きさ・重なり・動き（Q-3・Q-4・Q-5）は試作と比べない絶対の線。試作 learn11 そのものがこの線を割る所がある
 * （stat・k8s の 11px の札、mem の札の重なり、mem・stat の落ち着いた後に止まるステップ）。
 * --self では、それは道具の誤りではなく試作の値なので、落ちた物として数えず「試作の値」として出す（本番には線をそのまま当てる） */
const ABSOLUTE = ['Q-3', 'Q-4', 'Q-4o', 'Q-5'];

async function main() {
	const browser = await chromium.launch();
	const lessons: (DoneLesson & { trial?: boolean })[] = SELF
		? PROTO_IDS.map((p) => ({
				id: p,
				title: p,
				type: Object.entries(LIM.types).find(([, v]) => v === p)?.[0] ?? 'other'
			}))
		: [...DONE, ...TRIAL.map((t) => ({ ...t, trial: true }))].filter(
				(d) => !ONLY || ONLY.includes(d.id)
			);
	for (const vp of VPS) {
		const V = `${vp[0]}x${vp[1]}`;
		// 試作の 4 本（比べる相手）。要る物だけ測る（Q-8 か、型の比べる相手が 4 つの型に無い時は 4 本とも）
		const needAll =
			SELF ||
			!SKIP_Q8 ||
			lessons.some((l) => !LIM.types[l.type] && !Object.values(LIM.samples).includes(l.id));
		const need = new Set<string>(
			needAll
				? PROTO_IDS
				: lessons.map(
						(l) =>
							Object.entries(LIM.samples).find(([, v]) => v === l.id)?.[0] ??
							LIM.types[l.type] ??
							''
					)
		);
		const proto: Record<string, StepRec[]> = {};
		for (const p of PROTO_IDS) if (need.has(p)) proto[p] = await protoOf(browser, p, vp);
		const typeRef = (type: string): StepMetrics => {
			const p = LIM.types[type];
			if (p && proto[p]) return medianMetrics(proto[p].map((r) => r.metrics));
			return minMetrics(
				PROTO_IDS.map((q) => medianMetrics((proto[q] ?? []).map((r) => r.metrics)))
			);
		};
		const q8 = (label: string, built: StepRec[], ref: StepRec[]) => {
			for (const r of built) {
				const t = ref[r.step];
				const d = t ? pixelDiffRatio(rgba(r.png), rgba(t.png), LIM.Q8_channelTolerance) : 1;
				// 調べる時だけ（PARITY_DEBUG）：落ちた絵を両方残す
				if (t && d > LIM.Q8_pixelDiffRatio && process.env.PARITY_DEBUG) {
					mkdirSync('.cache/q8', { recursive: true });
					writeFileSync(`.cache/q8/${label.replace(/\//g, '_')}-${r.step}-${V}-built.png`, r.png);
					writeFileSync(`.cache/q8/${label.replace(/\//g, '_')}-${r.step}-${V}-proto.png`, t.png);
				}
				push(label, r.step, V, {
					q: 'Q-8',
					prod: Math.round(d * 1e5) / 1e5,
					proto: LIM.Q8_pixelDiffRatio,
					ok: d <= LIM.Q8_pixelDiffRatio
				});
				// 落ちた時の手がかり：両方の頁のステップの時刻と、違う画素を囲む四角（CI でだけ揺れる原因を注記で読むため）
				if (t && d > LIM.Q8_pixelDiffRatio) {
					const w = PNG.sync.read(r.png).width;
					const b = diffBox(rgba(r.png), rgba(t.png), w, LIM.Q8_channelTolerance);
					Object.assign(rows[rows.length - 1] ?? {}, {
						why: `S.t 本番 ${r.st} 試作 ${t.st}${b ? ` 差の四角 x${b.x} y${b.y} ${b.w}×${b.h} ${b.n} 画素` : ''}`
					});
				}
			}
		};
		// Q-8：本番の組み立てで作った試作の 4 本と learn11.html（--self では、試作をもう一度開いて同じ絵になるか）
		for (const p of SKIP_Q8 ? [] : PROTO_IDS) {
			if (SELF) q8(p, await measure(browser, `${PROTO}#${p}-still`, vp), proto[p] ?? []);
			else if (BASE)
				q8(`_proto/${p}`, await measure(browser, `${BASE}/_proto/${p}#still`, vp), proto[p] ?? []);
		}
		// Q-1〜Q-7：新しい画面のレッスン（--self では試作そのもの）
		// 測るのは JOBS 本ずつ同時（頁の時計は止めて進めるので、同時に測っても値は変わらない）。判定と並びは 1 本ずつ元の順
		const measured = await pool(lessons, JOBS, (l) =>
			SELF
				? Promise.resolve(proto[l.id] ?? [])
				: measure(
						browser,
						`${BASE}/${l.trial ? trialPath(l.id).replace(/\.html$/, '') : `lesson/${l.id}`}#still-auto`,
						vp
					)
		);
		for (const [at, l] of lessons.entries()) {
			const from = rows.length;
			const recs = measured[at] ?? [];
			const sampleOf = SELF ? l.id : Object.entries(LIM.samples).find(([, v]) => v === l.id)?.[0];
			const same = sampleOf ? proto[sampleOf] : undefined;
			const ref = typeRef(l.type);
			for (const r of recs)
				for (const v of judgeStep(r.metrics, same?.[r.step]?.metrics ?? ref, LIM, { seq: r.seq })) {
					push(l.id, r.step, V, v);
					// Q-2 は本番と試作の四角の端を並べる（CI の Linux の字で、どちらの何が端を決めたか）
					const why =
						v.q === 'Q-2'
							? `本番 ${r.issues['Q-2']} ／ 試作 ${same?.[r.step]?.issues['Q-2'] ?? '（型の中央の値）'}`
							: r.issues[v.q];
					if (!v.ok && why) Object.assign(rows[rows.length - 1] ?? {}, { why });
				}
			const refAll = same ? same.map((r) => r.metrics) : [ref];
			push(
				l.id,
				'全',
				V,
				judgeCoverageMedian(
					recs.map((r) => r.metrics),
					refAll,
					LIM
				)
			);
			motionRows(l.id, V, recs);
			if (l.trial) for (const r of rows.slice(from)) r.trial = true;
		}
	}
	if (SELF)
		for (const r of rows)
			if (!r.ok && ABSOLUTE.includes(r.q))
				Object.assign(r, { ok: true, note: '試作の値（絶対の線を試作そのものが割る）' });
	await browser.close();
	mkdirSync(dirname(OUT), { recursive: true });
	writeFileSync(OUT, JSON.stringify(rows, null, '\t') + '\n');
	const line = (r: Row) =>
		`${r.lesson}\t${r.step}\t${r.vp}\t${r.q}\t${r.prod}\t${r.proto}${r.why ? `\t${r.why}` : ''}`;
	// 試し：落ちても公開は止めない。結果を CI の注記（notice。誰でも読める）に出し、全て通ったら done.ts の DONE へ移す
	const trial = rows.filter((r) => r.trial);
	if (trial.length) {
		const tb = trial.filter((r) => !r.ok);
		const names = [...new Set(trial.map((r) => r.lesson))].join('・');
		const head = `試し ${names}：${trial.length - tb.length}/${trial.length} 項目が通った（公開は止めない）`;
		console.log(head);
		for (const r of tb.slice(0, 200)) console.log(`  ${line(r)}`);
		if (process.env.GITHUB_ACTIONS)
			for (const a of annotations('試し', [head, ...tb.map(line)], 4000, 9, 'notice'))
				console.log(a);
	}
	const gated = rows.filter((r) => !r.trial);
	const bad = gated.filter((r) => !r.ok);
	const byQ: Record<string, [number, number]> = {};
	for (const r of gated) {
		const k = (byQ[r.q] ??= [0, 0]);
		k[0]++;
		if (!r.ok) k[1]++;
	}
	console.log(
		'試作と比べる（Q-1〜Q-8）：' +
			Object.entries(byQ)
				.map(([q, [n, b]]) => `${q} ${n - b}/${n}`)
				.join('  ')
	);
	const notes = rows.filter((r) => r.note);
	if (notes.length) {
		console.log(
			`試作の値（試作そのものが絶対の線を割る所。本番には線をそのまま当てる）：${notes.length} 件`
		);
		for (const r of notes.slice(0, 60))
			console.log(
				`  ${r.lesson}	${r.step}	${r.vp}	${r.q}	${r.prod}	${r.proto}${r.why ? `	${r.why}` : ''}`
			);
	}
	if (bad.length) {
		console.log('落ちた物（レッスン・ステップ・窓・Q・本番・試作または線）：');
		for (const r of bad.slice(0, 200)) console.log(`  ${line(r)}`);
		if (bad.length > 200) console.log(`  ほか ${bad.length - 200} 件（${OUT}）`);
		// CI では落ちた物を注記にも出す（Actions の記録はログインが要るが、注記は誰でも読める。直す手がかり）
		if (process.env.GITHUB_ACTIONS)
			for (const a of annotations('試作と比べる', bad.map(line))) console.log(a);
		process.exit(1);
	}
	console.log(`全て通った（${gated.length} 項目。${OUT}）`);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
