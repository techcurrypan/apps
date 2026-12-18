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
		"slug": "ai-dev/25-pilot",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (25) 試験導入にいくら払えるか",
		"date": "2026-12-18",
		"summary": "削減時間に人件費を掛け、確認の手間や運用費を含めた投資判断を試します。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/24-governance",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (24) 社内の問い合わせをAIに渡す前に",
		"date": "2026-12-18",
		"summary": "社内で扱える情報と契約上外部に送れる情報を分け、誤送信時の対応まで決めます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/23-recovery",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (23) 待つべきか、やり直すべきか。二重実行を防ぐ",
		"date": "2026-12-18",
		"summary": "途中で応答が止まった時に、実行記録を読んで次の操作を決めます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/22-svelte",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (22) 原稿が正しくても、スマホで読めない理由",
		"date": "2026-12-18",
		"summary": "原稿、一覧データ、共通の表示部品のどこを直せばよいかを探ります。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"cloudflare",
			"llm",
			"svelte"
		]
	},
	{
		"slug": "ai-dev/21-git",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (21) コミットした原稿は、もう公開されたのか",
		"date": "2026-12-18",
		"summary": "原稿を保存してから読者の画面に届くまで、どの段階まで進んだかを調べます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/20-routing",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (20) ローカルLLMに渡した仕事を記録から追う",
		"date": "2026-12-18",
		"summary": "自作バッチで誰に何を頼んだかを確認し、キャッシュを除いた消費量を計算します。",
		"icon": "",
		"cover": "",
		"minutes": 2,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/19-tools",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (19) 検索・出力・記録を分担する三つの道具",
		"date": "2026-12-18",
		"summary": "調査するファイル、読むログ、実行の記録を別々に管理します。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/18-skills",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (18) スキルを入れたのに作業が変わらない",
		"date": "2026-12-18",
		"summary": "説明書を読むことと、プログラムの実行を許すことの差を校正作業で考えます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/17-mcp",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (17) MCPの向こう側で何が起きるか",
		"date": "2026-12-18",
		"summary": "ツール一覧が表示された後に応答がないとき、接続を二つの区間に分けます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/16-settings",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (16) AGENTS.mdはどこで読まれる？",
		"date": "2026-12-18",
		"summary": "開く場所を変えたとき、共通の指示と個別ルールがどこまで読み込まれるかを比べます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/15-codex",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (15) ChatGPTの返事とCodexの編集を見分ける",
		"date": "2026-12-18",
		"summary": "チャットに提案が出ただけなのか、手元の原稿まで変わったのかを確認します。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/14-webui",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (14) Open WebUIとOpen Terminalを別々に起動する理由",
		"date": "2026-12-18",
		"summary": "会話だけに必要な接続と、PCの操作を許す接続を見分けます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/13-switching",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (13) 三つのサーバーを待たせ、GPUを一つずつ使う",
		"date": "2026-12-18",
		"summary": "待受、初回読み込み、解放を分けて追い、モデルを変えるときに待ち時間が生じる理由を確かめます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/12-models",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (12) モデルを開けないときに確かめる三つのファイル群",
		"date": "2026-12-18",
		"summary": "配布元のモデルと実機で使う変換済みデータを区別し、分割ファイルの欠落を調べます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/11-strata",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (11) Strataを導入するとき、CUDA Toolkitはいつ必要か",
		"date": "2026-12-18",
		"summary": "配布された実行ファイルを使う場合と、手元でソースから作る場合の準備を分けます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/10-api",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (10) 質問を送る前に、APIの返事を読む",
		"date": "2026-12-18",
		"summary": "PowerShellから短い質問を送り、通信の失敗とリクエストの間違いを切り分けます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/09-network",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (9) localhostの3000番には届くのに8080番には届かない",
		"date": "2026-12-18",
		"summary": "画面が表示されることと推論用のサーバーが応答することを分けて調べます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/08-choice",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (8) 正解を見つけるAIと、誤報が少ないAIを比べる",
		"date": "2026-12-18",
		"summary": "10件の校正例で、見逃しと誤報のどちらが業務上の問題になるかを考えます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/07-memory",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (7) 35Bモデルを4ビットにすれば12GBのGPUに入るか",
		"date": "2026-12-18",
		"summary": "ビット数を変え、重みの理論値とGPUの容量を同じ尺度で比べます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/06-inference",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (6) 「予約した本が」の続きを、AIはどう選ぶのか",
		"date": "2026-12-18",
		"summary": "短い文の続きを選ぶ過程から、自然な文章でも間違いが生じる理由を探ります。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/05-runtimes",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (5) PythonとNode.jsの作業環境を混ぜずに使う",
		"date": "2026-12-18",
		"summary": "仮想環境のPythonとnpmの保存先を調べ、別のプロジェクトを壊さずに部品を追加する準備をします。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/04-shell",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (4) PowerShellの現在地と、バッチが起動する場所",
		"date": "2026-12-18",
		"summary": "同じバッチを別のフォルダーから呼び出し、現在地と保存場所が違うと何が起こるかを調べます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/03-files",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (3) 保存したのに動かない。拡張子が二つあるファイル",
		"date": "2026-12-18",
		"summary": "hello.py がメモ帳で開く理由を、表示名と実際のファイル名を比較して調べます。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/02-inventory",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (2) 自分のPCで何が動くか。タスクマネージャーの読み方",
		"date": "2026-12-18",
		"summary": "GPUの専用メモリと共有メモリを区別し、モデルを選ぶ前に自分のPCの仕様を記録します。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/01-boundaries",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (1) AIに渡すのは注文票か、それとも質問か",
		"date": "2026-12-18",
		"summary": "注文票を丸ごと渡さずに入荷案内を書けるか、依頼文と情報の行き先で確かめます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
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
		"slug": "open-webui-codex",
		"series": "ai-dev",
		"title": "Open WebUIからCodexを使う　雲のボタンからファイルが変わるまで",
		"date": "2026-12-16",
		"summary": "雲のボタンで選ぶのは、Codexを動かすPCです。WindowsでOpen Terminalを接続し、返事が届くことと、原稿が実際に書き換わることを別々に確かめます。",
		"icon": "",
		"cover": "",
		"minutes": 43,
		"tags": [
			"ai",
			"codex",
			"database",
			"llm",
			"windows"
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
		"slug": "claude-to-codex/05-loop",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (5) 自動処理が終わった。ローカルLLMは本当に働いたか",
		"date": "2026-12-15",
		"summary": "在庫数0の修正を題材に、モデルの呼び出し、案の採用、テスト合格を別々に確かめます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/04-local",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (4) GPUは1枚。3つのモデルをどう切り替えるか",
		"date": "2026-12-15",
		"summary": "Strataの待受とモデルの読み込みを分け、前のモデルを解放する自作のPythonコードを読みます。",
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
		"slug": "claude-to-codex/03-tools",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (3) 一覧にある道具が動かないとき、どこを見るか",
		"date": "2026-12-15",
		"summary": "プラグインの登録からフックの実行まで、何を確認すれば使われたと判断できるかを追います。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"codex",
			"llm"
		]
	},
	{
		"slug": "claude-to-codex/02-setup",
		"series": "claude-to-codex",
		"title": "Claude Code から Codex へ (2) WindowsでCodexを起動し、作業ルールの読み込みを確かめる",
		"date": "2026-12-15",
		"summary": "PowerShellからの起動、ログイン、AGENTS.mdの置き場所を、ブログを例に確かめます。",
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
		"title": "Claude Code から Codex へ (1) 同じフォルダーを開いても、会話の前提は引き継がれない",
		"date": "2026-12-15",
		"summary": "「金曜に出荷」を「金曜に届く」と変えないために、移行時に残す情報を依頼文で比べます。",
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
		"slug": "local-llm/17-coder",
		"series": "local-llm",
		"title": "ローカルLLMを作る (17) Claude Code から2つを使い分ける",
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
		"date": "2026-12-12",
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
