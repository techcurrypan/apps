<script lang="ts">
	import { posts } from '../../lib/posts';
	import { resolve } from '$app/paths';

	const lessons = posts
		.filter((p) => /^ai-dev[/][0-9]{2}-/.test(p.slug))
		.sort((a, b) => a.slug.localeCompare(b.slug));

	const partNames = [
		'PCと作業環境',
		'推論と通信',
		'ローカル環境の構築',
		'開発支援の連携',
		'実践と導入判断'
	];
	const partColors = ['#2563eb', '#0d9488', '#dc2626', '#7c3aed', '#b45309'];

	const parts = partNames.map((name, i) => ({
		name,
		color: partColors[i],
		lessons: lessons.slice(i * 5, i * 5 + 5)
	}));

	function heading(title: string): string {
		return title.replace(/^ゼロから学ぶAI開発環境\s*\(\d+\)\s*/, '');
	}
</script>

<svelte:head>
	<title>ゼロから学ぶAI開発環境 | 目次</title>
</svelte:head>

<main id="guide">
	<header class="guide-head">
		<p class="kicker">目次</p>
		<h1>ゼロから学ぶAI開発環境</h1>
	</header>

	<nav class="toc" aria-label="部の目次">
		{#each parts as part, i (part.name)}
			<a href={`#part-${i + 1}`} style={`--c:${part.color}`}>
				<span class="toc-num">{String(i + 1).padStart(2, '0')}</span>
				<span class="toc-name">{part.name}</span>
			</a>
		{/each}
	</nav>

	{#each parts as part, i (part.name)}
		<section class="part" id={'part-' + (i + 1)} style={`--c:${part.color}`}>
			<div class="part-head">
				<span class="part-index">{String(i + 1).padStart(2, '0')}</span>
				<h2 id={'chapter-' + (i + 1)}>{part.name}</h2>
				<span class="part-rule" aria-hidden="true"></span>
			</div>
			<ol class="lessons">
				{#each part.lessons as post, j (post.slug)}
					<li>
						<a
							class="lesson"
							href={resolve(
								('/blog/' + post.slug) as Extract<
									import('$app/types').PageRouteId,
									`/blog/ai-dev/${number}-${string}`
								>
							)}
						>
							<span class="lesson-num">{String(i * 5 + j + 1).padStart(2, '0')}</span>
							<span class="lesson-body">
								<span class="lesson-title">{heading(post.title)}</span>
								<span class="lesson-summary">{post.summary}</span>
							</span>
						</a>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</main>

<style>
	main#guide {
		max-width: 52rem;
		margin: 0 auto;
		padding: 3rem 1.25rem 5rem;
		line-height: 1.8;
	}
	.guide-head {
		border-bottom: 1px solid currentColor;
		padding-bottom: 1.5rem;
		margin-bottom: 1.5rem;
	}
	.kicker {
		font-size: 0.75rem;
		letter-spacing: 0.3em;
		opacity: 0.6;
		margin: 0 0 0.5rem;
	}
	h1 {
		font-size: clamp(1.8rem, 5vw, 2.6rem);
		line-height: 1.3;
		margin: 0 0 0.75rem;
		letter-spacing: 0.02em;
	}

	.toc {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.5rem;
		margin-bottom: 3rem;
	}
	.toc a {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.6rem 0.5rem;
		border-top: 3px solid var(--c);
		text-decoration: none;
		color: inherit;
		transition: background 0.2s;
	}
	.toc a:hover {
		background: color-mix(in srgb, var(--c) 10%, transparent);
	}
	.toc-num {
		font-size: 0.7rem;
		font-weight: 700;
		color: var(--c);
		letter-spacing: 0.1em;
	}
	.toc-name {
		font-size: 0.8rem;
		font-weight: 600;
		line-height: 1.4;
	}
	.part {
		margin-bottom: 3.5rem;
		scroll-margin-top: 1rem;
	}
	.part-head {
		display: flex;
		align-items: baseline;
		gap: 1rem;
		border-bottom: 1px solid currentColor;
		padding-bottom: 0.75rem;
		margin-bottom: 1.25rem;
	}
	.part-index {
		font-size: 2.6rem;
		font-weight: 800;
		line-height: 1;
		color: var(--c);
		font-variant-numeric: tabular-nums;
	}
	h2 {
		font-size: 1.35rem;
		margin: 0;
		letter-spacing: 0.05em;
	}
	.part-rule {
		flex: 1;
		height: 1px;
		background: linear-gradient(to right, var(--c), transparent);
		align-self: center;
	}
	ol.lessons {
		list-style: none;
		padding: 0;
		margin: 0;
		counter-reset: none;
	}
	ol.lessons li {
		border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent);
	}
	ol.lessons li:last-child {
		border-bottom: none;
	}
	.lesson {
		display: grid;
		grid-template-columns: 3rem 1fr;
		gap: 0.75rem;
		padding: 1rem 0.25rem;
		text-decoration: none;
		color: inherit;
		transition: background 0.2s;
	}
	.lesson:hover {
		background: color-mix(in srgb, var(--c) 7%, transparent);
	}
	.lesson-num {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--c);
		letter-spacing: 0.1em;
		padding-top: 0.35rem;
		font-variant-numeric: tabular-nums;
	}
	.lesson-title {
		display: block;
		font-weight: 700;
		font-size: 1.05rem;
		line-height: 1.5;
	}
	.lesson-summary {
		display: block;
		margin-top: 0.35rem;
		font-size: 0.9rem;
		opacity: 0.75;
		line-height: 1.7;
	}
	:global([data-theme='dark']) .guide-head,
	:global([data-theme='dark']) .part-head {
		border-color: color-mix(in srgb, currentColor 25%, transparent);
	}
	@media (max-width: 640px) {
		.toc {
			grid-template-columns: repeat(2, 1fr);
		}
		.part-index {
			font-size: 1.9rem;
		}
		.lesson {
			grid-template-columns: 2.25rem 1fr;
			gap: 0.5rem;
		}
	}
</style>
