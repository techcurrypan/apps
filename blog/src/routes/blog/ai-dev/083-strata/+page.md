---
title: 'ゼロから学ぶAI開発環境 (83) Strata の受け口と計算部分をたどる'
date: '2026-12-16'
summary: サーバーに接続できても生成できない理由を説明できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第13章　Strata とローカル LLM](/ai-guide#chapter-13)

**この回が終わると**、サーバーに接続できても生成できない理由を説明できる。

この PC の起動バッチでは server.py にエンジン名、設定ファイル、ポートを渡す。サーバーが HTTP の要求を受け付け、設定された実行ファイルやモデルを使う。起動時にモデルを載せない設定なので、先に接続先だけが現れる。

## 順番に確かめること

<Diagram kind="flow" rows={[["個別バッチ","起動引数を決める"],["server.py","設定を読み依頼を待つ"],["推論処理","必要なデータをロードする"]]} caption="図 83　Strata の受け口と計算部分をたどる" />

## 実習と読み方

下の引数例で 8082 を替えるだけで Qwen4 へ変更できるか。

```text
--engine strata --config H:/AI/launch/inkling.json --port 8082
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>ポート番号は入口の指定だ。モデルの場所、語彙、実行ファイルを参照する設定も必要になる。例は引数の抜粋であり単独では実行しない。</p>
</details>

## 人に説明するときの要点

変更管理ではアプリの版と、この PC 用に足した起動処理を分ける。独自のロード前処理が配布版にもあるとは限らない。

参考資料（2026年12月16日確認）　[Strata の実装](https://github.com/saatvik-viniak/Strata)
