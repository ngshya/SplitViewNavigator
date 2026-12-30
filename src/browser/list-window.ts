/**
 * The window of the list, beside the browser. It exists because the side panel
 * cannot be narrower than 360 pixels, and a window can.
 *
 * The icon opens and closes it, and a shortcut reaches it. While it is open, `src/panel/follow.ts` keeps it
 * beside the browser.
 */
import { giveBack, inside } from '../core/dock';
import type { ListSide } from '../core/list-options';
import { readSide, readWidth } from './list-options-store';
import { read, save } from './store';
import { inTurn } from './turns';
import { makeNormal, placeWindow, readWindow, type WindowInfo, type WindowState } from './windows';

const LISTS: string = 'lists';
const PARAMETER: string = 'window';

/** The name of the shortcut in the manifest. The user chooses the keys in the browser. */
const SHORTCUT: string = 'reach-list';

/** Where a list hears that the shortcut has reached it. */
const REACHED: string = 'reached';

/** What must be known to give the place back when the list is gone. */
export interface OpenList {
  readonly listId: number;
  readonly browserId: number;
  readonly width: number;
  readonly side: ListSide;
  /** How the browser was before, and will be again. */
  readonly before: WindowState;
  /**
   * Whether the browser made room for the list. Not yet when the list is opening,
   * and no longer when another program places the windows.
   */
  readonly inPlace: boolean;
}

/** Connects the icon and the shortcut. To be called each time the service worker starts. */
export function connectListWindow(): void {
  chrome.action.onClicked.addListener((tab: chrome.tabs.Tab): void => {
    inTurn('lists', (): Promise<void> => toggle(tab.windowId)).catch(report);
  });
  chrome.commands.onCommand.addListener((command: string, tab?: chrome.tabs.Tab): void => {
    if (command !== SHORTCUT || tab === undefined) return;
    inTurn('lists', (): Promise<void> => reach(tab.windowId)).catch(report);
  });
  chrome.windows.onRemoved.addListener((windowId: number): void => {
    inTurn('lists', (): Promise<void> => forget(windowId)).catch(report);
  });
}

/** Reads from the address of the page which browser window it is beside. */
export function browserOf(query: string): number | null {
  const value: string | null = new URLSearchParams(query).get(PARAMETER);
  return value === null ? null : Number(value);
}

/**
 * Works on an open list and saves what changed. The icon waits for the end, so
 * the list is never closed with the windows half way.
 *
 * @returns The list as it is now, or `undefined` when it is not known.
 */
export async function changeList(
  listId: number,
  change: (list: OpenList) => Promise<OpenList>,
): Promise<OpenList | undefined> {
  return inTurn('lists', async (): Promise<OpenList | undefined> => {
    const lists: OpenList[] = await readLists();
    const known: OpenList | undefined = lists.find((list: OpenList): boolean => list.listId === listId);
    if (known === undefined) return undefined;
    const changed: OpenList = await change(known);
    if (changed === known) return known;
    await save(
      LISTS,
      lists.map((list: OpenList): OpenList => (list === known ? changed : list)),
    );
    return changed;
  });
}

async function toggle(browserId: number): Promise<void> {
  const list: OpenList | undefined = (await readLists()).find((l: OpenList): boolean => l.browserId === browserId);
  if (list !== undefined && (await readWindow(list.listId)) !== null) {
    // The place is given back by `forget`, as when the user closes the window.
    await chrome.windows.remove(list.listId);
    return;
  }
  await open(browserId);
}

/** From the browser goes to its list, opening it if needed. From the list goes back. */
async function reach(windowId: number): Promise<void> {
  const lists: OpenList[] = await readLists();
  const left: OpenList | undefined = lists.find((l: OpenList): boolean => l.listId === windowId);
  if (left !== undefined) {
    await chrome.windows.update(left.browserId, { focused: true });
    return;
  }
  const list: OpenList | undefined = lists.find((l: OpenList): boolean => l.browserId === windowId);
  if (list === undefined || (await readWindow(list.listId)) === null) {
    await open(windowId);
    return;
  }
  await chrome.windows.update(list.listId, { focused: true });
  const channel: BroadcastChannel = new BroadcastChannel(REACHED);
  channel.postMessage(list.browserId);
  channel.close();
}

/**
 * Calls a function when the shortcut reaches the list of a browser window. A list that
 * is opened by the shortcut is not told, because it is not listening yet.
 */
export function onReached(browserId: number, listener: () => void): void {
  new BroadcastChannel(REACHED).addEventListener('message', (event: MessageEvent<unknown>): void => {
    if (event.data === browserId) listener();
  });
}

/** Opens the list over the browser. The list itself then puts both in place. */
async function open(browserId: number): Promise<void> {
  const found: WindowInfo | null = await readWindow(browserId);
  if (found === null) return;
  // Nothing can be beside a window in full screen.
  if (found.state === 'fullscreen') await makeNormal(browserId);
  const browser: WindowInfo = (await readWindow(browserId)) ?? found;
  const width: number = await readWidth();
  const page: chrome.windows.CreateData = { url: `panel.html?${PARAMETER}=${browserId}`, type: 'popup' };
  const created: chrome.windows.Window | undefined = await chrome.windows
    .create({ ...page, ...inside(browser.bounds, width) })
    // The browser refuses a place out of the screen, and then chooses one.
    .catch((): Promise<chrome.windows.Window | undefined> => chrome.windows.create({ ...page, width }));
  if (created?.id === undefined) throw new Error('The window of the list has no id.');
  const others: OpenList[] = (await readLists()).filter((l: OpenList): boolean => l.browserId !== browserId);
  const list: OpenList = { listId: created.id, browserId, width, side: await readSide(), before: found.state, inPlace: false };
  await save(LISTS, [...others, list]);
}

/** Cleans up after a closed window, which may be a list or a browser. */
async function forget(windowId: number): Promise<void> {
  const lists: OpenList[] = await readLists();
  const list: OpenList | undefined = lists.find(
    (l: OpenList): boolean => l.listId === windowId || l.browserId === windowId,
  );
  if (list === undefined) return;
  await save(
    LISTS,
    lists.filter((l: OpenList): boolean => l !== list),
  );
  if (list.browserId === windowId) {
    if ((await readWindow(list.listId)) !== null) await chrome.windows.remove(list.listId);
    return;
  }
  const browser: WindowInfo | null = await readWindow(list.browserId);
  // Minimized or in full screen, the browser has no place to take back.
  if (browser?.state !== 'normal') return;
  if (list.inPlace) await placeWindow(list.browserId, giveBack(browser.bounds, list.width, list.side));
  if (list.before !== 'normal') await chrome.windows.update(list.browserId, { state: list.before });
}

async function readLists(): Promise<OpenList[]> {
  return ((await read(LISTS)) ?? []) as OpenList[];
}

function report(error: unknown): void {
  console.error('The window of the list did not open or close as it should.', error);
}
