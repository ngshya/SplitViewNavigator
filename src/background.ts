/**
 * Service worker: lets the toolbar icon open the panel, and adds the entry in
 * the menu of the links, which works also when the panel is closed.
 */
import { connectLinkMenu } from './browser/link-menu';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error: unknown): void => {
  console.error('The icon cannot open the panel.', error);
});
connectLinkMenu();
