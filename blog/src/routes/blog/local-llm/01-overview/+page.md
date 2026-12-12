---
title: 'ローカルLLMを作る (1) 全体像'
date: '2026-12-13'
summary: 自分のPCの中でAIを動かし、Claude Code の下請けにする。何ができるようになるか、誰が何をするか、どういう順で作るか。連載の地図。
tags: ['ai', 'llm']
---

自分のPCの中で AI を動かし、Claude Code の下請けにした。その記録を、知識がなくても再現できる形で残す。この連載を上から順にたどれば、同じものができる。

**この回が終わると**、何を作るのか、誰が何をするのか、どういう順で作るのかが分かる。手は動かさない。

## そもそも何をしたいのか

Claude Code は、文字で頼むとプログラムを書いたり、ファイルを読んで調べたりしてくれる道具だ。Claude という AI が、ネットの向こうで考えている。

便利だが、Claude を使うと**利用量**がかかる。利用量は、Claude が読んだ文字と書いた文字の量で数える。長いファイルを何本も読ませると、それだけで利用量がふくらむ。

そこで、**重いが判断の軽い作業**を、自分のPCの中で動く AI に任せる。たとえば「この 3000 行のログを要約して」という作業だ。

- PCの中の AI がログを全部読み、要約だけを作る。
- Claude が読むのは、その短い要約だけになる。
- 何を任せるか、要約が正しいか、最後にどうするかは、Claude が決める。

自分のPCで動かす AI は、何度使っても料金がかからない。データも外に出ない。

## 言葉を 3 つだけ先に

細かい用語は第 2〜5 回でまとめて説明する。この回を読むのに要るのは、次の 3 つだけだ。

| 言葉 | 意味 |
|---|---|
| LLM（エル・エル・エム） | 文章を読んだり書いたりする AI のこと。「大規模言語モデル」の略。Claude も ChatGPT も LLM だ |
| ローカルLLM | ネットの向こうではなく、**自分のPCの中**で動かす LLM |
| モデル | AI の「頭脳」にあたるファイル。中身は、学習で決まった大量の数字だ |

## 作るもの

- PCの中で、2 つのモデルが動く。
  - **Qwen4（クウェン・フォー）**：普段の下作業用。要約、言い換え、翻訳、短い下書きを任せる。
  - **Qwen3.8-Flash-Next（フラッシュ・ネクスト）**：コード用。量の多いコードの下書きや、念入りなレビューを任せる。
- Claude Code から、この 2 つに作業を頼める。どちらに頼むかは Claude が決める。
- ブラウザの画面（Open WebUI）からも、2 つを切り替えて直接話せる。
- ブラウザの画面では、ネット検索をしてから答えさせられる。
- PC を起動すると、全部が自動で立ち上がる。

## 作らないもの

- AI に学習させ直すこと（モデルは配布されているものを使う）
- スマホや他の PC から使えるようにすること
- 有料のサービスを使う仕組み

## 全体の関係

<figure class="fig">
<svg viewBox="0 0 560 470" role="img" aria-label="あなたのPCの中で、Claude Code と Open WebUI が、取り次ぎ役と窓口を通してローカルLLMに頼む全体図">
<rect class="fig-box" x="170" y="12" width="220" height="48" rx="8"/><text class="fig-t" x="280.0" y="33.0" text-anchor="middle">Claude 本体</text><text class="fig-t-s" x="280.0" y="49.0" text-anchor="middle">ネットの向こう。考えて判断する</text><rect class="fig-box" x="8" y="84" width="544" height="378" rx="12" stroke-dasharray="5 5" fill="none"/><text class="fig-t-s" x="20.0" y="104.0" text-anchor="start">あなたの PC</text><rect class="fig-box" x="24" y="116" width="120" height="44" rx="8"/><text class="fig-t" x="84.0" y="143.0" text-anchor="middle">あなた</text><rect class="fig-box" x="200" y="116" width="160" height="52" rx="8"/><text class="fig-t" x="280.0" y="139.0" text-anchor="middle">Claude Code</text><text class="fig-t-s" x="280.0" y="155.0" text-anchor="middle">指示と最終判断</text><rect class="fig-box" x="400" y="116" width="136" height="52" rx="8"/><text class="fig-t" x="468.0" y="139.0" text-anchor="middle">ブラウザ</text><text class="fig-t-s" x="468.0" y="155.0" text-anchor="middle">画面で話す</text><line class="fig-a" x1="144.0" y1="138.0" x2="193.0" y2="139.8"/><polygon class="fig-ah" points="200.0,140.0 192.8,144.2 193.2,135.3"/><text class="fig-t-s" x="150.0" y="130.0" text-anchor="start">頼む</text><line class="fig-a" x1="280.0" y1="116.0" x2="280.0" y2="67.0"/><polygon class="fig-ah" points="280.0,60.0 284.5,67.0 275.5,67.0"/><text class="fig-t-s" x="290.0" y="76.0" text-anchor="start">考えてもらう</text><rect class="fig-box" x="200" y="206" width="160" height="52" rx="8"/><text class="fig-t" x="280.0" y="229.0" text-anchor="middle">MCP サーバ</text><text class="fig-t-s" x="280.0" y="245.0" text-anchor="middle">取り次ぎ役（Claude 作）</text><rect class="fig-box" x="400" y="206" width="136" height="52" rx="8"/><text class="fig-t" x="468.0" y="229.0" text-anchor="middle">Open WebUI</text><text class="fig-t-s" x="468.0" y="245.0" text-anchor="middle">画面（3000番）</text><line class="fig-a" x1="280.0" y1="168.0" x2="280.0" y2="199.0"/><polygon class="fig-ah" points="280.0,206.0 275.5,199.0 284.5,199.0"/><line class="fig-a" x1="468.0" y1="168.0" x2="468.0" y2="199.0"/><polygon class="fig-ah" points="468.0,206.0 463.5,199.0 472.5,199.0"/><rect class="fig-box-a" x="150" y="296" width="300" height="52" rx="8"/><text class="fig-t" x="300.0" y="319.0" text-anchor="middle">server.py（窓口）</text><text class="fig-t-s" x="300.0" y="335.0" text-anchor="middle">8080番：Qwen4 ／ 8081番：Flash-Next</text><line class="fig-a" x1="280.0" y1="258.0" x2="280.0" y2="289.0"/><polygon class="fig-ah" points="280.0,296.0 275.5,289.0 284.5,289.0"/><line class="fig-a" x1="468.0" y1="258.0" x2="425.5" y2="291.7"/><polygon class="fig-ah" points="420.0,296.0 422.7,288.1 428.3,295.2"/><rect class="fig-box" x="40" y="386" width="220" height="60" rx="8"/><text class="fig-t" x="150.0" y="413.0" text-anchor="middle">strata.exe</text><text class="fig-t-s" x="150.0" y="429.0" text-anchor="middle">AI を動かすソフト（Strata 作）</text><rect class="fig-box" x="320" y="386" width="216" height="60" rx="8"/><text class="fig-t" x="428.0" y="413.0" text-anchor="middle">モデル</text><text class="fig-t-s" x="428.0" y="429.0" text-anchor="middle">AI の頭脳にあたるファイル</text><line class="fig-a" x1="240.0" y1="348.0" x2="166.3" y2="383.0"/><polygon class="fig-ah" points="160.0,386.0 164.4,378.9 168.3,387.1"/><line class="fig-a" x1="260.0" y1="416.0" x2="313.0" y2="416.0"/><polygon class="fig-ah" points="320.0,416.0 313.0,420.5 313.0,411.5"/><text class="fig-t-xs" x="290.0" y="408.0" text-anchor="middle">読む</text>
</svg>
<figcaption>点線の中があなたのPC。重い作業は点線の中で終わり、Claude に届くのは短い結果だけ。</figcaption>
</figure>

登場するものを、上から順に説明する。

| もの | 何をするか | 誰が作ったか |
|---|---|---|
| あなた | Claude Code に頼む。またはブラウザで直接話す | |
| Claude Code | あなたの頼みを受け、Claude 本体に考えてもらい、作業する | Anthropic |
| Claude 本体 | ネットの向こうで考え、判断する | Anthropic |
| MCP サーバ | Claude Code とローカルLLMの間を取り次ぐ小さなプログラム。第 4 回で詳しく説明する | この連載で Claude が書いた |
| Open WebUI | ブラウザで AI と話すための画面 | Open WebUI の開発者 |
| server.py | ローカルLLMの「窓口」。頼みを受け付けて strata.exe に渡す | Strata の開発者 |
| strata.exe | モデルを読み込み、実際に文章を作るソフト | Strata の開発者（部品の設計図をもとに、自分の PC で組み立てる） |
| モデル | AI の頭脳にあたるファイル | Qwen など配布元 |

要点は、**点線の中で重い作業が終わる**ことだ。長いファイルを読むのも、要約を作るのも PC の中で行う。Claude 本体に届くのは、短い結果だけになる。

## 役割分担

| 担当 | やること |
|---|---|
| Claude（Claude Code） | 作業の計画、ローカルLLMへの指示、結果の確認、最終判断、ファイルへの書き込み |
| ローカルLLM | 量は多いが判断の軽い下作業（要約、下書き、一次レビュー、言い換え） |
| あなた | 何をしたいかを伝える。インストールや起動の操作をする |

ローカルLLM は Claude より間違えやすい。だから、下作業の結果は必ず Claude が確かめてから使う。この決まりは、第 12 回で「作業ルール」としてファイルに書いておく。

## 使う PC

この連載は、次の PC で確かめた。

| 部品 | 中身 |
|---|---|
| OS | Windows 11 |
| GPU（画面と計算の部品） | NVIDIA GeForce RTX 4070 SUPER（メモリ 12GB） |
| メモリ | 128GB |
| CPU | Intel Core i7-14700F |
| 置き場所 | 外付け SSD（容量 1TB 以上） |

GPU やメモリが何をするのかは第 2 回で説明する。必要な性能は第 6 回で確かめる。

## 決めごと

| 決めごと | 理由 |
|---|---|
| 全部を 1 つのドライブ（外付け SSD）に置く | C: ドライブを圧迫しない。消すときもまとめて消せる。どのドライブにするかは第 6 回で選べる |
| Python は uv で管理する | 部品の入れ違いが起きにくい。第 8 回で説明する |
| AI を動かすソフトは Strata だけを使う | 12GB の GPU で大きなモデルを速く動かすことに特化しているため。第 9 回で説明する |
| 確かめていないコマンドは打たない | 配布元の説明と、実際のファイルの中身で確かめたものだけを載せる |

## モデルの利用条件

この連載で使うモデルは、**非商用利用に限る**ものとして扱う。仕事で使う場合は、それぞれの配布元の利用条件を自分で確かめること。

## この連載の地図

| 回 | 題 | 何ができるようになるか |
|---|---|---|
| 1 | 全体像 | 何を作るか分かる（この回） |
| 2 | AIモデルのしくみ | モデル、GPU、トークン、コンテキストが分かる |
| 3 | ビットと量子化、ファイル名の読み方 | モデルのファイルを選べるようになる |
| 4 | MCP とは | Claude Code が外の道具を使うしくみが分かる |
| 5 | サーバとポートとは | 窓口と窓口番号が分かる |
| 6 | PCの確認とドライブ選び | 置き場所が決まる |
| 7 | 道具をそろえる（1）GPUと組み立ての道具 | ドライバ、Visual Studio、CUDA が入る |
| 8 | 道具をそろえる（2）取得と管理の道具 | Git、CMake、Ninja、uv、Python、hf が入る |
| 9 | Strata を取得して組み立てる | strata.exe ができる |
| 10 | Qwen4 のダウンロードと下ごしらえ | モデルが使える形になる |
| 11 | Qwen4 を起動して確かめる | ローカルLLMが返事をする |
| 12 | Claude Code とつなぐ | Claude が下作業を任せるようになる |
| 13 | 2つ目のモデルを setup.py で入れる | Flash-Next が入る |
| 14 | 2つのモデルを切り替える | 自動で入れ替わるようになる |
| 15 | Open WebUI で使う | ブラウザから話せる |
| 16 | ネット検索を付ける | 調べてから答えるようになる |
| 17 | Claude Code から2つを使い分ける | コード作業を Flash-Next に回せる |
