/**
 * The choice of the theme. It is kept in `localStorage`, which needs no
 * permission and answers at once, so the panel never opens in a wrong colour.
 */
import { parseTheme, type Theme } from '../core/theme';

const KEY: string = 'theme';

/**
 * Applies the saved theme and connects the menu that changes it.
 *
 * @param menu - The menu, with one option per theme.
 */
export function connectTheme(menu: HTMLSelectElement): void {
  function show(theme: Theme): void {
    // The colours of each theme are in panel.css.
    document.documentElement.dataset['theme'] = theme;
    menu.value = theme;
  }

  show(parseTheme(localStorage.getItem(KEY)));
  menu.addEventListener('change', (): void => {
    const theme: Theme = parseTheme(menu.value);
    localStorage.setItem(KEY, theme);
    show(theme);
  });
  // Fires in the panels of the other windows.
  window.addEventListener('storage', (event: StorageEvent): void => {
    if (event.key === KEY) show(parseTheme(event.newValue));
  });
}
