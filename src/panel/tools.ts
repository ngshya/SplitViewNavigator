/**
 * The bar above the list: what can be done to the active tab. Here each button is
 * needed once, and the rows keep their room for the titles.
 */
import { lockedTab } from '../core/lock';
import { NONE, type Snapshot, type TabAction, type TabInfo } from '../core/types';
import { get } from './dom';

export interface Tools {
  /** Adapts the buttons to the active tab and to the locked one. */
  draw(tabs: Snapshot, lockedId: number | null): void;
}

export interface ToolsEvents {
  /** Runs an action on a tab. */
  readonly run: (action: TabAction) => void;
  /** Locks a tab in its pane. `null` unlocks. */
  readonly onLock: (tabId: number | null) => void;
}

/**
 * Connects the bar.
 *
 * @param bar - The element with the buttons.
 */
export function createTools(bar: HTMLElement, { run, onLock }: ToolsEvents): Tools {
  const enlarge: HTMLButtonElement = get(bar, '.enlarge', HTMLButtonElement);
  const reload: HTMLButtonElement = get(bar, '.reload', HTMLButtonElement);
  const sound: HTMLButtonElement = get(bar, '.sound', HTMLButtonElement);
  const lock: HTMLButtonElement = get(bar, '.lock', HTMLButtonElement);
  let active: TabInfo | undefined;
  let isLocked: boolean = false;

  function connect(button: HTMLButtonElement, action: (tab: TabInfo) => TabAction): void {
    button.addEventListener('click', (event: MouseEvent): void => {
      // A double click acts once. The keyboard reports 0.
      if (active !== undefined && event.detail <= 1) run(action(active));
    });
  }
  connect(enlarge, (tab: TabInfo): TabAction => ({ type: 'isolate', tabId: tab.id }));
  connect(reload, (tab: TabInfo): TabAction => ({ type: 'reload', tabId: tab.id }));
  connect(sound, (tab: TabInfo): TabAction => ({ type: 'mute', tabId: tab.id, muted: !tab.muted }));
  lock.addEventListener('click', (event: MouseEvent): void => {
    if (active !== undefined && event.detail <= 1) onLock(isLocked ? null : active.id);
  });

  return {
    draw(tabs: Snapshot, lockedId: number | null): void {
      active = tabs.find((tab: TabInfo): boolean => tab.active);
      enlarge.disabled = active === undefined || active.splitViewId === NONE;
      // What was just opened has the focus, so the button unlocks from both panes.
      const locked: TabInfo | undefined = lockedTab(tabs, lockedId);
      isLocked = locked !== undefined && locked.splitViewId === active?.splitViewId;
      lock.disabled = enlarge.disabled;
      lock.setAttribute('aria-pressed', String(isLocked));
      lock.title = isLocked ? 'Unlock the split view' : 'Lock the active tab: what you open goes in the other pane';
      reload.disabled = active === undefined;
      sound.disabled = active === undefined;
      const muted: boolean = active?.muted === true;
      sound.classList.toggle('muted', muted);
      sound.title = muted ? 'Unmute the active tab' : 'Mute the active tab';
      sound.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    },
  };
}
