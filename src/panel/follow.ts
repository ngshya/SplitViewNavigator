/**
 * Keeps the window of the list beside its browser. It runs in the list, so it
 * lives as long as there is something to keep in place, and knows the screen.
 *
 * It gives up as soon as another program places the windows: a tiling window
 * manager keeps them side by side by itself.
 */
import { changeList, type OpenList } from '../browser/list-window';
import { placeWindow, readWindow, type WindowInfo } from '../browser/windows';
import { align, areBothMoved, around, fill, inside, isIn, isUndone, moved, type Bounds, type Pair } from '../core/dock';
import type { ListSide } from '../core/list-options';

/** Long enough for the end of a drag, in milliseconds. */
const DELAY: number = 120;

/** How long a window placed by the extension can be put back by another program, in milliseconds. */
const JUST_PLACED: number = 1000;

/** Windows put back twice in this time are not moved by a person. */
const FIGHT: number = 3000;

/** What the settings can ask while the list is open. */
export interface Follower {
  /** Moves the list to a side of the browser, in the same part of the screen. */
  changeSide(side: ListSide): void;
}

/**
 * Fills the screen with the list and its browser, then follows the browser.
 *
 * @param browserId - The window to follow.
 * @param report - Called when a window cannot be moved.
 */
export async function follow(browserId: number, report: (error: unknown) => void): Promise<Follower> {
  const listId: number = (await chrome.windows.getCurrent()).id ?? chrome.windows.WINDOW_ID_NONE;
  /** Where the windows were asked to go. Their frames may keep them a little away. */
  let asked: Pair = fill(screenOfList(), 0, 'left');
  /** Where the windows were before they were placed, and when that was. */
  let placed: { from: Partial<Pair>; at: number } = { from: {}, at: 0 };
  /** Whether the list was already sent to look for the screen of the browser. */
  let searching: boolean = false;
  /** When the work of the extension was undone the last time. */
  let undoneAt: number = 0;
  /** Whether another program places the windows. */
  let isManaged: boolean = false;

  async function place(which: keyof Pair, bounds: Bounds): Promise<void> {
    const windowId: number = which === 'list' ? listId : browserId;
    const from: Bounds | undefined = (await readWindow(windowId))?.bounds;
    await placeWindow(windowId, bounds);
    if (from !== undefined) placed = { from: { [which]: from }, at: Date.now() };
  }

  async function fillArea(area: Bounds, list: OpenList): Promise<OpenList> {
    asked = fill(area, list.width, list.side);
    await place('browser', asked.browser);
    await place('list', asked.list);
    return { ...list, inPlace: true };
  }

  /** Tells whether this is the second time in a row that the work was undone. */
  function isFight(now: Pair): boolean {
    const time: number = Date.now();
    if (time - placed.at > JUST_PLACED || !isUndone(asked, now, placed.from)) return false;
    const isSecond: boolean = time - undoneAt < FIGHT;
    undoneAt = time;
    return isSecond;
  }

  async function settle(known: OpenList): Promise<OpenList> {
    if (isManaged) return known;
    const browser: WindowInfo | null = await readWindow(browserId);
    const list: WindowInfo | null = await readWindow(listId);
    if (browser === null || list?.state !== 'normal') return known;
    if (browser.state !== 'normal' && browser.state !== 'maximized') return known;

    const now: Pair = { list: list.bounds, browser: browser.bounds };
    isManaged = areBothMoved(asked, now) || isFight(now);
    if (isManaged) {
      // Who places the windows will also fill the place of the list.
      return { ...known, inPlace: false, before: 'normal' };
    }
    if (!isIn(now.browser, screenOfList()) && !searching) {
      // Only from there the list can know the size of that screen.
      searching = true;
      asked = { list: inside(now.browser, known.width), browser: now.browser };
      await place('list', asked.list);
      request();
      return known;
    }
    searching = false;
    // As large as possible, but with the list still in sight.
    if (browser.state === 'maximized') return { ...(await fillArea(screenOfList(), known)), before: 'maximized' };

    const next: Pair = align(asked, now, known.side, screenOfList());
    const byUser: boolean = moved(asked.browser, now.browser);
    const isListAway: boolean = !isSame(asked.list, next.list) || moved(now.list, next.list);
    asked = next;
    if (!isSame(now.browser, next.browser)) await place('browser', next.browser);
    if (isListAway && !isSame(now.list, next.list)) await place('list', next.list);
    if (!byUser && known.width === next.list.width) return known;
    return { ...known, width: next.list.width, before: byUser ? 'normal' : known.before };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  function request(): void {
    clearTimeout(timer);
    timer = setTimeout((): void => {
      changeList(listId, settle).catch(report);
    }, DELAY);
  }

  async function moveTo(side: ListSide, known: OpenList): Promise<OpenList> {
    const browser: WindowInfo | null = await readWindow(browserId);
    if (isManaged || browser?.state !== 'normal') return known;
    return fillArea(around({ list: asked.list, browser: browser.bounds }), { ...known, side });
  }

  const found: OpenList | undefined = await changeList(listId, async (list: OpenList): Promise<OpenList> =>
    list.browserId === browserId ? fillArea(screenOfList(), list) : list,
  );
  if (found?.browserId === browserId) {
    chrome.windows.onBoundsChanged.addListener((changed: chrome.windows.Window): void => {
      if (changed.id === browserId || changed.id === listId) request();
    });
    // The system may have given the list another width than the one asked for.
    request();
  } else {
    // The browser opened again the windows of the day before.
    window.close();
  }
  return {
    changeSide(side: ListSide): void {
      changeList(listId, (list: OpenList): Promise<OpenList> => moveTo(side, list)).catch(report);
    },
  };
}

/** The part of the screen of the list that windows can use. */
function screenOfList(): Bounds {
  // All the browsers have the first two, but the types leave them out because they are not a standard.
  const { availLeft = 0, availTop = 0, availWidth, availHeight } = screen as Screen & {
    availLeft?: number;
    availTop?: number;
  };
  return { left: availLeft, top: availTop, width: availWidth, height: availHeight };
}

function isSame(a: Bounds, b: Bounds): boolean {
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}
