/**
 * The real tabs, through `chrome.tabs`. Works the same in Chrome and Brave.
 */
import type { TabsApi } from '../core/tabs-api';
import { NONE, type TabInfo } from '../core/types';

/**
 * Connects to the tabs of one window.
 *
 * @param windowId - The window of the panel.
 */
export function createChromeTabs(windowId: number): TabsApi {
  return {
    canSplit: typeof chrome.tabs.createSplit === 'function' && typeof chrome.tabs.unsplit === 'function',
    async query(): Promise<TabInfo[]> {
      return (await chrome.tabs.query({ windowId })).flatMap(toTabInfo);
    },
    async create(url: string | null, index: number): Promise<number> {
      const { id } = await chrome.tabs.create({ windowId, index, active: false, ...(url === null ? {} : { url }) });
      if (id === undefined) throw new Error('The new tab has no id.');
      return id;
    },
    async move(tabId: number, index: number): Promise<void> {
      await chrome.tabs.move(tabId, { index });
    },
    async group(tabId: number, groupId: number): Promise<void> {
      await chrome.tabs.group({ tabIds: [tabId], groupId });
    },
    async ungroup(tabId: number): Promise<void> {
      await chrome.tabs.ungroup([tabId]);
    },
    async setPinned(tabId: number, pinned: boolean): Promise<void> {
      await chrome.tabs.update(tabId, { pinned });
    },
    async activate(tabId: number): Promise<void> {
      await chrome.tabs.update(tabId, { active: true });
    },
    async close(tabId: number): Promise<void> {
      await chrome.tabs.remove(tabId);
    },
    async reload(tabId: number): Promise<void> {
      await chrome.tabs.reload(tabId);
    },
    async setMuted(tabId: number, muted: boolean): Promise<void> {
      await chrome.tabs.update(tabId, { muted });
    },
    async createSplit(leftId: number, rightId: number): Promise<void> {
      await chrome.tabs.createSplit([leftId, rightId]);
    },
    async unsplit(splitViewId: number): Promise<void> {
      await chrome.tabs.unsplit(splitViewId);
    },
  };
}

/**
 * Calls a function after every change of the tabs, in any window: a tab may
 * come from another one, and reading the list again costs little.
 */
export function onTabsChange(listener: () => void): void {
  // A listener with no parameters fits all the events.
  chrome.tabs.onCreated.addListener(listener);
  chrome.tabs.onRemoved.addListener(listener);
  chrome.tabs.onUpdated.addListener(listener);
  chrome.tabs.onMoved.addListener(listener);
  chrome.tabs.onActivated.addListener(listener);
  chrome.tabs.onAttached.addListener(listener);
  chrome.tabs.onDetached.addListener(listener);
  chrome.tabs.onReplaced.addListener(listener);
}

/** Keeps the facts the extension uses. Tabs without an id cannot be changed. */
function toTabInfo(tab: chrome.tabs.Tab): TabInfo[] {
  if (tab.id === undefined) return [];
  return [
    {
      id: tab.id,
      index: tab.index,
      title: tab.title ?? '',
      // A tab that is just opening has only the address it is going to.
      url: tab.url === undefined || tab.url === '' ? (tab.pendingUrl ?? '') : tab.url,
      favIconUrl: tab.favIconUrl ?? null,
      incognito: tab.incognito,
      active: tab.active,
      pinned: tab.pinned,
      audible: tab.audible ?? false,
      muted: tab.mutedInfo?.muted ?? false,
      lastAccessed: tab.lastAccessed,
      groupId: tab.groupId,
      splitViewId: tab.splitViewId ?? NONE,
    },
  ];
}
