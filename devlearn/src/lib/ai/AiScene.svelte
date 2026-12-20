<script lang="ts">
	let { step, progress, description }: { step: number; progress: number; description: string } =
		$props();
	function phase(start: number, end: number) {
		const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
		return t * t * (3 - 2 * t);
	}
	const sales = [36, 40, 38];
	const average = sales.reduce((a, b) => a + b, 0) / sales.length;
	const words = [
		['ご予約', 'ご注文', 'お電話'],
		['ありがとう', 'の', 'を'],
		['ございます。', 'ございました。', '！']
	];
</script>

{#snippet paper(x: number, y: number, w: number, h: number)}
	<rect {x} y={y + 6} width={w} height={h} rx="16" fill="#d2e4df" />
	<rect {x} {y} width={w} height={h} rx="16" fill="#fff" stroke="#aeccc6" stroke-width="2" />
{/snippet}

{#snippet mail(x: number, y: number, s: number)}
	<g
		transform="translate({x} {y}) scale({s})"
		stroke="#176a63"
		stroke-width="4"
		stroke-linejoin="round"
	>
		<rect x="-56" y="-39" width="112" height="78" rx="10" fill="white" />
		<path d="M-53 34 L0 -8 L53 34" fill="#d9f1e8" />
		<path d="M-55 -32 L-5 6 Q0 10 5 6 L55 -32" fill="#bee7de" />
	</g>
{/snippet}

{#snippet tick(x: number, y: number, fraction: number)}
	<circle cx={x} cy={y} r="25" fill="#087465" />
	<path
		d="M{x - 12} {y} l8 9 17 -20"
		fill="none"
		stroke="white"
		stroke-width="6"
		pathLength="1"
		stroke-dasharray="1"
		stroke-dashoffset={1 - fraction}
	/>
{/snippet}

{#snippet bento(x: number, y: number, fish: boolean)}
	<g transform="translate({x} {y})">
		<rect x="-74" y="-47" width="148" height="101" rx="20" fill="#873e26" />
		<rect x="-74" y="-51" width="148" height="99" rx="20" fill="#b95333" />
		<rect x="-66" y="-43" width="132" height="82" rx="14" fill="#fffdf4" />
		<circle cx="40" cy="-23" r="14" fill="#ed7854" />
		<path d="M38 1 q15 -12 21 2 q8 14 -9 15 q-5 17 -18 4 q-11 -16 6 -21" fill="#589f52" />
		{#if fish}
			<path d="M-58 1 Q-37 -34 1 -10 L20 -25 V20 L1 8 Q-30 33 -58 1" fill="#4e8d9e" />
			<circle cx="-42" cy="-3" r="3" fill="white" />
			<path d="M-28 -13 Q-19 0 -28 13" fill="none" stroke="#bce1de" stroke-width="3" />
		{:else}
			<rect x="-55" y="-27" width="70" height="54" rx="21" fill="#d98c36" />
			<path d="M-35 -21 V22 M-15 -21 V22" stroke="#995323" stroke-width="4" />
		{/if}
	</g>
{/snippet}

<svg
	viewBox="0 0 640 360"
	role="img"
	aria-label={description}
	fill="#143c41"
	font-size="25"
	font-weight="700"
	text-anchor="middle"
	stroke-linecap="round"
>
	{#if step === 0}
		<path
			d="M171 170 H245 M229 156 l16 14 -16 14 M389 170 H457 M441 156 l16 14 -16 14"
			stroke="#72a59d"
			stroke-width="5"
			fill="none"
		/>
		{#each [100, 320, 540] as x, i (x)}
			<circle cx={x} cy="167" r="87" fill={i === 1 ? '#cbece2' : '#dcefe9'} />
			<text {x} y="295">{['届くメール', 'AIが下書き', '人が確認'][i]}</text>
		{/each}
		<g transform="rotate(-13 93 147)">{@render mail(88, 145, 0.87)}</g>
		<g transform="rotate(10 110 179)">{@render mail(110, 184, 0.87)}</g>
		{@render paper(269, 103, 102, 123)}
		<path
			d="M289 132 h61 M289 154 h46 M289 176 h57 M289 198 h32"
			fill="none"
			stroke="#147769"
			stroke-width="7"
			pathLength="1"
			stroke-dasharray="1"
			stroke-dashoffset={1 - phase(0.32, 0.65)}
		/>
		<path d="M483 219 Q483 177 536 177 Q586 177 586 219" fill="#11796e" />
		<circle cx="535" cy="143" r="36" fill="#f2be8e" />
		<path d="M499 148 Q485 105 534 100 Q581 101 571 150 L550 124 Q534 141 499 148" fill="#25485a" />
		<path d="M523 150 v1 M546 150 v1" stroke="#213e4d" stroke-width="6" />
		{#if progress < 0.32}
			{@render mail(101 + 218 * phase(0.04, 0.32), 166, 1 - 0.45 * phase(0.04, 0.32))}
		{:else if progress >= 0.65}
			{@render tick(581, 203, phase(0.65, 0.92))}
		{/if}
	{:else if step === 1}
		{@render paper(26, 72, 247, 206)}
		{@render paper(386, 72, 228, 206)}
		<text x="150" y="118" fill="#076c5d">入力</text>
		<text x="500" y="118" fill="#076c5d">出力</text>
		{@render mail(150, 177, 0.8)}
		<text x="150" y="247" font-size="22">何時に開きますか？</text>
		<path d="M276 180 H382" stroke="#74aba1" stroke-width="5" stroke-dasharray="4 9" />
		<g transform="translate({280 + 100 * phase(0.05, 0.55)} 180)">
			<circle r="35" fill="#086e61" />
			<text y="9" fill="white">AI</text>
		</g>
		<g opacity={phase(0.55, 0.76)}>
			<path d="M417 192 l27 -33 h130 v66 H444 Z" fill="#d5eee7" />
			<circle cx="442" cy="192" r="5" fill="#298576" />
			<text x="511" y="201">営業時間</text>
		</g>
	{:else if step === 2}
		{@render paper(20, 35, 286, 282)}
		{@render paper(334, 35, 286, 282)}
		<text x="163" y="82">人が決める</text>
		<text x="477" y="82">例から学ぶ</text>
		<rect x="39" y="113" width="248" height="53" rx="8" fill="#fff1df" />
		<text x="163" y="148" font-size="23">「当選」があれば</text>
		<path
			d="M163 181 v43 m-14 -14 14 14 14 -14"
			fill="none"
			stroke="#ba561d"
			stroke-width="5"
			pathLength="1"
			stroke-dasharray="1"
			stroke-dashoffset={1 - phase(0.04, 0.3)}
		/>
		<text x="163" y="275" fill="#a64513" opacity={phase(0.3, 0.4)}>迷惑メール</text>
		{#each ['賞金が当選', '予約の相談', '賞金を獲得'] as title, i (title)}
			<g opacity={phase(0.42 + i * 0.105, 0.52 + i * 0.105)}>
				<text x="421" y={133 + i * 40} font-size="22">{title}</text>
				<text x="553" y={133 + i * 40} font-size="22" fill={i === 1 ? '#076858' : '#ad4818'}
					>{i === 1 ? '通常' : '迷惑'}</text
				>
			</g>
		{/each}
		<g opacity={phase(0.75, 0.9)}>
			<path d="M358 140 h39 M358 220 h39" stroke="#dd702b" stroke-width="4" />
			<text x="477" y="276" font-size="22">「賞金」が手がかり</text>
		</g>
	{:else if step === 3}
		{@render paper(68, 29, 504, 79)}
		<text x="320" y="80" font-size="28">今すぐ賞金を受け取ろう！</text>
		<path
			d="M320 130 V168 L160 238 M320 168 L480 238"
			stroke="#8bb3ab"
			stroke-width="5"
			fill="none"
			stroke-dasharray="5 10"
		/>
		{#each [160, 480] as x, i (x)}
			<path
				d="M{x - 126} 302 v-87 q0 -10 10 -10 h77 l16 19 h139 q10 0 10 10 v68Z"
				fill={i ? '#b95a22' : '#208679'}
			/>
		{/each}
		{@render mail(320 + 160 * phase(0.22, 0.72), 151 + 91 * phase(0.22, 0.72), 0.85)}
		{#each [160, 480] as x, i (x)}
			<rect
				x={x - 129}
				y="243"
				width="258"
				height="80"
				rx="13"
				fill={i ? '#fae1c9' : '#c5ece2'}
				stroke={i ? '#b95a22' : '#208679'}
				stroke-width="3"
			/>
			<text {x} y="293">{i ? '迷惑メール' : '通常のメール'}</text>
		{/each}
		{#if progress > 0.72}{@render tick(587, 240, phase(0.72, 0.92))}{/if}
	{:else if step === 4}
		{@render paper(22, 22, 596, 306)}
		<text x="234" y="67">雨の日に売れた数</text>
		<text x="530" y="67" fill="#a64615">雨の予報</text>
		<path d="M430 43 V306" stroke="#abc6c0" stroke-width="2" stroke-dasharray="6 7" />
		{#each [...sales, average] as value, i (i)}
			{@const x = [102, 234, 366, 530][i]}
			{@const h = value * 3.6 * phase(i * 0.2, 0.19 + i * 0.2)}
			<rect
				x={x - 40}
				y={261 - h}
				width="80"
				height={h}
				rx="8"
				fill={i === 3 ? '#ca5b22' : '#0e8173'}
			/>
			<text {x} y={247 - h} opacity={h > 0 ? 1 : 0}>{value}食</text>
			<text {x} y="302" font-size="23">{i === 3 ? '明日' : i + 1 + '日目'}</text>
		{/each}
		<path d="M49 262 H592" stroke="#90aaa5" stroke-width="3" />
	{:else if step === 5}
		<text x="162" y="48">これまでの注文</text>
		<text x="477" y="48">今日のおすすめ</text>
		{@render paper(25, 71, 268, 249)}
		{#each ['鮭弁当', 'アジフライ'] as title, i (title)}
			<g transform="translate(99 {137 + i * 116}) scale(.75)">{@render bento(0, 0, true)}</g>
			<text x="222" y={145 + i * 116} font-size="22">{title}</text>
		{/each}
		<path d="M303 191 h34 l-11 -12 m11 12 -11 12" fill="none" stroke="#0a7568" stroke-width="5" />
		{#each [false, true] as fish, i (fish)}
			{@const y = 130 + 129 * (i ? 1 - phase(0.25, 0.77) : progress > 0.5 ? 1 : 0)}
			<g
				transform="translate({483 + (fish ? 12 * Math.sin(Math.PI * phase(0.25, 0.77)) : 0)} {y})"
				opacity={!fish && progress > 0.25 && progress < 0.77 ? 0.2 : 1}
			>
				<rect
					x="-131"
					y="-54"
					width="262"
					height="108"
					rx="15"
					fill={fish ? '#d2efe5' : 'white'}
					stroke={fish ? '#15836e' : '#c1d6ce'}
					stroke-width="3"
				/>
				<g transform="translate(-65 0) scale(.72)">{@render bento(0, 0, fish)}</g>
				<text x="54" y="8" font-size="22">{fish ? 'サバ弁当' : 'カツ弁当'}</text>
			</g>
		{/each}
	{:else if step === 6}
		{@const count = Math.min(3, Math.floor(progress * 3.3))}
		{@const index = Math.min(2, count)}
		<text x="320" y="52">指示「予約への返事を書いて」</text>
		{@render paper(21, 80, 598, 105)}
		<text x="320" y="144" font-size="30" fill="#075e56"
			>{words
				.slice(0, count)
				.map((group) => group[0])
				.join('')}{count < 3 ? '▏' : ''}</text
		>
		<text x="320" y="236">{count === 3 ? '最後に選んだ候補' : '続く言葉の候補'}</text>
		{#each words[index] as word, i (word)}
			<g
				transform="translate({113 + 207 * i} {288 -
					(i === 0 && count < 3 ? 7 * phase((count + 0.25) / 3.3, (count + 0.95) / 3.3) : 0)})"
			>
				<rect
					x="-97"
					y="-31"
					width="194"
					height="62"
					rx="12"
					fill={i === 0 ? '#096f61' : 'white'}
					stroke="#8ab8ae"
					stroke-width="2"
				/>
				<text y="8" fill={i === 0 ? 'white' : '#234f4d'} font-size="21">{word}</text>
			</g>
		{/each}
	{:else}
		{@render paper(26, 44, 239, 270)}
		<rect x="26" y="44" width="239" height="66" rx="13" fill="#086d60" />
		<text x="146" y="87" fill="white">営業カレンダー</text>
		<text x="146" y="155">月〜土 営業</text>
		<rect x="47" y="181" width="197" height="85" rx="9" fill="#fce6d1" />
		<text x="146" y="233" fill="#9c4317">日曜 定休</text>
		{@render paper(294, 44, 320, 270)}
		<text x="454" y="96">AIの下書き</text>
		<text x="454" y="157" fill="#a7471c">日曜も営業します。</text>
		<path d="M338 148 H{338 + 231 * phase(0.31, 0.54)}" stroke="#b4491c" stroke-width="4" />
		<g opacity={phase(0.55, 0.87)}>
			<text x="454" y="222" fill="#086d60">日曜はお休みです。</text>
			<text x="477" y="277" font-size="22">人が修正</text>
			{@render tick(394, 268, 1)}
		</g>
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
