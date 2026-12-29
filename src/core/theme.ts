/** The colours of the panel that the user can choose. */
export const THEMES = ['auto', 'light', 'dark', 'black'] as const;

/** `auto` follows the browser. `black` is a dark theme for OLED screens. */
export type Theme = (typeof THEMES)[number];

/**
 * Reads a saved theme.
 *
 * @param saved - What was saved, or `null`. It can come from another version.
 * @returns The theme, or `auto` when the value is not known.
 */
export function parseTheme(saved: string | null): Theme {
  return THEMES.find((theme: Theme): boolean => theme === saved) ?? 'auto';
}
