# 正誤表

本文（レッスン・言葉の説明・図・出力）に誤りを見つけて直した記録（D-25・`explanation-standard.md` 第 12 章 7）。
学ぶ人が後で本を書く時の「正誤表の書き方」の手本も兼ねる。新しい物を上に書く。

| 日付 | レッスン・場所 | 誤り | 正しい形 | 出典（版・確認日） | 直したコミット |
|---|---|---|---|---|---|
| 2026-12-09 | k8s-101 失敗：メモリ上限（図・中身まで・シーケンス図） | 「kubelet は 10 s 待ってから 1 回目を起こし直す」（待ち 10 → 20 → 40 s） | 1 回目に落ちた時は待たずに起こし直し、2 回目から 10 s・20 s… と待つ（初めて落ちた時は back-off の記録が無いので待たない） | Kubernetes v1.32.0 `pkg/kubelet/kuberuntime/kuberuntime_manager.go` の doBackOff と `client-go/util/flowcontrol/backoff.go` の IsInBackOffSince・Next（2026-12-09 確認） | この行と同じコミット |
| 2026-12-09 | k8s-101 置き場（scheduler） | 「node-1 は CPU が足りないので外れる」 | ふるいが見るのは CPU の予約（requests）の合計。実際に使っている量は見ない | kubernetes.io「Resource Management for Pods and Containers」（2026-12-09 確認） | この行と同じコミット |
| 2026-12-09 | k8s-101 問題 | 「web-a が落ちる → 別のノードに新しい Pod」 | コンテナが落ちただけなら kubelet が同じ Pod の中で起こし直す。新しい Pod ができるのは Pod が消された・追い出された時（ここではノードのメモリ不足で追い出された） | kubernetes.io「Pod Lifecycle」「Node-pressure Eviction」（2026-12-09 確認） | この行と同じコミット |
| 2026-12-09 | k8s-101 言葉（NotReady・Ready・メモリ上限） | NotReady は「知らせが届かなくなった状態」だけ・Ready は必ず検査に通る・上限は「この Pod は」 | NotReady は kubelet が不調を伝えた時も出る。検査を決めていなければ起きた時に Ready。上限はコンテナごと | kubernetes.io「Nodes」の Conditions・「Pod Lifecycle」の Container probes（2026-12-09 確認） | この行と同じコミット |
| 2026-12-09 | net-005 失敗：RST（囲み）・返事が無い・curl -v | 「すぐ断られたらポート違い」と言い切っていた | RST はそのポートで待つプログラムがいない時に返る。番号の打ち間違いのほか、サーバーのプログラムが止まっている時も同じ | RFC 9293 3.10.7.1・libcurl-errors の CURLE_COULDNT_CONNECT（2026-12-09 確認） | この行と同じコミット |
| 2026-12-09 | net-005 言葉（TIME-WAIT・ポート）・curl -v | TIME-WAIT を「最後の ACK を送った後」・「Web は普通 80 番」・「Connected は 3 回が終わった所」 | 相手の FIN を受けて最後の ACK を返す時に TIME-WAIT に入る。http:// は 80、https:// は 443。Connected はクライアントが ESTABLISHED になり ACK を送った時 | RFC 9293 3.10.7.4・RFC 9110 4.2.1・4.2.2（2026-12-09 確認） | この行と同じコミット |
| 2026-12-08 | net-005 返事が無い | 「SYN を送り直す待ちは、送り直すたびに倍に延びる」（最初から倍） | 今の Linux（6.5 以降）は `tcp_syn_linear_timeouts`（既定 4）の回数だけ約 1 秒のまま送り直し、その後に倍：1, 1, 1, 1, 1, 2, 4… 秒 | docs.kernel.org の ip-sysctl（2026-12-08 確認）・コミット ccce324d（2023-05、Linux 6.5） | `51456cb` |
| 2026-12-08 | net-005 つなぐ | curl の待ちが終わるのが、サーバーが ESTABLISHED になった時に見えた | poll() が戻るのは、SYN-ACK を受けてクライアントが ESTABLISHED になった時（Linux の tcp_finish_connect()） | RFC 9293 3.3.2・curl 8.5.0（2026-12-08 確認） | `51456cb` |
| 2026-12-08 | sta-019 崩れる時 | 「± 1.96 SE で幅を出すと、外れる確率は 5% にならない」 | n = 2 の幅は −1.5〜9.5 分で、外れる日は合わせて約 4.9%（左 0%・右 4.9%）。崩れるのは、両側に 2.5% ずつ分かれるという前提 | 計算（2 人の平均は形 2・尺度 2 のガンマ分布。P(X > 9.54) = e^(−4.77)(1 + 4.77) ≈ 0.049）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | sta-019 繰り返す | 本文の日ごとの平均「3.2・4.5・3.9」と図の平均が違う | 本文の数を、図に積む 1〜3 日目の平均（同じ種の擬似乱数）から出す | 計算。2026-12-08 | この行と同じコミット |
| 2026-12-08 | sta-019 まとめ | 標本の平均が 3.79 なのに、判断の線が 4.6 | まとめの標本を、問題のステップと同じ今日の 30 人（平均 4.6）にした | 計算。2026-12-08 | この行と同じコミット |
| 2026-12-08 | sta-019 母集団の札 | 母集団の札が「SD 4.00」、本文は「σ」 | 一人ひとりのばらつきは σ にそろえた（平均のばらつきは SE、実際に積んだ平均の散らばりは「平均の SD」） | 本文の言葉の決め（sd・se）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | prg-006 輪 | `let d = []` の物の席が 1 つ（空の配列に席が有るように見える） | 空の配列は席 0。`d.push(d)` で初めて席を取る（V8 は 0 → 17） | V8 `src/objects/js-array.h`（`JSArray::kPreallocatedArrayElements`・`NewElementsCapacity`、v13）・計算（新しい長さ 1 から 1 + ⌊1/2⌋ + 16 = 17。3 から 3 + 1 + 16 = 20 と同じ式）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | prg-006 輪 | 輪の物が「参照 0」で片付くように見えた | 輪の中の矢印が 1 本残るので「参照 1 ・ 辿れない」。片付くかは参照の数ではなく根から辿れるかで決まる | ECMAScript 2025 第 9.9（Processing Model of WeakRef and FinalizationRegistry Targets）・V8 の Orinoco（マーク方式）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | prg-006 調べる | 対話の出力に `let` の行の `undefined` が無く、物は席 20・名前 c が有った | `let` の行は `undefined` と出す。対話で作った配列は書いたとおりの長さで、名前は a と b だけ | Node.js v24 の REPL で確かめた。2026-12-08 | この行と同じコミット |
| 2026-12-08 | prg-006 まとめ | a・b を null にした後も、a・b の矢印が残って見えた | 4.8 秒で a・b の矢印が消え、元の物は参照 0 になる | 本文（片付くのステップ）と同じ。2026-12-08 | この行と同じコミット |
| 2026-12-08 | k8s-101 問題・置き場・ノードが消える・まとめ | controller・scheduler が etcd と直の線で結ばれて見える | apiserver が etcd に触る唯一の部品。controller・scheduler は API の watch で知り、API に書く線にした | Kubernetes の Components の説明（v1.32）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | k8s-101 問題 | node-2 の CPU 要求が問題のステップで 0.5、kubelet のステップで 1.0（同じ Pod の数で食い違い） | web の Pod 1 つ 0.25 を足して、問題のステップも 1.0（web-a が消えると 0.75） | 計算。2026-12-08 | この行と同じコミット |
| 2026-12-08 | k8s-101 OOMKilled | 本文「kubelet はすぐ起こし直す」と実況「10 s 待って」 | 起こし直しの待ちは 10 s から倍に延び、300 s で止まる。最初も 10 s 待つ | Kubernetes の Pod のライフサイクル（Container restarts）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-101 GRO と ACK | 受け手の GRO の札「10 枚を 1 つに」 | 本文どおり 2 枚を 1 つに（A1〜A5 は約 3 ms 空くので、GRO は塊をまたいでまとめない） | Linux `net/core/gro.c`（v6.12）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-101 ACK を受ける | ACK 1 つで「cwnd 10 → 20」、その後に A の残りと B（28,960 B）を送る | A1 の ACK（2 MSS 分）で 10 → 12、空いた 4 MSS を送る。A1〜A5 の 5 つで 20、この往復で計 28,960 B | Linux `tcp_slow_start()`（`net/ipv4/tcp_cong.c`、v6.12）・計算。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-101 1 枚落ちる | cwnd 20 → 0.7 倍で 14 MSS に一度に減る | #1〜#3 の ACK で 23 に増えた後、目当て 23 × 717/1024 ≒ 16、PRR で ACK ごとに少しずつ減らす | `cubictcp_recalc_ssthresh()`・`tcp_cwnd_reduction()`（v6.12）・RFC 6937。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-101 qdisc | fq が送ってよい時刻（EDT）を付け、A1 が約 3 ms 待つ。札「2 ms」と実況「約 3 ms」 | 時刻を書くのは TCP（tcp_wstamp_ns。Linux 4.20 から）で、fq は守るだけ。A1 は待たずに出て、約 3 ms 待つのは A2 から | Linux `net/ipv4/tcp_output.c`・`net/sched/sch_fq.c`（v6.12）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-101 運用（ss） | ack = 18,825 の場面で unacked:20・Send-Q 0・delivered:31・retrans:0/1、題「ss -ti」と本文「ss -tin」 | 回復した後の 3 往復目の数にそろえた：Send-Q 22096・cwnd:16・unacked:16・notsent:0・delivered:30・retrans:0/1。題も ss -tin | ss(8)・`net/ipv4/tcp_diag.c`（v6.12）・計算（65,536 − 30 × 1,448 = 22,096）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 閉じる | 閉じる時の両側の状態を ESTABLISHED → CLOSED だけで示し、「閉じる時は 4 回になる」と言い切った | 送った側 FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT → CLOSED、受けた側 CLOSE-WAIT → LAST-ACK → CLOSED。ACK と FIN をまとめて 3 回になることも多い | RFC 9293 3.3.2・3.6。Linux `include/net/tcp.h` の TCP_TIMEWAIT_LEN（60 秒）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 状態・SYN-ACK | クライアントもサーバーと同じ時に ESTABLISHED になる・curl の connect() は 3 回が終わると戻る | クライアントは SYN-ACK を受けた時に ESTABLISHED（サーバーより半往復早い）。curl は待たない connect()（EINPROGRESS）の後、poll() で待つ | RFC 9293 3.5・curl 8.5.0 の接続の仕方。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 RST | RTT 30 ms の網の話で、curl が「after 0 ms」と出す | after の後は待った時間。記録は同じ機械の中の網なので 0 ms、RTT 30 ms なら約 30 ms | 記録した本物の出力 `tools-real/recorded/net-007-http.json`（curl 8.5.0）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 返事が無い | 「サーバーの電源が切れていると、SYN は途中で消え送り直して待つ」 | 送り直して待つのは、途中で SYN が捨てられる時（ファイアウォールなど）。同じ網で相手の電源が切れていれば、宛先が見つからず No route to host で早く終わることもある | Linux `ip-sysctl` の tcp_syn_retries。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 実際には（curl -v） | 端末の行「* Connected to 192.0.2.80 port 80」 | 本物は「* Connected to 192.0.2.80 (192.0.2.80) port 80」 | 記録した本物の出力（curl 8.5.0）。2026-12-08 | この行と同じコミット |
| 2026-12-08 | net-005 まとめ | SYN が線の上にある間に ESTABLISHED、FIN の間に CLOSED と出る | 状態ではなく、いまの段（つなぐ・送る・閉じる）を出す | RFC 9293 3.3.2。2026-12-08 | この行と同じコミット |
| 2026-12-07 | net-101 やってみる（ss・BBR の後） | 同じ接続 51234 が bbr に変わり、cwnd 86・RTT 31.1 ms で delivery_rate 398 Mbps | 輻輳制御の切り替えは新しい接続から。繋ぎ直した接続 51298 で、86 × 1,448 B ÷ 31.1 ms ≒ 32 Mbps（delivery_rate 31.9 Mbps） | Linux `Documentation/networking/ip-sysctl.rst` の tcp_congestion_control（v6.6）・計算。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 やってみる（nstat） | `TcpExtTCPLostRetransmit` を「失われたと決めて送り直した数」 | それは送り直しがまた失われた数。送り直しの合計は `TcpRetransSegs` | Linux `net/ipv4/proc.c`・`include/uapi/linux/snmp.h`（v6.6）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 やってみる（tc -s qdisc） | pfifo_fast の backlog 1012p（既定の上限 txqueuelen 1,000 を超える）・fq に替えた後も Sent が同じ数 | backlog 981p（1450Kb ≒ 981 × 1,514 B）。替えた qdisc は 0 から数え直す | `tc-pfifo_fast(8)`（iproute2 6.x）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | net-101 まとめ | 送り直しの線が qdisc を通らず NIC へ直に行く | tcp_retransmit_skb() → tcp_transmit_skb() → qdisc → NIC | Linux `net/ipv4/tcp_output.c`（v6.6）。2026-12-07 | この行と同じコミット |
| 2026-12-07 | k8s-101 ノードが消える | 「約 40〜50 s（版で違う）」 | 既定は v1.32 から 50 s、v1.31 までは 40 s | kubernetes PR #126287・CHANGELOG-1.32（v1.32.0）。2026-12-07 | この行と同じコミット |
