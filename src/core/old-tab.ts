/** What happens to the tab whose place is taken by a link. */
export const OLD_TAB_CHOICES = ['keep', 'close'] as const;

/** `keep` leaves it open outside the split, `close` closes it. */
export type OldTab = (typeof OLD_TAB_CHOICES)[number];

/**
 * Reads a saved choice.
 *
 * @param saved - What was saved, of any kind: it can come from another version.
 * @returns The choice, or `keep`, which loses nothing, when it is not known.
 */
export function parseOldTab(saved: unknown): OldTab {
  return OLD_TAB_CHOICES.find((choice: OldTab): boolean => choice === saved) ?? 'keep';
}
