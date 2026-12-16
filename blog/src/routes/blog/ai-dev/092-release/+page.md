---
title: 'ゼロから学ぶAI開発環境 (92) before_load と release.py の順番'
date: '2027-04-05'
summary: 解放対象と中止条件を設定から読み取れる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第14章　三つのモデルを一枚の GPU で使う](/ai-guide#chapter-14)

**この回が終わると**、解放対象と中止条件を設定から読み取れる。

Inkling の設定では読み込み前の before_load で Python に release.py と自分のポート番号を渡す。スクリプトは 8080 から 8082 の中で自分を除き、順番に解放を依頼する。自分自身を解放対象に含めないための番号だ。

## 順番に確かめること

<Diagram kind="flow" rows={[["入力","自分の番号は 8082"],["最初の相手","8080 の解放応答を確認"],["次の相手","8081 の解放応答を確認"]]} caption="図 92　before_load と release.py の順番" />

## 実習と読み方

解放先が HTTP 200 を返したが、本文の status が unknown だった。次に進むか。

```text
before_load の引数例
python.exe → H:/AI/launch/release.py → 8082
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>手元の実装は unloaded と not loaded だけを成功扱いする。接続を拒否された窓口は停止中として扱うが、未知の応答や時間切れは失敗となる。</p>
</details>

## 人に説明するときの要点

before_load_strict が有効なら、事前処理の失敗を無視して読み込まない。解放要求とロードを一つの原子的な処理だと思い込まない。

参考資料（2026年12月16日確認）　[Python チュートリアル](https://docs.python.org/ja/3/tutorial/)、[MDN・HTTP](https://developer.mozilla.org/ja/docs/Web/HTTP/Guides/Overview)
