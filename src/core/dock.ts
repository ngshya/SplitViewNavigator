/**
 * Where the window of the list and the browser go, side by side. The list is
 * always on the left, and the right edge of the browser stays where it is.
 */

/** Place and size of a window, in pixels. */
export interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The two windows. */
export interface Pair {
  readonly list: Bounds;
  readonly browser: Bounds;
}

/** The browser does not become narrower than this. */
const MIN_BROWSER: number = 500;

/** More than the title bar and the frame that some systems add to the bounds. */
const FRAME: number = 40;

/**
 * Fills the screen with the two windows.
 *
 * @param screen - The part of the screen that windows can use.
 */
export function fill(screen: Bounds, listWidth: number): Pair {
  return {
    list: { ...screen, width: listWidth },
    browser: moveLeftEdge(screen, screen.left + listWidth),
  };
}

/** A place for the list in the middle of the browser, so in the same screen. */
export function inside(browser: Bounds, listWidth: number): Bounds {
  return { ...browser, left: Math.round(browser.left + (browser.width - listWidth) / 2), width: listWidth };
}

/** The browser when the list beside it closes. */
export function giveBack(browser: Bounds, listWidth: number): Bounds {
  return { ...browser, left: browser.left - listWidth, width: browser.width + listWidth };
}

/**
 * Puts the windows side by side again after a change.
 *
 * @param now - Where the windows are.
 * @param listWidth - The width of the list before the change. If the list has
 * another one, the user has changed it and the browser adapts. Otherwise the
 * list goes beside the browser.
 * @param screen - The screen of the list.
 */
export function align(now: Pair, listWidth: number, screen: Bounds): Pair {
  const { list, browser } = now;
  if (list.width !== listWidth) return { list, browser: moveLeftEdge(browser, list.left + list.width) };
  const beside: Bounds = { ...browser, left: browser.left - list.width, width: list.width };
  if (beside.left >= screen.left || !isIn(browser, screen)) return { list: beside, browser };
  return {
    list: { ...beside, left: screen.left },
    browser: moveLeftEdge(browser, screen.left + list.width),
  };
}

/** Tells whether a window is really in another place, and not only by its frame. */
export function moved(from: Bounds, to: Bounds): boolean {
  return (
    Math.abs(from.left - to.left) > FRAME ||
    Math.abs(from.top - to.top) > FRAME ||
    Math.abs(from.width - to.width) > FRAME ||
    Math.abs(from.height - to.height) > FRAME
  );
}

function moveLeftEdge(browser: Bounds, left: number): Bounds {
  return { ...browser, left, width: Math.max(browser.left + browser.width - left, MIN_BROWSER) };
}

/** Tells whether the middle of the browser is in this screen. */
export function isIn(browser: Bounds, screen: Bounds): boolean {
  const middle: number = browser.left + browser.width / 2;
  return middle >= screen.left && middle < screen.left + screen.width;
}
