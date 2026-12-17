---
title: 'ゼロから学ぶAI開発環境 (84) CUDA はどこで使われるのか'
date: '2026-12-16'
summary: GPU の認識と GPU 計算の成功を分けて確かめられる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第13章　Strata とローカル LLM](/ai-guide#chapter-13)

**この回が終わると**、GPU の認識と GPU 計算の成功を分けて確かめられる。

CUDA は NVIDIA の GPU を汎用計算に使うためのプラットフォーム。CPU 側で準備した仕事のうち GPU で実行する計算部分をカーネルと呼ぶ。実行に必要な構成と、ソースから作り直すための開発ツールは別に確認する。

## 図で追う三つの段階

<Diagram kind="flow" rows={[["CPU 側","データと計算手順を準備"],["GPU 側","カーネルを実行"],["CPU 側","結果を利用して次の処理へ"]]} caption="図 84　CUDA はどこで使われるのか" />

## 実習と読み方

nvidia-smi が表示できた。これで CUDA の開発用コンパイラも導入済みだと判断できるか。

```powershell
nvidia-smi
Get-Command nvcc -ErrorAction SilentlyContinue
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>ドライバーから機器情報を読めることは確認できる。コンパイラ nvcc は別に調べる。表示される CUDA の版と手元の開発環境の版が一致するとは限らない。</p>
</details>

## 仕事で使うときの注意点

既製の実行ファイルを使う人と、自分でビルドする人の導入手順を分ける。

参考資料（2026年12月16日確認）　[NVIDIA・CUDA プログラミングの基礎](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)、[NVIDIA System Management Interface](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
