/**
 * Reads and moves the windows of the browser.
 */
import type { Bounds } from '../core/dock';

/** Long enough for the animation that leaves the full screen, in milliseconds. */
const STATE_TIME: number = 3000;

export type WindowState = `${chrome.windows.WindowState}`;

export interface WindowInfo {
  readonly bounds: Bounds;
  readonly state: WindowState;
}

/** Reads a window. `null` when it is closed. */
export async function readWindow(windowId: number): Promise<WindowInfo | null> {
  let found: chrome.windows.Window;
  try {
    found = await chrome.windows.get(windowId);
  } catch {
    return null;
  }
  const { left = 0, top = 0, width = 0, height = 0, state = 'normal' } = found;
  return { bounds: { left, top, width, height }, state };
}

/** Moves a window. One that fills the screen must first become a normal one. */
export async function placeWindow(windowId: number, bounds: Bounds): Promise<void> {
  await makeNormal(windowId);
  await chrome.windows.update(windowId, { ...bounds });
}

/** Makes a window normal and waits for it: the bounds given before are lost. */
export async function makeNormal(windowId: number): Promise<void> {
  if ((await readWindow(windowId))?.state === 'normal') return;
  await chrome.windows.update(windowId, { state: 'normal' });
  const end: number = Date.now() + STATE_TIME;
  while (Date.now() < end && (await readWindow(windowId))?.state !== 'normal') {
    await new Promise<void>((done: () => void): void => {
      setTimeout(done, 50);
    });
  }
}

/**
 * Opens an incognito window with a new tab. The tabs of such a window never
 * enter a normal one, so there is no side to choose.
 *
 * @throws Error when the browser does not allow it, for example at work.
 */
export async function openIncognito(): Promise<void> {
  await chrome.windows.create({ incognito: true });
}
