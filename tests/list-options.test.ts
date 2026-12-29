import { describe, expect, it } from 'vitest';
import { parseSide, parseWidth } from '../src/core/list-options';

describe('options of the window of the list', () => {
  it('reads back a side, or chooses the left', () => {
    expect(parseSide('right')).toBe('right');
    for (const saved of [undefined, null, 'top', 1]) expect(parseSide(saved)).toBe('left');
  });

  it('reads back a width inside the limits', () => {
    expect(parseWidth(320)).toBe(320);
    expect(parseWidth('180')).toBe(180);
    expect(parseWidth(199.6)).toBe(200);
    expect(parseWidth(5)).toBe(100);
    expect(parseWidth(9000)).toBe(800);
  });

  it('chooses 240 when nothing valid was saved', () => {
    for (const saved of [undefined, null, '', 'wide', Number.NaN]) expect(parseWidth(saved)).toBe(240);
  });
});
