/**
 * The settings of the panel, behind the gear.
 */
import { readOldTab, saveOldTab } from '../browser/old-tab-store';
import { parseOldTab } from '../core/old-tab';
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
  async function show(): Promise<void> {
    oldTab.value = await readOldTab();
  }
  oldTab.addEventListener('change', (): void => {
    saveOldTab(parseOldTab(oldTab.value)).catch(report);
  });
  // Read again at each opening: the panel of another window may have changed it.
  settings.addEventListener('beforetoggle', (): void => {
    show().catch(report);
  });
  show().catch(report);
}
