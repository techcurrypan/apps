// 自動生成。直接編集しない。npm run index で作り直す。
export type Post = {
	slug: string;
	series: string;
	title: string;
	date: string;
	summary: string;
	icon: string;
	cover: string;
	minutes: number;
	tags: string[];
};

export const allPosts: Post[] = [
	{
		"slug": "claude-to-codex/05-loop",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (5) 自動開発で、AI に渡す量を減らす",
		"date": "2027-01-03",
		"summary": "ローカル LLM に任せる範囲と、失敗時に Codex が引き取る条件を決める。実行ログから入力とキャッシュの内訳を読む。",
		"icon": "",
		"cover": "",
		"minutes": 5,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/04-local",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (4) GPU は 1 枚、使うモデルは 3 つ",
		"date": "2027-01-02",
		"summary": "Open WebUI と Codex で同じ 3 台の Strata サーバーを使う。モデルを一つずつ入れ替える仕組みを実測値で試す。",
		"icon": "",
		"cover": "",
		"minutes": 5,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/03-tools",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (3) 道具をつなぎ、フックの働きを確かめる",
		"date": "2027-01-01",
		"summary": "Superpowers はどこから来たのか。プラグインの一覧とフックの実行内容を確認し、RTK を短い入力で試す。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/02-setup",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (2) Windows で起動し、作業規則を移す",
		"date": "2026-12-31",
		"summary": "PowerShell で Codex を起動して、共通の決まりとプロジェクト固有の決まりを分ける。Claude の会話から引き継ぐ内容も整理する。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/01-overview",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (1) 移行前と移行後を見比べる",
		"date": "2026-12-30",
		"summary": "Claude Code で使っていた開発環境のどこが変わるか。指示を出す AI、PC に残すもの、利用枠の関係を図で見る。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "local-llm/17-coder",
		"series": "local-llm",
		"title": "ローカルLLMを作る (17) Claude Code から2つを使い分ける",
		"date": "2026-12-29",
		"summary": "取り次ぎ役をもう 1 つ、Flash-Next の 8081 番向けに登録する。同じプログラムを、つなぎ先だけ変えて使う。交互に呼ばない作業ルールも足す。",
		"icon": "",
		"cover": "",
		"minutes": 8,
		"tags": [
			"ai",
			"llm",
			"mcp"
		]
	},
	{
		"slug": "local-llm/16-web-search",
		"series": "local-llm",
		"title": "ローカルLLMを作る (16) ネット検索を付ける",
		"date": "2026-12-28",
		"summary": "ローカルLLMは新しいことを知らず、知らないことも作り話で答えてしまう。Open WebUI のネット検索を、申し込みなしで付ける。検索されないときに確かめる 5 つのスイッチと、Native と Legacy の違い。",
		"icon": "",
		"cover": "",
		"minutes": 9,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "local-llm/15-openwebui",
		"series": "local-llm",
		"title": "ローカルLLMを作る (15) Open WebUI で使う",
		"date": "2026-12-27",
		"summary": "ブラウザで AI と話す画面 Open WebUI を、Docker を使わずに入れる。3000 番で開き、Qwen4 と Flash-Next を選んで話す。PC の起動と同時に全部が立ち上がるようにする。",
		"icon": "",
		"cover": "",
		"minutes": 9,
		"tags": [
			"ai",
			"docker",
			"llm",
			"python",
			"windows"
		]
	},
	{
		"slug": "local-llm/14-switch",
		"series": "local-llm",
		"title": "ローカルLLMを作る (14) 2つのモデルを切り替える",
		"date": "2026-12-26",
		"summary": "窓口を 2 つとも開けたまま、頼まれた方のモデルだけを GPU に載せる。最初の頼みで読み込む設定、相手に外してもらう設定、空きを確かめる設定と、起動用の bat をそろえる。",
		"icon": "",
		"cover": "",
		"minutes": 9,
		"tags": [
			"ai",
			"llm",
			"windows"
		]
	},
	{
		"slug": "local-llm/13-flashnext-setup",
		"series": "local-llm",
		"title": "ローカルLLMを作る (13) 2つ目のモデルを setup.py で入れる",
		"date": "2026-12-25",
		"summary": "コード用の Qwen3.8-Flash-Next を、Strata の公式セットアップ setup.py で入れる。なぜこのモデルか、setup.py が何をするのか、指定と質問の意味、選んだ値。",
		"icon": "",
		"cover": "",
		"minutes": 11,
		"tags": [
			"ai",
			"llm",
			"python"
		]
	},
	{
		"slug": "local-llm/12-claude-code",
		"series": "local-llm",
		"title": "ローカルLLMを作る (12) Claude Code とつなぐ",
		"date": "2026-12-24",
		"summary": "取り次ぎ役（MCP サーバ）を置いて Claude Code に登録し、何を任せるかの作業ルール（CLAUDE.md）を置く。Claude が長いファイルを Qwen4 に要約させるまで。",
		"icon": "",
		"cover": "",
		"minutes": 10,
		"tags": [
			"ai",
			"llm",
			"mcp"
		]
	},
	{
		"slug": "local-llm/11-qwen4-run",
		"series": "local-llm",
		"title": "ローカルLLMを作る (11) Qwen4 を起動して確かめる",
		"date": "2026-12-23",
		"summary": "起動設定ファイルを作り、窓口（server.py）を 8080 番で開いて Qwen4 に話しかける。設定の項目ごとの意味と、起動用の bat の作り方。",
		"icon": "",
		"cover": "",
		"minutes": 11,
		"tags": [
			"ai",
			"llm",
			"windows"
		]
	},
	{
		"slug": "local-llm/10-qwen4-prep",
		"series": "local-llm",
		"title": "ローカルLLMを作る (10) Qwen4 のダウンロードと下ごしらえ",
		"date": "2026-12-22",
		"summary": "Qwen4 のモデルを Hugging Face からダウンロードし、Strata が速く読める形に下ごしらえする。trunk40、pack、Expert Profile がそれぞれ何をするのか。",
		"icon": "",
		"cover": "",
		"minutes": 10,
		"tags": [
			"ai",
			"llm",
			"python"
		]
	},
	{
		"slug": "local-llm/09-strata-build",
		"series": "local-llm",
		"title": "ローカルLLMを作る (9) Strata を取得して組み立てる",
		"date": "2026-12-21",
		"summary": "推論エンジン Strata の設計図を取ってきて、Python の置き場を作り、Qwen4 の形を読める strata.exe をビルドする。ビルドの設定ひとつひとつの意味も書く。",
		"icon": "",
		"cover": "",
		"minutes": 10,
		"tags": [
			"ai",
			"cuda",
			"git",
			"llm"
		]
	},
	{
		"slug": "local-llm/08-tools-uv",
		"series": "local-llm",
		"title": "ローカルLLMを作る (8) 道具をそろえる（2）取得と管理の道具",
		"date": "2026-12-20",
		"summary": "設計図を取ってくる Git、ビルドの段取りをする CMake と Ninja、Python を管理する uv、モデルをダウンロードする hf。置き場所をすべて選んだドライブにする設定も行う。",
		"icon": "",
		"cover": "",
		"minutes": 10,
		"tags": [
			"ai",
			"llm",
			"python",
			"windows"
		]
	},
	{
		"slug": "local-llm/07-tools-gpu",
		"series": "local-llm",
		"title": "ローカルLLMを作る (7) 道具をそろえる（1）GPUと組み立ての道具",
		"date": "2026-12-19",
		"summary": "GPU を計算に使うための NVIDIA ドライバ、プログラムを組み立てるための Visual Studio と CUDA。何のための道具か、どの順で入れるか、どう確かめるか。",
		"icon": "",
		"cover": "",
		"minutes": 13,
		"tags": [
			"ai",
			"cuda",
			"llm",
			"windows"
		]
	},
	{
		"slug": "local-llm/06-pc-drive",
		"series": "local-llm",
		"title": "ローカルLLMを作る (6) PCの確認とドライブ選び",
		"date": "2026-12-18",
		"summary": "必要な PC の性能を確かめ、全部を置くドライブを決める。ドライブ文字の固定、NTFS かどうかの確認、スリープの止め方、フォルダの作り方。",
		"icon": "",
		"cover": "",
		"minutes": 12,
		"tags": [
			"ai",
			"llm",
			"windows"
		]
	},
	{
		"slug": "local-llm/05-server-port",
		"series": "local-llm",
		"title": "ローカルLLMを作る (5) サーバとポートとは",
		"date": "2026-12-17",
		"summary": "ローカルLLMには「窓口」があり、窓口には番号がある。サーバ、API、127.0.0.1、ポート。8080・8081・3000 がそれぞれ何の番号で、なぜ分けたのか。",
		"icon": "",
		"cover": "",
		"minutes": 13,
		"tags": [
			"ai",
			"llm",
			"network"
		]
	},
	{
		"slug": "local-llm/04-mcp",
		"series": "local-llm",
		"title": "ローカルLLMを作る (4) MCP とは",
		"date": "2026-12-16",
		"summary": "Claude Code に外の道具を差し込む決まりごと、MCP。中身は何か、誰が起動するのか、Claude はいつ道具を呼ぶのか。サブエージェントとどう違うのか。",
		"icon": "",
		"cover": "",
		"minutes": 19,
		"tags": [
			"ai",
			"llm",
			"mcp"
		]
	},
	{
		"slug": "local-llm/03-quantize",
		"series": "local-llm",
		"title": "ローカルLLMを作る (3) ビットと量子化、ファイル名の読み方",
		"date": "2026-12-15",
		"summary": "モデルのファイルは、数字を短く書き直して小さくしてある。ビットとは何か、なぜ小さくするのか、Q4_K_M や IQ3_S という名前をどう読むのか。",
		"icon": "",
		"cover": "",
		"minutes": 10,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "local-llm/02-model",
		"series": "local-llm",
		"title": "ローカルLLMを作る (2) AIモデルのしくみ",
		"date": "2026-12-14",
		"summary": "AI はどうやって文章を作るのか。モデル、パラメータ、推論、トークン、コンテキスト、GPU と VRAM。この連載で使う言葉を、絵で一から説明する。",
		"icon": "",
		"cover": "",
		"minutes": 15,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "local-llm/01-overview",
		"series": "local-llm",
		"title": "ローカルLLMを作る (1) 全体像",
		"date": "2026-12-13",
		"summary": "自分のPCの中でAIを動かし、Claude Code の下請けにする。何ができるようになるか、誰が何をするか、どういう順で作るか。連載の地図。",
		"icon": "",
		"cover": "",
		"minutes": 12,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "blog-setup/10-troubles",
		"series": "blog-setup",
		"title": "無料でブログを作る (10) つまずいた所まとめ",
		"date": "2026-11-09",
		"summary": "実際に詰まった 13 か所。症状・原因・直し方。上から読まず、症状で探す回。",
		"icon": "",
		"cover": "",
		"minutes": 6,
		"tags": [
			"ci",
			"cloudflare",
			"git",
			"svelte"
		]
	},
	{
		"slug": "blog-setup/09-discovery",
		"series": "blog-setup",
		"title": "無料でブログを作る (9) 見つけてもらう",
		"date": "2026-11-08",
		"summary": "title と description、OGP、RSS、sitemap、robots.txt、アクセス解析。全部で 1 時間かからない。",
		"icon": "",
		"cover": "",
		"minutes": 7,
		"tags": [
			"cloudflare",
			"svelte"
		]
	},
	{
		"slug": "blog-setup/08-readable",
		"series": "blog-setup",
		"title": "無料でブログを作る (8) 読みやすくする",
		"date": "2026-11-07",
		"summary": "コードの色分けと行番号、コピー釦、追従する目次、ダークモード、アイキャッチ、検索。殺風景な技術ブログを読める形にする。",
		"icon": "",
		"cover": "",
		"minutes": 5,
		"tags": [
			"css",
			"svelte",
			"typescript"
		]
	},
	{
		"slug": "blog-setup/07-scale",
		"series": "blog-setup",
		"title": "無料でブログを作る (7) 記事が増えても重くしない",
		"date": "2026-11-06",
		"summary": "全記事を読み込む作りは 2000 本で破綻する。組み立て時に索引だけを作る形に変えた理由と、自動タグの閾値の話。",
		"icon": "",
		"cover": "",
		"minutes": 7,
		"tags": [
			"ci",
			"cloudflare",
			"svelte",
			"typescript"
		]
	},
	{
		"slug": "blog-setup/06-scripts",
		"series": "blog-setup",
		"title": "無料でブログを作る (6) 記事を書いて公開する手順",
		"date": "2026-11-05",
		"summary": "何をするか選ぶと、打つコマンドがそのまま出る。書くときに開くページ。",
		"icon": "",
		"cover": "",
		"minutes": 1,
		"tags": [
			"git"
		]
	},
	{
		"slug": "blog-setup/05-deploy",
		"series": "blog-setup",
		"title": "無料でブログを作る (5) 自動公開の道を通す",
		"date": "2026-11-04",
		"summary": "push したら検査して Cloudflare へ出す。トークンの権限、Secrets、ワークフローの全文、gen と check と build の役割。",
		"icon": "",
		"cover": "",
		"minutes": 12,
		"tags": [
			"ci",
			"cloudflare",
			"security"
		]
	},
	{
		"slug": "blog-setup/04-markdown",
		"series": "blog-setup",
		"title": "無料でブログを作る (4) Markdown で記事を書く",
		"date": "2026-11-03",
		"summary": "mdsvex を入れて、Markdown のファイルがそのままページになる形にする。記事の置き場所と URL の対応、frontmatter、連載はフォルダで分ける話。",
		"icon": "",
		"cover": "",
		"minutes": 9,
		"tags": [
			"docker",
			"svelte"
		]
	},
	{
		"slug": "blog-setup/03-sveltekit",
		"series": "blog-setup",
		"title": "無料でブログを作る (3) 手元の準備",
		"date": "2026-11-02",
		"summary": "Node を確認して SvelteKit の土台を作る。作られたフォルダが何なのか、設定がどこに書かれているか。手元で画面が出るまで。",
		"icon": "",
		"cover": "",
		"minutes": 6,
		"tags": [
			"cloudflare",
			"svelte",
			"typescript"
		]
	},
	{
		"slug": "blog-setup/02-cloudflare",
		"series": "blog-setup",
		"title": "無料でブログを作る (2) Cloudflare とは何か",
		"date": "2026-11-01",
		"summary": "公開先に Cloudflare を選んだ理由。Workers と Pages の違い、無料枠の具体値、課金が始まる条件。アカウントを作って公開用のサブドメインを登録する。",
		"icon": "",
		"cover": "",
		"minutes": 8,
		"tags": [
			"cloudflare"
		]
	},
	{
		"slug": "blog-setup/01-overview",
		"series": "blog-setup",
		"title": "無料でブログを作る (1) 全体像",
		"date": "2026-10-31",
		"summary": "SvelteKit と Cloudflare で技術ブログを一から作る。何ができるか、どういう流れで動くか、本当に無料なのか。連載の地図。",
		"icon": "",
		"cover": "",
		"minutes": 6,
		"tags": [
			"ci",
			"cloudflare",
			"svelte"
		]
	}
];
