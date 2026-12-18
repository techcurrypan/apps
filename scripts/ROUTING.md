### 実行時の分担と監視

- blog の記事・実装、devlearn の実装・テストで新規作成やまとまった編集をする前に、次のローカル処理を行う。対象はリポジトリ基準の相対パス。PreToolUse が通知した Turn を使う。同じ依頼で別の識別子を作らない。フックがない場合は一意の作業 ID を決めて報告する。
- Node で `node H:/git/apps/scripts/llm.cjs batch TURN` の標準入力に UTF-8 の JSON 配列を渡す。例は `[{"id":"unit1","kind":"code","target":"devlearn/src/example.ts","prompt":"…","required":["export"]}]`。秘密情報や会話全体を渡さず、必要な仕様・抜粋・合否条件と出力形式を指定する。article/diagram/summary は Qwen4、code/test は Inkling、review は Flash-Next。対応する依頼を MCP に二重送信しない。1 ファイル単位で、共通原因がある場合は追加依頼を止める。
- logs/llm/TURN の draft は未検証。内容を確認し、必要な箇所だけ編集・検査する。retry は同じ id・kind・target で不足部分だけ再依頼。handoff は未解決箇所を引き取る。途中停止時の remaining は未処理。ツールが拒否した操作を分割・別コマンドで迂回しない。手順は scripts/ROUTING.md。依頼中は `node H:/git/apps/scripts/llm.cjs report TURN` で確認する。
<!-- details -->

## ブログの依頼と採否

blog/AGENTS.md と blog/EDITORIAL.md に従う。担当ごとに読者の疑問、検証済みの根拠、今回の合格条件を渡す。通信成功や必須語の一致だけでは採用しない。レビューでは説明不足・実機との矛盾・他記事と同じ型の反復を具体的に指摘させる。

## 利用方法

リポジトリ直下の Codex CLI で /hooks を開き、PreToolUse と Stop のコマンドが `node "H:/git/apps/scripts/llm.cjs" hook` であることを確認し、この2件を信頼する。ユーザー設定や devlearn の保護フックは変えない。プロジェクト外のセッションや、フック未承認・無効時は自動処理されない。

- 最新集計は `node scripts/llm.cjs report` または `.\scripts\token-report.ps1`。特定の依頼は `node scripts/llm.cjs report TURN`。過去のログを再計算する場合はさらにセッション JSONL のパスを渡す。セッションの記録形式が非対応なら total は null。記録されている当該ターンの model 別 input の合計から cached を引き、output を加える。課金額や残量を意味しない。別セッションの子エージェントは含まない。
- 各 PreToolUse と Stop の時点で得られる記録を集計。1万、3万、5万、10万到達時に通知し、検査は継続する。同時に複数のしきい値を越えた場合はまとめる。Stop 時点では最後の応答が未記録の場合がある。report.json はその時点の記録。local はこのバッチ経由のみで、status は確認回数、calls は実作業の試行数。入力・出力は状態確認を除く。未計測は null。
- JSON ファイルを使う場合は `node scripts/llm.cjs batch TURN jobs.json` または `.\scripts\local-batch.ps1 -Turn TURN -File jobs.json`。入力ファイルや回答は Git 管理外の logs/llm に置く。プロンプトは 18,000 文字以内、出力は 4,096 トークンまで。条件 required は空でない文字列の配列。ローカルへの通信は 127.0.0.1 の 8080〜8082 のみ。バッチ間の同時実行は gpu.lock で拒否する。Open WebUI など別経路との同時利用は避ける。応答がない場合の通信タイムアウトは30分。強制終了でロックが残ったら記録された PID と実行中の処理を確認してから復旧する。
- 対象の追加・10行以上の追加を含む apply_patch と、認識できる直接書き込みコマンドで、対象ファイルの下書きか引き取り記録がなければ拒否する。自動判定は静的に分かるパスだけ。普通の会話、動的なパス、外部エディターには適用できない。正式なアクセス制御ではない。フックは原稿やコマンドを自動送信しない。バッチが宛先を決め、回答の終了状態と必須語を確認する。採否、品質確認、編集、テストは Codex に残す。
- 実行例・検証は `node scripts/llm.test.cjs`。模擬応答を使い、開発・公開・モデル呼び出しを行わない。
