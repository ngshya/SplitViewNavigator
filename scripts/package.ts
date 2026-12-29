/** Packs `dist` into the zip of the release. Needs the `zip` program. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { ROOT, readVersion } from './project.ts';

const file: string = `${ROOT}release/SplitViewNavigator-${readVersion()}.zip`;
rmSync(`${ROOT}release`, { recursive: true, force: true });
mkdirSync(`${ROOT}release`);
execFileSync('zip', ['-q', '-r', '-X', file, '.'], { cwd: `${ROOT}dist`, stdio: 'inherit' });
console.log(`Packed ${file}`);
