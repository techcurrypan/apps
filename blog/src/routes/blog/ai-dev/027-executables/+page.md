---
title: 'ゼロから学ぶAI開発環境 (27) exe・dll・msi は誰が使うのか'
date: '2026-12-16'
summary: 起動するものと読み込まれるものを仕分けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第4章　ファイル・フォルダ・拡張子](/ai-guide#chapter-4)

**この回が終わると**、起動するものと読み込まれるものを仕分けられる。

.exe は Windows の実行ファイルによく使われる拡張子。.dll は Dynamic Link Library といい、共通の処理をほかのプログラムから利用できる形で収める。.msi は Windows Installer が導入内容を読み取るパッケージ。三つを同じように起動するものだと思うと、導入後に迷う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["導入する","インストーラーが必要な物を配置"],["起動する","実行ファイルから処理が始まる"],["機能を呼ぶ","必要に応じライブラリを読み込む"]]} caption="図 27　exe・dll・msi は誰が使うのか" />

## 考えてみよう

起動時に DLL が見つからないと表示された。別の PC から同名ファイルを持ってくればよいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>同名でも版や対応する CPU の種類が違う場合がある。まずアプリの版、導入元、必要な実行環境の説明を照合する。</p>
</details>

## 仕事で使うときの注意点

配布台帳は起動ファイル名だけでなく、導入用パッケージ、依存する実行環境、更新元まで残す。ポータブル版などインストーラーを使わない製品もある。

参考資料（2026年12月16日確認）　[Microsoft・Windows コマンド](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/windows-commands)、[Microsoft・ファイルとパス](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file)
