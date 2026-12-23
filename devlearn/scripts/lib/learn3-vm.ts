// レッスンのファイル（src/learn3/lessons/<id>.js）を node:vm で読み、LESSONS の中身を取り出す（plan.md 10-Q 手順 7・learn-standard.md 22.3）。
// 頁と同じ順で、凍結した core.js（docs/prototype/learn/learn11-src/）→ ext.js → レッスンのファイルを読む。core.js は変えない。
// document・window などは、読み込みの時に触られても何でも受け流す小さな代わりを渡す（検査 70 だけは、各ステップの最後の場面を描かせて、図の中の札を数える）
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import type { RawLesson } from '../../src/lib/learn3/check-file.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const CORE = join(ROOT, 'docs/prototype/learn/learn11-src/core.js');
const EXT = join(ROOT, 'src/learn3/ext.js');
const DIR = join(ROOT, 'src/learn3/lessons');

/** 頁の DOM の代わり（core.js が読み込みの時に触る物を、何でも受け流す） */
const stub = (): unknown =>
	new Proxy(function () {}, {
		get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : stub()),
		apply: () => stub(),
		set: () => true
	});

/** src/learn3/lessons にあるレッスンのファイルの ID */
export function lessonFileIds(): string[] {
	return readdirSync(DIR)
		.filter((f) => f.endsWith('.js'))
		.map((f) => f.slice(0, -3))
		.sort();
}

/** 1 本のレッスンのファイルを読み、LESSONS に入った 1 本を返す */
export function loadLessonFile(id: string): RawLesson {
	const ctx: Record<string, unknown> = {
		console,
		document: stub(),
		window: stub(),
		localStorage: stub(),
		matchMedia: stub(),
		location: stub(),
		getComputedStyle: stub(),
		addEventListener() {},
		requestAnimationFrame() {},
		performance: { now: () => 0 }
	};
	vm.createContext(ctx);
	const src = [
		readFileSync(CORE, 'utf8'),
		readFileSync(EXT, 'utf8'),
		readFileSync(join(DIR, `${id}.js`), 'utf8'),
		';globalThis.__L = LESSONS;',
		';globalThis.__last = (i) => { const s = LESSONS[0].steps[i]; S.step = i; sceneTo(s.layout, true); return String(s.draw(s.dur)); };'
	].join('\n');
	vm.runInContext(src, ctx, { filename: `${id}.js` });
	const ls = ctx.__L as RawLesson[];
	if (!Array.isArray(ls) || ls.length !== 1)
		throw new Error(`${id}.js は LESSONS に 1 本のレッスンを入れる（${ls?.length ?? 0} 本）`);
	const l = ls[0] as RawLesson;
	l.last = ctx.__last as (i: number) => string;
	return l;
}
