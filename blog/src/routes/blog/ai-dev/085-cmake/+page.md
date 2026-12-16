---
title: 'ゼロから学ぶAI開発環境 (85) ビルドの設定が違うと何が変わるか'
date: '2027-03-29'
summary: 同じソースから作った二つの exe を区別できる。
tags: ['ai', 'llm']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第4部・第13章　Strata とローカル LLM](/ai-guide#chapter-13)

**この回が終わると**、同じソースから作った二つの exe を区別できる。

CMake は原稿の場所や使える道具、作りたい機能を調べてビルドの準備をする。Ninja は準備された手順に従って必要な処理を進める道具だ。この PC では Qwen4 用のビルド先とほかの導入先を区別している。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["原稿の場所","engine"],["設定ごとの作業場所","build-q4lite"],["生成した実行ファイル","strata.exe"]]} caption="図 85　ビルドの設定が違うと何が変わるか" />

## 実習と読み方

下の例は準備済みのフォルダ向けだ。--target と --parallel 8 は何を指定するか。

```text
cmake --build build-q4lite --target strata --parallel 8
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>前者は作る対象、後者は並行させるビルド作業数の上限。推論時のスレッド数やロードするモデルの数ではない。初回の構成が済んでいない場所では使えない。</p>
</details>

## 設計メモに残すこと

同名の exe が複数ある場合は、絶対パス、ビルド時の設定、対応するモデルを一組で記録する。

参考資料（2026年12月16日確認）　[CMake チュートリアル](https://cmake.org/cmake/help/latest/guide/tutorial/index.html)、[Strata の実装](https://github.com/saatvik-viniak/Strata)
