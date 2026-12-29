import { describe, expect, it } from 'vitest';
import { parseTheme, THEMES } from '../src/core/theme';

describe('theme', () => {
  it('reads back every theme', () => {
    expect(THEMES).toEqual(['auto', 'light', 'dark', 'black']);
    for (const theme of THEMES) expect(parseTheme(theme)).toBe(theme);
  });

  it('follows the browser when nothing valid was saved', () => {
    expect(parseTheme(null)).toBe('auto');
    expect(parseTheme('pink')).toBe('auto');
  });
});
