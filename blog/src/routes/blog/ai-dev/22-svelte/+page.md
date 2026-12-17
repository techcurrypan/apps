---
title: 'ゼロから学ぶAI開発環境 (22) SvelteKitで記事を検証'
date: '2026-12-18'
summary: '原稿・索引・型・整形・実表示の順に工程を切り分け、最初に壊れている場所を一つだけ定めます。'
tags: ['ai', 'llm']
---

<script>
import LessonFigure from '#lib/LessonFigure.svelte';
</script>

[全25回の学習目次](/ai-guide#part-5)

原稿を直しても見出しの余白だけ直らないページがあります。mdsvex は Markdown を Svelte の部品として扱う道具で、+page.md は SvelteKit が読み込む原稿です。原稿・索引・型・整形・実表示の順に工程を分け、最初に壊れる場所を一つ決めます。

<LessonFigure items={["表示の乱れは原稿か共通レイアウトか","原稿と索引","見出しの余白は原稿側の乱れ","型と整形","共通レイアウト側の乱れか","実表示","ページを開いて確かめる","上から順に、最初に壊れた工程を一つだけ選びます。"]} mode="map" />

## 表示の乱れは原稿か、共通レイアウトか

mdsvex は Markdown を Svelte コンポーネントとして扱えるようにする道具です。+page.md は SvelteKit で URL に対応するページを Markdown で書くためのファイルで、先頭に frontmatter として題名や日付などの情報を書きます。全記事で同じ乱れが出るなら、原稿を一つずつ直す前に共通レイアウトとスタイルを確認します。乱れが一篇だけなら、その原稿の見出しの書き方を見ます。共通部品を変えたときは、一番短い記事、見出しが長い記事、図のある記事を三つ選んで確かめます。範囲を先に絞ると、直したのに直らない手戻りを止められます。

### 索引の並びは原稿の日付で決まる

build-index.mjs はこのブログのために書いた自作のスクリプトで、対象の原稿を集めて index.generated.ts を作ります。index.generated.ts は生成物なので、手書きの内容を置かないようにします。並び順はファイルの保存日時ではなく、原稿に書いた日付で決まります。未来の日付を書くと一覧の先頭に回り込むため、公開日と並び順を別々に管理したい運用では別途設計が必要です。

### check・lint・build は何を確かめる命令か

```powershell
npm.cmd run index
npm.cmd run check
npm.cmd run lint
npm.cmd run build
```

| 命令  | 確かめること           | 出どころ | 落ちたら見る場所 |
| ----- | ---------------------- | -------- | ---------------- |
| index | 索引の生成             | 自作     | 原稿の日付       |
| check | 型のつじつま           | ひな型   | 表示された行     |
| lint  | 整形と規則             | ひな型   | 指摘された行     |
| build | 配信できる形へのまとめ | ひな型   | 直前の工程       |

check は svelte-check で型のつじつまを、lint は ESLint などで書き方の規則を確かめます。build は画面の部品と原稿を実際に配信できる形へまとめる工程です。check が生成済みの索引を読むので、index を先に走らせます。前の工程が落ちたまま次を実行しても、原因は隠れたままです。

### Playwright で直ったと確かめる根拠を作る

Playwright はブラウザを自動で操作して表示を確かめる道具です。手順は、開発サーバーを起動して一覧ページを開く、記事のリンクをたどって本文ページを開く、題名と日付が文字として残っていることを確かめる、の順です。見出しの余白が他の記事と同じ幅か、表が崩れていないかも一緒に見ます。色だけで状態を表さないようにすると、白黒表示でも判断できます。失敗したら、まずどの記事で崩れたかを特定し、共通レイアウト側と原稿側のどちらを直すかを選び直します。

## 出典（2026年12月18日確認）

- [svelte.dev 1](https://svelte.dev/docs/kit/routing)
- [github.com 2](https://github.com/pngwn/MDsveX)
- [developers.cloudflare.com 3](https://developers.cloudflare.com/workers/framework-guides/web-apps/sveltekit/)
