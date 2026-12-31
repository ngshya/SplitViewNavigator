/**
 * What the panel shows for each tab, worked out without touching the page.
 */
import { freeSideOf } from './lock';
import { mateOf, sideOf } from './planner';
import type { Side, Snapshot, TabInfo } from './types';

/** One line of the list. */
export interface Row {
  readonly id: number;
  readonly title: string;
  readonly url: string;
  /** Address of the icon, or `null` when the list cannot or must not load it. */
  readonly icon: string | null;
  readonly active: boolean;
  /** Whether the tab is on screen: active, or beside the active one. */
  readonly inView: boolean;
  readonly pinned: boolean;
  /** `null` when there is nothing to silence. */
  readonly sound: 'playing' | 'muted' | null;
  /** Side of the split, or `null` outside a split. */
  readonly half: Side | null;
  /** Whether the side buttons have something to pair the tab with. */
  readonly canPlace: boolean;
  /** Whether the tab keeps its pane of the split. */
  readonly locked: boolean;
  /** The side that the tab cannot take, because it is locked. */
  readonly blocked: Side | null;
  /** Whether the tab matches the search. */
  readonly matches: boolean;
}

/** Icons of the browser itself (`chrome://`) are refused inside a page. */
const LOADABLE_ICON: RegExp = /^(https?:|data:image\/)/i;

/** Icons that are already here: no request leaves. */
const LOCAL_ICON: RegExp = /^data:image\//i;

/**
 * Builds the rows of the list, one per tab and in the same order.
 *
 * @param tabs - The tabs of the window.
 * @param search - The text to look for in titles and addresses.
 * @param lockedId - The tab that keeps its pane, see `lock.ts`.
 */
export function rowsOf(tabs: Snapshot, search: string, lockedId: number | null = null): Row[] {
  const free: Side | null = freeSideOf(tabs, lockedId);
  const lockedSide: Side | null = free === null ? null : free === 'left' ? 'right' : 'left';
  const wanted: string = search.trim().toLowerCase();
  return tabs.map((tab: TabInfo): Row => {
    const mate: TabInfo | undefined = mateOf(tabs, tab);
    return {
      id: tab.id,
      title: tab.title === '' ? tab.url : tab.title,
      url: tab.url,
      icon: iconOf(tab),
      active: tab.active,
      inView: tab.active || mate?.active === true,
      pinned: tab.pinned,
      sound: tab.muted ? 'muted' : tab.audible ? 'playing' : null,
      half: sideOf(tabs, tab),
      canPlace: !tab.active || mate !== undefined,
      locked: tab.id === lockedId && mate !== undefined,
      // The two tabs of the split can still swap.
      blocked: tab.active || mate?.active === true ? null : lockedSide,
      matches: tab.title.toLowerCase().includes(wanted) || tab.url.toLowerCase().includes(wanted),
    };
  });
}

/**
 * The list is never incognito, not even when its tabs are. It would ask the site
 * for the icon from the normal profile, and leave it in the cache.
 */
function iconOf({ favIconUrl, incognito }: TabInfo): string | null {
  const allowed: RegExp = incognito ? LOCAL_ICON : LOADABLE_ICON;
  return favIconUrl !== null && allowed.test(favIconUrl) ? favIconUrl : null;
}
