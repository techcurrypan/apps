import { readdirSync, readFileSync } from 'node:fs';
import { Linter } from 'eslint';
import { expect, it } from 'vitest';

// レッスンの JavaScript が、どこにも無い名前を使っていないかを確かめる。
// 前のレッスンを写した時の名前の残りは、図の始まりの一瞬だけ「エラー」になり、時刻を選んで撮る確かめでは見つからない（ai-023 の SENT）。

const DIR = 'src/learn3/lessons';
const shared = [
	'docs/prototype/learn/learn11-src/core.js',
	'src/learn3/ext.js',
	'src/learn3/host.js'
]
	.map((p) => readFileSync(p, 'utf8'))
	.join('\n');
const inBrowser = new Set(['document', 'window', 'performance', 'requestAnimationFrame']);
const isShared = (n: string) =>
	new RegExp(
		`(?:function\\s+|(?:const|let|var|,)\\s*)${n.replace('$', '\\$')}\\s*(?:[=,;(]|$)`,
		'm'
	).test(shared);

it.each(readdirSync(DIR).filter((f) => f.endsWith('.js')))(
	'%s は、共通の画面にも自分の中にも無い名前を使わない',
	(file) => {
		const found = new Linter()
			.verify(readFileSync(`${DIR}/${file}`, 'utf8'), {
				languageOptions: { ecmaVersion: 'latest', sourceType: 'script' },
				rules: { 'no-undef': 'error' }
			})
			.map((m) => /'(.+?)' is not defined/.exec(m.message)?.[1] ?? m.message);
		expect([...new Set(found)].filter((n) => !inBrowser.has(n) && !isShared(n))).toEqual([]);
	}
);
