<script lang="ts">
	import { examples, one, unknown, train, predict, type Example, type Model } from './digits';
	let data = $state<Example[]>([]);
	let model = $state<Model | null>(null);
	let selected = $state(0);
	let input = $state<number[]>([]);
	let changed = $state(false);
	let previous = $state<string | null>(null);
	let report = $state('');
	const result = $derived(model ? predict(model, input) : null);
	const missing = $derived(!data.some((e) => e.label === 0) || !data.some((e) => e.label === 1));
	const empty = $derived(!input.includes(1));
	const answer = $derived(
		!result || empty ? '―' : result.label === null ? '保留' : String(result.label)
	);
	function reset() {
		data = examples.map((e) => ({ ...e, pixels: [...e.pixels] }));
		model = null;
		selected = 0;
		input = [...unknown];
		changed = false;
		previous = null;
		report = '';
	}
	reset();
	function learn() {
		if (missing) return;
		previous = result && !empty ? answer : null;
		model = train(data);
		changed = false;
		report = '見本から、0と1の平均の形を作りました。';
	}
	function edit() {
		changed = true;
		report = model
			? '見本を変更しました。もう一度学習するまで、判定には前の形を使います。'
			: '見本を変更しました。「学習する」を押してください。';
	}
	function choose(pixels: number[]) {
		input = [...pixels];
		previous = null;
	}
	function toggle(i: number) {
		if (selected === 0) {
			input[i] = 1 - input[i];
			previous = null;
		} else {
			const row = data[selected - 1].pixels;
			row[i] = 1 - row[i];
			edit();
		}
	}
	const drawing = $derived(selected === 0 ? input : data[selected - 1].pixels);
</script>

{#snippet grid(pixels: number[])}
	<span class="grid" aria-hidden="true"
		>{#each pixels as v, i (i)}<i style:opacity={v}></i>{/each}</span
	>
{/snippet}

<div class="lab">
	<div class="bar">
		<h2>数字を教えてみよう</h2>
		<button onclick={reset}>最初に戻す</button>
	</div>
	<h3>1. 見本と正解を渡す</h3>
	<p>まずはこの4枚で「学習する」を押しましょう。数字の下にある「正解」は、人が教える答えです。</p>
	<div class="samples">
		{#each data as e, i (i)}
			<div>
				<button
					class="preview"
					aria-label={`見本${i + 1}を編集`}
					aria-pressed={selected === i + 1}
					onclick={() => (selected = i + 1)}>{@render grid(e.pixels)}</button
				>
				<label
					>正解
					<select aria-label={`見本${i + 1}の正解`} bind:value={e.label} onchange={edit}
						><option value={0}>0</option><option value={1}>1</option></select
					>
				</label>
			</div>
		{/each}
	</div>
	<div class="bar actions">
		<button class="primary" disabled={missing} onclick={learn}
			>{model ? '学習し直す' : '学習する'}</button
		>
		<button
			onclick={() => {
				for (const e of data) e.label = e.label === 0 ? 1 : 0;
				edit();
			}}>正解をすべて逆にする</button
		>
	</div>
	<p aria-live="polite">{missing ? '0と1の見本を少なくとも1枚ずつ用意してください。' : report}</p>
	{#if model}
		<div class="model">
			<strong>学習した形</strong>
			{#each model as shape, i (i)}<div>{@render grid(shape)}{i}の平均</div>{/each}
		</div>
	{/if}
	<h3>2. 初めて見る数字を判定する</h3>
	<p>マスを押すと、塗ったり消したりできます。見本を直すときは上の4枚から選びます。</p>
	<div class="workspace">
		<div>
			<label
				>描く場所
				<select bind:value={selected}
					><option value={0}>判定する絵</option>{#each data.keys() as i (i)}<option value={i + 1}
							>見本 {i + 1}</option
						>{/each}</select
				>
			</label>
			<div class="board">
				{#each drawing as v, i (i)}
					<button
						aria-label={`${Math.floor(i / 5) + 1}行${(i % 5) + 1}列`}
						aria-pressed={v === 1}
						onclick={() => toggle(i)}
					></button>
				{/each}
			</div>
			<div class="tools">
				{#each ['0', '1', '消す'] as text, i (text)}
					<button
						onclick={() => {
							const pixels = i === 0 ? unknown : i === 1 ? one : Array(35).fill(0);
							if (selected) {
								data[selected - 1].pixels = [...pixels];
								edit();
							} else choose(pixels);
						}}>{text}</button
					>
				{/each}
			</div>
		</div>
		<div class="result">
			<div class="comparison">
				{@render grid(input)}<span>→</span>
				<div>AI の答え<strong>{answer}</strong></div>
			</div>
			{#if !model}<p>上の「学習する」を押すと、見本にないこの絵を判定します。</p>
			{:else if empty}<p>判定する絵を描いてください。</p>
			{:else if result}
				<p>{changed ? '変更前の形と比べています。' : '数字を描き変えるたびに判定します。'}</p>
				{#each result.distances as distance, i (i)}
					<div class="score">{i}とのずれ <strong>{Number(distance.toFixed(2))}</strong></div>
				{/each}
				<p>
					{result.label === null
						? 'ずれが同じなので、今回は答えを保留します。'
						: `ずれが小さいのは${answer}のほうです。`}
				</p>
				{#if previous !== null}<p>学習し直す前は「{previous}」、今は「{answer}」です。</p>{/if}
			{/if}
		</div>
	</div>
	<h3>3. 正解を逆に教えたら？</h3>
	<p>「最初に戻す」→「学習する」→「正解をすべて逆にする」→「学習し直す」の順に押してみましょう。</p>
	<p>
		同じ絵なのに答えが変わるのは、どの形を何と呼ぶかを見本から学ぶためです。誤った正解を教えると、その誤りも学びます。
	</p>
</div>

<style>
	.lab {
		padding: clamp(16px, 3vw, 32px);
		border: 1px solid var(--line);
		border-radius: 18px;
		background: white;
		min-width: 0;
	}
	h2,
	h3,
	p {
		margin: 0;
		color: inherit;
	}
	h2 {
		font-size: 1.3rem;
	}
	h3 {
		font-size: 1.1rem;
		margin-top: 1.3rem;
	}
	p {
		margin-top: 0.45rem;
	}
	.bar,
	.model,
	.model > div,
	.comparison,
	.tools,
	.score,
	label {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		flex-wrap: wrap;
	}
	.samples {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
		margin: 14px 0;
	}
	.samples label {
		justify-content: center;
		margin-top: 6px;
		font-size: 14px;
		gap: 4px;
	}
	button,
	select {
		border: 1px solid #b4cac5;
		color: #163f3a;
		background: white;
		border-radius: 8px;
		min-height: 40px;
		cursor: pointer;
		padding: 6px 12px;
		font: inherit;
	}
	button:hover,
	button[aria-pressed='true'] {
		border-color: var(--sea);
		background: #dcf7ed;
	}
	button:focus-visible,
	select:focus-visible {
		outline: 3px solid #c96a19;
		outline-offset: 2px;
	}
	.preview {
		width: 100%;
		display: grid;
		place-items: center;
		padding: 10px 3px;
	}
	.grid,
	.board {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 2px;
		width: 48px;
		background: #eaf2ef;
	}
	.grid i,
	.board button {
		aspect-ratio: 1;
		background: var(--sea);
		border-radius: 1px;
	}
	.actions {
		justify-content: flex-start;
	}
	button.primary {
		background: var(--sea);
		color: white;
		font-weight: bold;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.model {
		margin-top: 16px;
		background: #f1f7f5;
		padding: 12px;
		border-radius: 12px;
	}
	.workspace {
		display: grid;
		grid-template-columns: minmax(155px, 1fr) 1.2fr;
		gap: 18px;
		margin-top: 18px;
	}
	.workspace label {
		font-size: 0.9rem;
		justify-content: center;
	}
	.board {
		width: min(100%, 210px);
		margin: 10px auto;
		gap: 3px;
		background: white;
	}
	.board button {
		min-height: 0;
		padding: 0;
		border-radius: 4px;
		background: #edf3f1;
	}
	.board button[aria-pressed='true'] {
		background: var(--sea);
	}
	.result {
		align-self: center;
		background: #f5f8f7;
		border-radius: 16px;
		padding: 18px;
	}
	.comparison {
		justify-content: space-around;
	}
	.comparison strong {
		display: block;
		color: var(--sea);
		font-size: 2rem;
		text-align: center;
	}
	.score {
		border-bottom: 1px solid #c6d6d3;
		padding: 6px 0;
	}
	.tools {
		justify-content: center;
	}
	@media (max-width: 520px) {
		.workspace {
			grid-template-columns: 1fr;
		}
		.samples {
			gap: 4px;
		}
		.samples select {
			padding: 4px 8px;
		}
		.model {
			font-size: 0.83rem;
		}
	}
</style>
