<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Harbor from './Harbor.svelte';
	import { assess, dispatch, records } from './dispatch';
	import { loadProgress, markDone, saveProgress } from '../progress';
	import TownReturn from '../ui/TownReturn.svelte';

	const tabs = ['見る', '試す', 'やってみる', '思い出す'];
	const history = ['道の候補を探す', '人が書いた知識を使う', '大量の例から特徴を学ぶ'];
	const steps = [
		'AI が過去の記録から台数を予測する',
		'人が箱を積んで台数を確かめる',
		'運転手が道を確かめる'
	];
	const hints = {
		estimate:
			'このAIは箱数が最も近い日の台数を使います。4箱にいちばん近いのは5箱の日です。記録を見直しましょう。',
		capacity:
			'1台に4箱まで積めます。予測に合わせる必要はありません。4箱を分けずに運べる最少台数を選びましょう。',
		road: '箱の数から道路の状況は分かりません。運転手の安全のため、最新の通行情報を確かめてから決めましょう。',
		history:
			'最初のブームは候補の探索、次は専門家の知識、その後に大量の例から特徴を学ぶ方法が注目されました。順番を選び直しましょう。',
		pass: '予測と実際に必要な台数を分け、道路の確認もできました。'
	};
	let tab = $state(0),
		boxes = $state(7),
		closed = $state(false),
		phase = $state(0);
	let speed = $state(0.5),
		playing = $state(false),
		position = $state(0),
		started = $state(false);
	let predicted = $state(0),
		trucks = $state(0),
		decision = $state(''),
		timeline = $state<number[]>([]);
	let result = $state<keyof typeof hints | null>(null),
		done = $state(false),
		saved = $state(false);
	let reveal = $state(false),
		depth = $state(0),
		detail = $state(false);
	const d = $derived(dispatch(boxes));
	const loads = $derived(Array.from({ length: d.required }, (_, i) => Math.min(4, boxes - i * 4)));
	const forecast = $derived(
		`${boxes}箱に一番近い記録は${d.sample}箱。その日は${d.estimate}台なので、AI は${d.estimate}台と答えます。`
	);
	const loading = $derived(
		loads.map((n, i) => `${i + 1}台目に${n}箱`).join('、') + `。合計${d.required}台で運べます。`
	);
	const narration = $derived(
		!started
			? '「再生」で、AI の答えを人が確かめる様子を見てみましょう。'
			: phase === 0
				? forecast
				: phase === 1
					? loading
					: position < 1
						? '道の様子を見ましょう。図では先頭の1台だけが走ります。'
						: closed
							? '通行止めです。箱の数だけでは道が通れるか分かりません。'
							: '届け先に着きました。道が通れるかを確かめたのは運転手です。'
	);
	let frame = 0;
	let elapsed = 0;
	function pause() {
		cancelAnimationFrame(frame);
		playing = false;
	}
	function reset() {
		pause();
		position = 0;
		phase = 0;
		elapsed = 0;
		started = false;
	}
	function play(from?: number) {
		if (window.matchMedia('(max-width: 920px)').matches) {
			document.querySelector('.mission .canvas')?.scrollIntoView({ block: 'start' });
		}
		pause();
		if (from !== undefined || position >= 1) elapsed = (from ?? 0) * 2500;
		started = true;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			phase = from ?? 2;
			position = phase === 2 ? 1 : 0;
			return;
		}
		playing = true;
		let last = performance.now();
		function tick(t: number) {
			elapsed += Math.max(0, t - last) * speed;
			last = t;
			phase = Math.min(2, Math.floor(elapsed / 2500));
			position = Math.min(1, Math.max(0, (elapsed - 5000) / 3200));
			if (position === 1) playing = false;
			else frame = requestAnimationFrame(tick);
		}
		frame = requestAnimationFrame(tick);
	}
	function select(n: number) {
		reset();
		tab = n;
		document.querySelector('.mission .heading')?.scrollIntoView({ block: 'start' });
		if (n === 2 || n === 3) {
			boxes = 4;
			closed = true;
		}
		if (n === 1 || n === 0) {
			boxes = n === 1 ? 4 : 7;
			closed = false;
		}
	}
	function grade() {
		result = assess(predicted, trucks, decision, timeline);
		if (result === 'pass') {
			saveProgress(markDone(loadProgress(), 'ai-001'));
			saved = loadProgress().done.includes('ai-001');
			done = saved;
		}
	}
	onMount(() => {
		done = loadProgress().done.includes('ai-001');
		saved = done;
		return pause;
	});
</script>

<div class="mission">
	<header>
		<div class="top">
			<a class="brand" href={resolve('/')}
				><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"
					><rect width="32" height="32" rx="9" fill="#075a51" /><path
						d="m7 12 9-5 9 5-9 5zM7 17l9 5 9-5M7 22l9 5 9-5"
						fill="none"
						stroke="#cff8df"
						stroke-width="2"
						stroke-linejoin="round"
					/></svg
				>devlearn</a
			>
			<span class="crumb">AI・機械学習</span>
			<nav>
				<a href={resolve('/map#f-ai')}>地図</a><a class="town" href={resolve('/town')}
					>みなと町へ ↗</a
				>
			</nav>
		</div>
	</header>
	<main>
		<div class="heading">
			<div>
				<div class="eyebrow">第 01 回 / みなと町の配車係</div>
				<h1>AI とは何か</h1>
			</div>
			<nav aria-label="学び方">
				{#each tabs as label, i (label)}<button
						aria-current={tab === i ? 'step' : undefined}
						onclick={() => select(i)}><b>{i + 1}</b>{label}</button
					>{/each}
			</nav>
		</div>
		<div class="spread">
			<div class="left">
				<section class="canvas" aria-label="みなと町の配送シミュレーション">
					<div class="picture">
						<Harbor progress={position} {closed} loads={boxes} />
						<div class="tag">
							<i class:stop={closed}></i>{closed ? '通行止め' : '通行可'}<span></span>荷物 {boxes} 箱
						</div>
					</div>
					<div class="player">
						<div class="now" aria-live="polite"><strong>いま</strong>{narration}</div>
						<div class="row">
							<button class="play" onclick={() => (playing ? pause() : play())}
								>{playing
									? 'Ⅱ 一時停止'
									: position >= 1
										? '↻ 再生'
										: started
											? '▶ 続き'
											: '▶ 再生'}</button
							>
							<div class="beats">
								{#each steps as step, i (step)}<button
										aria-label={step + 'から再生'}
										title={step}
										class:active={started && phase === i}
										onclick={() => play(i)}>{i + 1}</button
									>{/each}
							</div>
							<select aria-label="再生速度" bind:value={speed}
								><option value={0.5}>0.5 倍</option><option value={1}>1 倍</option><option value={2}
									>2 倍</option
								></select
							>
						</div>
					</div>
				</section>
				<section class="log">
					<h3>これまでに運んだ日の記録 <small>練習用の例</small></h3>
					<div class="records">
						{#each records as r (r.boxes)}<div
								class:match={(started || tab < 2) && r.boxes === d.sample}
							>
								{r.boxes}箱 <span>→</span>
								{r.trucks}台
								<small
									>{boxes === r.boxes
										? '今日と同じ'
										: `今日と${Math.abs(r.boxes - boxes)}箱差`}</small
								>
							</div>{/each}
					</div>
				</section>
			</div>
			<section class="lesson" aria-label={tabs[tab]}>
				{#if tab === 0}
					<div class="kicker">みなと町の運送屋で、車を手配する仕事です</div>
					<h2>7箱を運ぶには、<br />トラックは何台いる？</h2>
					<p>
						トラックは1台に4箱まで積めます。あなたなら、1台目に4箱、2台目に残りの3箱を積めば、<strong
							>2台で運べる</strong
						>と分かります。
					</p>
					<p>
						<strong>AI（人工知能）</strong
						>は、人がしている予測や判断をコンピューターにさせる技術です。予測とは、分かっていることから答えを見積もることです。
					</p>
					<div class="vocab">
						<h3>今回の AI は、どう答える？</h3>
						<p>
							AI
							に教えたのは「何箱運ぶのに何台使ったか」だけです。1台に何箱積めるかは教えていません。
						</p>
						<p>記録にあるのは2箱、5箱、10箱の日です。7箱に一番近いのは<strong>5箱</strong>です。</p>
						<p>
							「5箱の日は2台だった。今日も<strong>2台</strong>だろう」。似た例を探すのは、AI
							が予測する方法の一つです。
						</p>
					</div>
					<h3>同じ「2台」でも、理由が違います</h3>
					{#each steps as step, i (step)}
						<button class="beat" class:active={started && phase === i} onclick={() => play(i)}
							><b>{i + 1}</b>{step}<span>▷</span></button
						>
					{/each}
					<button class="next" onclick={() => select(1)}
						>4箱ならどうなる？ 試してみる <span>→</span></button
					>
				{:else if tab === 1}
					<div class="kicker">実験 1 / 台数を決める</div>
					<h2>4箱と5箱を比べよう</h2>
					<p>
						つまみを4箱と5箱の間で動かしてください。AI
						の答えと、実際に積んだときの台数のどちらが変わりますか？
					</p>
					<label for="boxes">荷物の数 <strong>{boxes} 箱</strong></label>
					<input id="boxes" type="range" min="1" max="12" bind:value={boxes} oninput={reset} />
					<div class="pair">
						<div>AI の予測<strong>{d.estimate} 台</strong>似た日の記録から</div>
						<div>実際に必要な数<strong>{d.required} 台</strong>1台に4箱ずつ</div>
					</div>
					<div class="cargo" aria-label="荷物の積み分け">
						{#each Array(d.estimate).keys() as i (i)}
							<div class:unused={!loads[i]}>
								{i + 1}台目
								<span aria-hidden="true"
									>{#each [1, 2, 3, 4] as slot (slot)}<i class:full={slot <= (loads[i] ?? 0)}
										></i>{/each}</span
								>
								<strong>{loads[i] ? loads[i] + '箱' : '空のまま'}</strong>
							</div>
						{/each}
					</div>
					<p aria-live="polite">
						{forecast}
						{loading}
						<strong
							>{d.estimate === d.required
								? '今回は台数が一致しました。'
								: '予測どおりに車を用意すると、1台余ります。'}</strong
						>
					</p>
					<p>
						この AI
						が見ているのは過去の記録だけです。「4箱まで積める」という決まりが分かっているなら、台数は計算で確かめられます。
					</p>
					<h3>実験 2 / 道が通れなくなったら？</h3>
					<label class="closure"
						><input type="checkbox" bind:checked={closed} onchange={reset} /> 道路を通行止めにする</label
					>
					<button
						class="try"
						onclick={() => {
							boxes = 4;
							closed = true;
							reset();
							play();
						}}>4箱で通行止めを再現する</button
					>
					<p>
						同じ箱数で道だけを変えても、AI
						の答えは同じです。道路の情報を渡していないので、出発できるかまでは分かりません。
					</p>
					<p>車を手配する人を「配車係」といいます。次はあなたが配車係に結果を伝えてください。</p>
					<button class="next" onclick={() => select(2)}>配車係に答える <span>→</span></button>
				{:else if tab === 2}
					<div class="kicker">みなと町の仕事</div>
					<h2>運送屋にどう伝える？</h2>
					<p>
						今日は<strong>4箱</strong
						>。トラックは1台に4箱まで積めます。いつもの道は通行止めです。車を手配する人を「配車係」といいます。配車係の質問に答えましょう。
					</p>
					<fieldset>
						<legend>① 箱数が一番近い日の記録を使うと、AI は何台と答える？</legend>
						{#each [1, 2, 3] as n (n)}<button
								aria-pressed={predicted === n}
								onclick={() => {
									predicted = n;
									result = null;
								}}>{n}台</button
							>{/each}
					</fieldset>
					<fieldset>
						<legend>② 車を余らせず、一度で運ぶなら何台？</legend>
						{#each [1, 2, 3] as n (n)}<button
								aria-pressed={trucks === n}
								onclick={() => {
									trucks = n;
									result = null;
								}}>{n}台</button
							>{/each}
					</fieldset>
					<fieldset>
						<legend>③ 台数を決めた後、運転手はどうする？</legend>
						<button
							aria-pressed={decision === 'go'}
							onclick={() => {
								decision = 'go';
								result = null;
							}}>予測どおりに出発</button
						>
						<button
							aria-pressed={decision === 'check'}
							onclick={() => {
								decision = 'check';
								result = null;
							}}>別の道を確認</button
						>
					</fieldset>
					<h3>記録から予測する以外にも AI はある？</h3>
					<p>あります。配送の仕事を例に、AI の研究が特に盛んだった3つの時期をたどります。</p>
					<ol class="eras">
						<li>
							<strong>道を探す。</strong>地図で曲がり角を一つずつたどり、届け先に着く道を探します。
						</li>
						<li>
							<strong>人が教えた決まりを使う。</strong
							>「冷たいまま運ぶ荷物なら、冷蔵車を選ぶ」といった専門家の知識を使います。
						</li>
						<li>
							<strong>多くの例から学ぶ。</strong
							>例えば大量の配送記録から、どんな日に遅れやすいかを学びます。
						</li>
					</ol>
					<p>これは注目された順番です。今も3つの方法を組み合わせて使えます。</p>
					<fieldset>
						<legend>④ 注目された順に、3つ選びましょう。もう一度押すと選択を取り消せます。</legend>
						{#each [2, 0, 1] as n (n)}<button
								class="history"
								aria-pressed={timeline.includes(n)}
								onclick={() => {
									timeline = timeline.includes(n)
										? timeline.filter((v) => v !== n)
										: [...timeline, n];
									result = null;
								}}>{timeline.includes(n) ? timeline.indexOf(n) + 1 + ' ' : '○ '}{history[n]}</button
							>{/each}
					</fieldset>
					<button class="next" onclick={grade}>回答を確かめる <span>→</span></button>
					{#if result}<p class="note" aria-live="polite">{hints[result]}</p>{/if}
					{#if result === 'pass'}
						{#if !saved}<p>このブラウザでは記録を保存できませんでした。</p>{/if}
						<button class="next" onclick={() => select(3)}>街での使い方を見る <span>→</span></button
						>
					{/if}
				{:else}
					<div class="kicker">思い出す</div>
					<h2>なぜ4箱なのに、AI は2台と答えた？</h2>
					<p>
						「何を手がかりにしたか」「何を知らなかったか」の順に、自分の言葉で説明してみましょう。
					</p>
					<button class="try" onclick={() => (reveal = !reveal)}
						>{reveal ? '答えを隠す' : '答えの例を確認する'}</button
					>
					{#if reveal}<p class="note">
							AI
							は、4箱に一番近い5箱の日に2台使った記録をまねました。でも、1台に4箱積めることは知りません。実際は1台で足ります。道が通れるかは運転手が別に確認します。
						</p>{/if}
					<h3>みなと町で使う</h3>
					<p>
						{done
							? '配車係の「配車を AI に任せたい」という要望が届いたら、期待を整理してみましょう。'
							: '「やってみる」で合格すると、街で「期待を整理する」が使えます。'}
					</p>
					{#if !done}<button class="try" onclick={() => select(2)}>実戦に戻る</button>{/if}
					<TownReturn lessonId="ai-001" />
				{/if}
			</section>
		</div>
		<section class="deeper">
			<button class="fold" aria-expanded={detail} onclick={() => (detail = !detail)}
				>もっと知る / 仕事で使うときの考え方 <span>{detail ? '−' : '＋'}</span></button
			>
			{#if detail}
				<div class="depth">
					{#each ['はじめて', '現場', '中身まで'] as title, i (title)}<button
							aria-pressed={depth === i}
							onclick={() => (depth = i)}>{title}</button
						>{/each}
				</div>
				{#if depth === 0}
					<p>
						荷物の数と車の台数の組を「データ」と呼びます。ここで使うのは、似た例を一つ探して答える方法です。AI
						には、人が書いた決まりに沿って答えを探す方式もあります。
					</p>
				{:else if depth === 1}
					<p>
						社内で使う前に、集めた記録とは別の日で試します。必要な台数に足りなかった日と、車が余った日を分けて数えます。この例は積める箱数が決まっているので、台数だけなら割り算で十分です。
					</p>
					<p>
						まずは配車係に候補だけを見せ、出発の決定は人に残します。道路情報が古い場合は提案を止め、担当者に確認を頼みます。予測と実際の差、変更した理由を残すと、導入する価値があったかを振り返れます。
					</p>
				{:else}
					<p>
						今回の方法は最近傍法です。入力と各記録の箱数の差を、符号を外して比べます。4箱なら差は順に2、1、6。差が最小の5箱の日を選び、2台と予測します。距離が同じなら先の記録を選ぶ設計です。
					</p>
					<p>
						一方、同じ大きさの箱が4個ずつ積めるときの最少台数は、箱数を4で割って端数を切り上げた数です。3件の記録に対し、未使用の4箱と8箱で試すと、予測はどちらも1台多くなります。この2件だけで全体の正しさは判断できません。
					</p>
				{/if}
				<p>
					参考 <a href="https://www.mlit.go.jp/hakusyo/mlit/h30/hakusho/r01/html/n1122c01.html"
						>人工知能の歴史</a
					>
					・ <a href="https://scikit-learn.org/stable/modules/neighbors.html">最近傍法の仕組み</a>
				</p>
			{/if}
		</section>
		<p><a href={resolve('/ai')}>関連する実験を AI 実験室で試す →</a></p>
	</main>
</div>

<style>
	.mission {
		--ink: #122e33;
		--sea: #006b5d;
		--line: #d6e2df;
		color: var(--ink);
		background: #f3f7f5;
		min-height: 100dvh;
		font:
			16px/1.75 'Yu Gothic UI',
			'Meiryo',
			sans-serif;
		color-scheme: light;
	}
	.mission :global(*) {
		box-sizing: border-box;
	}
	header {
		background: white;
		border-bottom: 1px solid var(--line);
	}
	.top,
	main {
		width: min(1320px, 94%);
		margin: auto;
	}
	.top,
	.heading,
	nav,
	.row,
	.beats,
	.brand,
	.now,
	.tag,
	.records,
	.pair,
	button,
	.fold,
	.depth {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.top {
		height: 66px;
	}
	a {
		text-decoration: none;
		color: var(--sea);
		font-weight: 700;
	}
	a:hover {
		text-decoration: underline;
	}
	.brand {
		color: var(--ink);
		font-size: 21px;
		font-weight: 800;
		letter-spacing: -0.6px;
		gap: 8px;
	}
	.crumb {
		border-left: 1px solid var(--line);
		padding-left: 18px;
		margin-left: 8px;
		font-size: 14px;
	}
	.top nav {
		margin-left: auto;
		font-size: 14px;
		gap: 20px;
	}
	.town {
		padding: 5px 13px;
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.heading {
		justify-content: space-between;
		margin: 27px 0 22px;
		flex-wrap: wrap;
	}
	h1,
	h2,
	h3,
	p {
		margin: 0;
		color: inherit;
	}
	h1 {
		font-size: clamp(30px, 3vw, 42px);
		line-height: 1.2;
		letter-spacing: -0.04em;
	}
	.eyebrow,
	.kicker {
		color: var(--sea);
		font-size: 13px;
		font-weight: 750;
		letter-spacing: 0.07em;
		margin-bottom: 7px;
	}
	button,
	select {
		font: inherit;
		color: var(--ink);
		font-weight: 650;
		cursor: pointer;
		border: 1px solid var(--line);
		border-radius: 9px;
		padding: 8px 14px;
		background: white;
		min-height: 42px;
		justify-content: center;
		line-height: 1.45;
	}
	button:hover {
		background: #e3f2ee;
	}
	button:focus-visible,
	a:focus-visible,
	input:focus-visible,
	select:focus-visible {
		outline: 3px solid #cb6613;
		outline-offset: 3px;
	}
	.heading nav {
		background: #e4edea;
		padding: 5px;
		border-radius: 13px;
		gap: 3px;
	}
	.heading nav button {
		background: transparent;
		border: 0;
		font-size: 14px;
		gap: 8px;
	}
	b {
		display: inline-grid;
		place-items: center;
		border-radius: 50%;
		width: 23px;
		height: 23px;
		background: #d7e6e1;
		font: 700 13px/1 system-ui;
	}
	.heading nav button[aria-current],
	.heading nav button:hover {
		background: white;
		box-shadow: 0 1px 4px #07373314;
	}
	[aria-current] b,
	.active b {
		background: var(--sea);
		color: white;
	}
	.spread {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(365px, 1fr);
		align-items: start;
		gap: 22px;
	}
	.left {
		position: sticky;
		top: 12px;
		min-width: 0;
	}
	.canvas,
	.lesson,
	.log,
	.deeper {
		background: white;
		border: 1px solid var(--line);
		border-radius: 18px;
		overflow: hidden;
	}
	.picture {
		position: relative;
	}
	.tag {
		position: absolute;
		top: 14px;
		left: 14px;
		font-size: 13px;
		background: #fffffff2;
		border-radius: 9px;
		padding: 6px 12px;
		font-weight: 700;
		gap: 8px;
		box-shadow: 0 1px 6px #22463717;
	}
	.tag i {
		width: 9px;
		height: 9px;
		background: #038961;
		border-radius: 50%;
	}
	.tag i.stop {
		background: #dd5111;
	}
	.tag span {
		height: 13px;
		border-left: 1px solid #c1d3cc;
	}
	.player,
	.log {
		padding: 16px 22px;
	}
	.now {
		font-size: 15px;
		line-height: 1.6;
	}
	.now strong {
		flex: none;
		background: #dff5ec;
		color: var(--sea);
		font-size: 13px;
		padding: 2px 9px;
		border-radius: 6px;
	}
	.row {
		margin-top: 14px;
	}
	.play,
	.next {
		background: var(--sea);
		color: white;
		border-color: var(--sea);
	}
	.play:hover,
	.next:hover {
		background: #004d44;
	}
	.play {
		min-width: 110px;
	}
	.beats {
		gap: 6px;
	}
	.beats button {
		min-width: 40px;
		padding: 6px;
	}
	select {
		margin-left: auto;
		font-size: 14px;
	}
	.log {
		margin-top: 15px;
	}
	small {
		font-size: 12px;
		color: #526866;
		font-weight: 500;
		margin-left: 12px;
	}
	.records {
		margin-top: 10px;
	}
	.records div {
		flex: 1;
		padding: 9px 2px;
		border-radius: 8px;
		background: #f3f6f5;
		border: 1px solid transparent;
		text-align: center;
		font-weight: 700;
	}
	.records span {
		margin: 0 5px;
		color: #59726c;
	}
	.records .match,
	button.active,
	button[aria-pressed='true'] {
		background: #dcf5ea;
		color: #00584c;
		border-color: var(--sea);
	}
	.lesson {
		padding: clamp(20px, 2vw, 32px);
	}
	h2 {
		font-size: clamp(24px, 2.1vw, 31px);
		line-height: 1.45;
		letter-spacing: -0.025em;
	}
	h3,
	legend {
		font-size: 16px;
		font-weight: 750;
	}
	p {
		margin-top: 13px;
		line-height: 1.85;
	}
	.vocab,
	.note {
		margin: 18px 0;
		padding: 14px 17px;
		background: #f2f7f5;
		border-radius: 10px;
		font-size: 15px;
	}
	.records small {
		display: block;
		margin: 2px 0 0;
		font-size: 12px;
	}
	.cargo {
		display: grid;
		gap: 8px;
		margin-top: 14px;
	}
	.cargo div {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 14px;
		gap: 4px;
	}
	.cargo span {
		display: flex;
		gap: 4px;
	}
	.cargo i {
		width: clamp(20px, 2vw, 30px);
		aspect-ratio: 1;
		border: 1px dashed #798c86;
		border-radius: 4px;
		background: #f3f7f5;
	}
	.cargo i.full {
		background: linear-gradient(90deg, #ffc27b 39%, #fff0c3 39% 61%, #ffc27b 61%);
		border: 1px solid #ad5b13;
		box-shadow: inset 0 -5px #b9692129;
	}
	.cargo strong {
		min-width: 4em;
		text-align: right;
	}
	.unused strong {
		color: #934410;
	}
	.eras {
		padding-left: 1.4em;
	}
	.eras li {
		margin: 10px 0;
	}
	.beat,
	.next,
	.try,
	.fold {
		width: 100%;
	}
	.beat {
		justify-content: flex-start;
		margin-top: 7px;
		font-size: 15px;
	}
	.beat span,
	.next span,
	.fold span {
		margin-left: auto;
	}
	.next {
		padding: 13px 18px;
		margin-top: 20px;
	}
	.try {
		color: var(--sea);
		margin-top: 16px;
	}
	label,
	.lesson p + h3 {
		display: block;
		margin-top: 19px;
		font-weight: 700;
	}
	label strong {
		float: right;
	}
	input {
		accent-color: var(--sea);
	}
	input[type='range'] {
		width: 100%;
		margin: 15px 0;
		cursor: pointer;
	}
	input[type='checkbox'] {
		width: 19px;
		height: 19px;
		vertical-align: middle;
	}
	.pair div {
		flex: 1;
		background: #eef6f3;
		border-radius: 10px;
		text-align: center;
		padding: 12px;
		font-size: 14px;
	}
	.pair strong {
		display: block;
		font-size: 26px;
	}
	fieldset {
		border: 0;
		margin: 17px 0 0;
		padding: 0;
		min-width: 0;
	}
	fieldset button,
	.depth button {
		display: inline-flex;
		margin: 6px 6px 0 0;
		font-size: 14px;
	}
	.history {
		width: 100%;
		justify-content: start;
	}
	.deeper {
		margin: 20px 0 0;
		padding: 6px 20px;
	}
	.fold {
		justify-content: start;
		border: 0;
		padding: 12px 0;
		text-align: left;
	}
	.deeper p {
		max-width: 72ch;
		margin-bottom: 15px;
	}
	main {
		padding-bottom: 50px;
	}
	@media (max-width: 920px) {
		.spread {
			grid-template-columns: 1fr;
		}
		.left {
			position: static;
		}
		.heading {
			margin: 18px 0;
		}
		.heading nav {
			width: 100%;
			justify-content: space-between;
		}
		.heading nav button {
			flex: 1;
			padding: 7px 2px;
		}
		.lesson {
			padding: 21px;
		}
		.lesson br {
			display: none;
		}
	}
	@media (max-width: 580px) {
		.crumb,
		.heading b {
			display: none;
		}
		.heading nav button {
			font-size: 13px;
		}
		.top nav {
			gap: 10px;
		}
		.top {
			height: 56px;
		}
		.brand {
			font-size: 18px;
		}
		.row,
		.records,
		.top,
		.depth {
			gap: 5px;
		}
		.beats {
			gap: 3px;
		}
		.beats button {
			min-width: 31px;
			padding: 3px;
		}
		.player,
		.log {
			padding: 12px;
		}
		.play {
			min-width: 78px;
			padding: 6px;
			font-size: 13px;
		}
		select {
			padding: 4px;
			font-size: 13px;
		}
		.records div {
			font-size: 13px;
		}
		.records span {
			margin: 0;
		}
		.tag {
			top: 6px;
			left: 6px;
			font-size: 11px;
			padding: 4px 7px;
		}
		.now {
			font-size: 14px;
		}
		.spread {
			gap: 12px;
		}
		.depth {
			flex-wrap: wrap;
		}
		.depth button {
			padding: 6px 8px;
		}
		.town {
			padding: 5px 7px;
		}
	}
</style>
