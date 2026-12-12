---
title: 'ローカルLLMを作る (5) サーバとポートとは'
date: '2026-12-17'
summary: ローカルLLMには「窓口」があり、窓口には番号がある。サーバ、API、127.0.0.1、ポート。8080・8081・3000 がそれぞれ何の番号で、なぜ分けたのか。
tags: ['ai', 'llm', 'network']
---

この回も読み物だ。PC には何も打たない。

**この回が終わると**、`http://127.0.0.1:8080/v1` という住所の意味と、窓口番号をモデルごとに分けた理由が分かる。

## 窓口：頼みを受け付けるプログラム

ローカルLLMに文章を書いてもらうには、誰かが頼みを受け付けて、推論エンジンに渡す必要がある。この受付をするプログラムを、この連載では **窓口** と呼ぶ。

窓口の正体は、Strata に入っている `server.py` という Python のプログラムだ。Strata の開発者が書いた。`serve.server` と書かれることもあるが、同じものを指している（`serve` フォルダの中の `server.py`、という意味の書き方だ）。

窓口がすることは次のとおりだ。

1. 頼みを受け付ける。
2. 初めての頼みなら、`strata.exe` を起動してモデルを読み込ませる。
3. 頼みを `strata.exe` に渡し、できた文章を受け取る。
4. 文章を、頼んできた相手に返す。

このように、頼まれるのを待っていて、頼まれたら応えるプログラムを **サーバ** と呼ぶ。頼む側を **クライアント** と呼ぶ。

## API：プログラム同士の頼み方の決まり

人が画面を操作するのではなく、プログラムがプログラムに頼むときの決まった頼み方を **API**（エー・ピー・アイ）と呼ぶ。

Strata の窓口は、**OpenAI 互換 API** という頼み方を受け付ける。ChatGPT を作った OpenAI 社が決めた頼み方と同じ形だ。この形はとても広く使われているので、多くのソフトが設定を変えるだけでそのままつながる。この連載では、次の 2 つがこの形でつながる。

- MCP サーバ（第 4 回）
- Open WebUI（第 15 回）

## 住所の読み方

窓口には住所がある。ブラウザで開くページの住所（URL）と同じ書き方だ。

<figure class="fig">
<svg viewBox="0 0 560 200" role="img" aria-label="窓口の住所 http://127.0.0.1:8080/v1 を部分ごとに分けて読む">
<rect class="fig-box" x="90" y="30" width="70" height="44" rx="8"/><text class="fig-m-s" x="125.0" y="57.0" text-anchor="middle">http://</text><line class="fig-a" x1="125.0" y1="74.0" x2="125.0" y2="99.0"/><polygon class="fig-ah" points="125.0,106.0 120.5,99.0 129.5,99.0"/><text class="fig-t-s" x="125.0" y="120.0" text-anchor="middle">話し方</text><rect class="fig-box" x="168" y="30" width="110" height="44" rx="8"/><text class="fig-m-s" x="223.0" y="57.0" text-anchor="middle">127.0.0.1</text><line class="fig-a" x1="223.0" y1="74.0" x2="223.0" y2="139.0"/><polygon class="fig-ah" points="223.0,146.0 218.5,139.0 227.5,139.0"/><text class="fig-t-s" x="223.0" y="160.0" text-anchor="middle">この PC 自身</text><rect class="fig-box-a" x="286" y="30" width="80" height="44" rx="8"/><text class="fig-m-s" x="326.0" y="57.0" text-anchor="middle">:8080</text><line class="fig-a" x1="326.0" y1="74.0" x2="326.0" y2="99.0"/><polygon class="fig-ah" points="326.0,106.0 321.5,99.0 330.5,99.0"/><text class="fig-t-s" x="326.0" y="120.0" text-anchor="middle">窓口番号（ポート）</text><rect class="fig-box" x="374" y="30" width="60" height="44" rx="8"/><text class="fig-m-s" x="404.0" y="57.0" text-anchor="middle">/v1</text><line class="fig-a" x1="404.0" y1="74.0" x2="404.0" y2="139.0"/><polygon class="fig-ah" points="404.0,146.0 399.5,139.0 408.5,139.0"/><text class="fig-t-s" x="404.0" y="160.0" text-anchor="middle">受付の場所</text>
</svg>
<figcaption>住所は「話し方・どの機器・どの窓口・どの受付」の順に並ぶ。</figcaption>
</figure>

| 部分 | 意味 |
|---|---|
| `http://` | どんな話し方で頼むか。ブラウザと同じ話し方 |
| `127.0.0.1` | どの機器に頼むか。`127.0.0.1` は「この PC 自身」を表す特別な番号だ。`localhost`（ローカルホスト）と書いても同じ意味になる |
| `:8080` | その機器の、どの窓口に頼むか。これが **ポート**（窓口番号）だ |
| `/v1` | 窓口の中の、どの受付に頼むか。OpenAI 互換 API の受付はここから始まる |

`/v1` の先には、用事ごとの受付がある。

| 受付 | 用事 |
|---|---|
| `/v1/chat/completions` | 会話の続きを書いてもらう。いちばんよく使う |
| `/v1/models` | どのモデルが使えるか聞く |
| `/health` | 窓口が動いているか確かめる |

## ポート：1 台の PC の中の窓口番号

1 台の PC の中では、たくさんのサーバが同時に動ける。届いた頼みをどのサーバに渡すかを区別するのが **ポート** だ。

たとえるなら、ビルの部屋番号だ。住所（`127.0.0.1`）でビルが決まり、部屋番号（ポート）で訪ねる相手が決まる。

ポートには決まりがある。

- 番号は 0〜65535 の数字だ。
- **1 つの番号を使えるのは 1 つのサーバだけ**だ。すでに使われている番号でサーバを起動しようとすると、エラーで止まる。
- 番号は、起動するときに自分で選べる。よく使われる番号を避ければ、何番でもよい。

## この連載で使う窓口番号

| 番号 | 窓口 | 中で動くもの | 誰が話しかけるか |
|---|---|---|---|
| **8080** | Strata の server.py | Qwen4 | MCP サーバ `local-llm`、Open WebUI |
| **8081** | Strata の server.py（もう 1 つ） | Qwen3.8-Flash-Next | MCP サーバ `local-coder`、Open WebUI |
| **3000** | Open WebUI | ブラウザの画面 | あなた（ブラウザ） |

MCP サーバは窓口番号を持たない。第 4 回で書いたとおり、Claude Code と stdio で直接話すからだ。

<figure class="fig">
<svg viewBox="0 0 560 370" role="img" aria-label="Claude Code と ブラウザが、それぞれどの窓口番号に話しかけるか">
<rect class="fig-box" x="20" y="16" width="150" height="48" rx="8"/><text class="fig-t" x="95.0" y="45.0" text-anchor="middle">Claude Code</text><rect class="fig-box" x="205" y="16" width="150" height="48" rx="8"/><text class="fig-t" x="280.0" y="45.0" text-anchor="middle">ブラウザ</text><polyline class="fig-a" points="95,64 95,92 465,92 465,114"/><polygon class="fig-ah" points="465,122 460.5,113 469.5,113"/><line class="fig-a" x1="95.0" y1="92.0" x2="95.0" y2="115.0"/><polygon class="fig-ah" points="95.0,122.0 90.5,115.0 99.5,115.0"/><line class="fig-a" x1="280.0" y1="64.0" x2="280.0" y2="115.0"/><polygon class="fig-ah" points="280.0,122.0 275.5,115.0 284.5,115.0"/><rect class="fig-box" x="20" y="122" width="150" height="52" rx="8"/><text class="fig-t" x="95.0" y="145.0" text-anchor="middle">local-llm</text><text class="fig-t-s" x="95.0" y="161.0" text-anchor="middle">MCP（取り次ぎ役）</text><rect class="fig-box" x="205" y="122" width="150" height="52" rx="8"/><text class="fig-t" x="280.0" y="145.0" text-anchor="middle">Open WebUI</text><text class="fig-t-s" x="280.0" y="161.0" text-anchor="middle">画面（3000番）</text><rect class="fig-box" x="390" y="122" width="150" height="52" rx="8"/><text class="fig-t" x="465.0" y="145.0" text-anchor="middle">local-coder</text><text class="fig-t-s" x="465.0" y="161.0" text-anchor="middle">MCP（取り次ぎ役）</text><rect class="fig-box-a" x="20" y="236" width="200" height="56" rx="8"/><text class="fig-t" x="120.0" y="261.0" text-anchor="middle">8080番の窓口</text><text class="fig-t-s" x="120.0" y="277.0" text-anchor="middle">Qwen4 を動かす</text><rect class="fig-box-a" x="340" y="236" width="200" height="56" rx="8"/><text class="fig-t" x="440.0" y="261.0" text-anchor="middle">8081番の窓口</text><text class="fig-t-s" x="440.0" y="277.0" text-anchor="middle">Flash-Next を動かす</text><line class="fig-a" x1="95.0" y1="174.0" x2="95.0" y2="229.0"/><polygon class="fig-ah" points="95.0,236.0 90.5,229.0 99.5,229.0"/><line class="fig-a" x1="465.0" y1="174.0" x2="465.0" y2="229.0"/><polygon class="fig-ah" points="465.0,236.0 460.5,229.0 469.5,229.0"/><line class="fig-a" x1="255.0" y1="174.0" x2="195.1" y2="231.2" stroke-dasharray="4 4"/><polygon class="fig-ah" points="190.0,236.0 192.0,227.9 198.2,234.4"/><line class="fig-a" x1="305.0" y1="174.0" x2="364.9" y2="231.2" stroke-dasharray="4 4"/><polygon class="fig-ah" points="370.0,236.0 361.8,234.4 368.0,227.9"/><text class="fig-t-xs" x="280.0" y="214.0" text-anchor="middle">選んだ方へ</text><rect class="fig-box" x="140" y="312" width="280" height="40" rx="8" stroke-dasharray="4 4"/><text class="fig-t" x="280.0" y="337.0" text-anchor="middle">GPU には同時に1つだけ</text>
</svg>
<figcaption>窓口は2つあっても、GPU に同時に載るモデルは1つ。もう片方を呼ぶと入れ替わる。</figcaption>
</figure>

### なぜ 8080 と 8081 に分けたのか

モデルは GPU に同時に 1 つしか載らない。それなのに窓口を 2 つに分けたのは、**窓口は 2 つとも開けたままにして、モデルだけを入れ替えたい**からだ。

| やり方 | 起きること |
|---|---|
| 窓口を 1 つ（8080）にして、使うたびに起動し直す | 切り替えるたびに、あなたが窓口を止めて、別の設定で起動し直す必要がある。Open WebUI からは切り替えられない |
| 窓口を 2 つ（8080 と 8081）にして、両方開けておく | Open WebUI でモデルを選ぶだけで、選んだ方の窓口に頼みが届く。窓口が自分でモデルを読み込み、もう片方の窓口にはモデルを外してもらう |

2 つ目のやり方では、窓口は起動しただけではモデルを読み込まない。最初に頼まれたときに初めて読み込む。この設定と、もう片方に外してもらう設定は、第 14 回で入れる。

窓口が 2 つ開いていても、窓口そのものは小さなプログラムなので、ほとんど資源を使わない。資源を使うのは、読み込まれたモデルだけだ。

### なぜ Open WebUI は 3000 番なのか

Open WebUI は、何も指定しないと 8080 番で起動する。それでは Qwen4 の窓口とぶつかる。そこで 3000 番を指定する。3000 番にしたのは、Open WebUI の公式の案内（Docker で動かす場合）でも、画面に 3000 番を使っているからだ。

## 「この PC からだけ」受け付ける

サーバを起動するとき、**どこからの頼みを受け付けるか** も決められる。

| 指定 | 受け付ける相手 |
|---|---|
| `127.0.0.1` | この PC 自身からだけ |
| `0.0.0.0` | 同じネットワークにつながった、ほかの機器からも |

この連載では、すべて `127.0.0.1` にする。ローカルLLMの窓口には合言葉がないので、ほかの機器から開けるようにすると、同じ Wi-Fi の誰でも使えてしまうからだ。

## まとめ

- 窓口（server.py）は、頼みを受け付けてローカルLLMに渡すサーバだ。
- 頼み方は OpenAI 互換 API なので、多くのソフトがそのままつながる。
- `127.0.0.1` はこの PC 自身、`:8080` は窓口番号（ポート）だ。1 つの番号は 1 つのサーバしか使えない。
- 8080 が Qwen4、8081 が Flash-Next、3000 が Open WebUI だ。窓口を分けたのは、開けたままモデルだけを入れ替えるためだ。

ここまでで、しくみの説明は終わりだ。次の回から手を動かす。最初は、PC の性能と、置き場所のドライブを確かめる。
