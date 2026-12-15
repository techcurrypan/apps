<script lang="ts">
	let {
		kind,
		caption,
		rows = [],
		title = ''
	}: {
		kind: 'compare' | 'gpu' | 'flow' | 'map' | 'cost' | 'route';
		caption: string;
		title?: string;
		rows?: string[][];
	} = $props();
	const models = ['待機', 'Qwen4', 'Flash-Next', 'Inkling'];
	const memory = [1916, 10886, 10935, 9143];
	let selected = $state(0);
	let previous = $state(0);
	let step = $state(0);
	const stages = [
		'Flash-Next で初回実装',
		'Flash-Next で修正',
		'Astra · medium',
		'Astra · high',
		'Astra · xhigh'
	];
</script>

<figure class="fig migration">
	{#if title}<div class="heading">{title}</div>{/if}
	{#if kind === 'compare'}
		<div class="pair">
			{#each [['移行前', 'Claude Code', 'Claude Opus', 'CLAUDE.md'], ['移行後', 'Codex CLI', 'GPT-6.3 Astra', 'AGENTS.md']] as col, i (col[0])}
				<svg viewBox="0 0 200 322" role="img" aria-label={col.join('、')}>
					<text x="100" y="18" class="fig-t">{col[0]}</text>
					<rect x="5" y="34" width="190" height="58" rx="8" class={i ? 'fig-box-a' : 'fig-box'} />
					<text x="100" y="54" class="fig-t-s">クラウドで判断</text>
					<text x="100" y="77" class="fig-t">{col[2]}</text>
					<path d="M100 92v40m-5-5 5 5 5-5M95 97l5-5 5 5" class="fig-a" />
					<rect
						x="1"
						y="113"
						width="198"
						height="207"
						rx="10"
						fill="none"
						stroke="var(--ink-dim)"
						stroke-dasharray="4 4"
					/>
					<text x="28" y="131" class="fig-t-s">PC</text>
					<rect x="12" y="140" width="176" height="62" rx="6" class={i ? 'fig-box-a' : 'fig-box'} />
					<text x="100" y="163" class="fig-t">{col[1]}</text>
					<text x="100" y="186" class="fig-m">{col[3]}</text>
					<path d="M100 202v44m-5-5 5 5 5-5M95 207l5-5 5 5" class="fig-a" />
					<text x="131" y="228" class="fig-t-s">MCP</text>
					<rect x="12" y="251" width="176" height="55" rx="6" class="fig-box" />
					<text x="100" y="272" class="fig-t">Strata</text>
					<text x="100" y="292" class="fig-t-s">ローカル LLM</text>
				</svg>
			{/each}
		</div>
	{:else if kind === 'gpu'}
		<div class="controls">
			{#each models as name, i (name)}<button
					type="button"
					aria-pressed={selected === i}
					onclick={() => {
						if (i !== selected) {
							previous = selected;
							selected = i;
						}
					}}>{name}</button
				>{/each}
		</div>
		<div aria-live="polite">
			<div class="state">
				{previous ? models[previous] + ' を解放 → ' : ''}{selected
					? models[selected] + ' をロード'
					: '全モデル未ロード'}
			</div>
			<svg
				viewBox="0 0 340 112"
				role="img"
				aria-label={'GPU 使用量 ' + memory[selected] + ' MiB、全体 12282 MiB'}
			>
				{#each models.slice(1) as name, i (name)}
					<rect
						x={i * 115 + 1}
						y="3"
						width="108"
						height="42"
						rx="5"
						class={selected === i + 1 ? 'fig-box-a' : 'fig-box'}
					/>
					<text x={55 + i * 115} y="20" class="fig-t">{name}</text>
					<text x={55 + i * 115} y="36" class="fig-t-s"
						>{selected === i + 1 ? '使用中' : '待機'}</text
					>
					{#if selected === i + 1}<path
							d={'M' + (55 + i * 115) + ' 45v17l-4-4m4 4 4-4'}
							class="fig-accent-l"
						/>{/if}
				{/each}
				<rect x="1" y="67" width="338" height="15" rx="3" fill="var(--line)" />
				<rect
					x="1"
					y="67"
					width={(338 * memory[selected]) / 12282}
					height="15"
					rx="3"
					fill="var(--accent)"
					class="bar"
				/>
				<text x="170" y="104" class="fig-t"
					>GPU {memory[selected].toLocaleString('ja-JP')} / 12,282 MiB</text
				>
			</svg>
		</div>
	{:else if kind === 'route'}
		<ol>
			{#each stages as stage, i (stage)}<li
					class:current={step === i}
					aria-current={step === i ? 'step' : undefined}
				>
					{stage}<span>{step === i ? '担当' : step > i ? '未解決' : ''}</span>
				</li>{/each}
		</ol>
		<div class="controls">
			<button type="button" disabled={step === 4} onclick={() => step++}>解決しなかったら</button
			><button type="button" onclick={() => (step = 0)}>最初に戻す</button>
		</div>
		<div class="state" aria-live="polite">
			{step === 4 ? 'ここで止めて再現条件を報告' : stages[step] + '。合格したら終了。'}
		</div>
	{:else if kind === 'cost'}
		<svg
			viewBox="0 0 340 132"
			role="img"
			aria-label="入力の95.9%がキャッシュ済み。残りは85,532トークン"
		>
			<text x="2" y="18" class="fig-t" style="text-anchor:start">累計入力 2,066,076</text>
			<rect
				x="2"
				y="32"
				width="336"
				height="28"
				rx="3"
				fill="var(--accent-soft)"
				stroke="var(--accent)"
			/>
			<rect x="324" y="32" width="14" height="28" fill="var(--accent)" />
			<text x="145" y="51" class="fig-accent-t">キャッシュ済み 95.9%</text>
			<path d="M331 60v22H210" class="fig-accent-l" />
			<text x="2" y="87" class="fig-t" style="text-anchor:start">キャッシュ外 85,532</text>
			<text x="2" y="120" class="fig-t-s" style="text-anchor:start">別に、出力 5,340 トークン</text>
		</svg>
	{:else}
		{#each rows as row, i (row)}
			<div class="line" class:map={kind === 'map'}>
				<b>{row[0]}</b>
				<svg viewBox="0 0 32 16" aria-hidden="true"
					><path d="M1 8h28m-7-6 7 6-7 6" class="fig-accent-l" /></svg
				>
				<span>{row[1]}</span>
			</div>
			{#if kind === 'flow' && i < rows.length - 1}<div class="down" aria-hidden="true">↓</div>{/if}
		{/each}
	{/if}
	<figcaption>{caption}</figcaption>
</figure>

<style>
	.migration {
		color: var(--ink);
		font-size: 0.93rem;
		line-height: 1.55;
	}
	.heading {
		font-weight: 700;
		margin-bottom: 1em;
		text-align: center;
		letter-spacing: 0.04em;
	}
	svg text {
		text-anchor: middle;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		max-width: 490px;
		margin: auto;
	}
	.controls {
		display: flex;
		justify-content: center;
		gap: 6px;
		flex-wrap: wrap;
	}
	button {
		border: 1px solid var(--line);
		background: var(--bg);
		border-radius: 6px;
		color: var(--ink);
		font: inherit;
		padding: 0.36rem 0.65rem;
		cursor: pointer;
	}
	button[aria-pressed='true'],
	button:hover:not(:disabled) {
		background: var(--accent-soft);
		color: var(--accent);
		border-color: var(--accent);
	}
	button:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.state {
		font-size: 0.88rem;
		text-align: center;
		margin: 1em 0;
		color: var(--ink-soft);
	}
	.line {
		display: grid;
		grid-template-columns: minmax(0, 2fr) 26px minmax(0, 3fr);
		align-items: center;
		gap: 0.65rem;
		padding: 0.7em 0.5em;
		border-radius: 6px;
		background: var(--bg);
		overflow-wrap: anywhere;
	}
	.line b {
		color: var(--accent);
		text-align: right;
	}
	.line.map {
		background: none;
		border-radius: 0;
	}
	.line.map + .map {
		border-top: 1px solid var(--line);
	}
	.down {
		text-align: center;
		color: var(--ink-dim);
	}
	.migration ol {
		margin: 0 auto 1em;
		max-width: 390px;
		padding: 0;
		list-style: none;
		counter-reset: step;
	}
	.migration li {
		counter-increment: step;
		display: flex;
		gap: 0.65em;
		align-items: center;
		color: var(--ink-soft);
		padding: 0.55em;
		border-left: 3px solid var(--line);
		margin: 0;
	}
	li::before {
		content: counter(step);
		font-family: var(--mono);
		color: var(--ink-soft);
	}
	.migration .current {
		color: var(--accent);
		border-color: var(--accent);
		background: var(--accent-soft);
		font-weight: bold;
	}
	li span {
		margin-left: auto;
		font-size: 0.78rem;
	}
	@media (max-width: 520px) {
		.pair {
			grid-template-columns: 1fr;
			max-width: 230px;
		}
		.line {
			gap: 0.4rem;
			grid-template-columns: minmax(0, 2fr) 16px minmax(0, 3fr);
			font-size: 0.84rem;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transition: width 0.35s;
		}
	}
</style>
