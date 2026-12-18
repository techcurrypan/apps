<script lang="ts">
	let showDetail = $state(true);
	const steps = [
		{ dir: 'ltr', tag: 'GET', path: '/v1/models', tone: 'blue', note: 'PowerShell から Strata へ' },
		{ dir: 'rtl', tag: '200', path: 'id', tone: 'green', note: 'Strata から PowerShell へ' },
		{
			dir: 'ltr',
			tag: 'POST',
			path: '/v1/chat/completions',
			tone: 'vermilion',
			note: 'PowerShell から Strata へ'
		},
		{ dir: 'rtl', tag: '200', path: 'content', tone: 'purple', note: 'Strata から PowerShell へ' }
	];
	let total = $derived(steps.length);
</script>

<figure class="diagram">
	<header class="head">
		<span class="kicker">シーケンス</span>
		<h2>手紙の往復：PowerShell ⇄ Strata</h2>
		<p class="sub">{total} ステップの往復。矢印は送信方向、色は意味を表す。</p>
	</header>

	<ol class="timeline">
		{#each steps as s, i (i)}
			<li class="step">
				<div class="meta">
					<span class="num">{i + 1}</span>
					<span class="chip {s.tone}">{s.tag}</span>
					<span class="path">{s.path}</span>
				</div>
				<div class="arrow {s.dir} {s.tone}" aria-hidden="true"></div>
				{#if showDetail}
					<p class="note">{s.note}</p>
				{/if}
			</li>
		{/each}
	</ol>

	<div class="legend">
		<span class="lg blue">GET</span>
		<span class="lg vermilion">POST</span>
		<span class="lg green">200 / id</span>
		<span class="lg purple">content</span>
		<button type="button" onclick={() => (showDetail = !showDetail)}>
			{showDetail ? '注記を隠す' : '注記を表示'}
		</button>
	</div>

	<figcaption>
		読み取りポイント：左から右への矢印は PowerShell から Strata への要求、右から左は Strata
		からの応答。 青は GET、朱は POST、緑は 200 と id、紫は 200 と
		content。文字は線の上に置かず、各行の上下に配置している。
	</figcaption>
</figure>

<style>
	.diagram {
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		background: #fdf9f2;
		color: #2b2620;
		border: 1px solid #e6ddcd;
		border-radius: 10px;
		padding: 18px 18px 14px;
		box-sizing: border-box;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
	}
	.head {
		margin-bottom: 12px;
	}
	.kicker {
		font-size: 11px;
		letter-spacing: 0.12em;
		color: #8a6d3b;
		font-weight: 700;
	}
	h2 {
		font-size: 17px;
		margin: 4px 0 4px;
		line-height: 1.4;
	}
	.sub {
		font-size: 13px;
		color: #6b6154;
		margin: 0;
		line-height: 1.6;
	}
	.timeline {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	.step {
		border-top: 1px dashed #e0d5c2;
		padding-top: 10px;
	}
	.step:first-child {
		border-top: none;
		padding-top: 0;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		margin-bottom: 8px;
	}
	.num {
		display: inline-grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: #2b2620;
		color: #fdf9f2;
		font-size: 12px;
		font-weight: 700;
		flex: none;
	}
	.chip {
		font-size: 12px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 999px;
		color: #fff;
		flex: none;
	}
	.path {
		font-family: ui-monospace, monospace;
		font-size: 13px;
		color: #3d362c;
		word-break: break-all;
	}
	.arrow {
		position: relative;
		height: 3px;
		border-radius: 2px;
		margin: 2px 0 6px;
	}
	.arrow::after {
		content: '';
		position: absolute;
		top: 50%;
		transform: translateY(-50%);
		border-top: 6px solid transparent;
		border-bottom: 6px solid transparent;
	}
	.arrow.ltr {
		background: #3b6ea5;
	}
	.arrow.ltr::after {
		right: -1px;
		border-left: 10px solid #3b6ea5;
	}
	.arrow.rtl {
		background: #2e7d5b;
	}
	.arrow.rtl::after {
		left: -1px;
		border-right: 10px solid #2e7d5b;
	}
	.arrow.vermilion {
		background: #c0392b;
	}
	.arrow.vermilion::after {
		border-left-color: #c0392b;
	}
	.arrow.purple {
		background: #6d4c9f;
	}
	.arrow.purple::after {
		border-right-color: #6d4c9f;
	}
	.arrow.green {
		background: #2e7d5b;
	}
	.arrow.green::after {
		border-right-color: #2e7d5b;
	}
	.note {
		font-size: 13px;
		color: #6b6154;
		margin: 0;
		line-height: 1.6;
	}
	.blue {
		background: #3b6ea5;
	}
	.vermilion {
		background: #c0392b;
	}
	.green {
		background: #2e7d5b;
	}
	.purple {
		background: #6d4c9f;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
		margin-top: 14px;
	}
	.lg {
		font-size: 11px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 999px;
		color: #fff;
	}
	button {
		margin-left: auto;
		font-size: 12px;
		padding: 5px 10px;
		border-radius: 6px;
		border: 1px solid #d8cdb8;
		background: #fff;
		color: #3d362c;
		cursor: pointer;
	}
	figcaption {
		margin-top: 12px;
		padding-top: 10px;
		border-top: 1px solid #e6ddcd;
		font-size: 14px;
		line-height: 1.7;
		color: #4a4237;
	}
	:global([data-theme='dark']) .diagram {
		background: #101a2e;
		color: #e8e2d4;
		border-color: #26334d;
	}
	:global([data-theme='dark']) .kicker {
		color: #d9a441;
	}
	:global([data-theme='dark']) .sub,
	:global([data-theme='dark']) .note {
		color: #b9b2a2;
	}
	:global([data-theme='dark']) .path {
		color: #d8d2c2;
	}
	:global([data-theme='dark']) .num {
		background: #e8e2d4;
		color: #101a2e;
	}
	:global([data-theme='dark']) .step {
		border-top-color: #26334d;
	}
	:global([data-theme='dark']) button {
		background: #1a2740;
		color: #e8e2d4;
		border-color: #33415e;
	}
	:global([data-theme='dark']) figcaption {
		border-top-color: #26334d;
		color: #cfc8b8;
	}
	@media (max-width: 340px) {
		.diagram {
			padding: 14px 12px;
		}
		h2 {
			font-size: 15px;
		}
		.path {
			font-size: 12px;
		}
	}
</style>
