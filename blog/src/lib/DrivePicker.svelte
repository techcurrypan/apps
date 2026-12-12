<script lang="ts">
	// 連載「ローカルLLMを作る」で使う、ドライブ選択欄。
	// 記事は H: を例に書いてある。ここで選んだドライブに、記事中の H: を置き換えて表示する。
	// 選んだ値はブラウザに保存し、他の回を開いても同じドライブで表示する。
	const KEY = 'local-llm-drive';
	const BASE = 'H';
	const LETTERS = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
	// 前後が英数字でない「H:」だけを置き換える（例：H:\AI、H:/AI、H: ドライブ）
	const PATTERN = new RegExp(`(?<![A-Za-z0-9_])${BASE}:(?![A-Za-z0-9_])`, 'g');

	let drive = $state(BASE);
	let root: HTMLElement | undefined = $state();
	const original = new WeakMap<Text, string>();

	$effect(() => {
		const saved = localStorage.getItem(KEY);
		if (saved && LETTERS.includes(saved)) drive = saved;
	});

	$effect(() => {
		const d = drive;
		const body = root?.closest('.body') ?? document.body;
		const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			const t = n as Text;
			if (root?.contains(t)) continue;
			const src = original.get(t) ?? t.data;
			PATTERN.lastIndex = 0;
			if (!PATTERN.test(src)) continue;
			original.set(t, src);
			t.data = src.replace(PATTERN, `${d}:`);
		}
	});

	const pick = (e: Event) => {
		drive = (e.currentTarget as HTMLSelectElement).value;
		localStorage.setItem(KEY, drive);
	};
</script>

<div class="drive" bind:this={root}>
	<label for="drive-select">使うドライブ</label>
	<select id="drive-select" value={drive} onchange={pick}>
		{#each LETTERS as l (l)}
			<option value={l}>{l}:</option>
		{/each}
	</select>
	<p>
		記事は <code>{BASE}:</code> を例に書いています。ここで選ぶと、この記事のコマンドやパスがそのドライブに変わり、コピー釦でも変わった後の文字が写ります。選んだドライブは、このブラウザが覚えます。
	</p>
</div>

<style>
	.drive {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.7rem;
		margin: 1.5rem 0;
		padding: 0.7rem 0.9rem;
		border: 1px solid var(--accent);
		border-radius: 12px;
		background: var(--accent-soft);
	}

	label {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--accent);
	}

	select {
		font-family: var(--mono);
		font-size: 0.9rem;
		padding: 0.15rem 0.4rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--bg);
		color: var(--ink);
	}

	p {
		flex: 1 1 100%;
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.7;
		color: var(--ink-soft);
	}
</style>
