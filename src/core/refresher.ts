/**
 * Decides when the list is drawn again. One action causes many events, and
 * drawing the steps in between would make the list flicker.
 */
export interface Refresher {
  /** Asks for a refresh soon. Close requests become one. */
  request(): void;
  /** While held, requests wait. */
  hold(held: boolean): void;
}

/**
 * Creates a refresher.
 *
 * @param refresh - Draws the list.
 * @param delay - How long to collect requests, in milliseconds.
 */
export function createRefresher(refresh: () => void, delay: number): Refresher {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held: boolean = false;
  let missed: boolean = false;

  function request(): void {
    if (held) {
      missed = true;
      return;
    }
    // The first request sets the time: later ones must not put it off for ever.
    timer ??= setTimeout((): void => {
      timer = undefined;
      refresh();
    }, delay);
  }

  return {
    request,
    hold(value: boolean): void {
      held = value;
      if (held && timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        missed = true;
      }
      if (!held && missed) {
        missed = false;
        request();
      }
    },
  };
}
