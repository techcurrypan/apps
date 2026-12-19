<script lang="ts">
	import { onMount } from 'svelte';
	import ScanScene from './ScanScene.svelte';
	import { examples, train, predict, unknown } from './digits';
	let { practice }: { practice: () => void } = $props();
	const thick = '00100011100110001010011100111000100'.split('').map(Number);
	const extra = '00100011100101001010010100111000100'.split('').map(Number);
	const model = train(examples);
	const revised = train([...examples, { label: 0, pixels: extra }]);
	const first = predict(model, unknown),
		miss = predict(model, thick),
		fixed = predict(revised, thick);
	const fmt = (n: number) => String(Number(n.toFixed(2)));
	const steps = [
		[
			'課題',
			'100枚の申込書を名簿に写す',
			'手書きの電話番号を一桁ずつ読んで入力するのは大変です。どの部分をコンピューターに任せられるでしょうか。',
			'今回は、字を見て数字を見分ける仕事に注目します。'
		],
		[
			'切り出し',
			'紙を画像にする',
			'申込書をスキャンします。電話番号の欄から、先頭の一文字を切り出します。',
			'切り出したのは線の形が写った画像です。まだ何の数字かは判定していません。'
		],
		[
			'マス目',
			'線の形を数で表す',
			'画像を横5列、縦7行に区切ります。各マスの中心に線があれば1、なければ0と記録します。こうすると、絵を35個の数で表せます。',
			'ここでの1は「線がある」という印です。読み取った答えではありません。'
		],
		[
			'学習',
			'正解つきの見本から学ぶ',
			'申込書の字はいったん脇に置きます。別に用意した0と1の見本を、同じ数字どうしで重ねます。2枚とも線があれば濃く、1枚だけなら薄くなります。',
			'見本から平均の形を作るのが、今回の「学習」です。できた2つの形をまとめて「モデル」と呼びます。'
		],
		[
			'比較',
			'最初の一文字に戻ろう',
			'申込書の字を、学習した2つの形と比べます。同じ位置のマスの濃さが違うほど「ずれ」が大きくなります。',
			'上の行から順に違いを足していきます。棒が短いのはどちらでしょう。'
		],
		[
			'判定',
			'どちらの形に近い？',
			'0と1のうち、ずれが小さいほうを名簿に入れる候補にします。このように、学習したモデルを使って新しい入力に答えを出すことを「推論」といいます。',
			'ずれは形の違いを表す数です。正解する確率ではありません。'
		],
		[
			'誤読',
			'太いペンで書いたら？',
			'別の人が書いた数字を試します。本人に確認した正解は0です。線が太く、真ん中の空白がほとんどつぶれています。',
			'今のモデルが選べるのは0と1だけです。自動で登録する前に、人が原本と照らし合わせる理由がここにあります。'
		],
		[
			'改善',
			'別の見本を加えて学び直す',
			'太い線の0をもう1枚、見本に加えます。0の平均の形を作り直し、さっき読み間違えた字をもう一度判定します。',
			'直ったのはこの1件です。ほかの人の字でも試し、以前は読めた1を間違えないかも確かめましょう。'
		]
	];
	let step = $state(0),
		progress = $state(0),
		playing = $state(false),
		speed = $state(1);
	let reduced = $state(false);
	const phase = (a: number, b: number) => Math.min(1, Math.max(0, (progress - a) / (b - a)));
	const input = $derived(step >= 6 ? thick : unknown);
	const shapes = $derived(step === 7 ? revised : model);
	const result = $derived(step === 7 ? fixed : step === 6 ? miss : first);
	const moving = $derived(
		step === 4 ? phase(0, 0.9) : step === 7 ? phase(0.42, 0.82) : phase(0.06, 0.72)
	);
	const rows = $derived(Math.min(7, Math.floor(moving * 8)));
	const reveal = $derived(step >= 5 && progress >= 0.84);
	const caption = $derived(
		step === 3
			? progress < 0.5
				? '同じ正解の見本を重ねます'
				: '濃いマスほど、よく線が通る場所です'
			: step === 4
				? '比べた行　' + rows + ' / 7'
				: reveal
					? (step === 6
							? '読み間違い　'
							: step === 7
								? '学習し直した結果　'
								: '名簿に入れる候補　') + result.label
					: step === 7 && progress < 0.42
						? '新しい見本から、0の形を更新します'
						: step >= 5
							? '2つのずれを比べます'
							: steps[step][1]
	);
	let last = 0;
	let stage: HTMLDivElement;
	function go(i: number, focusScene = true) {
		if (focusScene && stage.getBoundingClientRect().top < 0)
			stage.scrollIntoView({ block: 'start' });
		step = i;
		progress = reduced ? 1 : 0;
		playing = !reduced;
		last = 0;
	}
	function toggle() {
		if (progress >= 1) progress = 0;
		playing = !playing;
		last = 0;
	}
	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		go(0, false);
	});
	$effect(() => {
		if (!playing) return;
		let id: number;
		function tick(t: number) {
			if (last) progress = Math.min(1, progress + (Math.min(100, t - last) * speed) / 6100);
			last = t;
			if (progress >= 1) playing = false;
			else id = requestAnimationFrame(tick);
		}
		id = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(id);
	});
</script>

{#snippet tile(pixels: number[], x: number, y: number, scale: number, ink: string, until = 7)}
	<g transform={`translate(${x} ${y}) scale(${scale})`}>
		<rect x="-7" y="-7" width="84" height="112" rx="9" fill="white" stroke="#bad3cd" />
		{#each pixels as v, i (i)}
			<rect
				x={14 * (i % 5)}
				y={14 * Math.floor(i / 5)}
				width="13"
				height="13"
				rx="2.4"
				fill="#e5eeec"
			/>
			{#if i < until * 5}<rect
					x={14 * (i % 5)}
					y={14 * Math.floor(i / 5)}
					width="13"
					height="13"
					rx="2.4"
					fill={ink}
					opacity={v}
				/>{/if}
		{/each}
	</g>
{/snippet}

<section class="story" aria-label="手書き数字を読み取るアニメーション">
	<div class="stage" bind:this={stage}>
		<div class="top"><strong>{step + 1} / 8 · {steps[step][0]}</strong><span>{caption}</span></div>
		<div class="canvas">
			{#if step < 3}
				<ScanScene {step} {progress} />
			{:else}
				<svg viewBox="0 0 640 360" role="img" aria-label={steps[step][1] + '。' + caption}>
					{#if step === 3}
						{#each model as pattern, i (i)}
							{@const y = 48 + 166 * i}
							{@const merge = phase(i * 0.33, 0.45 + i * 0.33)}
							<text x="74" y={y + 57}>{i}の見本</text>
							<path
								d={`M155 ${y + 50} h300`}
								stroke="#83afa4"
								stroke-width="3"
								stroke-dasharray="6 7"
							/>
							<g opacity={1 - phase(0.72 + i * 0.12, 0.9 + i * 0.1)}>
								{@render tile(examples[i * 2].pixels, 155 + 315 * merge, y, 1, '#116457')}
								{@render tile(examples[i * 2 + 1].pixels, 285 + 185 * merge, y, 1, '#116457')}
							</g>
							<g opacity={phase(0.4 + i * 0.33, 0.55 + i * 0.33)}>
								{@render tile(pattern, 470, y, 1, '#005b50')}
								<text x="505" y={y - 20}>{i}の平均</text>
							</g>
						{/each}
					{:else}
						{@const update = step === 7 && progress < 0.42}
						<text x="109" y="43"
							>{update ? '追加する見本' : step >= 6 ? '太い字' : '申込書の字'}</text
						>
						{@render tile(update ? extra : input, 51, 88, 1.65, '#b44a18')}
						{#if update}
							<g opacity={1 - phase(0.3, 0.42)}>
								{@render tile(
									extra,
									76 + 228 * phase(0.02, 0.34),
									112 - 73 * phase(0.02, 0.34),
									0.93,
									'#006757'
								)}
							</g>
						{/if}
						{#each shapes as pattern, i (i)}
							{@const y = 51 + 153 * i}
							{@const d = pattern
								.slice(0, rows * 5)
								.reduce((sum, v, j) => sum + (input[j] - v) ** 2, 0)}
							<path
								d={`M191 168 C240 168 244 ${y + 48} 298 ${y + 48}`}
								stroke="#8bb6af"
								stroke-width="3"
								fill="none"
								stroke-dasharray="5 5"
							/>
							<text x="335" y={y - 19}>{i}の平均</text>
							{@render tile(update && i === 0 ? model[0] : pattern, 300, y, 1, '#005b50')}
							{#if !update}
								<text x="491" y={y + 32}>{i}とのずれ</text>
								<rect x="406" y={y + 48} width="205" height="14" rx="7" fill="#d6e4e2" />
								<rect
									x="406"
									y={y + 48}
									width={d * 10}
									height="14"
									rx="7"
									fill={reveal && result.label === i ? '#007565' : '#65808a'}
								/>
								<text x="503" y={y + 94}>{fmt(d)}</text>
								{#if moving < 1}
									<path d={`M291 ${y + 98 * moving}h88`} stroke="#d35b1c" stroke-width="4" />
								{/if}
							{/if}
						{/each}
						{#if !update && moving < 1}<path
								d={`M37 ${88 + 162 * moving}h144`}
								stroke="#d35b1c"
								stroke-width="4"
							/>{/if}
						{#if reveal}
							<rect
								x="18"
								y="286"
								width="220"
								height="55"
								rx="12"
								fill={step === 6 ? '#9e3e14' : '#006555'}
							/>
							<text x="128" y="321" fill="white"
								>{step === 7 ? miss.label + ' → ' + result.label : '判定　' + result.label}</text
							>
						{/if}
					{/if}
				</svg>
			{/if}
		</div>
		<div class="controls">
			<button class="play" onclick={toggle}
				>{playing ? 'Ⅱ 一時停止' : progress === 1 ? '↻ 再生' : '▶ 再生'}</button
			>
			<button
				aria-label="この場面を最初から再生"
				onclick={() => {
					progress = 0;
					last = 0;
					playing = true;
				}}>↺</button
			>
			<input
				aria-label="場面の再生位置"
				type="range"
				min="0"
				max="1"
				step=".001"
				bind:value={progress}
				oninput={() => (playing = false)}
			/>
			<select aria-label="再生速度" bind:value={speed}
				>{#each [0.5, 1, 1.5, 2] as s (s)}<option value={s}>{s}倍</option>{/each}</select
			>
		</div>
		<nav aria-label="図解の場面">
			{#each steps as scene, i (i)}
				<button class="step" aria-current={step === i ? 'step' : undefined} onclick={() => go(i)}
					>{i + 1}<span>{scene[0]}</span></button
				>
			{/each}
		</nav>
	</div>
	<aside>
		<div aria-live="polite">
			<strong>ステップ {step + 1} / 8</strong>
			<h2>{steps[step][1]}</h2>
			<p>{steps[step][2]}</p>
			<p class="tip">{steps[step][3]}</p>
			{#if reveal}<p class="answer">
					{step === 6 ? '正解は0ですが、' : ''}{fmt(result.distances[0])} と {fmt(
						result.distances[1]
					)} のうち、ずれが小さいのは「{result.label}」です。
				</p>{/if}
		</div>
		<div class="actions">
			<button disabled={step === 0} onclick={() => go(step - 1)}>← 戻る</button>
			<button class="next" onclick={() => (step === 7 ? practice() : go(step + 1))}
				>{step === 7 ? '自分で試す' : '次へ　' + steps[step + 1][0]} →</button
			>
		</div>
	</aside>
</section>

<style>
	.story {
		display: grid;
		grid-template-columns: minmax(0, 1.85fr) minmax(316px, 1fr);
		gap: 18px;
		align-items: start;
	}
	.stage,
	aside {
		min-width: 0;
		background: white;
		border: 1px solid #ccded9;
		border-radius: 18px;
		overflow: hidden;
	}
	.stage {
		position: sticky;
		top: 12px;
	}
	.top,
	.controls,
	.actions {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 14px 18px;
	}
	.top {
		min-height: 62px;
		justify-content: space-between;
	}
	.top span {
		text-align: right;
		font-weight: 600;
	}
	strong {
		color: #006557;
		white-space: nowrap;
	}
	.canvas {
		background:
			radial-gradient(#d3e4df 0.85px, transparent 1px) 0 0 / 17px 17px,
			#f0f7f5;
		aspect-ratio: 16/9;
	}
	svg {
		display: block;
		width: 100%;
		font:
			bold 22px 'Meiryo',
			sans-serif;
		text-anchor: middle;
		fill: #143c41;
	}
	button,
	select {
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		border: 1px solid #c7d9d5;
		background: white;
		color: #174544;
		border-radius: 9px;
		padding: 8px 12px;
		min-height: 42px;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.55;
	}
	button:hover:not(:disabled) {
		box-shadow: inset 0 0 0 2px #4fafa1;
	}
	.next,
	.play {
		background: #00695c;
		color: white;
		border-color: #00695c;
	}
	.play {
		min-width: 104px;
	}
	input {
		flex: 1;
		min-width: 28px;
		accent-color: #007568;
		cursor: pointer;
	}
	nav {
		display: grid;
		grid-template-columns: repeat(8, 1fr);
		border-top: 1px solid #dae7e3;
	}
	.step {
		padding: 9px 0;
		border: none;
		border-radius: 0;
		line-height: 1.55;
		font-size: 14px;
	}
	.step span {
		display: block;
		font-size: 13px;
	}
	.step[aria-current] {
		background: #dff1eb;
		color: #005347;
		box-shadow: inset 0 3px #00695c;
	}
	aside {
		padding: clamp(18px, 2vw, 32px);
		align-self: stretch;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	h2 {
		font-size: clamp(21px, 1.8vw, 29px);
		line-height: 1.45;
		margin: 0.5em 0;
	}
	p {
		margin: 1em 0;
	}
	.tip {
		background: #edf6f3;
		border-left: 4px solid #298778;
		padding: 14px 16px;
	}
	.actions {
		padding: 0;
		margin-top: 16px;
	}
	.next {
		flex: 1;
	}
	.answer {
		font-weight: bold;
		color: #006354;
	}
	@media (max-width: 960px) {
		.story {
			grid-template-columns: 1fr;
		}
		.stage {
			position: static;
		}
	}
	@media (max-width: 620px) {
		.top,
		.controls {
			padding: 9px;
			gap: 6px;
			font-size: 13px;
		}
		.top span {
			line-height: 1.5;
		}
		.step span {
			font-size: 12px;
		}
		nav {
			grid-template-columns: repeat(4, 1fr);
		}
		.step {
			padding: 5px 0;
		}
		.step span {
			display: inline;
			margin-left: 3px;
		}
		.play {
			min-width: 86px;
		}
		button,
		select {
			padding: 6px;
			font-size: 13px;
		}
		svg {
			font-size: 24px;
		}
	}
</style>
