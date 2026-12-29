import { describe, expect, it } from 'vitest';
import { parseOldTab } from '../src/core/old-tab';

describe('what happens to a replaced tab', () => {
  it('reads back both choices', () => {
    expect(parseOldTab('keep')).toBe('keep');
    expect(parseOldTab('close')).toBe('close');
  });

  it('keeps the tab when nothing valid was saved', () => {
    for (const saved of [undefined, null, 'delete', 1]) expect(parseOldTab(saved)).toBe('keep');
  });
});
