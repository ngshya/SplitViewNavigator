/**
 * Runs a task when no other page of the extension is changing the tabs. The
 * panels and the service worker each have a queue, and this one joins them.
 */
export async function inTurn<T>(task: () => Promise<T>): Promise<T> {
  return await navigator.locks.request('tabs', task);
}
