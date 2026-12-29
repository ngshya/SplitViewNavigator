import { describe, expect, it } from 'vitest';
import { notesOf } from '../scripts/changelog.ts';

const changelog: string = '# Changelog\n\n## Unreleased\n\n- Later.\n\n## 0.2.0\n\n- Two.\n- More.\n\n## 0.1.0\n\n- One.\n';

describe('release notes', () => {
  it('takes the section of the version', () => {
    expect(notesOf(changelog, '0.2.0')).toBe('- Two.\n- More.');
    expect(notesOf(changelog, '0.1.0')).toBe('- One.');
  });

  it('finds nothing for a version without notes', () => {
    expect(notesOf(changelog, '0.3.0')).toBeNull();
    expect(notesOf(changelog, '0.1')).toBeNull();
    expect(notesOf('## 1.0.0\n\n## 0.9.0\n- x', '1.0.0')).toBeNull();
  });
});
