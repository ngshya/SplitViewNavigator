/**
 * Service worker: what must work also when the panel is closed. It lets the
 * toolbar icon open the panel, adds the entry in the menu of the links, and
 * keeps in the split the tabs that its pages open.
 */
import { connectLinkMenu } from './browser/link-menu';
import { connectPageTabs } from './browser/page-tabs';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error: unknown): void => {
  console.error('The icon cannot open the panel.', error);
});
connectLinkMenu();
connectPageTabs();
