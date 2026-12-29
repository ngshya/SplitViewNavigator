/**
 * The settings of the panel, behind the gear.
 */
import { readOldTab, saveOldTab } from '../browser/old-tab-store';
import { parseOldTab, type OldTab } from '../core/old-tab';
import { get } from './dom';
import { connectTheme } from './theme';

/**
 * Connects the settings to what was saved.
 *
 * @param settings - The box that opens from the gear.
 * @param report - Called when a setting cannot be read or saved.
 */
export function connectSettings(settings: HTMLElement, report: (error: unknown) => void): void {
  connectTheme(get(settings, '#theme', HTMLSelectElement));

  const oldTab: HTMLSelectElement = get(settings, '#old-tab', HTMLSelectElement);
  let changes: number = 0;
  async function show(): Promise<void> {
    const changesBefore: number = changes;
    const saved: OldTab = await readOldTab();
    // The user may have chosen during the reading, and that choice wins.
    if (changes === changesBefore) oldTab.value = saved;
  }
  oldTab.addEventListener('change', (): void => {
    changes++;
    saveOldTab(parseOldTab(oldTab.value)).catch(report);
  });
  // Read again at each opening: the panel of another window may have changed it.
  settings.addEventListener('beforetoggle', (): void => {
    show().catch(report);
  });
  show().catch(report);
}
