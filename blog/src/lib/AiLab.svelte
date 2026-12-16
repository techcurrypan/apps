<script lang="ts">
	let { cost = false }: { cost?: boolean } = $props();
	const tasks = ['資料の整理', '複数ファイルの修正', '短い関数の作成'];
	const models = ['Qwen4', 'Flash-Next', 'Inkling'];
	let choice = $state(0);
	let hours = $state(40);
	let watts = $state(180);
	let rate = $state(30);
	let energy = $derived((watts * hours) / 1000);
</script>

<figure class="fig lab">
	{#if cost}
		<div class="inputs">
			<label
				>追加の消費電力 <b>{watts} W</b><input
					type="range"
					min="0"
					max="600"
					step="10"
					bind:value={watts}
				/></label
			>
			<label
				>月の稼働時間 <b>{hours} 時間</b><input
					type="range"
					min="0"
					max="720"
					step="5"
					bind:value={hours}
				/></label
			>
			<label
				>電気の単価 <b>{rate} 円/kWh</b><input
					type="range"
					min="0"
					max="60"
					bind:value={rate}
				/></label
			>
			<output aria-live="polite"
				>月 {Number(energy.toFixed(2))} kWh 約 {Math.round(energy * rate).toLocaleString('ja-JP')} 円</output
			>
			<button
				type="button"
				onclick={() => {
					watts = 180;
					hours = 40;
					rate = 30;
				}}>例の数値に戻す</button
			>
		</div>
		<figcaption>
			追加電気代の試算。数値を動かしても保存や送信はしない。PC 代と契約料は別に計上する。
		</figcaption>
	{:else}
		<div class="tasks">
			{#each tasks as task, i (task)}<button
					type="button"
					aria-pressed={choice === i}
					onclick={() => (choice = i)}>{task}</button
				>{/each}
		</div>
		<svg
			viewBox="0 0 356 389"
			role="img"
			aria-label={'ブラウザからは Open WebUI、Codex からは MCP 経由で ' +
				models[choice] +
				' を選択。Codex はクラウドとも通信する。'}
		>
			<rect x="182" y="2" width="166" height="42" rx="7" class="fig-box" />
			<text class="fig-t" x="265" y="20">クラウドの AI</text><text class="fig-t-s" x="265" y="36"
				>Astra</text
			>
			<rect
				x="1"
				y="68"
				width="354"
				height="319"
				rx="10"
				fill="none"
				stroke="var(--ink-dim)"
				stroke-dasharray="4 4"
			/>
			<text class="fig-t-s" x="63" y="86">Windows PC</text>
			<path class="fig-a" d="M265 44v52m-4-5 4 5 4-5M261 49l4-5 4 5" />
			{#each [['ブラウザ', 'Open WebUI', 'ポート 3000'], ['Codex CLI', 'MCP サーバー', '依頼を取り次ぐ']] as c, i (c[0])}
				<g transform={'translate(' + (i ? 265 : 91) + ' 96)'}>
					<rect x="-77" width="154" height="34" rx="6" class="fig-box" /><text class="fig-t" y="22"
						>{c[0]}</text
					>
					<path d="M0 34v21" class="fig-a" /><path d="M-4 49h8L0 55Z" class="fig-ah" />
					<rect x="-77" y="55" width="154" height="46" rx="6" class="fig-box" />
					<text y="74" class="fig-t">{c[1]}</text><text y="91" class="fig-t-s">{c[2]}</text>
					<path d="M0 101v24" class="fig-a" /><path d="M-4 119h8L0 125Z" class="fig-ah" />
				</g>
			{/each}
			<rect x="9" y="221" width="338" height="82" rx="7" class="fig-box" />
			<text x="178" y="240" class="fig-t-s">Strata の接続先を一つ選ぶ</text>
			{#each models as m, i (m)}
				<g transform={'translate(' + (70 + i * 108) + ' 248)'}>
					<rect
						x="-50"
						width="100"
						height="47"
						rx="5"
						class={choice === i ? 'fig-box-a' : 'fig-box'}
					/>
					<text class="fig-t" y="19">{m}</text><text class="fig-m" y="37">{8080 + i}</text>
				</g>
			{/each}
			<path class="fig-accent-l" d={'M' + (70 + choice * 108) + ' 295v37'} />
			<path class="tip" d={'M' + (70 + choice * 108) + ' 338l-5-7h10Z'} />
			<rect x="10" y="338" width="336" height="37" rx="6" class="fig-box-a" />
			<text x="178" y="362" class="fig-accent-t">GPU で推論中 {models[choice]}</text>
		</svg>
		<div class="result" aria-live="polite">
			{tasks[choice]}なら {models[choice]}（{8080 + choice}）
		</div>
		<figcaption>
			作業を選ぶと、この環境の担当例が青くなる。点線の中は自分の
			PC。下向きの矢印は依頼の流れで、返事は逆にたどる。図の操作で実機は動かない。
		</figcaption>
	{/if}
</figure>

<style>
	.lab {
		max-width: 640px;
		margin-inline: auto;
	}
	text {
		text-anchor: middle;
	}
	.lab svg {
		max-width: 480px;
	}
	.tip {
		fill: var(--accent);
	}
	.tasks {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
		justify-content: center;
		margin: 0.35rem 0 1.1rem;
	}
	button {
		font: inherit;
		font-size: 0.87rem;
		padding: 0.4rem 0.7rem;
		border: 1px solid var(--line);
		color: var(--ink);
		background: var(--bg);
		border-radius: 0.45rem;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		color: var(--accent);
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.result,
	output {
		text-align: center;
		color: var(--accent);
		font-weight: 600;
		margin-top: 0.5rem;
		font-size: 0.95rem;
	}
	.inputs {
		display: grid;
		max-width: 27rem;
		margin: auto;
		gap: 0.7rem;
		font-size: 0.96rem;
	}
	.inputs b {
		float: right;
	}
	input {
		display: block;
		width: 100%;
		accent-color: var(--accent);
		margin: 0.55rem 0;
	}
	output {
		font-size: 1.2rem;
	}
	.inputs button {
		justify-self: center;
	}
</style>
