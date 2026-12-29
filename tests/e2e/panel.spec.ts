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
  async function drag(panel: Page, name: string, target: string, y: number): Promise<void> {
    await row(panel, name).dragTo(row(panel, target), { targetPosition: { x: 40, y } });
  }

  test('moves a tab', async ({ desk }) => {
    await desk.setUp('a* b c d');
    const panel: Page = await desk.openPanel();
    await drag(panel, 'd', 'b', 4);
    await expectStrip(desk, 'a* d b c');
    await drag(panel, 'a', 'c', 26);
    await expectStrip(desk, 'd b c a*');
  });

  test('moves a whole pair', async ({ desk }) => {
    await desk.setUp('a*[ b] c d');
    const panel: Page = await desk.openPanel();
    await drag(panel, 'b', 'd', 26);
    await expectStrip(desk, 'c d a*[ b]');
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
    const theme: Locator = panel.getByRole('combobox', { name: 'Theme' });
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
    await expect(theme).toHaveValue('black');
    await expect(body).toHaveCSS('background-color', black ?? '');
  });
});
