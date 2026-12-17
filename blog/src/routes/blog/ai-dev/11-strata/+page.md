---
title: 'ゼロから学ぶAI開発環境 (11) Strata導入前にCUDA Toolkitが要る場合'
date: '2026-12-18'
summary: '公式配布の実行ファイルならCUDA Toolkitなしで進め、ソースからビルドする場合だけ先に用意する。確認コマンドの役割も分けて押さえる。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

Strataの導入を始めると、先にCUDA Toolkitをいれる必要があるのかで手が止まりやすい。GPUのドライバーと、nvccを置く開発用道具は別の物で、通る経路によって揃える物が決まる。次の二節から経路ごとに確認する。

<LessonFigure items={["どちらの経路かによって要る物が変わる","公式配布の実行ファイル","CUDA Toolkitは不要","ソースからビルド","CUDA Toolkitが要る","nvidia-smi","nvccと確認している物が違う","経路を決めてから揃える物を絞る。"]} mode="steps" />

## 公式配布とソースビルドは別の経路として選ぶ

公式配布はコンパイル済みの実行ファイルが渡る経路です。GPUのドライバーが入っていれば動かしやすく、CUDAのコンパイラは要りません。GPUが見えているか、モデルを読み込めるかという土台の確認に集中できます。

ソースから作る経路は、実機のソース 18d4670 のように版を固定して使います。同じ入力でも出来上がる実行ファイルは作り直すたびに変わることがあり、版を固定すると「どの出来物で試したか」を後から説明できます。中身を変えたい人向けで、最初は不要です。

## nvidia-smiとnvccで確認している物は違う

```powershell
nvidia-smi
Get-Command nvcc -ErrorAction SilentlyContinue
```

nvidia-smiはドライバー経由でGPUの名称、載っているメモリ、ドライバーの版、そしてそのドライバーが動かせるCUDAの上限を表示します。ここでのCUDAの数字は上限であって、PCに入っているToolkitの版ではありません。この取り違えが「入れたのに古い」という誤解の元です。

nvccはCUDAのソースをGPU向けの機械語に直すコンパイラで、ビルドする経路でしか使いません。見つからない場合は、Toolkitが未導入かPATHが通っていないかのどちらかです。Visual Studioの開発者プロンプトでは通ることが多く、通常のPowerShellでは通らないことがあります。

## ソースをビルドする経路で先に揃える三つ

MSVC（Visual StudioのC++コンパイラ）、CMake（ビルドの手順を組み立てる道具）、CUDA Toolkit 13.5（nvccと付随するライブラリ）です。nvccの版とドライバーの上限を見比べます。

```powershell
nvcc --version
cmake --version
```

nvccが13.5でもnvidia-smiの上限がそれより古いなら、原因はドライバーの古さです。Toolkitを古い版に落としても解消しません。

生成先は既存のフォルダを避けて新しい名前にします。既存のビルド結果を上書きすると、比較していた出来物を失います。

```powershell
cmake -S . -B build-18d4670
cmake --build build-18d4670 --config Release
```

--config Releaseは出来上がりの種類を指定します。生成先がVisual Studio方式のときに効く引数で、Ninja方式なら構成の段階で種類を渡します。既存のビルドフォルダが残っていると設定の段階で止まるので、その場合は別の名前を付けて分けます。

## どちらの経路かによって要る物が変わる

| 項目             | 公式配布           | ソースビルド（18d4670）                    |
| ---------------- | ------------------ | ------------------------------------------ |
| 必要な物         | ドライバー         | MSVC、CMake、CUDA Toolkit 13.5、ドライバー |
| nvcc             | 不要               | 必要                                       |
| 実行ファイルの版 | 配布された版を使う | 自分で固定できる                           |
| 向く人           | まず動かす人       | 中身を変えたい人                           |

出来た実行ファイルは、対応するモデルと一組で記録します。同じ名前のexeが何箇所にもあると、どちらを起動したのかを後から確かめられなくなり、前回のAPI疎通と同じ入力を投げ直して比べられなくなります。

## 出典（2026年12月18日確認）

- [github.com 1](https://github.com/saatvik-viniak/Strata)
- [cmake.org 2](https://cmake.org/cmake/help/latest/guide/tutorial/index.html)
- [docs.nvidia.com 3](https://docs.nvidia.com/cuda/cuda-installation-guide-microsoft-windows/)
