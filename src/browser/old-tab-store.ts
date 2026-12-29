/**
 * Remembers what to do with a replaced tab.
 */
import { parseOldTab, type OldTab } from '../core/old-tab';
import { read, save } from './store';

const KEY: string = 'oldTab';

/** Reads the choice of the user. */
export async function readOldTab(): Promise<OldTab> {
  return parseOldTab(await read(KEY));
}

/** Saves the choice of the user. */
export async function saveOldTab(choice: OldTab): Promise<void> {
  await save(KEY, choice);
}
