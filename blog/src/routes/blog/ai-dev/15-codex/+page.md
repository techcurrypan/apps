---
title: 'ゼロから学ぶAI開発環境 (15) ChatGPTの返事とCodexの編集を見分ける'
date: '2026-12-18'
summary: 'チャットに提案が出ただけなのか、手元の原稿まで変わったのかを確認します。'
tags: ['ai', 'llm']
---

<script>
import Plate15 from '#lib/ai-guide/Plate15.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

## 案の修正はChatGPT、実ファイルならCodex CLI

ChatGPTは会話画面で答えを返すツールです。Codex CLIは端末から対話して、指定したフォルダのファイルを読み、変更を提案したり適用したりする道具です。CLIとは、画面ではなく文字のコマンドで操作する形式を指します。

| 比較         | ChatGPTの画面    | Codex CLI          |
| ------------ | ---------------- | ------------------ |
| 対象         | 貼り付けた文章   | 起動したフォルダ   |
| 確認するもの | 返答の文章       | 差分と実際の表示   |
| 向く作業     | 見出しの言い換え | 複数ファイルの修正 |

## ログインできても契約は分けて確認する

codex login status は、ChatGPTアカウントでログインしているかを示すコマンドです。利用契約や上限は別の画面で確かめるため、この表示だけで追加費用がないとは言えません。この環境はChatGPTログインを使い、契約は別扱いとし、料金は契約ごとに違うので断定しません。

## 推論の強さは変更の重さに合わせる

モデルは gpt-6.3-astra、推論の強さは medium にしました。推論の強さはモデルが考える労力を調整する設定で、medium は中間の段階です。一字の訂正に強い設定を使っても確認の手間は減りません。逆に、複数の仕組みに関わる変更を弱い設定でやると手戻りが増えます。選べる組み合わせは環境ごとに違うので、起動時に表示される一覧で確かめます。

## 実機 0.177.4 で変更前を固定する

`codex --version`で0.177.4と表示される環境を想定します。`codex`が unrecognized になる場合は、インストール先がPATH、つまり実行ファイルの場所をOSに教える一覧に入っていない状態です。既存のファイルを傷つけないよう、新しいフォルダだけを使います。

```powershell
mkdir stock-note
cd stock-note
git init
```

gitはファイルの変更を記録する仕組みで、`git init`は記録を始める合図です。`notice.md`と名付けた架空の入荷案内を書き、保存します。

```
入荷案内
ネジ M4 10mm 2025-11-04 入荷 300本
段ボール 中 2025-11-05 入荷 50枚
以上
```

```powershell
git add notice.md
git commit -m "元原稿"
```

commitは現在の状態に名前を付けて固定することです。先に作っておくと、後から元原稿へ正確に戻せます。

## ChatGPTの返事は画面に止まる

同じ指示をブラウザのChatGPTに出すと、表形式の文章が画面に並びます。手作業でコピーして貼り付けない限り、notice.mdの中身は変わりません。`git status`は作業ツリー、いま開いているファイル群の状態を報告するコマンドで、この時点では`nothing to commit, working tree clean`と返ります。変更が一件も行われていない、という宣言です。

<Plate15 />

## Codexの編集はgitが検出する

PowerShellからCodex CLIを呼びます。

```powershell
codex -m gpt-6.3-astra -c model_reasoning_effort=medium "notice.md を入荷日が古い順の表に直してください。品名・日付・数量の意味は変えないでください"
```

`model_reasoning_effort`はモデルが考える深さの段階で、low・medium・highから選べます。mediumは中間で、速さと丁寧さの間に取った設定です。実行前に変更内容を示して承認を求める設定にしておくと、意図しない書き換えを止められます。

終えたら`git status`と`git diff`を見ます。statusは`modified: notice.md`を挙げ、diffは行頭の`-`が消えた行、`+`が増えた行として差を並べます。今回の指示なら、次のような差になるはずです。

```diff
-ネジ M4 10mm 2025-11-04 入荷 300本
-段ボール 中 2025-11-05 入荷 50枚
+| 入荷日 | 品名 | 数量 |
+| --- | --- | --- |
+| 2025-11-04 | ネジ M4 10mm | 300本 |
+| 2025-11-05 | 段ボール 中 | 50枚 |
```

Gitではgit diffで変更内容を確認でき、コミットすると履歴として記録されます。変更前に戻したい場合は、git statusで対象を確認し、コミットや復元の範囲を理解してから操作すると安全です。

## 出典（2026年12月18日確認）

- [developers.openai.com 1](https://developers.openai.com/codex/cli/)
- [developers.openai.com 2](https://developers.openai.com/codex/auth/)
- [developers.openai.com 3](https://developers.openai.com/codex/config-reference/)
