<script lang="ts">
	type Interval = 'stdio' | 'http';
	let selected = $state<Interval | null>(null);
	const desc = $derived(
		selected === 'stdio'
			? 'Codex ⇄ 中継プログラム：標準入出力の対。stdin は青実線、stdout は青破線で往復。'
			: selected === 'http'
				? '中継プログラム → Strata：HTTP。朱の二重破線で一方向。'
				: '区間をクリックすると説明が表示されます。'
	);
</script>

<figure class="fig">
	<figcaption class="cap">
		<strong>図1.</strong> Codex と Strata の二通信区間。左は標準入出力の対、右は HTTP。色と線種で区間を区別。
	</figcaption>

	<div class="diagram">
		<div class="node">
			<span class="chip blue">Codex</span>
			<span class="sub">クライアント</span>
		</div>

		<button
			class="conn"
			class:on={selected === 'stdio'}
			onclick={() => (selected = selected === 'stdio' ? null : 'stdio')}
			aria-pressed={selected === 'stdio'}
			aria-label="標準入出力区間を選択"
		>
			<svg viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
				<line x1="4" y1="14" x2="116" y2="14" class="l-blue" />
				<line x1="4" y1="30" x2="116" y2="30" class="l-blue dash" />
				<path d="M112 10 l8 4 -8 4 z" class="f-blue" />
				<path d="M8 26 l-8 4 8 4 z" class="f-blue" />
			</svg>
			<span class="tag blue">stdin / stdout</span>
		</button>

		<div class="node">
			<span class="chip purple">中継プログラム</span>
			<span class="sub">中継</span>
		</div>

		<button
			class="conn"
			class:on={selected === 'http'}
			onclick={() => (selected = selected === 'http' ? null : 'http')}
			aria-pressed={selected === 'http'}
			aria-label="HTTP区間を選択"
		>
			<svg viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
				<line x1="4" y1="18" x2="116" y2="18" class="l-red" />
				<line x1="4" y1="26" x2="116" y2="26" class="l-red thin" />
				<path d="M112 12 l8 6 -8 6 z" class="f-red" />
			</svg>
			<span class="tag red">HTTP</span>
		</button>

		<div class="node">
			<span class="chip green">Strata</span>
			<span class="sub">サーバ</span>
		</div>
	</div>

	<p class="desc" aria-live="polite">{desc}</p>

	<ul class="legend">
		<li><span class="sw blue"></span>標準入出力（往復）</li>
		<li><span class="sw red"></span>HTTP（一方向）</li>
		<li><span class="sw amber"></span>中継点</li>
	</ul>
</figure>

<style>
	.fig {
		margin: 0;
		padding: 12px;
		background: #fdf9f2;
		border: 1px solid #e5ddcd;
		border-radius: 10px;
		max-width: 720px;
		width: 100%;
		box-sizing: border-box;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
		color: #2b2a26;
	}
	.cap {
		font-size: 14px;
		line-height: 1.6;
		margin: 0 0 12px;
		color: #4a463c;
	}
	.diagram {
		display: grid;
		grid-template-columns: 1fr 1.2fr 1fr 1.2fr 1fr;
		align-items: center;
		gap: 6px;
	}
	.node {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		text-align: center;
	}
	.chip {
		font-size: 14px;
		font-weight: 700;
		padding: 6px 10px;
		border-radius: 8px;
		color: #fff;
		line-height: 1.3;
	}
	.sub {
		font-size: 12px;
		color: #6b6558;
	}
	.blue {
		background: #2563eb;
	}
	.red {
		background: #d9481f;
	}
	.green {
		background: #15803d;
	}
	.purple {
		background: #7c3aed;
	}
	.conn {
		background: none;
		border: 1px dashed transparent;
		border-radius: 8px;
		padding: 4px 2px;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}
	.conn:hover,
	.conn.on {
		border-color: #b9ad93;
		background: #f6efe1;
	}
	.conn:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 2px;
	}
	.conn svg {
		width: 100%;
		height: 40px;
		display: block;
	}
	.l-blue {
		stroke: #2563eb;
		stroke-width: 3;
	}
	.l-blue.dash {
		stroke-dasharray: 6 5;
	}
	.l-red {
		stroke: #d9481f;
		stroke-width: 3;
		stroke-dasharray: 9 5;
	}
	.l-red.thin {
		stroke-width: 1.5;
		stroke-dasharray: 3 4;
	}
	.f-blue {
		fill: #2563eb;
	}
	.f-red {
		fill: #d9481f;
	}
	.tag {
		font-size: 12px;
		font-weight: 700;
	}
	.tag.blue {
		color: #1d4ed8;
	}
	.tag.red {
		color: #b93a15;
	}
	.desc {
		font-size: 14px;
		line-height: 1.6;
		margin: 12px 0 0;
		min-height: 2.6em;
		color: #3d3a32;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 16px;
		list-style: none;
		padding: 10px 0 0;
		margin: 10px 0 0;
		border-top: 1px solid #e5ddcd;
		font-size: 13px;
		color: #4a463c;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.sw {
		width: 18px;
		height: 6px;
		border-radius: 3px;
		display: inline-block;
	}
	.sw.blue {
		background: #2563eb;
	}
	.sw.red {
		background: #d9481f;
	}
	.sw.amber {
		background: #d97706;
	}
	@media (max-width: 420px) {
		.diagram {
			grid-template-columns: 1fr 1fr 1fr;
			grid-template-rows: auto auto auto;
		}
		.conn:nth-of-type(2) {
			grid-column: 1 / -1;
		}
		.node:nth-of-type(1) {
			grid-column: 1;
		}
		.conn:nth-of-type(1) {
			grid-column: 2 / -1;
		}
		.node:nth-of-type(2) {
			grid-column: 1;
		}
		.node:nth-of-type(3) {
			grid-column: 3;
		}
		.chip {
			font-size: 12px;
			padding: 5px 6px;
		}
	}
	:global([data-theme='dark']) .fig {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4d8;
	}
	:global([data-theme='dark']) .cap,
	:global([data-theme='dark']) .desc,
	:global([data-theme='dark']) .legend {
		color: #cfc9b8;
	}
	:global([data-theme='dark']) .sub {
		color: #9aa3b8;
	}
	:global([data-theme='dark']) .conn:hover,
	:global([data-theme='dark']) .conn.on {
		background: #1a2740;
		border-color: #3a4a6b;
	}
	:global([data-theme='dark']) .legend {
		border-color: #26334d;
	}
	:global([data-theme='dark']) .tag.blue {
		color: #7fa8ff;
	}
	:global([data-theme='dark']) .tag.red {
		color: #ff9a6b;
	}
	:global([data-theme='dark']) .l-blue {
		stroke: #7fa8ff;
	}
	:global([data-theme='dark']) .f-blue {
		fill: #7fa8ff;
	}
	:global([data-theme='dark']) .l-red {
		stroke: #ff8a5c;
	}
	:global([data-theme='dark']) .l-red.thin {
		stroke: #ff8a5c;
	}
	:global([data-theme='dark']) .f-red {
		fill: #ff8a5c;
	}
</style>
