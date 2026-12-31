/**
 * The bar above the list: what can be done to the active tab. Here each button is
 * needed once, and the rows keep their room for the titles.
 */
import { NONE, type Snapshot, type TabAction, type TabInfo } from '../core/types';
import { get } from './dom';

export interface Tools {
  /** Adapts the buttons to the active tab. */
  draw(tabs: Snapshot): void;
}

/**
 * Connects the bar.
 *
 * @param bar - The element with the buttons.
 * @param run - Runs an action on a tab.
 */
export function createTools(bar: HTMLElement, run: (action: TabAction) => void): Tools {
  const enlarge: HTMLButtonElement = get(bar, '.enlarge', HTMLButtonElement);
  const reload: HTMLButtonElement = get(bar, '.reload', HTMLButtonElement);
  const sound: HTMLButtonElement = get(bar, '.sound', HTMLButtonElement);
  let active: TabInfo | undefined;

  function connect(button: HTMLButtonElement, action: (tab: TabInfo) => TabAction): void {
    button.addEventListener('click', (event: MouseEvent): void => {
      // A double click acts once. The keyboard reports 0.
      if (active !== undefined && event.detail <= 1) run(action(active));
    });
  }
  connect(enlarge, (tab: TabInfo): TabAction => ({ type: 'isolate', tabId: tab.id }));
  connect(reload, (tab: TabInfo): TabAction => ({ type: 'reload', tabId: tab.id }));
  connect(sound, (tab: TabInfo): TabAction => ({ type: 'mute', tabId: tab.id, muted: !tab.muted }));

  return {
    draw(tabs: Snapshot): void {
      active = tabs.find((tab: TabInfo): boolean => tab.active);
      enlarge.disabled = active === undefined || active.splitViewId === NONE;
      reload.disabled = active === undefined;
      sound.disabled = active === undefined;
      const muted: boolean = active?.muted === true;
      sound.classList.toggle('muted', muted);
      sound.title = muted ? 'Unmute the active tab' : 'Mute the active tab';
      sound.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    },
  };
}
