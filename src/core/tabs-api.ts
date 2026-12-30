import type { TabInfo } from './types';

/**
 * The only door to the tabs of one window. The real one talks to the browser
 * (`chrome-tabs.ts`), the tests use an imitation in memory.
 *
 * Every method rejects when the browser refuses the change.
 */
export interface TabsApi {
  /** Whether this browser can create and dissolve splits (Chromium 155). */
  readonly canSplit: boolean;
  /** Reads all the tabs, in the order of the strip. */
  query(): Promise<TabInfo[]>;
  /**
   * Opens a new tab, without showing it, and returns its id. Without an address
   * it has the page that the browser gives to the new tabs.
   */
  create(url: string | null, index: number): Promise<number>;
  /** Moves a tab. `index` is its final position. */
  move(tabId: number, index: number): Promise<void>;
  /** Adds a tab to a group. */
  group(tabId: number, groupId: number): Promise<void>;
  ungroup(tabId: number): Promise<void>;
  setPinned(tabId: number, pinned: boolean): Promise<void>;
  activate(tabId: number): Promise<void>;
  close(tabId: number): Promise<void>;
  reload(tabId: number): Promise<void>;
  setMuted(tabId: number, muted: boolean): Promise<void>;
  /** Joins two adjacent tabs. The sides follow the order of the strip. */
  createSplit(leftId: number, rightId: number): Promise<void>;
  unsplit(splitViewId: number): Promise<void>;
}
