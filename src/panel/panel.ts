/**
 * The panel: connects the page, the tabs of its window and the executor.
 */
import { createChromeTabs, onTabsChange } from '../browser/chrome-tabs';
import { browserOf, onReached } from '../browser/list-window';
import { onLockChange, readLock, saveLock } from '../browser/lock-store';
import { openShortcutPage } from '../browser/shortcut';
import { inTurn } from '../browser/turns';
import { openIncognito } from '../browser/windows';
import { createExecutor, type Executor } from '../core/executor';
import type { ListSide } from '../core/list-options';
import { freeSideOf } from '../core/lock';
import { createRefresher, type Refresher } from '../core/refresher';
import { rowsOf, type Row } from '../core/rows';
import type { TabsApi } from '../core/tabs-api';
import type { Action, Result, Side, Snapshot, TabInfo } from '../core/types';
import { get } from './dom';
import { enableDrag } from './drag';
import { enableKeyboard } from './keyboard';
import { follow, type Follower } from './follow';
import { createTabList, tabIdOf, type TabList } from './list';
import { connectSettings } from './settings';
import { createTools, type Tools } from './tools';

/** Long enough to collect the events of one change, too short to notice. */
const REFRESH_DELAY: number = 40;

/** How long a message stays, in milliseconds. */
const MESSAGE_TIME: number = 5000;

const search: HTMLInputElement = get(document, '#search', HTMLInputElement);
const notice: HTMLElement = get(document, '#notice', HTMLElement);
const empty: HTMLElement = get(document, '#empty', HTMLElement);
const newTab: HTMLElement = get(document, '#new-tab', HTMLElement);
const message: HTMLElement = get(document, '#message', HTMLElement);
const listElement: HTMLUListElement = get(document, '#tabs', HTMLUListElement);

async function start(): Promise<void> {
  const windowId: number = await findWindow();

  const api: TabsApi = createChromeTabs(windowId);
  const list: TabList = createTabList(listElement, get(document, '#row', HTMLTemplateElement));
  let tabs: Snapshot = [];
  let lockedId: number | null = null;
  let activeId: number | undefined;
  /** Whether the next change comes from the panel itself. */
  let ownChange: boolean = false;

  const tools: Tools = createTools(get(document, '#tools', HTMLElement), {
    run,
    onLock: (tabId: number | null): void => {
      saveLock(windowId, tabId).catch(report);
    },
  });

  function draw(): void {
    const rows: Row[] = rowsOf(tabs, search.value, lockedId);
    const filtered: boolean = search.value.trim() !== '';
    // With a filter the visible places are not the real ones.
    list.draw(rows, { canSplit: api.canSplit, canDrag: !filtered });
    tools.draw(tabs, lockedId);
    const free: Side | null = freeSideOf(tabs, lockedId);
    for (const side of ['left', 'right'] as const) {
      get(newTab, `.${side}`, HTMLButtonElement).disabled = !api.canSplit || (free !== null && free !== side);
    }
    empty.hidden = rows.some((row: Row): boolean => row.matches);
  }

  async function refresh(): Promise<void> {
    lockedId = await readLock(windowId);
    tabs = await api.query();
    draw();
    const active: number | undefined = tabs.find((t: TabInfo): boolean => t.active)?.id;
    // Follow the browser, but do not scroll away from where the user clicked.
    if (active !== undefined && active !== activeId && !ownChange) list.reveal(active);
    activeId = active;
    ownChange = false;
  }

  const refresher: Refresher = createRefresher((): void => {
    refresh().catch(report);
  }, REFRESH_DELAY);

  const executor: Executor = createExecutor(api, {
    exclusive: (task: () => Promise<Result>): Promise<Result> => inTurn('tabs', task),
    lockedId: (): Promise<number | null> => readLock(windowId),
    onBusyChange: (busy: boolean): void => {
      if (busy) ownChange = true;
      refresher.hold(busy);
      // Also when nothing changed: the list may show a tab that is gone.
      if (!busy) refresher.request();
    },
  });

  /** Runs an action and says what went wrong. Returns whether it worked. */
  async function perform(action: Action): Promise<boolean> {
    const result: Result = await executor.run(action);
    showMessage(result.ok ? null : result.message);
    return result.ok;
  }

  function run(action: Action): void {
    perform(action).catch(report);
  }

  listElement.addEventListener('click', (event: MouseEvent): void => {
    const tabId: number | null = tabIdOf(event.target);
    if (tabId === null) return;
    const button: Element | null = actionOf(event);
    if (button === null) {
      // Who chooses with the keyboard wants to read the page, and has no mouse to reach it.
      if (event.detail === 0) openAndLeave(tabId).catch(report);
      else run({ type: 'open', tabId });
    } else if (button.classList.contains('close')) {
      run({ type: 'close', tabId });
    } else if (button.classList.contains('sound')) {
      run({ type: 'mute', tabId, muted: tabs.find((t: TabInfo): boolean => t.id === tabId)?.muted !== true });
    } else if (event.detail > 1) {
      // The first click was enough.
    } else {
      // The first click moves the rows, so the second click of a double click
      // could land on another tab. The keyboard reports 0.
      run({ type: 'place', tabId, side: button.classList.contains('left') ? 'left' : 'right' });
    }
  });

  listElement.addEventListener('dblclick', (event: MouseEvent): void => {
    const tabId: number | null = tabIdOf(event.target);
    if (tabId !== null && actionOf(event) === null) run({ type: 'isolate', tabId });
  });

  for (const side of ['left', 'right'] as const) {
    connectNewTab(get(newTab, `.${side}`, HTMLButtonElement), side);
  }
  connectNewTab(get(newTab, '.full', HTMLButtonElement), null);
  get(newTab, '.incognito', HTMLButtonElement).addEventListener('click', (event: MouseEvent): void => {
    if (event.detail > 1) return;
    openIncognito().catch((error: unknown): void => {
      console.error(error);
      showMessage('The browser did not open an incognito window. It may be turned off.');
    });
  });

  function connectNewTab(button: HTMLButtonElement, side: Side | null): void {
    button.addEventListener('click', (event: MouseEvent): void => {
      // A double click must not open two tabs.
      if (event.detail <= 1) openNewTab(side).catch(report);
    });
  }

  /** Opens a new tab, and gives the focus to its window to write an address. */
  async function openNewTab(side: Side | null): Promise<void> {
    if (await perform({ type: 'newTab', side })) await chrome.windows.update(windowId, { focused: true });
  }

  async function openAndLeave(tabId: number): Promise<void> {
    if (!(await perform({ type: 'open', tabId }))) return;
    search.value = '';
    draw();
    await chrome.windows.update(windowId, { focused: true });
  }

  enableKeyboard(search, listElement);
  enableDrag(listElement, {
    tabs: (): Snapshot => tabs,
    onDrop: (tabId: number, beforeId: number | null): void => {
      run({ type: 'reorder', tabId, beforeId });
    },
  });

  search.addEventListener('input', draw);
  search.addEventListener('keydown', (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || search.value === '') return;
    event.preventDefault();
    search.value = '';
    draw();
  });

  if (!api.canSplit) {
    notice.textContent = 'The side buttons need Chromium 155 or later. The rest of the list works.';
    notice.hidden = false;
  }
  onTabsChange((): void => {
    refresher.request();
  });
  onLockChange((): void => {
    refresher.request();
  });
  await refresh();
}

/** Only in the window of the list, not in the side panel. */
let follower: Follower | null = null;

/** The window with the tabs: the one beside, or in the side panel its own. */
async function findWindow(): Promise<number> {
  const beside: number | null = browserOf(location.search);
  if (beside !== null) {
    onReached(beside, (): void => {
      search.focus();
      search.select();
    });
    search.focus();
    follower = await follow(beside, report);
    return beside;
  }
  const { id } = await chrome.windows.getCurrent();
  if (id === undefined) throw new Error('The panel has no window.');
  return id;
}

/** The button that was clicked, or `null` for the rest of the row. */
function actionOf(event: MouseEvent): Element | null {
  return event.target instanceof Element ? event.target.closest('.action') : null;
}

let messageTimer: ReturnType<typeof setTimeout> | undefined;

/** Shows a short message for a while. `null` takes it away. */
function showMessage(text: string | null): void {
  clearTimeout(messageTimer);
  message.hidden = text === null;
  message.textContent = text;
  if (text === null) return;
  messageTimer = setTimeout((): void => {
    showMessage(null);
  }, MESSAGE_TIME);
}

function report(error: unknown): void {
  console.error(error);
  showMessage('Something went wrong. Close the panel and open it again.');
}

connectSettings(get(document, '#settings', HTMLElement), {
  report,
  onShortcut: (): void => {
    openShortcutPage(browserOf(location.search)).catch(report);
  },
  onSideChange: (side: ListSide): void => {
    follower?.changeSide(side);
  },
});
start().catch(report);
