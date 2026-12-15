---
title: 'Claude Code から Codex へ (2) Windows で起動し、作業規則を移す'
date: '2026-12-31'
summary: PowerShell で Codex を起動して、共通の決まりとプロジェクト固有の決まりを分ける。Claude の会話から引き継ぐ内容も整理する。
tags: ['ai', 'codex', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

**この回が終わると**、Windows で Codex を起動し、いつものプロジェクトを開いて、どの指示が読まれたか確かめられる。

## どちらから始めても、開く場所をそろえる

<Diagram kind="join" title="同じブログを開く二つの入口" rows={[["デスクトップ版","blog を開く"],["PowerShell","blog で codex を実行"],["同じ作業フォルダ","H:/git/apps/blog"]]} caption="同じ PC の同じ作業フォルダなら、編集するファイルも同じ。両方から同じファイルを同時に直すのは避ける。" />

画面から始める場合は [OpenAI のアプリ案内](https://developers.openai.com/codex/app/)から Windows 用のアプリを入れ、ChatGPT のアカウントでログインする。開発の作業フォルダには、これまで使っていたブログのフォルダを選ぶ。

## 1. PowerShell から起動できるか調べる

以下は Windows の PowerShell に打つ。まだ Codex の中には入っていない。

```powershell
Get-Command codex -All
codex --version
```

バージョンが出たら次へ進む。コマンドが見つからない場合は [Node.js](https://nodejs.org/) の LTS 版を入れ、PowerShell を開き直す。Node.js と一緒に入る npm は、開発用のプログラムを取り寄せる道具だ。

```powershell
npm.cmd --version
npm.cmd install -g @openai/codex
codex.cmd --version
```

今回の PC にはデスクトップ版に付属する実行ファイルと、npm で入れたものがあった。片方だけ更新しても、もう片方が起動することがある。最初の `Get-Command` の結果で場所を見比べる。PowerShell が `codex.ps1` の実行を拒否した場合は、npm 版の `codex.cmd` を指定できる。

## 2. ログインしてプロジェクトへ移動する

```powershell
codex login status
```

未ログインなら `codex login` を実行して ChatGPT でのログインを選ぶ。もう一度確認し、今回の環境では `Logged in using ChatGPT` と出た。

次のパスは例だ。自分の作業フォルダに置き換える。

```powershell
Set-Location H:\git\apps\blog
Get-Location
codex
```

これ以降、入力欄に書くのは Codex への依頼だ。最初は「ファイルを変更せず、このブログで記事が置かれている場所を教えて」と頼む。別のプロジェクトの話が出たら、先にフォルダを確認しよう。

## 3. CLAUDE.md を読み直し、AGENTS.md に書く

<Diagram kind="flow" title="blog で開始したときの読み順" rows={[["ユーザー共通","~/.codex/AGENTS.md"],["リポジトリ共通","apps/AGENTS.md"],["ブログ専用","apps/blog/AGENTS.md"]]} caption="上から共通の指示を読み、下で具体化する。隣の devlearn の規則は blog の読み順に含めない。" />

`~` は自分のホームフォルダを表す。リポジトリは、Git で変更履歴を管理するひとまとまりのフォルダだ。既存の `AGENTS.md` があれば先に読み、上書きせず足りない指示を統合する。

例えばブログには、こんな内容を置いた。

```markdown
# 記事を書くとき

- 記事は src/routes/blog/ 以下の +page.md に置く。
- 初出の言葉はその場で説明する。
- 変更後に npm run index で記事一覧を更新する。
- 公開の依頼があるまで push しない。
```

`CLAUDE.md` に「Claude のサブエージェントを起動する」とあれば、まずその役が何を確かめていたかを抜き出す。名前だけ Codex に置き換えても、元の道具は動かない。特に「禁止操作を止める」仕組みは[第3回](/blog/claude-to-codex/03-tools)で別に確認する。

## 4. 会話の続きに必要なものだけ渡す

以前の会話を丸ごと貼る代わりに、次のように作業の境目を残す。

| 項目       | ブログでの例                            |
| ---------- | --------------------------------------- |
| 決めたこと | 全 5 回。先に移行前後の図を載せる       |
| 確認済み   | 既存の図は SVG。色はテーマに従う        |
| 未確認     | 携帯幅で文字が重ならないか              |
| 次の一手   | 第 1 回を開き、移行前後の矢印を確認する |

過去の履歴は元の場所に残した。必要なときだけ該当する記録を読み、鍵や個人情報は共有ファイルに転記しない。

## 5. 読み分けを試す

設定を保存したら新しいセッションで「この作業に適用される指示ファイルのパスと、記事を公開する条件を挙げて。編集はしないで」と頼む。次に隣のプロジェクトでも試す。ブログの公開手順と教材の採点規則が混ざっていなければ、この段階は終了だ。

公式資料（2026年12月15日確認）　[Codex CLI](https://developers.openai.com/codex/cli/)・[AGENTS.md の読み方](https://developers.openai.com/codex/guides/agents-md/)・[Windows での実行環境](https://developers.openai.com/codex/windows/)
