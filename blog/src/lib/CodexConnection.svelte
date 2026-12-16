<script lang="ts">
	const captions = {
		picker: '操作の模型。マシンを選ぶ前後で、一覧にどの候補が増えるかを比べられる。',
		before: '太い線が今回足した経路。ローカルモデルへの接続と、端末からの直接起動はそのまま残る。',
		roles: '「原稿を探す」という一つの依頼に対する、各ソフトの分担。',
		origin:
			'緑は導入済み、青は今回導入した配布物、紫は独自コード、黄は設定値。色と見出しが対応する。',
		address: '接続先を分解した例。ポートを変えたら、呼び出し側の指定も同じ値に合わせる。',
		wire: 'HTTPの一組の要求と応答、WebSocketでの継続的なやり取り。上から下へ時間が進む。',
		pipes: '一つのプログラムの出力が、相手にとっての入力になる。標準エラーは診断用に分ける。',
		tree: '掲載版の配置。実行するプログラム、開く原稿、秘密を含むデータを分ける。',
		choose: 'AとBはどちらか一方を使う。初回の試験では両方を起動しない。',
		modes: 'ボタンで動作の違いを確認。模型なので実際の設定変更は起きない。',
		source: '同じファイルの中でも、初回登録と通常起動で通る処理は違う。',
		settings: 'マシンの登録欄を簡略化した図。鍵そのものは非表示。欄名と並びは版によって異なる。',
		keys: '登録時に一つの鍵を保存。次回は二つのプログラムが同じ登録情報を使う。',
		process:
			'起動の親子関係。実行ファイルを特定するプログラムと、実際に起動するプログラムを区別する。',
		discovery: '候補の取得まで。推論の依頼やモデルファイルのダウンロードはまだ行っていない。',
		session: 'WebUI側から見た、会話を始める処理。応答や承認の細かな往復は省略している。',
		diff: '「予定」を残した修正例。削除した行はマイナス、加えた行はプラス。',
		boot: '一括起動の呼び出し順。棒の長さは実測時間を表さない。Codexは必要時に起動する。',
		values: '先頭から値を確認する様子。ボタンで判定式を切り替えられる。',
		usage: '同じ入力214,430の内訳。下の帯では、比較に使う未キャッシュ入力と出力だけを拡大した。',
		auth: '三つの認証はそれぞれ照合する相手が異なる。',
		diagnose: '症状から最初の確認先を選ぶ。診断の模型で、PCを操作するものではない。',
		map: '項目を選ぶと、役割、接続先、確認するファイルが表示される。'
	};
	let { kind }: { kind: keyof typeof captions } = $props();
	let selected = $state(0);
	let machine = $state(false);
	let opened = $state(true);
	const normal = ['qwen4-35b-a3b', 'qwen3.8-flash-next-iq3_s', 'inkling-2-mini-sq-20'];
	const modes = [
		[
			'probe',
			'接続試験',
			'一時起動して作業場所・モデル・認証を確認。終了時に子を止める。',
			'DB更新なし'
		],
		[
			'setup',
			'初回登録',
			'空の接続一覧と管理者数を確認。検証済みの鍵を一度だけ登録。',
			'DB更新あり'
		],
		['run', '通常起動', '保存済みの鍵を読み、同じ条件でOpen Terminalを起動し続ける。', '読み取り'],
		[
			'check',
			'起動後の点検',
			'既存のOpen Terminalに問い合わせる。サーバーは起動しない。',
			'読み取り'
		]
	];
	const diag = [
		['雲がない', '管理者画面のMachinesで接続名とアクセス権を確認。Open WebUIの版も確認する。'],
		[
			'ローカルしかない',
			'入力欄のマシン名を確認。選択しても変わらなければ、接続先でCodexの候補を取得できるか調べる。'
		],
		['接続が拒否される', 'まず待ち受けと実行元を確認。401なら鍵、403ならアクセス権にも注目する。'],
		[
			'返事が止まる',
			'一覧取得後のセッション、承認待ち、利用枠を調べる。同じ編集を二重に送らない。'
		],
		['原稿が変わらない', '選択中のマシン・作業場所・許可を確認。変更案の表示と保存を区別する。']
	];
	const parts = [
		[
			'Open WebUI',
			'画面と接続の管理',
			'3000番の例。webui.dbのmachines.connectionsからマシンを選ぶ。'
		],
		['Strata', '通常のモデル接続', '8080〜8082番の例。OpenAI互換APIでローカルモデルに質問する。'],
		[
			'Open Terminal',
			'マシン接続',
			'8000番の例。serve.pyで起動し、標準のcodex.pyがCLIとの通信を担当。'
		],
		[
			'Codex CLI',
			'原稿の読み書きと判断の依頼',
			'codex.exeをApp Serverとして起動。stdioで連携し、作業フォルダーにある原稿を扱う。'
		],
		[
			'OpenAI',
			'クラウドでの推論',
			'Codexのログイン状態で利用。必要な入力を受け取り、文章や道具の呼び出しを生成する。'
		],
		[
			'作業フォルダー',
			'このPCに残る原稿',
			'実際の差分やテスト結果を確認。フォルダー指定だけではアクセス権を制限できない。'
		]
	];
	const sequences = {
		wire: [
			['要求を送る側', '受ける側'],
			['GET /agents', 'モデル一覧', '接続を確立', '依頼・承認の返事', '処理経過・結果']
		],
		pipes: [
			['Open Terminal', 'Codex CLI'],
			['stdin 処理を依頼', 'stdout 結果を返す', 'stderr 診断を出力']
		],
		discovery: [
			['Open Terminal', 'Codex CLI'],
			['initialize', '初期化の結果', 'initialized', 'model/list', '候補と次の目印']
		],
		session: [
			['Open WebUI', 'Open Terminal'],
			['POST 実行を依頼', 'セッションID', 'WebSocket 接続', '会話と依頼を開始', '作業状況・返事']
		]
	};
</script>

<figure class="lab">
	{#if kind === 'picker'}
		<div class="demo">
			<div class="hint">メッセージを入力</div>
			<div class="bar">
				<button aria-pressed={machine} onclick={() => (machine = !machine)}>
					<svg width="22" height="18" viewBox="0 0 24 18" aria-hidden="true"
						><path
							d="M6 16a5 5 0 0 1-1-10A7 7 0 0 1 18 7a4.5 4.5 0 1 1 1 9Z"
							stroke="currentColor"
							fill="none"
							stroke-width="1.7"
						/></svg
					>
					{machine ? 'Codex (Windows)' : '① マシンを選ぶ'}</button
				>
				<button aria-expanded={opened} onclick={() => (opened = !opened)}
					>② モデル一覧 {opened ? '▴' : '▾'}</button
				>
			</div>
			{#if opened}<div class="menu">
					{#each normal as name (name)}<div>{name}</div>{/each}
					{#if machine}<div class="purple">＋ codex/gpt-6.3-astra</div>{/if}
				</div>{/if}
		</div>
		<div aria-live="polite" class="result">
			{machine
				? '選択後 通常の3件に加えてCodexの候補が見える（代表1件）。'
				: '未選択 ローカル3件。左の雲のボタンを押してみよう。'}
		</div>
	{:else if kind === 'before'}
		<div class="bar">
			{#each ['導入前', '導入後'] as item, i (item)}<button
					aria-pressed={selected === 1 - i}
					onclick={() => (selected = 1 - i)}>{item}</button
				>{/each}
		</div>
		<svg
			class="drawing"
			viewBox="0 0 460 248"
			role="img"
			aria-label="ブラウザからOpen WebUIとStrataへ。導入後にはOpen Terminalを通じてCodexへも接続。PowerShellからの経路は既存。"
		>
			<rect
				x="4"
				y="5"
				width="452"
				height="235"
				rx="12"
				fill="none"
				stroke="var(--ink-dim)"
				stroke-dasharray="5 4"
			/>
			<text x="75" y="27">Windows PC</text>
			<g stroke="currentColor" fill="none" stroke-width="1.6">
				<path d="M127 64H162m-6 -5 6 5-6 5 M298 64H334m-6 -5 6 5-6 5 M135 199H333m-6 -5 6 5-6 5" />
				{#if !selected}<path
						stroke="var(--violet)"
						stroke-width="3"
						d="M230 84V113m-5 -6 5 6 5-6 M302 135H385Q395 135 395 146V177m-5 -6 5 6 5-6"
					/>{/if}
			</g>
			<g fill="var(--surface)" stroke="var(--line)"
				><rect x="17" y="44" width="110" height="40" rx="6" /><rect
					x="163"
					y="44"
					width="135"
					height="40"
					rx="6"
				/><rect x="18" y="179" width="117" height="40" rx="6" /></g
			>
			<rect x="334" y="44" width="110" height="40" rx="6" class="sg" />
			<rect x="334" y="179" width="110" height="40" rx="6" class="sp" />
			<text x="72" y="70">ブラウザ</text><text x="230" y="70">Open WebUI</text><text x="389" y="70"
				>Strata</text
			>
			<text x="76" y="205">PowerShell</text><text x="389" y="205">Codex CLI</text>
			<text x="230" y="190">直接起動</text>
			{#if !selected}<rect x="157" y="114" width="145" height="43" rx="6" class="sp" /><text
					x="230"
					y="141">Open Terminal</text
				>
			{:else}<text x="230" y="136">ここが未接続</text>{/if}
		</svg>
	{:else if kind === 'roles' || kind === 'auth'}
		<div class="levels">
			{#each kind === 'roles' ? [['ブラウザ', '入力と表示'], ['Open WebUI', '依頼を接続先へ'], ['Open Terminal', 'Codexを起動'], ['Codex CLI', 'ファイルを検索'], ['Astra', '文の意味を判断']] : [['画面に入る', 'Open WebUIの利用者'], ['マシンに接続', '専用のBearerキー'], ['モデルを利用', 'CodexのChatGPTログイン']] as pair, i (pair[0])}
				<div
					class:purple={i > 2 || (kind === 'auth' && i === 2)}
					class:amber={(i === 2 && kind === 'roles') || (i === 1 && kind === 'auth')}
				>
					<b>{pair[0]}</b><span>{pair[1]}</span>
				</div>{/each}
		</div>
	{:else if kind === 'origin'}
		<div class="quad">
			<div class="green"><b>既存</b>Open WebUI・Codex CLI・Strata</div>
			<div class="blue"><b>追加インストール</b>Open Terminalと依存部品</div>
			<div class="purple"><b>独自に開発</b>serve.py と起動バッチ</div>
			<div class="amber"><b>設定を変更</b>マシン名・URL・認証・作業場所</div>
		</div>
	{:else if kind === 'address'}
		<div class="url">
			{#each [['http://', '通信方式'], ['127.0.0.1', '自分のPC'], [':8000', 'ポート'], ['/agents', 'パス']] as item, i (item[0])}<div
					class={['blue', 'green', 'purple', 'amber'][i]}
				>
					<b>{item[0]}</b>{item[1]}
				</div>{/each}
		</div>
	{:else if kind === 'wire' || kind === 'pipes' || kind === 'discovery' || kind === 'session'}
		{@const seq = sequences[kind]}
		<div class="heads"><b>{seq[0][0]}</b><b>{seq[0][1]}</b></div>
		<div class="rails">
			{#each seq[1] as title, i (title)}
				{#if kind === 'wire' && i === 2}<div class="sep">ここから WebSocket</div>{/if}
				<div class="track" class:back={i === 1 || i === 4 || (kind === 'pipes' && i === 2)}>
					<span>{title}</span>
				</div>
			{/each}
		</div>
	{:else if kind === 'tree' || kind === 'process'}
		<div class="tree">
			<b>{kind === 'tree' ? '選んだ親フォルダー' : 'start-open-terminal.bat'}</b>
			{#each kind === 'tree' ? [['OpenTerminal', 'serve.py と .venv'], ['launch', '起動用 .bat'], ['workspace', '試験用の原稿'], ['OpenWebUI', 'data 内の webui.db（既定例）']] : [['python.exe', 'serve.py を実行'], ['open-terminal.exe', '標準の連携部品を使う'], ['codex.exe', 'app-server を起動']] as row, i (row[0])}
				<div style:margin-left={kind === 'tree' ? '1em' : i + 1 + 'em'}>
					<b>{row[0]}</b>
					{row[1]}
				</div>{/each}
		</div>
	{:else if kind === 'choose'}
		<div class="quad">
			<div class="green">
				<b>A 画面から登録</b>Open Terminalを直接起動<br />管理画面にURLと鍵を入力
			</div>
			<div class="purple"><b>B 今回の独自版</b>serve.py で事前検査<br />条件付きの自動登録</div>
		</div>
	{:else if kind === 'modes'}
		<div class="bar">
			{#each modes as mode, i (mode[0])}<button
					aria-pressed={selected === i}
					onclick={() => (selected = i)}>{mode[0]}</button
				>{/each}
		</div>
		<div class={selected === 1 ? 'amber result' : 'result'} aria-live="polite">
			<b>{modes[selected][1]} {modes[selected][3]}</b><br />{modes[selected][2]}
		</div>
	{:else if kind === 'source'}
		<div class="levels">
			{#each [['初回だけ', 'setup → verify → register'], ['普段の起動', 'saved → launch → wait'], ['状態の点検', 'saved → verify → get']] as r (r[0])}<div
				>
					<b>{r[0]}</b><span>{r[1]}</span>
				</div>{/each}
		</div>
	{:else if kind === 'settings'}
		<div class="demo">
			<b>Integrations / Machines</b>
			{#each [['接続名', 'Codex (Windows)'], ['URL', 'http://127.0.0.1:8000'], ['認証', 'Bearer ••••••••'], ['アクセス', '管理者のみ']] as row (row[0])}<div
					class="field"
				>
					<span>{row[0]}</span><b>{row[1]}</b>
				</div>{/each}
		</div>
	{:else if kind === 'keys'}
		<div class="center amber"><b>webui.db</b> マシン登録情報</div>
		<div class="split">同じ鍵を読み出す</div>
		<div class="quad">
			<div class="blue"><b>Open WebUI</b>要求のヘッダーに付ける</div>
			<div class="green"><b>serve.py</b>起動時に端末へ渡す</div>
		</div>
	{:else if kind === 'diff'}
		<div class="change red">− 金曜に出荷予定です。</div>
		<div class="change green">＋ 金曜日に出荷する予定でございます。</div>
	{:else if kind === 'boot'}
		<div class="time">
			<small>起動を依頼する順 →</small>
			{#each ['Strata × 3', 'Open Terminal', 'Open WebUI', 'Codex CLI'] as label, i (label)}<div>
					<b>{label}</b><span class={i === 3 ? 'purple' : 'green'} style:margin-left={i * 13 + '%'}
						>{i === 3 ? '必要時' : '起動・待機'}</span
					>
				</div>{/each}
		</div>
	{:else if kind === 'values'}
		<div class="bar">
			{#each ['未設定だけを除外', 'if (value)'] as label, i (label)}<button
					aria-pressed={selected === i}
					onclick={() => (selected = i)}>{label}</button
				>{/each}
		</div>
		<div class="url">
			{#each ['null', 'undefined', '0', '1'] as v, i (v)}<div
					class={i === 2 + selected ? (selected ? 'red' : 'green') : ''}
				>
					<b>{v}</b>{i < 2 + selected ? '通過' : i === 2 + selected ? '採用' : '未確認'}
				</div>{/each}
		</div>
		<div class="result" aria-live="polite">
			{selected ? '誤答 0を通り過ぎて1が残る。' : '正解 0が在庫数として残る。'}
		</div>
	{:else if kind === 'usage'}
		<b>入力全体 214,430</b>
		<div class="meter">
			<div style:width="97.96%" class="blue">キャッシュ 97.96%</div>
			<div class="green"></div>
		</div>
		<div class="zoom">未キャッシュの入力 2.04% を下で拡大</div>
		<b>比較に使う量 5,186</b>
		<div class="meter">
			<div style:width="84.36%" class="green">入力 4,375</div>
			<div class="purple">811</div>
		</div>
		<small>右端の紫は出力。入力の帯とは縮尺が違う。</small>
	{:else if kind === 'diagnose'}
		<div class="bar">
			{#each diag as item, i (item[0])}<button
					aria-pressed={selected === i}
					onclick={() => (selected = i)}>{item[0]}</button
				>{/each}
		</div>
		<div class="amber result" aria-live="polite"><b>確認する場所</b> {diag[selected][1]}</div>
	{:else if kind === 'map'}
		<div class="center blue">ブラウザ</div>
		<div class="lane">画面の操作</div>
		<div class="system">
			{#each parts as part, i (part[0])}<button
					class={'part p' + i}
					aria-pressed={selected === i}
					onclick={() => (selected = i)}
					><small
						>{['入口', '通常のモデル接続', 'マシン接続', '標準入出力', 'クラウド', 'PC内の原稿'][
							i
						]}</small
					><b>{part[0]}</b></button
				>{/each}
		</div>
		<div class="result" aria-live="polite">
			<b>{parts[selected][0]} {parts[selected][1]}</b><br />{parts[selected][2]}
		</div>
	{/if}
	<figcaption>{captions[kind]}</figcaption>
</figure>

<style>
	.lab {
		--teal: #066753;
		--violet: #613695;
		--sky: #1c5181;
		--gold: #87510d;
		--err: #a52b31;
		--paper: var(--surface);
		max-width: 43rem !important;
		margin: 2rem auto !important;
		border: 1px solid var(--line);
		border-radius: 14px;
		padding: clamp(0.75rem, 2vw, 1.5rem);
		background: var(--surface-2);
		font: normal 0.98rem/1.68 var(--sans);
		color: var(--ink);
		overflow-wrap: anywhere;
		text-align: left;
	}
	:global([data-theme='dark']) .lab {
		--teal: #80e6c5;
		--violet: #d2b1ff;
		--sky: #97cdfc;
		--gold: #ffce81;
		--err: #ff9c9c;
	}
	.lab * {
		box-sizing: border-box;
		min-width: 0;
	}
	.lab figcaption {
		font-size: 0.86rem;
		color: var(--ink-soft);
		margin-top: 1rem;
		text-align: left;
		line-height: 1.7;
	}
	button {
		font: inherit;
		line-height: 1.5;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 0.55rem;
		cursor: pointer;
		padding: 0.56rem 0.8rem;
		color: var(--ink);
	}
	button:hover,
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	button[aria-pressed='true'] {
		background: var(--violet);
		border-color: transparent;
		color: var(--surface);
	}
	.bar,
	.heads {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.bar button {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		justify-content: center;
	}
	.result,
	.center,
	.change {
		padding: 0.8em 1em;
		border-radius: 0.4rem;
		background: var(--surface);
		margin-top: 0.75rem;
		border-left: 3px solid var(--violet);
	}
	.demo {
		padding: 1rem;
		border-radius: 0.7rem;
		background: var(--surface);
		border: 1px solid var(--line);
	}
	.hint {
		color: var(--ink-soft);
		padding-bottom: 1.75rem;
	}
	.demo .bar {
		justify-content: space-between;
	}
	.menu {
		margin: 0.8rem 0 0 auto;
		max-width: 22rem;
		border-radius: 0.45rem;
		border: 1px solid var(--line);
	}
	.menu div,
	.field {
		padding: 0.5em 0.75em;
		border-bottom: 1px solid var(--line);
	}
	.field {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: space-between;
	}
	.field span {
		color: var(--ink-soft);
	}
	.green,
	.levels > div,
	.sg {
		--tone: var(--teal);
	}
	.blue {
		--tone: var(--sky);
	}
	.purple,
	.levels > div.purple,
	.sp {
		--tone: var(--violet);
	}
	.amber,
	.levels > div.amber {
		--tone: var(--gold);
	}
	.red {
		--tone: var(--err);
	}
	.green,
	.blue,
	.purple,
	.amber,
	.red,
	.levels > div {
		color: var(--tone);
		background: color-mix(in srgb, var(--tone) 10%, var(--surface));
		border-color: var(--tone);
	}
	svg.drawing {
		display: block;
		max-width: 100%;
		width: 100%;
		margin: 1rem auto 0;
	}
	.sg,
	.sp {
		fill: color-mix(in srgb, var(--tone) 10%, var(--surface));
		stroke: var(--tone);
	}
	text {
		font-size: 16px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.levels,
	.tree,
	.time {
		display: grid;
		gap: 0.5rem;
	}
	.levels > div,
	.time > div {
		display: grid;
		grid-template-columns: 40% 1fr;
		gap: 0.5em;
		align-items: center;
	}
	.levels > div,
	.quad > div {
		border-left: 3px solid;
		padding: 0.8rem;
		border-radius: 0.25rem;
	}
	.quad,
	.system {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.7rem;
	}
	.quad b,
	.url b,
	.system b {
		display: block;
	}
	.url {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem;
		margin-top: 0.7rem;
		text-align: center;
	}
	.url > div {
		padding: 0.6rem 0.15rem;
		flex: 1 1 auto;
		font-size: 0.84rem;
	}
	.url b {
		font: 600 0.98rem/1.8 var(--mono);
	}
	.heads {
		justify-content: space-between;
		font-size: 0.92rem;
	}
	.rails {
		border-inline: 2px solid var(--line);
		margin: 0.5rem 12%;
		padding: 0.6rem 0;
	}
	.track {
		text-align: center;
		border-bottom: 2px solid var(--sky);
		padding-top: 0.48rem;
		position: relative;
		color: var(--sky);
	}
	.track.back {
		color: var(--teal);
		border-color: var(--teal);
	}
	.track:after {
		content: '';
		position: absolute;
		border-block: 0.32rem solid transparent;
		border-left: 0.6rem solid currentColor;
		right: -1px;
		bottom: calc(-0.32rem - 1px);
	}
	.track.back:after {
		left: -1px;
		right: auto;
		transform: rotate(180deg);
	}
	.sep {
		color: var(--ink-soft);
		text-align: center;
		margin-top: 1rem;
		border-top: 1px dashed var(--ink-dim);
		padding-top: 0.5rem;
	}
	.tree div {
		padding: 0.5em 0 0.5em 1.2em;
		border-left: 2px solid var(--line);
		position: relative;
	}
	.tree div:before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		width: 0.9em;
		border-top: 2px solid var(--line);
	}
	.tree b {
		color: var(--sky);
	}
	.split,
	.center,
	.zoom,
	.lane {
		text-align: center;
	}
	.split {
		border: solid var(--line);
		border-width: 0 2px;
		margin: 0.35rem 20%;
		padding: 0.3em;
	}
	.time span {
		padding: 0.4rem;
		text-align: center;
		border-left: 3px solid;
	}
	.time small,
	.zoom {
		text-align: right;
	}
	.meter {
		display: flex;
		margin: 0.5rem 0;
		line-height: 2;
		font-size: 0.9rem;
		text-align: center;
		font-weight: bold;
	}
	.meter > div:last-child {
		flex: 1;
	}
	.zoom {
		margin: 0.7rem 0 1rem;
		color: var(--teal);
		border-right: 2px solid;
		padding-right: 0.7rem;
	}
	.system {
		grid-template-areas: 'a a' 'b c' 'b d' 'f e';
		gap: 0.5rem;
	}
	.p0 {
		grid-area: a;
	}
	.p1 {
		grid-area: b;
	}
	.p2 {
		grid-area: c;
	}
	.p3 {
		grid-area: d;
	}
	.p4 {
		grid-area: e;
	}
	.p5 {
		grid-area: f;
	}
	.part {
		padding: 0.8em 0.35em;
	}
	.lane {
		padding: 0.45em;
	}
	@media (max-width: 540px) {
		.lab {
			font-size: 0.91rem;
		}
		.quad {
			grid-template-columns: 1fr;
		}
		.levels > div {
			grid-template-columns: 1fr;
			gap: 0.12rem;
		}
		.demo {
			padding: 0.6rem;
		}
		.bar {
			gap: 0.35rem;
		}
		.bar button {
			flex-grow: 1;
			padding: 0.5em;
		}
		.rails {
			margin-inline: 7%;
		}
		.heads {
			font-size: 0.8rem;
		}
		.time > div {
			grid-template-columns: 36% 1fr;
		}
		.time span {
			padding: 0.45rem 0.15rem;
		}
		.lab figcaption {
			font-size: 0.83rem;
		}
		.meter {
			font-size: 0.78rem;
		}
	}
</style>
