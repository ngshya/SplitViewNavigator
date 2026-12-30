/**
 * The keys of the shortcut. Only the browser can change them, in a page of its own.
 */

/** Works in Chrome and in Brave, which shows it with its own name. */
const PAGE: string = 'chrome://extensions/shortcuts';

/** The keys of the shortcut as the system writes them, or an empty text when there are none. */
export async function readShortcut(): Promise<string> {
  return (await chrome.commands.getAll()).find((c: chrome.commands.Command): boolean => c.name === 'reach-list')?.shortcut ?? '';
}

/**
 * Opens the page where the user chooses the keys.
 *
 * @param windowId - The browser window, or `null` for the current one.
 */
export async function openShortcutPage(windowId: number | null): Promise<void> {
  await chrome.tabs.create({ url: PAGE, ...(windowId === null ? {} : { windowId }) });
  if (windowId !== null) await chrome.windows.update(windowId, { focused: true });
}
