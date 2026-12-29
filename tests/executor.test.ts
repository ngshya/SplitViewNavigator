/** Queue, retries and recovery. */
import { describe, expect, it, vi } from 'vitest';
import { createExecutor, type Executor } from '../src/core/executor';
import type { Result, TabInfo } from '../src/core/types';
import { FakeTabs, idOf } from './fake-tabs';

const X: number = idOf('x');

/** No real waiting between two attempts. */
const noWait = { wait: (): Promise<void> => Promise.resolve() };

describe('queue', () => {
  it('runs two quick clicks one after the other', async () => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] x y');
    const executor: Executor = createExecutor(tabs);
    const results: Result[] = await Promise.all([
      executor.run({ type: 'place', tabId: X, side: 'right' }),
      executor.run({ type: 'place', tabId: idOf('y'), side: 'left' }),
    ]);
    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(tabs.toString()).toBe('y*[ x] r l');
  });

  it('shares its turn with the other pages of the extension', async () => {
    const order: string[] = [];
    const executor: Executor = createExecutor(new FakeTabs('a* x'), {
      exclusive: async (task: () => Promise<Result>): Promise<Result> => {
        order.push('enter');
        const result: Result = await task();
        order.push('leave');
        return result;
      },
    });
    await Promise.all([executor.run({ type: 'open', tabId: X }), executor.run({ type: 'open', tabId: X })]);
    expect(order).toEqual(['enter', 'leave', 'enter', 'leave']);
  });

  it('continues after a failed action', async () => {
    const tabs: FakeTabs = new FakeTabs('a* x');
    const executor: Executor = createExecutor(tabs);
    tabs.beforeChange = (): void => {
      throw new Error('no');
    };
    expect((await executor.run({ type: 'open', tabId: X })).ok).toBe(false);
    tabs.beforeChange = (): void => undefined;
    expect((await executor.run({ type: 'open', tabId: X })).ok).toBe(true);
  });

  it('tells when it starts and when it is idle again', async () => {
    const busy: boolean[] = [];
    const executor: Executor = createExecutor(new FakeTabs('a* x'), {
      onBusyChange: (value: boolean): void => {
        busy.push(value);
      },
    });
    await Promise.all([executor.run({ type: 'open', tabId: X }), executor.run({ type: 'open', tabId: idOf('a') })]);
    expect(busy).toEqual([true, false]);
  });
});

describe('locked tabs', () => {
  const locked: string = 'Tabs cannot be edited right now (user may be dragging a tab).';

  it('tries again until the browser accepts', async () => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] x');
    let refusals: number = 3;
    tabs.beforeChange = (): void => {
      if (refusals-- > 0) throw new Error(locked);
    };
    expect(await createExecutor(tabs, noWait).run({ type: 'place', tabId: X, side: 'right' })).toEqual({ ok: true });
    expect(tabs.toString()).toBe('l[ x*] r');
  });

  it('gives up after a while', async () => {
    const tabs: FakeTabs = new FakeTabs('a* x');
    tabs.beforeChange = (): void => {
      throw new Error(locked);
    };
    const wait = vi.fn(noWait.wait);
    const result: Result = await createExecutor(tabs, { wait }).run({ type: 'close', tabId: X });
    expect(result).toEqual({ ok: false, message: 'The browser is busy moving tabs. Try again.' });
    expect(wait.mock.calls.length).toBeLessThan(100);
  });
});

describe('recovery', () => {
  /** Fails once, at the first change that starts with `prefix`. */
  function failOnce(tabs: FakeTabs, prefix: string, also: () => void = (): void => undefined): void {
    let failed: boolean = false;
    tabs.beforeChange = (call: string): void => {
      if (failed || !call.startsWith(prefix)) return;
      failed = true;
      also();
      throw new Error('Refused.');
    };
  }

  it.each<[string, string]>([
    ['l*[ r] c d x', 'move'],
    ['l*[ r] c d x', 'createSplit'],
    ['l*[ r] c d x', 'activate'],
    ['x c d l[ r*]', 'createSplit'],
    ['l*[ r] c x#1 d#1', 'createSplit'],
    ['l#1*[ r#1] c x', 'createSplit'],
    ['x^ c l*[ r]', 'createSplit'],
    ['l^*[ r^] c x', 'createSplit'],
    ['l*[ r] c x[ y]', 'createSplit'],
    ['p[ q] l*[ r] s[ t] x', 'createSplit'],
  ])('puts back %s when %s fails', async (strip, step) => {
    const tabs: FakeTabs = new FakeTabs(strip);
    failOnce(tabs, step);
    const result: Result = await createExecutor(tabs).run({ type: 'place', tabId: X, side: 'right' });
    expect(result).toEqual({ ok: false, message: 'The browser refused the change. The tabs are back as they were.' });
    expect(tabs.toString()).toBe(strip);
  });

  it.each(['createSplit', 'close'])('keeps the link and the old tab when %s fails', async (step) => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] c');
    failOnce(tabs, step);
    const url: string = 'https://x.example/';
    expect((await createExecutor(tabs).run({ type: 'openLink', tabId: idOf('l'), url, closeOld: true })).ok).toBe(false);
    expect((await tabs.query()).map((tab: TabInfo): string => tab.title).sort()).toEqual(['c', 'l', 'r', 'x']);
    expect(tabs.toString()).toMatch(/l\*\[ r\]/);
  });

  it('survives a tab closed in the middle', async () => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] c d x');
    failOnce(tabs, 'createSplit', (): void => {
      tabs.vanish(X);
    });
    const result: Result = await createExecutor(tabs).run({ type: 'place', tabId: X, side: 'right' });
    expect(result.ok).toBe(false);
    expect(tabs.toString()).toBe('l*[ r] c d');
  });

  it('ignores a tab that is already gone', async () => {
    const tabs: FakeTabs = new FakeTabs('a* b');
    expect(await createExecutor(tabs).run({ type: 'place', tabId: X, side: 'left' })).toEqual({ ok: true });
    expect(tabs.calls).toEqual([]);
  });

  it('admits when the tabs could not be put back', async () => {
    const tabs: FakeTabs = new FakeTabs('l*[ r] c x');
    tabs.beforeChange = (call: string): void => {
      if (call.startsWith('createSplit')) throw new Error('Refused.');
    };
    expect(await createExecutor(tabs).run({ type: 'place', tabId: X, side: 'right' })).toEqual({
      ok: false,
      message: 'The browser refused the change, and some tabs may have moved.',
    });
  });
});

describe('browser without the split functions', () => {
  it('refuses the side buttons before touching anything', async () => {
    const tabs: FakeTabs = new FakeTabs('a* x');
    tabs.canSplit = false;
    expect((await createExecutor(tabs).run({ type: 'place', tabId: X, side: 'left' })).ok).toBe(false);
    expect(tabs.calls).toEqual([]);
    expect((await createExecutor(tabs).run({ type: 'open', tabId: X })).ok).toBe(true);
  });
});

describe('new tab on a side', () => {
  it('is closed when it cannot enter the split, and the tabs are put back', async () => {
    const tabs: FakeTabs = new FakeTabs('a l*[ r] c');
    let refused: boolean = false;
    tabs.beforeChange = (call: string): void => {
      if (refused || !call.startsWith('createSplit')) return;
      refused = true;
      throw new Error('no');
    };
    const result: Result = await createExecutor(tabs, noWait).run({ type: 'newTab', side: 'right' });
    expect(result.ok).toBe(false);
    expect(tabs.toString()).toBe('a l*[ r] c');
  });

  it('opens nothing in a browser without the split functions', async () => {
    const tabs: FakeTabs = new FakeTabs('a* b');
    tabs.canSplit = false;
    expect((await createExecutor(tabs).run({ type: 'newTab', side: 'left' })).ok).toBe(false);
    expect(tabs.toString()).toBe('a* b');
  });
});
