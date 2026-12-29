/**
 * Puts the tabs back as they were before an action that failed half way.
 */
import { mateOf } from './planner';
import type { TabsApi } from './tabs-api';
import { NONE, type Snapshot, type TabInfo } from './types';

/** Moving can change a group and grouping can move, so a second pass may help. */
const MAX_PASSES: number = 3;

/**
 * Restores order, pinned state, groups, splits and the active tab. Tabs closed
 * in the meantime are skipped, tabs opened in the meantime are left alone.
 *
 * @param api - The tabs to act on.
 * @param before - The tabs as they were.
 * @returns Whether the tabs that are still open are back as they were.
 */
export async function restore(api: TabsApi, before: Snapshot): Promise<boolean> {
  try {
    if (matches(before, await api.query())) return true;
    await dissolveNewSplits(api, before);
    for (let pass: number = 0; pass < MAX_PASSES; pass++) {
      await restoreGroups(api, before);
      await restoreOrder(api, before);
      if (sameLayout(before, await api.query())) break;
    }
    await restoreSplits(api, before);
    const active: TabInfo | undefined = before.find((t: TabInfo): boolean => t.active);
    if (active !== undefined && byId(await api.query(), active.id)) await api.activate(active.id);
    return matches(before, await api.query());
  } catch {
    // One failure was already reported: this is only the best that can be done.
    return false;
  }
}

/** Dissolves the splits that did not exist before. */
async function dissolveNewSplits(api: TabsApi, before: Snapshot): Promise<void> {
  const now: Snapshot = await api.query();
  for (const tab of now) {
    const mate: TabInfo | undefined = mateOf(now, tab);
    // Once per pair, from its left tab.
    if (mate === undefined || mate.index < tab.index) continue;
    if (!wasPair(before, tab.id, mate.id)) await api.unsplit(tab.splitViewId);
  }
}

/** Restores the pinned state and the group of each tab. */
async function restoreGroups(api: TabsApi, before: Snapshot): Promise<void> {
  for (const old of before) {
    const tab: TabInfo | undefined = byId(await api.query(), old.id);
    if (tab === undefined) continue;
    let groupId: number = tab.groupId;
    if (tab.pinned !== old.pinned) {
      await api.setPinned(old.id, old.pinned);
      groupId = NONE;
    }
    if (groupId === old.groupId) continue;
    if (old.groupId === NONE) await api.ungroup(old.id);
    else await api.group(old.id, old.groupId);
  }
}

/** Restores the order, from left to right, moving only what is out of place. */
async function restoreOrder(api: TabsApi, before: Snapshot): Promise<void> {
  const open: Set<number> = new Set((await api.query()).map((t: TabInfo): number => t.id));
  const wanted: number[] = before.map((t: TabInfo): number => t.id).filter((id: number): boolean => open.has(id));
  const known: Set<number> = new Set(wanted);
  for (const [position, id] of wanted.entries()) {
    const now: TabInfo[] = (await api.query()).filter((t: TabInfo): boolean => known.has(t.id));
    const occupant: TabInfo | undefined = now[position];
    if (occupant !== undefined && occupant.id !== id) await api.move(id, occupant.index);
  }
}

/** Joins again the pairs that were in a split. */
async function restoreSplits(api: TabsApi, before: Snapshot): Promise<void> {
  for (const left of before) {
    const right: TabInfo | undefined = mateOf(before, left);
    if (right === undefined || right.index < left.index) continue;
    const now: Snapshot = await api.query();
    const tab: TabInfo | undefined = byId(now, left.id);
    const mate: TabInfo | undefined = byId(now, right.id);
    if (tab === undefined || mate === undefined || mateOf(now, tab) !== undefined) continue;
    // The order is right, but a tab opened in the meantime can be in between.
    if (mate.index !== tab.index + 1) await api.move(mate.id, tab.index + 1);
    await api.createSplit(left.id, right.id);
  }
}

/** Whether the tabs open in both have the same order, pinned state and group. */
function sameLayout(before: Snapshot, now: Snapshot): boolean {
  const was: TabInfo[] = before.filter((t: TabInfo): boolean => byId(now, t.id) !== undefined);
  const is: TabInfo[] = now.filter((t: TabInfo): boolean => byId(before, t.id) !== undefined);
  return was.every((old: TabInfo, i: number): boolean => {
    const tab: TabInfo | undefined = is[i];
    return tab?.id === old.id && tab.pinned === old.pinned && tab.groupId === old.groupId;
  });
}

/** Like {@link sameLayout}, and also with the same splits and active tab. */
function matches(before: Snapshot, now: Snapshot): boolean {
  return (
    sameLayout(before, now) &&
    before.every((old: TabInfo): boolean => {
      const tab: TabInfo | undefined = byId(now, old.id);
      if (tab === undefined) return true;
      const oldMate: TabInfo | undefined = mateOf(before, old);
      // The mate may be the tab that was closed.
      const mateId: number | undefined = oldMate && byId(now, oldMate.id)?.id;
      return mateOf(now, tab)?.id === mateId && (!old.active || tab.active);
    })
  );
}

function wasPair(before: Snapshot, firstId: number, secondId: number): boolean {
  const first: TabInfo | undefined = byId(before, firstId);
  return first !== undefined && mateOf(before, first)?.id === secondId;
}

function byId(tabs: Snapshot, id: number): TabInfo | undefined {
  return tabs.find((t: TabInfo): boolean => t.id === id);
}
