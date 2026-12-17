<script lang="ts">
	import { posts } from '../../lib/posts';
	import { resolve } from '$app/paths';

	const parts = [
		{ id: 1, title: 'PCと作業環境', start: 1 },
		{ id: 2, title: '推論と通信', start: 6 },
		{ id: 3, title: 'ローカル環境の構築', start: 11 },
		{ id: 4, title: '開発支援の連携', start: 16 },
		{ id: 5, title: '実践と導入判断', start: 21 }
	];

	const lessons = $derived(
		posts
			.filter((p) => /^ai-dev[/][0-9]{2}-/.test(p.slug))
			.sort((a, b) => a.slug.localeCompare(b.slug))
	);
</script>

<svelte:head>
	<title>ゼロから学ぶAI開発環境 目次</title>
</svelte:head>

<main id="guide">
	<p class="label">
		全5部・25回：PCと作業環境（1〜5）／推論と通信（6〜10）／ローカル環境の構築（11〜15）／開発支援の連携（16〜20）／実践と導入判断（21〜25）
	</p>
	<h1>ゼロから学ぶAI開発環境</h1>
	<p>PC環境からローカル構築、開発支援、実践導入までを5部25回で学ぶ学習目次です。</p>
	<nav aria-label="部を選ぶ">
		{#each parts as part, i (part)}
			<a href={'#part-' + (i + 1)}><span>第 {i + 1} 部</span>{part.title}</a>
		{/each}
	</nav>
	{#each parts as part, i (part)}
		<h2 id={'part-' + (i + 1)}><small>第 {i + 1} 部</small>{part.title}</h2>
		<section id="chapter-{part.id}">
			<ol start={part.start}>
				{#each lessons.slice((part.id - 1) * 5, part.id * 5) as post (post.slug)}
					<li>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- The slug comes from the generated post index. -->
						<a href={resolve('/blog') + '/' + post.slug}
							>{post.title.replace(/^.*?\(\d+\)\s*/, '')}</a
						>
					</li>
				{/each}
			</ol>
			<a class="back" href="#guide">目次に戻る</a>
		</section>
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
	h2 {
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
