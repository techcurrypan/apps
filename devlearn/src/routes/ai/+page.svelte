<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { runLab } from '#lib/ai/lab.ts';
	import Topics from '#lib/ai/Topics.svelte';

	const experiments = [
		{
			kind: 'fit',
			name: '予測',
			title: '点に合う直線を探す',
			intro:
				'見本から決まりを見つけて、まだ見ていない値を予測します。横に1進んだときに線が上がる高さを「傾き」と呼びます。',
			data: '見本は（1, 2）（2, 4）（3, 6）の3点です。横の値に傾きを掛けて高さを予測します。',
			control: '傾き',
			unit: (x: number) => format(x / 25),
			initial: [25, 75],
			labels: ['傾き', '横が4のときの予測', 'ずれの二乗の平均', '誤差の変化率'],
			guide:
				'ずれを二乗すると、上下のずれが打ち消し合いません。平均の変化率が負なら傾きを少し増やすと誤差が減り、正なら減らすと誤差が減ります。',
			task: '3点をすべて通るように、今回の傾きを調整します。',
			pass: (r: number[]) => r[2] === 0,
			hint: '横が1の点で、線の高さを2に合わせてみましょう。',
			question: '傾きを1から3にすると、ずれの二乗の平均は？',
			choices: ['大きくなる', '変わらない'],
			answer: 1,
			why: 'どの点でも、線が下に外れる距離と上に外れる距離が同じです。二乗すると同じ値になります。',
			next: '傾きを2にすると、横が4のときの予測はどうなりますか。'
		},
		{
			kind: 'classify',
			name: '分類',
			title: 'どこから警報を出す？',
			intro:
				'異常らしさを点数にしました。何点以上なら警報を出すか、境目を決めます。低くすると小さな異常も拾えます。',
			data: '6件のうち、実際に異常だったのは95点、65点、55点です。正常なのに鳴れば誤報、異常で鳴らなければ見逃しです。',
			control: '警報を出す境目',
			unit: (x: number) => x + '点',
			initial: [70, 40],
			labels: ['見つけた異常（件）', '誤報（件）', '見逃し（件）', '鳴らさずに済んだ正常（件）'],
			guide:
				'境目と同じ点数でも警報は鳴ります。正常な80点が、異常な65点と55点より上にあることに注目してください。',
			task: '見逃しをゼロにして、誤報を1件に抑えます。',
			pass: (r: number[]) => r[2] === 0 && r[1] === 1,
			hint: '55点の異常を拾い、40点の正常を除く境目を探しましょう。',
			question: '境目を70点から40点に下げると、見逃しは？',
			choices: ['減る', '増える'],
			answer: 0,
			why: '65点と55点の異常でも警報が鳴り、見逃しが2件からゼロになります。40点の正常でも鳴るため、誤報は増えます。',
			next: '境目を40点から1点だけ上げてみてください。'
		},
		{
			kind: 'attention',
			name: '注意機構',
			title: 'どの情報を強く見る？',
			intro:
				'注意機構は、情報ごとに注目する割合を決めて混ぜる仕組みです。ここでは3つの数を混ぜて、1つの数を作ります。',
			data: '混ぜる数は左から2、8、5です。左の注目点は1、右は2に固定して、中央だけを変えます。',
			control: '中央の注目点',
			unit: (x: number) => format(x / 25),
			initial: [25, 50],
			labels: ['左の割合', '中央の割合', '右の割合', '混ぜた結果'],
			guide:
				'各点数を自然対数の底 e の指数にしてから、3つの合計で割ります。この計算をソフトマックスと呼びます。各数にその割合を掛けて足すと、混ぜた結果になります。',
			task: '中央の情報だけで全体の半分を超えるようにします。',
			pass: (r: number[]) => r[1] > 0.5,
			hint: '右と同点では左の分だけ半分に届きません。中央の点をさらに上げましょう。',
			question: '中央の注目点を1から2にすると、中央の割合は？',
			choices: ['ちょうど半分', '半分より小さい'],
			answer: 1,
			why: '中央と右の点が同じなので、2つの割合も同じです。左にも割合が残るため、中央は半分に届きません。',
			next: '注目点を3にして、混ぜた結果がどの数に近づくか確かめましょう。'
		},
		{
			kind: 'search',
			name: '資料検索',
			title: '回答に使う資料を絞る',
			intro:
				'AIが答える前に、質問に関係する資料を探します。多く渡せば、役立つ資料と一緒に余分な資料も入り得ます。',
			data: '検索順に並んだ6件のうち、必要な資料は1、3、5番です。上から何件まで渡すかを変えます。',
			control: '取り出す件数',
			unit: (x: number) => 1 + Math.floor(x / 20) + '件',
			initial: [20, 60],
			labels: ['取り出した件数', '必要だった件数', '適合率', '再現率'],
			guide:
				'取り出した中で必要な資料の割合が適合率です。必要な3件のうち何件を拾えたかが再現率です。回答そのものの正しさは別に調べます。',
			task: '必要な3件をすべて拾い、余分な資料を2件以内にします。',
			pass: (r: number[]) => r[1] === 3 && r[0] - r[1] <= 2,
			hint: '最後に必要な資料は5番です。そこまでを選びましょう。',
			question: '取り出す数を2件から4件にすると、適合率は？',
			choices: ['変わらない', '上がる'],
			answer: 0,
			why: '2件中の1件も、4件中の2件も半分です。必要な資料をもう1件拾えたので、再現率は上がります。',
			next: '5件から6件にすると、どちらの割合が下がるでしょうか。'
		},
		{
			kind: 'serve',
			name: '配信',
			title: '回答待ちはいつ増える？',
			intro: 'AIに質問が届く速さと、答えられる速さを比べます。処理しきれない質問は順番を待ちます。',
			data: '毎秒60件まで処理する例です。待ちがない状態から毎秒同じ数が届き、10秒後に受付を止めます。',
			control: '届く質問の数',
			unit: (x: number) => x + '件／秒',
			initial: [50, 80],
			labels: ['到着（件／秒）', '処理（件／秒）', '10秒後の待ち（件）', '受付停止後に必要な秒数'],
			guide:
				'毎秒の積み残しに10を掛けると、10秒後の待ち数になります。受付停止後は、その数を毎秒の処理能力で割ると残り時間が分かります。',
			task: '待ちが発生しない範囲で、毎秒できるだけ多く処理します。',
			pass: (r: number[]) => r[2] === 0 && r[1] === 60,
			hint: '毎秒の到着数を、処理できる上限に合わせてみましょう。',
			question: '毎秒50件から80件に増やすと、10秒後の待ちは？',
			choices: ['20件', '200件'],
			answer: 1,
			why: '毎秒20件が残り続けます。10秒分を合わせると200件です。',
			next: '毎秒61件に変えて、わずかな差が積み重なる様子を確かめましょう。'
		}
	];

	function format(value: number) {
		return Number(value.toFixed(3)).toString();
	}

	let lab = $state.raw(experiments[0]);
	let base = $state(experiments[0].initial[0]);
	let current = $state(experiments[0].initial[1]);
	let choice = $state<number | null>(null);
	let checked = $state(false);
	const reference = $derived(runLab(lab.kind, base));
	const result = $derived(runLab(lab.kind, current));

	function reset() {
		[base, current] = lab.initial;
		choice = null;
		checked = false;
	}

	afterNavigate(({ to }) => {
		const selected =
			experiments.find((item) => item.kind === to?.url.searchParams.get('lab')) ?? experiments[0];
		if (lab !== selected) {
			lab = selected;
			reset();
		}
	});

	function metric(index: number, value: number) {
		const fraction =
			(lab.kind === 'search' && index >= 2) || (lab.kind === 'attention' && index < 3);
		return fraction ? format(value * 100) + '%' : format(value);
	}
</script>

<svelte:head><title>AI実験室 | devlearn</title></svelte:head>

<div class="lab">
	<header>
		<h1>AI実験室</h1>
		<p class="jumps">
			<a href="#train">直線を学ばせる</a>
			<a href="#project">案内係を作る</a>
			<a href="#course">AIの教材を探す</a>
		</p>
		<p>条件を変えて、AIの計算を見比べよう。どの実験からでも始められます。</p>
	</header>
	<nav aria-label="実験を選ぶ">
		{#each experiments as item, i (item.kind)}
			<a
				href={resolve(`/ai?lab=${item.kind}`)}
				aria-current={lab === item ? 'page' : undefined}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
			>
				<small>0{i + 1}</small>{item.name}
			</a>
		{/each}
	</nav>
	<section class="bench" aria-labelledby="experiment">
		<div class="controls">
			<h2 id="experiment">{lab.title}</h2>
			<p>{lab.intro}</p>
			<p class="data">{lab.data}</p>
			<h3>{lab.control}</h3>
			<label for="base"><i class="key ref"></i>比較用<strong>{lab.unit(base)}</strong></label>
			<input
				id="base"
				type="range"
				min="0"
				max="100"
				step={lab.kind === 'search' ? 20 : 1}
				bind:value={base}
				aria-label={'比較用の' + lab.control}
				aria-valuetext={lab.unit(base)}
			/>
			<label for="current"><i class="key"></i>今回<strong>{lab.unit(current)}</strong></label>
			<input
				id="current"
				type="range"
				min="0"
				max="100"
				step={lab.kind === 'search' ? 20 : 1}
				bind:value={current}
				aria-label={'今回の' + lab.control}
				aria-valuetext={lab.unit(current)}
				oninput={() => (checked = false)}
			/>
			<button onclick={reset}>初期値に戻す</button>
		</div>
		<div class="results">
			<div class="legend"><i class="key ref"></i>比較用<i class="key"></i>今回</div>
			{#if lab.kind === 'fit' || lab.kind === 'serve'}
				{@const fit = lab.kind === 'fit'}
				{@const maxY = fit ? 16 : 400}
				{@const horizontal = fit ? 4 : 10}
				{@const index = fit ? 1 : 2}
				<svg
					viewBox="0 0 340 210"
					role="img"
					aria-label={fit ? '見本3点と、比較用と今回の予測線' : '受付開始から10秒後までの待ち件数'}
				>
					<text x="8" y="15">{fit ? '高さ' : '待ち（件）'}</text>
					{#each [0, 1, 2, 3, 4] as n (n)}
						<line x1="40" x2="320" y1={175 - 36 * n} y2={175 - 36 * n} class="grid" />
						<text x="32" y={180 - 36 * n} text-anchor="end">{(n * maxY) / 4}</text>
					{/each}
					{#each fit ? [0, 1, 2, 3, 4] : [0, 2, 4, 6, 8, 10] as n (n)}
						<text x={40 + (n * 280) / horizontal} y="198" text-anchor="middle"
							>{n}{fit ? '' : '秒'}</text
						>
					{/each}
					<line x1="40" y1="175" x2="320" y2={175 - (result[index] * 144) / maxY} class="actual" />
					<line
						x1="40"
						y1="175"
						x2="320"
						y2={175 - (reference[index] * 144) / maxY}
						class="baseline"
					/>
					{#if fit}
						{#each [1, 2, 3] as n (n)}
							<circle cx={40 + 70 * n} cy={175 - 18 * n} r="5" />
						{/each}
					{/if}
				</svg>
			{:else if lab.kind === 'classify'}
				<p>点数と警報の境目</p>
				{#each [95, 80, 65, 55, 40, 20] as score, i (score)}
					<div class="plot">
						<span>{score}点・{[0, 2, 3].includes(i) ? '異常' : '正常'}</span>
						<div class="track">
							<b style:width={score + '%'}></b>
							<i class="rule" style:left={current + '%'}></i>
							<i class="rule ref" style:left={base + '%'}></i>
						</div>
						<strong>{score >= current ? '鳴る' : 'なし'}</strong>
					</div>
				{/each}
			{:else if lab.kind === 'attention'}
				<p>混ぜる割合（横幅いっぱいで100%）</p>
				{#each [2, 8, 5] as value, i (value)}
					<div class="plot">
						<span>{['左', '中央', '右'][i]}の {value}</span>
						<div class="track">
							<b style:width={result[i] * 100 + '%'}></b>
							<i class="rule ref" style:left={reference[i] * 100 + '%'}></i>
						</div>
						<strong>{(result[i] * 100).toFixed(1)}%</strong>
					</div>
				{/each}
			{:else}
				<p>資料の順位と必要性</p>
				<div class="docs">
					{#each [1, 2, 3, 4, 5, 6] as n (n)}
						<div class:taken={n <= result[0]} class:before={n <= reference[0]}>
							<strong>{n}</strong>{n % 2 ? '必要' : '不要'}
						</div>
					{/each}
				</div>
				<p class="data">上の破線は比較用、下の実線は今回取り出した資料です。</p>
			{/if}
			<table>
				<thead
					><tr><th scope="col">結果</th><th scope="col">比較用</th><th scope="col">今回</th></tr
					></thead
				>
				<tbody>
					{#each lab.labels as label, i (label)}
						<tr
							><th scope="row">{label}</th><td>{metric(i, reference[i])}</td><td
								>{metric(i, result[i])}</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
	<details>
		<summary>計算の読み方</summary>
		<p>{lab.guide}</p>
	</details>
	<div class="practice">
		<section>
			<h2>予想してみよう</h2>
			<p>{lab.question}</p>
			<div class="choices">
				{#each lab.choices as option, i (option)}
					<button
						aria-pressed={choice === i}
						onclick={() => {
							reset();
							choice = i;
						}}>{option}</button
					>
				{/each}
			</div>
			<p class="note">答えを選ぶと、図が問題の条件に戻ります。</p>
			<div aria-live="polite">
				{#if choice !== null}
					<p>
						<strong
							>{choice === lab.answer
								? '正解です。'
								: '答えは「' + lab.choices[lab.answer] + '」です。'}</strong
						>{lab.why}
					</p>
					<p>{lab.next}</p>
				{/if}
			</div>
		</section>
		<section>
			<h2>自分で試そう</h2>
			<p>{lab.task}</p>
			<button onclick={() => (checked = true)}>今回の結果を判定</button>
			<div aria-live="polite">
				{#if checked}
					<p>{lab.pass(result) ? '達成です。' + lab.next : lab.hint}</p>
				{/if}
			</div>
		</section>
	</div>
</div>
<Topics />

<style>
	.jumps {
		display: flex;
		gap: 0.5rem 1.25rem;
		flex-wrap: wrap;
	}
	.jumps a {
		color: inherit;
		text-underline-offset: 0.22em;
	}
	.lab {
		--ink: var(--dl-kind-3-fg);
		--ref: var(--dl-kind-1-fg);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
		margin-block: var(--dl-space-4) var(--dl-space-8);
	}
	header {
		margin-bottom: var(--dl-space-5);
	}
	h1 {
		font-size: clamp(1.7rem, 4vw, 2.3rem);
	}
	nav,
	.choices,
	.legend,
	label {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--dl-space-2);
	}
	nav {
		gap: 0;
		border-bottom: 1px solid var(--dl-border);
		margin-bottom: var(--dl-space-4);
	}
	nav a {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--dl-space-2);
		flex: 1 0 auto;
		min-height: var(--dl-tap);
		padding: var(--dl-space-2) var(--dl-space-3);
		text-decoration: none;
		border-bottom: 3px solid transparent;
		color: inherit;
	}
	nav a[aria-current],
	nav a:hover {
		border-color: var(--ink);
		color: var(--ink);
		background: var(--dl-kind-3-bg);
	}
	small {
		font-family: var(--dl-font-code);
	}
	.bench,
	.practice {
		display: grid;
		grid-template-columns: minmax(0, 9fr) minmax(0, 11fr);
	}
	.bench {
		border: 1px solid var(--dl-border);
		background: var(--dl-surface);
		border-radius: var(--dl-radius-box);
	}
	.controls,
	.results {
		min-width: 0;
		padding: clamp(1rem, 3vw, 1.65rem);
	}
	.results {
		border-left: 1px solid var(--dl-border);
	}
	.data,
	.note {
		color: var(--dl-text-muted);
		font-size: var(--dl-text-small);
	}
	.data {
		margin: var(--dl-space-3) 0 var(--dl-space-5);
	}
	label {
		margin-top: var(--dl-space-2);
	}
	label strong {
		margin-left: auto;
		color: var(--ink);
		font-size: var(--dl-text-lead);
	}
	.key {
		width: 1.5rem;
		border-top: 3px solid var(--ink);
	}
	.key.ref {
		border-top: 3px dashed var(--ref);
	}
	input {
		display: block;
		width: 100%;
		margin: 0;
		min-height: var(--dl-tap);
		accent-color: var(--ink);
	}
	#base {
		accent-color: var(--ref);
	}
	.legend {
		justify-content: flex-end;
		margin-bottom: var(--dl-space-3);
		font-size: var(--dl-text-small);
	}
	.legend .key {
		margin-left: var(--dl-space-2);
	}
	svg {
		width: 100%;
		display: block;
		font-size: 13px;
		fill: var(--dl-text);
	}
	.grid {
		stroke: var(--dl-border);
	}
	.actual {
		stroke: var(--ink);
		stroke-width: 4;
	}
	.baseline {
		stroke: var(--ref);
		stroke-width: 3;
		stroke-dasharray: 6 5;
	}
	circle {
		stroke: var(--dl-surface);
		stroke-width: 2;
	}
	.plot {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: var(--dl-space-3);
		margin: var(--dl-space-2) 0;
		font-size: var(--dl-text-small);
	}
	.track {
		position: relative;
		background: var(--dl-border);
		height: 0.8rem;
	}
	.track b {
		display: block;
		height: 100%;
		background: var(--ink);
		opacity: 0.58;
	}
	.rule {
		position: absolute;
		top: -4px;
		bottom: -4px;
		border-left: 3px solid var(--ink);
	}
	.rule.ref {
		border-left: 2px dashed var(--ref);
	}
	.docs {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: var(--dl-space-1);
		margin: var(--dl-space-3) 0;
		text-align: center;
		font-size: var(--dl-text-small);
	}
	.docs div {
		border-block: 3px solid transparent;
		background: var(--dl-bg);
		padding-block: var(--dl-space-2);
	}
	.docs strong {
		display: block;
		font-size: var(--dl-text-lead);
	}
	.docs .before {
		border-top: 3px dashed var(--ref);
	}
	.docs .taken,
	button[aria-pressed='true'] {
		border-bottom-color: var(--ink);
		background: var(--dl-kind-3-bg);
		color: var(--ink);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--dl-text-small);
		margin-top: var(--dl-space-4);
	}
	th,
	td {
		text-align: right;
		padding: var(--dl-space-2) var(--dl-space-1);
		border-bottom: 1px solid var(--dl-border);
	}
	th:first-child {
		text-align: left;
		font-weight: 500;
	}
	td {
		white-space: nowrap;
	}
	td:last-child {
		color: var(--ink);
		font-weight: 700;
	}
	summary {
		cursor: pointer;
		color: var(--ink);
		padding-block: var(--dl-space-3);
	}
	.practice {
		gap: var(--dl-space-6);
		border-top: 1px solid var(--dl-border);
		padding-block: var(--dl-space-6);
	}
	.practice p {
		margin-block: var(--dl-space-3);
	}
	@media (max-width: 760px) {
		.bench,
		.practice {
			grid-template-columns: minmax(0, 1fr);
		}
		.results {
			border-left: 0;
			border-top: 1px solid var(--dl-border);
		}
		nav a {
			padding-inline: var(--dl-space-2);
		}
	}
</style>
