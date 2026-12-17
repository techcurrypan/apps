---
title: 'ゼロから学ぶAI開発環境 (12) 3モデルを1枚のGPUで単体起動し確かめる手順'
date: '2026-12-18'
summary: 'qwen4、flashnext、inklingの3設定を分けて取得し、単独で応答する状態までを作る。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

qwen4、flashnext、inklingを1枚のGPUで同時に走らせられるか、という問いから入る。GPUは応答の計算を共有するため、まず1つずつ起動し、重みを載けているのがどれかを切り分ける状態までを作る。

<LessonFigure items={["3モデルの取得と単体起動","待機","ファイルはディスクにある","使用","質問に必要な領域を確保","解放","次回は再読み込みが必要","モデルを解放してもファイルが残る理由"]} mode="compare" />

## 3つをまとめて動かしにくい理由

GPUの計算とメモリは複数のモデルで分け合います。3サーバーを待受している状態でも、モデルは1つだけ読み込みます。まず1つだけ読み込んで応答を確認します。実機のStrataは18d4670で、手順はその上で進めます。

## ファイル名だけでは出所を特定できない

GGUFは推論プログラムが読む重みファイルの形式です。qwen4-35b-a3b は trunk40.gguf と分割した後半、pack-qwen4 の処理品、expert-profile-40x256.bin を組み合わせています。入手元と生成方法が確認できないため、配布元がそのまま配った変換品とは書けず、出所の不明な組み合わせとして扱います。flashnext は IQ3_S の分割GGUFを両方、inkling は inkling-2-mini-sq-20 を component:strata-inkling で読み込みます。実機に用意するファイルと、それを入手した経路は別の話として分けて書きます。

## 設定を3つに分け、長さと精度を先に決める

context は一度に扱える入力と出力の合計長、KV は生成中に過去の情報を置く領域です。起動前に決めないと、足りないと後から分かります。

| 設定ファイル   | ポート | 読むもの                                      | context | KV       |
| -------------- | ------ | --------------------------------------------- | ------- | -------- |
| qwen4.json     | 8080   | trunk40＋分割後半＋pack-qwen4＋expert-profile | 32768   | fp16     |
| flashnext.json | 8081   | IQ3_S 分割GGUF 両方                           | 32768   | int8     |
| inkling.json   | 8082   | inkling-2-mini-sq-20                          | 131072  | 記載なし |

fp16は半精度、1パラメータ16ビットの表現です。int8は8ビットに詰めた状態です。

## 起動前にポートが空いているか確かめる

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8080,8081,8082 -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess
```

出力がなければ空いています。行があれば前のサーバーが残っているので、まず止めます。

## 失敗したときの確認順

空きメモリが足りないと言われたら context を下げてやり直します。次にポートの競合。設定した長さまで応答が続かないときは、取り次ぎ側の読み込み上限を確認します。

## 出典（2026年12月18日確認）

- [huggingface.co 1](https://huggingface.co/Qwen/Qwen4-35B-A3B)
- [huggingface.co 2](https://huggingface.co/Qwen/Qwen3.8-Flash-Next)
- [thinkingmachines.ai 3](https://thinkingmachines.ai/model-card/inkling-2-mini/)
