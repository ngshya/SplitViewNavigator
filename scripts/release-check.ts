/**
 * Tells whether this version can be released: it must be new and have notes.
 * With `--notes` it prints only the notes, for the release page.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { notesOf } from './changelog.ts';
import { ROOT, readVersion } from './project.ts';

const version: string = readVersion();
const notes: string | null = notesOf(readFileSync(`${ROOT}CHANGELOG.md`, 'utf8'), version);
const problems: string[] = [];

if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`"${version}" is not a version like 1.2.3.`);
if (notes === null) problems.push(`CHANGELOG.md has no notes under "## ${version}".`);
const tag: string = execFileSync('git', ['ls-remote', '--tags', 'origin', `refs/tags/v${version}`], {
  cwd: ROOT,
  encoding: 'utf8',
});
if (tag !== '') problems.push(`Version ${version} is already released. Raise it in package.json.`);

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log(process.argv.includes('--notes') ? notes : `Version ${version} is ready to be released.`);
}
