---
title: 'ゼロから学ぶAI開発環境 (17) 同じ名前のプログラムを PID で区別する'
date: '2026-12-16'
summary: 実行ファイル・プロセス・スレッドの違いを説明できる。
tags: ['ai', 'windows']
---

<script>
  import Diagram from '#lib/MigrationFigure.svelte';
</script>

[第2部・第3章　Windows と OS](/ai-guide#chapter-3)

**この回が終わると**、実行ファイル・プロセス・スレッドの違いを説明できる。

ディスク上の実行ファイルを起動すると、Windows は処理に必要な資源をひとまとめにして管理する。これがプロセスだ。その中で命令を順番に進める実行単位がスレッド。プロセスごとの識別番号を PID と呼ぶ。同名の Python が三つあっても異なる PID を持てる。

## 順番に確かめること

<Diagram kind="flow" rows={[["ファイル","python.exe は起動の材料"],["プロセス","実行ごとに PID が割り当てられる"],["スレッド","一つの中に複数の仕事の流れを持てる"]]} caption="図 17　同じ名前のプログラムを PID で区別する" />

## 実習と読み方

PowerShell で一覧の先頭 5 件を表示する。Id と ProcessName を控えたあと、同名なら同じ役割と判断できるか考える。

```powershell
Get-Process | Select-Object -First 5 Id,ProcessName
```

<details>
<summary>答えと判断の根拠を読む</summary>
<p>名前だけでは起動引数や担当ポートを区別できない。今の時刻の PID と待受ポートを照合する。終了後に同じ番号が再利用されることもある。</p>
</details>

## 人に説明するときの要点

障害記録に時刻・PID・名前・担当をセットで残す。番号を固定値として手順書に書き込まない。

参考資料（2026年12月16日確認）　[Microsoft・プロセスとスレッド](https://learn.microsoft.com/en-us/windows/win32/procthread/processes-and-threads)、[Microsoft・Get-Process](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.management/get-process)
