<script lang="ts">
	type Svc = { port: number; name: string; role: string; color: string; shape: string };
	const services: Svc[] = [
		{ port: 8080, name: 'api-gateway', role: '入口ゲートウェイ', color: '#2563eb', shape: '●' },
		{ port: 8081, name: 'auth-service', role: '認証・トークン発行', color: '#c2410c', shape: '▲' },
		{ port: 8082, name: 'worker', role: 'バックグラウンド処理', color: '#15803d', shape: '■' },
		{ port: 8000, name: 'data-api', role: 'データ取得API', color: '#b45309', shape: '◆' },
		{ port: 3000, name: 'web-frontend', role: 'フロントエンド', color: '#7c3aed', shape: '●' }
	];
	let selected = $state<number | null>(null);
	const active = $derived(selected === null ? null : services[selected]);
	function toggle(i: number) {
		selected = selected === i ? null : i;
	}
</script>

<figure class="timeline">
	<figcaption>
		<strong>図1.</strong> start-all.bat による起動順（時系列・非比例）。番号は起動順、色と形はサービスを区別。クリックで詳細を表示。
	</figcaption>
	<ol>
		{#each services as s, i (s.port)}
			<li>
				<button
					type="button"
					class="node"
					style="--c:{s.color}"
					aria-pressed={selected === i}
					onclick={() => toggle(i)}
				>
					<span class="badge">{i + 1}</span>
					<span class="dot" aria-hidden="true">{s.shape}</span>
					<span class="body">
						<span class="title"><span class="port">:{s.port}</span> {s.name}</span>
						<span class="role">{s.role}</span>
					</span>
				</button>
			</li>
		{/each}
	</ol>
	<p class="detail" aria-live="polite">
		{#if active}
			<label for="detail">選択中</label>
			<span id="detail">{active.name}（:{active.port}）— {active.role}</span>
		{:else}
			<span id="detail">項目をクリックすると詳細を表示します</span>
		{/if}
	</p>
</figure>

<style>
	figure.timeline {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 16px 14px;
		background: #fdf9f3;
		border: 1px solid #e5ddd0;
		border-radius: 10px;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
		color: #2b2620;
	}
	figcaption {
		font-size: 13px;
		line-height: 1.6;
		margin-bottom: 12px;
		color: #5a5348;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		position: relative;
	}
	ol::before {
		content: '';
		position: absolute;
		left: 27px;
		top: 14px;
		bottom: 14px;
		width: 2px;
		background: #d8cfc0;
	}
	li {
		position: relative;
		margin: 0 0 10px;
	}
	li:last-child {
		margin-bottom: 0;
	}
	.node {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		background: #fff;
		border: 1px solid #e0d7c8;
		border-radius: 8px;
		padding: 10px 12px;
		cursor: pointer;
		text-align: left;
		font-size: 14px;
		line-height: 1.5;
		color: inherit;
	}
	.node:hover,
	.node[aria-pressed='true'] {
		border-color: var(--c);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 25%, transparent);
	}
	.badge {
		flex: 0 0 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--c);
		color: #fff;
		font-weight: 700;
		display: grid;
		place-items: center;
		font-size: 14px;
	}
	.dot {
		flex: 0 0 auto;
		color: var(--c);
		font-size: 16px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.title {
		font-weight: 700;
		font-size: 14px;
	}
	.port {
		color: var(--c);
		font-variant-numeric: tabular-nums;
	}
	.role {
		font-size: 14px;
		color: #5a5348;
	}
	.detail {
		margin: 12px 0 0;
		padding: 8px 10px;
		border-radius: 6px;
		background: #f3ede2;
		font-size: 14px;
		min-height: 1.5em;
	}
	.detail label {
		font-weight: 700;
		margin-right: 6px;
	}
	@media (max-width: 340px) {
		.node {
			padding: 8px;
			gap: 8px;
		}
		.role {
			font-size: 13px;
		}
	}
	:global([data-theme='dark']) figure.timeline {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4da;
	}
	:global([data-theme='dark']) figcaption,
	:global([data-theme='dark']) .role {
		color: #b9b2a4;
	}
	:global([data-theme='dark']) ol::before {
		background: #2c3a57;
	}
	:global([data-theme='dark']) .node {
		background: #18233a;
		border-color: #2c3a57;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .detail {
		background: #18233a;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .badge {
		color: #0d1526;
	}
</style>
