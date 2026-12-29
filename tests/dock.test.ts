import { describe, expect, it } from 'vitest';
import { align, areBothMoved, around, fill, giveBack, inside, isIn, isUndone, moved, type Bounds, type Pair } from '../src/core/dock';

const screen: Bounds = { left: 0, top: 25, width: 1300, height: 700 };

function bounds(left: number, width: number, top: number = 50, height: number = 600): Bounds {
  return { left, top, width, height };
}

/** Two windows that share the edge at 340, or at 1100. */
const onLeft: Pair = { list: bounds(100, 240), browser: bounds(340, 760) };
const onRight: Pair = { list: bounds(1000, 240), browser: bounds(200, 800) };

describe('list and browser on the screen', () => {
  it('fill it together, with the list on either side', () => {
    expect(fill(screen, 240, 'left')).toEqual({ list: bounds(0, 240, 25, 700), browser: bounds(240, 1060, 25, 700) });
    expect(fill(screen, 240, 'right')).toEqual({ list: bounds(1060, 240, 25, 700), browser: bounds(0, 1060, 25, 700) });
  });

  it('leave the browser wide enough to be used', () => {
    expect(fill({ ...screen, width: 600 }, 240, 'left').browser.width).toBe(500);
    expect(fill({ ...screen, width: 600 }, 240, 'right').browser.width).toBe(500);
  });

  it('open with the list in the middle of the browser, to be in the same screen', () => {
    expect(inside(bounds(100, 1000), 240)).toEqual(bounds(480, 240));
    expect(isIn(bounds(1200, 1000), screen)).toBe(false);
    expect(isIn(bounds(-300, 1000), screen)).toBe(true);
  });

  it.each(['left', 'right'] as const)('give the place back when the list was on the %s', (side) => {
    const { list, browser }: Pair = fill(screen, 240, side);
    expect(giveBack(browser, list.width, side)).toEqual(screen);
  });

  it('can change side in the same place', () => {
    expect(fill(around(onLeft), 240, 'right')).toEqual({ list: bounds(860, 240), browser: bounds(100, 760) });
  });
});

describe('list and browser after a change', () => {
  it('the list follows the browser that moves or changes height', () => {
    expect(align(onLeft, { ...onLeft, browser: bounds(400, 760, 80, 500) }, 'left', screen).list).toEqual(bounds(160, 240, 80, 500));
    expect(align(onRight, { ...onRight, browser: bounds(100, 800, 80, 500) }, 'right', screen).list).toEqual(bounds(900, 240, 80, 500));
  });

  it('the browser adapts to the list', () => {
    expect(align(onLeft, { ...onLeft, list: bounds(100, 180) }, 'left', screen).browser).toEqual(bounds(280, 820));
    expect(align(onRight, { ...onRight, list: bounds(1100, 140) }, 'right', screen).browser).toEqual(bounds(200, 900));
  });

  it('the list adapts to the browser, when the edge between them moves', () => {
    const left: Pair = align(onLeft, { ...onLeft, browser: bounds(400, 700) }, 'left', screen);
    expect(left).toEqual({ list: bounds(100, 300), browser: bounds(400, 700) });
    const right: Pair = align(onRight, { ...onRight, browser: bounds(200, 700) }, 'right', screen);
    expect(right).toEqual({ list: bounds(900, 340), browser: bounds(200, 700) });
  });

  it('the list does not disappear when the browser takes its place', () => {
    const next: Pair = align(onLeft, { ...onLeft, browser: bounds(110, 990) }, 'left', screen);
    expect(next).toEqual({ list: bounds(100, 100), browser: bounds(200, 900) });
  });

  it('the list keeps its width when the far edge of the browser moves', () => {
    const now: Pair = { ...onLeft, browser: bounds(340, 600) };
    expect(align(onLeft, now, 'left', screen)).toEqual(now);
    const other: Pair = { ...onRight, browser: bounds(300, 700) };
    expect(align(onRight, other, 'right', screen)).toEqual(other);
  });

  it('the browser takes the height of the list too', () => {
    const next: Pair = align(onLeft, { ...onLeft, list: bounds(100, 240, 50, 400) }, 'left', screen);
    expect(next).toEqual({ list: bounds(100, 240, 50, 400), browser: bounds(340, 760, 50, 400) });
  });

  it('the list goes back beside the browser when only the list is moved', () => {
    expect(align(onLeft, { ...onLeft, list: bounds(600, 240, 200) }, 'left', screen)).toEqual(onLeft);
  });

  it('the list stays in the screen, and the browser makes room', () => {
    const left: Pair = align(onLeft, { ...onLeft, browser: bounds(0, 760) }, 'left', screen);
    expect(left).toEqual({ list: bounds(0, 240), browser: bounds(240, 520) });
    const right: Pair = align(onRight, { ...onRight, browser: bounds(500, 800) }, 'right', screen);
    expect(right).toEqual({ list: bounds(1060, 240), browser: bounds(500, 560) });
  });

  it('the list follows the browser into a screen on the left', () => {
    expect(align(onLeft, { ...onLeft, browser: bounds(-1000, 760) }, 'left', screen).list).toEqual(bounds(-1240, 240));
  });

  it('the frame of a window is not taken for a move of the user', () => {
    expect(moved(bounds(0, 240, 0, 750), bounds(1, 240, 20, 725))).toBe(false);
    expect(moved(bounds(0, 240), bounds(100, 240))).toBe(true);
  });
});

describe('another program that places the windows', () => {
  it('is known because it moves both at once', () => {
    expect(areBothMoved(onLeft, { list: bounds(0, 650), browser: bounds(650, 650) })).toBe(true);
  });

  it('is known because it puts a window back where it was', () => {
    const browser: Bounds = bounds(650, 650);
    expect(isUndone(onLeft, { ...onLeft, browser }, { browser })).toBe(true);
    expect(isUndone(onLeft, { ...onLeft, browser }, {})).toBe(false);
    expect(isUndone(onLeft, onLeft, { browser })).toBe(false);
  });

  it('is known also when the two places are only a few pixels apart', () => {
    const list: Bounds = bounds(106, 229);
    expect(isUndone(onLeft, { ...onLeft, list }, { list })).toBe(true);
  });

  it('is not a person who moves a window to a new place', () => {
    const now: Pair = { ...onLeft, browser: bounds(500, 700) };
    expect(areBothMoved(onLeft, now)).toBe(false);
    expect(isUndone(onLeft, now, { browser: bounds(650, 650) })).toBe(false);
  });

  it('is not the system that refuses a narrow window', () => {
    const list: Bounds = bounds(100, 300);
    expect(isUndone(onLeft, { ...onLeft, list }, { list })).toBe(false);
  });
});
