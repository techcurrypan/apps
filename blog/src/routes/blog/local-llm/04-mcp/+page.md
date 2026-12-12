---
title: 'ローカルLLMを作る (4) MCP とは'
date: '2026-12-16'
summary: Claude Code に外の道具を差し込む決まりごと、MCP。中身は何か、誰が起動するのか、Claude はいつ道具を呼ぶのか。サブエージェントとどう違うのか。
tags: ['ai', 'llm', 'mcp']
---

この回も読み物だ。PC には何も打たない。実際の登録は第 12 回で行う。

**この回が終わると**、Claude Code がローカルLLMに作業を頼むしくみが、最初から最後まで説明できるようになる。

## 困っていること

Claude Code とローカルLLMは、そのままではつながらない。理由は 2 つある。

1. Claude Code は、PC の中にローカルLLMがいることを知らない。
2. ローカルLLMは、文章を受け取って文章を返すだけだ。自分でファイルを開くことはできない。

そこで、間に立つ **取り次ぎ役** を置く。取り次ぎ役は、Claude Code から「このファイルを要約して」と頼まれると、自分でファイルを読み、中身をローカルLLMに渡し、返ってきた要約を Claude Code に返す。

この取り次ぎ役と Claude Code が話すときの決まりごとが **MCP** だ。

## MCP：道具を差し込むための共通の決まりごと

**MCP**（エム・シー・ピー）は、Model Context Protocol の略だ。

- **プロトコル**は「やり取りの決まりごと」という意味だ。電話で最初に「もしもし」と言うように、どの順に何を送るかを決めてある。
- MCP は、AI に **道具（ツール）** を差し込むための決まりごとだ。Anthropic が作り、公開している。

たとえるなら、コンセントの形だ。形が決まっているので、どの会社の電化製品でも差し込めば使える。MCP の形に合わせて作った道具なら、どれでも Claude Code に差し込める。

| 言葉 | 意味 |
|---|---|
| **ツール（道具）** | AI が「これを使って」と頼める機能の 1 つ。名前、説明、受け取る値が決まっている |
| **MCP サーバ** | ツールを持っていて、頼まれたら実行するプログラム。この連載では `local_llm_mcp.py` がそれだ。Claude が Python で書いた |
| **MCP クライアント** | ツールを使う側。この連載では Claude Code |

「サーバ」という言葉は、第 5 回の「窓口のサーバ」と同じ字だが、ここでは「頼まれたら実行する側のプログラム」という広い意味で使っている。MCP サーバは窓口番号（ポート）を持たない。この違いは下で説明する。

## MCP サーバの中身

この連載の MCP サーバ `local_llm_mcp.py` は、5 つのツールを持っている。

| ツール | やること | 受け取る値 |
|---|---|---|
| `local_status` | ローカルLLMが返事をするか確かめる | なし |
| `local_ask` | 自由な質問や文章の下書きを頼む | 依頼文 |
| `local_summarize_files` | ファイルを読んで、要約だけを返す | ファイルの場所（いくつでも）、特に知りたいこと |
| `local_draft_code` | コードの下書きを書かせる | 何を書くか、参考にするファイル |
| `local_review` | ファイルの一次レビューをして、気になる点の一覧だけを返す | ファイルの場所、見る観点 |

ツールには、それぞれ説明文が付いている。たとえば `local_summarize_files` には「長いファイルやログを Claude が直接読む代わりに使う」と書いてある。Claude はこの説明文を読んで、どのツールを使うかを決める。

プログラムがすることは、ツールの種類にかかわらず同じだ。

1. Claude Code から頼まれた内容を受け取る。
2. 必要ならファイルを読む。
3. ローカルLLMの窓口（第 5 回）に、決まった形の依頼文を送る。
4. 返ってきた文章から、AI が考える途中で書いた部分を取り除く。
5. 残った文章を Claude Code に返す。

## 誰が起動するのか

MCP サーバは、**あなたが起動するのではない**。Claude Code が自分で起動する。

<figure class="fig">
<svg viewBox="0 0 540 300" role="img" aria-label="Claude Code が起動するとき、登録表を見て MCP サーバを起こし、道具の一覧を受け取る流れ">
<rect class="fig-box" x="20" y="20" width="160" height="52" rx="8"/><text class="fig-t" x="100.0" y="43.0" text-anchor="middle">Claude Code</text><text class="fig-t-s" x="100.0" y="59.0" text-anchor="middle">起動する</text><rect class="fig-box" x="20" y="120" width="160" height="52" rx="8"/><text class="fig-t" x="100.0" y="143.0" text-anchor="middle">登録表</text><text class="fig-t-s" x="100.0" y="159.0" text-anchor="middle">.claude.json</text><line class="fig-a" x1="100.0" y1="72.0" x2="100.0" y2="113.0"/><polygon class="fig-ah" points="100.0,120.0 95.5,113.0 104.5,113.0"/><text class="fig-t-s" x="108.0" y="100.0" text-anchor="start">① 見る</text><text class="fig-t-xs" x="100.0" y="196.0" text-anchor="middle">（どのサーバを起動するか）</text><rect class="fig-box-a" x="320" y="20" width="200" height="52" rx="8"/><text class="fig-t" x="420.0" y="43.0" text-anchor="middle">MCP サーバ</text><text class="fig-t-s" x="420.0" y="59.0" text-anchor="middle">local_llm_mcp.py</text><line class="fig-a" x1="180.0" y1="40.0" x2="313.0" y2="40.0"/><polygon class="fig-ah" points="320.0,40.0 313.0,44.5 313.0,35.5"/><text class="fig-t-s" x="205.0" y="32.0" text-anchor="start">② 起動する</text><line class="fig-a" x1="320.0" y1="60.0" x2="187.0" y2="60.0"/><polygon class="fig-ah" points="180.0,60.0 187.0,55.5 187.0,64.5"/><text class="fig-t-s" x="205.0" y="78.0" text-anchor="start">③ 道具の一覧を返す</text><rect class="fig-box" x="320" y="120" width="200" height="140" rx="8"/><text class="fig-t" x="420.0" y="155.0" text-anchor="middle">道具の一覧</text><text class="fig-t-s" x="420.0" y="171.0" text-anchor="middle">local_status</text><text class="fig-t-s" x="420.0" y="187.0" text-anchor="middle">local_ask</text><text class="fig-t-s" x="420.0" y="203.0" text-anchor="middle">local_summarize_files</text><text class="fig-t-s" x="420.0" y="219.0" text-anchor="middle">local_draft_code</text><text class="fig-t-s" x="420.0" y="235.0" text-anchor="middle">local_review</text><line class="fig-a" x1="420.0" y1="72.0" x2="420.0" y2="113.0"/><polygon class="fig-ah" points="420.0,120.0 415.5,113.0 424.5,113.0"/><rect class="fig-box" x="20" y="210" width="260" height="64" rx="8"/><text class="fig-t" x="150.0" y="231.0" text-anchor="middle">Claude 本体に伝わる</text><text class="fig-t-s" x="150.0" y="247.0" text-anchor="middle">「この道具が使える」</text><text class="fig-t-s" x="150.0" y="263.0" text-anchor="middle">それぞれの説明つき</text><line class="fig-a" x1="320.0" y1="230.0" x2="286.9" y2="236.6"/><polygon class="fig-ah" points="280.0,238.0 286.0,232.2 287.7,241.0"/><text class="fig-t-s" x="290.0" y="224.0" text-anchor="start">④</text>
</svg>
<figcaption>MCP サーバは窓口番号を持たない。Claude Code が自分の子どもとして起動し、直接やり取りする。</figcaption>
</figure>

1. Claude Code は、起動すると **登録表** を読む。登録表は `.claude.json` という設定ファイルの中の 1 項目で、「local-llm という道具は、このコマンドで起動する」と書いてある。登録は第 12 回で、コマンドを 1 回打てば書き込まれる。
2. Claude Code は、登録表に書かれたコマンドで MCP サーバを起動する。
3. MCP サーバは、自分が持っているツールの一覧を返す。
4. Claude Code は、その一覧を Claude 本体に伝える。

Claude Code を閉じると、MCP サーバも一緒に止まる。

### 窓口番号を使わない話し方：stdio

Claude Code と MCP サーバは、**stdio**（エス・ティー・ディー・アイ・オー、標準入出力）という方法で話す。

- 起動したプログラムに文字を流し込み、プログラムが書き出した文字を受け取る、という方法だ。黒い画面にコマンドを打って結果を読むのと同じしくみを、プログラム同士でやっている。
- 相手を自分で起動して直接つながっているので、窓口番号（ポート）は要らない。
- 外の機器からは話しかけられない。

やり取りする文字は、**JSON**（ジェイソン）という決まった書き方で書く。`{"名前": "値"}` のように、名前と値の組を並べる書き方だ。

たとえば Claude Code が「要約の道具を使う」と頼むときは、次のような 1 行を送る（見やすく改行してある）。

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "local_summarize_files",
    "arguments": { "paths": ["H:\\project\\log.txt"], "focus": "エラーの原因" }
  }
}
```

| 部分 | 意味 |
|---|---|
| `method` | 何をしてほしいか。`tools/call` は「ツールを使って」。ほかに、最初のあいさつの `initialize`、一覧を求める `tools/list` がある |
| `params.name` | 使うツールの名前 |
| `params.arguments` | ツールに渡す値。ここではファイルの場所と、特に知りたいこと |
| `id` | 何番目の頼みか。返事にも同じ番号が付くので、どの頼みへの返事か分かる |

## 依頼から報告までの 8 ステップ

あなたが Claude Code に「このログを要約して」と頼んだときの流れだ。

<figure class="fig">
<svg viewBox="0 0 600 470" role="img" aria-label="あなたの依頼から、ローカルLLMが要約し、Claude が確かめて報告するまでの8ステップ">
<rect class="fig-box" x="-2" y="10" width="104" height="36" rx="8"/><text class="fig-t" x="50.0" y="33.0" text-anchor="middle">あなた</text><line class="fig-a" x1="50" y1="46" x2="50" y2="460" stroke-dasharray="3 4"/><rect class="fig-box" x="113" y="10" width="104" height="36" rx="8"/><text class="fig-t" x="165.0" y="33.0" text-anchor="middle">Claude Code</text><line class="fig-a" x1="165" y1="46" x2="165" y2="460" stroke-dasharray="3 4"/><rect class="fig-box" x="233" y="10" width="104" height="36" rx="8"/><text class="fig-t" x="285.0" y="33.0" text-anchor="middle">Claude 本体</text><line class="fig-a" x1="285" y1="46" x2="285" y2="460" stroke-dasharray="3 4"/><rect class="fig-box-a" x="358" y="10" width="104" height="36" rx="8"/><text class="fig-t" x="410.0" y="33.0" text-anchor="middle">MCP サーバ</text><line class="fig-a" x1="410" y1="46" x2="410" y2="460" stroke-dasharray="3 4"/><rect class="fig-box" x="483" y="10" width="104" height="36" rx="8"/><text class="fig-t" x="535.0" y="33.0" text-anchor="middle">Strata</text><line class="fig-a" x1="535" y1="46" x2="535" y2="460" stroke-dasharray="3 4"/><line class="fig-a" x1="50.0" y1="80.0" x2="158.0" y2="80.0"/><polygon class="fig-ah" points="165.0,80.0 158.0,84.5 158.0,75.5"/><text class="fig-t-s" x="107.5" y="73.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">① 「このログを要約して」</text><line class="fig-a" x1="165.0" y1="128.0" x2="278.0" y2="128.0"/><polygon class="fig-ah" points="285.0,128.0 278.0,132.5 278.0,123.5"/><text class="fig-t-s" x="225.0" y="121.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">② 依頼＋使える道具の一覧</text><line class="fig-a" x1="285.0" y1="176.0" x2="172.0" y2="176.0"/><polygon class="fig-ah" points="165.0,176.0 172.0,171.5 172.0,180.5"/><text class="fig-t-s" x="225.0" y="169.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">③ 「要約の道具を使う」</text><line class="fig-a" x1="165.0" y1="224.0" x2="403.0" y2="224.0"/><polygon class="fig-ah" points="410.0,224.0 403.0,228.5 403.0,219.5"/><text class="fig-t-s" x="287.5" y="217.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">④ 道具を呼ぶ（ファイルの場所）</text><line class="fig-a" x1="410.0" y1="272.0" x2="528.0" y2="272.0"/><polygon class="fig-ah" points="535.0,272.0 528.0,276.5 528.0,267.5"/><text class="fig-t-s" x="472.5" y="265.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">⑤ 中身を読んで要約を頼む</text><line class="fig-a" x1="535.0" y1="320.0" x2="417.0" y2="320.0"/><polygon class="fig-ah" points="410.0,320.0 417.0,315.5 417.0,324.5"/><text class="fig-t-s" x="472.5" y="313.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">⑥ 要約が返る</text><line class="fig-a" x1="410.0" y1="368.0" x2="292.0" y2="368.0"/><polygon class="fig-ah" points="285.0,368.0 292.0,363.5 292.0,372.5"/><text class="fig-t-s" x="347.5" y="361.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">⑦ 要約だけを渡す</text><line class="fig-a" x1="285.0" y1="416.0" x2="57.0" y2="416.0"/><polygon class="fig-ah" points="50.0,416.0 57.0,411.5 57.0,420.5"/><text class="fig-t-s" x="167.5" y="409.0" text-anchor="middle" style="paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round">⑧ 確かめて報告する</text>
</svg>
<figcaption>長いファイルを読むのは⑤のローカルLLM。Claude 本体に届くのは⑦の短い要約だけ。</figcaption>
</figure>

| 手順 | 何が起きるか | Claude の利用量 |
|---|---|---|
| ① | あなたが Claude Code に頼む | 少し |
| ② | Claude Code が、依頼とツールの一覧を Claude 本体に送る | 少し |
| ③ | Claude 本体が「`local_summarize_files` を使う」と決める | 少し |
| ④ | Claude Code が MCP サーバにツールを使うよう頼む。渡すのはファイルの**場所**だけ | なし |
| ⑤ | MCP サーバがファイルを読み、中身ごとローカルLLMに要約を頼む | **なし**（PC の中だけ） |
| ⑥ | ローカルLLMが要約を返す | なし |
| ⑦ | MCP サーバが要約だけを Claude Code に返し、Claude 本体に届く | 少し |
| ⑧ | Claude 本体が要約を確かめ、あなたに報告する | 少し |

長いファイルを読む ⑤ は PC の中だけで終わる。Claude 本体が読むのは ⑦ の短い要約だけだ。ファイルが長いほど、利用量の節約が大きくなる。

## Claude はいつ道具を呼ぶのか

道具を呼ぶかどうかは、**Claude 本体が毎回自分で決める**。決めるときの材料は 2 つある。

1. **ツールの説明文**：上の表の説明だ。「長いファイルを直接読む代わりに使う」と書いてあれば、長いファイルを読む場面で使おうとする。
2. **作業ルール（CLAUDE.md）**：Claude Code が毎回最初に読むメモだ。「1 ファイル 300 行以上なら要約の道具を使う」「設計の判断やセキュリティは自分でやる」のように、任せる線引きを書いておく。第 12 回で置く。

説明文と作業ルールがないと、Claude は自分でファイルを読んでしまう。それでは節約にならない。「必要に応じて道具を呼ぶ」とは、この 2 つを材料に Claude が場面ごとに判断する、という意味だ。

あなたが「ローカルLLMに要約させて」と言えば、その場で必ず使わせることもできる。

### いつも Claude が司令塔

ローカルLLMを使っていても、計画を立てて最後に判断するのは、いつも Claude（Claude Code で選んでいる Claude のモデル）だ。ローカルLLMが Claude の代わりになるわけではない。

Claude Code の設定を書き換えて、Claude 本体ごとローカルLLMに置き換える方法もある。しかし、それでは Claude が判断しなくなるので、この連載では使わない。

## サブエージェントとの違い

Claude Code には **サブエージェント** という機能もある。Claude が別の Claude を呼んで、作業をまるごと任せる機能だ。MCP の道具とは、次の点が違う。

| | MCP の道具（この連載） | サブエージェント |
|---|---|---|
| 中で考えるのは | ローカルLLM | Claude |
| 1 回の呼び出しで | 1 つ頼んで 1 つ返る | 何手も自分で進める |
| 自分で別の道具を使うか | 使わない | 使う（ファイルを読む、コマンドを打つなど） |
| 利用量 | ローカル部分はかからない | Claude の利用量がかかる |

MCP の道具は、**言われたことを 1 回やって返す下請け**だ。自分で判断して次の手を打つことはしない。

## まとめ

- MCP は、AI に道具を差し込むための決まりごとだ。
- MCP サーバは道具を持つプログラムで、Claude Code が起動時に自分で起動する。窓口番号は使わず、stdio で直接話す。
- Claude はツールの説明文と作業ルールを材料に、いつ道具を使うかを自分で決める。
- 長いファイルを読む作業は PC の中で終わり、Claude には短い結果だけが届く。

次の回では、ローカルLLMの **窓口** と **窓口番号（ポート）** を説明する。
