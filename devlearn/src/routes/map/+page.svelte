<script lang="ts">
	// 地図：分野とレッスンの一覧。どのレッスンも、いつでも開ける（ロックは無い）。
	import { resolve } from '$app/paths';
	import { FIELDS } from '#lib/content/fields.ts';
	import { lessons } from '#lib/content/lessons.ts';
	import { isDone, mapSamples } from '#lib/learn3/done.ts';

	const levels = ['初級', '中級', '上級'];
	let { data } = $props();

	const stepsOf = (id: string) => mapSamples().find((entry) => entry.id === id)?.steps;
	const old = new Map(lessons.map((l) => [l.id, l]));
	const row = (id: string, title: string, no?: number) => {
		const l = old.get(id);
		const steps = stepsOf(id) ?? l?.explain.length;
		// 新しい画面だけの物は、旧版の段（初級・中級・上級）を持たない
		const meta = [
			no === undefined ? '' : `第 ${no} 回`,
			l ? levels[l.level - 1] : '',
			steps ? `${steps} ステップ` : ''
		];
		return { id, title, meta: meta.filter(Boolean).join(' ・ ') };
	};
	const byField = $derived(
		FIELDS.map((f) => ({
			...f,
			// AI は、目次の「回」の番号の順（ai-map.ts）。旧版には回の番号を出さない
			lessons:
				f.id === 'ai'
					? data.ai.map((l) => row(l.id, l.title, l.done ? l.n : undefined))
					: lessons.filter((l) => l.field === f.id).map((l) => row(l.id, l.title))
		}))
	);
</script>

<svelte:head>
	<title>地図 | devlearn</title>
</svelte:head>

<h1>地図</h1>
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
							{#if !isDone(l.id)}<span class="old" title="新しい画面で書き直すまでの画面">旧版</span
								>{/if}
							<span class="meta">{l.meta}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/each}
</div>

<style>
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
