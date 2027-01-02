# 問題の出典

レッスンの**問題（設問と選択肢）だけ**は、過去の資料から取ってよい。
それ以外（本文・図・実戦・カリキュラム・ゲーム設計）は一から作る。

---

## 1. 取ってよい物

| 出典 | 可否 | 条件 |
|---|---|---|
| 旧 `swallow/devlearn-arena` の問題 | **可** | 下の 2 章の整形を通すこと |
| 自分で作った問題 | 可 | — |
| 公開されている一般的な演習問題 | 可 | ライセンスを確認し、出典を書く |
| 検定の**公式**の過去問 | **不可** | そのままも、言い換えも不可 |
| 公式教材の文・図・表 | **不可** | 要点を自分の言葉で書き、出典を示す |
| ライセンス不明の問題集 | **不可** | — |

## 2. 取ってきた問題に必ずすること

1. **本文と切り離す。** 問題だけを取り、解説は新しく書く
2. `docs/explanation-standard.md` の型（`Practice` / `CheckItem`）に入れ直す
3. **具体値を補う。** 抽象的な設問は、実際の値が入った形に書き直す
4. `mistakes`（誤りと、その理由と次の一手）を 2〜4 件付ける。元の資料に無ければ新しく作る
5. 出典を `docs/content-sources-log.md` に 1 行で記録する
   （レッスン ID / 元の出典 / 取った日）

## 3. 検定の扱い

- 「G 検定の出題範囲に沿う」「統計検定 2 級の範囲を含む」といった**範囲の説明は
  書いてよい**
- 公式の認定・提携・合格保証を思わせる表現を書かない
- ロゴ・意匠を使わない
- 問題は**全て自作**にする。範囲を参考にするだけ

## 4. 迷ったら

出典が不明、またはライセンスが読み取れない問題は**使わない。**
新しく作る方が早い。

## 5. コマンドの参考（LS-P8。screen-design.md 11.5）

やってみるの「コマンドの参考」に出すリンク。**道具を作った所・その公式の説明書だけ**を載せる。まとめサイト・個人のブログは載せない。
表の正は `src/lib/practice/refs.ts`（`COMMAND_REFS`）。載せてよい置き場は同じファイルの `OFFICIAL`。

確かめ方：2026-11-15 に全ての URL を開き（HTTP 200）、頁の題がそのコマンドの説明であることを見た。Bash の組み込み（echo・printf・cd・export）と dig は、頁の中の節の印（`#index-echo` など）があることも見た。

| コマンド | URL | 頁の題（2026-11-15） |
|---|---|---|
| `git add` | https://git-scm.com/docs/git-add | Git - git-add Documentation |
| `git commit` | https://git-scm.com/docs/git-commit | Git - git-commit Documentation |
| `git status` | https://git-scm.com/docs/git-status | Git - git-status Documentation |
| `git log` | https://git-scm.com/docs/git-log | Git - git-log Documentation |
| `git revert` | https://git-scm.com/docs/git-revert | Git - git-revert Documentation |
| `git switch` | https://git-scm.com/docs/git-switch | Git - git-switch Documentation |
| `git merge` | https://git-scm.com/docs/git-merge | Git - git-merge Documentation |
| `git pull` | https://git-scm.com/docs/git-pull | Git - git-pull Documentation |
| `git push` | https://git-scm.com/docs/git-push | Git - git-push Documentation |
| `git rebase` | https://git-scm.com/docs/git-rebase | Git - git-rebase Documentation |
| `git rm` | https://git-scm.com/docs/git-rm | Git - git-rm Documentation |
| `docker run` | https://docs.docker.com/reference/cli/docker/container/run/ | docker container run ／ Docker Docs |
| `docker stop` | https://docs.docker.com/reference/cli/docker/container/stop/ | docker container stop ／ Docker Docs |
| `docker rm` | https://docs.docker.com/reference/cli/docker/container/rm/ | docker container rm ／ Docker Docs |
| `docker build` | https://docs.docker.com/reference/cli/docker/buildx/build/ | docker buildx build ／ Docker Docs |
| `docker volume` | https://docs.docker.com/reference/cli/docker/volume/ | docker volume ／ Docker Docs |
| `docker exec` | https://docs.docker.com/reference/cli/docker/container/exec/ | docker container exec ／ Docker Docs |
| `docker network` | https://docs.docker.com/reference/cli/docker/network/ | docker network ／ Docker Docs |
| `docker compose up` | https://docs.docker.com/reference/cli/docker/compose/up/ | docker compose up ／ Docker Docs |
| `curl` | https://curl.se/docs/manpage.html | curl - How To Use |
| `SELECT` | https://www.sqlite.org/lang_select.html | SELECT |
| `UPDATE` | https://www.sqlite.org/lang_update.html | UPDATE |
| `CREATE` | https://www.sqlite.org/lang_createtable.html | CREATE TABLE |
| `INSERT` | https://www.sqlite.org/lang_insert.html | INSERT |
| `EXPLAIN` | https://www.sqlite.org/lang_explain.html | EXPLAIN |
| `BEGIN` | https://www.sqlite.org/lang_transaction.html | Transaction |
| `COMMIT` | https://www.sqlite.org/lang_transaction.html | Transaction |
| `echo` | https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html | Bash Builtins (Bash Reference Manual) |
| `printf` | https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html | Bash Builtins (Bash Reference Manual) |
| `cd` | https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html | Bourne Shell Builtins (Bash Reference Manual) |
| `export` | https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html | Bourne Shell Builtins (Bash Reference Manual) |
| `ls` | https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html | ls invocation (GNU Coreutils 9.12) |
| `mkdir` | https://www.gnu.org/software/coreutils/manual/html_node/mkdir-invocation.html | mkdir invocation (GNU Coreutils 9.12) |
| `cp` | https://www.gnu.org/software/coreutils/manual/html_node/cp-invocation.html | cp invocation (GNU Coreutils 9.12) |
| `rm` | https://www.gnu.org/software/coreutils/manual/html_node/rm-invocation.html | rm invocation (GNU Coreutils 9.12) |
| `tail` | https://www.gnu.org/software/coreutils/manual/html_node/tail-invocation.html | tail invocation (GNU Coreutils 9.12) |
| `head` | https://www.gnu.org/software/coreutils/manual/html_node/head-invocation.html | head invocation (GNU Coreutils 9.12) |
| `cat` | https://www.gnu.org/software/coreutils/manual/html_node/cat-invocation.html | cat invocation (GNU Coreutils 9.12) |
| `chmod` | https://www.gnu.org/software/coreutils/manual/html_node/chmod-invocation.html | chmod invocation (GNU Coreutils 9.12) |
| `sort` | https://www.gnu.org/software/coreutils/manual/html_node/sort-invocation.html | sort invocation (GNU Coreutils 9.12) |
| `uniq` | https://www.gnu.org/software/coreutils/manual/html_node/uniq-invocation.html | uniq invocation (GNU Coreutils 9.12) |
| `cut` | https://www.gnu.org/software/coreutils/manual/html_node/cut-invocation.html | cut invocation (GNU Coreutils 9.12) |
| `tee` | https://www.gnu.org/software/coreutils/manual/html_node/tee-invocation.html | tee invocation (GNU Coreutils 9.12) |
| `sha256sum` | https://www.gnu.org/software/coreutils/manual/html_node/sha2-utilities.html | sha2 utilities (GNU Coreutils 9.12) |
| `grep` | https://www.gnu.org/software/grep/manual/grep.html | GNU Grep 3.12 |
| `ps` | https://man7.org/linux/man-pages/man1/ps.1.html | ps(1) - Linux manual page |
| `kill` | https://man7.org/linux/man-pages/man1/kill.1.html | kill(1) - Linux manual page |
| `systemctl` | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | systemctl |
| `ping` | https://man7.org/linux/man-pages/man8/ping.8.html | ping(8) - Linux manual page |
| `ip` | https://man7.org/linux/man-pages/man8/ip.8.html | ip(8) - Linux manual page |
| `ss` | https://man7.org/linux/man-pages/man8/ss.8.html | ss(8) - Linux manual page |
| `dig` | https://bind9.readthedocs.io/en/latest/manpages.html | Manual Pages — BIND 9 9.21.29-dev documentation |
| `openssl` | https://docs.openssl.org/3.0/man1/openssl/ | openssl - OpenSSL Documentation |
| `ssh-keygen` | https://man.openbsd.org/ssh-keygen | ssh-keygen(1) - OpenBSD manual pages |
| `ssh` | https://man.openbsd.org/ssh | ssh(1) - OpenBSD manual pages |
| `tc` | https://man7.org/linux/man-pages/man8/tc.8.html | tc(8) - Linux manual page（2026-11-19） |
| `sysctl` | https://man7.org/linux/man-pages/man8/sysctl.8.html | sysctl(8) - Linux manual page（2026-11-19） |
| `nstat` | https://man7.org/linux/man-pages/man8/nstat.8.html | nstat(8) - Linux manual page（2026-11-19） |
| `ethtool` | https://man7.org/linux/man-pages/man8/ethtool.8.html | ethtool(8) - Linux manual page（2026-11-19） |
| `kubectl get` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_get/ | kubectl get（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl describe` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_describe/ | kubectl describe（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl logs` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/ | kubectl logs（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl set` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_set/kubectl_set_resources/ | kubectl set（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl rollout` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_status/ | kubectl rollout（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl delete` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_delete/ | kubectl delete（kubernetes.io の kubectl の説明。2026-11-19） |
| `kubectl top` | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/ | kubectl top（kubernetes.io の kubectl の説明。2026-11-19） |

## 6. 一次情報（第 2 版の出典。検査 34）

第 2 版のレッスンの `sources` は、この表の URL だけを使う。足すときは URL を開いて（HTTP 200）、数と仕様の文がその頁にあることを確かめ、確かめた日を書く。
Linux のソースは版の tag（`/v6.12/`）の頁で、関数名は `npm run impl:verify` が同じ tag の生のファイルで確かめる。
ACM Queue の頁は自動の取得を断る（403）ため、BBR は Google の論文の頁（research.google）を出典にし、本文の数（YouTube・B4 の結果）は使わない（2026-11-19）。

| レッスン | id | 種類 | 題 | URL | 確かめた日 |
|---|---|---|---|---|---|
| net-101 | rfc9293 | rfc | RFC 9293 Transmission Control Protocol (TCP) | https://www.rfc-editor.org/rfc/rfc9293 | 2026-11-19 |
| net-101 | rfc5681 | rfc | RFC 5681 TCP Congestion Control | https://www.rfc-editor.org/rfc/rfc5681 | 2026-11-19 |
| net-101 | rfc6928 | rfc | RFC 6928 Increasing TCP's Initial Window | https://www.rfc-editor.org/rfc/rfc6928 | 2026-11-19 |
| net-101 | rfc6298 | rfc | RFC 6298 Computing TCP's Retransmission Timer | https://www.rfc-editor.org/rfc/rfc6298 | 2026-11-19 |
| net-101 | rfc8985 | rfc | RFC 8985 The RACK-TLP Loss Detection Algorithm for TCP | https://www.rfc-editor.org/rfc/rfc8985 | 2026-11-19 |
| net-101 | rfc9438 | rfc | RFC 9438 CUBIC for Fast and Long-Distance Networks | https://www.rfc-editor.org/rfc/rfc9438 | 2026-11-19 |
| net-101 | rfc8290 | rfc | RFC 8290 The Flow Queue CoDel Packet Scheduler and AQM Algorithm | https://www.rfc-editor.org/rfc/rfc8290 | 2026-11-19 |
| net-101 | rfc8289 | rfc | RFC 8289 Controlled Delay Active Queue Management | https://www.rfc-editor.org/rfc/rfc8289 | 2026-11-19 |
| net-101 | rfc7323 | rfc | RFC 7323 TCP Extensions for High Performance | https://www.rfc-editor.org/rfc/rfc7323 | 2026-11-19 |
| net-101 | bbr | paper | Cardwell ほか「BBR: Congestion-Based Congestion Control」ACM Queue 14(5), 2016 | https://research.google/pubs/bbr-congestion-based-congestion-control-2/ | 2026-11-19 |
| net-101 | man-ss | man | ss(8) | https://man7.org/linux/man-pages/man8/ss.8.html | 2026-11-19 |
| net-101 | man-tc-fq | man | tc-fq(8) | https://man7.org/linux/man-pages/man8/tc-fq.8.html | 2026-11-19 |
| net-101 | man-ethtool | man | ethtool(8) | https://man7.org/linux/man-pages/man8/ethtool.8.html | 2026-11-19 |
| net-101 | man-tcp | man | tcp(7) | https://man7.org/linux/man-pages/man7/tcp.7.html | 2026-11-19 |
| net-101 | nginx-core | doc | nginx ngx_http_core_module（tcp_nodelay・tcp_nopush） | https://nginx.org/en/docs/http/ngx_http_core_module.html | 2026-11-19 |
| net-101 | systemd-sysctl | source | systemd sysctl.d/50-default.conf | https://github.com/systemd/systemd/blob/main/sysctl.d/50-default.conf | 2026-11-19 |
| net-101 | linux-socket | source | Linux v6.12 net/socket.c | https://github.com/torvalds/linux/blob/v6.12/net/socket.c | 2026-11-19 |
| net-101 | linux-tcp | source | Linux v6.12 net/ipv4/tcp.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp.c | 2026-11-19 |
| net-101 | linux-tcp-output | source | Linux v6.12 net/ipv4/tcp_output.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_output.c | 2026-11-19 |
| net-101 | linux-tcp-input | source | Linux v6.12 net/ipv4/tcp_input.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_input.c | 2026-11-19 |
| net-101 | linux-tcp-ipv4 | source | Linux v6.12 net/ipv4/tcp_ipv4.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_ipv4.c | 2026-11-19 |
| net-101 | linux-tcp-timer | source | Linux v6.12 net/ipv4/tcp_timer.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_timer.c | 2026-11-19 |
| net-101 | linux-tcp-offload | source | Linux v6.12 net/ipv4/tcp_offload.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_offload.c | 2026-11-19 |
| net-101 | linux-tcp-cubic | source | Linux v6.12 net/ipv4/tcp_cubic.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_cubic.c | 2026-11-19 |
| net-101 | linux-tcp-cong | source | Linux v6.12 net/ipv4/tcp_cong.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_cong.c | 2026-11-19 |
| net-101 | linux-tcp-bbr | source | Linux v6.12 net/ipv4/tcp_bbr.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/tcp_bbr.c | 2026-11-19 |
| net-101 | linux-ip-output | source | Linux v6.12 net/ipv4/ip_output.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/ip_output.c | 2026-11-19 |
| net-101 | linux-ip-input | source | Linux v6.12 net/ipv4/ip_input.c | https://github.com/torvalds/linux/blob/v6.12/net/ipv4/ip_input.c | 2026-11-19 |
| net-101 | linux-neigh | source | Linux v6.12 include/net/neighbour.h | https://github.com/torvalds/linux/blob/v6.12/include/net/neighbour.h | 2026-11-19 |
| net-101 | linux-dev | source | Linux v6.12 net/core/dev.c | https://github.com/torvalds/linux/blob/v6.12/net/core/dev.c | 2026-11-19 |
| net-101 | linux-gro | source | Linux v6.12 net/core/gro.c | https://github.com/torvalds/linux/blob/v6.12/net/core/gro.c | 2026-11-19 |
| net-101 | linux-skbuff-c | source | Linux v6.12 net/core/skbuff.c | https://github.com/torvalds/linux/blob/v6.12/net/core/skbuff.c | 2026-11-19 |
| net-101 | linux-sock | source | Linux v6.12 net/core/sock.c | https://github.com/torvalds/linux/blob/v6.12/net/core/sock.c | 2026-11-19 |
| net-101 | linux-skbuff | source | Linux v6.12 include/linux/skbuff.h | https://github.com/torvalds/linux/blob/v6.12/include/linux/skbuff.h | 2026-11-19 |
| net-101 | linux-tcp-h | source | Linux v6.12 include/linux/tcp.h | https://github.com/torvalds/linux/blob/v6.12/include/linux/tcp.h | 2026-11-19 |
| net-101 | linux-sock-h | source | Linux v6.12 include/net/sock.h | https://github.com/torvalds/linux/blob/v6.12/include/net/sock.h | 2026-11-19 |
| net-101 | linux-net-tcp-h | source | Linux v6.12 include/net/tcp.h | https://github.com/torvalds/linux/blob/v6.12/include/net/tcp.h | 2026-11-19 |
| net-101 | linux-sch-generic | source | Linux v6.12 net/sched/sch_generic.c | https://github.com/torvalds/linux/blob/v6.12/net/sched/sch_generic.c | 2026-11-19 |
| net-101 | linux-fq | source | Linux v6.12 net/sched/sch_fq.c | https://github.com/torvalds/linux/blob/v6.12/net/sched/sch_fq.c | 2026-11-19 |
| net-101 | linux-fq-codel | source | Linux v6.12 net/sched/sch_fq_codel.c | https://github.com/torvalds/linux/blob/v6.12/net/sched/sch_fq_codel.c | 2026-11-19 |
| net-101 | linux-ixgbe | source | Linux v6.12 drivers/net/ethernet/intel/ixgbe/ixgbe_main.c | https://github.com/torvalds/linux/blob/v6.12/drivers/net/ethernet/intel/ixgbe/ixgbe_main.c | 2026-11-19 |
| net-101 | linux-sysctl | source | Linux v6.12 Documentation/networking/ip-sysctl.rst | https://github.com/torvalds/linux/blob/v6.12/Documentation/networking/ip-sysctl.rst | 2026-11-19 |
| k8s-101 | k8s-pod-lifecycle | doc | Kubernetes「Pod Lifecycle」 | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ | 2026-11-19 |
| k8s-101 | k8s-controller | doc | Kubernetes「Controllers」 | https://kubernetes.io/docs/concepts/architecture/controller/ | 2026-11-19 |
| k8s-101 | k8s-replicaset | doc | Kubernetes「ReplicaSet」 | https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/ | 2026-11-19 |
| k8s-101 | k8s-deployment | doc | Kubernetes「Deployments」 | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ | 2026-11-19 |
| k8s-101 | k8s-resources | doc | Kubernetes「Resource Management for Pods and Containers」 | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ | 2026-11-19 |
| k8s-101 | k8s-scheduler | doc | Kubernetes「Kubernetes Scheduler」 | https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/ | 2026-11-19 |
| k8s-101 | k8s-qos | doc | Kubernetes「Pod Quality of Service Classes」 | https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/ | 2026-11-19 |
| k8s-101 | k8s-assign-memory | doc | Kubernetes「Assign Memory Resources to Containers and Pods」 | https://kubernetes.io/docs/tasks/configure-pod-container/assign-memory-resource/ | 2026-11-19 |
| k8s-101 | k8s-debug-pod | doc | Kubernetes「Debug Running Pods」 | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/ | 2026-11-19 |
| k8s-101 | k8s-api-concepts | doc | Kubernetes「Kubernetes API Concepts」 | https://kubernetes.io/docs/reference/using-api/api-concepts/ | 2026-11-19 |
| k8s-101 | k8s-nodes | doc | Kubernetes「Nodes」 | https://kubernetes.io/docs/concepts/architecture/nodes/ | 2026-11-19 |
| k8s-101 | k8s-taints | doc | Kubernetes「Taints and Tolerations」 | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/ | 2026-11-19 |
| k8s-101 | k8s-disruptions | doc | Kubernetes「Disruptions」 | https://kubernetes.io/docs/concepts/workloads/pods/disruptions/ | 2026-11-19 |
| k8s-101 | k8s-kcm | doc | Kubernetes「kube-controller-manager」 | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/ | 2026-11-19 |
| k8s-101 | k8s-eviction | doc | Kubernetes「Node-pressure Eviction」 | https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ | 2026-11-19 |
| k8s-101 | kubectl-describe | doc | kubectl describe | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_describe/ | 2026-11-19 |
| k8s-101 | kubectl-logs | doc | kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/ | 2026-11-19 |
| k8s-101 | kubectl-events | doc | kubectl events | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_events/ | 2026-11-19 |
| k8s-101 | cgroup-v2 | doc | Linux「Control Group v2」 | https://docs.kernel.org/admin-guide/cgroup-v2.html | 2026-11-19 |
| k8s-101 | etcd-api | doc | etcd v3.5「etcd API」 | https://etcd.io/docs/v3.5/learning/api/ | 2026-11-19 |
| k8s-101 | k8s-rs | source | Kubernetes v1.31.0 pkg/controller/replicaset/replica_set.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/replicaset/replica_set.go | 2026-11-19 |
| k8s-101 | k8s-rs-utils | source | Kubernetes v1.31.0 pkg/controller/replicaset/replica_set_utils.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/replicaset/replica_set_utils.go | 2026-11-19 |
| k8s-101 | k8s-ctrl-utils | source | Kubernetes v1.31.0 pkg/controller/controller_utils.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/controller_utils.go | 2026-11-19 |
| k8s-101 | k8s-deploy-ctrl | source | Kubernetes v1.31.0 pkg/controller/deployment/deployment_controller.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/deployment/deployment_controller.go | 2026-11-19 |
| k8s-101 | k8s-deploy-rolling | source | Kubernetes v1.31.0 pkg/controller/deployment/rolling.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/deployment/rolling.go | 2026-11-19 |
| k8s-101 | k8s-deploy-sync | source | Kubernetes v1.31.0 pkg/controller/deployment/sync.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/deployment/sync.go | 2026-11-19 |
| k8s-101 | k8s-apps-defaults | source | Kubernetes v1.31.0 pkg/apis/apps/v1/defaults.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/apis/apps/v1/defaults.go | 2026-11-19 |
| k8s-101 | k8s-sched-one | source | Kubernetes v1.31.0 pkg/scheduler/schedule_one.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/scheduler/schedule_one.go | 2026-11-19 |
| k8s-101 | k8s-sched-queue | source | Kubernetes v1.31.0 pkg/scheduler/internal/queue/scheduling_queue.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/scheduler/internal/queue/scheduling_queue.go | 2026-11-19 |
| k8s-101 | k8s-fit | source | Kubernetes v1.31.0 pkg/scheduler/framework/plugins/noderesources/fit.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/scheduler/framework/plugins/noderesources/fit.go | 2026-11-19 |
| k8s-101 | k8s-binder | source | Kubernetes v1.31.0 pkg/scheduler/framework/plugins/defaultbinder/default_binder.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/scheduler/framework/plugins/defaultbinder/default_binder.go | 2026-11-19 |
| k8s-101 | k8s-kubelet | source | Kubernetes v1.31.0 pkg/kubelet/kubelet.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/kubelet.go | 2026-11-19 |
| k8s-101 | k8s-pod-workers | source | Kubernetes v1.31.0 pkg/kubelet/pod_workers.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/pod_workers.go | 2026-11-19 |
| k8s-101 | k8s-pleg | source | Kubernetes v1.31.0 pkg/kubelet/pleg/generic.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/pleg/generic.go | 2026-11-19 |
| k8s-101 | k8s-kuberuntime | source | Kubernetes v1.31.0 pkg/kubelet/kuberuntime/kuberuntime_manager.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/kuberuntime/kuberuntime_manager.go | 2026-11-19 |
| k8s-101 | k8s-kr-container | source | Kubernetes v1.31.0 pkg/kubelet/kuberuntime/kuberuntime_container.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/kuberuntime/kuberuntime_container.go | 2026-11-19 |
| k8s-101 | k8s-kr-linux | source | Kubernetes v1.31.0 pkg/kubelet/kuberuntime/kuberuntime_container_linux.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/kuberuntime/kuberuntime_container_linux.go | 2026-11-19 |
| k8s-101 | k8s-status | source | Kubernetes v1.31.0 pkg/kubelet/status/status_manager.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/status/status_manager.go | 2026-11-19 |
| k8s-101 | k8s-qos-policy | source | Kubernetes v1.31.0 pkg/kubelet/qos/policy.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/kubelet/qos/policy.go | 2026-11-19 |
| k8s-101 | k8s-qos-helper | source | Kubernetes v1.31.0 pkg/apis/core/v1/helper/qos/qos.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/apis/core/v1/helper/qos/qos.go | 2026-11-19 |
| k8s-101 | k8s-cri-api | source | Kubernetes v1.31.0 staging/src/k8s.io/cri-api/pkg/apis/runtime/v1/api.proto | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/cri-api/pkg/apis/runtime/v1/api.proto | 2026-11-19 |
| k8s-101 | k8s-backoff | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/util/flowcontrol/backoff.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/util/flowcontrol/backoff.go | 2026-11-19 |
| k8s-101 | k8s-reflector | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/tools/cache/reflector.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/tools/cache/reflector.go | 2026-11-19 |
| k8s-101 | k8s-fifo | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/tools/cache/delta_fifo.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/tools/cache/delta_fifo.go | 2026-11-19 |
| k8s-101 | k8s-informer | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/tools/cache/shared_informer.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/tools/cache/shared_informer.go | 2026-11-19 |
| k8s-101 | k8s-workqueue | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/util/workqueue/queue.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/util/workqueue/queue.go | 2026-11-19 |
| k8s-101 | k8s-ratelimit | source | Kubernetes v1.31.0 staging/src/k8s.io/client-go/util/workqueue/default_rate_limiters.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/client-go/util/workqueue/default_rate_limiters.go | 2026-11-19 |
| k8s-101 | k8s-create | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/endpoints/handlers/create.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/endpoints/handlers/create.go | 2026-11-19 |
| k8s-101 | k8s-delete | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/endpoints/handlers/delete.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/endpoints/handlers/delete.go | 2026-11-19 |
| k8s-101 | k8s-rest-delete | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/registry/rest/delete.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/registry/rest/delete.go | 2026-11-19 |
| k8s-101 | k8s-registry | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/registry/generic/registry/store.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/registry/generic/registry/store.go | 2026-11-19 |
| k8s-101 | k8s-etcd3 | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/storage/etcd3/store.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/storage/etcd3/store.go | 2026-11-19 |
| k8s-101 | k8s-cacher | source | Kubernetes v1.31.0 staging/src/k8s.io/apiserver/pkg/storage/cacher/cacher.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/staging/src/k8s.io/apiserver/pkg/storage/cacher/cacher.go | 2026-11-19 |
| k8s-101 | k8s-nodelifecycle | source | Kubernetes v1.31.0 pkg/controller/nodelifecycle/node_lifecycle_controller.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/pkg/controller/nodelifecycle/node_lifecycle_controller.go | 2026-11-19 |
| k8s-101 | k8s-tolerations | source | Kubernetes v1.31.0 plugin/pkg/admission/defaulttolerationseconds/admission.go | https://github.com/kubernetes/kubernetes/blob/v1.31.0/plugin/pkg/admission/defaulttolerationseconds/admission.go | 2026-11-19 |
| k8s-101 | linux-memcontrol | source | Linux v6.12 mm/memcontrol.c | https://github.com/torvalds/linux/blob/v6.12/mm/memcontrol.c | 2026-11-19 |
| k8s-101 | linux-oom | source | Linux v6.12 mm/oom_kill.c | https://github.com/torvalds/linux/blob/v6.12/mm/oom_kill.c | 2026-11-19 |
| k8s-101 | containerd-events | source | containerd v1.7.22 pkg/cri/server/events.go | https://github.com/containerd/containerd/blob/v1.7.22/pkg/cri/server/events.go | 2026-11-19 |

## 7. AI の分野（新しい画面）の一次資料（B-33）

AI のレッスン（`src/learn3/lessons/ai-*.js`）を作る前に読み直した資料。1 行 1 資料で、確かめた日と、どこに使ったかを書く。

| レッスン | 資料 | URL | 確かめた日 | 使った所 |
|---|---|---|---|---|
| ai-184 | 総務省・経済産業省「AI 事業者ガイドライン（第 1.2 版）」本編（2026-03-31） | https://www.soumu.go.jp/main_content/001064279.pdf | 2026-12-24 | AI 開発者・AI 提供者・AI 利用者（客などの業務外利用者は含まない）、生成 AI、AI エージェントの意味。1 つの事業者が兼ねる場合があること |
| ai-184 | 総務省「AI ネットワーク社会推進会議」の版の一覧 | https://www.soumu.go.jp/main_sosiki/kenkyu/ai_network/02ryutsu20_04000019.html | 2026-12-24 | 版の日付（1.0 版 2024-04-19、1.1 版 2025-03-28、1.2 版 2026-03-31） |
| ai-184 | Anthropic「Building effective agents」（2024-12-19） | https://www.anthropic.com/engineering/building-effective-agents | 2026-12-24 | 決めた手順の形とエージェントの違い（本文では「ワークフロー」の語は使わない）、人の確認、止める条件 |
| ai-184 | Anthropic「Effective harnesses for long-running agents」（2025-11-26） | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | 2026-12-24 | ハーネスという言葉の使われ方。言葉の定義は書かれていないので、本文に「範囲は使う人によって幅がある」と書いた |
| ai-038 | 産業技術総合研究所「機械学習品質マネジメントガイドライン 第 4 版」の頁（2023-12-12 公開） | https://www.digiarc.aist.go.jp/publication/aiqm/guideline-rev4.html | 2026-12-25 | 版と日付（第 4 版 2023-12-12、4.2.0 版 2024-04-04） |
| ai-038 | 同じガイドラインの 4.2.0 版の PDF | https://www.digiarc.aist.go.jp/publication/aiqm/AIQuality-requirements-rev4.2.0.0113-signed.pdf | 2026-12-25 | 129 頁：追加で学習する時、開発で使った試験のデータで、悪くなっていないかを更新の前に確かめること（高い品質が要る段の要求）。25 頁：リグレッションという言葉の意味 |
| ai-005 | Google「What is Machine Learning?」（Introduction to Machine Learning） | https://developers.google.com/machine-learning/intro-to-ml/what-is-ml | 2026-12-30 | 教師あり（正解つきのデータ）・教師なし（正解なしで型を見つける。まとまりの種類は人が決めない）・強化（行動への報酬か罰）の言い方と、「生成 AI」を加えた 4 つの分け方。頁に更新日は無い |
| ai-005 | Sutton・Barto『Reinforcement Learning: An Introduction』第 2 版の草稿（in progress）1.1 節 | https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf | 2026-12-30 | 強化学習の定義（報酬の数を多くする行動を、教わらず試して見つける）、教師あり・教師なしとの違い、探索と活用。著者の頁（incompleteideas.net）は証明書の誤りで開けなかった |
| ai-005 | JDLA G検定の頁（シラバス G2024#6〜 へのリンク） | https://www.jdla.org/certificate/general/ | 2026-12-30 | 「機械学習の概要」に、教師あり学習・教師なし学習・強化学習があること |
| ai-031 | デジタル庁「オープンデータ基本指針」（2017-05-30 決定、2024-07-05 改正）第 2 章 | https://www.digital.go.jp/resources/open_data | 2026-12-30 | オープンデータの定義と 3 つの条件（営利・非営利を問わず二次利用できる規則・機械で読める・無償）。Word 版の本文で確かめた |
| ai-031 | 国立国語研究所「国語研コーパスの構想」1 コーパスとは／『現代日本語書き言葉均衡コーパス』の頁 | https://kotoba.ninjal.ac.jp/mado/02/02-05/ ／ https://clrd.ninjal.ac.jp/bccwj/ | 2026-12-30 | コーパスの言い方（一定の方針で大量に集め、コンピュータで情報を取り出せるようにした物）。1 億 430 万語・本や雑誌や新聞やブログなどから無作為に選ぶ |
| ai-031 | Google Machine Learning Crash Course「Datasets: Labels」「Data characteristics」「Dividing the original dataset」「Types of bias」 | https://developers.google.com/machine-learning/crash-course/overfitting/labels ほか同じ講座の頁 | 2026-12-30 | 人が付ける印の費用と、複数の人で付けて比べること・決まりを足すこと。データの質（目的に役立ち、信じられる）。訓練・検証・試験の役目と、組の間の重複を消すこと。見本の選び方の偏り |
| ai-031 | scikit-learn 1.10.0「Common pitfalls and recommended practices」「Imputation of missing values」 | https://scikit-learn.org/stable/common_pitfalls.html ／ https://scikit-learn.org/stable/modules/impute.html | 2026-12-30 | データリーケージ（予測の時に手に入らない情報を、作る時に使うこと）。先に分ける。試験データで平均を出さない。欠損値は、外すか補う |
| ai-031 | 大和総研「アノテーションとは」（2023-04-14） | https://www.dir.co.jp/world/entry/solution/annotation | 2026-12-30 | アノテーションの言い方（教師あり学習で、データに正解の印を付ける作業） |
| ai-063 | scikit-learn 1.10.0「Nearest Neighbors」 | https://scikit-learn.org/stable/modules/neighbors.html | 2026-12-30 | k 近傍法の決め方（近い k 件の多数決）、kd-tree の分け方と「項目が 20 より少ない時に速い」、次元の呪い |
| ai-063 | scikit-learn 1.10.0「DistanceMetric」「Cosine similarity」 | https://scikit-learn.org/stable/modules/generated/sklearn.metrics.DistanceMetric.html ／ https://scikit-learn.org/stable/modules/metrics.html | 2026-12-30 | ユークリッド・マンハッタン・Lp（minkowski）・マハラノビス距離の式、コサイン類似度の式（向きの間の角の余弦） |
| ai-063 | scikit-learn 1.10.0「Covariance estimation」 | https://scikit-learn.org/stable/modules/covariance.html | 2026-12-30 | マハラノビス距離で外れた物を見分けること、外れた物が混ざると散らばり方がずれること |
| ai-063 | Malkov・Yashunin「Hierarchical Navigable Small World graphs」（arXiv 1603.09320） | https://arxiv.org/abs/1603.09320 | 2026-12-30 | 近似最近傍を、近い物どうしをつないだ線をたどって探す形 |
| ai-010 | scikit-learn 1.10.0「Metrics and scoring」 | https://scikit-learn.org/stable/modules/model_evaluation.html | 2026-12-30 | 混同行列は行が本当の種類・列が答え（逆の資料もある）、適合率 tp/(tp+fp)・再現率 tp/(tp+fn)、F は調和平均、マクロ平均は種類ごとに同じ重さ・マイクロ平均は 1 件ずつ同じ重さ、全部の種類を入れた時のマイクロ平均は正解率と同じ |
| ai-010 | Google Machine Learning Crash Course「Accuracy, recall, precision」 | https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall | 2026-12-30（頁に版・更新日の記載なし） | 陽性 1% なら全部陰性と答えても正解率 99%、境目を上げると偽陽性が減り偽陰性が増えやすい、陽性と 1 度も答えないと適合率は計算できない |
| ai-010 | Google Machine Learning Crash Course「ROC and AUC」 | https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc | 2026-12-30（頁に版・更新日の記載なし） | ROC の縦と横、AUC は陽性の方が高い点になる確率、0.5 はでたらめ・1.0 は完全、偏りが大きい時は適合率-再現率の曲線も見る、損で境目を選ぶ |
| ai-092 | scikit-learn 1.10.0「Feature extraction」 | https://scikit-learn.org/stable/modules/feature_extraction.html | 2026-12-30 | BoW は分ける・数える・重み付けで、語の位置を捨てる。TF-IDF は tf × idf（この道具の idf は log((1+n)/(1+df))+1 で、教科書と少し違う）。どの文書にもある語は情報が少ない。元は検索のための重み |
| ai-092 | scikit-learn 1.10.0「Preprocessing data」 | https://scikit-learn.org/stable/modules/preprocessing.html | 2026-12-30 | ワンホットは、1 つだけが 1 で残りが 0 |
| ai-092 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）2・3・11・19・20 章 | https://web.stanford.edu/~jurafsky/slp3/ | 2026-12-30 | 形態素は意味を持つ最小の単位、n-gram は n 語の並び、idf ＝ log10(N/df)、全部に出る語は 0、tf は対数を使う形も多い、語が同じでないと見つからない問題、構文のあいまいさと係り受け |
| ai-092 | MeCab（0.996） | https://taku910.github.io/mecab/ | 2026-12-30 | 日本語の形態素解析。辞書と品詞を使い、語を辞書に足せる |
| ai-093 | Mikolov ほか「Efficient Estimation of Word Representations in Vector Space」（2013-01、v3 2013-09） | https://arxiv.org/abs/1301.3781 | 2026-12-30 | CBOW はまわりの語から今の語、スキップグラムは今の語からまわりの語を当てる。王 − 男 ＋ 女 に一番近いのは女王。300・640 次元などで実験 |
| ai-093 | Mikolov ほか「Distributed Representations of Words and Phrases…」（2013-10） | https://arxiv.org/abs/1310.4546 | 2026-12-30 | ネガティブサンプリング。はずれの数は、小さいデータで 5〜20、大きいデータで 2〜5。はずれは出る回数の 3/4 乗に比例して選ぶ |
| ai-093 | Bojanowski ほか「Enriching Word Vectors with Subword Information」（2016-07、v2 2017-06） | https://arxiv.org/abs/1607.04606 | 2026-12-30 | fastText。語を < と > で囲み、3〜6 字の並びと語そのものの並びを足す。練習に無い語も作れる |
| ai-093 | word2vec の作者の手引き | https://code.google.com/archive/p/word2vec/ | 2026-12-30 | スキップグラムは遅いが、まれな語に強い。CBOW は速い。見る幅は、スキップグラム約 10・CBOW 約 5 |
| ai-093 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）5 章 | https://web.stanford.edu/~jurafsky/slp3/ | 2026-12-30 | 語の計算は、使った語を除いて探す必要があり、得意でない関係もある。文の偏りも写る。1 つの語に並びは 1 つ |
| ai-020 | Vaswani ほか「Attention Is All You Need」（2017-06、v7 2023-08） | https://arxiv.org/abs/1706.03762 | 2026-12-30 | 機械翻訳のために作られた。softmax(QKᵀ/√d)V。割るのは、内積が大きくなって softmax の勾配がとても小さくなるのを防ぐため。8 ヘッド・512 個を 64 個ずつ（計算の量は 1 ヘッドとほぼ同じ）。エンコーダ・デコーダ各 6 層。先の語は −∞ にして隠す。位置の印は sin と cos で、練習で決める方法とほぼ同じ結果。Self-Attention は順番待ちが 1 回、RNN は語の数だけ。1 層の計算の量は語の数の 2 乗に比例 |
| ai-020 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）7 章 | https://web.stanford.edu/~jurafsky/slp3/7.pdf | 2026-12-30 | LLM の標準の形が Transformer。まわりの語で語の表し方が変わる。クエリ・キー・バリューの役。位置を回して入れる方法（RoPE）もある |
| ai-023 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）1・3・7 章 | https://web.stanford.edu/~jurafsky/slp3/ | 2026-12-30 | LLM は次のトークンを当てる網。トークンは語か語の一部。自己回帰の生成、温度の設定、ゼロショット・フューショット。パープレキシティは確率の逆数の N 乗根で、小さいほどよく、同じ語彙でだけ比べられ、試験の文を練習に使わない。文脈の長さは数十万トークン（百万単位もある）。見くらべる計算は長さの 2 乗 |
| ai-023 | Chowdhery ほか「PaLM」（2022-04、v5 2022-10-05） | https://arxiv.org/abs/2204.02311 | 2026-12-30 | 540B・62B・8B の 3 つ。7800 億トークンで練習。デコーダだけの Transformer。BIG-bench の課題の約 25% で、62B から 540B に急な伸び |
| ai-023 | Liu ほか「Pre-train, Prompt, and Predict」（2021-07） | https://arxiv.org/abs/2107.13586 | 2026-12-30 | プロンプトベース学習の定義。仕事を、空いた所に語を入れる形に直す。頼みを表す数の並びを練習で決める方法もある |
| ai-023 | Holtzman ほか「The Curious Case of Neural Text Degeneration」（2019、v2 2020-02） | https://arxiv.org/abs/1904.09751 | 2026-12-30 | 一番の語だけを選ぶと、味気なく、同じ言い回しをくり返す |
| ai-023 | Hoffmann ほか「Training Compute-Optimal Large Language Models」（2022-03） | https://arxiv.org/abs/2203.15556 | 2026-12-30 | 計算をむだなく使うには、大きさと練習のトークンを同じ割合で増やす（大きさが 2 倍なら、トークンも 2 倍） |
| ai-023 | Brown ほか「Language Models are Few-Shot Learners」（2020、v4 2020-07-22） | https://arxiv.org/abs/2005.14165 | 2026-12-30 | 自己回帰の LLM。見本をいくつか見せて頼む（要約だけ読んだ） |
| ai-095 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）4・11・13 章 | https://web.stanford.edu/~jurafsky/slp3/ | 2026-12-31 | 感情分析の定義。質問応答は、資料を渡す形と渡さない形。点は、完全一致と語の F 値。機械翻訳は対訳で練習し、忠実さと自然さを分けて人が見る |
| ai-095 | Papineni ほか「BLEU」（2002） | https://aclanthology.org/P02-1040.pdf | 2026-12-31 | 続いた語の並びの適合率。同じ語は人の訳にある数まで。短すぎる訳は点を下げる。1 文ごとの点は人の採点とずれるので、たくさんの文で見る |
| ai-095 | Lin「ROUGE」（2004） | https://aclanthology.org/W04-1013.pdf | 2026-12-31 | 人の要約の語の並びが、どれだけ残ったか（再現率）。BLEU は適合率が元 |
| ai-095 | Rajpurkar ほか「SQuAD」（2016） | https://arxiv.org/abs/1606.05250 | 2026-12-31 | 答えが、文章の中の一続きの部分になる質問応答 |
| ai-095 | Pang・Lee・Vaithyanathan「Thumbs up?」（2002） | https://aclanthology.org/W02-1011.pdf | 2026-12-31 | 映画の感想の良い・悪いは、話題で分けるより難しい。悪い語が無い悪口がある |
| ai-095 | Maynez ほか「On Faithfulness and Factuality in Abstractive Summarization」（2020） | https://arxiv.org/abs/2005.00661 | 2026-12-31 | 試した全てのモデルの要約に、元の文書に無い内容がかなりの量で混ざる |
| ai-111 | Ouyang ほか「Training language models to follow instructions with human feedback」（2022-03） | https://arxiv.org/abs/2203.02155 | 2026-12-31 | 3 つの段：人が書いた手本で練習（約 1.3 万の頼み）→ 答えを人が順位付けし、点を付けるモデルを作る（3.3 万）→ その点が上がるように練習（3.1 万）。約 40 人。大きさ 13 億の物の答えが、1750 億の元のモデルより好まれた。資料に無い事を書く割合は 41% → 21%。単純な誤りや、前提の誤った質問への弱さは残る。好みは、選んだ人たちの好み |
| ai-111 | DeepSeek-R1（2025-01） | https://arxiv.org/abs/2501.12948 | 2026-12-31 | 確かめられる正解で点を付ける強化学習だけで、見直しや確かめのある考え方が育つ。点を付けるモデルの穴を突く答え（報酬のごまかし）が出る。文章を書くような、正解を決めにくい仕事には、人の付けた見本も使う。数学の試験（AIME 2024）の正解は、鍛える前の 15.6% から 77.9%。簡単な問いで考えすぎる事が残る（2026-01-04 の v2 の本文で確かめた） |
| ai-111 | Jurafsky・Martin「Speech and Language Processing」第 3 版の草稿（2026-08-19 版）8 章 | https://web.stanford.edu/~jurafsky/slp3/8.pdf | 2026-12-31 | 事前学習だけの物（ベースモデル）は、頼みに答えず、似た質問を続けた例。その後の段は、指示チューニング（正解つき。ふつう多くても数百万の例。答えの所だけを当てさせる）・好みに合わせる・確かめられる正解で鍛える、の 3 つ。好みは、作り方を知らなくても選べる。選ばれやすさは、2 つの点の差で決まる。元から離れすぎる分を点から引く。報酬モデルを作らない方法もある |
| ai-112 | Claude の料金の公式の頁 | https://platform.claude.com/docs/en/about-claude/pricing | 2026-12-31 | 今のモデルは、どれも出力の単価が入力の 5 倍。キャッシュの書き込みは入力の 1.25 倍（5 分）・2 倍（1 時間）、読み出しは 0.025〜0.1 倍。まとめて後で処理すると 50% 引き。読ませる長さが 10 万トークンを超えると単価が上がるモデルがある |
| ai-112 | Claude のキャッシュの公式の頁 | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | 2026-12-31 | 始まりからの一致で効く。初めの設定で 5 分（使うたびに延びる）。512・1,024 などの下限より短い文は対象外 |
| ai-112 | Claude の長さの上限・トークンの数え方の公式の頁 | https://platform.claude.com/docs/en/build-with-claude/context-windows ・ https://platform.claude.com/docs/en/build-with-claude/token-counting | 2026-12-31 | 窓は、答えと考えた分も含む。会話は前の分が積み上がる。読む分だけで超えると受け付けない。長いほど正しさと思い出す力が落ちる。考えた分は出力として請求。数える道具の数は見積もり。新しい分け方では、同じ文が約 30% 多い |
| ai-112 | Gemini API の料金・トークンの公式の頁 | https://ai.google.dev/gemini-api/docs/pricing ・ https://ai.google.dev/gemini-api/docs/tokens | 2026-12-31 | 出力の単価は「考えた分を含む」。多くは入力の 5 倍、4 倍や約 8 倍の物もある。2027-01-01 から単価が 2 倍になるモデルがある。英語で 1 トークンは約 4 文字。約 100 万トークンの窓を、入力・考えた分・出力で分け合う物と、入力と出力の上限が別の物がある |
| ai-112 | OpenAI の推論モデル・キャッシュ・トークンの公式の頁 | https://platform.openai.com/docs/guides/reasoning ・ https://platform.openai.com/docs/guides/prompt-caching ・ https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them | 2026-12-31 | 考えた分は見えないが、窓を使い、出力として請求。キャッシュは何もしなくても効き、始まりの全部の一致が要る。変わらない物を前、時刻などは後ろ。トークンの数は、モデルと言葉で違う |
| ai-040 | Claude の誤り・API の概要の公式の頁 | https://platform.claude.com/docs/en/api/errors ・ https://platform.claude.com/docs/en/api/overview | 2026-12-31 | 400＝書き方、401＝鍵、403＝許し、429＝上限、500・504・529＝受ける側。部品は初めから 2 回まで送り直し、`retry-after` があればその秒、無ければ間を延ばす。200 の後でも、少しずつ受け取る途中に誤りが来る事がある。返事に受付番号が付く |
| ai-040 | Claude のレート制限・少しずつ受け取る形・認証の公式の頁 | https://platform.claude.com/docs/en/api/rate-limits ・ https://platform.claude.com/docs/en/build-with-claude/streaming ・ https://platform.claude.com/docs/en/manage-claude/authentication | 2026-12-31 | 1 分の件数・読む分・書く分で上限。急に増やすと、上限の中でも 429。額の上限の 429 は `retry-after` が無く、待っても通らない。鍵を置かず、短い時間だけ使える許しと交換する方法がある |
| ai-040 | OpenAI の誤り・上限・鍵の守り方の公式の頁 | https://platform.openai.com/docs/guides/error-codes ・ https://platform.openai.com/docs/guides/rate-limits ・ https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety | 2026-12-31 | 429・503 は間を倍に延ばし、ずれを足して送り直す（部品は 2 回まで）。断られた頼みも 1 分の上限に入る事がある。鍵は、客の側の画面に置かず、コードの置き場に入れず、環境変数を使う |
| ai-040 | Gemini API の鍵の公式の頁 | https://ai.google.dev/gemini-api/docs/api-key | 2026-12-31 | 鍵はパスワードと同じに扱う。もれると、使える量を他人に使われ、思わぬ請求が来る。環境変数を勧める |
| ai-040 | HTTP の仕様（RFC 6585・RFC 9110） | https://www.rfc-editor.org/rfc/rfc6585 ・ https://www.rfc-editor.org/rfc/rfc9110 | 2026-12-31 | 429 は「決まった時間に頼みが多すぎる」。`Retry-After` は待つ秒か時刻 |
| ai-040 | OWASP の秘密情報の管理の手引き・AWS の「Timeouts, retries, and backoff with jitter」（2019-12-05） | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html ・ https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | 2026-12-31 | 環境変数は、記録や止まった時の写しに出る事があるので、本番は保管庫がよい。一斉の送り直しを避けて、ずれを足す。2 回すると困る仕事は、2 回目を無しにできる作りにする |
| ai-113 | Claude の指示の書き方の公式の頁 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | 2026-12-31 | はっきり具体的に書き、わけも添える。仕事を知らない同僚に見せて確かめる。例は 3〜5 個、種類をちらし、印で囲む。役割は 1 文でも効く。「しない」より「する」を書く。頼みを分けるのは、途中を見たい時や決まった順で進めたい時 |
| ai-113 | OpenAI の指示の書き方の公式の頁 | https://platform.openai.com/docs/guides/prompt-engineering | 2026-12-31 | 作る側の指示は、客の文より優先される。例を入れて新しい仕事を教える（few-shot）。答えは毎回同じとは限らない。モデルの版を固定し、採点を作って比べる |
| ai-113 | Gemini の指示の作り方の公式の頁 | https://ai.google.dev/gemini-api/docs/prompting-strategies | 2026-12-31 | 例を入れる事を勧める。条件と答えの形を書く。大きな頼みは、分けてつなぐ |
| ai-113 | 形を決めて返させる働きの公式の頁（Claude・OpenAI） | https://platform.claude.com/docs/en/build-with-claude/structured-outputs ・ https://platform.openai.com/docs/guides/structured-outputs | 2026-12-31 | 形を渡して、その形で返させる。断った時や、長さの上限で切れた時は、形に合わない事がある |
| ai-113 | OWASP の LLM07:2025 System Prompt Leakage | https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/ | 2026-12-31 | システムプロンプトを、秘密の置き場や守りの仕組みとして使わない。鍵や接続の情報を入れない |
| ai-113 | 論文「Language Models are Few-Shot Learners」（2020 年） | https://arxiv.org/abs/2005.14165 | 2026-12-31 | 重みを変えずに、頼みの文の中の例だけで仕事を伝える。例が無い物を zero-shot、少しの例を few-shot と呼ぶ |
| ai-251 | 総務省「RPA（働き方改革：業務自動化による生産性向上）」（M-ICT ナウ） | https://www.soumu.go.jp/menu_news/s-news/02tsushin02_04000043.html | 2026-12-31 | RPA は、人がする定型的なパソコン操作をソフトのロボットで自動化する物。クラス 1（定型業務）の RPA は、その都度考えて判断する作業は難しい。クラス 2 は AI と合わせ、非定型業務の一部まで。数の調べは 2017 年の物なので使わない |
| ai-251 | 英国 NCSC「The hidden risks of shadow AI」（2026-09-07） | https://www.ncsc.gov.uk/blogs/the-hidden-risks-of-shadow-AI | 2026-12-31 | シャドー AI は、組織が認めた仕組みと手続きに入っていない AI の使用で、シャドー IT の 1 つ。個人向けの AI に入れた情報は、残され、サービスの改善に使われる事がある。無くすのではなく危険を減らす事を目標にし、使うわけを知り、代わりを用意する。「知らない物は、管理できない」 |
| ai-251 | 道具を配る側の「使う・広げる・自分で作る」の比べ方の公式の頁（Microsoft Learn） | https://learn.microsoft.com/en-us/training/modules/introduction-microsoft-ai-agent-solutions/6-choose-your-agent-solution | 2026-12-31 | 手間は、使う＜広げる＜自作。使うは、まとめ・下書き・問いへの答え。自作は、守り・個人情報・決まりの確かめを自分で受け持つ。社員の規程への質問は、低コードの例に挙がる |
| ai-251 | 部品をつなぐ道具と、画面の操作の自動化の公式の頁（Microsoft Learn） | https://learn.microsoft.com/en-us/power-automate/flow-types ・ https://learn.microsoft.com/en-us/power-automate/desktop-flows/introduction ・ https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio | 2026-12-31 | 部品を並べて流れを作り、届いた時・押した時・時刻で動く。画面の操作の自動化は RPA で、画面の部品・絵・座標で操作し、古い道具にも使う。人の確かめを流れに入れられる |
| ai-251 | 持ち主がいなくなった流れの公式の頁（Microsoft Learn） | https://learn.microsoft.com/en-us/troubleshoot/power-platform/power-automate/flow-management/manage-orphan-flow-when-owner-leaves-org | 2026-12-31 | 作った人が辞め、その人の接続を使う流れは、失敗する事がある。管理者が見つけ、共同の持ち主を付ける |
| ai-251 | OWASP Citizen Development Top 10 | https://owasp.org/www-project-citizen-development-top-10/ | 2026-12-31 | 専門でない人が作る道具（ノーコード・AI によるコード・エージェント）の危険をまとめる企画。頁では考え方だけを確かめた（10 項目の中身は PDF で、本文には使わない） |
| ai-251 | 決めた時刻に頼みをくり返す働きの公式の頁（OpenAI） | https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt | 2026-12-31 | 頁を読んだ。既製の製品にも、1 回だけ・くり返しの頼みを決めた時刻に動かし、変化を見張り、対応した出来事に反応する働きがある。使えるかは契約と版による |
| ai-041 | JSON の決まり（RFC 8259。2017 年 12 月） | https://www.rfc-editor.org/rfc/rfc8259.html | 2026-12-31 | 頁を読んだ。プログラムの言葉に依らない、文字で書くデータの形。名前と値の組を { } で囲み、名前は " で囲む。組の順に意味は無いとする道具がある。同じ名前は 1 回だけにする。値の種類は、文字・数・はい／いいえ・null・並び・組の集まり |
| ai-041 | JSON Schema の公式の説明 | https://json-schema.org/overview/what-is-jsonschema ・ https://json-schema.org/understanding-json-schema/reference/object ・ https://json-schema.org/understanding-json-schema/reference/enum | 2026-12-31 | 頁を読んだ。JSON の形の決まりを JSON で書く。項目ごとの型、必ず要る項目（required）、ほかの項目を許さない（additionalProperties）、選ぶ物（enum） |
| ai-041 | 構造化出力の公式の頁（Claude。困った時・形の決まりの頁も） | https://platform.claude.com/docs/en/build-with-claude/structured-outputs | 2026-12-31 | 頁を読んだ。形に合う字だけを選ばせる。長さの上限で切れた答えと、断りの答えは、形に合わない事がある。値が無いかもしれない項目は null を許す（許さないと、作る事がある）。文字の長さの決まりは受け取るが守らせない。数の範囲は 400 の誤りで断る。初めての形は準備で遅い |
| ai-041 | 構造化出力の公式の頁（OpenAI） | https://platform.openai.com/docs/guides/structured-outputs | 2026-12-31 | 頁を読んだ。JSON モードが守るのは JSON として読める事だけ。構造化出力は、スキーマの形まで守る。数の範囲と字の長さも使える（追加で学習させたモデルを除く）。断りと途中切れは残る。業務の決まりは自分で調べる |
| ai-041 | 構造化出力の公式の頁（Gemini） | https://ai.google.dev/gemini-api/docs/structured-output | 2026-12-31 | 頁を読んだ。形が正しくても、中身が正しいとは限らないので、使う側で確かめる。使えるのはスキーマの一部（数の範囲は使え、字の長さは無視する）。大きすぎる・深すぎる形は断られる事がある |
| ai-192 | 画像の公式の頁（Claude） | https://platform.claude.com/docs/en/build-with-claude/vision | 2027-01-01 | 頁を読んだ。画像は縦横 28 画素の升目 1 つが 1 トークン（⌈幅/28⌉×⌈高さ/28⌉）。大きすぎる画像は縮める。低い画質・回転・200 画素未満で誤りが出る。個数はおおよそ。人の名前当ては断る。CT・MRI の診断向けでない。大事な使い道では必ず確かめる |
| ai-192 | PDF の公式の頁（Claude） | https://platform.claude.com/docs/en/build-with-claude/pdf-support | 2027-01-01 | 頁を読んだ。頁ごとの画像と、取り出した文字の両方を渡す。頁は上を上に |
| ai-192 | 画像の公式の頁（OpenAI） | https://developers.openai.com/api/docs/guides/images-vision | 2027-01-01 | 頁を読んだ。医療の画像に向かない。ラテン文字でない字・小さい字・回転・線の種類の違うグラフが苦手。個数はおおよそ。升目は 32 画素 |
| ai-192 | 画像と書類の公式の頁（Gemini） | https://aistudio.google.com/docs/image-understanding ・ https://aistudio.google.com/docs/document-processing | 2027-01-01 | 頁を読んだ。正しい向き、ぼけない画像を渡す。細かい字は解像度を上げる |
| ai-192 | 図表を読む力の測り方（CharXiv。2024 年） | https://arxiv.org/abs/2406.18521 | 2027-01-01 | 頁を読んだ。図 2,323 枚。考える問いで、その時の最良が 47.1%、人が 80.5% |
| ai-192 | 適格請求書に書く事・端数（国税庁 No.6625・No.6371。令和 8 年 4 月 1 日現在） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6625.htm ・ https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6371.htm | 2027-01-01 | 頁を読んだ。書く事の一覧。端数は 1 枚につき税率ごとに 1 回、丸め方は任意。令和 9 年 4 月 1 日から 2 年間、飲食料品の税率が下がるので、例は 10% の品だけにした |
| ai-114 | 誤りを減らす公式の頁（Claude） | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | 2027-01-01 | 頁を読んだ。事実と違う文・渡した文脈と食い違う文を書く事がある。「分からない」と言ってよいと書く、元の文を抜き出させる、根拠を付けさせ、見つからない文は取り下げさせる、何度か走らせて比べる、渡した資料だけに限る。減るが、無くならない。大事な情報は必ず確かめる |
| ai-114 | 根拠の場所を付ける機能の公式の頁（Claude） | https://platform.claude.com/docs/en/build-with-claude/citations | 2027-01-01 | 頁を読んだ。付いた場所は、渡した資料の中に本当にある場所を指すと保証する。中身が答えと合うかの保証ではない |
| ai-114 | モデルの一覧の公式の頁（Claude） | https://platform.claude.com/docs/en/about-claude/models/overview | 2027-01-01 | 頁を読んだ。「知識が確かな所まで」と「学んだ文の最後」を分けて書く |
| ai-114 | 検索を使う公式の頁（Gemini） | https://ai.google.dev/gemini-api/docs/google-search | 2027-01-01 | 頁を読んだ。知識の期限より後の事を、今の頁を探して答え、出典を付ける |
| ai-114 | 誤りが起きるわけの論文と、出した会社の説明（2025 年） | https://arxiv.org/abs/2509.04664 ・ https://openai.com/index/why-language-models-hallucinate/ | 2027-01-01 | 要旨と説明の頁を読んだ。学び方と試験の点の付け方が、当てる事をほめる。短い事実を聞く試験で、答えない 52%・正解 22%・誤り 26% と、答えない 1%・正解 24%・誤り 75%。誕生日は 365 分の 1。答えの決まらない問いがあるので、正解は 100% にならない。答えを控えれば誤りは避けられる |
| ai-114 | 米国の標準の機関の文書（NIST AI 600-1。2024 年 7 月） | https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf | 2027-01-01 | 2.2 と 2.7 を読んだ。「作話」と呼び、ありそうな語を当てる作りの、自然な結果とする。渡した物や前の文と食い違う出力も含む。作った出典やわけも含む。機械への頼りすぎにも触れる |
| ai-114 | 米国の裁判所の命令（2023 年 6 月 22 日） | https://www.nhd.uscourts.gov/sites/default/files/pdf/Mata-v-Avianca-sanctions-order.PDF | 2027-01-01 | 命令を読んだ。AI の作った無い判例を出し、5,000 ドルを命じられた。AI に本物かと聞くと、ある、と答えた。人と会社の名前は画面に出さない |
| ai-114 | 判例を探す専門の道具を測った論文（2024 年） | https://arxiv.org/abs/2405.20362 | 2027-01-01 | 要旨を読んだ。資料を探して答える道具でも、17〜33% で誤り。一般の対話の道具より少ない |
| ai-193 | ガードレールの公式の頁（Amazon Bedrock） | https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html ・ https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-how.html | 2027-01-01 | 頁を読んだ。入力を先に調べ、止めたら決めた文を返し、モデルは動かさず、その費用もかからない。通ったら、出力を調べ、決めた文に替えるか、隠す |
| ai-193 | 強さの公式の頁（Amazon Bedrock） | https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-content-filters-overview.html | 2027-01-01 | 頁を読んだ。危ない見込みを 4 段に分ける。強い設定ほど、見込みの低い物まで止める |
| ai-193 | 個人の情報を隠す公式の頁（Amazon Bedrock） | https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-sensitive-filters.html | 2027-01-01 | 頁を読んだ。全部を止めるか、種類の名前に置き替える。見込みで見つけるので、前後の文に左右される。形の決まりも足せる |
| ai-193 | 安全の設定の公式の頁（Gemini） | https://aistudio.google.com/docs/safety-settings | 2027-01-01 | 頁を読んだ（ai.google.dev から転送）。重さではなく、見込みで止める。追加の見張りは、初めは切 |
| ai-193 | 見張りを足すソフトの公式の頁（OpenAI Agents SDK） | https://openai.github.io/openai-agents-python/guardrails/ | 2027-01-01 | 頁を読んだ。同時に動かすと速いが、止める前に費用がかかる事がある。先に調べれば、動かない。出口の見張りは、必ず答えの後 |
| ai-193 | 内容を見分ける公式の頁（Claude） | https://platform.claude.com/docs/en/about-claude/use-case-guides/content-moderation | 2027-01-01 | 頁を読んだ。危なさを段に分け、高い物は自動で止め、真ん中が多い人は、人が見る。適合率と再現率で測る |
| ai-193 | 破らせる頼みを防ぐ公式の頁（Claude） | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks | 2027-01-01 | 頁を読んだ。軽いモデルで先に見分ける、道具の結果も調べる、何度も試す人を止める、権限を小さくする |
| ai-193 | 攻撃の一覧（OWASP LLM01:2025） | https://genai.owasp.org/llmrisk/llm01-prompt-injection/ | 2027-01-01 | 頁を読んだ。直接と、資料に隠す間接がある。確実に防ぐ方法があるかは、はっきりしない。権限を小さくする、重い操作は人が許す、攻めて試す |
| ai-193 | 見張りのモデルの報告（Anthropic。2025 年 2 月） | https://www.anthropic.com/research/constitutional-classifiers | 2027-01-01 | 頁を読んだ。機械で作った頼み 1 万で、通った割合が 86% から 4.4% へ。断る割合は 0.38 ポイント増（統計の上では差と言えない）、計算は 23.7% 増 |
| ai-193 | 次の作りの報告（Anthropic。2026 年 1 月） | https://www.anthropic.com/research/next-generation-constitutional-classifiers | 2027-01-01 | 頁を読んだ。計算はおよそ 1% 増、害の無い質問を断った割合は 0.05% |
| ai-193 | 断りすぎを測る論文（XSTest。2023 年） | https://arxiv.org/abs/2308.01263 | 2027-01-01 | 要旨を読んだ。安全な質問 250 と、危ない質問 200。危ない文と似た語が出るだけで、安全な質問を断る LLM がある |
| ai-115 | 提供終了の公式の頁（Claude） | https://platform.claude.com/docs/en/about-claude/model-deprecations | 2027-01-01 | 頁を読んだ。公開したモデルは 60 日以上前に知らせる。終了後の頼みは失敗する。使う場所（クラウド）ごとに日が違う。前もって新しい物で試す |
| ai-115 | 提供終了の公式の頁（OpenAI） | https://developers.openai.com/api/docs/deprecations | 2027-01-01 | 頁を読んだ。一般のモデルは 6 か月以上、特別版は 3 か月以上、プレビューはもっと短い例がある。メールと頁で知らせる |
| ai-115 | 提供終了の公式の頁（Gemini） | https://aistudio.google.com/docs/deprecations ・ https://aistudio.google.com/docs/changelog | 2027-01-01 | 頁を読んだ。正式な版でも、2026-10-13 に出て、12-15 から次のモデルへ自動で回された物がある（約 2 か月）。一部は、自動で新しいモデルへ回す。効く設定が変わり、エラーになる形もある |
| ai-115 | 選び方の公式の頁 | https://platform.claude.com/docs/en/about-claude/models/choosing-a-model ・ https://developers.openai.com/api/docs/guides/model-selection ・ https://platform.claude.com/docs/en/models/overview | 2027-01-01 | 頁を読んだ。能力・速さ・費用で見る。小さい物から始める道と、大きい物から始める道がある。自社の問いで試す |
| ai-115 | 計算する国と置く国の公式の頁 | https://platform.claude.com/docs/en/manage-claude/data-residency ・ https://developers.openai.com/api/docs/guides/data-residency ・ https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html | 2027-01-01 | 頁を読んだ。計算する国の初めの設定が「どこでも」の例がある。置く国は別の設定。国を決めると 1 割増しの例、選べるモデルが減る例、申し込みが要る例がある |
| ai-115 | 送った文の扱いの公式の頁（OpenAI） | https://developers.openai.com/api/docs/guides/your-data | 2027-01-01 | 頁を読んだ。API の文は、許さない限り学習に使わない。見張りの記録は、ふつう最長 30 日（法律などで長くなる事がある） |
| ai-115 | 個人情報保護委員会の Q&A 10-25・7-53 | https://www.ppc.go.jp/all_faq_index/faq1-q10-25 ・ https://www.ppc.go.jp/all_faq_index/faq1-q7-53 | 2027-01-01 | 頁を読んだ。外国のクラウドに個人のデータを置く時は、その国の制度などを調べ、守りを決める。クラウドの会社が中身を扱うかで、「渡した」に当たるかが変わる |
| ai-115 | 公開モデルの利用条件（4 種） | https://www.apache.org/licenses/LICENSE-2.0.txt ・ https://www.llama.com/llama3_3/license/ ・ https://huggingface.co/LGAI-EXAONE/EXAONE-4.0-32B/raw/main/LICENSE ・ https://ai.google.dev/gemma/terms （ https://ai.google.dev/gemma/docs/gemma_4_license ） | 2027-01-01 | 頁を読んだ。広く許す物、名前の表示・禁じた使い道・とても大きな会社は別の許しが要る物、仕事に使うには別の契約が要る物がある。同じ名前のモデルでも、版で条件が変わる |
| ai-115 | 公開モデルの要る機械（gpt-oss。2025 年） | https://github.com/openai/gpt-oss | 2027-01-01 | 頁を読んだ。小さい物は 16 GB、大きい物は 80 GB のメモリで動く |
| ai-115 | オープンソース AI の定義 1.0（2024 年） | https://opensource.org/ai/open-source-ai-definition | 2027-01-01 | 頁を読んだ。使う・調べる・直す・配るの自由が要る。重みを配るだけでは、当たらない |
| ai-115 | 予備へ替える仕組みの公式の頁（LiteLLM） | https://docs.litellm.ai/docs/proxy/reliability | 2027-01-01 | 頁を読んだ。失敗した時、決めた順に別のモデルへ替える |
| ai-046 | 評価の作り方の公式の頁（Claude） | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | 2027-01-01 | 頁を読んだ。基準は具体的で測れる物にし、問いは本番の割合に似せ、端の例も入れる。採点はプログラム → LLM → 人の順に考える。LLM の採点は、信頼できるか確かめてから広げる |
| ai-046 | 評価の進め方の公式の頁（OpenAI） | https://developers.openai.com/api/docs/guides/evaluation-best-practices | 2027-01-01 | 頁を読んだ。変えるたびに同じ問いを流し、感じで決めない。人の採点と照らす。LLM の採点には、並べた順と長さのくせがある。問いを増やし続ける |
| ai-046 | 評価の窓口の終了の公式の頁（OpenAI） | https://developers.openai.com/api/docs/guides/evals ・ https://developers.openai.com/api/docs/guides/graders | 2027-01-01 | 頁を読んだ。評価の API と画面は 2026-11-30 に、採点の口は 2026-12-15 に終わった。移す手順がある |
| ai-046 | エージェントの評価の解説（2026-01-09） | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2027-01-01 | 頁を読んだ。本物の失敗から 20〜50 問で始めてよい。回帰の問いは、ほぼ 100% を求める。2 人の専門家が同じ合否になる問いにする。75% の物が 3 回とも合格するのは約 42%。採点の方の誤りもあるので、記録を読む |
| ai-046 | LLM による採点の論文（2023 年） | https://arxiv.org/abs/2306.05685 | 2027-01-01 | 頁を読んだ。強い LLM の採点と人の一致は 80% を超え、人どうしと同じくらい。順・長さのくせがある。順を入れ替えて 2 回聞く |
| ai-046 | 自分の答えに甘いくせの論文（2024 年） | https://arxiv.org/abs/2404.13076 | 2027-01-01 | 頁を読んだ。LLM は、自分の書いた文を見分け、高く付ける事がある |
| ai-046 | 評価の統計の報告（2024 年） | https://www.anthropic.com/research/statistical-approach-to-model-evals | 2027-01-01 | 頁を読んだ。点に標準誤差を添える。似た問いはまとめて扱う。同じ問いどうしの差で比べる |
| ai-046 | 別の LLM で採点する公式の頁（Bedrock） | https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation-judge.html | 2027-01-01 | 頁を読んだ。別の LLM が、点とわけを付ける |
| ai-046 | 自動で流して止める公式の頁（promptfoo） | https://www.promptfoo.dev/docs/integrations/ci-cd/ | 2027-01-01 | 頁を読んだ。変えるたびに自動で流し、合格の割合が線より低いと止められる |
| ai-042 | RAG の最初の論文（2020 年） | https://arxiv.org/abs/2005.11401 | 2027-01-01 | 頁を読んだ。百科事典の索引から探して答え、質問に答える試験 3 つで一番の点。出典を示す事と知識の更新は、重みだけでは難しい |
| ai-042 | 答えを正しくする公式の案内（OpenAI） | https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy | 2027-01-01 | 頁を読んだ。RAG は文を足してから答えを作る。外れる所は検索と LLM の 2 つ。関係の無い文が多いと埋もれる。本を見てよい試験の例え。書き方は微調整、知識は RAG、両方を使う事もある |
| ai-042 | 出典を付ける公式の頁（Claude） | https://platform.claude.com/docs/en/build-with-claude/citations ・ https://platform.claude.com/docs/en/build-with-claude/search-results | 2027-01-01 | 頁を読んだ。答えの元の文を決まった形で返す。出典の場所は、渡した資料の中を必ず指す |
| ai-042 | 作り話を減らす公式の頁（Claude） | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | 2027-01-01 | 頁を読んだ。「分からない」と言ってよいと書く、先に文を抜き出させる、出典で確かめる。0 にはならない |
| ai-042 | 追加で学ばせる手と RAG を比べた論文（2023 年） | https://arxiv.org/abs/2312.05934 | 2027-01-01 | 頁を読んだ。知識を足すには、追加で学ばせるより RAG の方が一貫して正しい（表 1 では、30 の比べのうち 2 つだけ逆） |
| ai-042 | 法律の調べ物の道具を測った論文（2024 年） | https://arxiv.org/abs/2405.20362 | 2027-01-01 | 頁を読んだ。RAG の道具も 17〜33% に作り話。「無い」という宣伝は言い過ぎ |
| ai-042 | 前後の説明を足す検索の解説（2024 年） | https://www.anthropic.com/engineering/contextual-retrieval | 2027-01-01 | 頁を読んだ。約 500 頁（20 万トークン）より少なければ、全部を頼みに入れる手を勧める |
| ai-042 | RAG の説明の公式の頁（AWS） | https://aws.amazon.com/what-is/retrieval-augmented-generation/ | 2027-01-01 | 頁を読んだ。とは・流れ・出典・見てよい人を分ける |
| ai-042 | RAG の公式の頁（Azure AI Search。2026-12-11 更新） | https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview | 2027-01-01 | 頁を読んだ。難しい所は、問いの理解・資料の置き場・読める量・待ち時間・権限。見てよい物だけを探す |
| ai-116 | 埋め込みの公式の案内（OpenAI） | https://developers.openai.com/api/docs/guides/embeddings | 2027-01-01 | 頁を読んだ。埋め込みは数の並びで、距離が関係の近さ。標準 1,536・3,072 個。後ろを捨てて短くでき、手で切ったら正規化し直す。長さ 1 なら掛けて足すだけでコサインになり、まっすぐの距離と同じ順。点は正しい確率ではない |
| ai-116 | 埋め込みの公式の案内（Gemini API） | https://ai.google.dev/gemini-api/docs/embeddings | 2027-01-01 | 頁を読んだ。文・絵・動画・音声・書類を 1 つの地図に置く。標準 3,072、768・1,536 も選べる。版どうしの並びは比べられず、作り直しが要る |
| ai-116 | 埋め込みの公式の案内（Claude） | https://platform.claude.com/docs/en/build-with-claude/embeddings | 2027-01-01 | 頁を読んだ。長さ 1 に正規化済みなら、内積とコサインは同じ |
| ai-116 | 文ごとに埋め込みを作る論文（2019 年） | https://arxiv.org/abs/1908.10084 | 2027-01-01 | 頁を読んだ。1 万の文から一番似た組を探す：約 65 時間 → 約 5 秒 |
| ai-116 | 短く切れる並びの学び方の論文（2022 年） | https://arxiv.org/abs/2205.13147 | 2027-01-01 | 頁を読んだ。並びの前の方だけでも使えるように学ばせる |
| ai-116 | 絵と文の組で学ぶ論文（2021 年） | https://arxiv.org/abs/2103.00020 | 2027-01-01 | 頁を読んだ。4 億の組で、どの文がどの絵に付いていたかを当てて学ぶ |
| ai-116 | 絵と文の並びの離れ方の論文（2022 年） | https://arxiv.org/abs/2203.02053 | 2027-01-01 | 頁を読んだ。同じ地図の中でも、絵と文は離れて集まる |
| ai-116 | 数の並びから文に戻す論文（2023 年） | https://arxiv.org/abs/2310.06816 | 2027-01-01 | 頁を読んだ。32 トークンの文の 92% を元どおりに戻した |
| ai-116 | 否定の文の近さを調べた論文（2025 年） | https://arxiv.org/abs/2504.00584 | 2027-01-01 | 頁を読んだ。多くの埋め込みモデルが、否定の文を、言い換えより近いと出す例 |
| ai-116 | 文・絵・音声・動画を 1 つの地図に置くモデルの報告（2026 年） | https://arxiv.org/abs/2605.27295 | 2027-01-01 | 頁を読んだ。合う組を近く、合わない組を遠くに置いて学ぶ |
| ai-116 | 埋め込みの地図の教材（Google） | https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space | 2027-01-01 | 頁を読んだ。近い＝似ている。1 つずつの次元は、人に読めない事が多い |
| ai-116 | 前後の説明を足す検索の解説（2024 年） | https://www.anthropic.com/engineering/contextual-retrieval | 2027-01-01 | 頁を読んだ。埋め込みは字の一致を外す事があり、品番などは言葉の検索が効く |
| ai-117 | 日本語用の埋め込みモデルの説明の頁 | https://huggingface.co/cl-nagoya/ruri-v3-310m | 2027-01-01 | 頁を読んだ。最大 8,192 トークン・768 個。「検索クエリ: 」「検索文書: 」「トピック: 」を頭に付ける。公開の表で検索 81.89、同じ表の多言語用は 70.98 |
| ai-117 | 多言語用の埋め込みモデルの説明の頁 | https://huggingface.co/intfloat/multilingual-e5-large | 2027-01-01 | 頁を読んだ。「query: 」「passage: 」を付けて学ばせたので、付けないと質が下がる。512 トークンを超えると切り捨て。1,024 個 |
| ai-117 | 日本語の埋め込みを測るテストの論文（2026 年） | https://aclanthology.org/2026.lrec-1.588/ | 2027-01-01 | 頁を読んだ。5 種類の仕事・28 の資料の集まり |
| ai-117 | 日本語の埋め込みを測るテストの置き場 | https://github.com/sbintuitions/JMTEB | 2027-01-01 | 頁を読んだ。同じテストの手順と、モデルごとの点 |
| ai-117 | 多くの仕事で埋め込みを測る論文（2022 年） | https://arxiv.org/abs/2210.07316 | 2027-01-01 | 頁を読んだ。8 種類の仕事・58 の資料の集まり・33 のモデル。どの仕事でも一番の物は無い |
| ai-117 | 日本語用モデルの論文（2024 年） | https://arxiv.org/abs/2409.07737 | 2027-01-01 | 頁を読んだ。日本語の文の組で学ぶと、日本語の検索が良くなる |
| ai-117 | 多言語用モデルの論文（2024 年） | https://arxiv.org/abs/2402.05672 | 2027-01-01 | 頁を読んだ。多くの言語の文の組で学ぶ。質問用と文書用の目印 |
| ai-117 | 埋め込みの公式の案内（OpenAI） | https://developers.openai.com/api/docs/guides/embeddings | 2027-01-01 | 頁を読んだ。最大 8,192 トークン。1 頁を約 800 トークンとする例 |
| ai-117 | 料金の公式の表（OpenAI） | https://developers.openai.com/api/docs/pricing | 2027-01-01 | 頁を読んだ。100 万トークンで 0.02・0.10・0.13 ドル |
| ai-117 | 料金の公式の表（Gemini API） | https://ai.google.dev/gemini-api/docs/pricing | 2027-01-01 | 頁を読んだ。文の埋め込みは 100 万トークンで 0.20 ドル |
| ai-117 | 埋め込みの公式の案内（Gemini API） | https://ai.google.dev/gemini-api/docs/embeddings | 2027-01-01 | 頁を読んだ。目印の書き方、最大 8,192 トークン、版どうしは比べられない |
| ai-117 | 埋め込みの公式の案内（Google Cloud） | https://docs.cloud.google.com/gemini/platform/models/embeddings/get-text-embeddings | 2027-01-01 | 頁を読んだ。1 つの文は 2,048 トークンまで。超えた分は黙って切り捨てる（設定で止められる）。全体の上限を超えると誤りを返す |
| ai-117 | 終わりの予定の公式の表（Gemini API） | https://ai.google.dev/gemini-api/docs/deprecations | 2027-01-01 | 頁を読んだ。2024-04-09 に出た埋め込みモデルが 2026-01-14 に止まった |
| ai-117 | 埋め込みの公式の案内（Claude） | https://platform.claude.com/docs/en/build-with-claude/embeddings | 2027-01-01 | 頁を読んだ。質問か文書かを設定で渡す。最大 32,000 トークン |
| ai-117 | 埋め込みモデルの移し方の公式の案内 | https://www.mongodb.com/docs/voyageai/tutorials/migrate-embedding-model.md | 2027-01-01 | 頁を読んだ。前の棚を残して新しい並びを作り、自分の資料で測ってから切り替える。同じ系列は比べられるが、作り直しを勧める |
| ai-118 | HNSW の論文（2016 年。4 版は 2018 年） | https://arxiv.org/abs/1603.09320 | 2027-01-02 | 論文を読んだ。近い物どうしをつなぐ網を階に分け、上の階から下の階へ、質問に近い方へたどる。上の階に入るかは乱数で決まる。資料が増えても、比べる数は対数で増える。見つけた割合（再現率）は「見つけた本当の近傍の数 ÷ K」。頁の中の計算は alg. 2・5 と同じ形 |
| ai-118 | HNSW の道具の設定の説明（hnswlib） | https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md | 2027-01-02 | 頁を読んだ。ef は探す間の候補の数。大きいほど正確で遅い。k より小さくできない。全件比較と比べて再現率を測る |
| ai-118 | ベクトル検索の部品の案内（pgvector） | https://github.com/pgvector/pgvector | 2027-01-02 | 頁を読んだ。初めは全件比較で、再現率は完全。HNSW の索引を足すと近似になり、再現率と速さを引き換える。ef_search の初めの値は 40、線の数 m は 16 |
| ai-118 | 索引の選び方の案内（Faiss） | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index | 2027-01-02 | 頁を読んだ。探す回数が少ない時は全件比較が一番よい。正確な結果を保証するのは Flat だけ。HNSW のメモリの目安は 1 つの並びで d × 4 ＋ M × 2 × 4 バイト（768 個・16 本で 3,072 ＋ 128）。全てメモリに置く |
| ai-118 | 近い物を探す公式の案内（Elastic） | https://www.elastic.co/docs/solutions/search/vector/knn | 2027-01-02 | 頁を読んだ。全件比較は、少ない資料・先に絞った後・正確さが要る時に向く。近似は、速さと量が大事な時に向く |
| ai-118 | 質問の並びで探す公式の案内（Cloudflare Vectorize） | https://developers.cloudflare.com/vectorize/best-practices/query-vectors/ | 2027-01-02 | 頁を読んだ。topK の初めの値は 5 |
| ai-118 | ベクトル検索の公式の用語集（Google Cloud） | https://docs.cloud.google.com/vertex-ai/docs/vector-search/overview | 2027-01-02 | 頁を読んだ。再現率の例：近い 20 件を頼み、本当の近傍が 19 件なら 95% |
| ai-118 | 近似の探し方を測り比べる論文（2018 年） | https://arxiv.org/abs/1807.05614 | 2027-01-02 | 要約を読んだ。近似の方法は、速さと質の引き換えで比べる |
| ai-118 | 全件比較の時間（自分で測った） | `.cache/w118/time.mjs`（1 万 × 768 個の掛け算と足し算。Node v24.19.0、1 つの計算の列、30 回の中央の値） | 2027-01-02 | 10.8 ミリ秒。本文は「約 0.01 秒」。100 万の約 1 秒は 100 倍した見積もりで、測っていないと本文に書いた |
| ai-119 | ベクトル検索の部品の案内（pgvector） | https://github.com/pgvector/pgvector | 2027-01-02 | 頁を読んだ。今あるデータベースに足す部品。索引を付けなければ全部と比べる。WHERE で絞れる |
| ai-119 | 札で絞る公式の案内（Cloudflare Vectorize） | https://developers.cloudflare.com/vectorize/reference/metadata-filtering/ | 2027-01-02 | 頁を読んだ。絞ってから上位 k 件を取る。札の登録より前に入れた物は、入れ直すまで絞れない |
| ai-119 | しまう公式の案内（Cloudflare Vectorize） | https://developers.cloudflare.com/vectorize/best-practices/insert-vectors/ | 2027-01-02 | 頁を読んだ。upsert は同じ番号の物を上書きする。書き込みは受け付けた後に、別の仕事で検索へ反映する。25 万を 1 つずつ入れると 1 時間以上かかる例 |
| ai-119 | ベクトルデータベースとは（Cloudflare） | https://developers.cloudflare.com/vectorize/reference/what-is-a-vector-database/ | 2027-01-02 | 頁を読んだ。並びをしまい、近い物を探す入れ物 |
| ai-119 | 新しさを確かめる公式の案内（Pinecone） | https://docs.pinecone.io/guides/data/check-data-freshness | 2027-01-02 | 頁を読んだ。新しい内容が検索に出るまで、少し遅れる事がある。入っている数を調べて確かめる |
| ai-119 | 中を片付ける仕組みの公式の案内（Qdrant） | https://qdrant.tech/documentation/ops-optimization/optimizer/ | 2027-01-02 | 頁を読んだ。消した物はまず印を付け、後でまとめて片付ける。印の付いた物は検索に出ない |
| ai-119 | 近道の索引の道具（hnswlib） | https://github.com/nmslib/hnswlib | 2027-01-02 | 頁を読んだ。消した印を付けた物は、探した結果に出ない。並びの大きさに加え、道の分のメモリが要る |
| ai-119 | 絞る順の公式の案内（Azure AI Search） | https://learn.microsoft.com/en-us/azure/search/vector-search-filters | 2027-01-02 | 頁を読んだ。先に絞る方を勧める。後で絞ると件数が k より減る事がある。2023 年 10 月ごろより前の索引は、初めが「後で絞る」。狭い条件では、先に絞ると遅くなりうる |
| ai-119 | 消し方の公式の案内（Azure AI Search） | https://learn.microsoft.com/en-us/azure/search/search-how-to-delete-documents | 2027-01-02 | 頁を読んだ。元を先に消すと、検索の側に「親のいない文書」が残り、手で消す事になる |
| ai-119 | 命令の公式の案内（Cloudflare Vectorize） | https://developers.cloudflare.com/vectorize/reference/client-api/ | 2027-01-02 | 頁を読んだ。upsert は足し合わせではなく、値も札も、前の物を全部置き換える |
| ai-120 | 文字の取り出しの案内（pypdf） | https://pypdf.readthedocs.io/en/stable/user/extract-text.html | 2027-01-02 | 頁を読んだ。PDF には意味の層が無い。頁の上と下の決まった場所を外す方法。紙を写した頁は OCR が要る。OCR は読み違う |
| ai-120 | 表・見出しを読む公式の案内（Azure Document Intelligence layout） | https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/layout | 2027-01-02 | 頁を読んだ。表の升の番号・見出しの升・まとめた升を返す。頁をまたぐ表は、後から 1 つにつなぐ。章と節のつながりも返す |
| ai-120 | 字を読む公式の案内（Azure Document Intelligence read） | https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/read | 2027-01-02 | 頁を読んだ。写した紙や写真から、字を読む |
| ai-120 | 確かさの公式の案内（Azure Document Intelligence） | https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/accuracy-confidence | 2027-01-02 | 頁を読んだ。確かさは 0〜1。値を見て、そのまま使うか、人の確認へ回すかを決める |
| ai-120 | OCR の写し方の案内（Tesseract） | https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html | 2027-01-02 | 頁を読んだ。1 インチに 300 点以上の細かさ、傾きを直す事を勧める |
| ai-120 | 道の選び方の案内（Unstructured） | https://docs.unstructured.io/open-source/concepts/partitioning-strategies | 2027-01-02 | 頁を読んだ。速い取り出し・形を見る読み方・OCR だけ、を資料で選ぶ |
| ai-120 | PDF を絵としても読む公式の案内（Claude） | https://platform.claude.com/docs/en/build-with-claude/pdf-support | 2027-01-02 | 頁を読んだ。頁を絵にし、取り出した字と一緒に読む |
| ai-120 | 重複を除く論文（Deduplicating Training Data Makes Language Models Better） | https://arxiv.org/abs/2107.06499 | 2027-01-02 | 頁を読んだ。61 語の英文が、ある資料に 6 万回より多く入っていた。2021 年 |
| ai-120 | 表を取り出す道具の案内（pdfplumber） | https://github.com/jsvine/pdfplumber | 2027-01-02 | 頁を読んだ。紙を写した PDF より、機械で作った PDF に向く |
| ai-120 | RAG の資料の準備の公式の案内（Azure） | https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase | 2027-01-02 | 頁を読んだ。代わりになる資料と質問を先に集めて、試す |
| ai-121 | 分け方の公式の案内（Azure AI Search） | https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents | 2027-01-02 | 頁を読んだ。はじめは 512 トークン（約 2,000 字）・重なり 25%。同じ頁に 10〜15% の例。上限を超えた分は切り捨てられる。見出しや文の区切りで分ける |
| ai-121 | RAG の分け方の段の公式の案内（Azure） | https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase | 2027-01-02 | 頁を読んだ。資料の種類ごとに、手間と質を比べて分け方を選ぶ |
| ai-121 | 分け方の公式の案内（Amazon Bedrock） | https://docs.aws.amazon.com/bedrock/latest/userguide/kb-chunking.html | 2027-01-02 | 頁を読んだ。子で探し、親に替えて渡す。替えると、頼んだ数より少なくなる事がある |
| ai-121 | 分け方の案内（Unstructured） | https://docs.unstructured.io/open-source/core-functionality/chunking | 2027-01-02 | 頁を読んだ。見出しで分ける形では、2 つの節を 1 つに混ぜない。短い節をまとめる設定もある |
| ai-121 | 分け方を比べた報告（Chroma） | https://research.trychroma.com/evaluating-chunking | 2027-01-02 | 頁を読んだ。分け方で、要る文を取れた割合が最大 9% 違った。2024 年 |
| ai-121 | 分け方の案内（Pinecone） | https://www.pinecone.io/learn/chunking-strategies/ | 2027-01-02 | 頁を読んだ。人が前後なしで読んで分かるかけらなら、LLM にも分かる |
| ai-121 | 区切りの順に分ける道具の案内（LangChain） | https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter | 2027-01-02 | 頁を読んだ。段落 → 行 → 語の順に、大きい区切りから試す |
| ai-121 | 親の文書を返す道具の説明（LangChain） | https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever | 2027-01-02 | 頁を読んだ。短いかけらで探し、親の番号から元の文書を返す。親は資料の全部でも、大きめのかけらでもよい |
| ai-121 | 長い文の真ん中を見落とす論文（Lost in the Middle） | https://arxiv.org/abs/2307.03172 | 2027-01-02 | 頁を読んだ。要る文が真ん中にあると、当たりが下がる。2023 年 |
| ai-121 | 探す仕組みの公式の案内（OpenAI Retrieval） | https://platform.openai.com/docs/guides/retrieval | 2027-01-02 | 頁を読んだ。分ける長さと重なりを、設定で変えられる |
| ai-194 | 文脈を添えた検索の報告（Contextual Retrieval。Anthropic） | https://www.anthropic.com/engineering/contextual-retrieval | 2027-01-02 | 頁を読んだ。2024-09-19。説明 50〜100 トークンを頭に付ける。上位 20 件に入らない割合が 5.7% → 3.7%（意味だけ）→ 2.9%（言葉も）。全体の要約を付ける方法は良くなり方が小さい。20 万トークンより少なければ全部渡す。100 万トークンにつき 1.02 ドル。説明と元の文を分けて渡すと良くなる事がある |
| ai-194 | 文脈を添えた検索の手順書（Claude Cookbook） | https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide | 2027-01-02 | 頁を読んだ。9 つのコードの資料・248 の質問。上位 10 件で約 87% → 約 95% |
| ai-194 | 覚えさせる料金の公式の案内（prompt caching） | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | 2027-01-02 | 頁を読んだ。5 分の時、書く 1.25 倍・読む 0.1 倍。短すぎる文は覚えさせられない。使わないと消える |
| ai-194 | かけらに足す情報の公式の案内（Azure RAG enrichment phase） | https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-enrichment-phase | 2027-01-02 | 頁を読んだ。題・要約・大事な言葉・出所などを足す。足す費用を、かけらの数で掛けて見積もる |
| ai-194 | 後から分ける論文（Late Chunking） | https://arxiv.org/abs/2409.04701 | 2027-01-02 | 頁を読んだ。2024-09 に出た（2025-07 に 3 版）。長い文を読んでから、かけらごとの数の並びにする |
| ai-194 | 2 つを比べた論文（Reconstructing Context） | https://arxiv.org/abs/2504.19754 | 2027-01-02 | 頁を読んだ。2025-04。文脈を添える方は意味のつながりを保つが、計算が多い。後から分ける方は安いが、合う文や足りる文が落ちやすい |
| ai-122 | 言葉と意味の両方で探す公式の案内（Azure AI Search。hybrid search） | https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview | 2027-01-02 | 頁を読んだ。製品の番号・専門の言葉・日付・人の名前は、言葉の方が良い。2 つを同時に動かし、1 つにまとめる |
| ai-122 | 順位をまとめる公式の案内（Azure AI Search。RRF） | https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking | 2027-01-02 | 頁を読んだ。1/(順位+k) を足す。k は 60 など小さい値。重みも付けられる |
| ai-122 | BM25 の公式の案内（Azure AI Search） | https://learn.microsoft.com/en-us/azure/search/index-similarity-and-scoring | 2027-01-02 | 頁を読んだ。言葉で探す時の点の付け方は BM25 |
| ai-122 | BM25 の仕組みの解説（Elastic） | https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables | 2027-01-02 | 頁を読んだ。k1=1.2・b=0.75 が初めの値。珍しい語ほど重い・出た数は伸びにくい・短い文が有利 |
| ai-122 | RRF の公式の案内（Elasticsearch） | https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion | 2027-01-02 | 頁を読んだ。足す数の初めは 60。調整が要らない |
| ai-122 | RRF の元の論文 | https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf | 2027-01-02 | 頁を読んだ。2009。60 は近い最適で、選び方は決定的ではない |
| ai-122 | まとめ方を比べた論文 | https://arxiv.org/abs/2210.11934 | 2027-01-02 | 頁を読んだ。2022-10。RRF は足す数に敏感で、点をそろえて重みで足す方が良い事が多い。少しの手本で調整できる |
| ai-122 | 探し方を比べた論文（BEIR） | https://arxiv.org/abs/2104.08663 | 2027-01-02 | 頁を読んだ。2021。18 のデータで 10 の方法を比べ、BM25 は手堅い |
| ai-122 | 文脈を添えた検索の報告（Anthropic） | https://www.anthropic.com/engineering/contextual-retrieval | 2027-01-02 | 頁を読んだ。BM25 は Best Matching 25。番号の例は「TS-999」 |
| ai-122 | 字の幅をそろえる公式の案内（Elasticsearch） | https://www.elastic.co/docs/reference/text-analysis/analysis-cjk-width-tokenfilter | 2027-01-02 | 頁を読んだ。全角の英数字を、ふつうの字にそろえる |
| ai-122 | 字の形をそろえる決まり（Unicode UAX 15） | https://unicode.org/reports/tr15/ | 2027-01-02 | 頁を読んだ。NFKC |
| ai-122 | 言葉で探す部品の公式の案内（SQLite FTS5） | https://www.sqlite.org/fts5.html | 2027-01-02 | 頁を読んだ。3 字ずつに分ける方法 |
| 第 7 部の調べ足し | Claude・OpenAI の、モデルの提供終了の公式の頁 | https://platform.claude.com/docs/en/about-claude/model-deprecations ・ https://platform.openai.com/docs/deprecations | 2026-12-31 | 終わる日と、代わりのモデルが先に知らされる。終わった後の頼みは失敗する |
| 第 8 部の調べ足し | 絵と文の埋め込みの公式の頁（Gemini） | https://ai.google.dev/gemini-api/docs/embeddings | 2027-01-01 | 頁を読んだ。文・絵・動画・音・書類を、同じ場所の数の並びに直せるモデルがある |
| 第 8 部の調べ足し | ファイル検索の公式の頁（Gemini） | https://ai.google.dev/gemini-api/docs/file-search | 2027-01-01 | 頁を読んだ。取り込み・分ける・しまう・探すを任せられる。出典も返る。しまった物は、消すまで残る |
| 第 8 部の調べ足し | 提供終了の公式の頁（OpenAI） | https://developers.openai.com/api/docs/deprecations | 2027-01-01 | 頁を読んだ。自分で頼む微調整の窓口は 2026-12-15 に終わった。作った物は、元のモデルが終わるまで使える |
| 第 8 部の調べ足し | RAG の公式の頁（Azure。2026-12-11 更新） | https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview | 2027-01-01 | 頁を読んだ。難しい所は、問いの理解・資料の置き場の多さ・読める量・待ち時間・権限。探し直す形と、ふつうの形がある |
| AI の目次 | JDLA「E資格 試験出題範囲（シラバス 2026）」第 1.0 版（2025-10-14。2026 年 8 月試験 E2026#2 から適用） | https://www.jdla.org/certificate/engineer/ （頁の中の PDF） | 2026-12-25 | 言葉の漏れが無いか、出題対象外（グレーの網掛け）はどれか。文は写さず、言葉の名前だけを目次に使う |
