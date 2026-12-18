<script lang="ts">
	let hasFirst = $state(true);
	let hasSecond = $state(false);
	let verified = $state(false);
	const status = $derived(!hasFirst || !hasSecond ? 'warn' : verified ? 'ok' : 'check');
	const statusText = $derived(
		status === 'warn'
			? '警告：後半（00002）が欠けています。読み込み不可。'
			: status === 'check'
				? '注意：両方そろっていますが、形式と版の確認が必要です。'
				: '確認済み：形式と版を確認しました。'
	);
</script>

<figure class="gguf-fig">
	<figcaption class="fig-title">分割GGUFのファイル模式図</figcaption>
	<div class="controls">
		<label class="chk"
			><input type="checkbox" bind:checked={hasFirst} onchange={() => {}} /> 00001 を用意</label
		>
		<label class="chk"><input type="checkbox" bind:checked={hasSecond} /> 00002 を用意</label>
	</div>
	<div class="diagram">
		<div class="paper" class:missing={!hasFirst}>
			<svg viewBox="0 0 40 48" aria-hidden="true"
				><path d="M4 2h24l8 8v36H4z" fill="none" stroke="currentColor" stroke-width="2.5" /><path
					d="M28 2v8h8"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
				/></svg
			>
			<span class="pname">model-00001-of-00002.gguf</span>
			<span class="ptag blue">前半</span>
		</div>
		<div class="link" aria-hidden="true"></div>
		<div class="paper" class:missing={!hasSecond}>
			<svg viewBox="0 0 40 48" aria-hidden="true"
				><path d="M4 2h24l8 8v36H4z" fill="none" stroke="currentColor" stroke-width="2.5" /><path
					d="M28 2v8h8"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
				/></svg
			>
			<span class="pname">model-00002-of-00002.gguf</span>
			<span class="ptag purple">後半</span>
		</div>
	</div>
	<p
		class="status"
		class:warn={status === 'warn'}
		class:check={status === 'check'}
		class:ok={status === 'ok'}
		role="status"
	>
		{statusText}
	</p>
	{#if status === 'check'}
		<button class="btn" onclick={() => (verified = true)}>形式と版を確認した</button>
	{/if}
	<p class="note">
		読み取りポイント：前半・後半は対で扱う。後半欠落は警告、そろっても形式と版の確認が必要。
	</p>
</figure>

<style>
	.gguf-fig {
		margin: 0;
		padding: 16px;
		border: 1px solid #e3ddd2;
		border-radius: 10px;
		background: #fdfbf7;
		max-width: 720px;
		width: 100%;
		box-sizing: border-box;
		font-size: 14px;
		color: #2b2a26;
	}
	.fig-title {
		font-size: 15px;
		font-weight: 600;
		margin-bottom: 10px;
		letter-spacing: 0.02em;
	}
	.controls {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 12px;
	}
	.chk {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		cursor: pointer;
	}
	.diagram {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.paper {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 12px 10px;
		border: 1.5px solid #c9c2b4;
		border-radius: 8px;
		background: #fff;
		min-width: 120px;
		flex: 1 1 140px;
		max-width: 240px;
		color: #3a6ea5;
	}
	.paper svg {
		width: 40px;
		height: 48px;
	}
	.paper.missing {
		opacity: 0.45;
		border-style: dashed;
		color: #b3402a;
	}
	.pname {
		font-size: 12px;
		word-break: break-all;
		text-align: center;
		color: inherit;
	}
	.ptag {
		font-size: 12px;
		font-weight: 600;
		padding: 2px 10px;
		border-radius: 999px;
		color: #fff;
	}
	.blue {
		background: #2f5d8a;
	}
	.purple {
		background: #6b4a8f;
	}
	.link {
		width: 34px;
		height: 2px;
		background: #8a8378;
		flex: 0 0 auto;
	}
	.status {
		margin: 12px 0 0;
		padding: 8px 12px;
		border-radius: 6px;
		font-size: 14px;
		font-weight: 600;
	}
	.warn {
		background: #fbe3dc;
		color: #8f2f1a;
		border: 1px solid #d98a76;
	}
	.check {
		background: #fdf0d3;
		color: #7a5410;
		border: 1px solid #e0b95e;
	}
	.ok {
		background: #e2f2e4;
		color: #1d6b2f;
		border: 1px solid #7fbf8d;
	}
	.btn {
		margin-top: 10px;
		padding: 8px 14px;
		font-size: 14px;
		border-radius: 6px;
		border: 1px solid #2f5d8a;
		background: #2f5d8a;
		color: #fff;
		cursor: pointer;
	}
	.note {
		margin: 12px 0 0;
		font-size: 13px;
		line-height: 1.6;
		color: #5c564c;
		border-top: 1px solid #e3ddd2;
		padding-top: 10px;
	}
	@media (max-width: 360px) {
		.diagram {
			gap: 4px;
		}
		.link {
			width: 18px;
		}
		.pname {
			font-size: 11px;
		}
	}
	:global([data-theme='dark']) .gguf-fig {
		background: #16233a;
		border-color: #2c3d5c;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .paper {
		background: #1d2c46;
		border-color: #3a4d70;
		color: #8fb6dd;
	}
	:global([data-theme='dark']) .paper.missing {
		color: #e08a70;
	}
	:global([data-theme='dark']) .link {
		background: #4a5c7d;
	}
	:global([data-theme='dark']) .warn {
		background: #3d1f18;
		color: #f0a58c;
		border-color: #7a3a28;
	}
	:global([data-theme='dark']) .check {
		background: #3a2c12;
		color: #f0cd7a;
		border-color: #7a5c22;
	}
	:global([data-theme='dark']) .ok {
		background: #16301f;
		color: #8fd6a0;
		border-color: #2f6b3d;
	}
	:global([data-theme='dark']) .note {
		color: #b8b2a4;
		border-color: #2c3d5c;
	}
	:global([data-theme='dark']) .btn {
		background: #3a6ea5;
		border-color: #3a6ea5;
	}
</style>
