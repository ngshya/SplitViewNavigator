import type { Locator, Page } from '@playwright/test';
import { expect, row, test, type Desk } from './browser';

/** Waits until the browser has these tabs. */
async function expectStrip(desk: Desk, strip: string): Promise<void> {
  await expect.poll((): Promise<string> => desk.strip()).toBe(strip);
}

function side(panel: Page, name: string, which: 'left' | 'right'): Locator {
  return row(panel, name).getByRole('button', { name: `Put on the ${which}` });
}

test.describe('side buttons', () => {
  const cases: [string, string, 'left' | 'right', string, string][] = [
    ['creates a split', 'x', 'right', 'a* b x', 'a[ x*] b'],
    ['creates a split on the left', 'x', 'left', 'x b a*', 'b x*[ a]'],
    ['replaces the right tab', 'x', 'right', 'l*[ r] c d x', 'l[ x*] c d r'],
    ['replaces the left tab', 'x', 'left', 'l*[ r] c d x', 'x*[ r] c d l'],
    ['replaces from before the split', 'x', 'right', 'x c l[ r*]', 'r c l[ x*]'],
    ['replaces with an adjacent tab', 'x', 'left', 'x l*[ r]', 'l x*[ r]'],
    ['replaces from another group', 'x', 'right', 'l*[ r] c x#1 d#1', 'l[ x*] r c d#1'],
    ['enters the group of the split', 'x', 'left', 'l#1*[ r#1] c x', 'l#1 x#1*[ r#1] c'],
    ['replaces next to a group', 'x', 'right', 'x g#1 h#1 l*[ r]', 'r g#1 h#1 l[ x*]'],
    ['replaces from the pinned tabs', 'x', 'right', 'x^ c l*[ r]', 'c l[ x*] r'],
    ['swaps the sides', 'r', 'left', 'a l*[ r]', 'a r*[ l]'],
    ['takes a tab from a hidden split', 'x', 'right', 'l*[ r] x[ y]', 'l[ x*] r y'],
    ['passes over another split', 'x', 'right', 'l*[ r] p[ q] x', 'l[ x*] p[ q] r'],
  ];
  for (const [what, name, which, before, after] of cases) {
    test(what, async ({ desk }) => {
      await desk.setUp(before);
      expect(await desk.strip()).toBe(before);
      await side(await desk.openPanel(), name, which).click();
      await expectStrip(desk, after);
    });
  }

  test('gives half of the window to each page', async ({ desk }) => {
    await desk.setUp('l*[ r] x');
    await side(await desk.openPanel(), 'x', 'left').click();
    const width = (name: string): Promise<number> =>
      desk.page(name).evaluate((): number => window.innerWidth / window.outerWidth);
    for (const name of ['x', 'r']) {
      await expect.poll((): Promise<number> => width(name)).toBeLessThan(0.6);
      expect(await width(name)).toBeGreaterThan(0.3);
    }
  });

  test('two quick clicks do not mix', async ({ desk }) => {
    await desk.setUp('l*[ r] x y');
    const panel: Page = await desk.openPanel();
    await Promise.all([
      side(panel, 'x', 'right').dispatchEvent('click'),
      side(panel, 'y', 'left').dispatchEvent('click'),
    ]);
    await expectStrip(desk, 'y*[ x] r l');
  });

  test('a double click on a button acts once and keeps the split', async ({ desk }) => {
    await desk.setUp('l*[ r] x');
    const panel: Page = await desk.openPanel();
    await side(panel, 'x', 'right').dblclick();
    await expectStrip(desk, 'l[ x*] r');
  });

  test('are disabled on the active tab without a split', async ({ desk }) => {
    await desk.setUp('a* b');
    const panel: Page = await desk.openPanel();
    await expect(side(panel, 'a', 'left')).toBeDisabled();
    await expect(side(panel, 'b', 'left')).toBeEnabled();
  });

  test('are disabled, with a reason, in a browser without splits', async ({ desk }) => {
    await desk.setUp('a* b');
    const panel: Page = await desk.openPanel({
      before: (): void => {
        if (location.protocol === 'chrome-extension:') Reflect.set(chrome.tabs, 'createSplit', undefined);
      },
    });
    await expect(side(panel, 'b', 'left')).toBeDisabled();
    await expect(panel.locator('#notice')).toContainText('Chromium 155');
    await row(panel, 'b').locator('.open').click();
    await expectStrip(desk, 'a b*');
  });
});

test.describe('rows', () => {
  test('a click opens a tab and brings a split back', async ({ desk }) => {
    await desk.setUp('a*[ b] c');
    const panel: Page = await desk.openPanel();
    await row(panel, 'c').locator('.open').click();
    await expectStrip(desk, 'a[ b] c*');
    await row(panel, 'b').locator('.open').click();
    await expectStrip(desk, 'a[ b*] c');
  });

  for (const before of ['a*[ b] c', 'a[ b] c*']) {
    test(`a double click dissolves the split: ${before}`, async ({ desk }) => {
      await desk.setUp(before);
      const panel: Page = await desk.openPanel();
      // Slow enough for the list to be drawn between the two clicks.
      await row(panel, 'b').locator('.open').dblclick({ delay: 80 });
      await expectStrip(desk, 'a b* c');
    });
  }

  test('the cross closes the tab', async ({ desk }) => {
    await desk.setUp('a* b c');
    const panel: Page = await desk.openPanel();
    await row(panel, 'b').getByRole('button', { name: 'Close' }).click();
    await expectStrip(desk, 'a* c');
    await expect(panel.locator('.title')).toHaveText(['a', 'c']);
  });

  test('follow the changes made in the browser', async ({ desk }) => {
    await desk.setUp('a* b c');
    const panel: Page = await desk.openPanel();
    await desk.native('c', 'moveFirst');
    await expect(panel.locator('.title')).toHaveText(['c', 'a', 'b']);
    await desk.native('b', 'activate');
    await expect(row(panel, 'b')).toHaveClass(/active/);
    await desk.native('a', 'close');
    await expect(panel.locator('.title')).toHaveText(['c', 'b']);
  });
});

test.describe('search', () => {
  test('filters, stops the dragging and empties with Esc', async ({ desk }) => {
    await desk.setUp('a* b c');
    const panel: Page = await desk.openPanel();
    const search: Locator = panel.getByRole('searchbox');
    await search.fill('/B');
    await expect(panel.locator('.row:visible .title')).toHaveText(['b']);
    await expect(row(panel, 'b')).toHaveAttribute('draggable', 'false');
    await search.fill('nothing');
    await expect(panel.locator('#empty')).toBeVisible();
    await search.press('Escape');
    await expect(search).toHaveValue('');
    await expect(panel.locator('.row:visible')).toHaveCount(3);
    await expect(row(panel, 'b')).toHaveAttribute('draggable', 'true');
  });
});

test.describe('dragging', () => {
  /** Drags a row onto the upper or lower part of another one. */
  /** Waits for the rows in this order: a drag must start from the list as it is now. */
  async function expectRows(panel: Page, names: string[]): Promise<void> {
    await expect(panel.locator('.row .title')).toHaveText(names);
  }

  async function drag(panel: Page, name: string, target: string, y: number): Promise<void> {
    await row(panel, name).dragTo(row(panel, target), { targetPosition: { x: 40, y } });
  }

  test('moves a tab', async ({ desk }) => {
    await desk.setUp('a* b c d');
    const panel: Page = await desk.openPanel();
    await drag(panel, 'd', 'b', 4);
    await expectStrip(desk, 'a* d b c');
    await expectRows(panel, ['a', 'd', 'b', 'c']);
    await drag(panel, 'a', 'c', 26);
    await expectStrip(desk, 'd b c a*');
  });

  test('moves a whole pair', async ({ desk }) => {
    await desk.setUp('a*[ b] c d');
    const panel: Page = await desk.openPanel();
    await drag(panel, 'b', 'd', 26);
    await expectStrip(desk, 'c d a*[ b]');
    await expectRows(panel, ['c', 'd', 'a', 'b']);
    await drag(panel, 'a', 'c', 4);
    await expectStrip(desk, 'a*[ b] c d');
  });

  test('never enters a pair and leaves no mark behind', async ({ desk }) => {
    await desk.setUp('a* b c[ d]');
    const panel: Page = await desk.openPanel();
    await drag(panel, 'a', 'd', 4);
    await expectStrip(desk, 'b a* c[ d]');
    await expect(panel.locator('.dragged, .drop-before, .drop-after')).toHaveCount(0);
  });
});

test.describe('theme', () => {
  test('follows the browser until one is chosen, and remembers it', async ({ desk }) => {
    await desk.setUp('a* b');
    const panel: Page = await desk.openPanel();
    const body: Locator = panel.locator('body');
    const theme: Locator = panel.getByLabel('Theme');
    await panel.getByRole('button', { name: 'Settings' }).click();
    const [light, dark, black]: string[] = ['rgb(255, 255, 255)', 'rgb(30, 31, 34)', 'rgb(0, 0, 0)'];

    await expect(theme).toHaveValue('auto');
    await panel.emulateMedia({ colorScheme: 'dark' });
    await expect(body).toHaveCSS('background-color', dark ?? '');
    await panel.emulateMedia({ colorScheme: 'light' });
    await expect(body).toHaveCSS('background-color', light ?? '');

    // A choice wins over the browser, in both directions.
    await theme.selectOption('Dark');
    await expect(body).toHaveCSS('background-color', dark ?? '');
    await panel.emulateMedia({ colorScheme: 'dark' });
    await theme.selectOption('Light');
    await expect(body).toHaveCSS('background-color', light ?? '');
    await theme.selectOption('Black');
    await expect(body).toHaveCSS('background-color', black ?? '');

    await panel.reload();
    await expect(theme).toBeHidden();
    await expect(theme).toHaveValue('black');
    await expect(body).toHaveCSS('background-color', black ?? '');
  });
});

test.describe('new tab on a side', () => {
  const cases: [string, 'left' | 'right', string][] = [
    ['a b* c', 'left', 'a New Tab*[ b] c'],
    ['a b* c', 'right', 'a b[ New Tab*] c'],
    ['a l*[ r] c', 'left', 'a New Tab*[ r] l c'],
    ['a l*[ r] c', 'right', 'a l[ New Tab*] r c'],
    ['l#1*[ r#1] c', 'right', 'l#1[ New Tab#1*] r#1 c'],
  ];
  for (const [before, which, after] of cases) {
    test(`on the ${which} in ${before}`, async ({ desk }) => {
      await desk.setUp(before);
      const panel: Page = await desk.openPanel();
      await panel.getByRole('button', { name: `New tab on the ${which}` }).click();
      await expectStrip(desk, after);
    });
  }

  test('enters the split also when another extension shows every new tab', async ({ desk }) => {
    await desk.setUp('a b* c');
    await desk.showNewTabs();
    const panel: Page = await desk.openPanel();
    await panel.getByRole('button', { name: 'New tab on the left' }).click();
    await expectStrip(desk, 'a New Tab*[ b] c');
  });

  test('opens in the full window from its name', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    const panel: Page = await desk.openPanel();
    await panel.getByRole('button', { name: 'New tab', exact: true }).click();
    await expectStrip(desk, 'l[ r] c New Tab*');
  });

  test('a double click opens one tab only', async ({ desk }) => {
    await desk.setUp('a* b');
    const panel: Page = await desk.openPanel();
    await panel.getByRole('button', { name: 'New tab on the right' }).dblclick();
    await expectStrip(desk, 'a[ New Tab*] b');
  });

  test('gives the focus to the browser, ready to write an address', async ({ desk }) => {
    await desk.setUp('a* b');
    const list: Page = await desk.openList();
    await list.getByRole('button', { name: 'New tab on the right' }).click();
    await expectStrip(desk, 'a[ New Tab*] b');
    await expect.poll((): Promise<boolean> => desk.isBrowserFocused()).toBe(true);
  });
});

test.describe('link in the other pane', () => {
  const cases: [string, string, string][] = [
    ['a b*', 'b', 'a b[ x*]'],
    ['a l*[ r] c', 'l', 'a l[ x*] r c'],
    ['a l[ r*] c', 'r', 'a x*[ r] l c'],
    ['l*[ r] c', 'r', 'x*[ r] l c'],
    ['l#1*[ r#1] c', 'l', 'l#1[ x#1*] r#1 c'],
    ['l^*[ r^] c', 'l', 'l^[ x^*] r^ c'],
  ];
  for (const [before, from, after] of cases) {
    test(`from ${from} in ${before}`, async ({ desk }) => {
      await desk.setUp(before);
      await desk.openLink(from, 'x');
      await expectStrip(desk, after);
    });
  }

  test('closes the old tab when the user chose so, also later', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    // A slow disk: the link below is opened before the choice is saved.
    const panel: Page = await desk.openPanel({
      before: (): void => {
        const open = Reflect.get(IDBFactory.prototype, 'open') as (...args: unknown[]) => IDBOpenDBRequest;
        IDBFactory.prototype.open = function (...args: unknown[]): IDBOpenDBRequest {
          const request: IDBOpenDBRequest = open.apply(this, args);
          Object.defineProperty(request, 'onsuccess', {
            set: (listener: () => void): void => {
              request.addEventListener('success', () => setTimeout(listener, 300));
            },
          });
          return request;
        };
      },
    });
    const oldTab: Locator = panel.getByLabel('When a link replaces a page');
    await panel.getByRole('button', { name: 'Settings' }).click();
    await expect(oldTab).toHaveValue('keep');
    await oldTab.selectOption('Close the old tab');
    await desk.openLink('l', 'x');
    await expectStrip(desk, 'l[ x*] c');
    await panel.reload();
    await expect(oldTab).toHaveValue('close');
    // The side buttons always keep it.
    await side(panel, 'c', 'right').click();
    await expectStrip(desk, 'l[ c*] x');
  });
});

test.describe('new tab opened by a page', () => {
  const cases: [string, string, string][] = [
    ['l*[ r] c', 'l', 'x*[ r] l c'],
    ['l[ r*] c', 'r', 'l[ x*] r c'],
    ['a* c', 'a', 'a x* c'],
  ];
  for (const [before, from, after] of cases) {
    test(`takes the pane of ${from} in ${before}`, async ({ desk }) => {
      await desk.setUp(before);
      await desk.page(from).getByRole('link', { name: 'new' }).click();
      await expectStrip(desk, after);
    });
  }

  test('leaves alone a tab opened in the background', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    await desk.page('l').getByRole('link', { name: 'same' }).click({ button: 'middle' });
    await expectStrip(desk, 'l*[ r] x c');
    // Long enough for a wrong change to show.
    await desk.page('l').waitForTimeout(400);
    expect(await desk.strip()).toBe('l*[ r] x c');
  });
});

test.describe('tools of the active tab', () => {
  /** A button of the bar above the list. */
  function tool(panel: Page, name: string): Locator {
    return panel.locator('#tools').getByRole('button', { name, exact: true });
  }

  for (const [before, after] of [['l*[ r] c', 'l* r c'], ['l[ r*] c', 'l r* c']] as const) {
    test(`enlarge shows the active tab in the full window: ${before}`, async ({ desk }) => {
      await desk.setUp(before);
      const panel: Page = await desk.openPanel();
      await tool(panel, 'Enlarge').dblclick();
      await expectStrip(desk, after);
      await expect(tool(panel, 'Enlarge')).toBeDisabled();
    });
  }

  test('one click on a side brings the split back, and enlarge works again', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    const panel: Page = await desk.openPanel();
    await tool(panel, 'Enlarge').click();
    await expectStrip(desk, 'l* r c');
    await side(panel, 'r', 'right').click();
    await expectStrip(desk, 'l[ r*] c');
    await expect(tool(panel, 'Enlarge')).toBeEnabled();
  });

  test('enlarge needs a split in view', async ({ desk }) => {
    await desk.setUp('l[ r] c*');
    const panel: Page = await desk.openPanel();
    await expect(tool(panel, 'Reload')).toBeEnabled();
    await expect(tool(panel, 'Enlarge')).toBeDisabled();
  });

  test('reload loads the active tab again, and no other', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    const panel: Page = await desk.openPanel();
    const isOld = (title: string): Promise<boolean> =>
      desk.page(title).evaluate((): boolean => document.body.dataset['old'] === 'yes');
    for (const title of ['l', 'r']) {
      await desk.page(title).evaluate((): void => {
        document.body.dataset['old'] = 'yes';
      });
    }
    // A page cannot be asked anything while it loads, so wait for the end.
    const loaded: Promise<Page> = desk.page('l').waitForEvent('load');
    await tool(panel, 'Reload').click();
    await loaded;
    expect(await isOld('l')).toBe(false);
    expect(await isOld('r')).toBe(true);
    await expectStrip(desk, 'l*[ r] c');
  });

  test('mute silences the active tab also before it plays', async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    const panel: Page = await desk.openPanel();
    await tool(panel, 'Mute').click();
    await expect(tool(panel, 'Unmute')).toBeVisible();
    expect(await desk.isMuted('l')).toBe(true);
    expect(await desk.isMuted('r')).toBe(false);
    await tool(panel, 'Unmute').click();
    await expect(tool(panel, 'Mute')).toBeVisible();
    expect(await desk.isMuted('l')).toBe(false);
  });
});

test('the two lines of buttons have the same look and the same columns', async ({ desk }) => {
  await desk.setUp('l*[ r]');
  const panel: Page = await desk.openPanel();
  const look = (line: string): Promise<unknown[]> =>
    panel.locator(`${line} button`).evaluateAll((buttons: Element[]): unknown[] =>
      buttons.map((button: Element): unknown => {
        const { x, width, height } = button.getBoundingClientRect();
        return [x, width, height, getComputedStyle(button).backgroundColor, button.textContent.trim()];
      }),
    );
  for (const width of [330, 120]) {
    await panel.setViewportSize({ width, height: 400 });
    expect(await look('#new-tab')).toHaveLength(4);
    expect(await look('#new-tab')).toEqual(await look('#tools'));
  }
});

test.describe('lock', () => {
  const lock = (panel: Page): Locator => panel.locator('#tools .lock');

  async function openLocked(desk: Desk, strip: string): Promise<Page> {
    await desk.setUp(strip);
    const panel: Page = await desk.openPanel();
    await lock(panel).click();
    await expect(lock(panel)).toHaveAttribute('aria-pressed', 'true');
    return panel;
  }

  test('marks the tab, and what is clicked goes in the other pane', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c d');
    await expect(row(panel, 'l').getByRole('img', { name: 'Locked' })).toBeVisible();
    await expect(row(panel, 'r').getByRole('img', { name: 'Locked' })).toBeHidden();
    await row(panel, 'c').locator('.open').click();
    await expectStrip(desk, 'l[ c*] r d');
    await row(panel, 'd').locator('.open').click();
    await expectStrip(desk, 'l[ d*] r c');
    await expect(row(panel, 'l').getByRole('img', { name: 'Locked' })).toBeVisible();
  });

  test('blocks the buttons of its side, and frees them again', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l[ r*] c');
    const newTab = (which: string): Locator => panel.getByRole('button', { name: `New tab on the ${which}` });
    await expect(side(panel, 'c', 'right')).toBeDisabled();
    await expect(side(panel, 'c', 'left')).toBeEnabled();
    await expect(newTab('right')).toBeDisabled();
    await expect(newTab('left')).toBeEnabled();
    await lock(panel).click();
    await expect(side(panel, 'c', 'right')).toBeEnabled();
    await expect(newTab('right')).toBeEnabled();
    await row(panel, 'c').locator('.open').click();
    await expectStrip(desk, 'l[ r] c*');
  });

  test('a new tab opens in the free pane', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c');
    await panel.getByRole('button', { name: 'New tab', exact: true }).click();
    await expectStrip(desk, 'l[ New Tab*] r c');
  });

  test('a page opened by another app enters the free pane, one after the other', async ({ desk }) => {
    await openLocked(desk, 'l*[ r] c');
    await desk.openFromOutside('x');
    await expectStrip(desk, 'l[ x*] c r');
    await desk.openFromOutside('y');
    await expectStrip(desk, 'l[ y*] c r x');
  });

  test('it opens as usual while another tab is in view', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c');
    await desk.native('c', 'activate');
    await expect(lock(panel)).toBeDisabled();
    await desk.openFromOutside('x');
    await expectStrip(desk, 'l[ r] c x*');
  });

  for (const from of ['l', 'r'] as const) {
    test(`a link with its own new tab, from ${from}, enters the free pane`, async ({ desk }) => {
      await openLocked(desk, 'l*[ r] c');
      await desk.native(from, 'activate');
      await desk.page(from).getByRole('link', { name: 'new' }).click();
      await expect.poll((): Promise<string> => desk.strip()).toMatch(/^l\[ x\*\] /);
    });

    test(`the menu of a link, from ${from}, uses the free pane`, async ({ desk }) => {
      await openLocked(desk, 'l*[ r] c');
      await desk.native(from, 'activate');
      await desk.openLink(from, 'x');
      await expectStrip(desk, 'l[ x*] r c');
    });
  }

  test('ends with the split, and does not come back with a new one', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c');
    await panel.locator('#tools .enlarge').click();
    await expectStrip(desk, 'l* r c');
    await expect(row(panel, 'l').getByRole('img', { name: 'Locked' })).toBeHidden();
    await side(panel, 'c', 'right').click();
    await expectStrip(desk, 'l[ c*] r');
    await expect(lock(panel)).toHaveAttribute('aria-pressed', 'false');
  });

  test('ends when the other tab is closed', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c');
    await desk.native('r', 'close');
    await expect(row(panel, 'l').getByRole('img', { name: 'Locked' })).toBeHidden();
    await side(panel, 'c', 'right').click();
    await expectStrip(desk, 'l[ c*]');
    await expect(lock(panel)).toHaveAttribute('aria-pressed', 'false');
  });

  test('stays when the two tabs swap', async ({ desk }) => {
    const panel: Page = await openLocked(desk, 'l*[ r] c');
    await side(panel, 'l', 'right').click();
    await expectStrip(desk, 'r[ l*] c');
    await row(panel, 'c').locator('.open').click();
    await expectStrip(desk, 'c*[ l] r');
  });
});

test.describe('sound and incognito', () => {
  test('silences a tab that plays, and lets it play again', async ({ desk }) => {
    await desk.setUp('a* x');
    const panel: Page = await desk.openPanel();
    const mute: Locator = row(panel, 'x').getByRole('button', { name: 'Mute', exact: true });
    const unmute: Locator = row(panel, 'x').getByRole('button', { name: 'Unmute' });
    const icon: Locator = row(panel, 'x').locator('.icon');
    await expect(mute).toBeHidden();
    await expect(icon).toBeVisible();
    await desk.page('x').evaluate(async (): Promise<void> => {
      const audio: AudioContext = new AudioContext();
      const tone: OscillatorNode = audio.createOscillator();
      tone.connect(audio.destination);
      tone.start();
      await audio.resume();
    });
    // The speaker takes the place of the icon, so the row has no button more.
    await expect(mute).toBeVisible();
    await expect(icon).toBeHidden();
    await mute.click();
    await expect(unmute).toBeVisible();
    expect(await desk.isMuted('x')).toBe(true);
    await unmute.click();
    await expect(mute).toBeVisible();
    expect(await desk.isMuted('x')).toBe(false);
    await expectStrip(desk, 'a* x');
  });

  test('opens one incognito window, and leaves the tabs alone', async ({ desk }) => {
    await desk.setUp('l*[ r] x');
    const panel: Page = await desk.openPanel();
    const before: number = await desk.profiles();
    await panel.getByRole('button', { name: 'New incognito window' }).dblclick();
    await expect.poll((): Promise<number> => desk.profiles()).toBe(before + 1);
    await expect(panel.locator('#message')).toBeHidden();
    await expectStrip(desk, 'l*[ r] x');
  });

  test('says when the browser does not allow incognito', async ({ desk }) => {
    await desk.setUp('a*');
    const panel: Page = await desk.openPanel();
    await panel.evaluate((): void => {
      chrome.windows.create = ((): Promise<never> => Promise.reject(new Error('Incognito mode is disabled.')));
    });
    await panel.getByRole('button', { name: 'New incognito window' }).click();
    await expect(panel.locator('#message')).toContainText('incognito');
  });
});
