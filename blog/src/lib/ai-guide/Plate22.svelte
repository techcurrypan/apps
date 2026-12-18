<script lang="ts">
	type Mode = 'wide' | 'mid' | 'narrow';
	let mode = $state<Mode>('wide');
	const widths: Record<Mode, string> = { wide: '720px', mid: '480px', narrow: '300px' };
	const note = $derived(
		mode === 'narrow' ? '300pxでも枠内に収まる' : '幅に応じて折返し位置が変わる'
	);
</script>

<figure class="fig">
	<figcaption class="cap">
		<span class="tag tag-blue">図1</span>
		記事プレビューの幅切替と長い語の折返し。外枠は親100%・最大720pxで、300px幅でも溢れない。
	</figcaption>

	<div class="controls">
		<span id="wlabel">プレビュー幅</span>
		<button
			type="button"
			onclick={() => (mode = 'wide')}
			aria-pressed={mode === 'wide'}
			class:on={mode === 'wide'}>720px</button
		>
		<button
			type="button"
			onclick={() => (mode = 'mid')}
			aria-pressed={mode === 'mid'}
			class:on={mode === 'mid'}>480px</button
		>
		<button
			type="button"
			onclick={() => (mode = 'narrow')}
			aria-pressed={mode === 'narrow'}
			class:on={mode === 'narrow'}>300px</button
		>
	</div>

	<div class="preview" style:max-width={widths[mode]}>
		<p class="meta"><span class="tag tag-green">本文</span> 長い識別子の折返し</p>
		<p class="before">
			<span class="tag tag-verm">折返し前</span><code
				>supercalifragilisticexpialidocious_very_long_identifier_that_must_wrap</code
			>
		</p>
		<p class="after">
			<span class="tag tag-amber">折返し後</span><code
				>supercalifragilisticexpialidocious_very_long_identifier_that_must_wrap</code
			>
		</p>
		<p class="note"><span class="tag tag-purple">要点</span> <span>{note}</span></p>
	</div>
</figure>

<style>
	.fig {
		margin: 0;
		padding: 12px;
		border: 1px solid #e5ddd0;
		border-radius: 10px;
		background: #fffdf8;
		color: #2b2620;
		font-size: 14px;
	}
	.cap {
		font-size: 13px;
		line-height: 1.5;
		color: #5a5248;
		margin-bottom: 10px;
	}
	.tag {
		display: inline-block;
		padding: 1px 7px;
		border-radius: 999px;
		font-size: 12px;
		font-weight: 600;
		margin-right: 6px;
		white-space: nowrap;
	}
	.tag-blue {
		background: #dbeafe;
		color: #1e40af;
	}
	.tag-green {
		background: #dcfce7;
		color: #166534;
	}
	.tag-verm {
		background: #ffedd5;
		color: #9a3412;
	}
	.tag-amber {
		background: #fef3c7;
		color: #92400e;
	}
	.tag-purple {
		background: #ede9fe;
		color: #5b21b6;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
		margin-bottom: 10px;
	}
	.controls span {
		font-size: 13px;
		font-weight: 600;
		color: #4a4238;
		margin-right: 2px;
	}
	button {
		font: inherit;
		font-size: 13px;
		padding: 4px 10px;
		border-radius: 6px;
		border: 1px solid #d8cfc0;
		background: #fff;
		color: #3a332b;
		cursor: pointer;
	}
	button.on {
		background: #1d4ed8;
		border-color: #1d4ed8;
		color: #fff;
	}
	.preview {
		box-sizing: border-box;
		width: 100%;
		margin: 0 auto;
		border: 1px dashed #c9bfa9;
		border-radius: 8px;
		padding: 12px;
		background: #fff;
		transition: max-width 0.25s ease;
	}
	.meta {
		margin: 0 0 8px;
		font-weight: 600;
	}
	.before code,
	.after code {
		display: block;
		margin-top: 4px;
		padding: 6px 8px;
		border-radius: 6px;
		font-size: 13px;
		line-height: 1.5;
	}
	.before code {
		background: #fff1f0;
		color: #7f1d1d;
		word-break: normal;
		overflow-wrap: normal;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.after code {
		background: #fffbeb;
		color: #78350f;
		overflow-wrap: anywhere;
		word-break: break-all;
	}
	.note {
		margin: 10px 0 0;
		font-size: 13px;
		line-height: 1.5;
		color: #4a4238;
	}
	:global([data-theme='dark']) .fig {
		background: #101a2e;
		border-color: #2a3a55;
		color: #e6e2d8;
	}
	:global([data-theme='dark']) .cap,
	:global([data-theme='dark']) .note {
		color: #b8b2a4;
	}
	:global([data-theme='dark']) .controls span {
		color: #cfc9bb;
	}
	:global([data-theme='dark']) button {
		background: #1a2740;
		border-color: #33456a;
		color: #e6e2d8;
	}
	:global([data-theme='dark']) button.on {
		background: #3b82f6;
		border-color: #3b82f6;
		color: #0b1220;
	}
	:global([data-theme='dark']) .preview {
		background: #16223a;
		border-color: #33456a;
	}
	:global([data-theme='dark']) .tag-blue {
		background: #1e3a5f;
		color: #93c5fd;
	}
	:global([data-theme='dark']) .tag-green {
		background: #14352a;
		color: #86efac;
	}
	:global([data-theme='dark']) .tag-verm {
		background: #3d2417;
		color: #fdba74;
	}
	:global([data-theme='dark']) .tag-amber {
		background: #3a2f14;
		color: #fcd34d;
	}
	:global([data-theme='dark']) .tag-purple {
		background: #2a2145;
		color: #c4b5fd;
	}
	:global([data-theme='dark']) .before code {
		background: #2e1a1a;
		color: #fca5a5;
	}
	:global([data-theme='dark']) .after code {
		background: #2e2614;
		color: #fcd34d;
	}
</style>
