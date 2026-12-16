---
title: 'ゼロから学ぶAI開発環境 (129) Git と GitHub の境界'
date: '2027-05-12'
summary: 手元でできる操作と共有先が必要な操作を判別できる。
tags: ['ai', 'git']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第20章　Git・GitHub・バージョン管理](/ai-guide#chapter-20)

**この回が終わると**、手元でできる操作と共有先が必要な操作を判別できる。

Git は履歴を管理する道具で、GitHub はリポジトリの共有やレビュー、自動検査などを提供するサービスだ。ローカルのコミットは通常その PC に残る。外部へ反映するには送る対象と権限を確認して別の操作を行う。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["作業コピー","手元で原稿を編集"],["Git","変更を記録"],["GitHub","送られた記録を共有"]]} caption="図 129　Git と GitHub の境界" />

## 実習と読み方

インターネットが使えなくなった。手元に履歴がある場合、過去の変更を表示できるか。

```powershell
git remote
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>取得済みの記録は通常表示できる。ほかの人が直近に送った未取得の変更までは見えない。下の命令は共有先の登録名を調べるだけだ。</p>
</details>

## 仕事で使うときの注意点

「保存済み」「記録済み」「共有済み」「公開済み」を進捗表で区別する。

参考資料（2026年12月16日確認）　[Pro Git 日本語版](https://git-scm.com/book/ja/v2)、[GitHub Actions](https://docs.github.com/en/actions/about-github-actions/understanding-github-actions)
