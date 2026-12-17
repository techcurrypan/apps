---
title: 'ゼロから学ぶAI開発環境 (97) デスクトップと CLI で同じ場所を開く'
date: '2026-12-16'
summary: 二つの入口が同じ作業コピーを見ているか確認できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、二つの入口が同じ作業コピーを見ているか確認できる。

デスクトップではプロジェクトのフォルダを選ぶ。端末では現在地を対象へ移して codex を起動する。同じ名前のフォルダが複数ある場合には最後の名前だけで区別できない。別の作業コピーを作る機能を使っている場合もある。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["端末","現在地を表示"],["画面","選択した作業場所を照合"],["依頼","編集せずに原稿の場所を答えてもらう"]]} caption="図 97　デスクトップと CLI で同じ場所を開く" />

## 実習と読み方

下の例はこの PC 用だ。別の PC では最初の場所を置き換える。両方で blog と表示されたら同じ原稿か。

```powershell
Set-Location H:\git\apps\blog
Get-Location
codex
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>ドライブからの完全なパスを比べる。違う場所のコピーなら同名でも変更は自動では届かない。同じ場所なら同一ファイルへの同時編集を避ける。</p>
</details>

## 設計メモに残すこと

再現手順の一行目に、どのアプリをどの場所で開いたかを書く。

参考資料（2026年12月16日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)、[Codex アプリ](https://developers.openai.com/codex/app/)
