/** Builds the extension into `dist`, ready to be loaded in the browser. */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { ROOT, readVersion } from './project.ts';

const dist: string = `${ROOT}dist`;

// Start clean, so that a deleted file does not survive in the package.
rmSync(dist, { recursive: true, force: true });
await build({
  entryPoints: { background: `${ROOT}src/background.ts`, panel: `${ROOT}src/panel/panel.ts` },
  outdir: dist,
  bundle: true,
  format: 'esm',
  target: 'chrome155',
});
cpSync(`${ROOT}public`, dist, { recursive: true });
for (const file of ['LICENSE', 'LICENSING.md']) cpSync(`${ROOT}${file}`, `${dist}/${file}`);
for (const file of ['panel.html', 'panel.css']) cpSync(`${ROOT}src/panel/${file}`, `${dist}/${file}`);

const manifest: object = JSON.parse(readFileSync(`${dist}/manifest.json`, 'utf8')) as object;
writeFileSync(`${dist}/manifest.json`, `${JSON.stringify({ ...manifest, version: readVersion() }, null, 2)}\n`);
console.log('Built in dist.');
