---
title: 'ゼロから学ぶAI開発環境 (91) lazy_load で読み込みを遅らせる'
date: '2026-12-16'
summary: 起動時間と初回応答の待ち時間を分けて評価できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第14章　三つのモデルを一枚の GPU で使う](/ai-guide#chapter-14)

**この回が終わると**、起動時間と初回応答の待ち時間を分けて評価できる。

必要になるまで準備を遅らせることを遅延読み込みという。この PC の設定では lazy_load を true にしてサーバーを起動する。使わない二つのモデルにメモリを割り当てずに済む一方、最初の利用者はロードを待つ。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["起動","接続を受け付ける"],["最初の要求","モデルを読み込む"],["次の要求","同じモデルなら再利用できる"]]} caption="図 91　lazy_load で読み込みを遅らせる" />

## 実習と読み方

次の抜粋を使うとき、起動直後に三つの local_status を順に呼べば未ロード状態を保てるか。

```json
{ "port": 8082, "lazy_load": true }
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>この MCP の local_status は短い質問を実行するため、確認自体がロードを起こし得る。窓口だけを確認するなら第 71 回の待受確認を使う。</p>
</details>

## 設計メモに残すこと

応答目標は初回と連続利用を別々に決める。下の JSON はこの環境の一部分で、単独ではサーバーを起動できない。

参考資料（2026年12月16日確認）　[Strata の実装](https://github.com/saatvik-viniak/Strata)
