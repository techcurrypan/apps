<script lang="ts">
	let quoted = $state(true);

	const parts = $derived(
		quoted
			? [
					{ text: '&', cls: 'op', label: '呼び出し演算子' },
					{ text: '".\\my tools\\check.bat"', cls: 'path', label: '引数1（パス全体）' }
				]
			: [
					{ text: '&', cls: 'op', label: '呼び出し演算子' },
					{ text: '.\\my', cls: 'arg', label: '引数1' },
					{ text: 'tools\\check.bat', cls: 'arg', label: '引数2' }
				]
	);
</script>

<figure class="diagram">
	<figcaption>
		図の読み取りポイント：&
		は呼び出し演算子であり連結記号ではありません。引用符の有無で引数の分割位置が変わり、パス内の空白を1つの引数として扱えるかが変わります。
	</figcaption>

	<button type="button" class="toggle" onclick={() => (quoted = !quoted)} aria-pressed={quoted}>
		引用符を{quoted ? '外す' : '付ける'}
	</button>

	<div class="command" aria-label="コマンド表示">
		<span class="tok op">&amp;</span>
		{#each parts as p, i (i)}
			<span class="tok {p.cls}">{p.text}</span>
			{#if i < parts.length - 1}<span class="divider" aria-hidden="true"></span>{/if}
		{/each}
	</div>

	<div class="labels">
		{#each parts as p, i (i)}
			<div class="label {p.cls}">
				<span class="dot" aria-hidden="true"></span>
				<span class="name">{p.label}</span>
			</div>
		{/each}
	</div>

	<p class="note">
		{quoted
			? '引用符あり：パス全体が1つの引数として分離されます。'
			: '引用符なし：空白で分割され、複数の引数になります。'}
	</p>
</figure>

<style>
	figure.diagram {
		margin: 0;
		width: 100%;
		max-width: 720px;
		box-sizing: border-box;
		padding: 16px;
		background: #fdf8ef;
		border: 1px solid #e6dcc8;
		border-radius: 10px;
		color: #2b2620;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
	}
	figcaption {
		font-size: 14px;
		line-height: 1.6;
		color: #5a5142;
		margin: 0 0 12px;
	}
	.toggle {
		font: inherit;
		font-size: 14px;
		padding: 6px 14px;
		border-radius: 6px;
		border: 1px solid #b9a06a;
		background: #fff;
		color: #6b4e12;
		cursor: pointer;
		margin-bottom: 12px;
	}
	.toggle:hover {
		background: #f6ecd6;
	}
	.command {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		font-family: 'SF Mono', Consolas, monospace;
		font-size: clamp(16px, 4.5vw, 24px);
		font-weight: 700;
		padding: 14px 12px;
		background: #fffdf7;
		border: 1px dashed #cbbfa4;
		border-radius: 8px;
		overflow-wrap: anywhere;
	}
	.tok.op {
		color: #6d3bb5;
	}
	.tok.path {
		color: #b3401f;
	}
	.tok.arg {
		color: #1d6f42;
	}
	.divider {
		width: 2px;
		align-self: stretch;
		min-height: 1.4em;
		background: #c98a1b;
	}
	.labels {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		margin-top: 12px;
	}
	.label {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		font-weight: 600;
	}
	.label.op {
		color: #6d3bb5;
	}
	.label.path {
		color: #b3401f;
	}
	.label.arg {
		color: #1d6f42;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: currentColor;
		flex: none;
	}
	.note {
		margin: 12px 0 0;
		font-size: 14px;
		line-height: 1.6;
		color: #6b4e12;
		border-left: 3px solid #c98a1b;
		padding-left: 10px;
	}
	:global([data-theme='dark']) figure.diagram {
		background: #101a2e;
		border-color: #2a3a58;
		color: #e8e4d8;
	}
	:global([data-theme='dark']) figcaption {
		color: #b9b2a0;
	}
	:global([data-theme='dark']) .toggle {
		background: #1a2740;
		border-color: #4a5a7a;
		color: #f0d9a0;
	}
	:global([data-theme='dark']) .toggle:hover {
		background: #22304e;
	}
	:global([data-theme='dark']) .command {
		background: #0c1424;
		border-color: #3a4a6a;
	}
	:global([data-theme='dark']) .tok.op {
		color: #c9a8f0;
	}
	:global([data-theme='dark']) .tok.path {
		color: #ff9d7a;
	}
	:global([data-theme='dark']) .tok.arg {
		color: #7fe0a8;
	}
	:global([data-theme='dark']) .divider {
		background: #f0b64a;
	}
	:global([data-theme='dark']) .label.op {
		color: #c9a8f0;
	}
	:global([data-theme='dark']) .label.path {
		color: #ff9d7a;
	}
	:global([data-theme='dark']) .label.arg {
		color: #7fe0a8;
	}
	:global([data-theme='dark']) .note {
		color: #f0d9a0;
		border-color: #f0b64a;
	}
	@media (max-width: 340px) {
		figure.diagram {
			padding: 12px;
		}
		.command {
			font-size: 15px;
		}
	}
</style>
