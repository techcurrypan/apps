# 正誤表

本文（レッスン・言葉の説明・図・出力）に誤りを見つけて直した記録（D-25・`explanation-standard.md` 第 12 章 7）。
学ぶ人が後で本を書く時の「正誤表の書き方」の手本も兼ねる。新しい物を上に書く。

| 日付 | レッスン・場所 | 誤り | 正しい形 | 出典（版・確認日） | 直したコミット |
|---|---|---|---|---|---|
| 2026-12-07 | net-101 やってみる（ss・BBR の後） | 同じ接続 51234 が bbr に変わり、cwnd 86・RTT 31.1 ms で delivery_rate 398 Mbps | 輻輳制御の切り替えは新しい接続から。繋ぎ直した接続 51298 で、86 × 1,448 B ÷ 31.1 ms ≒ 32 Mbps（delivery_rate 31.9 Mbps） | Linux `Documentation/networking/ip-sysctl.rst` の tcp_congestion_control（v6.6）・計算。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 やってみる（nstat） | `TcpExtTCPLostRetransmit` を「失われたと決めて送り直した数」 | それは送り直しがまた失われた数。送り直しの合計は `TcpRetransSegs` | Linux `net/ipv4/proc.c`・`include/uapi/linux/snmp.h`（v6.6）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 やってみる（tc -s qdisc） | pfifo_fast の backlog 1012p（既定の上限 txqueuelen 1,000 を超える）・fq に替えた後も Sent が同じ数 | backlog 981p（1450Kb ≒ 981 × 1,514 B）。替えた qdisc は 0 から数え直す | `tc-pfifo_fast(8)`（iproute2 6.x）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 まとめ | 送り直しの線が qdisc を通らず NIC へ直に行く | tcp_retransmit_skb() → tcp_transmit_skb() → qdisc → NIC | Linux `net/ipv4/tcp_output.c`（v6.6）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | k8s-101 ノードが消える | 「約 40〜50 s（版で違う）」 | 既定は v1.32 から 50 s、v1.31 までは 40 s | kubernetes PR #126287・CHANGELOG-1.32（v1.32.0）。2026-12-07 | この行と同じコミット |
