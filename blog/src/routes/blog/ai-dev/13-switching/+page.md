---
title: 'ゼロから学ぶAI開発環境 (13) 三つのサーバーを待たせ、GPUを一つずつ使う'
date: '2026-12-18'
summary: '待受、初回読み込み、解放を分けて追い、モデルを変えるときに待ち時間が生じる理由を確かめます。'
tags: ['ai', 'llm']
---

<script>
import Plate13 from '#lib/ai-guide/Plate13.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

## 起動しただけではVRAMは解放されない

GPUで動くAIモデルは、VRAMというGPU専用の作業メモリに載せて初めて応答できます。VRAMは限られるため、三つのサーバーが同時にモデルを載せるとすぐ埋まります。lazy_load=trueのような設定では、最初の要求までモデルをVRAMに載せないことがあります。ただし他のアプリがGPUを使うと、空きは減ります。

## 窓口が開いていることと、重みが載っていることは別

この環境（Strata実機18d4670）では、三つの設定を別のPowerShellで起動します。

```powershell
python .\server.py --engine strata --config .\qwen4.json --port 8080
python .\server.py --engine strata --config .\flashnext.json --port 8081
python .\server.py --engine strata --config .\inkling.json --port 8082
```

<Plate13 />

| 設定           | 番号 | 中身                                                          | コンテキスト     |
| -------------- | ---- | ------------------------------------------------------------- | ---------------- |
| qwen4.json     | 8080 | trunk40.gguf＋分割後半、pack-qwen4、expert-profile-40x256.bin | 32768（KV fp16） |
| flashnext.json | 8081 | iq3_s の分割GGUF両方                                          | 32768（KV int8） |
| inkling.json   | 8082 | inkling-2-mini-sq-20、component: strata-inkling               | 131072           |

三つの入手元と生成法は未確認なので、ここでは品質の比べ方はせず、切り替えの挙動だけを見ます。

## 解放の成否は応答の本文で決める

release.py は自作のスクリプトで、サーバー側は標準の /unload を使います。Inkling の設定では before_load で読み込み直前に Python に release.py と自分の番号8082を渡し、8082へ依頼して初めてbefore_loadが実行される、スクリプトは8080から8082のうち自分以外へ順に POST /unload?wait=1 を送ります。自分自身を除外するのは、読み込み処理の前提を自分で抜かないためです。

判定は三段です。接続拒否ならその窓口は停止中として次へ戻ります。未ロードは接続拒否とは別です。HTTP 200でも本文の status が unloaded か not loaded でなければ失敗です。125秒で応答がなければ失敗です。before_load_strict=true なので、事前処理が失敗したまま読み込みには進みません。読み込み側の猶予265秒と解放要求ごとの125秒は、別の待ち時間として扱ってください。

## min_free_vram_mib=8000 は保証ではなく条件

min_free_vram_mib は読み込み前に求める空き容量の下限で、8000 MiB はこのPCでの設定値です。三つに同じ値を入れていますが、必要量は同じではありません。KV が fp16 の qwen4 と int8 の flashnext は、同じ32768でもキャッシュの持ち方が違います。131072 の inkling はさらに大きく消費します。

だから「8000を満たしたから最後まで動く」とは読めません。開始できなかったとき、先に下限を小さくするのは順番が逆です。まず解放の応答、ほかのアプリの使用量、入力の長さを三つ並べて記録し、どの項目が動いたかを切り分けます。

## 出典（2026年12月18日確認）

- [docs.nvidia.com 1](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
- [github.com 2](https://github.com/saatvik-viniak/Strata)
