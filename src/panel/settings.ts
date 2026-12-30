/**
 * The settings of the panel, behind the gear.
 */
import { readSide, readWidth, saveSide, saveWidth } from '../browser/list-options-store';
import { readOldTab, saveOldTab } from '../browser/old-tab-store';
import { readShortcut } from '../browser/shortcut';
import { parseSide, parseWidth, type ListSide } from '../core/list-options';
import { parseOldTab } from '../core/old-tab';
import { get } from './dom';
import { connectTheme } from './theme';

/** What the settings tell to the rest of the panel. */
export interface SettingsEvents {
  /** Called when a setting cannot be read or saved. */
  readonly report: (error: unknown) => void;
  /** Called when the user moves the list to the other side of the browser. */
  readonly onSideChange: (side: ListSide) => void;
  /** Called when the user wants to change the keys of the shortcut. */
  readonly onShortcut: () => void;
}

/**
 * Connects the settings to what was saved.
 *
 * @param settings - The box that opens from the gear.
 */
export function connectSettings(settings: HTMLElement, { report, onSideChange, onShortcut }: SettingsEvents): void {
  connectTheme(get(settings, '#theme', HTMLSelectElement));

  /** Shows what was saved in a field, and saves what the user chooses. */
  function connect(
    field: HTMLInputElement | HTMLSelectElement,
    readSaved: () => Promise<string | number>,
    change: () => Promise<void>,
  ): void {
    let changes: number = 0;
    async function show(): Promise<void> {
      const changesBefore: number = changes;
      const saved: string = String(await readSaved());
      // The user may have chosen during the reading, and that choice wins.
      if (changes === changesBefore) field.value = saved;
    }
    // Not `change`, which for a number comes only at the end of the writing.
    field.addEventListener('input', (): void => {
      changes++;
    });
    field.addEventListener('change', (): void => {
      change().catch(report);
    });
    // Read again at each opening: the panel of another window may have changed it.
    settings.addEventListener('beforetoggle', (): void => {
      show().catch(report);
    });
    show().catch(report);
  }

  const oldTab: HTMLSelectElement = get(settings, '#old-tab', HTMLSelectElement);
  connect(oldTab, readOldTab, (): Promise<void> => saveOldTab(parseOldTab(oldTab.value)));

  const side: HTMLSelectElement = get(settings, '#list-side', HTMLSelectElement);
  connect(side, readSide, (): Promise<void> => {
    onSideChange(parseSide(side.value));
    return saveSide(parseSide(side.value));
  });

  const width: HTMLInputElement = get(settings, '#list-width', HTMLInputElement);
  connect(width, readWidth, (): Promise<void> => {
    const chosen: number = parseWidth(width.value);
    // Show the value that is really used, when the written one is out of the limits.
    width.value = String(chosen);
    return saveWidth(chosen);
  });

  const shortcut: HTMLButtonElement = get(settings, '#shortcut', HTMLButtonElement);
  async function showShortcut(): Promise<void> {
    const keys: string = await readShortcut();
    shortcut.textContent = keys === '' ? 'Not set' : keys;
  }
  shortcut.addEventListener('click', onShortcut);
  settings.addEventListener('beforetoggle', (): void => {
    showShortcut().catch(report);
  });
  showShortcut().catch(report);
}
