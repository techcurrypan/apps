// 明暗の設定（screen-design.md 第 7 章）。保存はブラウザ内。
// 既定は明（D-36・U-57・U-59）：何も選んでいなければ、端末が暗い設定でも明で描く。
export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEME_KEY = 'devlearn.theme';

const ORDER: readonly ThemeChoice[] = ['light', 'dark', 'system'];

export function nextTheme(t: ThemeChoice): ThemeChoice {
	return ORDER[(ORDER.indexOf(t) + 1) % ORDER.length];
}

export function parseTheme(v: string | null): ThemeChoice {
	return v === 'light' || v === 'dark' || v === 'system' ? v : 'light';
}

export function themeLabel(t: ThemeChoice): string {
	return t === 'system' ? '端末に従う' : t === 'light' ? '明' : '暗';
}
