---
title: 'ゼロから学ぶAI開発環境 (98) ログインと追加費用を別々に確かめる'
date: '2027-04-11'
summary: 認証方法だけで請求額を断定できない理由を説明できる。
tags: ['ai', 'codex']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第5部・第15章　ChatGPT と Codex](/ai-guide#chapter-15)

**この回が終わると**、認証方法だけで請求額を断定できない理由を説明できる。

認証は利用者や利用方法を確認する手続き。課金は契約や実際の利用に応じた支払いの仕組みだ。ChatGPT でのログインと API キーを使う利用では、確認する契約や使用量の画面が異なる。外部の拡張にも別契約があり得る。

## 順番に確かめること

<Diagram kind="flow" rows={[["認証","現在のログイン方式を調べる"],["契約","利用枠と残高を確認"],["購入設定","追加購入の扱いを確認"]]} caption="図 98　ログインと追加費用を別々に確かめる" />

## 実習と読み方

下の命令で ChatGPT を使っていると確認できた。これだけで月額以外に何も払わないと言えるか。

```powershell
codex login status
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>自動購入の状態、追加クレジット、ほかの API やサービスの請求まで確認する必要がある。この環境では有料 API への切替や追加購入を行わない。</p>
</details>

## 人に説明するときの要点

契約や利用上限は変わる。提案書には確認日と契約名、上限に達したときに止める担当を記入する。

参考資料（2026年12月16日確認）　[Codex 認証](https://developers.openai.com/codex/auth/)、[OpenAI・利用枠](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-usage-limits)
