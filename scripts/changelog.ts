/**
 * Finds the notes of a version in the changelog.
 *
 * @param changelog - The whole file, with one `## version` title per version.
 * @param version - The version, for example `0.1.0`.
 * @returns The text of the section, or `null` when it is missing or empty.
 */
export function notesOf(changelog: string, version: string): string | null {
  const lines: string[] = changelog.split('\n');
  const start: number = lines.findIndex((line: string): boolean => line.trim() === `## ${version}`);
  if (start === -1) return null;
  const rest: string[] = lines.slice(start + 1);
  const end: number = rest.findIndex((line: string): boolean => line.startsWith('## '));
  const notes: string = rest.slice(0, end === -1 ? rest.length : end).join('\n').trim();
  return notes === '' ? null : notes;
}
