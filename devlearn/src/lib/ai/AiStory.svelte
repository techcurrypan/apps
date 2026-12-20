<script lang="ts">
	import { onMount } from 'svelte';
	import AiScene from './AiScene.svelte';
	let { practice }: { practice: () => void } = $props();
	const steps = [
		[
			'目的',
			'AIに何を任せられる？',
			'お弁当屋さんに、お客さんからのメールが続々と届きます。一通ずつ返事を書いていたら、仕込みが間に合いません。',
			'AI（人工知能）は、言葉を読み取る、文章を書くといった人の知的な働きをコンピューターで実現する技術です。返事の下書きはAIに任せ、送る前に自分で何を確かめればよいでしょうか。',
			'たくさんのメールにどう答える？',
			'AIが下書き、人が確認'
		],
		[
			'入出力',
			'AIに何を渡し、何を受け取る？',
			'「何時に開きますか？」というメールを、用件ごとに分けるAIに渡します。すると「営業時間」という用件が返ってきます。',
			'AIに渡すものを「入力」、AIから返ってくるものを「出力」と呼びます。今回はメールを分ける仕事なので、用件の名前が出力になります。',
			'入力はお客さんの言葉',
			'出力は用件の名前'
		],
		[
			'仕組み',
			'何を手がかりに判断する？',
			'迷惑メールを見つけるとします。人が「当選と書いてあれば迷惑メール」と条件を決める方法があります。人が決めたルールを組み合わせて判断するAIもあります。',
			'別の方法は、人が迷惑かどうかを示したメールをたくさん見せることです。コンピューターが例から判断の手がかりを見つける方法を「機械学習」と呼びます。',
			'人が判断の条件を決める',
			'例から傾向を学ぶ方法もある'
		],
		[
			'分類',
			'このメールはどこに入れる？',
			'「今すぐ賞金を受け取ろう！」というメールが届きました。AIは過去の例から学んだ言葉の組み合わせを手がかりに、迷惑メールと判断しました。',
			'このように、決めておいた種類の中から、どれに当てはまるかを選ぶことを「分類」と呼びます。大切なメールを誤って分けることもあります。',
			'届いたメールを読む',
			'種類を選ぶのが分類'
		],
		[
			'予測',
			'雨の明日、お弁当は何食売れる？',
			'過去に雨が降った日は、36食、40食、38食売れました。明日も雨の予報です。試しに3日間の平均を使うと、明日の見込みは38食です。',
			'ここで試すのは、まだ分からない数を見積もる「数の予測」です。平均を使うのは簡単な方法です。AIには、曜日や天気と売れ行きの関係を学ばせることもできます。',
			'雨の日の販売記録を見る',
			'明日の予測は38食'
		],
		[
			'おすすめ',
			'どのお弁当を先に見せる？',
			'あるお客さんは、これまでに鮭弁当やアジフライ弁当を選んでいます。魚が好きかもしれないので、今日はサバ弁当を先に表示します。',
			'過去の選び方などを手がかりに、気に入りそうなものを提案するのが「おすすめ」です。同じお店でも、人によって並び順が変わります。',
			'これまでに選んだお弁当',
			'魚のお弁当を先に提案'
		],
		[
			'生成',
			'AIはどうやって返事を書く？',
			'ChatGPTなどの文章を作るAIは、大量の文章から、どんな言葉の後に何が続きやすいかを学びます。指示と途中までの文章をもとに、続きの候補を一つ選びます。',
			'選んだ言葉を文に足して、また次の候補を選びます。これを繰り返して文章を作ることを「生成」と呼びます。図では分かりやすく、言葉のまとまりで示します。',
			'続きを一つ選んで文に足す',
			'繰り返すと返事になる'
		],
		[
			'確認',
			'この返事、そのまま送っていい？',
			'「日曜も開いていますか？」への下書きには「日曜も営業します」とあります。お店の営業カレンダーを見ると、日曜は定休日です。',
			'自然な文章でも、事実が違うことがあります。送信前に人が確かな資料と照らし合わせ、誤りを直しましょう。次は自分で分類・予測・返信の下書きを試してみましょう。',
			'下書きと営業日を照らし合わせる',
			'人が確認してから返事を送る'
		]
	];
	let step = $state(0),
		progress = $state(0),
		playing = $state(false),
		speed = $state(1);
	let reduced = $state(false);
	const caption = $derived(steps[step][progress < 0.66 ? 4 : 5]);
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

<section class="story" aria-label="AIの働きと使い方を学ぶアニメーション">
	<div class="stage" bind:this={stage}>
		<div class="top"><strong>{step + 1} / 8 · {steps[step][0]}</strong><span>{caption}</span></div>
		<div class="canvas">
			<AiScene {step} {progress} description={steps[step][1] + '。' + caption} />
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
		</div>
		<div class="actions">
			<button disabled={step === 0} onclick={() => go(step - 1)}>← 戻る</button>
			<button class="next" onclick={() => (step === 7 ? practice() : go(step + 1))}
				>{step === 7 ? '自分で試す' : '次へ ' + steps[step + 1][0]} →</button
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
	}
</style>
