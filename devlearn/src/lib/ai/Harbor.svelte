<script lang="ts">
	let { progress, closed, loads }: { progress: number; closed: boolean; loads: number } = $props();
	const trees = [
		[24, 67, 1.1],
		[69, 48, 0.8],
		[282, 70, 1],
		[320, 87, 0.8],
		[510, 105, 1.1],
		[542, 126, 0.76],
		[789, 72, 0.88],
		[845, 94, 1.2],
		[882, 113, 0.75],
		[511, 223, 1.05],
		[551, 246, 0.83]
	];
	const road = 'M-40 115 L414 342 Q470 370 526 342 L950 130';

	// 道路の直線と角の二次曲線を同じ位置と接線でたどる。
	function route(distance: number) {
		if (distance < 156) return { x: 258 + distance, y: 264 + distance / 2, slope: 1 };
		if (distance > 268) return { x: 258 + distance, y: 342 - (distance - 268) / 2, slope: -1 };
		const t = (distance - 156) / 112;
		return { x: 258 + distance, y: 342 + 56 * t * (1 - t), slope: 1 - 2 * t };
	}
	const pose = $derived(route(Math.max(0, Math.min(1, progress)) * (closed ? 293 : 465)));
	const cos = $derived(1 / Math.hypot(1, pose.slope));
	const sin = $derived(cos * pose.slope);
	// 車体の長さ・幅・高さを道路と同じ斜投影にする。
	function point(u: number, v: number, h: number) {
		return `${u * cos - v * sin},${(u * sin + v * cos) / 2 - h}`;
	}
</script>

{#snippet tree(x: number, y: number, scale = 1)}
	<g transform="translate({x} {y}) scale({scale})">
		<ellipse cx="7" rx="22" ry="8" fill="#3d8269" opacity=".21" />
		<path d="M0 0v-23" stroke="#70533c" stroke-width="6" />
		<path d="M0-64C-12-64-23-35-21-24 Q-20-9 0-9T21-24C22-39 12-64 0-64" fill="#248366" />
		<path d="M-1-64C-12-64-23-35-21-24Q-19-14-7-17Q6-24 3-53Z" fill="#67ba73" />
		<path d="M-13-34l6-14" stroke="#a7d983" stroke-width="4" stroke-linecap="round" />
	</g>
{/snippet}

{#snippet house(x: number, y: number, scale: number, roof: string)}
	<g transform="translate({x} {y}) scale({scale})">
		<path d="M-46 0L0 23 78 9 42-13" fill="#558776" opacity=".25" />
		<path d="M-46 0V-45L0-22V23Z" fill="#fff7dc" />
		<path d="M0 23V-22L23-53 46-45V0Z" fill="#e7cfac" />
		<path d="M-51-43L-25-79 25-54-1-18Z" fill={roof} />
		<path d="M-1-18L25-54 51-43" stroke="#25595a" stroke-width="5" fill="none" />
		<path d="M10 18V-8L24-15V11ZM-36-28L-13-16V0L-36-12Z" fill="#346a70" />
		<path d="M-25-23V-6" stroke="#fff7dc" stroke-width="3" />
	</g>
{/snippet}

{#snippet crate(x: number, y: number)}
	<g transform="translate({x} {y})" stroke="#955425" stroke-width="1.2" stroke-linejoin="round">
		<path d="M-16 0V-16L0-8V8Z" fill="#df893e" />
		<path d="M16 0V-16L0-8V8Z" fill="#ad5e31" />
		<path d="M-16-16L0-24 16-16 0-8Z" fill="#ffcf7e" />
		<path d="M-10-19L6-11V-4L11-7V-14L-5-22Z" fill="#fff3cf" stroke="none" />
	</g>
{/snippet}

{#snippet truckBody(
	a: number,
	b: number,
	w: number,
	base: number,
	h: number,
	side: string,
	top: string,
	end: string
)}
	{@const d = sin > 0 ? b : a}
	<polygon
		points="{point(a, w, base)} {point(b, w, base)} {point(b, w, h)} {point(a, w, h)}"
		fill={side}
	/>
	<polygon
		points="{point(d, w, base)} {point(d, -w, base)} {point(d, -w, h)} {point(d, w, h)}"
		fill={end}
	/>
	<polygon
		points="{point(a, w, h)} {point(b, w, h)} {point(b, -w, h)} {point(a, -w, h)}"
		fill={top}
	/>
{/snippet}

<svg
	viewBox="0 0 900 540"
	role="img"
	aria-label="港の荷物は{loads}箱。{closed
		? '配送先への道は通行止め'
		: '倉庫から配送先まで通行可'}。"
>
	<rect width="900" height="540" fill="#bce5c5" />
	<path
		d="M0 15L125 78 311-15M369-15L582 92 797-15M783 80L900 22"
		fill="none"
		stroke="#e9efcb"
		stroke-width="25"
	/>
	<path d="M0 246L610 551H0Z" fill="#66c6d6" />
	<path d="M0 271L540 541H0Z" fill="#4bb3ce" />
	<path d="M0 246L592 542" stroke="#487e86" stroke-width="17" />
	<path d="M0 237L610 542" stroke="#f9eaca" stroke-width="11" />
	{#each [0, 1, 2, 3, 4] as i (i)}
		<path
			d="M0 0l14 6 14-6m11 0 14 6 14-6"
			transform="translate({i * 89 - 15} {323 + i * 46})"
			fill="none"
			stroke="#b6f0ed"
			stroke-width="3"
		/>
	{/each}
	<path d="M0 75L361 255 507 182 329 93 215 150 0 43Z" fill="#dce7cf" />
	{#each trees as t (t[0])}
		{@render tree(t[0], t[1], t[2])}
	{/each}
	{@render house(398, 52, 1.12, '#397b83')}
	{@render house(465, 33, 0.92, '#c56442')}
	{@render house(619, 40, 0.86, '#367984')}
	<path d={road} fill="none" stroke="#f9f1d9" stroke-width="111" />
	<path d={road} fill="none" stroke="#48656e" stroke-width="89" />
	<path d={road} fill="none" stroke="#57747d" stroke-width="80" />
	<path d={road} fill="none" stroke="#fff5c8" stroke-width="4" stroke-dasharray="20 14" />

	<!-- 向かい合う倉庫と配送先 -->
	<g transform="translate(181 134)">
		<path d="M-114 0L0 57 134 23 115-9" fill="#397965" opacity=".3" />
		<path d="M-114 0V-83L0-26V57Z" fill="#fff6dd" />
		<path d="M0 57V-26L49-84 99-76V8Z" fill="#e1c6a3" />
		<path d="M-120-82L-68-142 51-83-1-23Z" fill="#237977" />
		<path d="M-68-142L-15-134 105-74 51-83Z" fill="#155359" />
		{#each [0, 1, 2, 3, 4] as i (i)}
			<path
				d="M-104-76l50-57"
				transform="translate({i * 21} {i * 10.5})"
				stroke="#419993"
				stroke-width="4"
			/>
		{/each}
		<path
			d="M-120-82L-1-23 51-83 105-74"
			fill="none"
			stroke="#12505a"
			stroke-width="7"
			stroke-linejoin="round"
		/>
		<path d="M-101-55L-16-13V3L-101-39Z" fill="#3c7983" />
		<path d="M-80-47V-26M-58-36V-15M-36-25V-4" stroke="#fff6dd" stroke-width="4" />
		<path d="M16 49V-8L81-40V17Z" fill="#204956" />
		<path d="M16-8L81-40V-21L16 11Z" fill="#729a9a" />
		<path d="M11-8L87-46" stroke="#f3a535" stroke-width="7" />
	</g>
	<path d="M276 200L355 161 466 217 386 256Z" fill="#f1ebcd" stroke="#f8f6e6" stroke-width="5" />
	{#each Array.from({ length: loads }, (_, index) => index) as i (i)}
		{@const row = Math.floor(i / 4)}
		{@render crate(354 + ((i % 4) - row) * 21, 188 + ((i % 4) + row) * 11)}
	{/each}
	{@render house(692, 144, 1.95, '#da7042')}
	<g transform="translate(707 115)">
		<path
			d="M0 0C-8-12-28-31-28-47A28 28 0 1 1 28-47C28-31 8-12 0 0"
			fill="#126456"
			stroke="white"
			stroke-width="4"
		/>
		<circle cy="-47" r="10" fill="white" />
	</g>
	{@render tree(822, 170, 1.1)}
	{@render tree(590, 197, 0.86)}
	{@render tree(284, 373, 0.88)}
	{@render tree(325, 395, 0.68)}
	{@render tree(764, 339, 1.1)}
	{@render tree(803, 316, 0.72)}
	{@render house(855, 342, 1.28, '#316c74')}
	{@render house(692, 441, 1.5, '#cf6e44')}
	{@render house(799, 484, 1.45, '#297873')}
	{@render tree(599, 454, 1.13)}
	{@render tree(568, 470, 0.76)}
	{@render tree(689, 531, 1.16)}
	{@render tree(882, 472, 1.35)}
	<path d="M688 553L900 447" stroke="#e8efd1" stroke-width="22" />

	<!-- 桟橋、貨物用クレーン、停泊中の船 -->
	<path d="M0 259L172 345 121 372 0 311Z" fill="#4f8183" />
	<path d="M0 237L179 327 121 356 0 295Z" fill="#ffc479" />
	{#each [0, 1, 2, 3, 4, 5, 6, 7] as i (i)}
		<path
			d="M0 0l-53 27"
			transform="translate({25 + i * 20} {251 + i * 10})"
			stroke="#c68e55"
			stroke-width="3"
		/>
	{/each}
	<g transform="translate(94 299)">
		<path d="M-37 0L0-18 37 0 0 18Z" fill="#274f54" />
		<path
			d="M-20-1L0-92 20 0M-11-36H12M0-92L-79-57"
			fill="none"
			stroke="#cf7931"
			stroke-width="14"
			stroke-linejoin="round"
		/>
		<path
			d="M-23-1L-3-92 17 0M0-95L-79-60"
			fill="none"
			stroke="#ffca58"
			stroke-width="8"
			stroke-linejoin="round"
		/>
		<path d="M-79-57V-10m0-3q0 8 6 4" fill="none" stroke="#234952" stroke-width="3" />
		<path d="M-9-55H14V-76H-9Z" fill="#255763" stroke="#ffd478" stroke-width="4" />
	</g>
	<g transform="translate(135 462)">
		<path d="M-113-29L40 48H103L62 63 31 66-112-4Z" fill="#288ca1" />
		<path d="M-116-48L38 29H104L65 54 31 52-116-21Z" fill="#174c5f" />
		<path d="M-116-48L-65-74 81-1 104 29H38Z" fill="#ffefc7" />
		<path d="M-91-58V-91L-46-69V-36ZM-46-36V-69L-22-81V-48Z" fill="#fff" />
		<path d="M-91-91L-67-103-22-81-46-69Z" fill="#df6543" />
		<path d="M-84-80L-54-65V-56L-84-71Z" fill="#407581" />
		{#each ['#218482', '#e9633e', '#f7ac3b'] as color, i (color)}
			<g transform="translate({i * 30 - 17} {i * 15 - 39})">
				<path d="M0 0V-21L26-8V13ZM26 13V-8L59-24V-3Z" fill={color} />
				<path d="M0-21L33-37 59-24 26-8Z" fill={color} />
				<path d="M0-21L33-37 59-24 26-8Z" fill="white" opacity=".28" />
			</g>
		{/each}
	</g>

	{#if closed}
		<g transform="translate(641 286)">
			<path d="M-38-19V-48M38 19V-10" stroke="#364750" stroke-width="7" />
			<path d="M-42-49L42-7" stroke="white" stroke-width="15" />
			<path d="M-42-49L42-7" stroke="#d7392d" stroke-width="15" stroke-dasharray="14 12" />
			<circle cy="-59" r="23" fill="#d7392d" stroke="white" stroke-width="4" />
			<path d="M-14-59H14" stroke="white" stroke-width="7" />
		</g>
	{/if}
	<g transform="translate({pose.x} {pose.y}) scale(1.16)">
		<polygon
			points="{point(-62, 26, 0)} {point(62, 26, 0)} {point(62, -26, 0)} {point(-62, -26, 0)}"
			fill="#173c46"
			opacity=".4"
		/>
		{@render truckBody(-55, 55, 21, 8, 17, '#132f3d', '#344554', '#244050')}
		{@render truckBody(-56, 10, 22, 17, 62, '#ff862f', '#ffc04c', '#cc511f')}
		{@render truckBody(12, 50, 21, 17, 49, '#f55b19', '#ff9e2d', '#cc431c')}
		<polygon
			points="{point(17, 21, 29)} {point(44, 21, 29)} {point(44, 21, 45)} {point(17, 21, 45)}"
			fill="#164458"
		/>
		<polygon
			points="{point(-48, 22, 23)} {point(-1, 22, 23)} {point(-1, 22, 29)} {point(-48, 22, 29)}"
			fill="#ffedbe"
		/>
		{#if sin > 0}
			<polygon
				points="{point(50, -17, 29)} {point(50, 17, 29)} {point(50, 17, 45)} {point(50, -17, 45)}"
				fill="#1e5365"
			/>
			<path
				d="M{point(50, -18, 21)}L{point(50, -10, 21)}M{point(50, 18, 21)}L{point(50, 10, 21)}"
				stroke="#ffef9b"
				stroke-width="5"
			/>
		{:else}
			<path d="M{point(-56, 0, 18)}L{point(-56, 0, 60)}" stroke="#ac4c2d" stroke-width="2" />
		{/if}
		{#each [-37, 34] as axle (axle)}
			<g
				transform="translate({point(axle, 23, 10)}) skewY({(Math.atan(pose.slope / 2) * 180) /
					Math.PI}) scale({cos} 1)"
			>
				<circle r="11" fill="#152e39" />
				<circle r="5" fill="#e3e8dd" />
			</g>
		{/each}
	</g>
</svg>

<style>
	svg {
		width: 100%;
		height: auto;
		display: block;
		overflow: hidden;
	}
</style>
