<script lang="ts">
	import { train } from './lab';
	let rate = $state(0.1);
	let offset = $state(0);
	let steps = $state(0);
	const rows = $derived(Array.from({ length: steps + 1 }, (_, i) => train(i, rate, offset)));
	const current = $derived(rows[steps]);
	const previous = $derived(rows[steps - 1]);
	const number = (v: number) => (v > 0 && v < 0.001 ? '0.001未満' : v.toFixed(3));
</script>

<section id="train" aria-labelledby="train-heading">
	<h2 id="train-heading">直線の傾きを自動で学ばせる</h2>
	<p>
		荷物の重さから料金を予測します。重さが1、2、3のとき、料金は順に2、4、6です。最初の予測はいつも0です。
	</p>
	<p>
		「一歩進める」で、予測のずれが小さくなる方向へ傾きを動かします。練習に使わない重さ4の荷物でも、正しい料金の8に近づくでしょうか。
	</p>
	<div class="controls">
		<label
			>一歩の大きさ（学習率）
			<select bind:value={rate}>
				<option value={0.01}>小さく動かす（0.01）</option>
				<option value={0.1}>ふつう（0.1）</option>
				<option value={0.25}>大きく動かす（0.25）</option>
			</select>
		</label>
		<label
			>重さ3の料金の記録
			<select bind:value={offset}>
				<option value={0}>正しい記録（6）</option>
				<option value={3}>書き間違い（9）</option>
			</select>
		</label>
	</div>
	<p>条件を変えると、同じ歩数まで最初から計算し直します。</p>
	<div class="controls">
		<button disabled={steps >= 12} onclick={() => steps++}>一歩進める</button>
		<button disabled={!steps} onclick={() => steps--}>一歩戻す</button>
		<button
			onclick={() => {
				steps = 0;
				rate = 0.1;
				offset = 0;
			}}>最初に戻す</button
		>
	</div>
	<div aria-live="polite">
		<p><strong>{steps} / 12 歩</strong> 重さ4の予測は {number(4 * current.weight)}（正解は8）</p>
		{#if !previous}
			<p>まず二歩進めて、表の右端の変化を見ましょう。</p>
		{:else if current.loss > previous.loss}
			<p>傾きを動かしすぎて、ちょうどよい所を通り過ぎました。一歩を小さくして比べましょう。</p>
		{:else if current.validation > previous.validation}
			<p>
				練習のずれは減っても、別の荷物ではずれが増えました。間違った記録にも合わせようとしたためです。記録を6に直して比べましょう。
			</p>
		{:else if offset && rate === 0.01}
			<p>
				小さな歩幅なので、まだ正解に近づいています。学習率を0.1にして二歩目の確認欄と比べましょう。
			</p>
		{:else if offset}
			<p>最初の一歩では正解に近づきました。もう一歩進むとどうなるでしょうか。</p>
		{:else}
			<p>
				練習に使わなかった荷物の予測も正解に近づいています。次は書き間違いを入れて二歩目を比べましょう。
			</p>
		{/if}
	</div>
	<table>
		<caption>予測のずれを二乗した値（練習は3件の平均、確認は1件）</caption>
		<thead><tr><th>歩数</th><th>傾き</th><th>練習</th><th>確認</th></tr></thead>
		<tbody>
			{#each rows as row, i (i)}
				<tr
					><th scope="row">{i}</th><td>{number(row.weight)}</td><td>{number(row.loss)}</td><td
						>{number(row.validation)}</td
					></tr
				>
			{/each}
		</tbody>
	</table>
	<details>
		<summary>更新の計算をたどる</summary>
		<p>
			傾きを w とすると予測は w × 重さです。各荷物で（予測 − 記録）×
			重さを求め、平均を2倍します。これが、傾きを少し増やすと練習の誤差がどれだけ変わるかを表す微分です。
		</p>
		<p>
			最初の正しい記録なら、2 × (−2 − 8 − 18) ÷ 3 = −56/3。傾きから学習率 ×
			微分を引きます。学習率0.1なら、初回の傾きは約1.87です。この調整を勾配降下法と呼びます。
		</p>
		<p>
			確認用の1件だけで他の荷物にも通用するとは言えません。条件を選ぶために確認した例とは別に、最終評価の例を残します。
		</p>
	</details>
</section>

<style>
	section {
		margin: 2rem 0;
		padding: clamp(1rem, 3vw, 2rem);
		border: 1px solid var(--dl-border);
		border-radius: 1rem;
		scroll-margin-top: 5rem;
	}
	.controls {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	label {
		display: grid;
		gap: 0.35rem;
	}
	select,
	button {
		font: inherit;
		padding: 0.6rem 0.8rem;
		border: 1px solid #507772;
		border-radius: 0.5rem;
		background: white;
		color: #133e3b;
		cursor: pointer;
	}
	button:first-child {
		background: #075d55;
		color: white;
	}
	button:disabled {
		opacity: 0.55;
		cursor: default;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		text-align: right;
		font-variant-numeric: tabular-nums;
		font-size: clamp(0.76rem, 2.8vw, 1rem);
	}
	td,
	th {
		padding: 0.4rem 0.15rem;
		border-bottom: 1px solid var(--dl-border);
		overflow-wrap: anywhere;
	}
	tbody tr:last-child {
		background: #def5ef;
		color: #0c4039;
	}
	caption {
		text-align: left;
	}
	details {
		margin-top: 1rem;
	}
	summary {
		cursor: pointer;
		font-weight: 600;
	}
</style>
