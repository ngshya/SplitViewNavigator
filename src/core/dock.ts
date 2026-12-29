/**
 * Where the window of the list and the browser go, side by side. They share an
 * edge: when it moves, both change width and their far edges stay.
 */
import { MIN_WIDTH, type ListSide } from './list-options';

/** Place and size of a window, in pixels. */
export interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Something about each of the two windows. */
export interface Both<T> {
  readonly list: T;
  readonly browser: T;
}

/** The two windows. */
export type Pair = Both<Bounds>;

/** The browser does not become narrower than this. */
const MIN_BROWSER: number = 500;

/** More than the title bar and the frame that some systems add to the bounds. */
const FRAME: number = 40;

/** What a system may change when it rounds the bounds. */
const ROUNDING: number = 2;

/**
 * Fills a part of the screen with the two windows.
 *
 * @param area - The part to fill.
 */
export function fill(area: Bounds, listWidth: number, side: ListSide): Pair {
  const list: Bounds = {
    ...area,
    left: side === 'left' ? area.left : right(area) - listWidth,
    width: listWidth,
  };
  return { list, browser: reach(area, list, side) };
}

/** The part of the screen that the two windows take together. */
export function around({ list, browser }: Pair): Bounds {
  const left: number = Math.min(list.left, browser.left);
  return { ...browser, left, width: Math.max(right(list), right(browser)) - left };
}

/** A place for the list in the middle of the browser, so in the same screen. */
export function inside(browser: Bounds, listWidth: number): Bounds {
  return { ...browser, left: Math.round(browser.left + (browser.width - listWidth) / 2), width: listWidth };
}

/** The browser when the list beside it closes. */
export function giveBack(browser: Bounds, listWidth: number, side: ListSide): Bounds {
  return {
    ...browser,
    left: side === 'left' ? browser.left - listWidth : browser.left,
    width: browser.width + listWidth,
  };
}

/**
 * Puts the windows side by side again after the user changed one of them.
 *
 * @param before - Where they were side by side.
 * @param now - Where they are.
 * @param side - The side of the list.
 * @param screen - The screen of the list.
 */
export function align(before: Pair, now: Pair, side: ListSide, screen: Bounds): Pair {
  const { list, browser } = now;
  if (Math.abs(list.height - before.list.height) > FRAME && browser.height === before.browser.height) {
    const { top, height } = list;
    return { list, browser: { ...reach(browser, list, side), top, height } };
  }
  if (list.width !== before.list.width) return { list, browser: reach(browser, list, side) };

  const farEdge = (window: Bounds): number => (side === 'left' ? right(window) : window.left);
  const isEdgeBetween: boolean =
    browser.width !== before.browser.width && farEdge(browser) === farEdge(before.browser);
  if (isEdgeBetween) {
    const room: number = side === 'left' ? browser.left - list.left : right(list) - right(browser);
    const width: number = Math.max(room, MIN_WIDTH);
    const left: number = side === 'left' ? list.left : right(list) - width;
    const next: Bounds = { ...browser, left, width };
    return { list: next, browser: reach(browser, next, side) };
  }

  const beside: Bounds = {
    ...browser,
    left: side === 'left' ? browser.left - list.width : right(browser),
    width: list.width,
  };
  const fits: boolean = side === 'left' ? beside.left >= screen.left : right(beside) <= right(screen);
  if (fits || !isIn(browser, screen)) return { list: beside, browser };
  const atEdge: Bounds = { ...beside, left: side === 'left' ? screen.left : right(screen) - list.width };
  return { list: atEdge, browser: reach(browser, atEdge, side) };
}

/**
 * Tells whether another program has placed both windows, as a tiling window
 * manager does. A person changes one at a time.
 *
 * @param asked - Where the windows were asked to go.
 * @param now - Where they are.
 */
export function areBothMoved(asked: Pair, now: Pair): boolean {
  return moved(asked.list, now.list) && moved(asked.browser, now.browser);
}

/**
 * Tells whether a window went back to where it was before the extension placed
 * it. A person would rather move it to a new place.
 *
 * @param from - Where the windows placed a moment ago were before.
 */
export function isUndone(asked: Pair, now: Pair, from: Partial<Pair>): boolean {
  return isBack(asked.list, now.list, from.list) || isBack(asked.browser, now.browser, from.browser);
}

/** Tells whether a window is really in another place, and not only by its frame. */
export function moved(from: Bounds, to: Bounds): boolean {
  return isApart(from, to, FRAME);
}

/** Tells whether the middle of the browser is in this screen. */
export function isIn(browser: Bounds, screen: Bounds): boolean {
  const middle: number = browser.left + browser.width / 2;
  return middle >= screen.left && middle < right(screen);
}

function isBack(asked: Bounds, now: Bounds, from: Bounds | undefined): boolean {
  // Exact, because a manager may leave only a small space around the windows.
  if (from === undefined || isApart(from, now, ROUNDING)) return false;
  // One that is only wider was refused by the system, which has a limit.
  return isApart(asked, now, ROUNDING) && isApart({ ...asked, width: Math.max(asked.width, now.width) }, now, ROUNDING);
}

function isApart(a: Bounds, b: Bounds, distance: number): boolean {
  return (
    Math.abs(a.left - b.left) > distance ||
    Math.abs(a.top - b.top) > distance ||
    Math.abs(a.width - b.width) > distance ||
    Math.abs(a.height - b.height) > distance
  );
}

/** Moves the edge of the browser to the list, and leaves the far one. */
function reach(browser: Bounds, list: Bounds, side: ListSide): Bounds {
  if (side === 'left') {
    const left: number = right(list);
    return { ...browser, left, width: Math.max(right(browser) - left, MIN_BROWSER) };
  }
  const width: number = Math.max(list.left - browser.left, MIN_BROWSER);
  return { ...browser, left: list.left - width, width };
}

function right(window: Bounds): number {
  return window.left + window.width;
}
