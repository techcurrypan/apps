<script lang="ts">
	let context = $state(false);
	const base = [
		{ key: '届いた', label: '届いた', value: 60, color: '#2563eb', shape: 'sq' },
		{ key: 'ない', label: 'ない', value: 25, color: '#d97706', shape: 'dia' },
		{ key: '破れた', label: '破れた', value: 10, color: '#dc2626', shape: 'tri' },
		{ key: 'その他', label: 'その他', value: 5, color: '#7c3aed', shape: 'cir' }
	];
	const custom = [
		{ key: '届いた', label: '届いた', value: 45, color: '#2563eb', shape: 'sq' },
		{ key: 'ない', label: 'ない', value: 30, color: '#d97706', shape: 'dia' },
		{ key: '破れた', label: '破れた', value: 15, color: '#dc2626', shape: 'tri' },
		{ key: 'その他', label: 'その他', value: 10, color: '#7c3aed', shape: 'cir' }
	];
	const rows = $derived(context ? custom : base);
	const title = $derived(context ? '棚を探したが、予約した本が' : '予約した本が');
	const total = $derived(rows.reduce((s, r) => s + r.value, 0));
</script>

<figure class="fig">
	<figcaption class="cap">
		<strong>図1</strong> 予約した本の続き候補の確率（架空の例）。横棒の長さは割合、右端の数値は%。色と形で候補を区別し、合計は100%。ボタンで文脈付きの自作数値へ切り替え可能。
	</figcaption>
	<div class="head">
		<h2>{title}</h2>
		<button type="button" onclick={() => (context = !context)} aria-pressed={context}>
			{context ? '文脈なしに戻す' : '文脈を加える'}
		</button>
	</div>
	<ul class="rows">
		{#each rows as r, i (r.key)}
			<li class="row">
				<div class="meta">
					<span class="name" id={`name-${i}`}
						><i class={`mark ${r.shape}`} aria-hidden="true"></i>{r.label}</span
					>
					<span class="val">{r.value}%</span>
				</div>
				<div
					class="track"
					role="img"
					aria-labelledby={`name-${i}`}
					aria-label={`${r.label} ${r.value}%`}
				>
					<div class="fill" style={`width:${r.value}%;background:${r.color}`}></div>
				</div>
			</li>
		{/each}
	</ul>
	<p class="note">合計 {total}%（架空の例・実在の統計ではありません）</p>
</figure>

<style>
	.fig {
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 14px 16px 12px;
		background: #fffdf8;
		border: 1px solid #e7e0d2;
		border-radius: 10px;
		color: #2b2a26;
		font:
			14px/1.5 system-ui,
			sans-serif;
		box-sizing: border-box;
	}
	.cap {
		font-size: 14px;
		color: #5b564c;
		margin: 0 0 10px;
	}
	.head {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 10px;
	}
	h2 {
		font-size: 15px;
		line-height: 1.4;
		margin: 0;
		font-weight: 650;
	}
	button {
		flex: 0 0 auto;
		font: inherit;
		font-size: 14px;
		padding: 6px 10px;
		border-radius: 8px;
		border: 1px solid #c9c0ae;
		background: #fff;
		color: #2b2a26;
		cursor: pointer;
	}
	button:hover {
		background: #f4efe4;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.row {
		display: grid;
		gap: 4px;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		align-items: baseline;
	}
	.name {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-weight: 600;
		min-width: 0;
	}
	.val {
		font-variant-numeric: tabular-nums;
		font-weight: 700;
		white-space: nowrap;
	}
	.mark {
		width: 11px;
		height: 11px;
		flex: 0 0 auto;
		display: inline-block;
	}
	.sq {
		background: #2563eb;
		border-radius: 2px;
	}
	.dia {
		background: #d97706;
		transform: rotate(45deg);
		border-radius: 2px;
	}
	.tri {
		width: 0;
		height: 0;
		background: transparent;
		border-left: 6px solid transparent;
		border-right: 6px solid transparent;
		border-bottom: 11px solid #dc2626;
	}
	.cir {
		background: #7c3aed;
		border-radius: 50%;
	}
	.track {
		height: 18px;
		background: #efe9dc;
		border-radius: 5px;
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: 5px 0 0 5px;
		min-width: 3px;
	}
	.note {
		margin: 10px 0 0;
		font-size: 14px;
		color: #6b655a;
	}
	@media (max-width: 360px) {
		.head {
			flex-direction: column;
		}
		button {
			align-self: flex-start;
		}
	}
	:global([data-theme='dark']) .fig {
		background: #101a2e;
		border-color: #26334d;
		color: #e8ecf5;
	}
	:global([data-theme='dark']) .cap,
	:global([data-theme='dark']) .note {
		color: #b9c2d6;
	}
	:global([data-theme='dark']) button {
		background: #18233a;
		border-color: #33415e;
		color: #e8ecf5;
	}
	:global([data-theme='dark']) button:hover {
		background: #22304d;
	}
	:global([data-theme='dark']) .track {
		background: #1d2942;
	}
	:global([data-theme='dark']) .sq {
		background: #60a5fa;
	}
	:global([data-theme='dark']) .dia {
		background: #fbbf24;
	}
	:global([data-theme='dark']) .tri {
		border-bottom-color: #f87171;
	}
	:global([data-theme='dark']) .cir {
		background: #c4b5fd;
	}
</style>
