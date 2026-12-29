/**
 * The entry in the right-click menu of the links. One entry only: with two,
 * the browser would move them into a submenu.
 */
import { readOldTab } from './old-tab-store';
import { runIn } from './run';

/** Connects the entry. To be called each time the service worker starts. */
export function connectLinkMenu(): void {
  // The browser keeps the entry, so it is made only on install and update.
  chrome.runtime.onInstalled.addListener((): void => {
    addEntry().catch(report);
  });
  chrome.contextMenus.onClicked.addListener((info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab): void => {
    if (info.linkUrl === undefined || tab?.id === undefined) return;
    openLink(info.linkUrl, tab.id, tab.windowId).catch(report);
  });
}

async function addEntry(): Promise<void> {
  // An update finds the entry of the version before.
  await chrome.contextMenus.removeAll();
  if (typeof chrome.tabs.createSplit !== 'function') return;
  chrome.contextMenus.create({
    id: 'open-link',
    title: 'Open link in the other pane',
    contexts: ['link'],
    // Mail addresses and scripts are links too, but not pages.
    targetUrlPatterns: ['http://*/*', 'https://*/*'],
  });
}

async function openLink(url: string, tabId: number, windowId: number): Promise<void> {
  const closeOld: boolean = (await readOldTab()) === 'close';
  await runIn(windowId, { type: 'openLink', tabId, url, closeOld });
}

function report(error: unknown): void {
  console.error('The link did not open in the other pane.', error);
}
