<script lang="ts">
	let sel = $state<'dist' | 'src'>('dist');
	const items = {
		dist: ['ドライバ', '対応バイナリ'],
		distNo: ['CUDA Toolkit', 'MSVC', 'CMake'],
		src: ['ドライバ', 'CUDA Toolkit', 'MSVC', 'CMake']
	};
</script>

<figure class="fig">
	<figcaption class="cap">
		<strong>図の読み方</strong
		>：中央の問いから左右2択へ分岐し、各経路で必要になる要素を色付きラベルで示す。クリックで経路を選択すると、必要要素が強調される。NVIDIA
		GPU利用を前提とする。
	</figcaption>
	<div class="diagram">
		<div class="q">配布版を試すか、ソースを変更するか？</div>
		<div class="branches">
			<button
				class="branch"
				class:on={sel === 'dist'}
				onclick={() => (sel = 'dist')}
				aria-pressed={sel === 'dist'}
			>
				<span class="bt">配布版を試す</span>
				<ul>
					{#each items.dist as it (it)}
						<li class="need"><span class="dot d-blue"></span>{it}</li>
					{/each}
					{#each items.distNo as it (it)}
						<li class="no"><span class="dot d-gray"></span>{it}</li>
					{/each}
				</ul>
			</button>
			<button
				class="branch"
				class:on={sel === 'src'}
				onclick={() => (sel = 'src')}
				aria-pressed={sel === 'src'}
			>
				<span class="bt">ソースを変更</span>
				<ul>
					{#each items.src as it (it)}
						<li class="need">
							<span
								class="dot"
								class:d-blue={it === 'ドライバ'}
								class:d-green={it === 'MSVC'}
								class:d-amber={it === 'CMake'}
								class:d-purple={it === 'CUDA Toolkit'}
							></span>{it}
						</li>
					{/each}
					<li class="no"><span class="dot d-gray"></span>対応バイナリ</li>
				</ul>
			</button>
		</div>
		<div class="legend">
			<span><i class="dot d-blue"></i>ドライバ</span>
			<span><i class="dot d-verm"></i>対応バイナリ</span>
			<span><i class="dot d-green"></i>MSVC</span>
			<span><i class="dot d-amber"></i>CMake</span>
			<span><i class="dot d-purple"></i>CUDA Toolkit</span>
		</div>
	</div>
</figure>

<style>
	.fig {
		margin: 0;
		padding: 14px 16px;
		background: #fdf9f2;
		border: 1px solid #e5ddcd;
		border-radius: 10px;
		max-width: 720px;
		width: 100%;
		box-sizing: border-box;
		font-family: Georgia, 'Hiragino Mincho ProN', serif;
		color: #2b2a26;
	}
	.cap {
		font-size: 14px;
		line-height: 1.6;
		margin: 0 0 12px;
		color: #4a463c;
	}
	.cap strong {
		color: #1f4e79;
	}
	.diagram {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.q {
		text-align: center;
		font-size: 15px;
		font-weight: 700;
		color: #1f4e79;
		background: #eef3fa;
		border: 1px solid #c9d6e8;
		border-radius: 8px;
		padding: 10px 12px;
	}
	.branches {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.branch {
		text-align: left;
		background: #fff;
		border: 2px solid #d8d2c4;
		border-radius: 8px;
		padding: 10px 12px;
		cursor: pointer;
		font-size: 14px;
		color: #2b2a26;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.branch.on {
		border-color: #1f4e79;
		box-shadow: 0 0 0 3px rgba(31, 78, 121, 0.15);
	}
	.bt {
		display: block;
		font-weight: 700;
		font-size: 15px;
		margin-bottom: 8px;
		color: #1f4e79;
	}
	.branch ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.need {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
	}
	.no {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		color: #8a857a;
		text-decoration: line-through;
	}
	.dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		flex: none;
		display: inline-block;
	}
	.d-blue {
		background: #1f6fb2;
	}
	.d-verm {
		background: #c0392b;
	}
	.d-green {
		background: #1e7d46;
	}
	.d-amber {
		background: #b9770e;
	}
	.d-purple {
		background: #6c3483;
	}
	.d-gray {
		background: #b9b3a6;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		font-size: 13px;
		color: #4a463c;
		border-top: 1px solid #e5ddcd;
		padding-top: 10px;
	}
	.legend span {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	@media (max-width: 420px) {
		.branches {
			grid-template-columns: 1fr;
		}
		.cap {
			font-size: 14px;
		}
	}
	:global([data-theme='dark']) .fig {
		background: #101a2e;
		border-color: #26334d;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .cap {
		color: #c9c4b6;
	}
	:global([data-theme='dark']) .cap strong {
		color: #8fc1ee;
	}
	:global([data-theme='dark']) .q {
		background: #16233c;
		border-color: #2c3d5c;
		color: #a8cdf0;
	}
	:global([data-theme='dark']) .branch {
		background: #16233c;
		border-color: #2c3d5c;
		color: #e8e4da;
	}
	:global([data-theme='dark']) .branch.on {
		border-color: #8fc1ee;
		box-shadow: 0 0 0 3px rgba(143, 193, 238, 0.18);
	}
	:global([data-theme='dark']) .bt {
		color: #a8cdf0;
	}
	:global([data-theme='dark']) .no {
		color: #8d93a5;
	}
	:global([data-theme='dark']) .legend {
		border-color: #26334d;
		color: #c9c4b6;
	}
	:global([data-theme='dark']) .d-blue {
		background: #5aa3e0;
	}
	:global([data-theme='dark']) .d-verm {
		background: #e06a55;
	}
	:global([data-theme='dark']) .d-green {
		background: #4cc07a;
	}
	:global([data-theme='dark']) .d-amber {
		background: #e0a83e;
	}
	:global([data-theme='dark']) .d-purple {
		background: #b07fd0;
	}
	:global([data-theme='dark']) .d-gray {
		background: #5a627a;
	}
</style>
