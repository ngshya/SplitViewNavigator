/**
 * Keeps in the split the tabs that its pages open. The browser shows them in
 * the full window, which takes the split away from the user.
 */
import { isOpenedByPage } from '../core/page-tab';
import { runIn } from './run';

/** Connects the rule. To be called each time the service worker starts. */
export function connectPageTabs(): void {
  chrome.tabs.onCreated.addListener((tab: chrome.tabs.Tab): void => {
    if (tab.id === undefined || tab.openerTabId === undefined || !isOpenedByPage(tab)) return;
    // Without the split functions there is no split to keep.
    if (typeof chrome.tabs.createSplit !== 'function') return;
    // A small window opened by a page has no tab of the split: nothing happens.
    runIn(tab.windowId, { type: 'replace', tabId: tab.id, targetId: tab.openerTabId }).catch((error: unknown): void => {
      console.error('The new tab did not enter the split.', error);
    });
  });
}
