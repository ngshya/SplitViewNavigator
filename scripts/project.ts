import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Folder of the repository, wherever a script is started from. */
export const ROOT: string = fileURLToPath(new URL('..', import.meta.url));

/** The version in package.json: the only place where it is written. */
export function readVersion(): string {
  const file: unknown = JSON.parse(readFileSync(`${ROOT}package.json`, 'utf8'));
  if (typeof file !== 'object' || file === null || !('version' in file) || typeof file.version !== 'string') {
    throw new Error('package.json has no version.');
  }
  return file.version;
}
