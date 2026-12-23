// 利用者に見せる見本を作る（learn-standard.md 26.6・U-63）。
// 狭い欄で開いても縦に積まれないよう、共通画面を幅 1280px 以上で描き、全体を縮めて見せる 1 枚の HTML にする。
// 使い方：npx tsx scripts/build-learn3.ts <置き場> の後に npx tsx scripts/preview-wide.ts <置き場>/lesson/<id>.html <出す HTML>
import { readFileSync, writeFileSync } from 'node:fs';

const [src, out] = process.argv.slice(2);
if (!src || !out) {
	console.error('使い方：npx tsx scripts/preview-wide.ts <組み立てた頁> <出す HTML>');
	process.exit(1);
}
// < と > も置き換える：見せる側のアプリが中の <head> に書き足すと、srcdoc が途中で切れて真っ白になる（U-65）
const page = readFileSync(src, 'utf8')
	.replace(/&/g, '&amp;')
	.replace(/"/g, '&quot;')
	.replace(/</g, '&lt;')
	.replace(/>/g, '&gt;');
writeFileSync(
	out,
	`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>学習画面の見本</title>
<style>html,body{margin:0;height:100%;background:#f4f1ea;overflow:hidden}iframe{border:0;position:absolute;left:0;top:0;transform-origin:0 0}</style></head><body>
<iframe id="f" title="学習画面" srcdoc="${page}"></iframe>
<script>const f=document.getElementById('f');function fit(){const W=innerWidth,H=innerHeight,w=Math.max(1280,W),k=W/w,h=k<1?Math.min(H/k,800):H;f.style.width=w+'px';f.style.height=h+'px';f.style.transform='translateY('+Math.max(0,(H-h*k)/2)+'px) scale('+k+')'}addEventListener('resize',fit);fit();f.onload=()=>f.contentWindow.focus();</script></body></html>
`
);
