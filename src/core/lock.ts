/**
 * The locked tab: it keeps its pane of the split, and what is opened goes in
 * the other one, the free pane. Pure functions, no browser.
 */
import { mateOf, sideOf } from './planner';
import type { Action, Side, Snapshot, TabAction, TabInfo } from './types';

/** The locked tab of a window. The ids last until the browser is closed. */
export interface Lock {
  readonly windowId: number;
  readonly tabId: number;
}

/** The locked tab, or `undefined` when there is none in a split. */
export function lockedTab(tabs: Snapshot, lockedId: number | null): TabInfo | undefined {
  const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === lockedId);
  return tab !== undefined && mateOf(tabs, tab) !== undefined ? tab : undefined;
}

/** The side of the free pane when the locked split is in view, or `null`. */
export function freeSideOf(tabs: Snapshot, lockedId: number | null): Side | null {
  const locked: TabInfo | undefined = lockedTab(tabs, lockedId);
  if (locked === undefined || !(locked.active || mateOf(tabs, locked)?.active === true)) return null;
  return freeSide(tabs, locked);
}

/**
 * Changes an action so that the locked tab keeps its pane. Without a locked
 * split in view the action stays as it is.
 */
export function respectLock(tabs: Snapshot, lockedId: number | null, action: Action): Action {
  const side: Side | null = freeSideOf(tabs, lockedId);
  if (side === null || lockedId === null) return action;
  switch (action.type) {
    case 'newTab':
      return { type: 'newTab', side };
    case 'openLink':
      // From the free page too the link opens in the free pane. That page was not left on purpose.
      return action.tabId === lockedId ? action : { ...action, tabId: lockedId, closeOld: false };
    case 'open':
    case 'place': {
      const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === action.tabId);
      if (tab === undefined || isInPair(tabs, lockedId, tab)) return action;
      // A split out of view is shown again whole.
      if (action.type === 'open' && mateOf(tabs, tab) !== undefined) return action;
      return { type: 'place', tabId: tab.id, side };
    }
    default:
      return action;
  }
}

/**
 * Finds the place of a tab that was opened outside the list: with Ctrl+T, by a
 * page, or by another app. The browser already shows it, over the split.
 *
 * @param openerId - The tab it was opened from, when the browser says it.
 * @returns What to do, or `null` to leave it where it is.
 */
export function placeNewTab(tabs: Snapshot, lockedId: number | null, tabId: number, openerId: number | undefined): TabAction | null {
  const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === tabId);
  const locked: TabInfo | undefined = lockedTab(tabs, lockedId);
  if (tab === undefined || locked === undefined || tab.pinned || mateOf(tabs, tab) !== undefined) return null;
  const opener: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === openerId);
  // Without an opener, the tab in view before is the one seen last.
  const before: TabInfo | undefined =
    opener ?? tabs.filter((t: TabInfo): boolean => t !== tab).reduce((a: TabInfo, b: TabInfo): TabInfo => (b.lastAccessed > a.lastAccessed ? b : a));
  if (!isInPair(tabs, locked.id, before)) return null;
  return { type: 'place', tabId, side: freeSide(tabs, locked), besideId: locked.id };
}

/** Locks a tab in its window, in place of the one before. `null` unlocks. */
export function withLock(locks: readonly Lock[], windowId: number, tabId: number | null): Lock[] {
  const others: Lock[] = locks.filter((lock: Lock): boolean => lock.windowId !== windowId);
  return tabId === null ? others : [...others, { windowId, tabId }];
}

/** Reads the saved locks, of any kind: they can come from another version. */
export function parseLocks(saved: unknown): Lock[] {
  if (!Array.isArray(saved)) return [];
  return saved.filter((value: unknown): value is Lock => {
    const { windowId, tabId } = (value ?? {}) as Partial<Record<keyof Lock, unknown>>;
    return typeof windowId === 'number' && typeof tabId === 'number';
  });
}

function freeSide(tabs: Snapshot, locked: TabInfo): Side {
  return sideOf(tabs, locked) === 'left' ? 'right' : 'left';
}

/** Whether a tab is the locked one or its mate. */
function isInPair(tabs: Snapshot, lockedId: number, tab: TabInfo): boolean {
  return tab.id === lockedId || mateOf(tabs, tab)?.id === lockedId;
}
