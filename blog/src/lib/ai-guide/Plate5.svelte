<script lang="ts">
	type Kind = 'folder' | 'venv' | 'exe' | 'json' | 'deps';
	type Node = {
		id: string;
		name: string;
		kind: Kind;
		label: string;
		children?: { id: string; name: string; kind: Kind; label: string }[];
	};

	const tree: Node[] = [
		{
			id: 'ws',
			name: 'workspace',
			kind: 'folder',
			label: 'root',
			children: [
				{ id: 'py', name: 'python-demo/.venv/Scripts/python.exe', kind: 'exe', label: '.exe' },
				{ id: 'web', name: 'web-demo/package.json', kind: 'json', label: '.json' },
				{ id: 'nm', name: 'web-demo/node_modules', kind: 'deps', label: 'deps' }
			]
		}
	];

	let expanded = $state<string[]>(['ws']);

	function toggle(id: string) {
		if (expanded.includes(id)) {
			expanded = expanded.filter((item) => item !== id);
		} else {
			expanded = [...expanded, id];
		}
	}
</script>

<figure class="diagram">
	<figcaption>
		<strong>図：workspace ツリーの読み取り</strong>
		<span
			>青＝フォルダ、緑＝仮想環境、朱＝実行ファイル、琥珀＝設定、紫＝依存。未導入の項目は作成されず、表示もされない。</span
		>
	</figcaption>
	<ul class="tree">
		{#each tree as node (node.id)}
			<li class="node">
				<div class="row">
					<button
						type="button"
						class="toggle"
						aria-expanded={expanded.includes(node.id)}
						aria-label={`${node.name} を${expanded.includes(node.id) ? '折りたたむ' : '展開する'}`}
						onclick={() => toggle(node.id)}
					>
						<span class="mark" aria-hidden="true"></span>
						<span class="name">{node.name}</span>
						<span class="tag tag-{node.kind}">{node.label}</span>
					</button>
				</div>
				{#if node.children && expanded.includes(node.id)}
					<ul class="children">
						{#each node.children as child (child.id)}
							<li class="node">
								<div class="row">
									<span class="leaf">
										<span class="mark mark-{child.kind}" aria-hidden="true"></span>
										<span class="name">{child.name}</span>
										<span class="tag tag-{child.kind}">{child.label}</span>
									</span>
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</li>
		{/each}
	</ul>
	<p class="note">
		注：未導入の依存・ファイルはツリーに現れない。実在するものだけが枝線で示される。
	</p>
</figure>

<style>
	.diagram {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 16px;
		border: 1px solid #e7ded2;
		border-radius: 12px;
		background: #fffaf2;
		color: #2b2620;
		font-size: 14px;
		line-height: 1.55;
	}
	figcaption {
		display: grid;
		gap: 4px;
		margin-bottom: 12px;
	}
	figcaption strong {
		font-size: 15px;
		letter-spacing: 0.02em;
	}
	figcaption span {
		font-size: 13px;
		color: #6b6257;
	}
	.tree,
	.children {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.children {
		margin-left: 18px;
		padding-left: 14px;
		border-left: 1px solid #d8cfc2;
	}
	.node {
		position: relative;
		padding: 5px 0;
	}
	.node::before {
		content: '';
		position: absolute;
		left: -14px;
		top: 0;
		height: 50%;
		width: 14px;
		border-bottom: 1px solid #d8cfc2;
	}
	.children .node:last-child::after {
		content: '';
		position: absolute;
		left: -14px;
		top: 50%;
		bottom: -5px;
		width: 1px;
		background: transparent;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.toggle,
	.leaf {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		width: 100%;
		padding: 6px 8px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
	}
	.toggle {
		cursor: pointer;
	}
	.toggle:hover {
		background: #f4ecdf;
	}
	.toggle:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 2px;
	}
	.name {
		overflow-wrap: anywhere;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 13px;
	}
	.mark {
		flex: 0 0 auto;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		background: #2563eb;
	}
	.mark-venv {
		background: #15803d;
		border-radius: 50%;
	}
	.mark-exe {
		background: #dc2626;
		border-radius: 2px;
	}
	.mark-json {
		background: #d97706;
		border-radius: 50%;
	}
	.mark-deps {
		background: #7c3aed;
		border-radius: 3px;
	}
	.tag {
		flex: 0 0 auto;
		margin-left: auto;
		padding: 2px 7px;
		border-radius: 999px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.03em;
	}
	.tag-folder {
		background: #dbeafe;
		color: #1e40af;
	}
	.tag-venv {
		background: #dcfce7;
		color: #166534;
	}
	.tag-exe {
		background: #fee2e2;
		color: #991b1b;
	}
	.tag-json {
		background: #fef3c7;
		color: #92400e;
	}
	.tag-deps {
		background: #ede9fe;
		color: #5b21b6;
	}
	.note {
		margin: 12px 0 0;
		padding-top: 10px;
		border-top: 1px dashed #e0d6c8;
		font-size: 12px;
		color: #6b6257;
	}
	:global([data-theme='dark']) .diagram {
		background: #101a2e;
		border-color: #26334d;
		color: #e8edf7;
	}
	:global([data-theme='dark']) figcaption span,
	:global([data-theme='dark']) .note {
		color: #a9b4c9;
	}
	:global([data-theme='dark']) .children {
		border-left-color: #33415e;
	}
	:global([data-theme='dark']) .node::before {
		border-bottom-color: #33415e;
	}
	:global([data-theme='dark']) .toggle:hover {
		background: #1a2740;
	}
	:global([data-theme='dark']) .tag-folder {
		background: #1e3a5f;
		color: #bfdbfe;
	}
	:global([data-theme='dark']) .tag-venv {
		background: #143a26;
		color: #bbf7d0;
	}
	:global([data-theme='dark']) .tag-exe {
		background: #451a1a;
		color: #fecaca;
	}
	:global([data-theme='dark']) .tag-json {
		background: #422c0a;
		color: #fde68a;
	}
	:global([data-theme='dark']) .tag-deps {
		background: #2e1f4d;
		color: #ddd6fe;
	}
	@media (max-width: 360px) {
		.diagram {
			padding: 12px;
		}
		.tag {
			display: none;
		}
		.name {
			font-size: 12px;
		}
	}
</style>
