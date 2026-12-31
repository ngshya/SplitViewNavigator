/**
 * Remembers which tab is locked in each window, for the panels and the service
 * worker. They tell each other when it changes.
 */
import { parseLocks, withLock, type Lock } from '../core/lock';
import { read, save } from './store';
import { inTurn } from './turns';

const LOCKS: string = 'locks';

/** The locked tab of a window, or `null`. */
export async function readLock(windowId: number): Promise<number | null> {
  return parseLocks(await read(LOCKS)).find((lock: Lock): boolean => lock.windowId === windowId)?.tabId ?? null;
}

/** Locks a tab in the split of its window. `null` unlocks. */
export async function saveLock(windowId: number, tabId: number | null): Promise<void> {
  await change((locks: Lock[]): Lock[] => withLock(locks, windowId, tabId));
}

/** Forgets all the locks: after a restart the ids belong to other tabs. */
export async function forgetLocks(): Promise<void> {
  await change((): Lock[] => []);
}

/** Calls a function when a lock changes, also from another page. */
export function onLockChange(listener: () => void): void {
  new BroadcastChannel(LOCKS).addEventListener('message', listener);
}

async function change(next: (locks: Lock[]) => Lock[]): Promise<void> {
  await inTurn('locks', async (): Promise<void> => save(LOCKS, next(parseLocks(await read(LOCKS)))));
  const channel: BroadcastChannel = new BroadcastChannel(LOCKS);
  channel.postMessage(null);
  channel.close();
}
