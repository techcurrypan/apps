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
		"title": "ゼロから学ぶAI開発環境 (25) AI開発環境の試行費用とやめる条件を一枚の申請にまとめる",
		"date": "2026-12-18",
		"summary": "機器の発注ではなく、二週間の試行の費用とやめる条件を一枚の申請に書いて承認を得る進め方です。",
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
		"title": "ゼロから学ぶAI開発環境 (24) 社内のデータを外部へ出す前に、項目を絞って承認する",
		"date": "2026-12-18",
		"summary": "社内のデータを全部出す形をやめ、承認済みの項目だけを外部に渡す判断の置き方を整理します。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/23-recovery",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (23) 依頼から障害復旧まで",
		"date": "2026-12-18",
		"summary": "同じ記事を検証していても、実行のたびに作業場所がずれると、やり直すほど状態が乱れます。",
		"icon": "",
		"cover": "",
		"minutes": 2,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/22-svelte",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (22) SvelteKitで記事を検証",
		"date": "2026-12-18",
		"summary": "原稿・索引・型・整形・実表示の順に工程を切り分け、最初に壊れている場所を一つだけ定めます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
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
		"title": "ゼロから学ぶAI開発環境 (21) GitとActions",
		"date": "2026-12-18",
		"summary": "コミット後の差分と共有後の公開は別の状態です。確認する場所とコマンドを三つに分けて押さえます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"git",
			"llm"
		]
	},
	{
		"slug": "ai-dev/20-routing",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (20) 分担と予算を守る自作バッチ",
		"date": "2026-12-18",
		"summary": "同じ依頼を流すと担当モデルが変わる。役割はタスク種別とポートで固定し、予算は出力の側から止めます。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/19-tools",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (19) Hooks・RTK・CodeGraph",
		"date": "2026-12-18",
		"summary": "関連ファイルが次々と並ぶときは、索引で読む場所を絞り、コマンド結果を整理し、完了後の確認をフックに任せます。",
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
		"title": "ゼロから学ぶAI開発環境 (18) プラグインとスキル、一覧にあることと使われたこと",
		"date": "2026-12-18",
		"summary": "プラグインは機能の入れ物で、振る舞いはスキルの中身と付与した権限が決める。導入元と権限を一枚の表で点検します。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/17-mcp",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (17) MCPの仕組みと接続試験",
		"date": "2026-12-18",
		"summary": "道具の名前が合っていても、接続先と権限の順で呼び出し先が決まる。stdio の接続を先に確かめ、一覧・呼び出し・応答の順に確認する。",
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
		"title": "ゼロから学ぶAI開発環境 (16) 設定ファイルが二つある理由と、それぞれの効き方",
		"date": "2026-12-18",
		"summary": "ホーム側とプロジェクト側の設定は役割が違う。値が効かないときは、どの見出しの範囲で上書きされたかを確認する。",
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
		"title": "ゼロから学ぶAI開発環境 (15) ChatGPTとCodex CLIの使い分けと起動場所の確認",
		"date": "2026-12-18",
		"summary": "原稿の案を直すのかファイルそのものを動かすのかで分け、起動場所を確かめてから始める。",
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
		"title": "ゼロから学ぶAI開発環境 (14) Open WebUIとターミナルを一括起動する手順",
		"date": "2026-12-18",
		"summary": "起動順を決めた一括起動ファイルと、開いた後のポート確認の手順を分けて持つ。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/13-switching",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (13) 切替と解放",
		"date": "2026-12-18",
		"summary": "読み込みの前に他の窓口へ解放を依頼し、応答を成功と失敗に分けてから起動する。",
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
		"title": "ゼロから学ぶAI開発環境 (12) 3モデルを1枚のGPUで単体起動し確かめる手順",
		"date": "2026-12-18",
		"summary": "qwen4、flashnext、inklingの3設定を分けて取得し、単独で応答する状態までを作る。",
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
		"title": "ゼロから学ぶAI開発環境 (11) Strata導入前にCUDA Toolkitが要る場合",
		"date": "2026-12-18",
		"summary": "公式配布の実行ファイルならCUDA Toolkitなしで進め、ソースからビルドする場合だけ先に用意する。確認コマンドの役割も分けて押さえる。",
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
		"title": "ゼロから学ぶAI開発環境 (10) JSONでAPI疎通",
		"date": "2026-12-18",
		"summary": "モデルの一覧は取れるのに質問を送ると弾かれる。宛先より、送る本文の形とモデル名の受け取り方を確かめる。",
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
		"title": "ゼロから学ぶAI開発環境 (9) localhostの通信",
		"date": "2026-12-18",
		"summary": "会話画面で返事が返らないとき、宛先と窓口番号のどちらを疑うかを先に分ける。127.0.0.1は自分自身を指す番号。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/08-choice",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (8) ローカルとクラウドの選び方は送信可否で先に決める",
		"date": "2026-12-18",
		"summary": "同じ質問で答えが食い違うとき、先に基準を一つ決める。社外秘を外部へ送らず処理できるかを必須条件に置く。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/07-memory",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (7) GGUFとVRAM見積",
		"date": "2026-12-18",
		"summary": "35Bの重みは16ビットで約70GB。重み・キャッシュ・途中計算を分けて合計し、最後に実測で決める。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/06-inference",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (6) 推論とトークン",
		"date": "2026-12-18",
		"summary": "モデルは前の文から次の単位を一つずつ選ぶ。依頼文に日付の役割が書かれていないと、出荷と到着の連絡が入れ替わる。",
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
		"title": "ゼロから学ぶAI開発環境 (5) ビルドとPython・Nodeの分離",
		"date": "2026-12-18",
		"summary": "部品が同じフォルダにあっても解決結果は書き換わらない。どちらの目録が基準かを実行のたびに確かめる。",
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
		"title": "ゼロから学ぶAI開発環境 (4) ダブルクリックとPowerShellで結果が変わる理由",
		"date": "2026-12-18",
		"summary": "同じコマンドでも、その文字を解釈する相手と基準フォルダが違うと結果が変わる。現在地と区切り方を整理する。",
		"icon": "",
		"cover": "",
		"minutes": 4,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/03-files",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (3) ダブルクリックで動かない原因を拡張子とパスで追う",
		"date": "2026-12-18",
		"summary": "hello.py.txtになっていないか、フォルダ名の空白でコマンドが切れていないか。実行するものを名前で確かめる。",
		"icon": "",
		"cover": "",
		"minutes": 3,
		"tags": [
			"ai",
			"llm"
		]
	},
	{
		"slug": "ai-dev/02-inventory",
		"series": "ai-dev",
		"title": "ゼロから学ぶAI開発環境 (2) タスクマネージャーでGPUとCPUの数字を確定する",
		"date": "2026-12-18",
		"summary": "1行しか表示されない理由と総量12,282MiBの読み方を整理し、外部へ送る前に手元の部品を数値で確かめる。",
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
		"title": "ゼロから学ぶAI開発環境 (1) 依頼の前に自分で決める、AIに送ってよい情報の境界",
		"date": "2026-12-18",
		"summary": "同じ日付でも約束の相手が変わる。AIへの依頼前に、外部へ出せる情報を自分で線引きしておく理由を扱う。",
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
		"title": "Claude Code から Codex へ (5) 自動開発で、AI に渡す量を減らす",
		"date": "2026-12-15",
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
		"date": "2026-12-15",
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
		"date": "2026-12-15",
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
		"date": "2026-12-15",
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
		"date": "2026-12-15",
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
