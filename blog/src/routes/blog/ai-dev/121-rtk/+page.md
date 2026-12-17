---
title: 'ゼロから学ぶAI開発環境 (121) RTK は何を短くしているか'
date: '2026-12-16'
summary: 圧縮した出力で失われた情報を確認できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第18章　プラグイン・スキル・フック](/ai-guide#chapter-18)

**この回が終わると**、圧縮した出力で失われた情報を確認できる。

RTK は対応するコマンドの結果を整理し、AI が読む量を減らすための道具だ。この PC ではツール実行前のフックで書き換え候補を返す。すべての命令が自動で短くなるとは限らない。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["元の結果","Git の変更一覧"],["処理","対象に応じて表示を整理"],["判断","必要なファイル名が残ったか比較"]]} caption="図 121　RTK は何を短くしているか" />

## 実習と読み方

同じ作業場所で下の二つを比較する。出力が半分ならクラウドの利用枠も半分になるか。

```powershell
git status
rtk git status
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>変わったのは当該出力だけ。ほかの指示、入力、推論、出力がある。重要な行が落ちた場合は必要部分を元の結果から確認する。</p>
</details>

## 設計メモに残すこと

削減率に加えて、誤読や再取得が何回発生したかを記録する。戻り作業が増えると全体の効果は小さくなる。

参考資料（2026年12月16日確認）　[RTK](https://github.com/rtk-ai/rtk)、[Codex フック](https://developers.openai.com/codex/hooks/)
