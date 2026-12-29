import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRefresher, type Refresher } from '../src/core/refresher';

describe('refresher', () => {
  const refresh = vi.fn();
  let refresher: Refresher;

  beforeEach((): void => {
    vi.useFakeTimers();
    refresh.mockClear();
    refresher = createRefresher(refresh, 40);
  });
  afterEach((): void => {
    vi.useRealTimers();
  });

  it('turns many close events into one refresh', () => {
    for (let i: number = 0; i < 5; i++) refresher.request();
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(40);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('is not put off for ever by a steady stream of events', () => {
    for (let i: number = 0; i < 10; i++) {
      refresher.request();
      vi.advanceTimersByTime(20);
    }
    expect(refresh.mock.calls.length).toBeGreaterThanOrEqual(4);
  });

  it('waits for the end of an action, then refreshes once', () => {
    refresher.request();
    refresher.hold(true);
    refresher.request();
    vi.advanceTimersByTime(500);
    expect(refresh).not.toHaveBeenCalled();
    refresher.hold(false);
    vi.advanceTimersByTime(40);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
