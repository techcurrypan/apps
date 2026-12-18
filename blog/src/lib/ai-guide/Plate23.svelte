<script lang="ts">
	type Id = 'running' | 'retry' | 'handoff';
	interface StateDef {
		id: Id;
		label: string;
		verdict: string;
		actions: string[];
		note: string;
	}
	const states: StateDef[] = [
		{
			id: 'running',
			label: 'running',
			verdict: '待機する',
			actions: ['状態を再確認せず待つ', '同一IDの再送はしない', 'タイムアウトまで監視を継続'],
			note: '中断・再実行は禁止。'
		},
		{
			id: 'retry',
			label: 'retry',
			verdict: '不足分のみ再実行',
			actions: ['同じIDを維持する', '未完了項目だけを再送', '完了済みは再実行しない'],
			note: 'ID変更は重複実行の原因。'
		},
		{
			id: 'handoff',
			label: 'handoff',
			verdict: '試行を終了する',
			actions: ['試行を打ち切る', '結果を記録して引き継ぐ', '次の担当へ状態を渡す'],
			note: '再開は別の試行として扱う。'
		}
	];
	let selected = $state<Id>('running');
	const current = $derived(states.find((s) => s.id === selected)!);
</script>

<figure class="fig">
	<figcaption>
		図1.
		処理状態の診断表。状態ボタンを選ぶと、その状態で取るべき対応がリスト表示される。runningは待機、retryは同一IDで不足分のみ再実行、handoffは試行終了。色と文字で状態を区別し、線や文字の重なりはない。
	</figcaption>
	<h2 class="title">処理状態 × 対応診断表</h2>
	<div class="btns" role="group" aria-label="処理状態を選択">
		{#each states as s (s.id)}
			<button
				type="button"
				class="btn"
				class:on={selected === s.id}
				data-k={s.id}
				onclick={() => (selected = s.id)}
				aria-pressed={selected === s.id}
			>
				<span class="dot" aria-hidden="true"></span>{s.label}
			</button>
		{/each}
	</div>
	<div class="panel" data-k={current.id}>
		<p class="headline">
			<span class="tag">{current.label}</span><span class="verdict">{current.verdict}</span>
		</p>
		<ul>
			{#each current.actions as a (a)}
				<li><span class="mark" aria-hidden="true"></span>{a}</li>
			{/each}
		</ul>
		<p class="note"><span class="warn" aria-hidden="true">!</span>{current.note}</p>
	</div>
</figure>

<style>
	.fig {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 16px;
		background: #fdf9f2;
		border: 1px solid #e7ddcc;
		border-radius: 10px;
		font-family: system-ui, sans-serif;
		color: #2b2620;
	}
	.fig :global(figcaption) {
		font-size: 14px;
		line-height: 1.6;
		color: #5a5245;
		margin: 0 0 12px;
	}
	.title {
		font-size: 16px;
		margin: 0 0 10px;
		letter-spacing: 0.02em;
	}
	.btns {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 12px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		padding: 8px 12px;
		border-radius: 999px;
		border: 1.5px solid #cfc4ae;
		background: #fff;
		color: #2b2620;
		cursor: pointer;
	}
	.btn .dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #888;
	}
	.btn[data-k='running'] .dot {
		background: #2563eb;
	}
	.btn[data-k='retry'] .dot {
		background: #b45309;
	}
	.btn[data-k='handoff'] .dot {
		background: #7c3aed;
	}
	.btn.on {
		border-color: #2b2620;
		box-shadow: 0 0 0 2px rgba(43, 38, 32, 0.15);
		font-weight: 600;
	}
	.panel {
		border: 1px solid #e0d5c0;
		border-radius: 8px;
		padding: 12px 14px;
		background: #fffdf8;
	}
	.headline {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
		margin: 0 0 10px;
		font-size: 14px;
	}
	.tag {
		font-weight: 700;
		padding: 3px 10px;
		border-radius: 6px;
		color: #fff;
	}
	.panel[data-k='running'] .tag {
		background: #2563eb;
	}
	.panel[data-k='retry'] .tag {
		background: #b45309;
	}
	.panel[data-k='handoff'] .tag {
		background: #7c3aed;
	}
	.verdict {
		font-weight: 600;
	}
	ul {
		list-style: none;
		margin: 0 0 10px;
		padding: 0;
	}
	li {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		font-size: 14px;
		line-height: 1.6;
		padding: 4px 0;
		border-bottom: 1px dashed #e7ddcc;
	}
	li:last-child {
		border-bottom: none;
	}
	.mark {
		flex: 0 0 auto;
		width: 8px;
		height: 8px;
		margin-top: 7px;
		background: #15803d;
		border-radius: 2px;
	}
	.note {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		font-size: 14px;
		line-height: 1.5;
		color: #8a3b1e;
		background: #fbeee6;
		border-radius: 6px;
		padding: 8px 10px;
		margin: 0;
	}
	.warn {
		flex: 0 0 auto;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: #e0532f;
		color: #fff;
		font-size: 12px;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	@media (max-width: 340px) {
		.fig {
			padding: 12px;
		}
		.btn {
			font-size: 13px;
			padding: 7px 10px;
		}
	}
	:global([data-theme='dark']) .fig {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .fig :global(figcaption) {
		color: #b9b2a2;
	}
	:global([data-theme='dark']) .title {
		color: #f2eee4;
	}
	:global([data-theme='dark']) .btn {
		background: #18233a;
		border-color: #33415e;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .btn.on {
		border-color: #e8e4da;
		box-shadow: 0 0 0 2px rgba(232, 228, 218, 0.2);
	}
	:global([data-theme='dark']) .panel {
		background: #141f36;
		border-color: #26334d;
	}
	:global([data-theme='dark']) li {
		border-bottom-color: #26334d;
	}
	:global([data-theme='dark']) .note {
		background: #2a1d18;
		color: #f0b49a;
	}
	:global([data-theme='dark']) .mark {
		background: #4ade80;
	}
</style>
