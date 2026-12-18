<script lang="ts">
	type Mode = 'proposed' | 'applied';
	let mode = $state<Mode>('proposed');
	const statusText = $derived(mode === 'applied' ? '適用済み：ディスクは新文言' : '提案中：未適用');
</script>

<figure class="diff-figure">
	<figcaption>
		図：入荷案内の短い変更差分。提案時は差分のみ表示、適用済みではディスクの内容が新文言に更新され、差分は緑の「適用済み」状態に変わる。
	</figcaption>
	<div class="controls">
		<span id="mode-label">表示モード</span>
		<button type="button" onclick={() => (mode = 'proposed')} aria-pressed={mode === 'proposed'}
			>提案</button
		>
		<button type="button" onclick={() => (mode = 'applied')} aria-pressed={mode === 'applied'}
			>適用済み</button
		>
	</div>
	<div class="panel disk">
		<div class="panel-head">
			<span class="dot blue"></span><span>入荷案内.txt（ディスク）</span>
		</div>
		<p class="content">{mode === 'applied' ? '明日入荷予定です' : '明日入荷します'}</p>
	</div>
	<div class="panel diff">
		<div class="panel-head"><span class="dot purple"></span><span>差分</span></div>
		<p class="line del">− 明日入荷します</p>
		<p class="line add">+ 明日入荷予定です</p>
		<p class="status">
			<span class="dot {mode === 'applied' ? 'green' : 'amber'}"></span>{statusText}
		</p>
	</div>
</figure>

<style>
	.diff-figure {
		box-sizing: border-box;
		max-width: 720px;
		width: 100%;
		margin: 0 auto;
		padding: 16px;
		background: #fdf9f2;
		border: 1px solid #e5ddcf;
		border-radius: 10px;
		font-size: 14px;
		line-height: 1.6;
		color: #2b2b28;
	}
	figcaption {
		font-size: 13px;
		color: #6b655a;
		margin-bottom: 12px;
	}
	.controls {
		display: flex;
		gap: 8px;
		align-items: center;
		margin-bottom: 12px;
		flex-wrap: wrap;
	}
	#mode-label {
		font-size: 13px;
		color: #6b655a;
		margin-right: 4px;
	}
	button {
		font: inherit;
		padding: 6px 14px;
		border-radius: 6px;
		border: 1px solid #c9c0ae;
		background: #fff;
		color: #2b2b28;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		background: #1f4e79;
		color: #fff;
		border-color: #1f4e79;
	}
	.panel {
		border: 1px solid #e0d8c8;
		border-radius: 8px;
		padding: 12px;
		margin-bottom: 10px;
		background: #fffdf8;
	}
	.panel-head {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
		font-weight: 600;
		color: #4a463d;
		margin-bottom: 8px;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		display: inline-block;
		flex: none;
	}
	.blue {
		background: #1f6fb2;
	}
	.green {
		background: #1e7d46;
	}
	.amber {
		background: #b45309;
	}
	.purple {
		background: #6d3fa0;
	}
	.content {
		font-size: 16px;
		margin: 0;
	}
	.line {
		font-family: ui-monospace, monospace;
		font-size: 14px;
		margin: 4px 0;
		padding: 4px 8px;
		border-radius: 4px;
	}
	.del {
		color: #b3261e;
		background: #fbe9e7;
	}
	.add {
		color: #14532d;
		background: #e6f4ea;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		margin: 8px 0 0;
		color: #4a463d;
	}
	:global([data-theme='dark']) .diff-figure {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4da;
	}
	:global([data-theme='dark']) figcaption,
	:global([data-theme='dark']) #mode-label {
		color: #a9b0c2;
	}
	:global([data-theme='dark']) button {
		background: #1a2740;
		color: #e8e4da;
		border-color: #33415e;
	}
	:global([data-theme='dark']) button[aria-pressed='true'] {
		background: #3d7ab8;
		border-color: #3d7ab8;
		color: #fff;
	}
	:global([data-theme='dark']) .panel {
		background: #16223a;
		border-color: #26334d;
	}
	:global([data-theme='dark']) .panel-head,
	:global([data-theme='dark']) .status {
		color: #c9cfdd;
	}
	:global([data-theme='dark']) .del {
		color: #ff9d94;
		background: #3a1f1d;
	}
	:global([data-theme='dark']) .add {
		color: #8fe0ae;
		background: #17301f;
	}
	@media (max-width: 320px) {
		.diff-figure {
			padding: 12px;
		}
		.line {
			font-size: 13px;
		}
	}
</style>
