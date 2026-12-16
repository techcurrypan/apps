Open WebUI と Codex の接続記事　掲載版
OpenTerminal/serve.py は Windows x64、Open WebUI 0.14.0 の SQLite 構成用。Open Terminal 0.19.3 の専用 .venv を第6章に従って作成。probe は一時試験。setup は既存DBを変更するので事前に停止・バックアップが必要です。通常は第8章の管理画面方式を推奨します。既存の鍵やDBは含みません。
launch/ の2本は独自版で登録済みの場合に使用。既存のバッチを上書きしないでください。ポートと保存先を実際の環境に合わせてください。WebUIやStrataの個別起動バッチは含まれません。
workspace/ は第13章の検証用。node test.cjs で実行。新規作成の操作から試す場合は空の別フォルダーを使用。
diagram/CodexConnection.svelte はブログ表示用の部品。Svelte 5 を使用。接続のためのインストール対象ではありません。
