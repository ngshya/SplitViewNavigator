/**
 * Using the list without the mouse: the arrows move among the tabs, and Enter in
 * the search opens the first one found. On a tab, Enter is already a click.
 */

/**
 * Connects the keys.
 *
 * @param search - The field above the list. The arrow up from the first tab goes back to it.
 * @param list - The element that holds the rows.
 */
export function enableKeyboard(search: HTMLInputElement, list: HTMLUListElement): void {
  /** The buttons that open the tabs now shown, in order. */
  function shown(): HTMLButtonElement[] {
    return [...list.querySelectorAll<HTMLButtonElement>('.row:not([hidden]) .open')];
  }

  search.addEventListener('keydown', (event: KeyboardEvent): void => {
    // Enter also ends the writing of a word in some languages.
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      shown()[0]?.focus();
    } else if (event.key === 'Enter' && search.value.trim() !== '') {
      event.preventDefault();
      shown()[0]?.click();
    }
  });

  list.addEventListener('keydown', (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const row: Element | null = event.target instanceof Element ? event.target.closest('.row') : null;
    const buttons: HTMLButtonElement[] = shown();
    const place: number = buttons.findIndex((button: HTMLButtonElement): boolean => button.closest('.row') === row);
    if (place === -1) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') buttons[place + 1]?.focus();
    else (buttons[place - 1] ?? search).focus();
  });
}
