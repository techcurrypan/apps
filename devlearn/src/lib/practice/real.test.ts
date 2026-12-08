import { describe, expect, it } from 'vitest';
import { READERS, checkReal, realTools } from './real.ts';

describe('READERS（本物で確かめる：貼った出力の形をブラウザの中で読む。mastery-standard.md 9.4・L-6）', () => {
	it('readCurlVerbose：つながった行と、答えの状態の行があれば合う', () => {
		const ok = [
			'*   Trying 93.184.215.14:80...',
			'* Connected to example.com (93.184.215.14) port 80',
			'> GET / HTTP/1.1',
			'< HTTP/1.1 200 OK'
		].join('\n');
		expect(READERS.readCurlVerbose!(ok).ok).toBe(true);
		const no = READERS.readCurlVerbose!('curl: (7) Failed to connect to example.com port 81');
		expect(no.ok).toBe(false);
		expect(no.why).toMatch(/Connected/);
	});
	it('readKubectlPods：Pod の表の見出しと、Running の行が 1 つ以上あれば合う', () => {
		const ok =
			'NAME                   READY   STATUS    RESTARTS   AGE\nweb-7d9f-abcde   1/1     Running   0          10s';
		expect(READERS.readKubectlPods!(ok).ok).toBe(true);
		expect(READERS.readKubectlPods!('No resources found in default namespace.').ok).toBe(false);
	});
});

describe('realTools（docs/tools.md の「本物で確かめる道具（無料・アカウント不要）」の表）', () => {
	it('表の 1 列目の道具の名前を読む', () => {
		const md =
			'## 5. 本物で確かめる道具（無料・アカウント不要）\n\n| 道具 | ライセンス | 確認日 | 公式の出典 |\n|---|---|---|---|\n| curl | curl | 2026-12-08 | https://curl.se/ |\n| kind | Apache-2.0 | 2026-12-08 | https://kind.sigs.k8s.io/ |\n\n## 6. 次\n| x | y |';
		expect(realTools(md)).toEqual(['curl', 'kind']);
	});
});

describe('checkReal（検査 63）', () => {
	const real = {
		tool: 'curl',
		steps: ['curl -v http://example.com/ を打つ'],
		read: 'readCurlVerbose',
		fails: [{ when: 'Could not resolve host と出た', next: '名前を打ち間違えていないか見る' }],
		undo: ['作ったファイルは無い。何も戻さなくてよい']
	};
	const run = (r: unknown, tools = ['curl']) => {
		const out: string[] = [];
		checkReal(r as Parameters<typeof checkReal>[0], tools, (w, m) => out.push(`${w} ${m}`));
		return out;
	};
	it('手順・読む関数・失敗と次の一手・戻す手順・表にある道具がそろえば通る', () => {
		expect(run(real)).toEqual([]);
	});
	it('どれかが欠けると落ちる', () => {
		expect(run({ ...real, steps: [] }).length).toBe(1);
		expect(run({ ...real, read: 'readNothing' }).length).toBe(1);
		expect(run({ ...real, fails: [] }).length).toBe(1);
		expect(run({ ...real, fails: [{ when: 'x', next: '' }] }).length).toBe(1);
		expect(run({ ...real, undo: [] }).length).toBe(1);
		expect(run(real, ['kind']).length).toBe(1);
	});
});
