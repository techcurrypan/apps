<script lang="ts">
	type Loc = 'apps' | 'apps/blog';
	let loc = $state<Loc>('apps');

	const data: Record<
		Loc,
		{ id: string; role: string; roleLabel: string; path: string; cmd: string; valid: boolean }[]
	> = {
		apps: [
			{
				id: 'root',
				role: 'root',
				roleLabel: '起動場所',
				path: 'apps',
				cmd: 'pnpm --filter apps dev',
				valid: true
			},
			{
				id: 'parent',
				role: 'parent',
				roleLabel: '親',
				path: 'apps/web',
				cmd: 'pnpm --filter web build',
				valid: true
			},
			{
				id: 'child',
				role: 'child',
				roleLabel: '子',
				path: 'apps/web/home',
				cmd: 'pnpm --filter home test',
				valid: false
			},
			{
				id: 'user',
				role: 'user',
				roleLabel: 'ユーザー',
				path: 'apps/web',
				cmd: 'pnpm --filter web dev',
				valid: true
			}
		],
		'apps/blog': [
			{
				id: 'root',
				role: 'root',
				roleLabel: '起動場所',
				path: 'apps/blog',
				cmd: 'pnpm --filter blog dev',
				valid: true
			},
			{
				id: 'parent',
				role: 'parent',
				roleLabel: '親',
				path: 'apps/blog/src',
				cmd: 'pnpm --filter blog build',
				valid: true
			},
			{
				id: 'child',
				role: 'child',
				roleLabel: '子',
				path: 'apps/blog/posts',
				cmd: 'pnpm --filter posts test',
				valid: false
			},
			{
				id: 'user',
				role: 'user',
				roleLabel: 'ユーザー',
				path: 'apps/blog',
				cmd: 'pnpm --filter blog dev',
				valid: true
			}
		]
	};

	const nodes = $derived(data[loc]);
</script>

<figure class="diagram">
	<figcaption>
		<strong>図の読み取りポイント</strong>
		起動場所を「apps」と「apps/blog」で切り替え、階層（親→子）に沿って有効な指示がどこに適用されるかを確認する。青＝ユーザー、紫＝親、緑＝子、琥珀＝起動場所、朱＝無効。文字と形で区別し、線は階層関係のみを示す。
	</figcaption>

	<div class="toggle" role="group" aria-label="起動場所の切替">
		<button type="button" class:on={loc === 'apps'} onclick={() => (loc = 'apps')}>apps</button>
		<button type="button" class:on={loc === 'apps/blog'} onclick={() => (loc = 'apps/blog')}
			>apps/blog</button
		>
	</div>

	<ol class="tree">
		{#each nodes as n, i (n.id)}
			<li class="node" style="--d:{i}">
				<span class="badge" data-role={n.role}>{n.roleLabel}</span>
				<div class="body">
					<span class="path">{n.path}</span>
					<code>{n.cmd}</code>
					<span class="verdict" data-ok={n.valid}>{n.valid ? '有効' : '無効'}</span>
				</div>
			</li>
		{/each}
	</ol>
</figure>

<style>
	figure.diagram {
		box-sizing: border-box;
		max-width: 720px;
		width: 100%;
		margin: 0 auto;
		padding: 16px;
		background: #faf7f1;
		border: 1px solid #e5ddd0;
		border-radius: 10px;
		font-size: 14px;
		line-height: 1.6;
		color: #2b2620;
	}
	figcaption {
		font-size: 14px;
		margin-bottom: 12px;
		color: #4a4238;
	}
	figcaption strong {
		display: block;
		font-size: 13px;
		letter-spacing: 0.05em;
		color: #6b5f4f;
		margin-bottom: 4px;
	}
	.toggle {
		display: flex;
		gap: 8px;
		margin-bottom: 14px;
	}
	.toggle button {
		flex: 1;
		padding: 8px 10px;
		font-size: 14px;
		font-family: inherit;
		border: 1px solid #d8cfc0;
		border-radius: 6px;
		background: #fff;
		color: #4a4238;
		cursor: pointer;
	}
	.toggle button.on {
		background: #1d4ed8;
		border-color: #1d4ed8;
		color: #fff;
		font-weight: 600;
	}
	.tree {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.node {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		padding: 10px 12px;
		background: #fff;
		border: 1px solid #e8e0d2;
		border-left: 4px solid #c9bfae;
		border-radius: 8px;
	}
	.node[style*='--d:0'] {
		border-left-color: #d97706;
	}
	.node[style*='--d:1'] {
		border-left-color: #7c3aed;
	}
	.node[style*='--d:2'] {
		border-left-color: #059669;
	}
	.node[style*='--d:3'] {
		border-left-color: #2563eb;
	}
	.badge {
		flex: 0 0 auto;
		font-size: 12px;
		font-weight: 700;
		padding: 3px 8px;
		border-radius: 999px;
		color: #fff;
		white-space: nowrap;
	}
	.badge[data-role='root'] {
		background: #b45309;
	}
	.badge[data-role='parent'] {
		background: #6d28d9;
	}
	.badge[data-role='child'] {
		background: #047857;
	}
	.badge[data-role='user'] {
		background: #1d4ed8;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.path {
		font-weight: 600;
		font-size: 14px;
	}
	code {
		font-size: 13px;
		background: #f1ece2;
		padding: 2px 6px;
		border-radius: 4px;
		overflow-wrap: anywhere;
	}
	.verdict {
		font-size: 12px;
		font-weight: 700;
	}
	.verdict[data-ok='true'] {
		color: #047857;
	}
	.verdict[data-ok='false'] {
		color: #c2410c;
	}
	.verdict[data-ok='true']::before {
		content: '● ';
	}
	.verdict[data-ok='false']::before {
		content: '✕ ';
	}
	@media (max-width: 360px) {
		figure.diagram {
			padding: 12px;
		}
		.node {
			flex-direction: column;
			gap: 6px;
		}
	}
	:global([data-theme='dark']) figure.diagram {
		background: #101c2e;
		border-color: #24344d;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) figcaption {
		color: #c9c0ae;
	}
	:global([data-theme='dark']) figcaption strong {
		color: #9aa7bb;
	}
	:global([data-theme='dark']) .toggle button {
		background: #16233a;
		border-color: #2c3d5c;
		color: #d8d2c4;
	}
	:global([data-theme='dark']) .toggle button.on {
		background: #3b82f6;
		border-color: #3b82f6;
		color: #0b1526;
	}
	:global([data-theme='dark']) .node {
		background: #16233a;
		border-color: #24344d;
		border-left-color: #3a4c6e;
	}
	:global([data-theme='dark']) .node[style*='--d:0'] {
		border-left-color: #f59e0b;
	}
	:global([data-theme='dark']) .node[style*='--d:1'] {
		border-left-color: #a78bfa;
	}
	:global([data-theme='dark']) .node[style*='--d:2'] {
		border-left-color: #34d399;
	}
	:global([data-theme='dark']) .node[style*='--d:3'] {
		border-left-color: #60a5fa;
	}
	:global([data-theme='dark']) code {
		background: #1e2c45;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) .verdict[data-ok='true'] {
		color: #34d399;
	}
	:global([data-theme='dark']) .verdict[data-ok='false'] {
		color: #fb923c;
	}
</style>
