// 新しい画面（試作 learn11 のファイルそのものを動かす頁。learn-standard.md 第 22 章・D-28）で出すレッスン。
// 試作と比べるテスト Q-1〜Q-7 を通った物だけを入れる（22.5）。ここに無いレッスンは今の画面（旧版）で出す。

/** 見せ方の型（learn-standard.md 14.1。limits.json の types の鍵。4 つの型に無い物は other） */
export type ViewType = 'stack' | 'cluster' | 'memory' | 'chart' | 'other';

export type DoneLesson = { id: string; type: ViewType | string };

export const DONE: DoneLesson[] = [];

export const isDone = (id: string): boolean => DONE.some((d) => d.id === id);
