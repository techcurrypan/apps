---
title: 'ゼロから学ぶAI開発環境 (22) 原稿が正しくても、スマホで読めない理由'
date: '2026-12-18'
summary: '原稿、一覧データ、共通の表示部品のどこを直せばよいかを探ります。'
tags: ['ai', 'llm']
---

<script>
import Plate22 from '#lib/ai-guide/Plate22.svelte';
</script>

[全25回の学習目次](/ai-guide#part-5)

## 原稿の正しさと、スマホでの読みやすさは別の層で決まる

SvelteKit は Web ページを組み立てる道具立てです。記事は `src/routes/blog/ai-dev/22-svelte/+page.md` のような Markdown に書きます。`/ai-guide` は `+page.svelte` です。`+page.md` は本文だと伝える名前です。mdsvex は Markdown を Svelte 部品へ変換する前処理で、これがないと本文として扱われません。幅や配色は `.svelte`、`.ts`、CSS が決めます。文字を直しても、行の長さや明暗は CSS で決まるため、スマホ表示は変わりません。

<Plate22 />

## 検査コマンドを一行に繋ぐと、はみ出しが起きる

Windows では npm（Node.js のパッケージ管理ツール）に、`package.json` の scripts に名前を定義した検査を頼みます。index は検索用の索引を作る工程、check は型や Props（部品に渡す値）の整合を確かめる工程、lint は表記規則の点検、build は本番用に `build/` へ書き出す工程です。PowerShell では `;` で命令を繋いで順に流します。

```powershell
npm run index; npm run check; npm run lint; npm run build
```

`npm run` の後に書くのは scripts に付けた名前です。`npm run index check lint build` と空白で並べると、後ろの語は index への引数として渡され、四つの検査は意図どおりには動きません。この一行はコードブロックの中で自動改行されません。コードは打ち間違いを招かないよう折り返さない扱いが原則で、幅に関係なく横へ伸びます。はみ出すとページ全体が横に動き、見出しまでが画面外へ消えます。

## 明暗は端末の設定だけでは決まらない

CSS の `prefers-color-scheme` は、ブラウザが「暗い配色が望ましい」と伝える仕組みです。ただしこれは OS の設定をブラウザがそのまま受け継ぐだけで決まるものではありません。ブラウザ側で配色を上書きする設定があるため、スマホの OS が暗くてもページは白く残ることがあります。逆に、サイトが独自に配色を切り替える仕組みを持っていれば、OS の設定と無関係に明暗が決まることもあります。白を前提に組んだ配色は、暗い環境では文字と背景の差が足りず屋外で読めなくなります。

## 開発者ツールで幅と配色をその場で確かめる

まず `npm run dev` で開発サーバーを起動し、`http://localhost:5173/ai-guide` を開きます。Playwright で確認する場合も同じ URL を使います。F12 で開発者ツールを開き、Ctrl+Shift+M で端末ツールバーに切り替えます。幅を 390 ピクセルにします。横スクロールバーが出たら、はみ出しがある証拠です。Esc でドロワーを開き、Rendering タブで `prefers-color-scheme` を light と dark に切り替えて見ます。Elements でコードブロックを選び、Styles パネルの `overflow-x` が `auto` か、`max-width` で行幅を抑えているかを確認します。

## Playwright で同じ条件の画像を残す

Playwright はブラウザを自動操作する道具で、幅と配色を指定して画像を撮れます。

```powershell
npx playwright screenshot --browser=chromium --viewport-size=390,844 --full-page --wait-for-timeout=1500 http://localhost:5173/ai-guide shot-light.png
npx playwright screenshot --browser=chromium --viewport-size=390,844 --color-scheme=dark --full-page --wait-for-timeout=1500 http://localhost:5173/ai-guide shot-dark.png
```

`--viewport-size` は表示領域の幅と高さ、`--full-page` はページ全体を切り出す指定、`--wait-for-timeout` は読み込み待ちのミリ秒です。

## 出典（2026年12月18日確認）

- [svelte.dev 1](https://svelte.dev/docs/kit/routing)
- [github.com 2](https://github.com/pngwn/MDsveX)
- [developers.cloudflare.com 3](https://developers.cloudflare.com/workers/framework-guides/web-apps/sveltekit/)
- [playwright.dev / emulation](https://playwright.dev/docs/emulation)
