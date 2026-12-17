<script lang="ts">
	let { items, mode }: { items: string[]; mode: string } = $props();
</script>

<figure class="lesson-figure" data-mode={mode}>
	<p class="title">{items[0]}</p>

	{#if mode === 'steps'}
		<ol class="steps">
			{#each [1, 3, 5] as i (i)}
				<li>
					<span class="no">{(i + 1) / 2}</span>
					<span class="body">
						<strong>{items[i]}</strong>
						<small>{items[i + 1]}</small>
					</span>
				</li>
			{/each}
		</ol>
	{:else if mode === 'compare'}
		<div class="compare">
			{#each [1, 3, 5] as i (i)}
				<div class="col">
					<strong>{items[i]}</strong>
					<small>{items[i + 1]}</small>
				</div>
			{/each}
		</div>
	{:else}
		<div class="map">
			{#each [1, 3, 5] as i (i)}
				<div class="row">
					<span class="key">{items[i]}</span>
					<span class="arrow" aria-hidden="true">→</span>
					<span class="val">{items[i + 1]}</span>
				</div>
			{/each}
		</div>
	{/if}

	<figcaption>{items[7]}</figcaption>
</figure>

<style>
	.lesson-figure {
		margin: 0;
		padding: 0.9rem 1rem 0.8rem;
		border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
		border-radius: 0.75rem;
		background: color-mix(in srgb, currentColor 5%, transparent);
		color: inherit;
		line-height: 1.75;
		line-break: strict;
		overflow-wrap: break-word;
		word-break: normal;
		text-wrap: pretty;
		min-width: 0;
	}
	.title {
		margin: 0 0 0.65rem;
		font-weight: 700;
		font-size: 0.98rem;
		line-height: 1.55;
		letter-spacing: 0.02em;
	}
	figcaption {
		margin-top: 0.7rem;
		padding-top: 0.55rem;
		border-top: 1px dashed color-mix(in srgb, currentColor 28%, transparent);
		font-size: 0.82rem;
		opacity: 0.82;
	}
	strong {
		font-weight: 700;
	}
	small {
		display: block;
		opacity: 0.86;
		font-size: 0.82rem;
		line-height: 1.6;
	}

	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.55rem;
	}
	.steps li {
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr);
		gap: 0.55rem;
		align-items: start;
		position: relative;
		padding-left: 0.1rem;
	}
	.steps li:not(:last-child)::after {
		content: '';
		position: absolute;
		left: 0.78rem;
		top: 1.55rem;
		bottom: -0.55rem;
		width: 2px;
		background: color-mix(in srgb, currentColor 26%, transparent);
	}
	.no {
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font-size: 0.78rem;
		font-weight: 700;
		color: color-mix(in srgb, currentColor 92%, transparent);
		background: color-mix(in srgb, currentColor 14%, transparent);
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
	}
	.body {
		min-width: 0;
	}

	.compare {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.45rem;
	}
	.col {
		min-width: 0;
		padding: 0.55rem 0.5rem;
		border-radius: 0.55rem;
		background: color-mix(in srgb, currentColor 8%, transparent);
		border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	.col strong {
		display: block;
		font-size: 0.86rem;
		line-height: 1.5;
		margin-bottom: 0.25rem;
	}

	.map {
		display: grid;
		gap: 0.45rem;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.2fr);
		gap: 0.45rem;
		align-items: center;
		padding: 0.45rem 0.55rem;
		border-radius: 0.55rem;
		background: color-mix(in srgb, currentColor 7%, transparent);
		border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
	}
	.key,
	.val {
		min-width: 0;
		font-size: 0.86rem;
		line-height: 1.55;
	}
	.arrow {
		opacity: 0.75;
		font-weight: 700;
	}

	@media (max-width: 560px) {
		.compare {
			grid-template-columns: 1fr;
		}
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.2rem;
		}
		.arrow {
			display: none;
		}
	}
</style>
