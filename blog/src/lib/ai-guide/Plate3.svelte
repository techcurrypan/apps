<script lang="ts">
	let showExt = $state(true);
	const toggle = () => {
		showExt = !showExt;
	};
	const rows = $derived([
		{
			id: 'py',
			base: 'hello',
			tail: '.py',
			tailClass: 'py',
			type: 'Pythonスクリプト',
			typeClass: 'py'
		},
		{
			id: 'txt',
			base: 'hello.py',
			tail: '.txt',
			tailClass: 'txt',
			type: 'テキスト文書',
			typeClass: 'txt'
		}
	]);
</script>

<figure class="fig">
	<figcaption>
		図1 拡張子表示の切替によるファイル名の見え方。種類欄は変わらず、末尾の拡張子だけが消える。
	</figcaption>
	<div class="screen">
		<div class="titlebar"><span class="folder">Documents</span></div>
		<div class="toolbar">
			<label class="chk">
				<input type="checkbox" checked={showExt} onclick={toggle} />
				<span>拡張子を表示</span>
			</label>
		</div>
		<div class="head row"><span>名前</span><span>種類</span></div>
		<div class="divider"></div>
		{#each rows as r (r.id)}
			<div class="row">
				<span class="name"
					>{r.base}{#if showExt}<span class="tail {r.tailClass}">{r.tail}</span>{/if}</span
				>
				<span class="type {r.typeClass}">{r.type}</span>
			</div>
			<div class="divider"></div>
		{/each}
	</div>
</figure>

<style>
	.fig {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
	}
	.fig :global(figcaption) {
		font-size: 13px;
		color: #5a5348;
		margin: 0 0 10px;
		line-height: 1.6;
	}
	.screen {
		background: #fffdf8;
		border: 1px solid #e3dccf;
		border-radius: 10px;
		overflow: hidden;
		box-shadow: 0 2px 10px rgba(90, 80, 60, 0.08);
	}
	.titlebar {
		background: #f3eee3;
		padding: 10px 14px;
		border-bottom: 1px solid #e3dccf;
	}
	.folder {
		color: #1d5fd1;
		font-weight: 700;
		font-size: 15px;
		letter-spacing: 0.02em;
	}
	.toolbar {
		padding: 10px 14px;
		border-bottom: 1px solid #e3dccf;
	}
	.chk {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		color: #3d382f;
		cursor: pointer;
	}
	.chk input {
		width: 18px;
		height: 18px;
		accent-color: #1d5fd1;
		cursor: pointer;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 12px;
		align-items: center;
		padding: 12px 14px;
		font-size: 14px;
	}
	.head {
		font-size: 12px;
		color: #8a8172;
		letter-spacing: 0.08em;
		padding-top: 10px;
	}
	.name {
		color: #2c2822;
		font-family: Consolas, monospace;
		font-size: 14px;
		word-break: break-all;
	}
	.tail {
		font-weight: 700;
	}
	.tail.py {
		color: #c23a1e;
	}
	.tail.txt {
		color: #7a3fb8;
	}
	.type {
		font-size: 13px;
		font-weight: 600;
		white-space: nowrap;
	}
	.type.py {
		color: #a86a00;
	}
	.type.txt {
		color: #1e7a3c;
	}
	.divider {
		height: 1px;
		background: #ece6d8;
		margin: 0 14px;
	}
	@media (max-width: 300px) {
		.row {
			grid-template-columns: 1fr;
			gap: 4px;
		}
		.type {
			white-space: normal;
		}
	}
	:global([data-theme='dark']) .fig :global(figcaption) {
		color: #b8b2a4;
	}
	:global([data-theme='dark']) .screen {
		background: #16213a;
		border-color: #2a3a5c;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
	}
	:global([data-theme='dark']) .titlebar {
		background: #1d2a47;
		border-color: #2a3a5c;
	}
	:global([data-theme='dark']) .folder {
		color: #6fa8ff;
	}
	:global([data-theme='dark']) .toolbar {
		border-color: #2a3a5c;
	}
	:global([data-theme='dark']) .chk {
		color: #e6e1d4;
	}
	:global([data-theme='dark']) .head {
		color: #8d97b0;
	}
	:global([data-theme='dark']) .name {
		color: #ece7da;
	}
	:global([data-theme='dark']) .tail.py {
		color: #ff8a6b;
	}
	:global([data-theme='dark']) .tail.txt {
		color: #d3a6ff;
	}
	:global([data-theme='dark']) .type.py {
		color: #ffcf6b;
	}
	:global([data-theme='dark']) .type.txt {
		color: #7fe0a0;
	}
	:global([data-theme='dark']) .divider {
		background: #2a3a5c;
	}
</style>
