---
title: 'ゼロから学ぶAI開発環境 (118) pstack と Ponytail をどう使い分けるか'
date: '2026-12-16'
summary: 代替案の比較と不要な仕組みの削減を別々に行える。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第18章　プラグイン・スキル・フック](/ai-guide#chapter-18)

**この回が終わると**、代替案の比較と不要な仕組みの削減を別々に行える。

この環境では pstack の architect で設計案を比較し、影響範囲を調べたいときは blast-radius を選ぶ。Ponytail は過剰な仕組みや不要な依存を点検する用途で使う。名前から自動的に検査が走ると考えず、必要な場面を決めている。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["要件","学習順の目次が欲しい"],["比較","静的一覧と検索付き目次"],["点検","新たな保存サーバーは必要か"]]} caption="図 118　pstack と Ponytail をどう使い分けるか" />

## 同僚からの質問

利用者は自分のブラウザで読了位置だけ分かればよい。初日から会員登録が必要か。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>端末間同期や利用者別の集計が要件にないなら、端末内の保存で足りる可能性がある。データを消すと失われる点も説明する。</p>
</details>

## 設計メモに残すこと

採用理由と見送り理由を同じ尺度で残す。新しい要件が出たときに判断を見直せる。

参考資料（2026年12月16日確認）　[Codex スキル](https://developers.openai.com/codex/skills/)
