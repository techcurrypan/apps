<script lang="ts">
	import { classify, days, estimate, draftReply } from './shop';
	const jobs = ['振り分ける', '数を見積もる', '文章を作る'];
	const mail = [
		{ name: '予約', body: '明日のお昼にお弁当を予約できますか。' },
		{ name: '受け取り時間', body: '今日の受け取り時間を少し遅らせられますか。' },
		{ name: 'ご意見', body: '昨日のお弁当は少し味が濃かったです。' },
		{ name: '手がかりが二つ', body: '予約したお弁当の受け取り時間を変えられますか。' }
	];
	let job = $state(0);
	let example = $state(0);
	let weather = $state(0);
	let booked = $state(6);
	let requested = $state(3);
	let promise = $state(true);
	let check = $state<number | null>(null);

	const route = $derived(classify(mail[example].body));
	const day = $derived(days[weather]);
	const { walkIn, total } = $derived(estimate(day.sales, booked));
	const reply = $derived(draftReply(requested, promise));
	function reset() {
		job = example = weather = 0;
		booked = 6;
		requested = 3;
		promise = true;
		check = null;
	}
</script>

<div class="lab">
	<h2>お弁当店の仕事を手伝おう</h2>
	<p>何を知りたいかで、AIに頼む仕事が変わります。試したい仕事を選んでください。</p>
	<div class="jobs">
		{#each jobs as title, i (title)}
			<button aria-pressed={job === i} onclick={() => (job = i)}>{title}</button>
		{/each}
	</div>
	{#if job === 0}
		<h3>このメールは誰に渡す？</h3>
		<p>お客さんから届いたメールを選んでみましょう。</p>
		<div class="choices">
			{#each mail as message, i (message.name)}
				<button aria-pressed={example === i} onclick={() => (example = i)}>{message.name}</button>
			{/each}
		</div>
		<div aria-live="polite">
			<blockquote>{mail[example].body}</blockquote>
			{#if route}
				<div class="result">
					<span>渡す相手の候補</span>
					<strong>{route.desk}</strong>
					<p>「{route.word}」という言葉が手がかりです。</p>
				</div>
			{:else}<p>
					「予約」と「受け取り時間」が両方あるので、言葉だけでは決まりません。この人はすでに予約しています。変えたいのは受け取り時間なので、店頭係に渡しましょう。
				</p>{/if}
		</div>
		<p>
			あらかじめ決めた候補から選ぶ仕事を「分類」と呼びます。担当を決める前に、人がメール全体を読みます。
		</p>
	{:else if job === 1}
		<h3>明日は何食売れそう？</h3>
		<p>明日の天気と、すでに受けた予約の数を変えてみましょう。</p>
		<div class="choices">
			{#each days as item, i (item.weather)}
				<button aria-pressed={weather === i} onclick={() => (weather = i)}>{item.weather}</button>
			{/each}
		</div>
		<label for="bento-booked">予約が確定した数 <strong>{booked}食</strong></label>
		<input
			id="bento-booked"
			type="range"
			min="0"
			max="30"
			step="1"
			bind:value={booked}
			aria-valuetext={booked + '食'}
		/>
		<div aria-live="polite">
			<p>
				前に{day.weather}だった3日間、予約なしで売れた数は{day.sales.join(
					'食、'
				)}食。平均は{walkIn}食です。
			</p>
			<div class="result">
				<span>明日の販売見込み</span>
				<strong>{total}食</strong>
				<div class="bar" aria-hidden="true">
					<i style:width={(walkIn / 54) * 100 + '%'}></i>
					<i style:width={(booked / 54) * 100 + '%'}></i>
				</div>
				<p>予約なしの見込み {walkIn}食 ＋ 確定した予約 {booked}食</p>
			</div>
		</div>
		<p>
			ここでは過去の記録から、明日売れる数を予測しました。近くで催しがあれば、いつもより多く売れるかもしれません。
		</p>
	{:else}
		<h3>この返信をそのまま送れる？</h3>
		<label for="bento-request">お客さんが希望する数 <strong>{requested}食</strong></label>
		<input
			id="bento-request"
			type="range"
			min="1"
			max="20"
			step="1"
			bind:value={requested}
			oninput={() => (check = null)}
			aria-valuetext={requested + '食'}
		/>
		<blockquote>明日のお昼にお弁当を{requested}食、予約できますか。</blockquote>
		<div class="choices">
			<button
				aria-pressed={promise}
				onclick={() => {
					promise = true;
					check = null;
				}}>受け取りを約束する</button
			>
			<button
				aria-pressed={!promise}
				onclick={() => {
					promise = false;
					check = null;
				}}>確認して折り返す</button
			>
		</div>
		<p>
			店ではまだ作れるかを確認していません。下書きの中で、もう用意できると約束した文を選びましょう。
		</p>
		<div class="draft">
			<strong>返信の下書き</strong>
			{#each reply as sentence, i (i)}
				<button aria-pressed={check === i} onclick={() => (check = i)}>{sentence}</button>
			{/each}
			<button aria-pressed={check === -1} onclick={() => (check = -1)}>そのような文はない</button>
		</div>
		<div aria-live="polite">
			{#if check !== null}
				{#if promise && check === 2}
					<p>
						見つけました。食数も12時の受け取りも店の確認が必要です。「確認して折り返す」に変えて比べましょう。
					</p>
				{:else if !promise && check === -1}
					<p>
						その通りです。用意できるとはまだ伝えていません。人が店の予定を調べ、忘れずに折り返します。
					</p>
				{:else if promise}
					<p>もう一度、最後の文を見てみましょう。お客さんは明日12時に受け取れると思いませんか。</p>
				{:else}
					<p>
						「確認する」と「用意できる」は違います。受け取りが決まったと書いてあるか読み直しましょう。
					</p>
				{/if}
			{/if}
		</div>
		<p>
			依頼に合わせて文章などを作る仕事を「生成」と呼びます。自然に読める文でも、人が事実と照らし合わせます。
		</p>
	{/if}
	<footer>
		<p>
			ここでは、決めた言葉、簡単な計算、例文でAIの仕事を再現しています。外部のAIにはつながらず、メールも送りません。
		</p>
		<button onclick={reset}>最初に戻す</button>
	</footer>
</div>

<style>
	.lab {
		padding: clamp(16px, 3vw, 32px);
		border: 1px solid var(--line);
		border-radius: 18px;
		background: white;
		min-width: 0;
		overflow-wrap: anywhere;
		font-variant-numeric: tabular-nums;
	}
	h2,
	h3,
	p,
	blockquote {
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
		margin-top: 0.55rem;
		line-height: 1.75;
	}
	.jobs,
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		margin: 1rem 0;
	}
	button {
		white-space: normal;
		color: inherit;
		font: inherit;
		line-height: 1.5;
		min-height: 44px;
		padding: 0.6rem 0.75rem;
		background: white;
		border: 1px solid var(--line);
		border-radius: 10px;
		cursor: pointer;
	}
	.jobs button {
		flex: 1 1 7.5em;
	}
	button:hover,
	button:focus-visible {
		border-color: var(--sea);
	}
	button[aria-pressed='true'] {
		color: white;
		background: var(--sea);
		border-color: var(--sea);
	}
	blockquote {
		border-left: 3px solid var(--sea);
		padding: 0.55rem 0.8rem;
		background: #f4f7fa;
	}
	.result,
	.draft {
		padding: 1rem;
		border-radius: 12px;
		margin: 1rem 0;
		background: #eef8f5;
	}
	.result strong {
		display: block;
		font-size: 1.6rem;
		color: var(--sea);
	}
	.draft {
		display: grid;
		gap: 0.45rem;
	}
	.draft button {
		text-align: left;
	}
	label {
		margin-top: 1rem;
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	input {
		width: 100%;
		min-height: 44px;
		accent-color: var(--sea);
		margin: 0;
	}
	.bar {
		display: flex;
		background: white;
		border-radius: 6px;
		height: 12px;
		overflow: hidden;
	}
	.bar i {
		background: var(--sea);
	}
	.bar i + i {
		background: #d28b39;
	}
	footer {
		border-top: 1px solid var(--line);
		margin-top: 1.25rem;
		padding-top: 0.5rem;
	}
	footer p {
		font-size: 0.875rem;
		margin-bottom: 0.75rem;
	}
</style>
