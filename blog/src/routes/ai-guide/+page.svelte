<script lang="ts">
	import { posts } from '../../lib/posts';
	import { resolve } from '$app/paths';
	const lessons = posts
		.filter((p) => p.series === 'ai-dev')
		.sort((a, b) => parseInt(a.slug.split('/')[1]) - parseInt(b.slug.split('/')[1]));
	const parts = [
		'AI 開発環境の全体像',
		'コンピューターの基礎技術',
		'AI・LLM の基礎と内部構造',
		'ローカル LLM 環境の構築',
		'Codex と AI エージェントの構築',
		'実践的な AI 開発と自動化',
		'企業導入・設計・提案'
	];
	const chapters = [
		{ start: 1, part: 1, title: '完成した環境を見てみよう', end: 8 },
		{ start: 9, part: 2, title: 'コンピューターの内部構造', end: 14 },
		{ start: 15, part: 2, title: 'Windows と OS', end: 20 },
		{ start: 21, part: 2, title: 'ファイル・フォルダ・拡張子', end: 30 },
		{ start: 31, part: 2, title: 'コマンドとプログラムの実行', end: 37 },
		{ start: 38, part: 2, title: 'プログラムの実行環境', end: 43 },
		{ start: 44, part: 3, title: 'AI とは何か', end: 49 },
		{ start: 50, part: 3, title: 'LLM が文章を生成する仕組み', end: 56 },
		{ start: 57, part: 3, title: 'モデルの性能と必要な機器', end: 62 },
		{ start: 63, part: 3, title: 'AI の限界と評価方法', end: 67 },
		{ start: 68, part: 4, title: 'ネットワークの基礎', end: 74 },
		{ start: 75, part: 4, title: 'API とデータ通信', end: 80 },
		{ start: 81, part: 4, title: 'Strata とローカル LLM', end: 88 },
		{ start: 89, part: 4, title: '三つのモデルを一枚の GPU で使う', end: 95 },
		{ start: 96, part: 5, title: 'ChatGPT と Codex', end: 101 },
		{ start: 102, part: 5, title: '設定ファイルと指示ファイル', end: 107 },
		{ start: 108, part: 5, title: 'MCP の仕組み', end: 114 },
		{ start: 115, part: 5, title: 'プラグイン・スキル・フック', end: 122 },
		{ start: 123, part: 5, title: '複数の AI による役割分担', end: 127 },
		{ start: 128, part: 6, title: 'Git・GitHub・バージョン管理', end: 133 },
		{ start: 134, part: 6, title: 'ブログを構成する技術', end: 139 },
		{ start: 140, part: 6, title: 'devlearn と AI 自動開発', end: 146 },
		{ start: 147, part: 6, title: '運用・保守・改善', end: 150 },
		{ start: 151, part: 7, title: '企業導入の提案と検証', end: 165 }
	];
</script>

<svelte:head><title>ゼロから学ぶAI開発環境の学習目次 | techcurrypan</title></svelte:head>
<main id="guide">
	<p class="label">学習目次 ／ 全 7 部・24 章・{lessons.length} 回</p>
	<h1>ゼロから学ぶAI開発環境</h1>
	<p>
		手元の PC
		に質問を入力してから、答えが返るまでに何が起きるのか。仕組みを図で追い、最後に自分の職場で使える導入提案書にまとめます。
	</p>
	<nav aria-label="部を選ぶ">
		{#each parts as part, i (part)}
			<a href={'#part-' + (i + 1)}><span>第 {i + 1} 部</span>{part}</a>
		{/each}
	</nav>
	<p>
		初めての方は第 1 回から順にどうぞ。拡張子を調べるなら<a href="#chapter-4">第 4 章</a
		>、モデルの切り替えは<a href="#chapter-14">第 14 章</a>、提案書の記入例は<a href="#chapter-24"
			>第 24 章</a
		>から読めます。
	</p>
	{#each parts as part, i (part)}
		<h2 id={'part-' + (i + 1)}><small>第 {i + 1} 部</small>{part}</h2>
		{#each chapters as ch, j (ch.start)}
			{#if ch.part === i + 1}
				<section id={'chapter-' + (j + 1)}>
					<h3>第 {j + 1} 章 {ch.title}</h3>
					<ol start={ch.start}>
						{#each lessons.slice(ch.start - 1, ch.end) as post (post.slug)}
							<li>
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- The slug comes from the generated post index. -->
								<a href={resolve('/blog') + '/' + post.slug}
									>{post.title.replace(/^.*?\(\d+\)\s*/, '')}</a
								>
							</li>
						{/each}
					</ol>
				</section>
			{/if}
		{/each}
		<a href="#guide" class="back">↑ 学習目次に戻る</a>
	{/each}
</main>

<style>
	main {
		max-width: 54rem;
		margin: auto;
		padding: 2rem 1rem 5rem;
		line-height: 1.85;
		overflow-wrap: anywhere;
	}
	h1,
	h2,
	h3 {
		line-height: 1.5;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(1.55rem, 4vw, 2.3rem);
		margin: 0.5rem 0 1rem;
	}
	.label,
	small,
	span {
		color: var(--accent);
		font-weight: 600;
		font-size: 0.9rem;
	}
	nav {
		margin: 2rem 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
		gap: 0.5rem;
	}
	nav a {
		display: grid;
		grid-template-columns: 4rem 1fr;
		align-items: center;
		border: 1px solid var(--line);
		padding: 0.65rem 0.85rem;
		border-radius: 0.55rem;
		background: var(--surface);
	}
	nav a,
	li a {
		color: var(--ink);
		text-decoration: none;
	}
	nav a:hover,
	li a:hover {
		background: var(--accent-soft);
		color: var(--accent);
		text-decoration: underline;
	}
	section,
	h2 {
		scroll-margin-top: 4.5rem;
	}
	small {
		display: block;
		margin-bottom: 0.25rem;
	}
	h2 {
		font-size: 1.45rem;
		margin: 3rem 0 0;
		padding: 1rem 1.25rem;
		border-left: 3px solid var(--accent);
		background: var(--accent-soft);
	}
	h3 {
		font-size: 1.14rem;
		margin: 1.7rem 0 0.45rem;
	}
	ol {
		padding-left: 3rem;
	}
	li::marker {
		font-family: var(--mono);
		color: var(--ink-soft);
		font-size: 0.9rem;
	}
	li a {
		display: block;
		padding: 0.5rem;
		border-bottom: 1px solid var(--line);
	}
	.back {
		font-size: 0.875rem;
	}
</style>
