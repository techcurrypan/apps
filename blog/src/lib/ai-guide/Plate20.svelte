<script lang="ts">
	let total = $state('12000');
	let cash = $state('5000');
	let output = $state('3500');

	const num = (s: string) => (s.trim() === '' ? NaN : Number(s));
	const t = $derived(num(total));
	const c = $derived(num(cash));
	const o = $derived(num(output));
	const invalid = $derived(
		!isFinite(t) || !isFinite(c) || !isFinite(o) || t < 0 || c < 0 || o < 0 || c > t
	);
	const uncash = $derived(invalid ? NaN : t - c);
	const sum = $derived(invalid ? NaN : t - c + o);
	const level = $derived(
		invalid
			? 'invalid'
			: sum >= 20000 || o >= 8000
				? 'stop'
				: sum >= 10000 || o >= 4000
					? 'warn'
					: 'ok'
	);
	const statusText = $derived(
		level === 'ok' ? '通常' : level === 'warn' ? '警告' : level === 'stop' ? '直接編集停止' : '無効'
	);
	const noteText = $derived(
		level === 'ok'
			? '閾値内。通常どおり編集できます。'
			: level === 'warn'
				? '警告のみ。直接編集は継続できます。'
				: level === 'stop'
					? '直接編集を停止。計算結果のみ表示します。'
					: '入力不正：空欄・負数・キャッシュが入力合計を超える値は無効です。'
	);
	const fmt = (v: number) =>
		isFinite(v) ? new Intl.NumberFormat('ja-JP').format(v) + ' トークン' : '—';
	function reset() {
		total = '12000';
		cash = '5000';
		output = '3500';
	}
</script>

<figure class="budget-figure">
	<figcaption>
		図を読み取るポイント：入力合計からキャッシュを差し引き、出力を足した「未キャッシュ＋出力」を見る。10000/20000トークンまたは出力4000/8000トークンの境界で状態が変わる。等号は含めて判定し、不正入力は無効として扱う。架空例。
	</figcaption>

	<div class="panel">
		<div class="head">
			<span class="kicker">予算計算機</span>
			<span
				class="badge"
				class:ok={level === 'ok'}
				class:warn={level === 'warn'}
				class:stop={level === 'stop'}
				class:invalid={level === 'invalid'}
			>
				<i></i>{statusText}
			</span>
		</div>

		<div class="grid">
			<label for="total">入力合計</label>
			<input id="total" bind:value={total} />
			<label for="cash">うちキャッシュ</label>
			<input id="cash" bind:value={cash} />
			<label for="output">出力</label>
			<input id="output" bind:value={output} />
		</div>

		<dl class="result">
			<div>
				<dt>未キャッシュ</dt>
				<dd>{fmt(uncash)}</dd>
			</div>
			<div>
				<dt>未キャッシュ＋出力</dt>
				<dd class="sum">{fmt(sum)}</dd>
			</div>
		</dl>

		<p
			class="note"
			class:warn={level === 'warn'}
			class:stop={level === 'stop'}
			class:invalid={level === 'invalid'}
		>
			{noteText}
		</p>

		<button type="button" onclick={reset}>架空例に戻す</button>
	</div>
</figure>

<style>
	.budget-figure {
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 0;
	}
	figcaption {
		margin: 0 0 10px;
		font-size: 14px;
		line-height: 1.6;
		color: #4a4238;
	}
	.panel {
		background: #fffdf8;
		border: 1px solid #e7ddcd;
		border-radius: 10px;
		padding: 14px;
		box-shadow: 0 1px 0 #efe6d8;
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
		margin-bottom: 12px;
	}
	.kicker {
		font-size: 14px;
		font-weight: 700;
		color: #1f5fa8;
		letter-spacing: 0.04em;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		font-weight: 700;
		padding: 4px 9px;
		border-radius: 999px;
		border: 1px solid;
	}
	.badge i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: currentColor;
	}
	.badge.ok {
		color: #0f6b3a;
		background: #e7f6ec;
		border-color: #9fd3b2;
	}
	.badge.warn {
		color: #8a5a00;
		background: #fff3d6;
		border-color: #e6c36a;
	}
	.badge.stop {
		color: #b3261e;
		background: #fde7e4;
		border-color: #e79a90;
	}
	.badge.invalid {
		color: #5b2a86;
		background: #f1e7fa;
		border-color: #c6a8e0;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(96px, 1fr) minmax(0, 1.4fr);
		gap: 8px 10px;
		align-items: center;
	}
	label {
		font-size: 14px;
		font-weight: 600;
		color: #3d362d;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 40px;
		font-size: 16px;
		padding: 8px 10px;
		border: 1px solid #d8cbb6;
		border-radius: 7px;
		background: #fff;
		color: #241f18;
	}

	.result {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin: 14px 0 0;
	}
	.result div {
		border: 1px solid #e7ddcd;
		border-radius: 8px;
		padding: 10px;
		background: #fbf7ee;
	}
	dt {
		font-size: 14px;
		color: #6a6154;
		margin-bottom: 4px;
	}
	dd {
		margin: 0;
		font-size: 18px;
		font-weight: 700;
		color: #1f5fa8;
	}
	.sum {
		color: #b3261e;
	}
	.note {
		font-size: 14px;
		line-height: 1.55;
		margin: 12px 0 0;
		padding: 9px 10px;
		border-radius: 7px;
		background: #eef4fb;
		color: #1f5fa8;
		border-left: 4px solid #1f5fa8;
	}
	.note.warn {
		background: #fff3d6;
		color: #8a5a00;
		border-color: #d99a00;
	}
	.note.stop {
		background: #fde7e4;
		color: #b3261e;
		border-color: #b3261e;
	}
	.note.invalid {
		background: #f1e7fa;
		color: #5b2a86;
		border-color: #5b2a86;
	}
	button {
		margin-top: 12px;
		font-size: 14px;
		font-weight: 700;
		padding: 9px 12px;
		border-radius: 7px;
		border: 1px solid #1f5fa8;
		background: #1f5fa8;
		color: #fff;
		cursor: pointer;
	}
	button:hover {
		background: #174d86;
	}
	@media (max-width: 420px) {
		.grid {
			grid-template-columns: 1fr;
		}
		.result {
			grid-template-columns: 1fr;
		}
	}
	:global([data-theme='dark']) .budget-figure figcaption {
		color: #d8d2c6;
	}
	:global([data-theme='dark']) .panel {
		background: #16233a;
		border-color: #2c3d5c;
		box-shadow: none;
	}
</style>
