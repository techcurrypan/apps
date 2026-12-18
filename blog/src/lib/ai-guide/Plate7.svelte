<script lang="ts">
	let bits = $state(4);
	const gpu = 12282 / 1024;
	const theoretical = $derived((35000000000 * bits) / 8 / 2 ** 30);
	const fits = $derived(theoretical <= gpu);
	const excess = $derived(Math.max(0, theoretical - gpu));
	const scaleMax = $derived(Math.max(gpu, theoretical) * 1.08);
	const gpuPct = $derived((gpu / scaleMax) * 100);
	const theoPct = $derived((theoretical / scaleMax) * 100);
</script>

<figure class="diagram">
	<figcaption class="caption">
		<span class="kicker">図版</span>
		<span class="title">35B モデル重みの理論値 vs 実機 GPU</span>
		<span class="hint"
			>読み取り：青は実機 GPU
			容量、緑は量子化後の理論値、朱は超過時の重み。共通尺度で横幅比を比較し、朱の数値は超過 GiB。</span
		>
	</figcaption>

	<div class="controls" role="group" aria-label="ビット幅を選択">
		<span class="control-label" id="bits-label">ビット幅</span>
		{#each [2, 4, 8, 16] as b (b)}
			<button
				type="button"
				class="bit-btn"
				class:active={bits === b}
				aria-pressed={bits === b}
				onclick={() => (bits = b)}>{b} bit</button
			>
		{/each}
	</div>

	<div class="formula" aria-labelledby="bits-label">
		<span class="formula-text"
			>35,000,000,000 × {bits} / 8 / 2³⁰ = <strong>{theoretical.toFixed(1)} GiB</strong></span
		>
		<span class="formula-note"
			>実機 GPU：<strong>{gpu.toFixed(1)} GiB</strong>（12,282 / 1,024）</span
		>
	</div>

	<div class="bars" aria-label="横棒グラフ">
		<div class="row">
			<div class="row-head">
				<span class="tag tag-blue">実機 GPU</span><span class="value">{gpu.toFixed(1)} GiB</span>
			</div>
			<div class="track"><div class="bar bar-blue" style={`width:${gpuPct}%`}></div></div>
		</div>
		<div class="row">
			<div class="row-head">
				<span class={fits ? 'tag tag-green' : 'tag tag-red'}
					>{fits ? '理論値（収まる）' : '理論値（超過）'}</span
				><span class="value">{theoretical.toFixed(1)} GiB</span>
			</div>
			<div class="track">
				<div class={fits ? 'bar bar-green' : 'bar bar-red'} style={`width:${theoPct}%`}></div>
			</div>
		</div>
	</div>

	<div class="verdict" class:over={!fits} class:ok={fits}>
		{#if fits}
			<span class="verdict-main">収まる：余裕 {(gpu - theoretical).toFixed(1)} GiB</span>
			<span class="verdict-sub">注：KV キャッシュ・活性化・ランタイム等の他消費は別途。</span>
		{:else}
			<span class="verdict-main">超過 <strong class="excess">{excess.toFixed(1)} GiB</strong></span>
			<span class="verdict-sub"
				>理論値が実機 GPU を上回る。量子化・分割・オフロード等の検討が必要。</span
			>
		{/if}
	</div>
</figure>

<style>
	figure.diagram {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 16px 16px 14px;
		background: #fbf7ef;
		border: 1px solid #e4dccb;
		border-radius: 10px;
		color: #2b2a26;
		font-family: 'Hiragino Sans', 'Yu Gothic', system-ui, sans-serif;
		font-size: 14px;
		line-height: 1.55;
	}
	.caption {
		display: grid;
		gap: 4px;
		margin-bottom: 12px;
	}
	.kicker {
		color: #6d5bd0;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
	}
	.title {
		font-size: 17px;
		font-weight: 700;
		color: #1f2a44;
	}
	.hint {
		font-size: 13px;
		color: #5b564a;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
	}
	.control-label {
		font-size: 13px;
		font-weight: 700;
		color: #8a5a00;
	}
	.bit-btn {
		min-height: 36px;
		padding: 6px 12px;
		border-radius: 999px;
		border: 1px solid #d8c9a8;
		background: #fff8ea;
		color: #6b4a00;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.bit-btn.active {
		background: #8a5a00;
		border-color: #8a5a00;
		color: #fff8ea;
	}
	.bit-btn:focus-visible {
		outline: 3px solid #6d5bd0;
		outline-offset: 2px;
	}
	.formula {
		display: grid;
		gap: 2px;
		padding: 10px 12px;
		background: #f3efe6;
		border-left: 4px solid #d99a00;
		border-radius: 6px;
		margin-bottom: 12px;
	}
	.formula-text {
		font-size: 14px;
		color: #3a352c;
	}
	.formula-text strong {
		color: #6d5bd0;
		font-size: 16px;
	}
	.formula-note {
		font-size: 13px;
		color: #5b564a;
	}
	.formula-note strong {
		color: #1f5fa8;
	}
	.bars {
		display: grid;
		gap: 12px;
		margin-bottom: 12px;
	}
	.row {
		display: grid;
		gap: 5px;
	}
	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
	}
	.tag {
		font-size: 13px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 5px;
		white-space: nowrap;
	}
	.tag-blue {
		background: #e3eefb;
		color: #174f86;
		border: 1px solid #b9d2ec;
	}
	.tag-green {
		background: #e4f4e6;
		color: #1d6b2f;
		border: 1px solid #b7e0bf;
	}
	.tag-red {
		background: #fde6e0;
		color: #a52a12;
		border: 1px solid #f3b8a8;
	}
	.value {
		font-size: 14px;
		font-weight: 700;
		color: #2b2a26;
		font-variant-numeric: tabular-nums;
	}
	.track {
		height: 22px;
		background: #ece6d8;
		border-radius: 5px;
		overflow: hidden;
	}
	.bar {
		height: 100%;
		border-radius: 5px 0 0 5px;
		transition: width 0.25s ease;
	}
	.bar-blue {
		background: #2f6fb2;
	}
	.bar-green {
		background: #2e9e4f;
	}
	.bar-red {
		background: #d9481f;
	}
	.verdict {
		display: grid;
		gap: 3px;
		padding: 10px 12px;
		border-radius: 6px;
	}
	.verdict.ok {
		background: #e4f4e6;
		border: 1px solid #b7e0bf;
	}
	.verdict.over {
		background: #fde6e0;
		border: 1px solid #f3b8a8;
	}
	.verdict-main {
		font-size: 15px;
		font-weight: 700;
		color: #1d6b2f;
	}
	.verdict.over .verdict-main {
		color: #a52a12;
	}
	.excess {
		font-size: 20px;
		color: #d9481f;
		font-variant-numeric: tabular-nums;
	}
	.verdict-sub {
		font-size: 13px;
		color: #5b564a;
	}
	:global([data-theme='dark']) figure.diagram {
		background: #101a2e;
		border-color: #26344f;
		color: #e8e4d8;
	}
	:global([data-theme='dark']) .title {
		color: #f2ead6;
	}
	:global([data-theme='dark']) .hint,
	:global([data-theme='dark']) .formula-note,
	:global([data-theme='dark']) .verdict-sub {
		color: #b9b2a0;
	}
	:global([data-theme='dark']) .kicker {
		color: #b9a8ff;
	}
	:global([data-theme='dark']) .control-label {
		color: #f0c060;
	}
	:global([data-theme='dark']) .bit-btn {
		background: #1c2942;
		border-color: #3a4a6b;
		color: #f0c060;
	}
	:global([data-theme='dark']) .bit-btn.active {
		background: #f0c060;
		border-color: #f0c060;
		color: #1c2942;
	}
	:global([data-theme='dark']) .formula {
		background: #18233a;
		border-left-color: #f0c060;
	}
	:global([data-theme='dark']) .formula-text {
		color: #e8e4d8;
	}
	:global([data-theme='dark']) .formula-text strong {
		color: #b9a8ff;
	}
	:global([data-theme='dark']) .formula-note strong {
		color: #7fb3e8;
	}
	:global([data-theme='dark']) .tag-blue {
		background: #1d3350;
		color: #9cc6f0;
		border-color: #33547c;
	}
	:global([data-theme='dark']) .tag-green {
		background: #173a26;
		color: #8fe0a4;
		border-color: #2c5c3c;
	}
	:global([data-theme='dark']) .tag-red {
		background: #3d1f18;
		color: #ffab8f;
		border-color: #6b3524;
	}
	:global([data-theme='dark']) .value {
		color: #e8e4d8;
	}
	:global([data-theme='dark']) .track {
		background: #1c2942;
	}
	:global([data-theme='dark']) .bar-blue {
		background: #5b9bd5;
	}
	:global([data-theme='dark']) .bar-green {
		background: #4cc46e;
	}
	:global([data-theme='dark']) .bar-red {
		background: #ff6a3d;
	}
	:global([data-theme='dark']) .verdict.ok {
		background: #173a26;
		border-color: #2c5c3c;
	}
	:global([data-theme='dark']) .verdict.over {
		background: #3d1f18;
		border-color: #6b3524;
	}
	:global([data-theme='dark']) .verdict-main {
		color: #8fe0a4;
	}
	:global([data-theme='dark']) .verdict.over .verdict-main {
		color: #ffab8f;
	}
	:global([data-theme='dark']) .excess {
		color: #ff8a5c;
	}
	@media (max-width: 360px) {
		figure.diagram {
			padding: 12px;
		}
		.row-head {
			flex-direction: column;
			align-items: flex-start;
			gap: 3px;
		}
		.title {
			font-size: 15px;
		}
	}
</style>
