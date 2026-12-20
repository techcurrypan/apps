// 新しい画面（試作 learn11 のファイルそのものを動かす頁。learn-standard.md 第 22 章・D-28）で出すレッスン。
// 試作と比べるテスト Q-1〜Q-7 を通った物だけを入れる（22.5）。ここに無いレッスンは今の画面（旧版）で出す。

/** 見せ方の型（learn-standard.md 14.1。limits.json の types の鍵。4 つの型に無い物は other） */
export type ViewType = 'stack' | 'cluster' | 'memory' | 'chart' | 'other';

/** title はレッスンのファイルの title と同じ（トップと地図の見本に出す） */
export type DoneLesson = { id: string; type: ViewType | string; title: string; steps?: number };

export const DONE: DoneLesson[] = [
	// net-005：ネットワークの見本（learn-standard.md 23.5）。CI の試しで Q-1〜Q-7 の 393 項目が全て通った（2026-12-07・ef889b9）
	{ id: 'net-005', type: 'stack', title: 'TCP で接続する' },
	{ id: 'net-101', type: 'stack', title: 'OS の中の TCP（Linux カーネル）' },
	{ id: 'k8s-101', type: 'cluster', title: 'Pod が落ちても戻るのはなぜか' },
	// prg-006：CI の試しで Q-1〜Q-7 の 363 項目が全て通った（2026-12-03・a0d7b24）
	{ id: 'prg-006', type: 'memory', title: '同じ物を指す変数' },
	{ id: 'sta-019', type: 'chart', title: '平均はどれくらいぶれるか' },
	// ai-001：AI 分野の見本（D-32）。Q-1〜Q-7 を 3 つの窓（1440×900・1280×720・390×844）で全て通した（2026-12-20・手元の Linux）
	{ id: 'ai-001', type: 'other', title: 'AI で文を分類する：見本から学び、点数で選ぶ', steps: 11 }
];

/** 試し：CI の「試作と比べる」で測り、結果を注記（誰でも読める）に出すだけのレッスン。落ちても公開を止めない。
 * 頁は /trial/<id> に組み立て、/lesson/<id> は古い画面のまま。CI の Linux で Q-1〜Q-7 を全て通ったら DONE へ移す
 * （手元の Windows と CI の Linux で字の形が違い、手元で通っても CI で落ちることがあるため。decisions.md 2026-12-03） */
export const TRIAL: DoneLesson[] = [];

/** 新しい画面のレッスンのうち、第 23 章（実況 now・1 つずつ動く・シーケンス図）にまだ直していない物（plan.md 10-S 手順 6・8）。
 * 検査 64〜67 はこれを除く新しい画面のレッスン（DONE と TRIAL）に当てる。直したら外す。10-S の完成で空になる */
export const MOTION_PENDING: string[] = [];

/** 検査 57〜62（初心者から。explanation-standard.md 第 13 章・plan.md 10-B）を当てるレッスン。
 * 本文 paras を詳しさ「はじめて」に書き直し、たとえと前提の橋を足した物から入れる（見本 2 本：net-005・k8s-101） */
export const PLAIN_CHECKED: string[] = ['net-005', 'k8s-101'];

/** 検査 64〜67（learn-standard.md 23.6）を当てるレッスン */
export const motionChecked = (): string[] =>
	[...DONE, ...TRIAL].map((d) => d.id).filter((id) => !MOTION_PENDING.includes(id));

/** 試しの頁の置き場（組み立てた先の中） */
export const trialPath = (id: string): string => `trial/${id}.html`;

/** トップの「見本のレッスン」（DONE の先頭。ネットワークの見本 net-005） */
export const topSample = (): DoneLesson => DONE[0] as DoneLesson;

/** 地図の見本（新しい画面のレッスンだけ） */
export const mapSamples = (): DoneLesson[] => DONE.slice();

export const isDone = (id: string): boolean => DONE.some((d) => d.id === id);

/** 新しい画面のレッスンの道（/lesson/<id>）か。新しい画面は組み立てた 1 枚の頁なので、Svelte の中の行き来でなく頁ごと読み直す */
export function newScreenPath(pathname: string): boolean {
	const m = /^\/lesson\/([^/]+)\/?$/.exec(pathname);
	return !!m && isDone(decodeURIComponent(m[1] ?? ''));
}
