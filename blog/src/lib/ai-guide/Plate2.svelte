<figure class="board-fig">
	<svg viewBox="0 0 720 420" role="img" aria-label="PC内部基板模式図">
		<rect class="board" x="8" y="8" width="704" height="404" rx="14" />
		<text class="t-title" x="360" y="34" text-anchor="middle">PC内部 基板模式図（上面）</text>

		<!-- CPU -->
		<rect class="cpu" x="40" y="70" width="170" height="140" rx="10" />
		<rect class="cpu-inner" x="70" y="100" width="110" height="80" rx="6" />
		<text class="t-cpu" x="125" y="145" text-anchor="middle">CPU</text>
		<text class="t-sub" x="125" y="228" text-anchor="middle">左配置</text>

		<!-- RAM -->
		<text class="t-ram" x="565" y="58" text-anchor="middle">RAM 128 GB</text>
		<rect class="ram" x="470" y="70" width="70" height="160" rx="8" />
		<rect class="ram" x="560" y="70" width="70" height="160" rx="8" />
		<line class="ram-line" x1="505" y1="90" x2="505" y2="210" />
		<line class="ram-line" x1="595" y1="90" x2="595" y2="210" />

		<!-- GPU -->
		<rect class="gpu" x="40" y="290" width="640" height="90" rx="10" />
		<text class="t-gpu" x="360" y="330" text-anchor="middle">RTX 4070 SUPER</text>
		<text class="t-vram" x="360" y="358" text-anchor="middle">専用 VRAM 12282 MiB</text>

		<!-- wires -->
		<line class="wire" x1="210" y1="140" x2="470" y2="140" />
		<line class="wire" x1="125" y1="210" x2="125" y2="290" />
		<line class="wire" x1="505" y1="230" x2="505" y2="290" />
		<line class="wire" x1="595" y1="230" x2="595" y2="290" />

		<!-- contacts -->
		<circle class="c-blue" cx="210" cy="140" r="5" />
		<circle class="c-green" cx="470" cy="140" r="5" />
		<circle class="c-blue" cx="125" cy="210" r="5" />
		<circle class="c-amber" cx="125" cy="290" r="5" />
		<circle class="c-green" cx="505" cy="230" r="5" />
		<circle class="c-green" cx="595" cy="230" r="5" />
		<circle class="c-amber" cx="505" cy="290" r="5" />
		<circle class="c-amber" cx="595" cy="290" r="5" />
	</svg>
	<figcaption>
		図を読むポイント：左の青いCPU、右の緑の2本の縦長RAM（128 GB）、下の朱の横長GPU（RTX 4070
		SUPER、専用VRAM 12282
		MiB）。配線は青（CPU系）・緑（RAM系）・琥珀（GPU接点）で色分け。容量・個数は概念図であり実機値ではありません。
	</figcaption>
</figure>

<style>
	.board-fig {
		margin: 0;
		width: 100%;
		max-width: 720px;
		background: #faf6ef;
		border: 1px solid #e3dccd;
		border-radius: 12px;
		padding: 12px;
		box-sizing: border-box;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.board {
		fill: #f3eee2;
		stroke: #d8d0bd;
		stroke-width: 2;
	}
	.t-title {
		font-size: 15px;
		font-weight: 700;
		fill: #3a3428;
		letter-spacing: 0.05em;
	}
	.cpu {
		fill: #dbe7f5;
		stroke: #2f6fb2;
		stroke-width: 2.5;
	}
	.cpu-inner {
		fill: #bcd2ea;
		stroke: #2f6fb2;
		stroke-width: 1.5;
	}
	.t-cpu {
		font-size: 20px;
		font-weight: 700;
		fill: #1d4e7e;
	}
	.t-sub {
		font-size: 12px;
		fill: #5a5344;
	}
	.ram {
		fill: #d9ecd9;
		stroke: #2e7d46;
		stroke-width: 2.5;
	}
	.ram-line {
		stroke: #2e7d46;
		stroke-width: 2;
		stroke-dasharray: 4 4;
	}
	.t-ram {
		font-size: 15px;
		font-weight: 700;
		fill: #1e5c31;
	}
	.gpu {
		fill: #f6dcd4;
		stroke: #c1442e;
		stroke-width: 2.5;
	}
	.t-gpu {
		font-size: 18px;
		font-weight: 700;
		fill: #8f2f1d;
	}
	.t-vram {
		font-size: 13px;
		font-weight: 600;
		fill: #8a5a12;
	}
	.wire {
		stroke: #6b6353;
		stroke-width: 2;
	}
	.c-blue {
		fill: #2f6fb2;
	}
	.c-green {
		fill: #2e7d46;
	}
	.c-amber {
		fill: #c98a1b;
	}
	figcaption {
		margin-top: 10px;
		font-size: 14px;
		line-height: 1.7;
		color: #3a3428;
		border-top: 1px solid #e3dccd;
		padding-top: 10px;
	}
	:global([data-theme='dark']) .board-fig {
		background: #101c2e;
		border-color: #24344e;
	}
	:global([data-theme='dark']) .board {
		fill: #16233a;
		stroke: #2c3f5e;
	}
	:global([data-theme='dark']) .t-title {
		fill: #e8e2d2;
	}
	:global([data-theme='dark']) .cpu {
		fill: #1d3350;
		stroke: #6fa3d8;
	}
	:global([data-theme='dark']) .cpu-inner {
		fill: #27405f;
		stroke: #6fa3d8;
	}
	:global([data-theme='dark']) .t-cpu {
		fill: #a9ccec;
	}
	:global([data-theme='dark']) .t-sub {
		fill: #b9b2a0;
	}
	:global([data-theme='dark']) .ram {
		fill: #1c3527;
		stroke: #5cb87a;
	}
	:global([data-theme='dark']) .ram-line {
		stroke: #5cb87a;
	}
	:global([data-theme='dark']) .t-ram {
		fill: #8fd6a4;
	}
	:global([data-theme='dark']) .gpu {
		fill: #3a211c;
		stroke: #e0705a;
	}
	:global([data-theme='dark']) .t-gpu {
		fill: #f2a48f;
	}
	:global([data-theme='dark']) .t-vram {
		fill: #e8c07a;
	}
	:global([data-theme='dark']) .wire {
		stroke: #7d8aa0;
	}
	:global([data-theme='dark']) .c-blue {
		fill: #6fa3d8;
	}
	:global([data-theme='dark']) .c-green {
		fill: #5cb87a;
	}
	:global([data-theme='dark']) .c-amber {
		fill: #e0a83e;
	}
	:global([data-theme='dark']) figcaption {
		color: #d8d2c2;
		border-color: #24344e;
	}
</style>
