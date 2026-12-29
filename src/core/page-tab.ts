/** The facts that tell who opened a tab, read when it is created. */
export interface NewTab {
  readonly active: boolean;
  readonly openerTabId?: number | undefined;
  readonly url?: string | undefined;
  readonly pendingUrl?: string | undefined;
}

/**
 * Tells whether a page opened this tab to show it at once, with a link that
 * asks for a new tab or with a script.
 *
 * Only then the browser knows no address yet. It knows one for the tabs that
 * the user opens on purpose, with Ctrl+T, a middle click or a copy of a tab,
 * and those must stay where the user expects them.
 */
export function isOpenedByPage(tab: NewTab): boolean {
  return tab.active && tab.openerTabId !== undefined && (tab.url ?? '') === '' && (tab.pendingUrl ?? '') === '';
}
