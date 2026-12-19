<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Harbor from './Harbor.svelte';
	import { assess, dispatch, records } from './dispatch';
	import { loadProgress, markDone, saveProgress } from '../progress';
	import TownReturn from '../ui/TownReturn.svelte';

	const tabs = ['見る', '試す', 'やってみる', '思い出す'];
	const history = ['道の候補を探す', '人が書いた知識を使う', '大量の例から特徴を学ぶ'];
	const steps = ['荷物を数える', '似た日を探す', '出発できるか確かめる'];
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
	const narration = $derived(
		!started
			? '出発前です。荷物の数と過去の記録を比べます。'
			: phase === 0
				? '倉庫にある荷物は' + boxes + '箱です。'
				: phase === 1
					? d.sample + '箱の日がいちばん近く、予測は' + d.estimate + '台です。'
					: position < 1
						? '経路を確認中です。代表の1台を動かします。'
						: closed
							? '通行止めです。車を止めて別の道を確認します。'
							: '道は通れます。代表の1台が届け先に着きました。'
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
		if (from !== undefined || position >= 1) elapsed = (from ?? 0) * 1400;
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
			phase = Math.min(2, Math.floor(elapsed / 1400));
			position = Math.min(1, Math.max(0, (elapsed - 2800) / 3200));
			if (position === 1) playing = false;
			else frame = requestAnimationFrame(tick);
		}
		frame = requestAnimationFrame(tick);
	}
	function select(n: number) {
		reset();
		tab = n;
		document.querySelector('.mission .heading')?.scrollIntoView({ block: 'start' });
		if (n === 2) {
			boxes = 4;
			closed = true;
		}
		if (n === 1 || n === 0) {
			boxes = 7;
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
					<h3>配車の記録 <small>練習用の架空データ</small></h3>
					<div class="records">
						{#each records as r (r.boxes)}<div
								class:match={((started && phase >= 1) || tab === 1) && r.boxes === d.sample}
							>
								{r.boxes}箱 <span>→</span>
								{r.trucks}台
							</div>{/each}
					</div>
				</section>
			</div>
			<section class="lesson" aria-label={tabs[tab]}>
				{#if tab === 0}
					<div class="kicker">運送屋からの相談</div>
					<h2>配車を全部、<br />AI に任せていい？</h2>
					<p>明日の荷物は7箱です。何台の車を用意すればよいでしょうか。</p>
					<p>
						<strong>AI（人工知能）</strong
						>とは、予測や判断など、人が頭を使ってする仕事をコンピューターにさせる技術です。
					</p>
					<p>ここでは、過去の記録から台数を予測します。出発してよいかは別に確かめます。</p>
					<div class="vocab">
						<h3>先に知っておく言葉</h3>
						<dl>
							<dt>配車</dt>
							<dd>使う車を決めて手配すること。</dd>
							<dt>予測</dt>
							<dd>まだ分からないことを見積もること。</dd>
						</dl>
					</div>
					<h3>動きを追ってみよう</h3>
					{#each steps as step, i (step)}
						<button class="beat" class:active={started && phase === i} onclick={() => play(i)}
							><b>{i + 1}</b>{step}<span>▷</span></button
						>
					{/each}
					<button class="next" onclick={() => select(1)}>自分で試す <span>→</span></button>
				{:else if tab === 1}
					<div class="kicker">配車の実験</div>
					<h2>箱数を変えてみよう</h2>
					<p>
						このAIは、箱数がいちばん近い日の台数を答えます。どの車も同じ大きさで、1台に4箱まで積めます。
					</p>
					<label for="boxes">荷物の数 <strong>{boxes} 箱</strong></label>
					<input id="boxes" type="range" min="1" max="12" bind:value={boxes} oninput={reset} />
					<div class="pair">
						<div>AI の予測<strong>{d.estimate} 台</strong></div>
						<div>必要な最少台数<strong>{d.required} 台</strong></div>
					</div>
					<p aria-live="polite">
						{d.sample}箱の日を参考にしました。{d.estimate === d.required
							? '今回は計算と一致します。'
							: 'このままだと車が1台余ります。記録が近くても答えが合うとは限りません。'}
					</p>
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
					<p>道を閉じても、予測は変わりません。AI に伝えたのは箱数だけだからです。</p>
					<button class="next" onclick={() => select(2)}>配車係に答える <span>→</span></button>
				{:else if tab === 2}
					<div class="kicker">街の仕事 / 期待を整理する</div>
					<h2>4箱を届ける日の判断</h2>
					<p>
						1台に4箱まで積めます。いつもの道は通行止めです。配車係にどこまで任せてよいか伝えましょう。
					</p>
					<fieldset>
						<legend>記録を参考にする AI の予測は？</legend>
						{#each [1, 2, 3] as n (n)}<button
								aria-pressed={predicted === n}
								onclick={() => {
									predicted = n;
									result = null;
								}}>{n}台</button
							>{/each}
					</fieldset>
					<fieldset>
						<legend>一度で運べる最少台数は？</legend>
						{#each [1, 2, 3] as n (n)}<button
								aria-pressed={trucks === n}
								onclick={() => {
									trucks = n;
									result = null;
								}}>{n}台</button
							>{/each}
					</fieldset>
					<fieldset>
						<legend>次に何をする？</legend>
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
					<h3>AI の歩みを振り返る</h3>
					<p>
						初めは道の候補を探す研究が注目されました。次に専門家の知識を規則にし、その後は大量の例から特徴を学ぶ方法が発展しました。今でも組み合わせて使います。
					</p>
					<fieldset>
						<legend>3度のブームを、古い順に選ぼう</legend>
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
					<h2>予測が当たれば、出発していい？</h2>
					<p>配車係に、AI に任せる仕事と、人が確かめることを一つずつ説明してみましょう。</p>
					<button class="try" onclick={() => (reveal = !reveal)}
						>{reveal ? '答えを隠す' : '答えの例を確認する'}</button
					>
					{#if reveal}<p class="note">
							AI
							は似た日の記録から台数を見積もります。荷物が積めるかは計算し、道路の安全は最新の情報で人が確認します。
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
	p,
	dl,
	dd {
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
	dl {
		display: grid;
		grid-template-columns: 3em auto;
		gap: 4px;
		margin-top: 6px;
	}
	dt {
		font-weight: 700;
		color: var(--sea);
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
