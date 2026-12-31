/**
 * Runs a task when no other page of the extension is running one with the same
 * name. The panels and the service worker are separate programs, and this puts
 * their work in one queue, in the order of the requests.
 *
 * @param name - What the task works on.
 * @param task - The work to do.
 */
export async function inTurn<T>(name: 'tabs' | 'settings' | 'lists' | 'locks', task: () => Promise<T>): Promise<T> {
  return await navigator.locks.request(name, task);
}
