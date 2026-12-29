/**
 * Service worker. Its only job is to let the toolbar icon open the panel.
 */
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error: unknown): void => {
  console.error('The icon cannot open the panel.', error);
});
