import { describe, expect, it } from 'vitest';
import { align, fill, giveBack, inside, isIn, moved, type Bounds, type Pair } from '../src/core/dock';

const screen: Bounds = { left: 0, top: 25, width: 1300, height: 700 };

function bounds(left: number, width: number, top: number = 50, height: number = 600): Bounds {
  return { left, top, width, height };
}

describe('window of the list', () => {
  it('fills the screen together with the browser', () => {
    expect(fill(screen, 240)).toEqual({ list: bounds(0, 240, 25, 700), browser: bounds(240, 1060, 25, 700) });
  });

  it('leaves the browser wide enough to be used', () => {
    expect(fill({ ...screen, width: 600 }, 240).browser.width).toBe(500);
  });

  it('starts in the middle of the browser, to be in the same screen', () => {
    expect(inside(bounds(100, 1000), 240)).toEqual(bounds(480, 240));
    expect(isIn(bounds(1200, 1000), screen)).toBe(false);
    expect(isIn(bounds(-300, 1000), screen)).toBe(true);
  });

  it('gives the place back', () => {
    const { list, browser }: Pair = fill(screen, 240);
    expect(giveBack(browser, list.width)).toEqual(screen);
  });

  it('follows the browser that moves or changes height', () => {
    const now: Pair = { list: bounds(100, 240), browser: bounds(400, 760, 80, 500) };
    expect(align(now, 240, screen)).toEqual({ list: bounds(160, 240, 80, 500), browser: now.browser });
  });

  it('moves the edge of the browser when the user changes its width', () => {
    const now: Pair = { list: bounds(100, 180), browser: bounds(340, 760) };
    expect(align(now, 240, screen)).toEqual({ list: now.list, browser: bounds(280, 820) });
  });

  it('stays in the screen, and the browser makes room', () => {
    const now: Pair = { list: bounds(100, 240), browser: bounds(0, 760) };
    expect(align(now, 240, screen)).toEqual({ list: bounds(0, 240), browser: bounds(240, 520) });
  });

  it('follows the browser into a screen on the left', () => {
    const now: Pair = { list: bounds(100, 240), browser: bounds(-1000, 760) };
    expect(align(now, 240, screen).list).toEqual(bounds(-1240, 240));
  });

  it('does not take the frame of a window for a move of the user', () => {
    expect(moved(bounds(0, 240, 0, 750), bounds(1, 240, 20, 725))).toBe(false);
    expect(moved(bounds(0, 240), bounds(100, 240))).toBe(true);
  });
});
