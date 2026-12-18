<script lang="ts">
	let countText = $state('300');
	let minText = $state('3');
	let hourlyText = $state('3000');
	let monthlyText = $state('12000');
	let initialText = $state('60000');

	const num = (s: string) => Number(s);
	const valid = $derived(
		countText.trim() !== '' &&
			minText.trim() !== '' &&
			hourlyText.trim() !== '' &&
			monthlyText.trim() !== '' &&
			initialText.trim() !== '' &&
			Number.isFinite(num(countText)) &&
			Number.isFinite(num(minText)) &&
			Number.isFinite(num(hourlyText)) &&
			Number.isFinite(num(monthlyText)) &&
			Number.isFinite(num(initialText)) &&
			num(countText) > 0 &&
			num(minText) > 0 &&
			num(hourlyText) >= 0 &&
			num(monthlyText) >= 0 &&
			num(initialText) >= 0
	);
	const count = $derived(num(countText));
	const minutes = $derived(num(minText));
	const hourly = $derived(num(hourlyText));
	const monthly = $derived(num(monthlyText));
	const initial = $derived(num(initialText));
	const gross = $derived(((count * minutes) / 60) * hourly);
	const net = $derived(gross - monthly);
	const payback = $derived(net > 0 ? initial / net : 0);
	const max = $derived(Math.max(gross, monthly, Math.abs(net), 1));
	const grossPct = $derived((gross / max) * 100);
	const monthlyPct = $derived((monthly / max) * 100);
	const netPct = $derived((Math.abs(net) / max) * 100);
	const fmt = (n: number) => '¥' + Math.round(n).toLocaleString('ja-JP');
	function reset() {
		countText = '300';
		minText = '3';
		hourlyText = '3000';
		monthlyText = '12000';
		initialText = '60000';
	}
</script>

<figure class="calc">
	<figcaption>
		図を読み取るポイント：青は月の時間削減効果、朱は月額費用、緑は正の純効果、琥珀はゼロ、紫は負の純効果。回収月数は純効果が0以下なら回収不可。金額は架空の試算で実績ではありません。
	</figcaption>
	<h2>月の対応件数と短縮分の損益試算</h2>
	<div class="grid">
		<div>
			<label for="count">月の対応件数（件）</label><input id="count" bind:value={countText} />
		</div>
		<div><label for="min">1件あたり短縮分（分）</label><input id="min" bind:value={minText} /></div>
		<div><label for="hourly">時給（円）</label><input id="hourly" bind:value={hourlyText} /></div>
		<div>
			<label for="monthly">月額費用（円）</label><input id="monthly" bind:value={monthlyText} />
		</div>
		<div>
			<label for="initial">初期費用（円）</label><input id="initial" bind:value={initialText} />
		</div>
		<button type="button" onclick={reset}>初期値に戻す</button>
	</div>
	{#if !valid}
		<p class="warn">
			未入力または負数は無効です。件数と短縮分は0より大きく、金額は0以上で入力してください。
		</p>
	{:else}
		<dl class="result">
			<div>
				<dt>月の時間削減効果</dt>
				<dd class="blue">{fmt(gross)}</dd>
			</div>
			<div>
				<dt>月額費用</dt>
				<dd class="verm">{fmt(monthly)}</dd>
			</div>
			<div>
				<dt>月純効果</dt>
				<dd class={net > 0 ? 'green' : net === 0 ? 'amber' : 'purple'}>{fmt(net)}</dd>
			</div>
			<div>
				<dt>回収月数</dt>
				<dd class={net > 0 ? 'green' : 'purple'}>
					{net > 0 ? payback.toFixed(2) + 'か月' : '回収不可'}
				</dd>
			</div>
		</dl>
		<div class="bar" role="img" aria-label="月純効果の色付き積み上げ棒">
			<span class="seg blue" style="width:{grossPct}%"></span>
			<span class="seg verm" style="width:{monthlyPct}%"></span>
			<span class="seg {net > 0 ? 'green' : net === 0 ? 'amber' : 'purple'}" style="width:{netPct}%"
			></span>
		</div>
		<ul class="legend">
			<li><i class="sw blue"></i>時間削減効果 {fmt(gross)}</li>
			<li><i class="sw verm"></i>月額費用 {fmt(monthly)}</li>
			<li>
				<i class="sw {net > 0 ? 'green' : net === 0 ? 'amber' : 'purple'}"></i>純効果 {fmt(net)}
			</li>
		</ul>
	{/if}
</figure>

<style>
	figure.calc {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 18px;
		background: #faf7f0;
		color: #2b2a26;
		border: 1px solid #e5ded1;
		border-radius: 10px;
		font-size: 14px;
		line-height: 1.6;
	}
	h2 {
		font-size: 17px;
		margin: 0 0 12px;
		font-weight: 700;
		letter-spacing: 0.02em;
	}
	figcaption {
		font-size: 13px;
		color: #5c564c;
		margin: 0 0 12px;
		padding-bottom: 10px;
		border-bottom: 1px solid #e5ded1;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: 10px;
		align-items: end;
	}
	label {
		display: block;
		font-size: 13px;
		font-weight: 600;
		margin-bottom: 4px;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		padding: 8px;
		font-size: 14px;
		border: 1px solid #cfc7b8;
		border-radius: 6px;
		background: #fffdf8;
		color: inherit;
	}
	button {
		padding: 9px 12px;
		font-size: 14px;
		font-weight: 700;
		border: 1px solid #2b2a26;
		border-radius: 6px;
		background: #2b2a26;
		color: #faf7f0;
		cursor: pointer;
	}
	.warn {
		color: #8a3b12;
		background: #fdeeda;
		border: 1px solid #ecc9a3;
		border-radius: 6px;
		padding: 10px;
		margin: 12px 0 0;
	}
	.result {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 8px;
		margin: 14px 0;
		padding: 0;
	}
	.result div {
		background: #fffdf8;
		border: 1px solid #e5ded1;
		border-radius: 6px;
		padding: 8px;
	}
	dt {
		font-size: 12px;
		color: #6b6458;
	}
	dd {
		margin: 2px 0 0;
		font-size: 16px;
		font-weight: 700;
	}
	.blue {
		color: #1d4ed8;
	}
	.verm {
		color: #c2410c;
	}
	.green {
		color: #15803d;
	}
	.amber {
		color: #b45309;
	}
	.purple {
		color: #6d28d9;
	}
	.bar {
		display: flex;
		height: 22px;
		border-radius: 6px;
		overflow: hidden;
		border: 1px solid #cfc7b8;
		background: #fffdf8;
	}
	.seg {
		display: block;
		height: 100%;
	}
	.seg.blue {
		background: #2563eb;
	}
	.seg.verm {
		background: #e8590c;
	}
	.seg.green {
		background: #16a34a;
	}
	.seg.amber {
		background: #d97706;
	}
	.seg.purple {
		background: #7c3aed;
	}
	.legend {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		padding: 0;
		margin: 10px 0 0;
		font-size: 13px;
	}
	.sw {
		display: inline-block;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		margin-right: 5px;
		vertical-align: -1px;
	}
	.sw.blue {
		background: #2563eb;
	}
	.sw.verm {
		background: #e8590c;
	}
	.sw.green {
		background: #16a34a;
	}
	.sw.amber {
		background: #d97706;
	}
	.sw.purple {
		background: #7c3aed;
	}
	@media (max-width: 360px) {
		figure.calc {
			padding: 12px;
		}
		h2 {
			font-size: 15px;
		}
	}
	:global([data-theme='dark']) figure.calc {
		background: #0f1b2d;
		color: #e8eef7;
		border-color: #24344d;
	}
	:global([data-theme='dark']) figcaption {
		color: #b9c6d8;
		border-color: #24344d;
	}
	:global([data-theme='dark']) input {
		background: #16233a;
		color: #e8eef7;
		border-color: #33465f;
	}
	:global([data-theme='dark']) button {
		background: #e8eef7;
		color: #0f1b2d;
		border-color: #e8eef7;
	}
	:global([data-theme='dark']) .warn {
		color: #ffd9a8;
		background: #3a2410;
		border-color: #6b4423;
	}
	:global([data-theme='dark']) .result div {
		background: #16233a;
		border-color: #24344d;
	}
	:global([data-theme='dark']) dt {
		color: #a9b8ca;
	}
	:global([data-theme='dark']) .bar {
		background: #16233a;
		border-color: #33465f;
	}
</style>
