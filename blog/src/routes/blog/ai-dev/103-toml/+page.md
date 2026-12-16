---
title: 'ゼロから学ぶAI開発環境 (103) config.toml の二行を読む'
date: '2027-04-16'
summary: 設定名・値・適用範囲を見分けられる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第16章　設定ファイルと指示ファイル](/ai-guide#chapter-16)

**この回が終わると**、設定名・値・適用範囲を見分けられる。

TOML では等号の左が項目名、右が値。二重引用符で囲ったものは文字列だ。角括弧の見出しが登場すると、後続の項目はその表に所属する。以下はこのリポジトリの上位設定の抜粋で、利用可能なモデルを保証する配布用の設定ではない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["ファイルを特定","どの階層の設定か確認"],["見出し","所属する表を特定"],["値","モデルと強さを別々に読む"]]} caption="図 103　config.toml の二行を読む" />

## 実習と読み方

同じ二行を MCP サーバーの設定見出しの後ろに追記すると、上位の設定になるか。

```toml
model = "gpt-6.3-astra"
model_reasoning_effort = "medium"
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>その表の中の別の項目として解釈される。編集前に重複と見出しの範囲を調べる。反映は次回の起動時に実際の表示を確認する。</p>
</details>

## 設計メモに残すこと

変更理由と以前の値を記録し、一度に一つの条件だけを変える。

参考資料（2026年12月16日確認）　[TOML 仕様](https://toml.io/ja/v1.0.0)、[Codex 設定項目](https://developers.openai.com/codex/config-reference/)
