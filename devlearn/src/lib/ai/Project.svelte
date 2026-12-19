<script lang="ts">
	import { library, searchLibrary, testLibrary } from './project.ts';

	const examples = ['貸出は何日ですか？', '貸出料金は？', '何時に開くの？', '本'];
	const reasons = {
		answer: '基準を満たし、単独で先頭に立った資料の本文を表示します。',
		empty: '質問を入力するか、下の例から選んでください。',
		tie: '同点の資料があります。知りたいことをもう一語足してください。',
		low: '一致した語が足りません。資料が答えを含むなら、探す語に別の言い方を追加しましょう。',
		blank: '先頭の資料に本文がありません。元の案内を確かめて書き戻しましょう。'
	};
	let docs = $state(structuredClone(library));
	let minimum = $state(1);
	let question = $state(examples[0]);
	const result = $derived(searchLibrary(docs, question, minimum));
	const current = $derived(testLibrary(docs, minimum));
	let before = $state(testLibrary(library, 1));

	function reset() {
		docs = structuredClone(library);
		question = examples[0];
		minimum = 1;
		before = testLibrary(library, 1);
	}
</script>

<section aria-labelledby="project-heading">
	<h2 id="project-heading">総合演習 みなと文庫の案内係</h2>
	<p>
		貸出の日数には答えたい。料金は資料に書いていないので答えたくない。
		この二つを両立する検索サービスを作ります。
	</p>
	<p>
		架空の図書室の資料をこのブラウザで検索し、選んだ一文をそのまま返します。
		文章を生成する仕組みは使いません。入力した内容は送信されません。
	</p>
	<div class="columns">
		<div>
			<h3>1 質問を変えてみよう</h3>
			<label for="library-query">図書室に聞きたいこと</label>
			<input id="library-query" type="search" maxlength="120" bind:value={question} />
			<div class="examples">
				{#each examples as example (example)}
					<button onclick={() => (question = example)}>{example}</button>
				{/each}
			</div>
			<p>まず「貸出料金は？」を選びます。答えは質問に合っていますか。</p>
			<label for="library-min">答えるのに必要な一致の数 <strong>{minimum} 語以上</strong></label>
			<input id="library-min" type="range" min="1" max="3" step="1" bind:value={minimum} />
			<p>基準を一語から二語に上げると、どの質問が保留になるでしょう。</p>
		</div>
		<div class="evidence" aria-live="polite">
			<h3>{result.source ? '資料 ' + result.source + ' からの回答' : '回答を保留'}</h3>
			{#if result.text}<p class="reply">{result.text}</p>{/if}
			<p>{reasons[result.reason]}</p>
			{#each result.ranking as row (row.id)}
				<div class="match">
					<span>資料 {row.id}</span>
					<span>{row.hits.join('・') || '一致なし'}</span>
					<strong>{row.hits.length} 語</strong>
				</div>
			{/each}
		</div>
	</div>

	<h3>2 資料を手入れしよう</h3>
	<p>
		「何時に開くの？」を選んでみましょう。「開館」と「開く」は似た意味でも、文字が違います。
		同じ意味で使える語を空白で区切って足し、回答が変わるか確かめます。
	</p>
	{#each docs as doc (doc.id)}
		<div class="edit">
			<strong>資料 {doc.id}</strong>
			<label>探す語<input maxlength="100" bind:value={doc.words} /></label>
			<label>回答に使う本文<input maxlength="120" bind:value={doc.text} /></label>
		</div>
	{/each}
	<p>
		質問の中に語があれば一語と数えます。長い語から探し、同じ場所は二度数えません。
		この方法では「開館しない日」にも「開館」が一致します。意味まで読めるとは限りません。
	</p>

	<h3>3 別の質問で動作を確かめよう</h3>
	<p>
		質問の例とは別の四問で、自動的に採点します。正しい資料と元の本文が両方一致することと、
		答えがない場合に保留できることが条件です。「比較用に記録」を押してから変更すると、前後の差が分かります。
	</p>
	<div class="score">
		<span>記録 {before.passed} / {before.rows.length}</span>
		<strong aria-live="polite">現在 {current.passed} / {current.rows.length}</strong>
		<button onclick={() => (before = current)}>比較用に記録</button>
		<button onclick={reset}>演習を初期化</button>
	</div>
	{#each current.rows as row, i (row.question)}
		<div class="check">
			<strong>{row.question}</strong>
			<span>記録 {before.rows[i].actual ?? '保留'}</span>
			<span>現在 {row.actual ?? '保留'}</span>
			<strong class:retry={!row.ok}>{row.ok ? '正解' : '要確認'}</strong>
			{#if !row.ok}
				<p>
					期待した結果は「{row.expected ?? '保留'}」です。
					{#if !row.expected}
						一語だけを頼りに答えていないか確認し、必要な語数を増やしてみましょう。
					{:else if !row.actual}
						この質問を上の欄に入れ、足りない語や空の本文、同点の資料を確認しましょう。
					{:else}
						回答元の資料と元の本文を見比べてください。言い換えもここでは不一致になります。
					{/if}
				</p>
			{/if}
		</div>
	{/each}
	<p class="finish">
		{#if current.passed === current.rows.length}
			四問の基準を達成しました。次は「開館時間は休日も同じ？」を試し、資料にないことまで答えたように見えないか考えましょう。
		{:else}
			目標は全問正解です。基準と資料を一つずつ変え、どの変更がどの質問に効いたか確かめましょう。
		{/if}
	</p>
</section>

<style>
	section {
		--ink: #124942;
		--rule: #c5d8d3;
		padding-block: 2rem;
		line-height: 1.75;
		color: #183632;
		overflow-wrap: anywhere;
		border-top: 2px solid var(--ink);
	}
	h2,
	h3,
	p {
		margin: 0 0 0.7rem;
	}
	h2,
	h3 {
		color: var(--ink);
	}
	h3 {
		font-size: 1.1rem;
	}
	.columns,
	.edit,
	.check,
	.match {
		display: grid;
		gap: 0.9rem;
	}
	.columns {
		grid-template-columns: 1fr 1fr;
		margin-block: 1.5rem;
	}
	.columns > *,
	label {
		min-width: 0;
	}
	.edit,
	.check,
	.match {
		align-items: center;
		border-top: 1px solid var(--rule);
		padding: 0.7rem 0;
	}
	.edit {
		grid-template-columns: auto 2fr 3fr;
	}
	.check {
		grid-template-columns: 1fr 1.5fr 1.5fr auto;
	}
	.check p {
		grid-column: 1 / -1;
		margin: 0;
	}
	.match {
		grid-template-columns: auto 1fr auto;
	}
	.score,
	.examples {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
		align-items: center;
		margin: 0.8rem 0;
	}
	.evidence,
	.finish {
		padding: 1rem;
		border-radius: 0.75rem;
		background: #eaf6f1;
	}
	.reply {
		font-weight: 700;
		font-size: 1.2rem;
	}
	.retry {
		color: #903b12;
	}
	input,
	button {
		box-sizing: border-box;
		color: var(--ink);
		background: white;
		border: 1px solid #728e86;
		border-radius: 0.5rem;
		padding: 0.5rem 0.7rem;
		font: inherit;
	}
	button {
		cursor: pointer;
	}
	button:hover {
		background: #e3f1ed;
	}
	input {
		width: 100%;
		display: block;
		accent-color: var(--ink);
	}
	input[type='range'] {
		padding: 0;
		height: 2.25rem;
	}
	:is(button, input):focus-visible {
		outline: 3px solid #087271;
		outline-offset: 2px;
	}
	@media (max-width: 50rem) {
		.columns,
		.edit,
		.check {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}
	}
</style>
