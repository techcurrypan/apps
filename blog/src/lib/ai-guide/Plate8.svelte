<script lang="ts">
	type Cell = { key: string; label: string; value: number; tone: string; note: string };
	const cells: Cell[] = [
		{ key: 'tp', label: '真陽性', value: 2, tone: 'blue', note: '誤記ありを指摘できた件数' },
		{
			key: 'fp',
			label: '偽陽性（誤報）',
			value: 1,
			tone: 'vermilion',
			note: '誤記なしを誤って指摘した件数'
		},
		{ key: 'fn', label: '見逃し', value: 0, tone: 'amber', note: '誤記ありを指摘できなかった件数' },
		{ key: 'tn', label: '真陰性', value: 7, tone: 'green', note: '誤記なしをそのまま通した件数' }
	];
	let selected = $state<string>('tp');
	const current = $derived(cells.find((c) => c.key === selected)!);
</script>

<figure class="cm">
	<figcaption>
		<strong>図1. 2×2混同行列（架空の10件）</strong>
		行は実際の誤記の有無、列は指摘の有無。真陽性2・偽陽性1・見逃し0・真陰性7。 見逃し（琥珀）と誤報（朱）は色と文字で区別。セルをクリックすると詳細を表示。
	</figcaption>
	<table>
		<thead>
			<tr>
				<th scope="col" class="corner">実際＼指摘</th>
				<th scope="col">指摘あり</th>
				<th scope="col">指摘なし</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row">誤記あり</th>
				<td
					><button
						class="cell blue"
						class:on={selected === 'tp'}
						onclick={() => (selected = 'tp')}
						aria-pressed={selected === 'tp'}
						><span class="n">2</span><span class="t">真陽性</span></button
					></td
				>
				<td
					><button
						class="cell amber"
						class:on={selected === 'fn'}
						onclick={() => (selected = 'fn')}
						aria-pressed={selected === 'fn'}
						><span class="n">0</span><span class="t">見逃し</span></button
					></td
				>
			</tr>
			<tr>
				<th scope="row">誤記なし</th>
				<td
					><button
						class="cell vermilion"
						class:on={selected === 'fp'}
						onclick={() => (selected = 'fp')}
						aria-pressed={selected === 'fp'}
						><span class="n">1</span><span class="t">誤報</span></button
					></td
				>
				<td
					><button
						class="cell green"
						class:on={selected === 'tn'}
						onclick={() => (selected = 'tn')}
						aria-pressed={selected === 'tn'}
						><span class="n">7</span><span class="t">真陰性</span></button
					></td
				>
			</tr>
		</tbody>
	</table>
	<p class="detail" aria-live="polite">
		<span
			class="dot"
			class:blue={current.tone === 'blue'}
			class:vermilion={current.tone === 'vermilion'}
			class:amber={current.tone === 'amber'}
			class:green={current.tone === 'green'}
		></span>{current.label}：{current.value}件 — {current.note}
	</p>
</figure>

<style>
	.cm {
		margin: 0;
		padding: 12px;
		background: #fdf9f2;
		border: 1px solid #e6ddcd;
		border-radius: 10px;
		max-width: 720px;
		width: 100%;
		box-sizing: border-box;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
		color: #2b2620;
	}
	figcaption {
		font-size: 13px;
		line-height: 1.6;
		margin: 0 0 10px;
		color: #4a4238;
	}
	figcaption strong {
		display: block;
		font-size: 14px;
		color: #1f1a14;
		margin-bottom: 2px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	th,
	td {
		border: 1px solid #ddd2bf;
		padding: 4px;
		text-align: center;
	}
	thead th {
		background: #efe7d8;
		font-size: 13px;
		font-weight: 600;
	}
	tbody th {
		background: #f5efe3;
		font-size: 13px;
		width: 22%;
	}
	.corner {
		font-size: 11px;
		color: #6b6154;
	}
	.cell {
		width: 100%;
		min-height: 56px;
		border: none;
		border-radius: 8px;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		font-family: inherit;
	}
	.n {
		font-size: 22px;
		font-weight: 700;
		line-height: 1;
	}
	.t {
		font-size: 12px;
		font-weight: 600;
	}
	.blue {
		background: #e3ecf7;
		color: #1d4e7e;
	}
	.blue.on {
		outline: 3px solid #1d4e7e;
	}
	.vermilion {
		background: #fbe4dc;
		color: #a83a1c;
	}
	.vermilion.on {
		outline: 3px solid #a83a1c;
	}
	.amber {
		background: #fdf0d3;
		color: #8a5a00;
	}
	.amber.on {
		outline: 3px solid #8a5a00;
	}
	.green {
		background: #e2f1e4;
		color: #1e6b34;
	}
	.green.on {
		outline: 3px solid #1e6b34;
	}
	.detail {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		margin: 10px 0 0;
		padding: 8px 10px;
		background: #f6f0e4;
		border-radius: 8px;
		line-height: 1.5;
	}
	.dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		flex: none;
	}
	.dot.blue {
		background: #1d4e7e;
	}
	.dot.vermilion {
		background: #a83a1c;
	}
	.dot.amber {
		background: #b97a00;
	}
	.dot.green {
		background: #1e6b34;
	}
	@media (max-width: 360px) {
		.n {
			font-size: 18px;
		}
		.t {
			font-size: 11px;
		}
		thead th,
		tbody th {
			font-size: 11px;
		}
		.detail {
			font-size: 13px;
		}
	}
	:global([data-theme='dark']) .cm {
		background: #16233a;
		border-color: #2c3d5c;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) figcaption {
		color: #c9c2b2;
	}
	:global([data-theme='dark']) figcaption strong {
		color: #f4efe4;
	}
	:global([data-theme='dark']) th,
	:global([data-theme='dark']) td {
		border-color: #2c3d5c;
	}
	:global([data-theme='dark']) thead th {
		background: #1f2f4d;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) tbody th {
		background: #1b2a45;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) .corner {
		color: #9aa7bd;
	}
	:global([data-theme='dark']) .blue {
		background: #1e3a5c;
		color: #a9c8ea;
	}
	:global([data-theme='dark']) .blue.on {
		outline-color: #a9c8ea;
	}
	:global([data-theme='dark']) .vermilion {
		background: #4a2418;
		color: #f2b39a;
	}
	:global([data-theme='dark']) .vermilion.on {
		outline-color: #f2b39a;
	}
	:global([data-theme='dark']) .amber {
		background: #453416;
		color: #f0cd7e;
	}
	:global([data-theme='dark']) .amber.on {
		outline-color: #f0cd7e;
	}
	:global([data-theme='dark']) .green {
		background: #173a24;
		color: #a5dcb2;
	}
	:global([data-theme='dark']) .green.on {
		outline-color: #a5dcb2;
	}
	:global([data-theme='dark']) .detail {
		background: #1b2a45;
		color: #e8e2d6;
	}
	:global([data-theme='dark']) .dot.blue {
		background: #a9c8ea;
	}
	:global([data-theme='dark']) .dot.vermilion {
		background: #f2b39a;
	}
	:global([data-theme='dark']) .dot.amber {
		background: #f0cd7e;
	}
	:global([data-theme='dark']) .dot.green {
		background: #a5dcb2;
	}
	figure.cm table {
		display: table;
		table-layout: fixed;
		width: 100%;
	}

	figure.cm table th,
	figure.cm table td {
		min-width: 0;
		white-space: normal;
		overflow-wrap: anywhere;
		box-sizing: border-box;
	}

	@media (max-width: 640px) {
		figure.cm table th,
		figure.cm table td {
			padding-left: 2px;
			padding-right: 2px;
		}
	}
</style>
