// ================= ext.js（D-29 の見本）：実況の 1 行と、シーケンス図 =================
// 凍結した core.js の後に読まれる。core.js の名前を定め直さない・代入しない。

// 実況：いまの動きを「いま：〜」の 1 行で、図の上の端に出す。now = [[始まる時のミリ秒, '文'], …]
function nowLine(t, now, x = 500, y = 34) {
  if (!now || !now.length) return '';
  let i = 0; for (let j = 0; j < now.length; j++) if (t >= now[j][0]) i = j;
  const k = UIK, sz = 17 * k, txt = 'いま：' + now[i][1], w = tw(txt, sz) + 34 * k, h = 38 * k;
  const op = P(t, now[i][0], 300);
  return `<g style="opacity:${(.35 + .65 * op).toFixed(2)}"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" style="fill:var(--pn);stroke:var(--ink);stroke-width:${1.6 * k}"/>`
    + `<circle cx="${x - w / 2 + 17 * k}" cy="${y}" r="${5 * k}" style="fill:${C.orange}"/>`
    + `<text x="${x + 8 * k}" y="${y + sz * .36}" text-anchor="middle" style="font-size:${sz}px;font-weight:800;fill:var(--ink)">${esc(txt)}</text></g>`;
}

// シーケンス図：lanes = ['クライアント', 'サーバー']、msgs = [{ from, to, label, at, c, lost, past, sub }]
// at が null の物（past）は前のステップまでに起きた物として薄く描く。at のある物は、その時刻から 1.8 秒で矢印が伸びる。
function seqDraw(lanes, msgs, t, o = {}) {
  const W = 400, H = 600, n = lanes.length, x0 = 78, x1 = W - 78;
  const lx = (i) => (n === 1 ? W / 2 : x0 + (x1 - x0) * i / (n - 1));
  const row0 = 120, gap = Math.min(78, (H - row0 - 40) / Math.max(1, msgs.length));
  let s = `<text x="${W / 2}" y="24" text-anchor="middle" style="font-size:13px;font-weight:800;fill:var(--mut)">シーケンス図（上から下へ時間が進む）</text>`;
  lanes.forEach((nm, i) => {
    const x = lx(i), c = (o.colors || [])[i] || C.gray;
    s += `<line x1="${x}" y1="72" x2="${x}" y2="${H - 18}" style="stroke:var(--dim);stroke-width:2;stroke-dasharray:6 6"/>`;
    const w = tw(nm, 15) + 40;
    s += `<rect x="${x - w / 2}" y="40" width="${w}" height="32" rx="16" style="fill:${face(c, 22)};stroke:var(--ink);stroke-width:1.6"/><circle cx="${x - w / 2 + 15}" cy="56" r="4.5" style="fill:${c}"/>`
      + `<text x="${x + 8}" y="61" text-anchor="middle" style="font-size:15px;font-weight:800;fill:var(--ink)">${esc(nm)}</text>`;
  });
  msgs.forEach((m, i) => {
    const y = row0 + i * gap, xa = lx(m.from), xb = lx(m.to), dir = Math.sign(xb - xa) || 1;
    const live = m.at != null, k = live ? Lin(t, m.at, 1800) : 1;
    if (live && t < m.at) return;                                    // まだ起きていない矢印は出さない
    const c = m.c || C.blue, op = live ? 1 : .4, end = m.lost ? .55 : 1;
    const xe = xa + (xb - xa) * end * k, ye = y + 26 * end * k;
    s += `<g style="opacity:${op}"${m.d ? ` data-d="${esc(m.d)}"` : ''}><title>${esc(m.d || m.label)}</title>`;
    s += `<line x1="${xa}" y1="${y}" x2="${xe}" y2="${ye}" style="stroke:${c};stroke-width:${live ? 4 : 3};stroke-linecap:round"/>`;
    if (k >= 1 && !m.lost) { const a = Math.atan2(26, xb - xa); s += `<polygon points="${xb},${y + 26} ${xb - 13 * Math.cos(a - .45)},${y + 26 - 13 * Math.sin(a - .45)} ${xb - 13 * Math.cos(a + .45)},${y + 26 - 13 * Math.sin(a + .45)}" style="fill:${c}"/>`; }
    if (m.lost && k >= 1) s += `<g transform="translate(${xe},${ye})"><line x1="-9" y1="-9" x2="9" y2="9" style="stroke:${C.red};stroke-width:4;stroke-linecap:round"/><line x1="9" y1="-9" x2="-9" y2="9" style="stroke:${C.red};stroke-width:4;stroke-linecap:round"/></g>`;
    if (live && k < 1) s += `<circle cx="${xe}" cy="${ye}" r="7" style="fill:${c};stroke:var(--ink);stroke-width:1.5"/>`;
    const mx = (xa + xb) / 2;
    s += `<text x="${mx}" y="${y + 6 - 6}" text-anchor="middle" style="font-size:14px;font-weight:800;fill:${edgeC(c)};paint-order:stroke;stroke:var(--bg);stroke-width:4px">${esc(m.label)}</text>`;
    if (m.sub) s += `<text x="${mx}" y="${y + 46}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--mut);paint-order:stroke;stroke:var(--bg);stroke-width:4px">${esc(m.sub)}</text>`;
    s += '</g>';
    if (m.note && k >= 1) s += `<text x="${dir > 0 ? xb + 6 : xb - 6}" y="${y + 44}" text-anchor="${dir > 0 ? 'end' : 'start'}" style="font-size:12px;font-weight:700;fill:${C.green}">${esc(m.note)}</text>`;
  });
  if (o.state) s += `<g><rect x="${W / 2 - 110}" y="${H - 58}" width="220" height="34" rx="17" style="fill:${face(o.stateC || C.green, 22)};stroke:var(--ink);stroke-width:1.6"/><text x="${W / 2}" y="${H - 36}" text-anchor="middle" style="font-size:14px;font-weight:800;fill:var(--ink)">${esc(o.state)}</text></g>`;
  return s;
}
