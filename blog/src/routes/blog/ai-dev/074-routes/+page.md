---
title: 'ゼロから学ぶAI開発環境 (74) 質問が通った経路を逆向きに調べる'
date: '2027-03-18'
summary: どこまで動いたかを根拠付きで報告できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第11章　ネットワークの基礎](/ai-guide#chapter-11)

**この回が終わると**、どこまで動いたかを根拠付きで報告できる。

この PC には Open WebUI と Codex の入口がある。ブラウザ経由の質問が失敗しても、Codex の MCP は別の経路を使う。最後に同じモデルを使うからといって、途中の設定も同じとは限らない。

## 順番に確かめること

<Diagram kind="flow" rows={[["画面表示","3000 番まで届いた"],["一覧取得","接続先の候補が見えた"],["短い応答","選択したモデルで生成できた"]]} caption="図 74　質問が通った経路を逆向きに調べる" />

## 自分の環境に当てはめる

候補に Inkling があるが応答がない。「モデルは正常」と言ってよいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>候補の表示は保存済み設定から来る場合もある。確認済みは一覧まで。読み込み中か、接続時に失敗したか、対象時刻の記録を調べる。</p>
</details>

## 人に説明するときの要点

不具合報告は「どの入口で、どの候補を選び、最後に何を確認したか」から書く。個人の質問内容は伏せる。

## 第11章の提出課題

手元の端末、会話画面、推論先を描き、各矢印に接続先とデータの種類を書く。使っていない外部接続を図に混ぜない。

参考資料（2026年12月16日確認）　[Open WebUI・接続設定](https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/)、[Codex・MCP](https://developers.openai.com/codex/mcp/)
