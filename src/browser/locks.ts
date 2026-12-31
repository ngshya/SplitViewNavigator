/**
 * Ends the locks when there is nothing left to lock.
 */
import { lockedTab } from '../core/lock';
import { createChromeTabs } from './chrome-tabs';
import { forgetLocks, readLock, saveLock } from './lock-store';
import { inTurn } from './turns';

/** Connects the rule. To be called each time the service worker starts. */
export function connectLocks(): void {
  chrome.runtime.onStartup.addListener((): void => {
    forgetLocks().catch(report);
  });
  chrome.tabs.onUpdated.addListener((_tabId: number, changes: { splitViewId?: number }, tab: chrome.tabs.Tab): void => {
    if (changes.splitViewId !== undefined) check(tab.windowId).catch(report);
  });
  chrome.tabs.onRemoved.addListener((_tabId: number, { windowId }: { windowId: number }): void => {
    check(windowId).catch(report);
  });
}

/** Unlocks a window when its locked tab is no longer in a split. */
async function check(windowId: number): Promise<void> {
  if ((await readLock(windowId)) === null) return;
  // An action dissolves the split and creates it again: wait for its end.
  await inTurn('tabs', async (): Promise<void> => {
    const lockedId: number | null = await readLock(windowId);
    if (lockedId !== null && lockedTab(await createChromeTabs(windowId).query(), lockedId) === undefined) await saveLock(windowId, null);
  });
}

function report(error: unknown): void {
  console.error('The lock of the split was not updated.', error);
}
