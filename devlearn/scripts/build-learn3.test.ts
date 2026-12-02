import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	assemble,
	coreSegmentOk,
	coreNames,
	frozenSha,
	hostCssOk,
	readText
} from './build-learn3.ts';

const SRC = 'docs/prototype/learn/learn11-src';

describe('assemble（learn-standard.md 22.2）', () => {
	it('shell.html の /*JS*/ を core ＋ ext ＋ host ＋ レッスン ＋ start(); に、host.css を </style> の直前に', () => {
		const html = assemble({
			shell: '<style>a{}</style><script>\n/*JS*/\n</script>',
			core: 'const A = 1; // $& $1 は置き換えの記号として読まない',
			ext: 'E',
			host: 'H',
			hostCss: '.dl-host x{}',
			lessons: ['L1', 'L2']
		});
		expect(html).toBe(
			'<style>a{}\n.dl-host x{}\n</style><script>\nconst A = 1; // $& $1 は置き換えの記号として読まない\nE\nH\nL1\nL2\nstart();\n\n</script>'
		);
	});

	it('試作の build.py と同じ組み立てなら、試作 4 本の頁は learn11.html と同じ', () => {
		const t = (f: string) => readText(`${SRC}/${f}`);
		const html = assemble({
			shell: t('shell.html'),
			core: t('core.js'),
			ext: null,
			host: null,
			hostCss: null,
			lessons: ['tcp.js', 'k8s.js', 'mem.js', 'stat.js'].map(t)
		});
		expect(html).toBe(readText('docs/prototype/learn/learn11.html'));
	});
});

describe('coreSegmentOk（core.js を 1 文字も変えない）', () => {
	const core = readText(`${SRC}/core.js`);
	const shell = readText(`${SRC}/shell.html`);
	it('組み立てた頁の中の core.js の部分の sha256 が凍結の値と同じ', () => {
		const html = assemble({ shell, core, ext: 'E', host: 'H', hostCss: '', lessons: ['L'] });
		expect(coreSegmentOk(html)).toBe(true);
	});
	it('core.js を 1 文字でも変えたら落ちる', () => {
		const html = assemble({
			shell,
			core: core.replace('const $', 'const  $'),
			ext: '',
			host: '',
			hostCss: '',
			lessons: []
		});
		expect(coreSegmentOk(html)).toBe(false);
	});
	it('凍結の値は FROZEN.sha256 から読む', () => {
		expect(frozenSha('docs/prototype/learn/learn11-src/core.js')).toMatch(/^[0-9a-f]{64}$/);
	});
});

describe('足してよい物の決まり（22.3）', () => {
	it('ext.js は core.js の名前を定め直さない・代入しない', () => {
		const names = coreNames(readText(`${SRC}/core.js`));
		expect(names).toContain('drawObj');
		expect(names).toContain('LESSONS');
		const ext = readFileSync('src/learn3/ext.js', 'utf8');
		for (const n of names) {
			const re = new RegExp(
				`(^|[^.\\w$])(function\\s+|const\\s+|let\\s+|var\\s+|class\\s+)?${n.replace(/\$/g, '\\$')}\\s*=(?!=)`,
				'm'
			);
			const def = new RegExp(`(function|const|let|var|class)\\s+${n.replace(/\$/g, '\\$')}\\b`);
			if (!['PJ', 'LIFT', 'ISOK', 'UIK', 'INK', 'NOW', 'HOV'].includes(n))
				expect(re.test(ext) || def.test(ext), n).toBe(false);
		}
	});
	it('host.css の選び方は全て .dl-host で始まる', () => {
		expect(hostCssOk(readFileSync('src/learn3/host.css', 'utf8'))).toEqual([]);
		expect(hostCssOk('.dl-host a{} b{} .dl-host c, d{}')).toEqual(['b', 'd']);
	});
});
