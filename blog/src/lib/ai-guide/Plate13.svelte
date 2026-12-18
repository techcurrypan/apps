<script lang="ts">
	let step = $state(0);

	const rows = $derived([
		{
			name: 'Qwen4',
			port: '8080',
			status: step === 0 ? '待機' : step === 1 ? '使用中' : '解放完了',
			tone: step === 0 ? 'amber' : step === 1 ? 'blue' : 'green'
		},
		{ name: 'Flash-Next', port: '8081', status: '待機', tone: 'amber' },
		{
			name: 'Inkling',
			port: '8082',
			status: step === 3 ? '使用中' : '待機',
			tone: step === 3 ? 'purple' : 'amber'
		}
	]);

	const gpuText = $derived(
		step === 0 ? '空き' : step === 1 ? 'Qwen4 使用中' : step === 2 ? '解放完了' : 'Inkling 使用中'
	);
</script>

<figure class="gpu-figure">
	<figcaption class="gpu-title">GPU切替の操作模型（3待受）</figcaption>
	<div class="gpu-area" data-state={step}>
		<span class="gpu-label">GPU 領域</span>
		<span class="gpu-state">{gpuText}</span>
	</div>
	<ul class="gpu-rows">
		{#each rows as row (row.name)}
			<li class="gpu-row">
				<span class="lamp" data-tone={row.tone} aria-hidden="true"></span>
				<span class="row-name">{row.name}</span>
				<span class="row-port">{row.port}</span>
				<span class="row-status" data-tone={row.tone}>{row.status}</span>
			</li>
		{/each}
	</ul>
	<div class="gpu-controls" role="group" aria-label="状態切替">
		<button type="button" onclick={() => (step = 0)} aria-pressed={step === 0}>初期</button>
		<button type="button" onclick={() => (step = 1)} aria-pressed={step === 1}>Qwen4 を使用</button>
		<button type="button" onclick={() => (step = 2)} aria-pressed={step === 2}>解放完了</button>
		<button type="button" onclick={() => (step = 3)} aria-pressed={step === 3}
			>Inkling を使用</button
		>
	</div>
	<p class="gpu-note">
		図を読むポイント：待受は常に3つ残り、同時ロードは発生しない。解放はサーバー名ではなくGPUが空いた状態を示す。
	</p>
</figure>

<style>
	.gpu-figure {
		margin: 0 auto;
		max-width: 720px;
		width: 100%;
		box-sizing: border-box;
		padding: 16px;
		background: #fdf9f2;
		border: 1px solid #e5dccb;
		border-radius: 10px;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
		color: #2b2a26;
	}
	.gpu-title {
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.04em;
		margin-bottom: 10px;
		color: #6b5d3f;
	}
	.gpu-area {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		padding: 12px 14px;
		border-radius: 8px;
		border: 2px solid #d9a441;
		background: #fdf3dd;
		margin-bottom: 12px;
		transition:
			background 0.25s,
			border-color 0.25s;
	}
	.gpu-area[data-state='1'] {
		background: #e8f0fd;
		border-color: #2f5fd0;
	}
	.gpu-area[data-state='2'] {
		background: #e9f7ee;
		border-color: #1e8a4c;
	}
	.gpu-area[data-state='3'] {
		background: #f1e9fb;
		border-color: #7a3fc4;
	}
	.gpu-label {
		font-size: 14px;
		font-weight: 700;
		color: #b3401f;
	}
	.gpu-state {
		font-size: 14px;
		font-weight: 600;
	}
	.gpu-rows {
		list-style: none;
		margin: 0 0 12px;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.gpu-row {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		background: #fffdf8;
		border: 1px solid #e8e0d0;
		border-radius: 6px;
		font-size: 14px;
	}
	.lamp {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		flex: none;
	}
	.lamp[data-tone='amber'] {
		background: #d9a441;
	}
	.lamp[data-tone='blue'] {
		background: #2f5fd0;
	}
	.lamp[data-tone='green'] {
		background: #1e8a4c;
	}
	.lamp[data-tone='purple'] {
		background: #7a3fc4;
	}
	.row-name {
		font-weight: 600;
	}
	.row-port {
		font-variant-numeric: tabular-nums;
		color: #6b655a;
	}
	.row-status {
		font-weight: 600;
		white-space: nowrap;
	}
	.row-status[data-tone='amber'] {
		color: #8a6414;
	}
	.row-status[data-tone='blue'] {
		color: #2f5fd0;
	}
	.row-status[data-tone='green'] {
		color: #1e8a4c;
	}
	.row-status[data-tone='purple'] {
		color: #7a3fc4;
	}
	.gpu-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 10px;
	}
	.gpu-controls button {
		font: inherit;
		font-size: 14px;
		padding: 8px 12px;
		border-radius: 6px;
		border: 1px solid #c9bfa8;
		background: #fffdf8;
		color: #2b2a26;
		cursor: pointer;
	}
	.gpu-controls button[aria-pressed='true'] {
		background: #2b2a26;
		color: #fdf9f2;
		border-color: #2b2a26;
	}
	.gpu-note {
		font-size: 14px;
		line-height: 1.6;
		margin: 0;
		color: #5a544a;
	}
	:global([data-theme='dark']) .gpu-figure {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .gpu-title {
		color: #d8b96a;
	}
	:global([data-theme='dark']) .gpu-area {
		background: #2a2416;
		border-color: #d9a441;
	}
	:global([data-theme='dark']) .gpu-area[data-state='1'] {
		background: #16233f;
		border-color: #6f93e8;
	}
	:global([data-theme='dark']) .gpu-area[data-state='2'] {
		background: #14291f;
		border-color: #4cc07e;
	}
	:global([data-theme='dark']) .gpu-area[data-state='3'] {
		background: #231a38;
		border-color: #b07fe0;
	}
	:global([data-theme='dark']) .gpu-label {
		color: #ff8a5c;
	}
	:global([data-theme='dark']) .gpu-row {
		background: #182238;
		border-color: #2a3854;
	}
	:global([data-theme='dark']) .row-port {
		color: #a9a294;
	}
	:global([data-theme='dark']) .row-status[data-tone='amber'] {
		color: #e8c06a;
	}
	:global([data-theme='dark']) .row-status[data-tone='blue'] {
		color: #8faef0;
	}
	:global([data-theme='dark']) .row-status[data-tone='green'] {
		color: #6fd39a;
	}
	:global([data-theme='dark']) .row-status[data-tone='purple'] {
		color: #c79ae8;
	}
	:global([data-theme='dark']) .gpu-controls button {
		background: #182238;
		color: #e8e4da;
		border-color: #3a4a6b;
	}
	:global([data-theme='dark']) .gpu-controls button[aria-pressed='true'] {
		background: #e8e4da;
		color: #101a2e;
		border-color: #e8e4da;
	}
	:global([data-theme='dark']) .gpu-note {
		color: #b8b2a4;
	}
	@media (max-width: 340px) {
		.gpu-row {
			grid-template-columns: auto 1fr;
			row-gap: 2px;
		}
		.row-port,
		.row-status {
			grid-column: 2;
		}
	}
</style>
