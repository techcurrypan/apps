---
title: 'ゼロから学ぶAI開発環境 (40) Python と pip の向き先を確かめる'
date: '2027-02-12'
summary: 導入した部品が見つからない原因を切り分けられる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第6章　プログラムの実行環境](/ai-guide#chapter-6)

**この回が終わると**、導入した部品が見つからない原因を切り分けられる。

ライブラリはほかのプログラムから呼べる処理の集まりだ。配布用にまとめたパッケージを入れる道具の一つが pip。PC に Python が複数あると、ある環境へ追加したものが別の環境から見えない場合がある。

## 処理の道筋を読む

<Diagram kind="flow" rows={[["実行元","python の場所を表示"],["同じ実行元で pip を確認","マイナス m でモジュールを指定"],["照合","表示された環境の場所を比較"]]} caption="図 40　Python と pip の向き先を確かめる" />

## 実習と読み方

二つの表示から実行元とライブラリの配置先を探す。python -m pip とする理由は何か。

```powershell
python -c "import sys; print(sys.executable)"
python -m pip --version
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>選んだ Python に pip をモジュールとして実行させるため。-c は引用符内の短いプログラムを実行し、sys.executable が今使う Python の場所を返す。</p>
</details>

## 設計メモに残すこと

不足のたびに PC 全体へ追加する前に、対象プロジェクトの実行環境を確かめる。

参考資料（2026年12月16日確認）　[Python の仮想環境](https://docs.python.org/ja/3/tutorial/venv.html)、[Python チュートリアル](https://docs.python.org/ja/3/tutorial/)
