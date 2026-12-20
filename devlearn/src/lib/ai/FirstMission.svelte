<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { loadProgress, markDone, saveProgress } from '../progress';
	import TownReturn from '../ui/TownReturn.svelte';
	import AiStory from './AiStory.svelte';
	import ShopLab from './ShopLab.svelte';

	const tabs = ['見る', '試す', 'やってみる', '思い出す'];
	const history = [
		'候補を探して答えを見つける',
		'専門家の知識を規則にして使う',
		'大量の例から特徴を学ぶ'
	];
	const questions = [
		{
			ask: '図書館で、届いた質問を「貸出」「返却」「その他」に分けたい。どの仕事に近いですか？',
			options: ['来月の来館者数を予測する', 'メールを用件ごとに分類する', '返信の文章を生成する'],
			correct: 1,
			why: 'すでにある種類の中から選ぶので、分類です。'
		},
		{
			ask: '来週の来館者数を見積もるには、何を手がかりにしますか？',
			options: ['これまでの曜日ごとの来館者数と来週の行事', '来館者へのお礼の文面'],
			correct: 0,
			why: '来館者数の記録から傾向が分かります。特別な行事があれば普段と違うかもしれません。'
		},
		{
			ask: 'AIが「明日は開館します」と返信案を書きました。送信前に何をしますか？',
			options: ['文が自然なのでそのまま送る', '公式の開館予定で確かめ、必要なら直す'],
			correct: 1,
			why: '文章を作れることと、その日の予定を確かめたことは別です。'
		}
	];
	let tab = $state(0),
		depth = $state(0),
		opened = $state(false);
	let choices = $state<number[]>([]),
		timeline = $state<number[]>([]);
	let graded = $state(false),
		done = $state(false),
		failedSave = $state(false);
	let heading: HTMLHeadingElement;
	const ordered = $derived(timeline.join() === '0,1,2');
	const passed = $derived(questions.every((q, i) => q.correct === choices[i]) && ordered);
	const unanswered = $derived(
		questions.filter((q, i) => choices[i] === undefined).length + (timeline.length !== 3 ? 1 : 0)
	);
	let visited = $state(false);
	onMount(() => {
		done = loadProgress().done.includes('ai-001');
	});
	async function select(n: number) {
		tab = n;
		if (n === 1) visited = true;
		await tick();
		heading.focus({ preventScroll: true });
		heading.scrollIntoView({ block: 'start' });
	}
	function grade() {
		graded = true;
		if (passed) {
			saveProgress(markDone(loadProgress(), 'ai-001'));
			done = loadProgress().done.includes('ai-001');
			failedSave = !done;
		}
	}
</script>

<div class="mission">
	<header>
		<div class="top">
			<a class="brand" href={resolve('/')}>
				<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"
					><rect width="32" height="32" rx="9" fill="#075a51" /><path
						d="m7 12 9-5 9 5-9 5zM7 17l9 5 9-5M7 22l9 5 9-5"
						fill="none"
						stroke="#cff8df"
						stroke-width="2"
						stroke-linejoin="round"
					/></svg
				>
				devlearn</a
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
				<div class="eyebrow">第 01 回 / 人工知能の入門</div>
				<h1 bind:this={heading} tabindex="-1">AI とは何か</h1>
			</div>
			<nav aria-label="学び方">
				{#each tabs as label, i (label)}<button
						aria-current={tab === i ? 'step' : undefined}
						onclick={() => select(i)}><b>{i + 1}</b>{label}</button
					>{/each}
			</nav>
		</div>
		{#if tab === 0}
			<div class="intro">
				<p>
					毎朝、たくさんの問い合わせが届いたら、返信を手伝ってほしいですよね。でも、確認していない予約を勝手に引き受けられたら困ります。
				</p>
				<p>
					<strong>どこまで任せて、何を自分で確かめるか。</strong
					>この回では、仕事に合わせてその境目を決められるようになります。
				</p>
				<p>
					人が行う「見分ける」「予測する」「文章を書く」といった働きを、コンピューターで実現する技術を<strong
						>AI（人工知能）</strong
					>といいます。迷惑メールの振り分けや、動画のおすすめにも使われています。
				</p>
			</div>
			<AiStory practice={() => select(1)} />
		{/if}
		<div class="spread" class:solo={tab > 1} hidden={tab === 0}>
			<div class="left" hidden={tab !== 1}>
				{#if visited}<div class="lab-visible"><ShopLab /></div>{/if}
			</div>
			{#if tab !== 0}
				<section class="lesson" aria-label={tabs[tab]}>
					{#if tab === 1}
						<div class="kicker">お弁当屋さんの仕事</div>
						<h2>何を手伝ってほしい？</h2>
						<p>
							同じお店でも、欲しい答えが違えば、頼む仕事も変わります。三つのボタンで切り替えましょう。
						</p>
						<h3>振り分ける</h3>
						<p>「予約」を「ご意見」に変えてみましょう。誰に渡すか、どの言葉で決まりましたか？</p>
						<h3>数を見積もる</h3>
						<p>
							予約数を変えず、天気だけを変えます。確定している数と、まだ分からない数を見分けましょう。
						</p>
						<h3>文章を作る</h3>
						<p>
							注文を受けられるか、まだ分かりません。下書きのどの文がお客さんへの約束になってしまうでしょうか？
						</p>
						<div class="note">
							仕組みを試すための模擬実験です。決めた言葉、過去の平均、用意した例文を使います。外部のAIへの送信も、実際の予約もありません。
						</div>
						<button class="next" onclick={() => select(2)}
							>学んだことを確かめる <span>→</span></button
						>
					{:else if tab === 2}
						<div class="kicker">理解の確認</div>
						<h2>別の仕事でも使い分けられる？</h2>
						<p>今度は図書館の窓口で考えてみましょう。</p>
						{#each questions as q, i (q.ask)}
							<fieldset>
								<legend>{i + 1}. {q.ask}</legend>
								{#each q.options as option, j (option)}<button
										aria-pressed={choices[i] === j}
										onclick={() => {
											choices[i] = j;
											graded = false;
										}}>{option}</button
									>{/each}
								{#if graded}<p class="feedback">
										<strong>{choices[i] === q.correct ? '正解' : 'もう一度'}</strong>
										{q.why}
									</p>{/if}
							</fieldset>
						{/each}
						<h3>AI は機械学習だけ？</h3>
						<p>
							AI
							には、迷路の出口までの道を探す方法も、人が書いた決まりから答えを導く方法もあります。研究が特に盛んになった時期を「ブーム」と呼びます。
						</p>
						<ol>
							<li>最初に、迷路やパズルで答えの候補を探す研究が注目されました。</li>
							<li>次に、専門家の知識を「もし〜なら」の規則として使う方法が広まりました。</li>
							<li>その後、大量の画像などから特徴を学ぶ方法が発展しました。</li>
						</ol>
						<fieldset>
							<legend>4. 3度のブームを古い順に押してください。</legend>
							{#each [2, 0, 1] as n (n)}<button
									aria-pressed={timeline.includes(n)}
									onclick={() => {
										timeline = timeline.includes(n)
											? timeline.filter((v) => v !== n)
											: [...timeline, n];
										graded = false;
									}}
									>{timeline.includes(n) ? timeline.indexOf(n) + 1 + '. ' : '○ '}{history[
										n
									]}</button
								>{/each}
							<small>同じ項目を押すと取り消せます。</small>
							{#if graded}<p class="feedback">
									{ordered
										? '正解。今も3つの方法が使われています。'
										: '候補を探す → 専門家の知識を使う → 例から特徴を学ぶ、の順です。'}
								</p>{/if}
						</fieldset>
						<button class="next" onclick={grade}>回答を確かめる <span>→</span></button>
						{#if graded}
							<div class="note" aria-live="polite">
								{#if passed}<strong>全問正解です。</strong>
									{#if failedSave}このブラウザでは修了記録を保存できませんでした。{:else}第1回の修了を記録しました。みなと町にも反映されます。{/if}
									<button class="next" onclick={() => select(3)}
										>最後に振り返る <span>→</span></button
									>
								{:else}{unanswered
										? '未回答の問題があります。'
										: '答えの理由を読み、間違えた問題をもう一度試しましょう。'}{/if}
							</div>
						{/if}
					{:else}
						<div class="kicker">思い出す</div>
						<h2>何を任せ、何を自分で確かめる？</h2>
						<p>
							よくある問い合わせを一つ思い浮かべてください。何を渡して、どんな答えを受け取り、何と照らし合わせますか？
						</p>
						<details>
							<summary>答えの例を見る</summary>
							<p>
								お店の営業時間を聞かれたら、質問と最新の営業予定を渡して返信案を作ってもらいます。人が臨時休業や日付を確かめてから送ります。
							</p>
						</details>
						<h3>仕事で使う前に</h3>
						<p>
							まず架空の問い合わせで試します。自分で書いたときと、下書きを確認して直したときの時間や誤りを比べましょう。確認に手間がかかれば、使う範囲を絞ります。
						</p>
						<p>
							みなと町の「期待を整理する」でも、できることと任せきれないことを分けて考えましょう。
						</p>
						{#if !done}<button class="next" onclick={() => select(2)}
								>問題に答えて修了する <span>→</span></button
							>{/if}
						<TownReturn lessonId="ai-001" />
					{/if}
				</section>{/if}
		</div>
		<section class="deeper">
			<button class="fold" aria-expanded={opened} onclick={() => (opened = !opened)}
				>もっと詳しく / 仕組みと使い方 <span>{opened ? '−' : '＋'}</span></button
			>
			{#if opened}
				<div class="depth">
					{#each ['はじめて', '現場', '中身まで'] as title, i (title)}<button
							aria-pressed={depth === i}
							onclick={() => (depth = i)}>{title}</button
						>{/each}
				</div>
				{#if depth === 0}
					<p>
						AIは広い呼び名です。コンピューターが例から手がかりを学ぶ方法を「機械学習」といいます。文章や画像などを作るAIは「生成AI」と呼ばれます。ChatGPTもその一つです。
					</p>
				{:else if depth === 1}
					<h3>架空の問い合わせで試す</h3>
					<p>
						例えば、ChatGPTに「日曜は定休日です。『日曜日に予約できますか』への返信案を作ってください」と頼みます。営業日を勝手に変えていないか、予約を確定していないかを確認します。
					</p>
					<h3>確認と手直しの時間も含める</h3>
					<p>
						架空の比較例です。同じ10件を手で書くと20分、下書き作成が5分、確認と修正が12分なら、短縮は3分です。誤った約束が残っていないかも両方で数えます。
					</p>
					<p>
						問い合わせの担当者と、任せる範囲を決めます。たとえば返信案の作成までに絞り、予約の確定と送信は人が行います。使ってよい情報は社内の決まりで確かめます。
					</p>
					<p>
						まず一部の担当者だけで試します。誤った約束を送ったら利用を止めて手作業に戻します。原因を直し、先ほどの質問と「今週末の日曜に受け取れますか」の両方を試します。担当者が休業日の誤案内も未確認の確約もないことを確認してから試行を再開します。
					</p>
				{:else}
					<p>
						今度は注文係に届いたメールを「新規の予約」と「取り消し」に分けます。「予約」という言葉はどちらにもあります。過去の文章と正しい用件を組にして見せると、周りの言葉も含めた傾向を学べます。
					</p>
					<p>
						この過程が「学習」です。学んだ傾向を使って答えを出す仕組みを「モデル」と呼びます。モデルで新しいメールの用件を判定するのが「推論」です。
					</p>
					<p>
						練習用と試験用のメールを先に分けます。例えば「予約をやめたい」は取り消し、「予約したい」は新規です。試験用の正解を隠して分類させ、取り消しを新規にした件数と、その逆を別々に数えます。間違えた例を練習に加えたら、次の試験には別のメールを使います。
					</p>
				{/if}
				<p>
					学習・分類・予測の仕組みは <a
						href="https://developers.google.com/machine-learning/intro-to-ml/what-is-ml"
						>Google「機械学習とは」</a
					>
					、文章の生成は
					<a
						href="https://help.openai.com/en/articles/7842364-how-chatgpt-and-our-foundation-models-are-developed"
						>OpenAI「ChatGPTの仕組み」</a
					>
					・
					<a href="https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth"
						>回答を確かめる理由</a
					>
				</p>
				<p>
					参考 <a href="https://www.mlit.go.jp/hakusyo/mlit/h30/hakusho/r01/html/n1122c01.html"
						>平成30年度 国土交通白書「人工知能の歴史」</a
					>
					・
					<a href={resolve('/ai')}>AI 実験室</a
					>（ウェブ資料は2026年12月20日確認時の版。店の記録や依頼は説明用の架空例です）
				</p>
			{/if}
		</section>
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
	.brand,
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
	button {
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
	a:focus-visible {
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
	[aria-current] b {
		background: var(--sea);
		color: white;
	}
	.intro {
		max-width: 54em;
		margin: 0 0 1.5rem;
	}
	.intro p {
		margin: 0.6em 0;
	}
	.spread {
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(365px, 1fr);
		align-items: start;
		gap: 22px;
	}
	.spread[hidden] {
		display: none;
	}
	.spread.solo {
		grid-template-columns: minmax(0, 820px);
		justify-content: center;
	}
	.left {
		min-width: 0;
	}
	.lesson,
	.deeper {
		background: white;
		border: 1px solid var(--line);
		border-radius: 18px;
		overflow: hidden;
	}

	.lesson {
		padding: clamp(18px, 2.1vw, 32px);
		min-width: 0;
	}
	h2 {
		font-size: clamp(23px, 2vw, 30px);
		line-height: 1.45;
		letter-spacing: -0.03em;
	}
	h3,
	legend {
		font-size: 17px;
		font-weight: 750;
		line-height: 1.55;
	}
	p {
		margin-top: 12px;
		line-height: 1.8;
	}
	.lesson p + h3,
	.lesson fieldset + h3 {
		margin-top: 22px;
	}
	.note,
	.feedback {
		margin: 18px 0;
		padding: 15px 17px;
		background: #edf7f3;
		border-radius: 12px;
		font-size: 15px;
	}
	.note p {
		margin-top: 8px;
	}
	.note strong {
		color: var(--sea);
	}
	.next,
	.fold {
		width: 100%;
		text-align: left;
	}
	.next {
		padding: 13px 18px;
		margin-top: 18px;
		background: var(--sea);
		color: white;
		border-color: var(--sea);
	}
	.next:hover {
		background: #004d44;
	}
	.next span,
	.fold span {
		margin-left: auto;
	}
	fieldset {
		margin: 18px 0 0;
		border: 0;
		min-width: 0;
		padding: 0;
	}
	fieldset button {
		justify-content: start;
		text-align: left;
		font-size: 15px;
		width: 100%;
		margin: 6px 0;
	}
	button[aria-pressed='true'] {
		color: #00584c;
		background: #dcf5ea;
		border-color: var(--sea);
	}
	.depth {
		flex-wrap: wrap;
		gap: 5px;
	}
	.depth button {
		font-size: 14px;
	}
	.deeper {
		margin-top: 20px;
		padding: 6px 20px;
	}
	.fold {
		justify-content: start;
		border: 0;
		padding: 12px 0;
	}
	.deeper p {
		max-width: 72ch;
		margin-bottom: 15px;
	}
	.deeper a {
		text-decoration: underline;
	}
	details {
		padding: 12px 0;
		margin: 18px 0;
		border-block: 1px solid var(--line);
	}
	summary {
		font-weight: 650;
		cursor: pointer;
		color: var(--sea);
	}
	main {
		padding-bottom: 50px;
	}
	h1:focus {
		outline: none;
	}
	@media (min-width: 921px) and (min-height: 820px) {
		.left:not(:has(.lab-visible)) {
			position: sticky;
			top: 12px;
		}
	}
	@media (max-width: 920px) {
		.spread {
			grid-template-columns: 1fr;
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
			padding: 20px;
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
			gap: 5px;
		}
		.brand {
			font-size: 18px;
		}
		.town {
			padding: 5px 7px;
		}
		.spread {
			gap: 12px;
		}
		.depth button {
			padding: 6px 8px;
		}
		.deeper {
			padding: 5px 12px;
		}
	}
</style>
