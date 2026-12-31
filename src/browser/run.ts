/**
 * Runs one action from the service worker, which has no panel for messages.
 */
import { createExecutor } from '../core/executor';
import type { Action, Result } from '../core/types';
import { createChromeTabs } from './chrome-tabs';
import { readLock } from './lock-store';
import { inTurn } from './turns';

/**
 * Runs an action on the tabs of a window, after those already asked for.
 *
 * @throws Error when the browser refuses it.
 */
export async function runIn(windowId: number, action: Action): Promise<void> {
  const result: Result = await createExecutor(createChromeTabs(windowId), {
    exclusive: (task: () => Promise<Result>): Promise<Result> => inTurn('tabs', task),
    lockedId: (): Promise<number | null> => readLock(windowId),
  }).run(action);
  if (!result.ok) throw new Error(result.message);
}
