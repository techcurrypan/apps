<script lang="ts">
	let showDetail = $state(true);
</script>

<figure class="diagram">
	<figcaption>
		<strong>図の読み取りポイント</strong>：左は素の <code>git status</code>、右は
		<code>rtk git status</code> の出力例。件数（変更4件・未追跡1件）とファイル名は同一で、表示量と色分けだけが変わる。架空の例であり実環境の出力ではない。
	</figcaption>

	<div class="head">
		<h2>git status の前後比較</h2>
		<span class="badge">架空例</span>
	</div>

	<button
		type="button"
		class="toggle"
		onclick={() => (showDetail = !showDetail)}
		aria-pressed={showDetail}
	>
		{showDetail ? '詳細表示を隠す' : '詳細表示を切り替え'}
	</button>

	<div class="panels">
		<section class="term before" aria-label="処理前: git status">
			<header>
				<span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span
					class="t">$ git status</span
				>
			</header>
			<pre>On branch main
Changes not staged:
  modified:   src/app.ts
  modified:   src/lib/parser.ts
  modified:   src/lib/format.ts
  modified:   README.md
Untracked files:
  notes.txt
no changes added to commit</pre>
			<p class="meta"><span class="tag amber">長文</span> 行数多・色なし</p>
		</section>

		<section class="term after" aria-label="処理後: rtk git status">
			<header>
				<span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span
					class="t">$ rtk git status</span
				>
			</header>
			<pre><span class="m">M</span> src/app.ts
<span class="m">M</span> src/lib/parser.ts
<span class="m">M</span> src/lib/format.ts
<span class="m">M</span> README.md
<span class="u">?</span> notes.txt
<span class="s">4 modified · 1 untracked</span></pre>
			<p class="meta"><span class="tag green">要約</span> 1行/件・色付き</p>
		</section>
	</div>

	<ul class="legend">
		<li><span class="sw blue"></span>変更（M）</li>
		<li><span class="sw verm"></span>未追跡（?）</li>
		<li><span class="sw green"></span>要約行</li>
		<li><span class="sw amber"></span>注記</li>
	</ul>
</figure>

<style>
	.diagram {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		margin: 0 auto;
		background: #fdf9f3;
		color: #2b2620;
		border: 1px solid #e6ddcf;
		border-radius: 12px;
		padding: 16px;
		font-size: 14px;
		line-height: 1.6;
	}
	:global([data-theme='dark']) .diagram {
		background: #101a2e;
		color: #e8e4da;
		border-color: #26334d;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 10px;
	}
	h2 {
		font-size: 16px;
		margin: 0;
		font-weight: 700;
	}
	.badge {
		font-size: 12px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 999px;
		background: #f3e2c7;
		color: #7a4a12;
		border: 1px solid #e0c391;
	}
	:global([data-theme='dark']) .badge {
		background: #3a2c14;
		color: #f0c878;
		border-color: #5a4520;
	}
	.toggle {
		font: inherit;
		font-size: 13px;
		cursor: pointer;
		background: #eef3fb;
		color: #1d4e89;
		border: 1px solid #c3d4ea;
		border-radius: 8px;
		padding: 6px 12px;
		margin-bottom: 12px;
	}
	:global([data-theme='dark']) .toggle {
		background: #1b2a44;
		color: #a9c6ee;
		border-color: #2f4468;
	}
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	@media (max-width: 560px) {
		.panels {
			grid-template-columns: 1fr;
		}
	}
	.term {
		background: #1c1a17;
		border-radius: 10px;
		overflow: hidden;
		border: 1px solid #000;
	}
	:global([data-theme='dark']) .term {
		background: #0a1220;
		border-color: #1d2a42;
	}
	.term header {
		display: flex;
		align-items: center;
		gap: 6px;
		background: #2a2723;
		padding: 8px 10px;
	}
	:global([data-theme='dark']) .term header {
		background: #16223a;
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	.r {
		background: #e0655a;
	}
	.y {
		background: #e0b34a;
	}
	.g {
		background: #5fbf77;
	}
	.t {
		margin-left: 6px;
		font-family: ui-monospace, monospace;
		font-size: 12px;
		color: #d8d2c6;
	}
	pre {
		margin: 0;
		padding: 12px;
		font-family: ui-monospace, monospace;
		font-size: 12.5px;
		line-height: 1.55;
		color: #e8e2d6;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.m {
		color: #7fb2f0;
		font-weight: 700;
	}
	.u {
		color: #f08a6a;
		font-weight: 700;
	}
	.s {
		color: #7fd6a0;
		font-weight: 700;
	}
	.meta {
		margin: 0;
		padding: 8px 12px;
		border-top: 1px solid #33302b;
		font-size: 13px;
		color: #cfc8ba;
	}
	:global([data-theme='dark']) .meta {
		border-color: #22304a;
		color: #b9c2d4;
	}
	.tag {
		font-size: 11px;
		font-weight: 700;
		padding: 1px 7px;
		border-radius: 5px;
		margin-right: 6px;
	}
	.tag.amber {
		background: #4a3a1a;
		color: #f0c878;
	}
	.tag.green {
		background: #173a28;
		color: #7fd6a0;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		padding: 0;
		margin: 12px 0 0;
		list-style: none;
		font-size: 13px;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.sw {
		width: 12px;
		height: 12px;
		border-radius: 3px;
		display: inline-block;
	}
	.blue {
		background: #4a7fc4;
	}
	.verm {
		background: #d95f43;
	}
	.green {
		background: #3f9e63;
	}
	.amber {
		background: #d99a2b;
	}
	code {
		font-family: ui-monospace, monospace;
		font-size: 0.92em;
	}
</style>
