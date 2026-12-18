<figure class="matrix">
	<figcaption class="title">図1 データ持ち出しの権限マトリクス（架空の社内規定）</figcaption>
	<table>
		<thead>
			<tr>
				<th scope="col">項目</th>
				<th scope="col">社内担当者</th>
				<th scope="col">外部AI</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row">氏名</th>
				<td><span class="ok">許可</span></td>
				<td><span class="warn">要確認</span></td>
			</tr>
			<tr>
				<th scope="row">公開規約</th>
				<td><span class="ok">許可</span></td>
				<td><span class="no">不可</span></td>
			</tr>
			<tr>
				<th scope="row">仮の注文例</th>
				<td><span class="ok">許可</span></td>
				<td><span class="warn">要確認</span></td>
			</tr>
		</tbody>
	</table>
	<ul class="legend">
		<li><span class="ok">許可</span> 社内利用範囲で持ち出し可</li>
		<li><span class="warn">要確認</span> 担当者の承認後に持ち出し可</li>
		<li><span class="no">不可</span> 持ち出し禁止</li>
	</ul>
	<p class="note">
		読み取りポイント：外部AIは氏名・仮の注文例でも要確認、公開規約は不可。社内担当者は全項目許可。
	</p>
</figure>

<style>
	.matrix {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 12px;
		background: #fdf9f2;
		border: 1px solid #e3d9c8;
		border-radius: 8px;
		color: #2b2b2b;
		font-size: 14px;
		line-height: 1.6;
	}
	.title {
		font-size: 14px;
		font-weight: 700;
		color: #1d4ed8;
		margin: 0 0 10px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	th,
	td {
		border: 1px solid #d8cfbf;
		padding: 8px 6px;
		text-align: center;
		word-break: break-word;
	}
	thead th {
		background: #1d4ed8;
		color: #ffffff;
		font-size: 14px;
	}
	tbody th {
		background: #f0e9dc;
		color: #4a3f2e;
		font-size: 14px;
		text-align: left;
	}
	.ok,
	.warn,
	.no {
		display: inline-block;
		padding: 2px 8px;
		border-radius: 4px;
		font-weight: 700;
		font-size: 14px;
		white-space: nowrap;
	}
	.ok {
		background: #dcfce7;
		color: #166534;
		border: 1px solid #16a34a;
	}
	.warn {
		background: #fef3c7;
		color: #92400e;
		border: 1px solid #d97706;
	}
	.no {
		background: #fee2e2;
		color: #991b1b;
		border: 1px solid #dc2626;
	}
	.legend {
		list-style: none;
		padding: 0;
		margin: 10px 0 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		font-size: 14px;
	}
	.note {
		margin: 10px 0 0;
		padding-top: 8px;
		border-top: 1px dashed #d8cfbf;
		font-size: 14px;
		color: #5b4a2f;
	}
	:global([data-theme='dark']) .matrix {
		background: #101a2e;
		border-color: #2a3a5c;
		color: #e6e9f2;
	}
	:global([data-theme='dark']) .title {
		color: #93c5fd;
	}
	:global([data-theme='dark']) th,
	:global([data-theme='dark']) td {
		border-color: #2a3a5c;
	}
	:global([data-theme='dark']) thead th {
		background: #1e3a8a;
		color: #ffffff;
	}
	:global([data-theme='dark']) tbody th {
		background: #1a2740;
		color: #cbd5e1;
	}
	:global([data-theme='dark']) .ok {
		background: #14532d;
		color: #bbf7d0;
		border-color: #22c55e;
	}
	:global([data-theme='dark']) .warn {
		background: #451a03;
		color: #fde68a;
		border-color: #f59e0b;
	}
	:global([data-theme='dark']) .no {
		background: #450a0a;
		color: #fecaca;
		border-color: #ef4444;
	}
	:global([data-theme='dark']) .note {
		border-color: #2a3a5c;
		color: #c7d2e8;
	}
	@media (max-width: 300px) {
		.matrix {
			padding: 8px;
		}
		th,
		td {
			padding: 6px 4px;
			font-size: 13px;
		}
		.ok,
		.warn,
		.no {
			font-size: 13px;
			padding: 2px 5px;
		}
	}
	figure.matrix table {
		display: table;
		table-layout: fixed;
		width: 100%;
	}

	figure.matrix table th,
	figure.matrix table td {
		min-width: 0;
		white-space: normal;
		overflow-wrap: anywhere;
		box-sizing: border-box;
	}

	@media (max-width: 640px) {
		figure.matrix table th,
		figure.matrix table td {
			padding-left: 2px;
			padding-right: 2px;
		}
	}
</style>
