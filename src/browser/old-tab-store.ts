/**
 * Remembers what to do with a replaced tab. It uses IndexedDB because the
 * service worker cannot read `localStorage`, and `chrome.storage` would need
 * one more permission.
 */
import { parseOldTab, type OldTab } from '../core/old-tab';
import { inTurn } from './turns';

const STORE: string = 'settings';
const KEY: string = 'oldTab';

/** Reads the choice of the user. */
export async function readOldTab(): Promise<OldTab> {
  return parseOldTab(await use('readonly', (store: IDBObjectStore): IDBRequest => store.get(KEY)));
}

/** Saves the choice of the user. */
export async function saveOldTab(choice: OldTab): Promise<void> {
  await use('readwrite', (store: IDBObjectStore): IDBRequest => store.put(choice, KEY));
}

/**
 * Makes one request, after the ones made before it: a link opened right after a
 * change of the setting must find the new value, not the old one.
 */
function use(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
  return inTurn('settings', (): Promise<unknown> => request(mode, ask));
}

/** Opens the database, makes one request and closes it. */
async function request(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const opening: IDBOpenDBRequest = indexedDB.open('settings', 1);
  opening.onupgradeneeded = (): void => {
    opening.result.createObjectStore(STORE);
  };
  const database: IDBDatabase = (await answer(opening)) as IDBDatabase;
  try {
    return await answer(ask(database.transaction(STORE, mode).objectStore(STORE)));
  } finally {
    // It waits for the request above to be stored.
    database.close();
  }
}

function answer(asked: IDBRequest): Promise<unknown> {
  return new Promise((resolve: (value: unknown) => void, reject: (error: Error) => void): void => {
    asked.onsuccess = (): void => {
      resolve(asked.result);
    };
    asked.onerror = (): void => {
      reject(asked.error ?? new Error('The settings cannot be read.'));
    };
  });
}
