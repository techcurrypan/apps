<script lang="ts">
	let active = $state('browser');
</script>

<figure class="diagram">
	<figcaption>
		読み取りポイント：ブラウザからOpen WebUI:3000へ要求が流れ、そこから別枝としてStrata:8080とOpen
		Terminal:8000へ分岐する。矢印は要求元→宛先の向き。朱の線は要求フロー、PC外枠は1台のPCという境界を示す。
	</figcaption>
	<div class="pc">
		<span class="pc-label">PC 境界</span>
		<button class="node blue" class:on={active === 'browser'} onclick={() => (active = 'browser')}
			>ブラウザ<small>localhost</small></button
		>
		<div class="vline"></div>
		<button class="node green" class:on={active === 'webui'} onclick={() => (active = 'webui')}
			>Open WebUI<small>:3000</small></button
		>
		<div class="vline"></div>
		<div class="branch">
			<div class="col">
				<div class="vline"></div>
				<button
					class="node amber"
					class:on={active === 'strata'}
					onclick={() => (active = 'strata')}>Strata<small>:8080</small></button
				>
			</div>
			<div class="col">
				<div class="vline"></div>
				<button class="node purple" class:on={active === 'term'} onclick={() => (active = 'term')}
					>Open Terminal<small>:8000</small></button
				>
			</div>
		</div>
	</div>
</figure>

<style>
	.diagram {
		margin: 0;
		width: 100%;
		max-width: 720px;
		font-family: system-ui, sans-serif;
		color: #2b2620;
	}
	figcaption {
		font-size: 13px;
		line-height: 1.6;
		margin: 0 0 10px;
		color: #5a5348;
	}
	.pc {
		position: relative;
		border: 1.5px solid #b9ac99;
		border-radius: 14px;
		padding: 26px 14px 18px;
		background: #fffdf8;
	}
	.pc-label {
		position: absolute;
		top: -10px;
		left: 14px;
		background: #fffdf8;
		padding: 0 8px;
		font-size: 12px;
		letter-spacing: 0.08em;
		color: #8a7d68;
	}
	.node {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		width: 100%;
		max-width: 260px;
		margin: 0 auto;
		padding: 10px 8px;
		border-radius: 10px;
		border: 2px solid;
		background: #fff;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		transition:
			transform 0.15s,
			box-shadow 0.15s;
	}
	.node small {
		font-size: 12px;
		font-weight: 500;
		opacity: 0.85;
	}
	.node.on {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
	}
	.blue {
		border-color: #2563eb;
		color: #1d4ed8;
		background: #eff6ff;
	}
	.green {
		border-color: #15803d;
		color: #166534;
		background: #f0fdf4;
	}
	.amber {
		border-color: #b45309;
		color: #92400e;
		background: #fffbeb;
	}
	.purple {
		border-color: #7e22ce;
		color: #6b21a8;
		background: #faf5ff;
	}
	.vline {
		width: 2px;
		height: 20px;
		margin: 0 auto;
		background: #c2410c;
		position: relative;
	}
	.vline::after {
		content: '';
		position: absolute;
		bottom: -6px;
		left: 50%;
		transform: translateX(-50%);
		border-left: 5px solid transparent;
		border-right: 5px solid transparent;
		border-top: 7px solid #c2410c;
	}
	.branch {
		position: relative;
		display: flex;
		gap: 10px;
		margin-top: 6px;
	}
	.branch::before {
		content: '';
		position: absolute;
		top: 0;
		left: 25%;
		right: 25%;
		height: 2px;
		background: #c2410c;
	}
	.col {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.col .vline {
		margin-top: 0;
	}
	.col .node {
		max-width: none;
	}
	@media (max-width: 420px) {
		.node {
			font-size: 14px;
			padding: 8px 4px;
		}
		.node small {
			font-size: 11px;
		}
		figcaption {
			font-size: 12px;
		}
	}
	:global([data-theme='dark']) .diagram {
		color: #e8e4da;
	}
	:global([data-theme='dark']) figcaption {
		color: #b8b2a4;
	}
	:global([data-theme='dark']) .pc {
		background: #101a2e;
		border-color: #3a4a6b;
	}
	:global([data-theme='dark']) .pc-label {
		background: #101a2e;
		color: #8fa0c0;
	}
	:global([data-theme='dark']) .node {
		background: #18233a;
	}
	:global([data-theme='dark']) .blue {
		border-color: #60a5fa;
		color: #93c5fd;
		background: #16233d;
	}
	:global([data-theme='dark']) .green {
		border-color: #4ade80;
		color: #86efac;
		background: #12251c;
	}
	:global([data-theme='dark']) .amber {
		border-color: #fbbf24;
		color: #fcd34d;
		background: #261f10;
	}
	:global([data-theme='dark']) .purple {
		border-color: #c084fc;
		color: #d8b4fe;
		background: #211631;
	}
	:global([data-theme='dark']) .vline,
	:global([data-theme='dark']) .branch::before {
		background: #fb923c;
	}
	:global([data-theme='dark']) .vline::after {
		border-top-color: #fb923c;
	}
</style>
