import type { Page } from '@playwright/test';
import { expect, row, test, type Desk } from './browser';

/** Waits until a window has these edges: left and width. */
async function expectBrowser(desk: Desk, left: number, width: number): Promise<void> {
  await expect.poll((): Promise<number[]> => desk.browserEdges()).toEqual([left, width]);
}

async function expectList(desk: Desk, left: number, width: number): Promise<void> {
  await expect.poll((): Promise<number[]> => desk.listEdges()).toEqual([left, width]);
}

/** Each of the two screens is 1400 pixels wide. */
test.describe('window of the list', () => {
  test.beforeEach(async ({ desk }) => {
    await desk.setUp('l*[ r] c');
    await desk.moveBrowser({ left: 20, top: 10, width: 1000, height: 500 });
    await expectBrowser(desk, 20, 1000);
  });

  const places: [string, { left: number; top: number; width: number; height: number }, number][] = [
    ['small in a corner', { left: 0, top: 0, width: 500, height: 400 }, 0],
    ['small in the middle', { left: 450, top: 200, width: 520, height: 400 }, 0],
    ['small in the opposite corner', { left: 880, top: 380, width: 520, height: 400 }, 0],
    ['partly out on the left', { left: -200, top: 100, width: 800, height: 400 }, 0],
    ['partly out on the bottom', { left: 100, top: 500, width: 800, height: 500 }, 0],
    ['small in the second screen', { left: 2000, top: 200, width: 520, height: 400 }, 1400],
    ['mostly in the second screen', { left: 1300, top: 100, width: 900, height: 400 }, 1400],
  ];
  for (const [name, bounds, screen] of places) {
    test(`fills the screen with a browser that is ${name}`, async ({ desk }) => {
      await desk.moveBrowser(bounds);
      await desk.openList();
      await expectBrowser(desk, screen + 240, 1160);
      await expectList(desk, screen, 240);
      await desk.clickIcon();
      await expectBrowser(desk, screen, 1400);
      expect(await desk.listCount()).toBe(0);
    });
  }

  for (const state of ['maximized', 'fullscreen'] as const) {
    test(`leaves the browser ${state} as it was`, async ({ desk }) => {
      await desk.moveBrowser({ state });
      await expect.poll((): Promise<string> => desk.browserState()).toBe(state);
      await desk.openList();
      await expectBrowser(desk, 240, 1160);
      expect(await desk.browserState()).toBe('normal');
      await desk.clickIcon();
      await expect.poll((): Promise<string> => desk.browserState()).toBe(state);
    });
  }

  test('makes room again when the user maximizes the browser', async ({ desk }) => {
    await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await desk.moveBrowser({ left: 500, width: 600 });
    await expectList(desk, 260, 240);
    await desk.moveBrowser({ state: 'maximized' });
    await expectBrowser(desk, 240, 1160);
    await expectList(desk, 0, 240);
  });

  test('works on the tabs of the browser beside it', async ({ desk }) => {
    const list: Page = await desk.openList();
    await expect(list.locator('.row')).toHaveCount(3);
    await row(list, 'c').hover();
    await row(list, 'c').locator('.right').click();
    await expect.poll((): Promise<string> => desk.strip()).toBe('l[ c*] r');
  });

  test('gives the place back also when closed with its own button', async ({ desk }) => {
    const list: Page = await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await list.close();
    await expectBrowser(desk, 0, 1400);
  });

  test('follows the browser, also for a move as small as the frame of a window', async ({ desk }) => {
    await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await desk.moveBrowser({ left: 400, width: 700 });
    await expectList(desk, 160, 240);
    await desk.moveBrowser({ left: 415 });
    await expectList(desk, 175, 240);
  });

  test('follows the browser into the other screen and back', async ({ desk }) => {
    await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await desk.moveBrowser({ left: 1410, width: 900 });
    await expectList(desk, 1400, 240);
    await expectBrowser(desk, 1640, 670);
    await desk.moveBrowser({ left: 300 });
    await expectList(desk, 60, 240);
  });

  test('takes a new width, which moves the browser', async ({ desk }) => {
    await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await desk.resizeList(150);
    await expectBrowser(desk, 150, 1250);
    await desk.clickIcon();
    await expectBrowser(desk, 0, 1400);
  });

  test('changes width when the user moves the edge of the browser', async ({ desk }) => {
    await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await desk.moveBrowser({ left: 320, width: 1080 });
    await expectList(desk, 0, 320);
    await desk.moveBrowser({ left: 180, width: 1220 });
    await expectList(desk, 0, 180);
    await desk.clickIcon();
    await expectBrowser(desk, 0, 1400);
  });

  test('opens with the width chosen in the settings', async ({ desk }) => {
    const list: Page = await desk.openList();
    await list.locator('#gear').click();
    await list.locator('#list-width').fill('330');
    await list.locator('#list-width').press('Tab');
    // The width is for the next opening, also when this one gets another.
    await desk.resizeList(200);
    await expectBrowser(desk, 200, 1200);
    await desk.clickIcon();
    await expectBrowser(desk, 0, 1400);
    await desk.openList();
    await expectList(desk, 0, 330);
    await expectBrowser(desk, 330, 1070);
  });

  test('changes side at once, and opens there', async ({ desk }) => {
    const list: Page = await desk.openList();
    await expectBrowser(desk, 240, 1160);
    await list.locator('#gear').click();
    await list.locator('#list-side').selectOption('right');
    await expectList(desk, 1160, 240);
    await expectBrowser(desk, 0, 1160);
    await desk.resizeList(300, 1100);
    await expectBrowser(desk, 0, 1100);
    await desk.moveBrowser({ width: 1200 });
    await expectList(desk, 1200, 200);
    await desk.clickIcon();
    await expectBrowser(desk, 0, 1400);
    await desk.openList();
    await expectList(desk, 1160, 240);
  });

  for (const [name, gap, slow] of [['', 0, 20], [' that leaves a space', 12, 20], [' that is slow', 12, 300], [' that is very slow', 0, 600]] as [string, number, number][]) {
    test(`leaves the windows to a tiling window manager${name}`, async ({ desk }) => {
      await desk.startTiler(gap, slow);
      await desk.openList();
      const halves: number[][] = [[0, 700 - gap / 2], [700 + gap / 2, 700 - gap / 2]];
      const both = async (): Promise<number[][]> => [await desk.browserEdges(), await desk.listEdges()];
      // Long enough for a fight to show.
      await desk.page('l').waitForTimeout(3500);
      expect(await both()).toEqual(halves);
      const before: number = await desk.tilerWork();
      // Whatever the user does with the manager stays, too.
      await desk.tile(1000);
      await desk.page('l').waitForTimeout(1500);
      expect(await both()).toEqual([[0, 1000 - gap / 2], [1000 + gap / 2, 400 - gap / 2]]);
      expect((await desk.tilerWork()) - before).toBe(2);
    });
  }

  test('does not lose its place when opened and closed many times', async ({ desk }) => {
    for (let i: number = 0; i < 4; i++) {
      await desk.openList();
      await expectBrowser(desk, 240, 1160);
      await desk.clickIcon();
      await expectBrowser(desk, 0, 1400);
    }
  });

  test('closes at once with a second click made too early', async ({ desk }) => {
    await desk.doubleClickIcon();
    // Long enough for a late window to show.
    await desk.page('l').waitForTimeout(1200);
    expect(await desk.listCount()).toBe(0);
    const [left = 0, width = 0]: number[] = await desk.browserEdges();
    expect([[20, 1000], [0, 1400]]).toContainEqual([left, width]);
  });

  for (const slow of [20, 200]) {
    test(`does not fight for a few pixels with a tiling window manager, after ${slow} ms`, async ({ desk }) => {
      const list: Page = await desk.openList();
      await list.locator('#gear').click();
      await list.locator('#list-side').selectOption('right');
      await expectList(desk, 1160, 240);
      await desk.clickIcon();
      await expectBrowser(desk, 0, 1400);
      // Almost the places that the extension wants, but with a space of its own.
      await desk.startTiler(10, slow, 1160, 6);
      await desk.openList();
      await desk.page('l').waitForTimeout(3000);
      const work: number = await desk.tilerWork();
      await desk.page('l').waitForTimeout(1500);
      expect(await desk.tilerWork()).toBe(work);
      expect(await desk.browserEdges()).toEqual([6, 1149]);
      expect(await desk.listEdges()).toEqual([1165, 229]);
    });
  }

  test('closes with its browser', async ({ desk }) => {
    const list: Page = await desk.openList();
    const closed: Promise<unknown> = list.waitForEvent('close');
    await desk.closeBrowser();
    await closed;
  });
});

test.describe('shortcut and keyboard', () => {
  test.beforeEach(async ({ desk }) => {
    await desk.setUp('l*[ r] c d');
  });

  test('opens the list, ready to search, then goes back and forth', async ({ desk }) => {
    const opened: Promise<Page> = desk.nextList();
    await desk.pressShortcut('browser');
    const list: Page = await opened;
    await expect(list.locator('#search')).toBeFocused();
    await row(list, 'c').locator('.open').focus();
    await desk.recordFocus();
    await desk.pressShortcut('list');
    await expect.poll((): Promise<string[]> => desk.focusAsked()).toEqual(['normal']);
    await desk.pressShortcut('browser');
    await expect.poll((): Promise<string[]> => desk.focusAsked()).toEqual(['normal', 'popup']);
    await expect(list.locator('#search')).toBeFocused();
    expect(await desk.listCount()).toBe(1);
  });

  test('the arrows choose a tab and Enter opens it', async ({ desk }) => {
    const list: Page = await desk.openList();
    await expect(list.locator('#search')).toBeFocused();
    for (let i: number = 0; i < 4; i++) await list.keyboard.press('ArrowDown');
    await expect(row(list, 'd').locator('.open')).toBeFocused();
    await list.keyboard.press('ArrowDown');
    await list.keyboard.press('ArrowUp');
    await expect(row(list, 'c').locator('.open')).toBeFocused();
    await list.keyboard.press('Enter');
    await expect.poll((): Promise<string> => desk.strip()).toBe('l[ r] c* d');
  });

  test('Enter in the search opens the first tab found', async ({ desk }) => {
    const list: Page = await desk.openList();
    await list.keyboard.press('Enter');
    await list.keyboard.type('d');
    await expect(row(list, 'c')).toBeHidden();
    await list.keyboard.press('ArrowDown');
    await expect(row(list, 'd').locator('.open')).toBeFocused();
    await list.keyboard.press('ArrowUp');
    await expect(list.locator('#search')).toBeFocused();
    await list.keyboard.press('Enter');
    await expect.poll((): Promise<string> => desk.strip()).toBe('l[ r] c d*');
    await expect(list.locator('#search')).toHaveValue('');
    await expect(row(list, 'c')).toBeVisible();
  });

  test('the settings show the shortcut and open the page to change it', async ({ desk }) => {
    const list: Page = await desk.openList();
    await list.locator('#gear').click();
    await expect(list.locator('#shortcut')).toHaveText(/Shift.*Y/);
    await list.locator('#shortcut').click();
    await expect.poll((): Promise<boolean> => desk.hasTab('extensions/shortcuts')).toBe(true);
  });
});
