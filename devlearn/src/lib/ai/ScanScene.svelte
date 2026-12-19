<script lang="ts">
	import { unknown } from './digits';

	let { step, progress }: { step: number; progress: number } = $props();
	const stages = [
		'100枚の申込書。担当者が手書きの電話番号を名簿へ一桁ずつ入力します。',
		'申込書を上から読み取り、電話番号の先頭の一文字だけを画像として切り出します。',
		'手書きの0を横5マス、縦7マスに区切り、中心に線があるマスを塗ります。'
	];
	const phone = '0901234';
	const zero =
		'M31 10 Q51 6 70 10 Q89 10 90 31 Q94 63 90 89 L69 111 Q51 131 49 130 Q45 130 30 110 L10 90 Q6 60 10 30 Q11 11 31 10 Z';
	function phase(from: number, to: number) {
		return Math.min(1, Math.max(0, (progress - from) / (to - from)));
	}
	let typed = $derived(Math.floor(phase(0.05, 0.92) * phone.length));
	let scan = $derived(phase(0, 0.48));
	let crop = $derived(phase(0.5, 0.94));
	let rows = $derived(phase(0.26, 0.95) * 7);
</script>

{#snippet sheet()}
	<rect
		x="29"
		y="48"
		width="265"
		height="268"
		rx="11"
		fill="#bad8d2"
		transform="rotate(-5 162 182)"
	/>
	{#each [-5, -2, 1] as angle (angle)}
		<rect
			x="30"
			y="42"
			width="262"
			height="267"
			rx="10"
			fill="#f9fdfd"
			stroke="#9dbdbb"
			stroke-width="2"
			transform="rotate({angle} 162 182)"
		/>
	{/each}
	<rect
		x="40"
		y="33"
		width="260"
		height="263"
		rx="10"
		fill="white"
		stroke="#accac7"
		stroke-width="2"
	/>
	<path d="M62 90 H278 M62 148 H278 M62 237 H278" stroke="#d3e6e2" stroke-width="2" />
	<text x="62" y="73" font-size="27">申込書</text>
	{#if step === 0}
		<rect x="178" y="47" width="104" height="34" rx="6" fill="#d9f4ec" />
		<text x="230" y="72" text-anchor="middle" fill="#096e63">100枚</text>
	{/if}
	<circle cx="82" cy="118" r="21" fill="#e2f3ef" />
	<circle cx="82" cy="112" r="7" fill="#629c9a" />
	<path d="M69 131 Q71 119 82 121 Q93 119 95 131 Q82 140 69 131" fill="#629c9a" />
	<path
		d="M119 111 H264 M119 127 H202 M65 264 H186 M208 264 H270"
		stroke="#c1d9d6"
		stroke-width="7"
		stroke-linecap="round"
	/>
	<text x="62" y="176" font-size="21" fill="#326064">電話番号</text>
	<g fill="none" stroke="#183956" stroke-linejoin="round" stroke-linecap="round">
		<path d={zero} transform="translate(62 190) scale(.24)" stroke-width="15" />
		<path
			d="M105 200 Q104 188 95 193 Q87 199 91 205 Q96 210 104 201 Q104 213 96 220 M134 205 l9 -1 M153 199 l8 -6 -3 27 M173 199 Q182 188 187 195 Q191 201 171 219 l16 -1 M198 194 Q217 190 202 205 C222 202 210 225 196 218 M234 193 l-14 18 17 -1 M232 200 l-2 20"
			stroke-width="3.5"
		/>
		<path d={zero} transform="translate(109 190) scale(.21 .24)" stroke-width="16" />
		<path d="M249 217 h.1 M259 217 h.1 M269 217 h.1" stroke-width="5" />
	</g>
{/snippet}

<svg
	viewBox="0 0 640 360"
	role="img"
	aria-label={stages[step]}
	fill="#173451"
	font-size="24"
	font-weight="700"
>
	<rect width="640" height="360" rx="18" fill="#edf8f5" />
	{#if step !== 2}
		{@render sheet()}
	{/if}
	{#if step === 0}
		<path
			d="M312 171 H345 M332 158 l13 13 -13 13"
			fill="none"
			stroke="#147b71"
			stroke-width="6"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<rect x="360" y="61" width="254" height="200" rx="13" />
		<rect x="369" y="70" width="236" height="178" rx="7" fill="white" />
		<path d="M369 77 Q369 70 376 70 H598 Q605 70 605 77 V116 H369Z" fill="#096e63" />
		<text x="390" y="102" fill="white">名簿</text>
		<path
			d="M498 91 H577 M391 138 H533 M391 213 H534 M551 213 H580"
			stroke="#c1d9d6"
			stroke-linecap="round"
			stroke-width="8"
		/>
		<rect
			x="383"
			y="155"
			width="208"
			height="41"
			rx="5"
			fill="#e7f7f2"
			stroke="#218e83"
			stroke-width="2"
		/>
		{#each phone.split('') as digit, i (i)}
			{#if i < typed}
				<text x={396 + i * 21} y="185" font-size="28">{digit}</text>
			{/if}
		{/each}
		{#if typed < phone.length}
			<path d="M{396 + typed * 21} 163 v25" stroke="#ce5625" stroke-width="3" />
			<rect
				x={59 + [0, 26, 48, 88, 109, 134, 158][typed]}
				y="186"
				width="28"
				height="41"
				rx="5"
				fill="#ed8744"
				fill-opacity=".12"
				stroke="#c7521b"
				stroke-width="3"
			/>
		{:else}
			<text x="548" y="185">…</text>
		{/if}
		<path d="M359 255 H615 L632 284 Q632 294 621 294 H352 Q341 294 341 284Z" fill="#668797" />
		<path d="M359 254 H615 L632 284 H341Z" fill="#c0d7dd" />
		<path
			d="M371 263 H608 M364 274 H614"
			stroke="#618394"
			stroke-width="6"
			stroke-dasharray="14 4"
		/>
		<g transform="translate({397 + (typed % 4) * 23} 268)">
			<path
				d="M12 64 L-9 39 Q-14 31 -5 30 L7 38 L7 6 Q8 -4 18 3 L20 22 Q26 16 32 22 Q39 18 44 25 Q56 23 56 35 L53 62Z"
				stroke="#a75530"
				stroke-width="2.5"
				fill="#ffd0a5"
			/>
			<rect x="8" y="59" width="50" height="26" rx="6" fill="#0b796d" />
		</g>
	{:else if step === 1}
		<rect x="364" y="76" width="238" height="217" rx="18" fill="#d3ebe6" />
		<rect
			x="364"
			y="70"
			width="238"
			height="217"
			rx="18"
			fill="white"
			stroke="#98c6c0"
			stroke-width="2"
		/>
		<text x="483" y="51" text-anchor="middle">先頭の1文字</text>
		<path
			d="M427 131 v-27 h27 M512 104 h27 v27 M427 226 v27 h27 M512 253 h27 v-27"
			fill="none"
			stroke="#138777"
			stroke-width="5"
			stroke-linecap="round"
		/>
		{#if scan < 1}
			<g transform="translate(0 {48 + scan * 159})">
				<rect x="44" y="-10" width="252" height="20" fill="#27bca0" opacity=".2" />
				<path d="M39 0 H301" stroke="#088774" stroke-width="4" />
			</g>
		{:else}
			<rect
				x="57"
				y="185"
				width="34"
				height="44"
				rx="5"
				fill="none"
				stroke="#d05c24"
				stroke-width="3"
			/>
			<g transform="translate({74 + 409 * crop} {207 - 28 * crop}) scale({0.24 + 0.69 * crop})">
				<rect x="-56" y="-75" width="112" height="150" rx="9" fill="white" />
				<path
					d={zero}
					transform="translate(-50 -70)"
					fill="none"
					stroke="#183956"
					stroke-linejoin="round"
					stroke-width="14"
				/>
			</g>
		{/if}
	{:else}
		<text x="165" y="44" text-anchor="middle">手書きの文字</text>
		<text x="475" y="44" text-anchor="middle">横5 × 縦7マス</text>
		<path
			d="M288 191 H351 M334 174 l17 17 -17 17"
			fill="none"
			stroke="#147b71"
			stroke-width="7"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		{#each [75, 385] as x (x)}
			<rect {x} y="71" width="180" height="252" rx="7" fill="#c6e0db" />
			<rect
				{x}
				y="65"
				width="180"
				height="252"
				rx="7"
				fill="white"
				stroke="#98c6c0"
				stroke-width="2"
			/>
		{/each}
		<path
			d={zero}
			transform="translate(75 65) scale(1.8)"
			stroke="#183956"
			stroke-width="9"
			stroke-linejoin="round"
			fill="none"
		/>
		<path
			d="M111 65 V317 M147 65 V317 M183 65 V317 M219 65 V317 M75 101 H255 M75 137 H255 M75 173 H255 M75 209 H255 M75 245 H255 M75 281 H255"
			stroke="#6ca7a2"
			stroke-width="2"
			opacity={phase(0, 0.25)}
		/>
		{#each unknown as pixel, i (i)}
			{#if Math.floor(i / 5) < rows}
				<circle
					cx={93 + (i % 5) * 36}
					cy={83 + Math.floor(i / 5) * 36}
					r="3.5"
					fill={pixel ? '#ffce77' : '#8eb5b0'}
				/>
			{/if}
			<rect
				x={387 + (i % 5) * 36}
				y={67 + Math.floor(i / 5) * 36}
				width="32"
				height="32"
				rx="4"
				fill={pixel && Math.floor(i / 5) < rows ? '#087969' : '#e4f2ee'}
			/>
		{/each}
		{#if rows > 0 && rows < 7}
			<path
				d="M66 {65 + rows * 36} h198"
				stroke="#d45b21"
				stroke-width="5"
				stroke-linecap="round"
			/>
		{/if}
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
