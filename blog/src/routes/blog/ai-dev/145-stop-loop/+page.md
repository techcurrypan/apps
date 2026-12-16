---
title: 'ゼロから学ぶAI開発環境 (145) 失敗した一周を再開する条件'
date: '2027-05-28'
summary: 未完了・判断待ち・失敗を区別できる。
tags: ['ai', 'development']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第6部・第22章　devlearn と AI 自動開発](/ai-guide#chapter-22)

**この回が終わると**、未完了・判断待ち・失敗を区別できる。

自動処理が止まったら直前の表示と実行記録を保存する。ALLDONE は完了、DECISIONNEEDED は判断待ちを伝えるためにこの実装が使う終了語だ。CI_PENDING は配信確認の完了を待つ扱い。処理の終了コードも一緒に照合する。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["停止","最後の記録を残す"],["確認","変更済みの場所と失敗工程を調べる"],["再開判断","未完了の手順だけを特定"]]} caption="図 145　失敗した一周を再開する条件" />

## 同僚からの質問

ファイルを編集した直後に通信が途切れた。同じ依頼を最初から繰り返してよいか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>手元の差分、記録済みの変更、共有先の状態を確認する。前半が終わっている場合、同じ操作を重ねると変更が重複する。</p>
</details>

## 設計メモに残すこと

再開条件が決められないときは判断待ちにする。ループの中からさらに同じループを起動しない。

参考資料（2026年12月16日確認）　[Codex の非対話実行](https://developers.openai.com/codex/noninteractive/)、[GitHub Actions](https://docs.github.com/en/actions/about-github-actions/understanding-github-actions)
