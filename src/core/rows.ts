/**
 * What the panel shows for each tab, worked out without touching the page.
 */
import { mateOf, sideOf } from './planner';
import type { Side, Snapshot, TabInfo } from './types';

/** One line of the list. */
export interface Row {
  readonly id: number;
  readonly title: string;
  readonly url: string;
  /** Address of the icon, or `null` when a page cannot load it. */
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
  /** Whether the tab matches the search. */
  readonly matches: boolean;
}

/** Icons of the browser itself (`chrome://`) are refused inside a page. */
const LOADABLE_ICON: RegExp = /^(https?:|data:image\/)/i;

/**
 * Builds the rows of the list, one per tab and in the same order.
 *
 * @param tabs - The tabs of the window.
 * @param search - The text to look for in titles and addresses.
 */
export function rowsOf(tabs: Snapshot, search: string): Row[] {
  const wanted: string = search.trim().toLowerCase();
  return tabs.map((tab: TabInfo): Row => {
    const mate: TabInfo | undefined = mateOf(tabs, tab);
    return {
      id: tab.id,
      title: tab.title === '' ? tab.url : tab.title,
      url: tab.url,
      icon: tab.favIconUrl !== null && LOADABLE_ICON.test(tab.favIconUrl) ? tab.favIconUrl : null,
      active: tab.active,
      inView: tab.active || mate?.active === true,
      pinned: tab.pinned,
      sound: tab.muted ? 'muted' : tab.audible ? 'playing' : null,
      half: sideOf(tabs, tab),
      canPlace: !tab.active || mate !== undefined,
      matches: tab.title.toLowerCase().includes(wanted) || tab.url.toLowerCase().includes(wanted),
    };
  });
}
