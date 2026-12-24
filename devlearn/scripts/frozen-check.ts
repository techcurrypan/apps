// 試作 learn11 と、試作と比べるテストの線（limits.json）が変わっていないかを確かめる（D-28）。
// 1 つでも違えば失敗で終わり、公開を止める。この 2 つを変える時は利用者の承認が要る（docs/decisions.md D-28）。
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const MANIFEST = 'docs/prototype/learn/FROZEN.sha256';
// 一覧そのものの sha256。一覧を書き換えて通すことを防ぐ。CLAUDE.md 第 9 章と docs/decisions.md D-28 にも同じ値がある
const MANIFEST_SHA256 = '1cd66438e0e85897e48fdc23e30e883185824ba0297a342696d48c0c79aec855';

// 改行を LF にそろえてから数える（Windows で取り出しても同じ値になる）
function sha256(path: string): string {
	const text = readFileSync(join(root, path)).toString('utf8').replace(/\r\n/g, '\n');
	return createHash('sha256').update(text, 'utf8').digest('hex');
}

const errors: string[] = [];
if (!existsSync(join(root, MANIFEST))) {
	errors.push(`${MANIFEST} が無い`);
} else {
	if (sha256(MANIFEST) !== MANIFEST_SHA256) errors.push(`${MANIFEST} が書き換えられた`);
	const lines = readFileSync(join(root, MANIFEST), 'utf8')
		.split(/\r?\n/)
		.filter((l) => l.trim() !== '');
	for (const line of lines) {
		const m = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
		if (!m) {
			errors.push(`読めない行: ${line}`);
			continue;
		}
		const want = m[1] ?? '';
		const path = m[2] ?? '';
		if (!existsSync(join(root, path))) errors.push(`${path} が無い`);
		else if (sha256(path) !== want) errors.push(`${path} が変わった`);
	}
}

if (errors.length > 0) {
	for (const e of errors) console.error(`試作の凍結: ${e}`);
	console.error(
		'試作と最低線の見本 learn13・limits.json は変えない（D-28・D-37）。git で元に戻してからやり直す。'
	);
	process.exit(1);
}
console.log(
	'試作の凍結: 試作 learn11・learn12・最低線の見本 learn13 と limits.json は変わっていない。'
);
