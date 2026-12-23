import { describe, expect, it } from 'vitest';
import { nextTheme, parseTheme, themeLabel } from './theme.ts';

describe('明暗', () => {
	it('明 → 暗 → 従う → 明 と巡る', () => {
		expect(nextTheme('light')).toBe('dark');
		expect(nextTheme('dark')).toBe('system');
		expect(nextTheme('system')).toBe('light');
	});
	it('何も選んでいない・壊れていれば「明」（D-36）', () => {
		expect(parseTheme('dark')).toBe('dark');
		expect(parseTheme('system')).toBe('system');
		expect(parseTheme(null)).toBe('light');
		expect(parseTheme('purple')).toBe('light');
	});
	it('名前', () => {
		expect(themeLabel('system')).toBe('端末に従う');
		expect(themeLabel('light')).toBe('明');
		expect(themeLabel('dark')).toBe('暗');
	});
});
