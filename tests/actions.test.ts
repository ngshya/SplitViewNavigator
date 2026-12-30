/**
 * What each action does to the tab strip: planner and executor together,
 * because a plan is right only if the strip ends up right.
 */
import { describe, expect, it } from 'vitest';
import { createExecutor } from '../src/core/executor';
import type { Action, Result, Side } from '../src/core/types';
import { FakeTabs, idOf } from './fake-tabs';

/** Runs one action on a strip and returns the strip that results. */
async function after(strip: string, action: Action): Promise<string> {
  const tabs: FakeTabs = new FakeTabs(strip);
  const result: Result = await createExecutor(tabs).run(action);
  expect(result).toEqual({ ok: true });
  return tabs.toString();
}

function place(name: string, side: Side): Action {
  return { type: 'place', tabId: idOf(name), side };
}

function reorder(name: string, before: string | null): Action {
  return { type: 'reorder', tabId: idOf(name), beforeId: before === null ? null : idOf(before) };
}

describe('side buttons, no split in view (case A)', () => {
  it.each<[string, Side, string, string]>([
    ['after the active tab', 'right', 'a* b c x', 'a[ x*] b c'],
    ['after the active tab', 'left', 'a* b c x', 'x*[ a] b c'],
    ['before the active tab', 'right', 'x b c a*', 'b c a[ x*]'],
    ['before the active tab', 'left', 'x b c a*', 'b c x*[ a]'],
    ['right after the active tab', 'right', 'a* x', 'a[ x*]'],
    ['right after the active tab', 'left', 'a* x', 'x*[ a]'],
    ['right before the active tab', 'right', 'x a*', 'a[ x*]'],
    ['right before the active tab', 'left', 'x a*', 'x*[ a]'],
  ])('tab %s, %s', async (_where, side, strip, expected) => {
    expect(await after(strip, place('x', side))).toBe(expected);
  });

  it('takes the group of the active tab', async () => {
    expect(await after('a#1* b#1 c x', place('x', 'right'))).toBe('a#1[ x#1*] b#1 c');
    expect(await after('a* b x#1 c#1', place('x', 'left'))).toBe('x*[ a] b c#1');
  });

  it('takes the pinned state of the active tab', async () => {
    expect(await after('a^* b^ x', place('x', 'right'))).toBe('a^[ x^*] b^');
    expect(await after('x^ b a*', place('x', 'right'))).toBe('b a[ x*]');
    expect(await after('x^ a#1* b#1', place('x', 'right'))).toBe('a#1[ x#1*] b#1');
  });
});

describe('side buttons, split in view (case B)', () => {
  it.each<[string, Side, string, string]>([
    ['after the split', 'right', 'l*[ r] c d x', 'l[ x*] c d r'],
    ['after the split', 'left', 'l*[ r] c d x', 'x*[ r] c d l'],
    ['before the split', 'right', 'x c d l[ r*]', 'r c d l[ x*]'],
    ['before the split', 'left', 'x c d l[ r*]', 'l c d x*[ r]'],
    ['right after the split', 'right', 'l*[ r] x', 'l[ x*] r'],
    ['right after the split', 'left', 'l*[ r] x', 'x*[ r] l'],
    ['right before the split', 'right', 'x l*[ r]', 'r l[ x*]'],
    ['right before the split', 'left', 'x l*[ r]', 'l x*[ r]'],
  ])('tab %s, %s: swaps the places', async (_where, side, strip, expected) => {
    expect(await after(strip, place('x', side))).toBe(expected);
  });

  it('swaps the places inside one group', async () => {
    expect(await after('l#1*[ r#1] c#1 x#1', place('x', 'right'))).toBe('l#1[ x#1*] c#1 r#1');
  });

  it('with different groups leaves the other tab next to the split', async () => {
    expect(await after('l*[ r] c d x#1', place('x', 'right'))).toBe('l[ x*] r c d');
    expect(await after('l*[ r] c d x#1', place('x', 'left'))).toBe('l x*[ r] c d');
    expect(await after('l#1*[ r#1] c x', place('x', 'right'))).toBe('l#1[ x#1*] r#1 c');
    expect(await after('l#1*[ r#1] c x', place('x', 'left'))).toBe('l#1 x#1*[ r#1] c');
  });

  it('with different pinned states leaves the other tab next to the split', async () => {
    expect(await after('l^*[ r^] c x', place('x', 'right'))).toBe('l^[ x^*] r^ c');
    expect(await after('x^ c l*[ r]', place('x', 'left'))).toBe('c l x*[ r]');
  });
});

describe('side buttons, special tabs', () => {
  it('does nothing for the side where the tab already is (case C)', async () => {
    expect(await after('a l*[ r]', place('r', 'right'))).toBe('a l*[ r]');
  });

  it('swaps the sides for the opposite button (case C)', async () => {
    expect(await after('a l*[ r] b', place('r', 'left'))).toBe('a r*[ l] b');
    expect(await after('a l*[ r] b', place('l', 'right'))).toBe('a r[ l*] b');
  });

  it('does nothing for the active tab without a split (case D)', async () => {
    expect(await after('a* b', place('a', 'right'))).toBe('a* b');
  });

  it('dissolves the hidden split of the tab first (case E)', async () => {
    expect(await after('a* b x[ y]', place('x', 'right'))).toBe('a[ x*] b y');
    expect(await after('l*[ r] x[ y]', place('x', 'right'))).toBe('l[ x*] r y');
    expect(await after('l*[ r] y[ x]', place('x', 'left'))).toBe('x*[ r] y l');
  });

  it('leaves alone the other splits', async () => {
    expect(await after('p[ q] l*[ r] s[ t] x', place('x', 'right'))).toBe('p[ q] l[ x*] s[ t] r');
    expect(await after('x p[ q] l*[ r]', place('x', 'right'))).toBe('r p[ q] l[ x*]');
  });
});

describe('row click and double click', () => {
  it('opens a normal tab and keeps the splits', async () => {
    expect(await after('a*[ b] c', { type: 'open', tabId: idOf('c') })).toBe('a[ b] c*');
    expect(await after('a* c', { type: 'isolate', tabId: idOf('c') })).toBe('a c*');
  });

  it('brings a hidden split back into view', async () => {
    expect(await after('a[ b] c*', { type: 'open', tabId: idOf('b') })).toBe('a[ b*] c');
  });

  it('moves only the focus in the visible split', async () => {
    expect(await after('a*[ b] c', { type: 'open', tabId: idOf('b') })).toBe('a[ b*] c');
  });

  it('dissolves the split on a double click, visible or not', async () => {
    expect(await after('a*[ b] c', { type: 'isolate', tabId: idOf('b') })).toBe('a b* c');
    expect(await after('a[ b] c*', { type: 'isolate', tabId: idOf('a') })).toBe('a* b c');
  });
});

describe('reorder', () => {
  it('moves a tab forward, backward and to the end', async () => {
    expect(await after('a* b c d', reorder('a', 'd'))).toBe('b c a* d');
    expect(await after('a* b c d', reorder('d', 'b'))).toBe('a* d b c');
    expect(await after('a* b c d', reorder('b', null))).toBe('a* c d b');
  });

  it('moves a whole pair, from either of its tabs', async () => {
    expect(await after('a*[ b] c d', reorder('a', null))).toBe('c d a*[ b]');
    expect(await after('a*[ b] c d', reorder('b', 'd'))).toBe('c a*[ b] d');
    expect(await after('c d a[ b*]', reorder('b', 'c'))).toBe('a[ b*] c d');
  });

  it('never enters another pair', async () => {
    expect(await after('a* b c[ d]', reorder('a', 'd'))).toBe('b a* c[ d]');
  });

  it('keeps pinned tabs first', async () => {
    expect(await after('a^* b^ c d', reorder('d', 'a'))).toBe('a^* b^ d c');
    expect(await after('a^* b^ c d', reorder('a', null))).toBe('b^ a^* c d');
  });

  it('keeps a pair together when it enters a group', async () => {
    expect(await after('a*[ b] c#1 d#1', reorder('a', 'd'))).toBe('c#1 a#1*[ b#1] d#1');
  });

  it('does nothing when the place is the same', async () => {
    const tabs: FakeTabs = new FakeTabs('a* b[ c] d');
    for (const before of ['b', 'c', 'd']) await createExecutor(tabs).run(reorder('b', before));
    expect(tabs.calls).toEqual([]);
  });
});

describe('link in the other pane', () => {
  function link(from: string, closeOld: boolean = false): Action {
    return { type: 'openLink', tabId: idOf(from), url: 'https://x.example/', closeOld };
  }

  it('opens on the right when there is no split', async () => {
    expect(await after('a b* c', link('b'))).toBe('a b[ x*] c');
    expect(await after('a* b[ c]', link('a', true))).toBe('a[ x*] b[ c]');
  });

  it('replaces the other tab, which stays right after the split', async () => {
    expect(await after('a l*[ r] c', link('l'))).toBe('a l[ x*] r c');
    expect(await after('a l[ r*] c', link('r'))).toBe('a x*[ r] l c');
  });

  it('starts from the tab of the link, also when it has no focus', async () => {
    expect(await after('l*[ r] c', link('r'))).toBe('x*[ r] l c');
    expect(await after('l[ r] c*', link('l'))).toBe('l[ x*] r c');
  });

  it('closes the other tab when asked', async () => {
    expect(await after('l*[ r] c', link('l', true))).toBe('l[ x*] c');
    expect(await after('l[ r*] c', link('r', true))).toBe('x*[ r] c');
  });

  it('takes the group and the pinned state of the split, and never closes a pinned tab', async () => {
    expect(await after('l#1*[ r#1] c', link('l'))).toBe('l#1[ x#1*] r#1 c');
    expect(await after('l^*[ r^] c', link('l', true))).toBe('l^[ x^*] r^ c');
  });
});

describe('new tab on a side', () => {
  function newTab(side: Side | null): Action {
    return { type: 'newTab', side };
  }

  it('opens beside the active tab when there is no split in view', async () => {
    expect(await after('a b* c', newTab('left'))).toBe('a n*[ b] c');
    expect(await after('a b* c', newTab('right'))).toBe('a b[ n*] c');
    expect(await after('a* l[ r]', newTab('right'))).toBe('a[ n*] l[ r]');
  });

  it('replaces the tab on that side, which stays right after the split', async () => {
    expect(await after('a l*[ r] c', newTab('left'))).toBe('a n*[ r] l c');
    expect(await after('a l*[ r] c', newTab('right'))).toBe('a l[ n*] r c');
    expect(await after('a l[ r*] c', newTab('right'))).toBe('a l[ n*] r c');
  });

  it('takes the group and the pinned state of the split', async () => {
    expect(await after('l#1*[ r#1] c', newTab('right'))).toBe('l#1[ n#1*] r#1 c');
    expect(await after('a^* b', newTab('left'))).toBe('n^*[ a^] b');
  });

  it('opens at the end, in the full window, when no side is asked', async () => {
    expect(await after('a* b c', newTab(null))).toBe('a b c n*');
    expect(await after('l*[ r] c', newTab(null))).toBe('l[ r] c n*');
  });

  describe.each([0, 1, 2, 3])('when something else shows the new tab after %i reads', (reads) => {
    it.each<[string, Action, string]>([
      ['a b* c', newTab('left'), 'a n*[ b] c'],
      ['a b* c', newTab('right'), 'a b[ n*] c'],
      ['a l*[ r] c', newTab('left'), 'a n*[ r] l c'],
      ['a b* c', { type: 'openLink', tabId: idOf('b'), url: 'https://x.example/', closeOld: false }, 'a b[ x*] c'],
    ])('it still enters the split of %s', async (strip, action, expected) => {
      const tabs: FakeTabs = new FakeTabs(strip);
      tabs.showsNewTabsAfter = reads;
      expect(await createExecutor(tabs).run(action)).toEqual({ ok: true });
      expect(tabs.toString()).toBe(expected);
    });
  });
});

describe('new tab opened by a page', () => {
  function replace(target: string): Action {
    return { type: 'replace', tabId: idOf('x'), targetId: idOf(target) };
  }

  it('takes the pane of its page, which stays open after the split', async () => {
    expect(await after('a l[ r] x* c', replace('l'))).toBe('a x*[ r] l c');
    expect(await after('a l[ r] x* c', replace('r'))).toBe('a l[ x*] r c');
  });

  it('takes the group and the pinned state of the split', async () => {
    expect(await after('l#1[ r#1] x* c', replace('r'))).toBe('l#1[ x#1*] r#1 c');
    expect(await after('l^[ r^] x* c', replace('l'))).toBe('l^ x^*[ r^] c');
  });

  it('stays in the full window when its page was not in a split', async () => {
    expect(await after('a x* l[ r]', replace('a'))).toBe('a x* l[ r]');
  });

  it('does nothing when its page is in another window or closed', async () => {
    expect(await after('l[ r] x*', replace('z'))).toBe('l[ r] x*');
  });
});

describe('close', () => {
  it('closes the tab', async () => {
    expect(await after('a* b c', { type: 'close', tabId: idOf('b') })).toBe('a* c');
  });
});

describe('reload and sound', () => {
  it.each<[Action, string]>([
    [{ type: 'reload', tabId: idOf('x') }, 'reload(x)'],
    [{ type: 'mute', tabId: idOf('x'), muted: true }, 'setMuted(x,true)'],
    [{ type: 'mute', tabId: idOf('x'), muted: false }, 'setMuted(x,false)'],
  ])('%o changes nothing else', async (action, call) => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] x#1');
    expect(await createExecutor(tabs).run(action)).toEqual({ ok: true });
    expect(tabs.calls).toEqual([call]);
    expect(tabs.toString()).toBe('l*[ r] x#1');
  });

  it('does nothing on a tab that was closed', async () => {
    const tabs: FakeTabs = new FakeTabs('a*');
    expect(await createExecutor(tabs).run({ type: 'reload', tabId: idOf('x') })).toEqual({ ok: true });
    expect(tabs.calls).toEqual([]);
  });
});
