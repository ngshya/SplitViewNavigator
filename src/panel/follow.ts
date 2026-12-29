/**
 * Keeps the window of the list beside its browser. It runs in the list, so it
 * lives as long as there is something to keep in place, and knows the screen.
 */
import { changeList, type OpenList } from '../browser/list-window';
import { placeWindow, readWindow, type WindowInfo } from '../browser/windows';
import { align, fill, inside, isIn, moved, type Bounds, type Pair } from '../core/dock';

/** Long enough for the end of a drag, in milliseconds. */
const DELAY: number = 120;

/**
 * Fills the screen with the list and its browser, then follows the browser.
 *
 * @param browserId - The window to follow.
 * @param report - Called when a window cannot be moved.
 */
export async function follow(browserId: number, report: (error: unknown) => void): Promise<void> {
  const listId: number = (await chrome.windows.getCurrent()).id ?? chrome.windows.WINDOW_ID_NONE;
  /** Where the windows were asked to go. Their frames may keep them a little away. */
  let asked: Pair | undefined;
  /** Whether the list was already sent to look for the screen of the browser. */
  let searching: boolean = false;

  async function fillScreen(list: OpenList): Promise<OpenList> {
    asked = fill(screenOfList(), list.width);
    await placeWindow(browserId, asked.browser);
    await placeWindow(list.listId, asked.list);
    return { ...list, inPlace: true };
  }

  async function settle(known: OpenList): Promise<OpenList> {
    const browser: WindowInfo | null = await readWindow(browserId);
    const list: WindowInfo | null = await readWindow(known.listId);
    if (browser === null || list?.state !== 'normal') return known;
    if (browser.state !== 'normal' && browser.state !== 'maximized') return known;

    if (!isIn(browser.bounds, screenOfList()) && !searching) {
      // Only from there the list can know the size of that screen.
      searching = true;
      await placeWindow(known.listId, inside(browser.bounds, known.width));
      request();
      return known;
    }
    searching = false;
    // As large as possible, but with the list still in sight.
    if (browser.state === 'maximized') return { ...(await fillScreen(known)), before: 'maximized' };

    const now: Pair = { list: list.bounds, browser: browser.bounds };
    const next: Pair = align(now, known.width, screenOfList());
    const byUser: boolean = asked !== undefined && moved(asked.browser, now.browser);
    if (!isSame(now.browser, next.browser)) await placeWindow(browserId, next.browser);
    if (asked === undefined || !isSame(asked.list, next.list) || moved(now.list, next.list)) {
      if (!isSame(now.list, next.list)) await placeWindow(known.listId, next.list);
    }
    asked = next;
    if (!byUser && known.width === list.bounds.width) return known;
    return { ...known, width: list.bounds.width, before: byUser ? 'normal' : known.before };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  function request(): void {
    clearTimeout(timer);
    timer = setTimeout((): void => {
      changeList(listId, settle).catch(report);
    }, DELAY);
  }

  const found: OpenList | undefined = await changeList(listId, async (list: OpenList): Promise<OpenList> =>
    list.browserId === browserId ? fillScreen(list) : list,
  );
  if (found?.browserId !== browserId) {
    // The browser opened again the windows of the day before.
    window.close();
    return;
  }
  chrome.windows.onBoundsChanged.addListener((changed: chrome.windows.Window): void => {
    if (changed.id === browserId || changed.id === listId) request();
  });
  // The system may have given the list another width than the one asked for.
  request();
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
