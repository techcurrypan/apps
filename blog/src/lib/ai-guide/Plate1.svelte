<script lang="ts">
	type Item = { id: string; label: string; note: string; identifying: boolean; checked: boolean };
	const items = $state<Item[]>([
		{ id: 'name', label: '架空の宛名', note: '識別情報', identifying: true, checked: false },
		{ id: 'order', label: '架空注文番号', note: '識別情報', identifying: true, checked: false },
		{ id: 'title', label: '書名', note: '非識別', identifying: false, checked: true },
		{ id: 'date', label: '入荷予定日', note: '非識別', identifying: false, checked: true }
	]);
	const identifyingSelected = $derived(items.some((i) => i.identifying && i.checked));
	const previewText = $derived(
		items
			.filter((i) => i.checked)
			.map((i) => i.label)
			.join(' / ') || '（選択なし）'
	);
</script>

<figure class="diagram">
	<figcaption class="caption">
		図1.
		注文票から送信する情報を選ぶ操作模型。識別情報（宛名・注文番号）を選ぶと朱色で「要確認」と表示される。緑は安全保証ではない。外部通信は行わない。
	</figcaption>
	<div class="panel">
		<fieldset class="controls">
			<legend>送信する情報を選択</legend>
			{#each items as item (item.id)}
				<label class="row" class:id-item={item.identifying}>
					<input type="checkbox" bind:checked={item.checked} onclick={() => {}} />
					<span class="tag" class:verm={item.identifying} class:blue={!item.identifying}
						>{item.label}</span
					>
					<span class="note">{item.note}</span>
				</label>
			{/each}
		</fieldset>
		<div class="preview" aria-live="polite">
			<p class="preview-title">送信予定文（プレビュー）</p>
			<p class="preview-body">{previewText}</p>
			{#if identifyingSelected}
				<p class="warn">
					<span class="dot verm"></span>識別情報を選択中：要確認（朱）。送信前に内容を確認すること。
				</p>
			{:else}
				<p class="ok">
					<span class="dot green"></span>識別情報は含まない。ただし緑は安全保証ではない。
				</p>
			{/if}
			<p class="meta"><span class="dot amber"></span>外部通信なし：この図はローカル表示のみ。</p>
		</div>
	</div>
</figure>

<style>
	figure.diagram {
		margin: 0;
		padding: 0;
		width: 100%;
		max-width: 720px;
		background: #fdf9f3;
		border: 1px solid #e3d9c8;
		border-radius: 10px;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
		color: #2b2a26;
	}
	.caption {
		font-size: 14px;
		line-height: 1.6;
		padding: 10px 14px 0;
		color: #5a5347;
	}
	.panel {
		padding: 12px 14px 14px;
		display: grid;
		gap: 12px;
	}
	fieldset.controls {
		border: 1px solid #e3d9c8;
		border-radius: 8px;
		padding: 10px 12px;
		margin: 0;
	}
	legend {
		font-size: 14px;
		font-weight: 700;
		color: #1d4ed8;
		padding: 0 6px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 4px;
		border-bottom: 1px dashed #e8e0d2;
		font-size: 14px;
		cursor: pointer;
	}
	.row:last-child {
		border-bottom: none;
	}
	.row input {
		width: 18px;
		height: 18px;
		accent-color: #1d4ed8;
		flex: none;
	}
	.tag {
		font-size: 13px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 999px;
		white-space: nowrap;
	}
	.tag.blue {
		background: #dbeafe;
		color: #1e3a8a;
	}
	.tag.verm {
		background: #fde2d8;
		color: #8a2a12;
	}
	.note {
		font-size: 13px;
		color: #6b6355;
	}
	.preview {
		background: #ffffff;
		border: 1px solid #e3d9c8;
		border-radius: 8px;
		padding: 12px;
	}
	.preview-title {
		margin: 0 0 6px;
		font-size: 13px;
		font-weight: 700;
		color: #6d28d9;
		letter-spacing: 0.04em;
	}
	.preview-body {
		margin: 0 0 10px;
		font-size: 15px;
		line-height: 1.6;
		color: #2b2a26;
		word-break: break-word;
	}
	.warn,
	.ok,
	.meta {
		margin: 6px 0 0;
		font-size: 14px;
		line-height: 1.5;
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}
	.warn {
		color: #8a2a12;
	}
	.ok {
		color: #14532d;
	}
	.meta {
		color: #7c4a03;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		flex: none;
		margin-top: 5px;
	}
	.dot.verm {
		background: #c2410c;
	}
	.dot.green {
		background: #15803d;
	}
	.dot.amber {
		background: #d97706;
	}
	@media (max-width: 340px) {
		.row {
			flex-wrap: wrap;
		}
		.tag {
			white-space: normal;
		}
	}
	:global([data-theme='dark']) figure.diagram {
		background: #101a2e;
		border-color: #24344f;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .caption {
		color: #b8b2a4;
	}
	:global([data-theme='dark']) fieldset.controls {
		border-color: #24344f;
	}
	:global([data-theme='dark']) legend {
		color: #93c5fd;
	}
	:global([data-theme='dark']) .row {
		border-bottom-color: #24344f;
	}
	:global([data-theme='dark']) .note {
		color: #a8a294;
	}
	:global([data-theme='dark']) .tag.blue {
		background: #1e3a5f;
		color: #bfdbfe;
	}
	:global([data-theme='dark']) .tag.verm {
		background: #4a2418;
		color: #fdba9a;
	}
	:global([data-theme='dark']) .preview {
		background: #16233a;
		border-color: #24344f;
	}
	:global([data-theme='dark']) .preview-title {
		color: #c4b5fd;
	}
	:global([data-theme='dark']) .preview-body {
		color: #e8e4da;
	}
	:global([data-theme='dark']) .warn {
		color: #fdba9a;
	}
	:global([data-theme='dark']) .ok {
		color: #86efac;
	}
	:global([data-theme='dark']) .meta {
		color: #fcd34d;
	}
</style>
