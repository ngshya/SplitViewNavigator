import { describe, expect, it } from 'vitest';
import { createExecutor } from '../src/core/executor';
import { freeSideOf, lockedTab, parseLocks, placeNewTab, withLock } from '../src/core/lock';
import { rowsOf, type Row } from '../src/core/rows';
import type { Action, Side, Snapshot, TabInfo } from '../src/core/types';
import { FakeTabs, idOf } from './fake-tabs';

/** Runs an action on a strip where a tab is locked in its pane. */
async function after(strip: string, locked: string, action: Action): Promise<string> {
  const tabs: FakeTabs = new FakeTabs(strip);
  const lockedId = (): Promise<number> => Promise.resolve(idOf(locked));
  expect(await createExecutor(tabs, { lockedId }).run(action)).toEqual({ ok: true });
  return tabs.toString();
}

const open = (name: string): Action => ({ type: 'open', tabId: idOf(name) });
const place = (name: string, side: Side): Action => ({ type: 'place', tabId: idOf(name), side });
const link = (name: string, closeOld: boolean = false): Action => ({ type: 'openLink', tabId: idOf(name), url: 'https://x.example/', closeOld });

describe('actions with a locked tab', () => {
  it.each<[string, string, string, Action, string]>([
    ['a click opens a tab in the free pane', 'l*[ r] c', 'l', open('c'), 'l[ c*] r'],
    ['also when the free pane is on the left', 'l*[ r] c', 'r', open('c'), 'c*[ r] l'],
    ['also when the free pane has the focus', 'l[ r*] c', 'l', open('c'), 'l[ c*] r'],
    ['a click on the split only moves the focus', 'l*[ r] c', 'l', open('r'), 'l[ r*] c'],
    ['a click on another split shows it', 'l*[ r] p[ q]', 'l', open('p'), 'l[ r] p*[ q]'],
    ['a click is as usual when the split is out of view', 'l[ r] c* d', 'l', open('d'), 'l[ r] c d*'],
    ['a new tab opens in the free pane', 'l*[ r] c', 'l', { type: 'newTab', side: null }, 'l[ n*] r c'],
    ['a new tab never takes the locked pane', 'l*[ r] c', 'l', { type: 'newTab', side: 'left' }, 'l[ n*] r c'],
    ['a tab never takes the locked pane', 'l*[ r] c', 'l', place('c', 'left'), 'l[ c*] r'],
    ['the two tabs can still swap', 'l*[ r] c', 'l', place('l', 'right'), 'r[ l*] c'],
    ['a link of the locked page opens in the free pane', 'l*[ r] c', 'l', link('l'), 'l[ x*] r c'],
    ['a link of the free page opens in the free pane', 'l[ r*] c', 'l', link('r'), 'l[ x*] r c'],
    ['the page with the link is never closed', 'l[ r*] c', 'l', link('r', true), 'l[ x*] r c'],
    ['the setting still closes the page that is replaced', 'l*[ r] c', 'l', link('l', true), 'l[ x*] c'],
    ['a double click still leaves the split', 'l*[ r] c', 'l', { type: 'isolate', tabId: idOf('r') }, 'l r* c'],
  ])('%s', async (_, strip, locked, action, expected) => {
    expect(await after(strip, locked, action)).toBe(expected);
  });

  it('are as usual when the locked tab is alone or gone', async () => {
    expect(await after('l* r c', 'l', open('c'))).toBe('l r c*');
    expect(await after('l*[ r] c', 'z', open('c'))).toBe('l[ r] c*');
  });
});

describe('locked tab', () => {
  it('counts only while it is in a split', async () => {
    expect(lockedTab(await new FakeTabs('l*[ r]').query(), idOf('l'))?.title).toBe('l');
    expect(lockedTab(await new FakeTabs('l* r').query(), idOf('l'))).toBeUndefined();
    expect(lockedTab(await new FakeTabs('l*[ r]').query(), null)).toBeUndefined();
  });

  it('leaves free the other side', async () => {
    const tabs: Snapshot = await new FakeTabs('l*[ r]').query();
    expect(freeSideOf(tabs, idOf('l'))).toBe('right');
    expect(freeSideOf(tabs, idOf('r'))).toBe('left');
    expect(freeSideOf(tabs, null)).toBeNull();
  });
});

describe('tab opened outside the list', () => {
  /** `x` is the new tab. The others were seen in the order of `seen`, the last one just before. */
  async function where(strip: string, opener: string | null, seen: string = 'crl'): Promise<Action | null> {
    const tabs: TabInfo[] = (await new FakeTabs(strip).query()).map((t: TabInfo): TabInfo => ({ ...t, lastAccessed: t.title === 'x' ? 99 : seen.indexOf(t.title) }));
    return placeNewTab(tabs, idOf('l'), idOf('x'), opener === null ? undefined : idOf(opener));
  }
  const inFree: Action = { type: 'place', tabId: idOf('x'), side: 'right', besideId: idOf('l') };

  it('enters the free pane when the split was in view', async () => {
    expect(await where('l[ r] c x*', 'l')).toEqual(inFree);
    expect(await where('l[ r] c x*', 'r')).toEqual(inFree);
    // Another app may not say from which tab.
    expect(await where('l[ r] c x*', null)).toEqual(inFree);
  });

  it('stays in the full window when another tab was in view', async () => {
    expect(await where('l[ r] c x*', 'c')).toBeNull();
    expect(await where('l[ r] c x*', null, 'lrc')).toBeNull();
  });

  it('stays where it is without a lock, pinned, or already in a split', async () => {
    expect(await where('l r c x*', 'l')).toBeNull();
    expect(await where('x^* l[ r] c', 'l')).toBeNull();
    expect(await where('l[ r] c x*[ y]', 'l')).toBeNull();
  });
});

describe('rows with a locked tab', () => {
  it('mark the tab, and block its side for the tabs outside the split', async () => {
    const tabs: Snapshot = await new FakeTabs('l*[ r] c').query();
    const [l, r, c]: Row[] = rowsOf(tabs, '', idOf('l'));
    expect([l?.locked, r?.locked, c?.locked]).toEqual([true, false, false]);
    expect([l?.blocked, r?.blocked, c?.blocked]).toEqual([null, null, 'left']);
  });

  it('block nothing when the split is out of view', async () => {
    const rows: Row[] = rowsOf(await new FakeTabs('l[ r] c* d').query(), '', idOf('l'));
    expect(rows.map((row: Row): Side | null => row.blocked)).toEqual([null, null, null, null]);
    expect(rows[0]?.locked).toBe(true);
  });
});

describe('saved locks', () => {
  it('keep one tab for each window', () => {
    const one = withLock([], 1, 10);
    expect(withLock(one, 1, 11)).toEqual([{ windowId: 1, tabId: 11 }]);
    expect(withLock(one, 2, 20)).toEqual([{ windowId: 1, tabId: 10 }, { windowId: 2, tabId: 20 }]);
    expect(withLock(one, 1, null)).toEqual([]);
  });

  it('skip what cannot be read', () => {
    expect(parseLocks(undefined)).toEqual([]);
    expect(parseLocks([null, { windowId: 'a' }, { windowId: 1, tabId: 2 }])).toEqual([{ windowId: 1, tabId: 2 }]);
  });
});
