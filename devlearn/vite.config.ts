import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { execFileSync } from 'node:child_process';
import { newScreenPath } from './src/lib/learn3/done.ts';

// 配信されたコミットの ID。CI では GITHUB_SHA、手元では git から取る。
function commitId(): string {
	if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
	try {
		return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
	} catch {
		return '';
	}
}

export default defineConfig({
	define: {
		__COMMIT__: JSON.stringify(commitId()),
		// 組み立てた時刻。画面に出すだけで、状態を決める処理には使わない。
		__BUILT_AT__: JSON.stringify(new Date().toISOString())
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			prerender: {
				// 新しい画面のレッスン（done.ts）の頁は vite build の後に scripts/build-learn3.ts が lesson/<id>.html に組み立てる（D-28）。
				// 地図などからのリンクを辿った時は、まだ無いので飛ばす。それ以外の 404 は今までどおり失敗にする
				handleHttpError: ({ path, message }) => {
					if (newScreenPath(path)) return;
					throw new Error(message);
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
