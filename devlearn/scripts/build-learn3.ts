// 学習画面の頁を組み立てる（learn-standard.md 第 22.2。D-28）。試作の build.py と同じ組み立て：
//   shell.html の /*JS*/ を「core.js ＋ ext.js ＋ host.js ＋ レッスンのファイル ＋ start();」に置き換え、host.css を </style> の直前に足す。
// core.js と shell.html は凍結した物（docs/prototype/learn/learn11-src/）を読んで使う。写しを作らない・直さない。
// 組み立てた頁の中の core.js の部分の sha256 を、凍結の値（FROZEN.sha256）と比べる。違えば失敗で終わる。
//   npx tsx scripts/build-learn3.ts [置き場（既定 .svelte-kit/cloudflare）]   npm run build の vite build の後に走る
// 出す物：<置き場>/lesson/<id>.html（done.ts のレッスン）・<置き場>/trial/<id>.html（done.ts の試し）と <置き場>/_proto/<題>.html（試作の 4 本。Q-8 で使う）
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DONE, TRIAL, trialPath } from '../src/lib/learn3/done.ts';

const SRC = 'docs/prototype/learn/learn11-src';
const CORE = `${SRC}/core.js`;
const MANIFEST = 'docs/prototype/learn/FROZEN.sha256';
export const PROTO_IDS = ['tcp', 'k8s', 'mem', 'stat'] as const;

/** 改行を LF にそろえて読む（frozen-check.ts と同じ数え方） */
export const readText = (p: string): string => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');

export type Parts = {
	shell: string;
	core: string;
	ext: string | null;
	host: string | null;
	hostCss: string | null;
	lessons: string[];
};

/** 組み立て。置き換えは関数で渡す（core.js の中の $& などを置き換えの記号として読まない） */
export function assemble(p: Parts): string {
	const js =
		[p.core, p.ext, p.host, ...p.lessons].filter((x): x is string => x !== null).join('\n') +
		'\nstart();\n';
	let html = p.shell.replace('/*JS*/', () => js);
	if (p.hostCss !== null) {
		const i = html.indexOf('</style>');
		html = html.slice(0, i) + `\n${p.hostCss}\n` + html.slice(i);
	}
	return html;
}

/** FROZEN.sha256 に書いた、その物の sha256 */
export function frozenSha(path: string): string {
	for (const line of readText(MANIFEST).split('\n')) {
		const m = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
		if (m && m[2] === path) return m[1] ?? '';
	}
	throw new Error(`${MANIFEST} に ${path} が無い`);
}

/** 組み立てた頁の中の core.js の部分（<script> の直後から core.js の長さ）の sha256 が凍結の値と同じか */
export function coreSegmentOk(html: string): boolean {
	const start = html.indexOf('<script>\n');
	if (start < 0) return false;
	const len = readText(CORE).length;
	const seg = html.slice(start + '<script>\n'.length, start + '<script>\n'.length + len);
	return sha256(seg) === frozenSha(CORE);
}

/** core.js の一番外の名前（function・const・let・var・class。1 行に並べた const a = …, b = … の 2 つ目からは数えない） */
export function coreNames(core: string): string[] {
	const out = new Set<string>();
	for (const m of core.matchAll(
		/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm
	))
		if (m[1]) out.add(m[1]);
	return [...out];
}

/** host.css の選び方のうち .dl-host で始まらない物（@ の行は見ない） */
export function hostCssOk(css: string): string[] {
	const bad: string[] = [];
	const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
	for (const m of text.matchAll(/([^{}]+)\{/g)) {
		const sel = (m[1] ?? '').trim();
		if (sel.startsWith('@')) continue;
		for (const s of sel.split(',').map((x) => x.trim()))
			if (s && !s.startsWith('.dl-host')) bad.push(s);
	}
	return bad;
}

function main() {
	const out = process.argv[2] ?? '.svelte-kit/cloudflare';
	if (!existsSync(out)) throw new Error(`${out} が無い（vite build の後に走らせる）`);
	const base = {
		shell: readText(`${SRC}/shell.html`),
		core: readText(CORE),
		ext: readText('src/learn3/ext.js'),
		host: readText('src/learn3/host.js'),
		hostCss: readText('src/learn3/host.css')
	};
	const bad = hostCssOk(base.hostCss);
	if (bad.length) throw new Error(`host.css の選び方は .dl-host で始める: ${bad.join(' ')}`);
	const pages: [string, string][] = [];
	for (const p of PROTO_IDS)
		pages.push([`_proto/${p}.html`, assemble({ ...base, lessons: [readText(`${SRC}/${p}.js`)] })]);
	for (const d of DONE)
		pages.push([
			`lesson/${d.id}.html`,
			assemble({ ...base, lessons: [readText(`src/learn3/lessons/${d.id}.js`)] })
		]);
	// 試し（done.ts の TRIAL）：CI で測るだけの頁。/lesson/<id> は古い画面のまま
	for (const d of TRIAL)
		pages.push([
			trialPath(d.id),
			assemble({ ...base, lessons: [readText(`src/learn3/lessons/${d.id}.js`)] })
		]);
	for (const [name, html] of pages) {
		if (!coreSegmentOk(html)) throw new Error(`${name} の中の core.js が凍結の値と違う`);
		const path = join(out, name);
		mkdirSync(join(path, '..'), { recursive: true });
		writeFileSync(path, html);
	}
	console.log(
		`学習画面の頁: ${pages.length} 枚（${pages.map((p) => p[0]).join('・')}）。core.js は凍結の値と同じ`
	);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
