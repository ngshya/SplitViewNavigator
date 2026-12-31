/**
 * Keeps the split in view when a new tab opens. The browser shows it in the full
 * window, which takes the split away from the user.
 */
import { placeNewTab } from '../core/lock';
import { isOpenedByPage } from '../core/page-tab';
import type { TabAction } from '../core/types';
import { createChromeTabs } from './chrome-tabs';
import { readLock } from './lock-store';
import { runIn } from './run';

/** Connects the rule. To be called each time the service worker starts. */
export function connectPageTabs(): void {
  chrome.tabs.onCreated.addListener((tab: chrome.tabs.Tab): void => {
    // A tab in the background covers nothing. Those of the list are opened so too.
    if (tab.id === undefined || !tab.active) return;
    // Without the split functions there is no split to keep.
    if (typeof chrome.tabs.createSplit !== 'function') return;
    keepSplit(tab, tab.id).catch((error: unknown): void => {
      console.error('The new tab did not enter the split.', error);
    });
  });
}

async function keepSplit(tab: chrome.tabs.Tab, tabId: number): Promise<void> {
  const lockedId: number | null = await readLock(tab.windowId);
  const action: TabAction | null =
    lockedId === null ? null : placeNewTab(await createChromeTabs(tab.windowId).query(), lockedId, tabId, tab.openerTabId);
  if (action !== null) {
    await runIn(tab.windowId, action);
  } else if (tab.openerTabId !== undefined && isOpenedByPage(tab)) {
    // A small window opened by a page has no tab of the split: nothing happens.
    await runIn(tab.windowId, { type: 'replace', tabId, targetId: tab.openerTabId });
  }
}
