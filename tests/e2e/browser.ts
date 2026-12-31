/**
 * A real Chromium with the built extension, and a small local site.
 *
 * The strips are written as in `fake-tabs.ts` (`l*[ r] c x`), so the same
 * expectations hold for the imitation and for the browser.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { test as base, chromium, type BrowserContext, type CDPSession, type Locator, type Page, type Worker } from '@playwright/test';

/**
 * The pages of the site, one for each letter. They are written before, so that
 * nothing from the address of a request goes into a page.
 */
const PAGES: ReadonlyMap<string, string> = new Map(
  Array.from('abcdefghijklmnopqrstuvwxyz', (name: string): [string, string] => [
    `/${name}`,
    `<title>${name}</title><h1>${name}</h1><a href="/x">same</a> <a href="/x" target="_blank">new</a>`,
  ]),
);

const DIST: string = fileURLToPath(new URL('../../dist', import.meta.url));

export class Desk {
  public constructor(
    private readonly context: BrowserContext,
    private readonly worker: Worker,
    private readonly site: string,
    private readonly windowId: number,
  ) {}

  /** Opens the tabs of a strip and removes the ones that were there. */
  public async setUp(strip: string): Promise<void> {
    await this.worker.evaluate(
      async ([words, site, windowId]: [string[], string, number]): Promise<void> => {
        const old: chrome.tabs.Tab[] = await chrome.tabs.query({ windowId });
        const ids: number[] = [];
        const groups: Map<string, number> = new Map();
        for (const word of words) {
          const url: string = `${site}/${word.charAt(0)}`;
          const { id } = await chrome.tabs.create({ windowId, url, active: false, pinned: word.includes('^') });
          if (id === undefined) throw new Error('No tab.');
          ids.push(id);
          // Wait for the title: every check below reads it.
          while ((await chrome.tabs.get(id)).title !== word.charAt(0)) await new Promise((r) => setTimeout(r, 20));
        }
        await chrome.tabs.remove(old.flatMap((tab) => tab.id ?? []));
        for (const [i, word] of words.entries()) {
          const id: number = ids[i] ?? -1;
          const group: string | undefined = /#\d+/.exec(word)?.[0];
          if (group === undefined) continue;
          const groupId: number | undefined = groups.get(group);
          groups.set(group, await chrome.tabs.group(groupId === undefined ? { tabIds: [id] } : { tabIds: [id], groupId }));
        }
        for (const [i, word] of words.entries()) {
          if (word.includes('[')) await chrome.tabs.createSplit([ids[i] ?? -1, ids[i + 1] ?? -1]);
        }
        for (const [i, word] of words.entries()) {
          if (word.includes('*')) await chrome.tabs.update(ids[i] ?? -1, { active: true });
        }
      },
      [strip.split(' '), this.site, this.windowId] as [string[], string, number],
    );
  }

  /** Reads the strip from the browser. Groups are numbered as they appear. */
  public async strip(): Promise<string> {
    return this.worker.evaluate(async (windowId: number): Promise<string> => {
      const tabs: chrome.tabs.Tab[] = await chrome.tabs.query({ windowId });
      const groups: number[] = [];
      return tabs
        .map((tab, i): string => {
          const split: number = tab.splitViewId ?? -1;
          const bracket: string = split === -1 ? '' : tabs[i + 1]?.splitViewId === split ? '[' : ']';
          if (tab.groupId !== -1 && !groups.includes(tab.groupId)) groups.push(tab.groupId);
          const group: string = tab.groupId === -1 ? '' : `#${groups.indexOf(tab.groupId) + 1}`;
          return `${tab.title ?? ''}${tab.pinned ? '^' : ''}${group}${tab.active ? '*' : ''}${bracket}`;
        })
        .join(' ');
    }, this.windowId);
  }

  /**
   * Opens the panel for the window of the tabs.
   *
   * It lives in a window of its own, because a test cannot click the toolbar,
   * and is told that its window is the other one.
   */
  public async openPanel(options: { before?: () => void } = {}): Promise<Page> {
    const url: string = await this.worker.evaluate((): string => chrome.runtime.getURL('panel.html'));
    await this.context.addInitScript((windowId: number): void => {
      if (location.protocol !== 'chrome-extension:') return;
      chrome.windows.getCurrent = ((): Promise<object> => Promise.resolve({ id: windowId })) as never;
    }, this.windowId);
    if (options.before !== undefined) await this.context.addInitScript(options.before);
    const opened: Promise<Page> = this.context.waitForEvent('page', (page: Page): boolean => page.url() === url);
    await this.worker.evaluate(async (address: string): Promise<void> => {
      await chrome.windows.create({ url: address, type: 'popup', width: 330, height: 520 });
    }, url);
    const panel: Page = await opened;
    await panel.locator('.row').first().waitFor();
    return panel;
  }

  /** Clicks the icon of the extension: a test cannot reach the toolbar, so it sends the event. */
  public async clickIcon(): Promise<void> {
    await this.worker.evaluate((windowId: number): void => {
      const event = chrome.action.onClicked as unknown as { dispatch: (tab: object) => void };
      event.dispatch({ windowId });
    }, this.windowId);
  }

  /** The next window of the list that opens. */
  public nextList(): Promise<Page> {
    return this.context.waitForEvent('page', (p: Page): boolean => p.url().includes('panel.html'));
  }

  /**
   * From now on remembers which windows the service worker brings to the front.
   * Without a screen the browser says that every window has the focus.
   */
  public async recordFocus(): Promise<void> {
    await this.worker.evaluate((): void => {
      const asked: string[] = [];
      Object.assign(globalThis, { asked });
      const update = chrome.windows.update.bind(chrome.windows);
      chrome.windows.update = (async (id: number, to: chrome.windows.UpdateInfo): Promise<unknown> => {
        if (to.focused === true) asked.push((await chrome.windows.get(id)).type ?? '');
        return update(id, to);
      }) as never;
    });
  }

  /** The kinds of the windows brought to the front, in order. */
  public async focusAsked(): Promise<string[]> {
    return this.worker.evaluate((): string[] => (globalThis as unknown as { asked: string[] }).asked);
  }

  /** Presses the shortcut in one of the two windows. The keys belong to the browser, so the test sends the event. */
  public async pressShortcut(from: 'browser' | 'list'): Promise<void> {
    await this.worker.evaluate(
      async ([browserId, where]: [number, string]): Promise<void> => {
        const list = (await chrome.windows.getAll()).find((w) => w.type === 'popup');
        const event = chrome.commands.onCommand as unknown as { dispatch: (command: string, tab: object) => void };
        event.dispatch('reach-list', { windowId: where === 'list' ? list?.id : browserId });
      },
      [this.windowId, from] as [number, string],
    );
  }

  /** Clicks the icon twice, faster than the list can open. */
  public async doubleClickIcon(): Promise<void> {
    await this.worker.evaluate((windowId: number): void => {
      const event = chrome.action.onClicked as unknown as { dispatch: (tab: object) => void };
      event.dispatch({ windowId });
      event.dispatch({ windowId });
    }, this.windowId);
  }

  /** How many windows of the list are open. */
  public async listCount(): Promise<number> {
    return this.worker.evaluate(
      async (): Promise<number> => (await chrome.windows.getAll()).filter((w) => w.type === 'popup').length,
    );
  }

  /** Opens the window of the list with the icon. */
  public async openList(): Promise<Page> {
    const opened: Promise<Page> = this.nextList();
    await this.clickIcon();
    const list: Page = await opened;
    await list.locator('.row').first().waitFor();
    return list;
  }

  public async moveBrowser(bounds: { left?: number; top?: number; width?: number; height?: number; state?: 'maximized' | 'fullscreen' }): Promise<void> {
    await this.worker.evaluate(
      async ([windowId, to]: [number, object]): Promise<void> => {
        await chrome.windows.update(windowId, to);
      },
      [this.windowId, bounds] as [number, object],
    );
  }

  /** Opens a page in view and not from the list, as another app does. */
  public async openFromOutside(name: string): Promise<void> {
    await this.worker.evaluate(
      async ([url, windowId]: [string, number]): Promise<void> => {
        await chrome.tabs.create({ url, windowId, active: true });
      },
      [`${this.site}/${name}`, this.windowId] as [string, number],
    );
  }

  /** From now on shows every new tab at once, as some other extensions do. */
  public async showNewTabs(): Promise<void> {
    await this.worker.evaluate((): void => {
      chrome.tabs.onCreated.addListener((tab: chrome.tabs.Tab): void => {
        void chrome.tabs.update(tab.id ?? -1, { active: true });
      });
    });
  }

  public async isBrowserFocused(): Promise<boolean> {
    return this.worker.evaluate(
      async (windowId: number): Promise<boolean> => (await chrome.windows.get(windowId)).focused,
      this.windowId,
    );
  }

  public async browserState(): Promise<string> {
    return this.worker.evaluate(
      async (windowId: number): Promise<string> => (await chrome.windows.get(windowId)).state ?? '',
      this.windowId,
    );
  }

  /** Left and width of the browser. */
  public async browserEdges(): Promise<number[]> {
    return this.worker.evaluate(async (windowId: number): Promise<number[]> => {
      const { left, width } = await chrome.windows.get(windowId);
      return [left ?? 0, width ?? 0];
    }, this.windowId);
  }

  /** Left and width of the window of the list. */
  public async listEdges(): Promise<number[]> {
    return this.worker.evaluate(async (): Promise<number[]> => {
      const list = (await chrome.windows.getAll()).find((w) => w.type === 'popup');
      return [list?.left ?? 0, list?.width ?? 0];
    });
  }

  public async resizeList(width: number, left?: number): Promise<void> {
    await this.worker.evaluate(
      async (to: { width: number; left?: number }): Promise<void> => {
        const list = (await chrome.windows.getAll()).find((w) => w.type === 'popup');
        await chrome.windows.update(list?.id ?? -1, to);
      },
      { width, ...(left === undefined ? {} : { left }) },
    );
  }

  /**
   * Starts an imitation of a tiling window manager: the browser on the left, the
   * list on the right, and every other place is undone.
   *
   * @param gap - The space it leaves between the two windows.
   * @param delay - How long it waits before it undoes a change.
   * @param edge - Where the space between the two windows is.
   * @param margin - The space it leaves around them.
   */
  public async startTiler(gap: number, delay: number, edge: number = 700, margin: number = 0): Promise<void> {
    await this.worker.evaluate(
      ([windowId, space, wait, start, around]: [number, number, number, number, number]): void => {
        const tiler = { edge: start, work: 0, layout: async (): Promise<void> => Promise.resolve() };
        Object.assign(globalThis, { tiler });
        const put = async (id: number, left: number, width: number): Promise<void> => {
          const now = await chrome.windows.get(id);
          if (now.left === left && now.width === width) return;
          tiler.work++;
          await chrome.windows.update(id, { left, top: around, width, height: 800 - 2 * around });
        };
        tiler.layout = async (): Promise<void> => {
          const list = (await chrome.windows.getAll()).find((w) => w.type === 'popup');
          if (list?.id === undefined) return;
          await put(windowId, around, tiler.edge - space / 2 - around);
          await put(list.id, tiler.edge + space / 2, 1400 - around - tiler.edge - space / 2);
        };
        const later = (): void => void setTimeout(() => void tiler.layout(), wait);
        chrome.windows.onCreated.addListener(later);
        chrome.windows.onBoundsChanged.addListener(later);
      },
      [this.windowId, gap, delay, edge, margin] as [number, number, number, number, number],
    );
  }

  /** Moves the edge between the two windows, as the user of the manager would. */
  public async tile(edge: number): Promise<void> {
    await this.worker.evaluate(async (to: number): Promise<void> => {
      const { tiler } = globalThis as unknown as { tiler: { edge: number; layout: () => Promise<void> } };
      tiler.edge = to;
      await tiler.layout();
    }, edge);
  }

  /** How many times the manager had to move a window. */
  public async tilerWork(): Promise<number> {
    return this.worker.evaluate((): number => (globalThis as unknown as { tiler: { work: number } }).tiler.work);
  }

  public async closeBrowser(): Promise<void> {
    await this.worker.evaluate((windowId: number): Promise<void> => chrome.windows.remove(windowId), this.windowId);
  }

  /** Whether the browser has a tab with this text in its address. */
  public async hasTab(part: string): Promise<boolean> {
    return this.worker.evaluate(
      async ([text, windowId]: [string, number]): Promise<boolean> =>
        (await chrome.tabs.query({ windowId })).some((t) => `${t.url ?? ''} ${t.pendingUrl ?? ''}`.includes(text)),
      [part, this.windowId] as [string, number],
    );
  }

  public async isMuted(name: string): Promise<boolean> {
    return this.worker.evaluate(
      async ([title, windowId]: [string, number]): Promise<boolean> =>
        (await chrome.tabs.query({ windowId })).find((t) => t.title === title)?.mutedInfo?.muted === true,
      [name, this.windowId] as [string, number],
    );
  }

  /**
   * How many profiles have a page open. An incognito window has its own, and the
   * extension cannot see it: only the browser can tell.
   */
  public async profiles(): Promise<number> {
    const page: Page | undefined = this.context.pages()[0];
    if (page === undefined) throw new Error('No page.');
    const session: CDPSession = await this.context.newCDPSession(page);
    const { targetInfos } = await session.send('Target.getTargets');
    await session.detach();
    return new Set(targetInfos.filter((t): boolean => t.type === 'page').map((t) => t.browserContextId)).size;
  }

  /** The page that shows a tab. */
  public page(name: string): Page {
    const page: Page | undefined = this.context.pages().find((p: Page): boolean => p.url() === `${this.site}/${name}`);
    if (page === undefined) throw new Error(`No page ${name}.`);
    return page;
  }

  /**
   * Chooses the entry of the extension in the menu of a link. The menu belongs
   * to the system, so the test sends the event that the browser would send.
   */
  public async openLink(from: string, to: string): Promise<void> {
    await this.worker.evaluate(
      async ([title, linkUrl, windowId]: [string, string, number]): Promise<void> => {
        const tab = (await chrome.tabs.query({ windowId })).find((t) => t.title === title);
        const event = chrome.contextMenus.onClicked as unknown as { dispatch: (info: object, tab: unknown) => void };
        event.dispatch({ menuItemId: 'open-link', linkUrl }, tab);
      },
      [from, `${this.site}/${to}`, this.windowId] as [string, string, number],
    );
  }

  /** Changes a tab from outside the panel, as the native strip would. */
  public async native(name: string, change: 'activate' | 'close' | 'moveFirst'): Promise<void> {
    await this.worker.evaluate(
      async ([title, what, windowId]: [string, string, number]): Promise<void> => {
        const tab = (await chrome.tabs.query({ windowId })).find((t) => t.title === title);
        if (tab?.id === undefined) throw new Error(`No tab ${title}.`);
        if (what === 'activate') await chrome.tabs.update(tab.id, { active: true });
        else if (what === 'close') await chrome.tabs.remove(tab.id);
        else await chrome.tabs.move(tab.id, { index: 0 });
      },
      [name, change, this.windowId] as [string, string, number],
    );
  }
}

/** The row of a tab in the panel. */
export function row(panel: Page, name: string): Locator {
  return panel.locator('.row').filter({ has: panel.locator('.title').getByText(name, { exact: true }) });
}

export const test = base.extend<{ desk: Desk }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright wants a pattern here.
  desk: async ({}, use): Promise<void> => {
    const server: Server = createServer((request: IncomingMessage, response: ServerResponse): void => {
      const page: string | undefined = PAGES.get(request.url ?? '');
      response.writeHead(page === undefined ? 404 : 200, { 'content-type': 'text/html' });
      response.end(page);
    });
    await new Promise<void>((done: () => void): void => {
      server.listen(0, '127.0.0.1', done);
    });
    const site: string = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    // Only the full Chromium loads extensions, also without a screen.
    const context: BrowserContext = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // Lets the tests use a Chromium that is already on the machine.
      ...(process.env['CHROMIUM_PATH'] === undefined ? {} : { executablePath: process.env['CHROMIUM_PATH'] }),
      headless: true,
      viewport: null,
      // With this argument of Playwright no tab is ever reported as playing.
      ignoreDefaultArgs: ['--mute-audio'],
      args: [
        '--disable-audio-output',
        // Two screens, side by side.
        '--screen-info={1400x800}{1400x800}',
        `--disable-extensions-except=${DIST}`, `--load-extension=${DIST}`,
      ],
    });
    const version: string = context.browser()?.version() ?? 'unknown';
    const worker: Worker | null =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker', { timeout: 10_000 }).catch((): null => null));
    // An old browser ignores the extension without a word.
    if (worker === null) throw new Error(`Chromium ${version} did not load the extension, which needs 155 or later.`);
    const windowId: number = await worker.evaluate(
      async (): Promise<number> => (await chrome.windows.getLastFocused()).id ?? -1,
    );
    await use(new Desk(context, worker, site, windowId));
    await context.close();
    server.close();
  },
});

export { expect } from '@playwright/test';
