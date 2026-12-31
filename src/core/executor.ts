/**
 * Runs the actions on the real tabs: one at a time, on fresh data, trying
 * again when the browser is busy and putting things back when it refuses.
 */
import { respectLock } from './lock';
import { mateOf, plan, sideOf } from './planner';
import { restore } from './restore';
import type { TabsApi } from './tabs-api';
import { NONE, type Action, type LinkAction, type NewTabAction, type Result, type Side, type Snapshot, type Step, type TabAction, type TabInfo } from './types';

/** Pause before trying again, in milliseconds. */
const RETRY_DELAY: number = 50;

/** About three seconds in total: a drag in the tab strip can last that long. */
const MAX_ATTEMPTS: number = 60;

/** What Chromium answers while the user drags a tab in the native strip. */
const LOCKED: RegExp = /cannot be edited right now/i;

export const MESSAGES = {
  noSplit: 'This browser cannot create split views from an extension.',
  busy: 'The browser is busy moving tabs. Try again.',
  restored: 'The browser refused the change. The tabs are back as they were.',
  damaged: 'The browser refused the change, and some tabs may have moved.',
} as const;

export interface Executor {
  /** Queues an action. The promise never rejects: failures are in the result. */
  run(action: Action): Promise<Result>;
}

export interface ExecutorOptions {
  /** Called with `true` when the queue starts and `false` when it is empty. */
  readonly onBusyChange?: (busy: boolean) => void;
  /** Runs a task when no other page of the extension is changing the tabs. */
  readonly exclusive?: (task: () => Promise<Result>) => Promise<Result>;
  /** Reads the tab that keeps its pane, see `lock.ts`. */
  readonly lockedId?: () => Promise<number | null>;
  /** Replaces the pause between attempts in the tests. */
  readonly wait?: (milliseconds: number) => Promise<void>;
}

/**
 * Creates the executor of one window.
 *
 * @param api - The tabs to act on.
 * @param options - Hooks, all optional.
 */
export function createExecutor(api: TabsApi, options: ExecutorOptions = {}): Executor {
  const patient: TabsApi = withRetries(api, options.wait ?? pause);
  const exclusive: NonNullable<ExecutorOptions['exclusive']> =
    options.exclusive ?? ((task: () => Promise<Result>): Promise<Result> => task());
  let queue: Promise<unknown> = Promise.resolve();
  let waiting: number = 0;

  return {
    run(action: Action): Promise<Result> {
      if (waiting++ === 0) options.onBusyChange?.(true);
      const result: Promise<Result> = queue.then(async (): Promise<Result> => {
        try {
          return await exclusive((): Promise<Result> => perform(patient, action, options.lockedId));
        } finally {
          if (--waiting === 0) options.onBusyChange?.(false);
        }
      });
      queue = result;
      return result;
    },
  };
}

/** Runs one action from start to end. */
async function perform(api: TabsApi, asked: Action, lockedId?: () => Promise<number | null>): Promise<Result> {
  let action: Action = asked;
  const needsSplit: boolean = action.type === 'place' || action.type === 'openLink' || (action.type === 'newTab' && action.side !== null);
  if (needsSplit && !api.canSplit) return { ok: false, message: MESSAGES.noSplit };
  let before: Snapshot = [];
  try {
    // Never trust what the panel shows: it can be a moment behind.
    before = await api.query();
    if (lockedId !== undefined) action = respectLock(before, await lockedId(), asked);
    if (action.type === 'openLink') await openLink(api, before, action);
    else if (action.type === 'newTab') await openNewTab(api, before, action);
    else await follow(api, before, action);
    return { ok: true };
  } catch (error: unknown) {
    const restored: boolean = await restore(api, before);
    if (!restored) return { ok: false, message: MESSAGES.damaged };
    return { ok: false, message: isLocked(error) ? MESSAGES.busy : MESSAGES.restored };
  }
}

/** Plans an action and runs its steps. */
async function follow(api: TabsApi, tabs: Snapshot, action: TabAction): Promise<void> {
  for (const step of plan(tabs, action)) await execute(api, step);
}

/**
 * Opens a link beside its tab. After a failure the new tab stays open outside
 * the split, so that the link is not lost.
 */
async function openLink(api: TabsApi, before: Snapshot, action: LinkAction): Promise<void> {
  const from: TabInfo | undefined = before.find((t: TabInfo): boolean => t.id === action.tabId);
  if (from === undefined) return;
  const old: TabInfo | undefined = mateOf(before, from);
  // The tab with the link stays where it is. Alone, it goes on the left.
  const side: Side = sideOf(before, from) === 'right' ? 'left' : 'right';
  // Right after the split, where the old tab ends up when the two swap.
  const tabId: number = await api.create(action.url, Math.max(from.index, old?.index ?? from.index) + 1);
  await placeBeside(api, tabId, from.id, side);
  // Closing is the last step: a failure before it loses nothing.
  if (action.closeOld && old !== undefined && !old.pinned) await api.close(old.id);
}

/**
 * Puts a tab that was just opened on one side of the split of another tab. It
 * names that tab, because the one in view can change at any moment: another
 * extension may show the new tab by itself.
 */
async function placeBeside(api: TabsApi, tabId: number, besideId: number, side: Side): Promise<void> {
  await follow(api, await api.query(), { type: 'place', tabId, side, besideId });
}

/**
 * Opens a new tab, on one side or in the full window. After a failure it is closed again: it is empty,
 * so nothing is lost.
 */
async function openNewTab(api: TabsApi, before: Snapshot, action: NewTabAction): Promise<void> {
  if (action.side === null) {
    await api.activate(await api.create(null, before.length));
    return;
  }
  const active: TabInfo | undefined = before.find((t: TabInfo): boolean => t.active);
  if (active === undefined) return;
  // Right after the split, where the tab that goes out ends up.
  const index: number = Math.max(active.index, mateOf(before, active)?.index ?? active.index) + 1;
  const tabId: number = await api.create(null, index);
  try {
    await placeBeside(api, tabId, active.id, action.side);
  } catch (error: unknown) {
    await api.close(tabId);
    throw error;
  }
}

/** Runs one step, reading the tabs again when the step depends on positions. */
async function execute(api: TabsApi, step: Step): Promise<void> {
  switch (step.type) {
    case 'unsplit':
      return api.unsplit(step.splitViewId);
    case 'align':
      return align(api, step.tabId, step.likeId);
    case 'move':
      return api.move(step.tabId, step.index);
    case 'moveNextTo': {
      const tabs: Snapshot = await api.query();
      const from: number = find(tabs, step.tabId).index;
      const to: number = indexNextTo(from, find(tabs, step.anchorId).index, step.where);
      return from === to ? undefined : api.move(step.tabId, to);
    }
    case 'createSplit':
      return api.createSplit(step.leftId, step.rightId);
    case 'activate':
      return api.activate(step.tabId);
    case 'close':
      return api.close(step.tabId);
    case 'reload':
      return api.reload(step.tabId);
    case 'mute':
      return api.setMuted(step.tabId, step.muted);
  }
}

/**
 * Works out the final position that puts a tab right before or after another.
 *
 * Taking the tab away shifts by one everything that follows it, so an anchor
 * that comes later in the strip ends up one position earlier.
 */
function indexNextTo(from: number, anchor: number, where: 'before' | 'after'): number {
  const settled: number = from < anchor ? anchor - 1 : anchor;
  return where === 'before' ? settled : settled + 1;
}

/** Gives a tab the pinned state and the group of another one. */
async function align(api: TabsApi, tabId: number, likeId: number): Promise<void> {
  const tabs: Snapshot = await api.query();
  const tab: TabInfo = find(tabs, tabId);
  const like: TabInfo = find(tabs, likeId);
  let groupId: number = tab.groupId;
  if (tab.pinned !== like.pinned) {
    await api.setPinned(tabId, like.pinned);
    // Pinned tabs have no group, and a tab just unpinned has none yet.
    groupId = NONE;
  }
  if (groupId === like.groupId) return;
  if (like.groupId === NONE) await api.ungroup(tabId);
  else await api.group(tabId, like.groupId);
}

function find(tabs: Snapshot, tabId: number): TabInfo {
  const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === tabId);
  if (tab === undefined) throw new Error(`Tab ${tabId} was closed.`);
  return tab;
}

function isLocked(error: unknown): boolean {
  return error instanceof Error && LOCKED.test(error.message);
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve: () => void): void => {
    setTimeout(resolve, milliseconds);
  });
}

/** Wraps the changes of an api so that each one waits for unlocked tabs. */
function withRetries(api: TabsApi, wait: (milliseconds: number) => Promise<void>): TabsApi {
  async function retry<T>(change: () => Promise<T>): Promise<T> {
    for (let attempt: number = 1; ; attempt++) {
      try {
        return await change();
      } catch (error: unknown) {
        if (!isLocked(error) || attempt === MAX_ATTEMPTS) throw error;
        await wait(RETRY_DELAY);
      }
    }
  }
  return {
    canSplit: api.canSplit,
    query: (): Promise<TabInfo[]> => api.query(),
    create: (url: string | null, index: number): Promise<number> => retry(() => api.create(url, index)),
    move: (id: number, index: number): Promise<void> => retry(() => api.move(id, index)),
    group: (id: number, groupId: number): Promise<void> => retry(() => api.group(id, groupId)),
    ungroup: (id: number): Promise<void> => retry(() => api.ungroup(id)),
    setPinned: (id: number, pinned: boolean): Promise<void> => retry(() => api.setPinned(id, pinned)),
    activate: (id: number): Promise<void> => retry(() => api.activate(id)),
    close: (id: number): Promise<void> => retry(() => api.close(id)),
    reload: (id: number): Promise<void> => retry(() => api.reload(id)),
    setMuted: (id: number, muted: boolean): Promise<void> => retry(() => api.setMuted(id, muted)),
    createSplit: (left: number, right: number): Promise<void> => retry(() => api.createSplit(left, right)),
    unsplit: (splitViewId: number): Promise<void> => retry(() => api.unsplit(splitViewId)),
  };
}
