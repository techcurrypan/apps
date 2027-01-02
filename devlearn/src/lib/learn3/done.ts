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
	// ai-001：最低線の見本 learn13（D-37・U-64。learn-standard.md 第 26 章）
	{
		id: 'ai-001',
		type: 'other',
		title: 'AI とは何か',
		steps: 6
	},
	// ai-184・ai-038：CI の試しで Q-1〜Q-7 の 486 項目が全て通った（2026-12-27・c341c81）
	{ id: 'ai-184', type: 'other', title: 'いまの AI の全体図', steps: 8 },
	{ id: 'ai-038', type: 'other', title: '見本から学んで振り分ける', steps: 8 },
	{ id: 'ai-005', type: 'other', title: '機械学習の 3 つの型', steps: 7 },
	{ id: 'ai-031', type: 'other', title: 'データを集めて整える', steps: 8 },
	{ id: 'ai-063', type: 'other', title: '距離と近さ', steps: 9 },
	{ id: 'ai-010', type: 'other', title: '分ける AI を評価する', steps: 9 },
	{ id: 'ai-092', type: 'other', title: '文を分けて数える', steps: 9 },
	{ id: 'ai-093', type: 'other', title: '言葉を数の並びにする', steps: 9 },
	{ id: 'ai-020', type: 'other', title: 'Transformer', steps: 9 },
	{ id: 'ai-023', type: 'other', title: '次の語を当て続ける', steps: 10 },
	{ id: 'ai-095', type: 'other', title: '言葉の仕事を見分ける', steps: 9 },
	{ id: 'ai-111', type: 'other', title: 'LLM が役立つようになるまで', steps: 9 },
	{ id: 'ai-112', type: 'other', title: 'トークンと料金', steps: 9 },
	{ id: 'ai-040', type: 'other', title: 'LLM に API で質問する', steps: 9 },
	{ id: 'ai-113', type: 'other', title: '指示の書き方', steps: 9 },
	{ id: 'ai-251', type: 'other', title: '作らずに使う・組む', steps: 9 },
	{ id: 'ai-041', type: 'other', title: '答えの形を決める', steps: 9 },
	{ id: 'ai-192', type: 'other', title: '画像や書類を読ませる', steps: 9 },
	{ id: 'ai-114', type: 'other', title: 'もっともらしい誤り', steps: 9 },
	{ id: 'ai-193', type: 'other', title: '入口と出口で防ぐ', steps: 9 },
	{ id: 'ai-115', type: 'other', title: 'モデルを選ぶ', steps: 9 },
	{ id: 'ai-046', type: 'other', title: 'LLM の答えを測る', steps: 9 },
	{ id: 'ai-042', type: 'other', title: 'RAG とは', steps: 9 },
	{ id: 'ai-116', type: 'other', title: '埋め込み（embedding）とは', steps: 9 },
	{ id: 'ai-117', type: 'other', title: '埋め込みモデルを選ぶ', steps: 9 },
	{ id: 'ai-118', type: 'other', title: '意味で探す（ベクトル検索）', steps: 9 },
	{ id: 'ai-119', type: 'other', title: 'ベクトルをしまう場所', steps: 9 },
	{ id: 'ai-120', type: 'other', title: '資料を取り込む', steps: 9 },
	{ id: 'ai-121', type: 'other', title: '資料を分ける（チャンク）', steps: 9 },
	{ id: 'ai-194', type: 'other', title: 'かけらに前後の説明を添える', steps: 9 },
	{ id: 'ai-122', type: 'other', title: '言葉で探す・両方で探す', steps: 9 }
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

/** 最初のステップがまだ前の形（言葉の一覧を並べる「言葉をそろえる」）のレッスン。U-47・D-33 の形（最初の段落を「〜とは」で始め、
 * 言葉の一覧を並べない）に直したら外す。検査 44 の「とは」と一覧の検査はこれを除くレッスンに当てる */
export const INTRO_PENDING: string[] = ['net-005', 'net-101', 'k8s-101', 'prg-006', 'sta-019'];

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
