<script lang="ts">
	import { onDestroy } from 'svelte';
	import { examples, unknown, train, predict } from './digits';

	const model = train(examples);
	const { label, distances } = predict(model, unknown);
	const labels = [0, 1] as const;
	const answer =
		label === null
			? '同じだけずれているので、答えを保留します。'
			: 'ずれが小さいのは「' + label + '」です。この絵を「' + label + '」と予測します。';
	const steps = [
		['0を学ぶ', '「0」の見本を重ねます。両方が塗られたマスは濃く、片方だけなら薄くなります。'],
		[
			'1を学ぶ',
			'「1」も同じ位置のマスを比べます。こうして覚えた二つの形が、見分ける手がかりです。'
		],
		[
			'比べる',
			'初めて見る絵と覚えた形を、同じ位置のマスごとに比べます。ずれが小さいほど似ています。'
		],
		['答える', answer]
	];
	const duration = 3000;
	let speed = $state(0.5);
	let step = $state(-1);
	let fraction = $state(0);
	let running = $state(false);
	let frame = 0;
	const finished = $derived(step === steps.length - 1 && fraction === 1);
	const scanned = $derived(Math.min(1, fraction * 1.25));

	function pause() {
		cancelAnimationFrame(frame);
		running = false;
	}
	onDestroy(() => {
		if (frame) pause();
	});

	function play(index?: number) {
		pause();
		if (index !== undefined || step < 0 || finished) {
			step = index ?? 0;
			fraction = 0;
		} else if (fraction === 1) {
			step++;
			fraction = 0;
		}
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			fraction = 1;
			return;
		}
		running = true;
		let last = performance.now();
		function tick(now: number) {
			fraction = Math.min(1, fraction + (Math.max(0, now - last) * speed) / duration);
			last = now;
			if (finished) {
				running = false;
				return;
			}
			if (fraction === 1) {
				step++;
				fraction = 0;
			}
			frame = requestAnimationFrame(tick);
		}
		frame = requestAnimationFrame(tick);
	}
</script>

{#snippet digit(pixels: number[], name: string, sweep = false)}
	<svg viewBox="0 0 54 74" role="img" aria-label={name}>
		{#each pixels as v, i (i)}
			<rect
				x={(i % 5) * 10 + 2.5}
				y={Math.floor(i / 5) * 10 + 2.5}
				width="9"
				height="9"
				rx="1.7"
				fill={v ? 'currentColor' : '#e6edeb'}
				opacity={v || 1}
			/>
		{/each}
		{#if sweep && scanned < 1}
			<rect
				x="1"
				y={1 + scanned * 70}
				width="52"
				height={72 - scanned * 70}
				fill="white"
				opacity=".85"
			/>
			<rect y={1 + scanned * 70} width="54" height="2" rx="1" fill="#d4541c" />
		{/if}
	</svg>
{/snippet}

<section class="story" aria-label="手書きの数字を見分ける仕組み">
	<div class="lesson">
		<h2><b>学習</b>見本から形を覚える</h2>
		{#each labels as n (n)}
			<div class="source" class:current={step === n}>
				<div class="samples">
					{#each examples.filter((e) => e.label === n) as sample, i (i)}
						<div>{@render digit(sample.pixels, n + 'の見本' + (i + 1))}</div>
					{/each}
				</div>
				<span class="arrow" aria-hidden="true">→</span>
				<div class="learned">{@render digit(model[n], '覚えた' + n + 'の形', step === n)}</div>
				<p><strong>「{n}」の形</strong>見本2枚の平均</p>
			</div>
		{/each}
		<p class="key"><i></i>2枚とも塗ったマス<i></i>1枚だけ塗ったマス</p>
	</div>
	<div class="lesson infer">
		<h2><b>推論</b>初めて見る絵を読み取る</h2>
		<div class="compare">
			<div class="input">{@render digit(unknown, '初めて見る数字', step === 2)}新しい絵</div>
			<div class="scores">
				<strong>覚えた形とのずれ</strong>
				{#each labels as n (n)}
					<div class="score" class:near={n === label}>
						<span>{n}</span>
						<div class="track">
							<div style:width={(distances[n] / Math.max(1, ...distances)) * 100 + '%'}></div>
						</div>
						<b>{distances[n]}</b>
					</div>
				{/each}
			</div>
			<div class="answer" class:current={step === 3}>
				答え
				<strong>{label ?? '保留'}</strong>
				{#if step === 3}
					<div style:width={scanned * 100 + '%'}></div>
				{/if}
			</div>
		</div>
		<p class="tip">棒が短いほど、見本の形に近いと分かります。</p>
	</div>
	<div class="controls">
		<div class="now" aria-live="polite">
			<b>いま</b>
			<p>
				{step < 0 ? '「再生」で、見本を覚えてから答えを出すまでを順に見られます。' : steps[step][1]}
			</p>
		</div>
		<div class="actions">
			<button class="play" onclick={() => (running ? pause() : play())}
				>{running ? 'Ⅱ 一時停止' : finished ? '↻ 再生' : step < 0 ? '▶ 再生' : '▶ 続き'}</button
			>
			{#each steps as item, i (i)}
				<button
					class="step"
					aria-pressed={step === i}
					title={item[0] + 'から再生'}
					aria-label={item[0] + 'から再生'}
					onclick={() => play(i)}>{i + 1}</button
				>
			{/each}
			<select aria-label="再生速度" bind:value={speed}>
				<option value={0.5}>0.5 倍</option><option value={1}>1 倍</option><option value={2}
					>2 倍</option
				>
			</select>
		</div>
	</div>
</section>

<style>
	.story {
		--teal: #006958;
		color: #15393c;
		background: #fff;
		border: 1px solid #d1e1db;
		border-radius: 18px;
		overflow: hidden;
		container-type: inline-size;
		color-scheme: light;
	}
	.lesson,
	.controls {
		padding: clamp(14px, 3cqw, 24px);
	}
	.lesson {
		background: #eef8f4;
	}
	h2,
	p {
		margin: 0;
		color: inherit;
	}
	h2,
	.now,
	.key,
	.actions {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	h2 {
		font-size: clamp(15px, 3cqw, 20px);
		line-height: 1.5;
		margin-bottom: 14px;
	}
	h2 b,
	.now b {
		font-size: 14px;
		padding: 4px 10px;
		border-radius: 7px;
		background: var(--teal);
		color: white;
		flex: none;
	}
	.source {
		display: grid;
		grid-template-columns: 2fr 0.58fr 1.1fr 1.55fr;
		gap: 2%;
		align-items: center;
		padding: 10px 4%;
		margin-top: 6px;
		border: 2px solid transparent;
		border-radius: 12px;
	}
	.current {
		border-color: var(--teal);
		background: #fff;
	}
	.samples {
		display: flex;
		gap: 10%;
		justify-content: center;
	}
	.samples div,
	.learned,
	.input svg {
		border-radius: 8px;
		background: white;
		box-shadow: 0 0 0 1px #cedfdb;
		padding: 5px;
	}
	.samples div {
		width: 45%;
		max-width: 79px;
	}
	svg {
		display: block;
		width: 100%;
	}
	.arrow {
		text-align: center;
		font: 600 clamp(22px, 5cqw, 36px)/1 system-ui;
		color: var(--teal);
	}
	.learned {
		width: 100%;
		max-width: 88px;
		color: var(--teal);
		justify-self: center;
	}
	.source p,
	.key,
	.input,
	.answer,
	.scores,
	.tip {
		font-size: clamp(12px, 2.25cqw, 15px);
		line-height: 1.6;
	}
	.source p {
		text-align: center;
	}
	.source strong,
	.answer strong {
		display: block;
		font-size: clamp(15px, 3.25cqw, 23px);
		color: var(--teal);
	}
	.key {
		justify-content: center;
		gap: 6px;
		margin-top: 12px;
	}
	i {
		width: 12px;
		height: 12px;
		background: var(--teal);
		border-radius: 2px;
	}
	i + i {
		opacity: 0.5;
		margin-left: 12px;
	}
	.infer {
		background: #fff;
		border-block: 1px solid #d6e4df;
	}
	.infer h2 b {
		background: #9e4514;
	}
	.compare {
		display: grid;
		grid-template-columns: 1fr 2.1fr 1fr;
		gap: 6%;
		align-items: center;
	}
	.input {
		text-align: center;
	}
	.input svg {
		max-width: 90px;
		margin: 0 auto 6px;
		color: #b24f16;
	}
	.score {
		display: flex;
		gap: 8px;
		align-items: center;
		margin-top: 8px;
		font-variant-numeric: tabular-nums;
	}
	.score span {
		font-weight: 700;
	}
	.track {
		flex: 1;
		background: #eef1f1;
		border-radius: 5px;
	}
	.track div {
		height: 11px;
		border-radius: 5px;
		background: #91a5aa;
	}
	.near {
		color: var(--teal);
	}
	.near .track div {
		background: var(--teal);
	}
	.answer {
		position: relative;
		overflow: hidden;
		text-align: center;
		border: 2px solid #c3e6d9;
		border-radius: 14px;
		padding: 10px 0;
		color: var(--teal);
		background: #e8f7ef;
	}
	.answer.current {
		border-color: var(--teal);
	}
	.answer strong {
		font: 750 clamp(26px, 7cqw, 54px)/1.1 system-ui;
	}
	.answer div {
		position: absolute;
		bottom: 0;
		height: 4px;
		background: var(--teal);
	}
	.tip {
		margin-top: 12px;
		text-align: center;
	}
	.now {
		font-size: 15px;
		min-height: 3.6em;
		align-items: flex-start;
		line-height: 1.65;
	}
	.now b {
		background: #e3f4ed;
		color: var(--teal);
	}
	.actions {
		margin-top: 12px;
		gap: clamp(4px, 1.2cqw, 9px);
		flex-wrap: wrap;
	}
	button,
	select {
		font-family: inherit;
		font-size: 14px;
		line-height: 1.5;
		font-weight: 600;
		color: inherit;
		cursor: pointer;
		border: 1px solid #c9d8d4;
		background: white;
		border-radius: 9px;
		min-height: 42px;
		padding: 5px 10px;
	}
	.play {
		background: var(--teal);
		color: white;
		border-color: var(--teal);
		min-width: 100px;
	}
	.step {
		min-width: 40px;
	}
	.step[aria-pressed='true'],
	.step:hover {
		background: #d8f4e8;
		border-color: var(--teal);
	}
	select {
		margin-left: auto;
	}
	:focus-visible {
		outline: 3px solid #cf621a;
		outline-offset: 2px;
	}
	@container (max-width:420px) {
		.source {
			padding: 8px 2%;
			gap: 1%;
		}
		.samples div,
		.learned,
		.input svg {
			padding: 2px;
		}
		.samples {
			gap: 6%;
		}
		.compare {
			grid-template-columns: 1fr 2.25fr 1fr;
			gap: 4%;
		}
		.key {
			gap: 3px;
			font-size: 11px;
		}
		i + i {
			margin-left: 4px;
		}
		.play,
		.step,
		select {
			font-size: 12px;
			min-width: 0;
			padding: 4px;
		}
		.step {
			flex: 1;
			min-width: 26px;
		}
		.score {
			gap: 4px;
		}
	}
</style>
