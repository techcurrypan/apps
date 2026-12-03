// 新しい画面（試作 learn11 のファイルそのものを動かす頁。learn-standard.md 第 22 章・D-28）で出すレッスン。
// 試作と比べるテスト Q-1〜Q-7 を通った物だけを入れる（22.5）。ここに無いレッスンは今の画面（旧版）で出す。

/** 見せ方の型（learn-standard.md 14.1。limits.json の types の鍵。4 つの型に無い物は other） */
export type ViewType = 'stack' | 'cluster' | 'memory' | 'chart' | 'other';

/** title はレッスンのファイルの title と同じ（トップと地図の見本に出す） */
export type DoneLesson = { id: string; type: ViewType | string; title: string };

export const DONE: DoneLesson[] = [
	{ id: 'net-101', type: 'stack', title: 'TCP で送って ACK が返るまで' },
	{ id: 'k8s-101', type: 'cluster', title: 'Pod が落ちても戻るのはなぜか' },
	// prg-006 は試作と比べる Q-2（図の広さ 0.75 < 0.79）と Q-4（390×844 で札が重なる）を通るまで入れない（2026-12-03）
	{ id: 'sta-019', type: 'chart', title: '平均はどれくらいぶれるか' }
];

/** トップの「見本のレッスン」 */
export const topSample = (): DoneLesson => DONE[0] as DoneLesson;

/** 地図の見本（新しい画面のレッスンだけ） */
export const mapSamples = (): DoneLesson[] => DONE.slice();

export const isDone = (id: string): boolean => DONE.some((d) => d.id === id);

/** 新しい画面のレッスンの道（/lesson/<id>）か。新しい画面は組み立てた 1 枚の頁なので、Svelte の中の行き来でなく頁ごと読み直す */
export function newScreenPath(pathname: string): boolean {
	const m = /^\/lesson\/([^/]+)\/?$/.exec(pathname);
	return !!m && isDone(decodeURIComponent(m[1] ?? ''));
}
