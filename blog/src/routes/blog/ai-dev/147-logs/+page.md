---
title: 'ゼロから学ぶAI開発環境 (147) ログの最後の行から一つ戻る'
date: '2026-12-16'
summary: 原因と後続の失敗を区別できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第23章　運用・保守・改善](/ai-guide#chapter-23)

**この回が終わると**、原因と後続の失敗を区別できる。

ログは処理の経過を時刻などと一緒に残した記録だ。末尾には全体の失敗だけが書かれることがある。関連する一番早い異常を見つけ、その前に成功した工程と対にすると、最初に調べる場所を決められる。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["10時00分","サーバーの待受を確認"],["10時01分","空き容量の判定で中止"],["10時02分","画面に応答失敗と表示"]]} caption="図 147　ログの最後の行から一つ戻る" />

## 考えてみよう

例の三行から、最初に画面の再インストールを勧めてよいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>先に空き容量の判定値と解放処理を照合する。画面のエラーは結果の可能性がある。複数の依頼が混ざっていれば時刻に加えて識別番号も確認する。</p>
</details>

## 仕事で使うときの注意点

調査依頼に原文を全部付けず、時刻、対象、期待値、実際の値、関連する前後の行を残す。個人情報は除く。

参考資料（2026年12月16日確認）　[Microsoft・Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)、[MDN・HTTP ステータス](https://developer.mozilla.org/ja/docs/Web/HTTP/Reference/Status)
