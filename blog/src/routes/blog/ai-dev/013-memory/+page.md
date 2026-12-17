---
title: 'ゼロから学ぶAI開発環境 (13) SSD・RAM・VRAM のどこに置くのか'
date: '2026-12-16'
summary: 保存できるモデルが読み込めない理由を説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第2章　コンピューターの内部構造](/ai-guide#chapter-2)

**この回が終わると**、保存できるモデルが読み込めない理由を説明できる。

SSD（Solid State Drive）は電源を切っても残る記憶装置。RAM（Random Access Memory）は主に CPU が使う作業場所。ここでいう VRAM（Video RAM）は独立した GPU のためのメモリだ。ファイルを置くだけなら SSD の空きが要る。使うときは必要な部分を作業場所へ移し、途中の計算にも領域を使う。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["SSD","モデルのファイルを保存"],["RAM","読み込みや CPU 側の処理に使う"],["VRAM","GPU が使う部分と計算途中の値を置く"]]} caption="図 13　SSD・RAM・VRAM のどこに置くのか" />

## 同僚からの質問

SSD の空きが 500 GB、VRAM の空きが 7,000 MiB。開始条件が 8,000 MiB なら、不要な動画を削除すると条件を満たすか。

<details>
<summary>答えと判断の根拠を読む</summary>
<p>増えるのは SSD の空きだ。必要なのは VRAM の 1,000 MiB。別のモデルが使用中なら終了を待つ。実装によってはモデルを RAM と VRAM に分けて使えるが、速度も変わる。</p>
</details>

## 設計メモに残すこと

問い合わせ票では「メモリ不足」を一欄にまとめず、保存先、主記憶、GPU の使用量を分ける。増設対象を誤ると費用だけが増える。

参考資料（2026年12月16日確認）　[Node.js・OS の情報](https://nodejs.org/api/os.html)、[NVIDIA・CUDA プログラミングの基礎](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)
