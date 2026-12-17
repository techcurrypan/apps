---
title: 'ゼロから学ぶAI開発環境 (15) ChatGPTとCodex CLIの使い分けと起動場所の確認'
date: '2026-12-18'
summary: '原稿の案を直すのかファイルそのものを動かすのかで分け、起動場所を確かめてから始める。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

ChatGPTに原稿を頼めば直るはずなのに、Codex CLIで開いたのに別のフォルダのコピーが書き換わることがある。直したいのが文章の案かファイルそのものかで分け、ファイルを動かすときは起動場所を確かめてから始める。

<LessonFigure items={["完了は差分で判断する","案の修正","ChatGPTで文章を直す","実ファイル","起動場所を確かめて始める","推論の強さ","変更の重さに合わせる","差分を見てから完了と判断する。"]} mode="compare" />

## 案の修正はChatGPT、実ファイルならCodex CLI

ChatGPTは会話画面で答えを返す工具です。Codex CLIは端末から対話して、指定したフォルダのファイルを読み、変更を提案したり適用したりする道具です。CLIとは、画面ではなく文字の命令で操作する形式を指します。

| 比較         | ChatGPTの画面    | Codex CLI          |
| ------------ | ---------------- | ------------------ |
| 対象         | 貼り付けた文章   | 起動したフォルダ   |
| 確認するもの | 返答の文章       | 差分と実際の表示   |
| 向く作業     | 見出しの言い換え | 複数ファイルの修正 |

## 起動場所を確かめてから始める

同名のフォルダが複数あると、名前だけでは区別できません。PowerShellでは、自分の作業フォルダに読み替えて次のようにします。

```powershell
Set-Location -LiteralPath "C:\work\blog"
Get-Location
codex --version
```

Get-Location が意図と違う場所を返したら、そのフォルダで開き直します。Codex CLI の例では、この手順で対象を確認してから起動しています。

## ログインできても契約は分けて確認する

codex login status は、ChatGPTアカウントでログインしているかを示す命令です。利用契約や上限は別の画面で確かめるため、この表示だけで追加費用がないとは言えません。この環境はChatGPTログインを使い、契約は別扱いとし、料金は契約ごとに違うので固定しません。

## 推論の強さは変更の重さに合わせる

モデルは gpt-6.3-astra、推論の強さは medium にしました。推論の強さはモデルが考える労力を調整する設定で、medium は中間の段階です。一字の訂正に強い設定を使っても確認の手間は減りません。逆に、複数の仕組みに関わる変更を弱い設定でやると手戻りが増えます。選べる組み合わせは環境ごとに違うので、起動時に表示される一覧で確かめます。

## 完了は差分で判断する

「更新しました」の返答だけでは、別のコピーを直した可能性を除けません。差分とは変更前と変更後の違いを示す表示で、標準の機能として使えます。

```powershell
git status --short
git diff --stat
```

変更されたファイルと変更量を一覧で読み、意図しないものが並んだら勝手に戻さず原因を特定します。新規ファイルは通常の差分に出ないことがあるので、一覧側で確かめます。毎回同じ条件を伝える指示文は自作の工夫であり、履歴の再開や差分表示は標準の機能です。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/cli/)
- [developers.openai.com 2](https://developers.openai.com/codex/auth/)
- [developers.openai.com 3](https://developers.openai.com/codex/config-reference/)
