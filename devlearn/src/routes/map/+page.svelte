<script lang="ts">
	// 地図：分野とレッスンの一覧。どのレッスンも、いつでも開ける（ロックは無い）。
	import { resolve } from '$app/paths';
	import { FIELDS } from '#lib/content/fields.ts';
	import { lessons } from '#lib/content/lessons.ts';
	import { isDone, mapSamples } from '#lib/learn3/done.ts';

	const levels = ['初級', '中級', '上級'];
	const byField = FIELDS.map((f) => ({
		...f,
		lessons: lessons.filter((l) => l.field === f.id)
	}));
</script>

<svelte:head>
	<title>地図 | devlearn</title>
</svelte:head>

<h1>地図</h1>
<p><a href={resolve('/ai')}>AI 実験室で予測・分類・検索を試す</a></p>
<p>どのレッスンも、いつでも、どこからでも開ける。前提は推奨として示すだけ。</p>
<p class="town">
	<a href={resolve('/town')} aria-keyshortcuts="G">街で遊ぶ：学んだ手を、みなと町の要望で使う</a>
</p>

<section class="samples" aria-labelledby="samples">
	<h2 id="samples">見本：新しい画面のレッスン</h2>
	<ul>
		{#each mapSamples() as l (l.id)}
			<li><a href={resolve('/lesson/[id]', { id: l.id })}>{l.title}</a></li>
		{/each}
	</ul>
	<p class="meta">ほかのレッスンは、新しい画面で書き直すまで「旧版」の画面で開く。</p>
</section>

<div class="fields">
	{#each byField as f (f.id)}
		<section aria-labelledby="f-{f.id}">
			<h2 id="f-{f.id}">{f.name}</h2>
			{#if f.lessons.length === 0}
				<p class="none">まだ書かれていない</p>
			{:else}
				<ul>
					{#each f.lessons as l (l.id)}
						<li>
							<a href={resolve('/lesson/[id]', { id: l.id })}>{l.title}</a>
							{#if l.id === 'ai-001'}
								<span class="mission">第1回・体験つき</span>
								<span class="meta">AIに任せる仕事と、人が確かめることを試す</span>
							{:else}
								{#if !isDone(l.id)}<span class="old" title="新しい画面で書き直すまでの画面"
										>旧版</span
									>{/if}
								<span class="meta">{levels[l.level - 1]} ・ {l.explain.length} ステップ</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/each}
</div>

<style>
	.mission {
		display: inline-block;
		background: #d9f4e9;
		color: #075a51;
		padding: 1px 7px;
		border-radius: 6px;
		font-size: 0.82rem;
		font-weight: 700;
	}
	.town a {
		font-weight: 700;
	}
	.samples {
		margin-bottom: var(--dl-space-3);
	}
	.old {
		display: inline-block;
		margin-left: var(--dl-space-1);
		padding: 0 6px;
		border: 1px solid var(--dl-border);
		border-radius: 6px;
		color: var(--dl-text-muted);
		font-size: var(--dl-text-small);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--dl-space-3);
	}
	section {
		background: var(--dl-surface);
		border: 1px solid var(--dl-border);
		border-radius: var(--dl-radius-box);
		padding: var(--dl-space-4);
	}
	ul {
		margin: 0;
		padding-left: var(--dl-space-5);
	}
	.meta,
	.none {
		display: block;
		color: var(--dl-text-muted);
		font-size: var(--dl-text-small);
	}
</style>
