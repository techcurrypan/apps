---
title: 'Claude Code から Codex へ (2) WindowsでCodexを起動し、作業ルールの読み込みを確かめる'
date: '2026-12-15'
summary: PowerShellからの起動、ログイン、AGENTS.mdの置き場所を、ブログを例に確かめます。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

エクスプローラーでプロジェクトのフォルダーを開いているのに、Codex がルールファイルを読まない。フォルダーを間違えていないはずなのに、そうなることがあります。疑うのはフォルダーではなく、ターミナル（コマンドを打ち込む画面）が開かれている場所です。

## PowerShell を開いて codex が入るか確かめる

スタートメニューから「PowerShell」と入力して開きます。PowerShell は Windows に標準で搭載されている、文字で操作するシェルです。

```powershell
Get-Command codex -All
codex --version
```

Get-Command はコマンドがどこにあるかを調べるもので、`-All` は同名のものをすべて出します。パスが表示されればインストールされています。何も表示されない場合は次へ進みます。

## 入っていないときだけ Node.js LTS を入れる

Node.js は JavaScript をターミナルでも動かせるようにするソフトウェアで、LTS は長期サポート版という意味です。公式サイトから LTS 版を落として実行します。

インストール後は PowerShell を一度閉じて開き直します。開き直さない場合、新しいコマンドの在処を記録した設定（PATH）が反映されず、見つからないままになります。

```powershell
npm.cmd install -g @openai/codex
codex.cmd --version
```

npm.cmd は Node.js に含まれるコマンドで、`-g` は現在の npm のグローバル保存先に入れる意味です。

## ログイン状態を確認する

```powershell
codex login status
```

未ログインなら `codex login` を実行し、開く画面で ChatGPT のアカウントで進みます。

## 起動コマンドと入力欄は別の場所

PowerShell の上で `codex` と入力します。Codex が起動した後は、その下にある入力欄に指示を打ちます。起動後の入力欄に `codex` と打っても、作業の開始にはなりません。

## 目的のフォルダーで起動する

エクスプローラーで目的のフォルダーを開き、アドレスバーに `powershell` と入力して Enter を押します。そのフォルダーを現在のディレクトリとして PowerShell が開きます。

```powershell
Get-Location
git status --short
codex
```

Get-Location は今いるフォルダーを表示します。git status --short は Git（ファイルの変更を管理する道具）で変更の有無を短く表示するコマンドです。ここが目的のフォルダーなら、Codex も同じフォルダーを基準にします。

## CLI とアプリを混同しない

画面から始める場合は [OpenAI のアプリ案内](https://developers.openai.com/codex/app/)から Windows 用のアプリを入れ、ChatGPT のアカウントでログインする。開発の作業フォルダには、これまで使っていたブログのフォルダを選ぶ。

codex はターミナルで動く CLI（文字の画面で使うプログラム）です。ブラウザやデスクトップのアプリと混同すると、動作が変わります。今回は CLI で進めます。権限は求められたときだけ、その範囲で許可します。管理者として実行する必要はありません。

## CLAUDE.md を読み直し、AGENTS.md に書く

`~` は自分のホームフォルダを表す。リポジトリは、Git で変更履歴を管理するひとまとまりのフォルダだ。既存の `AGENTS.md` があれば先に読み、上書きせず足りない指示を統合する。

<Diagram kind="flow" title="blog で開始したときの読み順" rows={[["ユーザー共通","~/.codex/AGENTS.md"],["リポジトリ共通","apps/AGENTS.md"],["ブログ専用","apps/blog/AGENTS.md"]]} caption="上から共通の指示を読み、下で具体化する。隣の devlearn の規則は blog の読み順に含めない。" />

ただし、親フォルダーで起動しただけでは子の指示は自動で全部読み込まれません。この環境では親の指示にも、ブログ作業の前に子の指示と編集基準を読むよう書いています。

例えばブログには、こんな内容を置いた。

```markdown
# 記事を書くとき

- 記事は src/routes/blog/ 以下の +page.md に置く。
- 初出の言葉はその場で説明する。
- 変更後に npm run index で記事一覧を更新する。
- 公開の依頼があるまで push しない。
```

`CLAUDE.md` に「Claude のサブエージェントを起動する」とあれば、まずその役が何を確かめていたかを抜き出す。名前だけ Codex に置き換えても、元の道具は動かない。特に「禁止操作を止める」仕組みは[第3回](/blog/claude-to-codex/03-tools)で別に確認する。

## 読み分けを試す

設定を保存したら新しいセッションで「この作業に適用される指示ファイルのパスと、記事を公開する条件を挙げて。編集はしないで」と頼む。次に隣のプロジェクトでも試す。ブログの公開手順と教材の採点規則が混ざっていなければ、この段階は終了だ。

公式資料（2026年12月18日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)、[Node.js](https://nodejs.org/)、[AGENTS.md](https://developers.openai.com/codex/guides/agents-md/)、[Windows](https://developers.openai.com/codex/windows/)、[認証](https://developers.openai.com/codex/auth/)
