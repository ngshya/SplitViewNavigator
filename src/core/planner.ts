/**
 * The rules of the extension: given the tabs and what the user asks, which
 * changes to make and in which order. Pure functions, no browser.
 *
 * Names used below: X is the tab the user acted on, the "mate" is the other
 * tab of a split.
 */
import { NONE, type Side, type Snapshot, type Step, type TabAction, type TabInfo } from './types';

/**
 * Lists the changes for an action.
 *
 * @param tabs - The tabs as they are now, read right before.
 * @param action - What the user asked for.
 * @returns The steps in order. Empty when there is nothing to do, for example
 * because the tab was closed in the meantime.
 */
export function plan(tabs: Snapshot, action: TabAction): Step[] {
  const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === action.tabId);
  if (tab === undefined) return [];
  switch (action.type) {
    case 'place':
      return planPlace(tabs, tab, action.side, action.besideId);
    case 'replace':
      return planReplace(tabs, tab, action.targetId);
    case 'open':
      return [{ type: 'activate', tabId: tab.id }];
    case 'isolate':
      // The mate stays open next to the tab: dissolving moves nothing.
      return [...unsplit(tab), { type: 'activate', tabId: tab.id }];
    case 'close':
      return [{ type: 'close', tabId: tab.id }];
    case 'reload':
      return [{ type: 'reload', tabId: tab.id }];
    case 'mute':
      return [{ type: 'mute', tabId: tab.id, muted: action.muted }];
    case 'reorder':
      return planReorder(tabs, tab, action.beforeId);
  }
}

/**
 * Finds the other tab of a split.
 *
 * @returns The mate, or `undefined` when the tab is not in a split.
 */
export function mateOf(tabs: Snapshot, tab: TabInfo): TabInfo | undefined {
  if (tab.splitViewId === NONE) return undefined;
  return tabs.find((t: TabInfo): boolean => t.id !== tab.id && t.splitViewId === tab.splitViewId);
}

/**
 * Tells on which side of its split a tab is. The browser shows on the left the
 * tab that comes first in the strip, whatever ids the split was created with.
 *
 * @returns The side, or `null` when the tab is not in a split.
 */
export function sideOf(tabs: Snapshot, tab: TabInfo): Side | null {
  const mate: TabInfo | undefined = mateOf(tabs, tab);
  if (mate === undefined) return null;
  return tab.index < mate.index ? 'left' : 'right';
}

/**
 * Works out where a dragged tab may land. A pair moves as one, nothing enters
 * the middle of another pair, and pinned tabs stay before the others.
 *
 * @param tabs - The tabs as they are now.
 * @param tabId - The dragged tab.
 * @param beforeId - The tab it was dropped before, or `null` for the end.
 * @returns The corrected place in the same terms, or `undefined` when the tab
 * would not move.
 */
export function dropPlace(tabs: Snapshot, tabId: number, beforeId: number | null): number | null | undefined {
  const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === tabId);
  if (tab === undefined) return undefined;
  const mate: TabInfo | undefined = mateOf(tabs, tab);
  const isMoving = (t: TabInfo): boolean => t === tab || t === mate;
  // Dropped on itself or on its mate.
  if (tabs.some((t: TabInfo): boolean => isMoving(t) && t.id === beforeId)) return undefined;

  // From here on, positions count only the tabs that stay still.
  const still: TabInfo[] = tabs.filter((t: TabInfo): boolean => !isMoving(t));
  const found: number = still.findIndex((t: TabInfo): boolean => t.id === beforeId);
  let place: number = found === -1 ? still.length : found;

  const previous: TabInfo | undefined = still[place - 1];
  if (previous !== undefined && previous.splitViewId !== NONE && previous.splitViewId === still[place]?.splitViewId) {
    place -= 1;
  }
  const pinned: number = still.filter((t: TabInfo): boolean => t.pinned).length;
  place = tab.pinned ? Math.min(place, pinned) : Math.max(place, pinned);

  const start: number = Math.min(tab.index, mate?.index ?? tab.index);
  const current: number = still.filter((t: TabInfo): boolean => t.index < start).length;
  return place === current ? undefined : (still[place]?.id ?? null);
}

/** The side buttons. The cases A to E are described in docs/BEHAVIOUR.md. */
function planPlace(tabs: Snapshot, x: TabInfo, side: Side, besideId?: number): Step[] {
  // The tab to join: the active one, unless the action names another.
  const active: TabInfo | undefined = tabs.find((t: TabInfo): boolean => (besideId === undefined ? t.active : t.id === besideId));
  if (active === undefined) return [];

  // Case C: X is in the visible split.
  if (x.splitViewId !== NONE && x.splitViewId === active.splitViewId) {
    const mate: TabInfo | undefined = mateOf(tabs, x);
    if (mate === undefined || sideOf(tabs, x) === side) return [];
    return [...unsplit(x), ...joinBeside(x, mate, side)];
  }
  // Case D: a tab cannot be paired with itself.
  if (x.id === active.id) return [];

  // Case E: X leaves its hidden split first. This moves no tab.
  const leave: Step[] = unsplit(x);
  const activeMate: TabInfo | undefined = mateOf(tabs, active);
  // Case A: no split in view, so X joins the active tab.
  if (activeMate === undefined) return [...leave, ...joinBeside(x, active, side)];

  // Case B: X takes the place of one of the two tabs.
  const activeSide: Side | null = sideOf(tabs, active);
  const [out, stay]: [TabInfo, TabInfo] = activeSide === side ? [active, activeMate] : [activeMate, active];
  return [...leave, ...takePlace(x, out, stay, side)];
}

/** Puts X in the pane of a tab. Outside a split there is no pane to take. */
function planReplace(tabs: Snapshot, x: TabInfo, targetId: number): Step[] {
  const out: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === targetId);
  const stay: TabInfo | undefined = out && mateOf(tabs, out);
  if (out === undefined || stay === undefined || x === out || x === stay) return [];
  return [...unsplit(x), ...takePlace(x, out, stay, out.index < stay.index ? 'left' : 'right')];
}

/** X takes the place of one tab of a split, beside the one that stays. */
function takePlace(x: TabInfo, out: TabInfo, stay: TabInfo, side: Side): Step[] {
  if (x.pinned !== out.pinned || x.groupId !== out.groupId) {
    // A group is one block, so a swap is impossible. X enters between the two,
    // and the tab that goes out ends up right next to the split.
    return [...unsplit(out), ...joinBeside(x, stay, side)];
  }
  // Swap. Both positions come from before any change, and `move` takes final
  // positions, so the same two moves are right in every direction.
  return [
    ...unsplit(out),
    { type: 'move', tabId: x.id, index: out.index },
    { type: 'move', tabId: out.id, index: x.index },
    ...join(x, stay, side),
  ];
}

/** Moves a tab or its pair. */
function planReorder(tabs: Snapshot, tab: TabInfo, beforeId: number | null): Step[] {
  const place: number | null | undefined = dropPlace(tabs, tab.id, beforeId);
  if (place === undefined) return [];
  const mate: TabInfo | undefined = mateOf(tabs, tab);
  const [first, second]: [TabInfo, TabInfo | undefined] =
    mate !== undefined && mate.index < tab.index ? [mate, tab] : [tab, mate];

  const steps: Step[] = unsplit(tab);
  if (place !== null) {
    steps.push({ type: 'moveNextTo', tabId: first.id, anchorId: place, where: 'before' });
  } else {
    const last: TabInfo | undefined = tabs.findLast((t: TabInfo): boolean => t !== first && t !== second);
    if (last === undefined) return [];
    steps.push({ type: 'moveNextTo', tabId: first.id, anchorId: last.id, where: 'after' });
  }
  if (second !== undefined) {
    // The browser dissolves a split when its tabs move, even together, so the
    // pair is made again. The first tab may have entered or left a group.
    steps.push(
      { type: 'align', tabId: second.id, likeId: first.id },
      { type: 'moveNextTo', tabId: second.id, anchorId: first.id, where: 'after' },
      { type: 'createSplit', leftId: first.id, rightId: second.id },
    );
  }
  return steps;
}

/** Brings X next to a tab, on the given side, and joins the two. */
function joinBeside(x: TabInfo, other: TabInfo, side: Side): Step[] {
  return [
    { type: 'align', tabId: x.id, likeId: other.id },
    { type: 'moveNextTo', tabId: x.id, anchorId: other.id, where: side === 'left' ? 'before' : 'after' },
    ...join(x, other, side),
  ];
}

/** Joins two tabs that are already adjacent, and leaves X active. */
function join(x: TabInfo, other: TabInfo, side: Side): Step[] {
  const [left, right]: [TabInfo, TabInfo] = side === 'left' ? [x, other] : [other, x];
  return [
    { type: 'createSplit', leftId: left.id, rightId: right.id },
    { type: 'activate', tabId: x.id },
  ];
}

function unsplit(tab: TabInfo): Step[] {
  return tab.splitViewId === NONE ? [] : [{ type: 'unsplit', splitViewId: tab.splitViewId }];
}
