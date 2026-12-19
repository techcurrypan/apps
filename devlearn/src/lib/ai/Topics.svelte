<script lang="ts">
	import { resolve } from '$app/paths';
	import { lessons } from '#lib/content/lessons.ts';
	import Project from './Project.svelte';
	import Training from './Training.svelte';
	const ai = lessons.filter((l) => l.field === 'ai');
	const groups = [
		{ name: 'AIの考え方と探索', ids: [1, 2, 3, 4] },
		{ name: 'データから予測する', ids: [5, 6, 7, 8, 9, 10, 11, 12] },
		{ name: '学習の仕組みと改善', ids: [13, 14, 15, 16, 37, 17] },
		{ name: '言葉・画像・音声を扱う', ids: [18, 19, 20, 21, 22, 23, 24, 25, 26, 27] },
		{ name: '実際に使うときの判断', ids: [28, 29, 30, 31, 32, 33, 34, 35, 36] }
	];
	const index = new Map(ai.map((l) => [Number(l.id.slice(3)), l]));
</script>

<Training />
<div id="project">
	<Project />
	<details>
		<summary>ここから先はどう試す？</summary>
		<p>
			「開く時間は？」で資料を見つけられないときは、資料Aの「探す語」に「開く」を足します。次に「開く場所は？」を入力しましょう。複数の資料が同点なら、どちらかを選ぶ前に質問を絞る方法もあります。
		</p>
		<p>
			検索結果を使って文章を生成する仕組みを検索拡張生成（RAG）と呼びます。この案内係は一致した資料の本文をそのまま返します。検索が正しくても本文が古ければ答えは誤りです。四問に合わせて調整した後は、新しい質問を用意し、参照した資料と答えの両方を確かめましょう。
		</p>
		<p>
			毎秒何件の質問が届くでしょうか。<a href={resolve('/ai?lab=serve')}>配信の実験</a
			>で混雑を試し、返答を待たせる場合と受け付けを止める場合の違いも考えましょう。
		</p>
	</details>
</div>
<section id="course">
	<h2>もう少し詳しく学ぶ</h2>
	<p>初めてなら「AI とは何か」から、手を動かした後なら実験で気になった題から読めます。</p>
	<details>
		<summary>旧版のAI教材も見る（{ai.length}本）</summary>
		{#each groups as group (group.name)}
			<h3>{group.name}</h3>
			<ul>
				{#each group.ids as id (id)}
					{@const lesson = index.get(id)}
					{#if lesson}
						<li>
							<a href={resolve('/lesson/[id]', { id: lesson.id })}>{lesson.title}</a><span
								>{lesson.goal}</span
							>
						</li>
					{/if}
				{/each}
			</ul>
		{/each}
	</details>
	<h3>参考資料</h3>
	<ul>
		<li>
			<a href="https://www.soumu.go.jp/main_content/000607858.pdf">統計を使った探究（PDF）</a><span
				>問いを立て、データを調べ、結果から何が言えるかを考える。</span
			>
		</li>
		<li>
			<a href="https://github.com/matsuolab/lecture-ai-engineering-2026"
				>AIエンジニアリング実践講座</a
			><span>資料の検索や、変更前後の品質を確かめる演習。</span>
		</li>
		<li>
			<a href="https://ch.u-tokyo.ac.jp/series/?id=YiaHTyPXKDBy">コンピュータシステム概論</a><span
				>Webサービスを組み立て、通信量やデータの管理を考える。</span
			>
		</li>
		<li>
			<a href="https://github.com/reoring/k8s-playground">Kubernetes Playground</a><span
				>操作に応じて仕組みの内部がどう変わるかを観察する実習例。</span
			>
		</li>
	</ul>
</section>

<style>
	#project,
	section {
		scroll-margin-top: 5rem;
		margin-block: 2rem;
	}
	details {
		border-block: 1px solid var(--dl-border);
		padding: 1rem 0;
	}
	summary {
		cursor: pointer;
		font-weight: 650;
	}
	ul {
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
		gap: 1rem;
	}
	li {
		display: grid;
		align-content: start;
		gap: 0.25rem;
	}
	a {
		text-underline-offset: 0.2em;
		font-weight: 600;
	}
	span {
		font-size: 0.94rem;
	}
</style>
