<script lang="ts">
	let current = $state(0);
	const stations = [
		{ name: '作業中', en: 'WORK', color: '#2563eb', desc: 'ローカルで編集・検証' },
		{ name: 'ステージ', en: 'STAGE', color: '#d97706', desc: 'ステージングへ反映' },
		{ name: 'コミット', en: 'COMMIT', color: '#7c3aed', desc: '変更を履歴として確定' },
		{ name: 'リモート', en: 'REMOTE', color: '#dc2626', desc: 'リモートへ送信' },
		{ name: '公開', en: 'PUBLISH', color: '#059669', desc: '図解のみ・実際の公開はしない' }
	];
	function next() {
		if (current < stations.length - 1) current++;
	}
</script>

<figure class="rail-figure">
	<figcaption class="rail-caption">
		図を読み取るポイント：左の線は工程の流れ、丸は到達した駅、色と文字で工程を区別。ボタンは図の進行のみで、実際の公開は行いません。
	</figcaption>
	<ol class="rail">
		{#each stations as s, i (s.name)}
			<li class="stop" class:reached={i <= current} class:current={i === current}>
				<span class="dot" style="--c:{s.color}"></span>
				<span class="meta">
					<span class="name"><span class="chip" style="--c:{s.color}">{s.en}</span>{s.name}</span>
					<span class="desc">{s.desc}</span>
				</span>
			</li>
		{/each}
	</ol>
	<button type="button" class="next" onclick={next} disabled={current === stations.length - 1}>
		{current === stations.length - 1 ? '最終駅（公開は行いません）' : '次の工程へ'}
	</button>
</figure>

<style>
	.rail-figure {
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		background: #fdf9f3;
		color: #2b2620;
		border: 1px solid #e5ddd0;
		border-radius: 12px;
		padding: 16px 18px 18px;
		box-sizing: border-box;
		font-family: 'Hiragino Sans', 'Yu Gothic', sans-serif;
	}
	.rail-caption {
		font-size: 14px;
		line-height: 1.6;
		margin-bottom: 14px;
		color: #5a5248;
	}
	.rail {
		list-style: none;
		margin: 0;
		padding: 0 0 0 26px;
		position: relative;
	}
	.rail::before {
		content: '';
		position: absolute;
		left: 8px;
		top: 10px;
		bottom: 10px;
		width: 3px;
		background: #d8cfc0;
		border-radius: 2px;
	}
	.stop {
		display: flex;
		gap: 12px;
		align-items: flex-start;
		padding: 9px 0;
		position: relative;
	}
	.dot {
		position: absolute;
		left: -26px;
		top: 12px;
		width: 19px;
		height: 19px;
		border-radius: 50%;
		background: #fff;
		border: 3px solid #c9bfae;
		box-sizing: border-box;
	}
	.stop.reached .dot {
		border-color: var(--c, #2563eb);
		background: var(--c, #2563eb);
	}
	.stop.current .dot {
		box-shadow: 0 0 0 4px color-mix(in srgb, var(--c, #2563eb) 25%, transparent);
	}
	.meta {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
	}
	.name {
		font-size: 15px;
		font-weight: 700;
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.chip {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.05em;
		color: #fff;
		background: var(--c);
		border-radius: 4px;
		padding: 2px 6px;
	}
	.desc {
		font-size: 14px;
		color: #6b6257;
		line-height: 1.5;
	}
	.next {
		margin-top: 12px;
		width: 100%;
		padding: 12px;
		font-size: 15px;
		font-weight: 700;
		border: none;
		border-radius: 8px;
		background: #2563eb;
		color: #fff;
		cursor: pointer;
	}
	.next:disabled {
		background: #9aa3ad;
		cursor: default;
	}
	:global([data-theme='dark']) .rail-figure {
		background: #101a2e;
		color: #e8e4da;
		border-color: #24314d;
	}
	:global([data-theme='dark']) .rail-caption {
		color: #b9b2a4;
	}
	:global([data-theme='dark']) .rail::before {
		background: #2c3a58;
	}
	:global([data-theme='dark']) .dot {
		background: #101a2e;
		border-color: #3a4a6b;
	}
	:global([data-theme='dark']) .desc {
		color: #a9b0c0;
	}
	:global([data-theme='dark']) .next {
		background: #3b82f6;
	}
	:global([data-theme='dark']) .next:disabled {
		background: #2c3a58;
		color: #8b93a5;
	}
	@media (max-width: 360px) {
		.rail-figure {
			padding: 12px;
		}
		.name {
			font-size: 14px;
		}
	}
</style>
