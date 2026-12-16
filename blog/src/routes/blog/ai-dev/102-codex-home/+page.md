---
title: 'ゼロから学ぶAI開発環境 (102) 二つの .codex を読み分ける'
date: '2027-04-15'
summary: ユーザー設定とリポジトリ設定を分類できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第16章　設定ファイルと指示ファイル](/ai-guide#chapter-16)

**この回が終わると**、ユーザー設定とリポジトリ設定を分類できる。

この環境にはホーム側の .codex と H:\git\apps\.codex がある。利用者の共通設定と特定のリポジトリの設定が混在しやすい。Windows のホームを表す $HOME と Codex の設定場所は、専用の環境変数で変更された場合には一致しない。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["利用者","複数の作業に共通する設定"],["リポジトリ","モデルや役割の方針"],["作業単位","ブログと教材の個別規則"]]} caption="図 102　二つの .codex を読み分ける" />

## 実習と読み方

設定ファイルが二つある。どちらかを消して一つにすべきか。

```powershell
Test-Path "$HOME\.codex\config.toml"
Test-Path H:\git\apps\.codex\config.toml
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>適用範囲を確認する。共通設定を消すとほかの作業に影響し、プロジェクト用設定を一律に使うと別の作業へ混ざる。信頼状態によって読まれない設定もある。</p>
</details>

## 仕事で使うときの注意点

共有する設定に個人の認証情報やユーザー固有の場所を書かない。下の確認は存在だけを調べ、設定の中身は出さない。

参考資料（2026年12月16日確認）　[Codex 設定項目](https://developers.openai.com/codex/config-reference/)、[AGENTS.md の読み順](https://developers.openai.com/codex/guides/agents-md/)
