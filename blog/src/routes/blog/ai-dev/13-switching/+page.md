---
title: 'ゼロから学ぶAI開発環境 (13) 切替と解放'
date: '2026-12-18'
summary: '読み込みの前に他の窓口へ解放を依頼し、応答を成功と失敗に分けてから起動する。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-3)

三つのモデルを一枚のGPUで切り替える作業で、失敗が重みファイルの側に寄りがちなのは、前のモデルがVRAMを放さない状態が続くためだ。読み込みの前に他の窓口へ解放を依頼し、応答の本文で成功と失敗を分けてから起動する。

<LessonFigure items={["窓口が開いていることと重みが載っていることは別","解放を依頼する","読み込みの前に他の窓口へ","応答の本文で判断","成功か失敗を分けて読む","解放条件","8000は保証ではなく条件","切り替え実験は一度に二件だけで進める。"]} mode="map" />

## 窓口が開いていることと、重みが載っていることは別

この環境（Strata実機18d4670）では、三つの設定を別のPowerShellで起動します。

```powershell
python .\server.py --engine strata --config .\qwen4.json --port 8080
python .\server.py --engine strata --config .\flashnext.json --port 8081
python .\server.py --engine strata --config .\inkling.json --port 8082
```

接続先は127.0.0.1に固定します。三つとも lazy_load=true にしてあり、これは必要になるまで重みを載せない設定です。したがって起動直後は、どの番号も待受けているのに重みは載っていません。待受と常駐を混同すると、切り替え実験の前提そのものが崩れます。

| 設定           | 番号 | 中身                                                          | コンテキスト     |
| -------------- | ---- | ------------------------------------------------------------- | ---------------- |
| qwen4.json     | 8080 | trunk40.gguf＋分割後半、pack-qwen4、expert-profile-40x256.bin | 32768（KV fp16） |
| flashnext.json | 8081 | iq3_s の分割GGUF両方                                          | 32768（KV int8） |
| inkling.json   | 8082 | inkling-2-mini-sq-20、component: strata-inkling               | 131072           |

三つの入手元と生成法は未確認なので、ここでは品質の比べ方はせず、切り替えの挙動だけを見ます。

## 解放の成否は応答の本文で決める

release.py は自作のスクリプトで、サーバー側は標準の /unload を使います。Inkling の設定では before_load で Python に release.py と自分の番号8082を渡し、8082へ依頼して初めてbefore_loadが動き、スクリプトは8080から8082のうち自分以外へ順に POST /unload?wait=1 を送ります。自分自身を除外するのは、読み込みの足場を自分で抜かないためです。

判定は三段です。接続拒否ならその窓口は停止中として次へ戻ります。未ロードは接続拒否とは別です。HTTP 200でも本文の status が unloaded か not loaded でなければ失敗です。125秒で応答がなければ失敗です。before_load_strict=true なので、事前処理が失敗したまま読み込みには進みません。読み込み側の猶予265秒と解放要求ごとの125秒は、別の時間として扱ってください。

## min_free_vram_mib=8000 は保証ではなく条件

min_free_vram_mib は読み込み前に求める空き容量の下限で、8000 MiB はこのPCでの設定値です。三つに同じ値を入れていますが、必要量は同じではありません。KV が fp16 の qwen4 と int8 の flashnext は、同じ32768でもキャッシュの持ち方が違います。131072 の inkling はさらに長く積み上がります。

だから「8000を満たしたから最後まで動く」とは読めません。開始できなかったとき、先に下限を小さくするのは順番が逆です。まず解放の応答、ほかのアプリの使用量、入力の長さを三つ並べて記録し、どの項目が動いたかを切り分けます。

## 出典（2026年12月18日確認）

- [docs.nvidia.com 1](https://docs.nvidia.com/deploy/nvidia-smi/index.html)
- [github.com 2](https://github.com/saatvik-viniak/Strata)
