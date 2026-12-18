<script lang="ts">
	let readAllowed = $state(true);
	let execAllowed = $state(false);
	const execText = $derived(execAllowed ? '実行許可: あり' : '実行許可: なし');
	const readText = $derived(readAllowed ? '読取許可: あり' : '読取許可: なし');
</script>

<figure class="skill-diagram">
	<figcaption>
		図を読み取るポイント：箱はファイル構成だけを示し、実行許可は別枠で判断する。説明書の読取とスクリプトの実行は別の権限であり、フォルダー内に入れただけでは隔離されない。
	</figcaption>

	<div class="skill-box" aria-label="skill フォルダー（ファイル構成のみ）">
		<p class="box-title">skill フォルダー</p>
		<div class="file file-manual">
			<span class="tag tag-blue">ファイル</span>
			<span class="file-name">説明書（SKILL.md）</span>
		</div>
		<div class="file file-script">
			<span class="tag tag-purple">ファイル</span>
			<span class="file-name">補助スクリプト（helper.sh）</span>
		</div>
	</div>

	<div class="boundary" aria-label="権限の境界（別枠）">
		<p class="boundary-title">権限の境界（別枠）</p>
		<div class="perm-row">
			<button
				type="button"
				class="perm perm-read"
				aria-pressed={readAllowed}
				onclick={() => (readAllowed = !readAllowed)}
			>
				<span class="dot dot-green" aria-hidden="true"></span>
				<span>説明書を読む</span>
				<strong>{readText}</strong>
			</button>
			<button
				type="button"
				class="perm perm-exec"
				aria-pressed={execAllowed}
				onclick={() => (execAllowed = !execAllowed)}
			>
				<span class="dot dot-red" aria-hidden="true"></span>
				<span>スクリプトを実行する</span>
				<strong>{execText}</strong>
			</button>
		</div>
		<p class="note"><span class="tag tag-amber">注意</span> 実行許可は箱の外側で別途判定する。</p>
	</div>
</figure>

<style>
	.skill-diagram {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		padding: 16px;
		background: #fdf9f2;
		border: 1px solid #e5dcc9;
		border-radius: 10px;
		color: #2b2620;
		font-size: 14px;
		line-height: 1.6;
	}
	figcaption {
		font-size: 14px;
		color: #5a5245;
		margin-bottom: 14px;
	}
	.skill-box {
		border: 2px solid #2f6fb2;
		border-radius: 8px;
		padding: 12px;
		background: #eef4fb;
		margin-bottom: 14px;
	}
	.box-title {
		margin: 0 0 10px;
		font-weight: 700;
		color: #1d4e7e;
		font-size: 15px;
	}
	.file {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		background: #fff;
		border: 1px solid #c9d8e8;
		border-radius: 6px;
		margin-bottom: 8px;
	}
	.file:last-child {
		margin-bottom: 0;
	}
	.file-name {
		font-weight: 600;
	}
	.tag {
		font-size: 12px;
		padding: 2px 8px;
		border-radius: 999px;
		color: #fff;
		white-space: nowrap;
	}
	.tag-blue {
		background: #2f6fb2;
	}
	.tag-purple {
		background: #6d4aa8;
	}
	.tag-amber {
		background: #b06a00;
	}
	.boundary {
		border: 2px dashed #b06a00;
		border-radius: 8px;
		padding: 12px;
		background: #fdf3e3;
	}
	.boundary-title {
		margin: 0 0 10px;
		font-weight: 700;
		color: #7a4a00;
		font-size: 15px;
	}
	.perm-row {
		display: grid;
		gap: 10px;
	}
	.perm {
		display: flex;
		align-items: center;
		gap: 8px;
		text-align: left;
		padding: 10px;
		border-radius: 6px;
		border: 1px solid #d8c9a8;
		background: #fff;
		cursor: pointer;
		font-size: 14px;
		color: #2b2620;
	}
	.perm strong {
		margin-left: auto;
		font-size: 13px;
	}
	.perm-read {
		border-left: 5px solid #2e8b57;
	}
	.perm-exec {
		border-left: 5px solid #c0392b;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		flex: none;
	}
	.dot-green {
		background: #2e8b57;
	}
	.dot-red {
		background: #c0392b;
	}
	.note {
		margin: 10px 0 0;
		font-size: 13px;
		color: #6b5a3a;
	}
	@media (max-width: 300px) {
		.skill-diagram {
			padding: 10px;
		}
		.perm {
			flex-wrap: wrap;
		}
		.perm strong {
			margin-left: 0;
			width: 100%;
		}
	}
	:global([data-theme='dark']) .skill-diagram {
		background: #101a2e;
		border-color: #2a3a55;
		color: #e8e2d4;
	}
	:global([data-theme='dark']) figcaption {
		color: #b8b0a0;
	}
	:global([data-theme='dark']) .skill-box {
		background: #16233a;
		border-color: #4a86c5;
	}
	:global([data-theme='dark']) .box-title {
		color: #8fc0ea;
	}
	:global([data-theme='dark']) .file {
		background: #1d2c46;
		border-color: #33486a;
		color: #e8e2d4;
	}
	:global([data-theme='dark']) .boundary {
		background: #241d12;
		border-color: #d99a3d;
	}
	:global([data-theme='dark']) .boundary-title {
		color: #f0c070;
	}
	:global([data-theme='dark']) .perm {
		background: #1d2c46;
		border-color: #3a4a66;
		color: #e8e2d4;
	}
	:global([data-theme='dark']) .note {
		color: #d8c49a;
	}
</style>
