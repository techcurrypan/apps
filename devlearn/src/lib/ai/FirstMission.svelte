<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { loadProgress, markDone, saveProgress } from '../progress';
	import TownReturn from '../ui/TownReturn.svelte';
	import DigitStory from './DigitStory.svelte';
	import DigitLab from './DigitLab.svelte';

	const tabs = ['見る', '試す', 'やってみる', '思い出す'];
	const history = [
		'候補を探して答えを見つける',
		'専門家の知識を規則にして使う',
		'大量の例から特徴を学ぶ'
	];
	const questions = [
		{
			ask: 'どの作業が「学習」ですか？',
			options: ['初めて見る絵に答えを出す', '正解つきの絵から平均の形を作る'],
			correct: 1,
			why: '平均の形を作るのが学習です。できた形を使って答えを出すのが推論です。'
		},
		{
			ask: '新しい絵と「0」のずれは3、「1」のずれは8。今回のモデルはどう答えますか？',
			options: ['0', '1', '8'],
			correct: 0,
			why: 'ずれは形の違いです。3のほうが8より小さいので、0に近いと判断します。'
		},
		{
			ask: '0と1しか教えていないのに、2も届きます。このまま自動で入力していいですか？',
			options: [
				'見本と違っていても、答えをそのまま使う',
				'2を扱う仕組みを用意し、確認できるまで人が読む'
			],
			correct: 1,
			why: '今のモデルが選べるのは0と1だけです。2を入力しても、同点でない限り0か1と答えてしまいます。'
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
					<strong>AI（人工知能）</strong
					>は、人が行う「見分ける」「予測する」といった働きをコンピューターで実現する技術です。手書きの文字を読み取るのも、AIが使われる仕事の一つです。
				</p>
				<p>
					あなたが紙の申込書を100枚受け取ったとします。手書きの電話番号を名簿に入力するには、一枚ずつ番号を読んで、キーボードで打ち込む必要があります。
				</p>
				<p><strong>この読み取りを、どうすればコンピューターに任せられるでしょうか？</strong></p>
				<p>
					今回は仕組みが見えるように、数字を「0」と「1」に絞ります。あなたが正解つきの見本を教えて、初めて見る字も読み取れるか試しましょう。
				</p>
			</div>
		{/if}
		<div class="spread">
			<div class="left">
				{#if tab !== 1}<DigitStory />{/if}
				{#if visited}<div class:lab-visible={tab === 1} hidden={tab !== 1}><DigitLab /></div>{/if}
			</div>

			<section class="lesson" aria-label={tabs[tab]}>
				{#if tab === 0}
					<div class="kicker">手書きの数字を読み取る</div>
					<h2>何を手がかりに、0と1を見分ける？</h2>
					<p>
						「線が輪になっていれば0、それ以外は1」というルールを人が決めたとします。ところが、書いた人が最後まで線をつなげなかったら、0でも1と読み取ってしまいます。
					</p>
					<p>
						そこで、正解を付けた見本を渡し、見分ける手がかりをコンピューターに見つけさせます。これが
						AI の方法の一つ、<strong>機械学習</strong>です。
					</p>
					<div class="note">
						<h3>図の読み方</h3>
						<p>
							<strong>学習</strong>
							0と1の見本を別々に重ねます。何度も線が通るマスほど濃くなります。こうして作った2つの平均の形が、今回の<strong
								>モデル</strong
							>です。
						</p>
						<p>
							<strong>推論</strong> 初めて見る絵を、覚えた2つの形と比べます。違いが小さいほうを答えにします。
						</p>
					</div>
					<p>「再生」で、見本がどう答えにつながるかを追ってみましょう。</p>
					<button class="next" onclick={() => select(1)}
						>自分で AI に数字を教える <span>→</span></button
					>
				{:else if tab === 1}
					<div class="kicker">実験 / 手書き数字の判定</div>
					<h2>何を変えると、答えが変わる？</h2>
					<p>
						この実験の AI
						が覚えるのは、0と1の形だけです。あなたが編集した絵はブラウザの中だけで使います。
					</p>
					<h3>まず、判定する絵を変える</h3>
					<p>
						「学習する」を押してから、判定する絵の下の「1」を押します。絵を描き変えても、覚えた形はそのままです。これが<strong
							>推論</strong
						>です。
					</p>
					<h3>次に、教え方を変える</h3>
					<p>
						「正解をすべて逆にする」を押してください。答えはまだ変わりません。「学習し直す」を押すと、0と1の形が入れ替わります。
					</p>
					<div class="note">
						<h3>「ずれ」って何？</h3>
						<p>
							絵を小さなマスに分け、同じ場所の濃さを比べます。違いが大きいほど、ずれの数も大きくなります。小さいほうが似ています。
						</p>
					</div>
					<p>
						今度は「描く場所」を「判定する絵」にして、2を描いてみましょう。2と答えられるでしょうか。
					</p>
					<button class="next" onclick={() => select(2)}>学んだことを確かめる <span>→</span></button
					>
				{:else if tab === 2}
					<div class="kicker">理解の確認</div>
					<h2>この AI に何ができる？</h2>
					<p>手書きの番号を読み取る仕事に、今回のモデルを使うとします。</p>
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
								>{timeline.includes(n) ? timeline.indexOf(n) + 1 + '. ' : '○ '}{history[n]}</button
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
								<button class="next" onclick={() => select(3)}>最後に振り返る <span>→</span></button
								>
							{:else}{unanswered
									? '未回答の問題があります。'
									: '答えの理由を読み、間違えた問題をもう一度試しましょう。'}{/if}
						</div>
					{/if}
				{:else}
					<div class="kicker">思い出す</div>
					<h2>学習と推論はどう違う？</h2>
					<p>
						「見本を使って何を作るか」「初めて見る数字をどう読むか」を、自分の言葉で説明してみましょう。
					</p>
					<details>
						<summary>答えの例を見る</summary>
						<p>
							正解つきの見本から、数字ごとの平均の形を作るのが学習です。その形を使って、初めて見る絵が0と1のどちらに近いかを答えるのが推論です。
						</p>
					</details>
					<h3>実際の仕事で使う前に</h3>
					<p>
						見本に使っていない人の字でも試しましょう。0を1と読み違えた数と、1を0と読み違えた数を別々に記録します。
					</p>
					<p>
						ほかの数字も届くなら、0と1だけで試した成績からは判断できません。読み取れない字は人に回せるようにします。
					</p>
					{#if !done}<button class="next" onclick={() => select(2)}
							>問題に答えて修了する <span>→</span></button
						>{/if}
					<TownReturn lessonId="ai-001" />
				{/if}
			</section>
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
						見本の絵や正解のように、コンピューターに渡す材料をデータといいます。正解と組にして学ぶ方法が「教師あり学習」です。学習の手順や答えを選ぶ方法は、人がプログラムに書いています。
					</p>
				{:else if depth === 1}
					<p>
						帳票に書かれた番号を読み取るなら、まず担当者と一緒に、どの誤りが困るかを決めます。学習用と試験用で書いた人を分けます。薄い字、傾いた字、空欄も試し、どの場面で人の確認が必要かを記録します。
					</p>
					<p>
						例えば、英語の帳票で手書き文字を読み取るために <a
							href="https://docs.aws.amazon.com/textract/latest/dg/what-is.html"
							>Amazon Textract Core</a
						> を試すとします。まず同じ100枚で、手入力にかかる時間と、読み取り結果を人が確認・修正する時間を比べます。確認に時間がかかれば、導入しても作業は減りません。
					</p>
					<p>
						試行中は担当者が承認してから登録します。例えば、別の顧客の番号で1件でも登録されたら利用を止め、手入力に戻すと決めておきます。停止の条件は、誤りの影響に合わせて決めます。
					</p>
				{:else}
					<p>
						この実験では5列×7行の絵を使います。塗ったマスは1、空白は0。0の見本が2枚あり、あるマスが1枚だけ塗られていれば、そのマスの平均は0.5です。1の見本でも同じ計算をします。
					</p>
					<p>
						新しい絵の各マスから平均を引き、その差を二乗して35マス分を足します。合計が小さいほうを選び、同点は保留します。この値は正解する確率ではありません。
					</p>
				{/if}
				<p>
					参考 <a href="https://www.mlit.go.jp/hakusyo/mlit/h30/hakusho/r01/html/n1122c01.html"
						>平成30年度 国土交通白書「人工知能の歴史」</a
					>
					・ <a href={resolve('/ai')}>AI 実験室</a>（外部資料は2026年12月19日確認）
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
