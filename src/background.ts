/**
 * Service worker: what must work also when the panel is closed. It lets the
 * toolbar icon open and close the window of the list, adds the entry in the menu
 * of the links, keeps in the split the tabs that its pages open, and ends the locks.
 */
import { connectLinkMenu } from './browser/link-menu';
import { connectListWindow } from './browser/list-window';
import { connectLocks } from './browser/locks';
import { connectPageTabs } from './browser/page-tabs';

// The browser remembers this, and until 0.2.0 the icon opened the side panel.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch((error: unknown): void => {
  console.error('The icon still opens the side panel.', error);
});
connectListWindow();
connectLinkMenu();
connectPageTabs();
connectLocks();
