import { describe, expect, it } from 'vitest';
import { rowsOf, type Row } from '../src/core/rows';
import type { Snapshot } from '../src/core/types';
import { FakeTabs } from './fake-tabs';

/** Draws the rows of a strip and indexes them by the name of the tab. */
async function rows(strip: string, search: string = ''): Promise<Record<string, Row>> {
  const tabs: Snapshot = await new FakeTabs(strip).query();
  return Object.fromEntries(rowsOf(tabs, search).map((row: Row): [string, Row] => [row.title, row]));
}

describe('rows', () => {
  it('shows the two sides of a split and which tabs are in view', async () => {
    const { l, r, c, x } = await rows('l[ r*] c x');
    expect([l?.half, r?.half, c?.half]).toEqual(['left', 'right', null]);
    expect([l?.inView, r?.inView, c?.inView, x?.inView]).toEqual([true, true, false, false]);
    expect([l?.active, r?.active]).toEqual([false, true]);
  });

  it('disables the side buttons only on the active tab without a split', async () => {
    const alone: Record<string, Row> = await rows('a* b');
    expect([alone['a']?.canPlace, alone['b']?.canPlace]).toEqual([false, true]);
    expect((await rows('a*[ b]'))['a']?.canPlace).toBe(true);
  });

  it('searches title and address, ignoring case and outer spaces', async () => {
    const found = async (search: string): Promise<string[]> =>
      Object.values(await rows('a* b c', search))
        .filter((row: Row): boolean => row.matches)
        .map((row: Row): string => row.title);
    expect(await found('')).toEqual(['a', 'b', 'c']);
    expect(await found('  B.EXAMPLE ')).toEqual(['b']);
    expect(await found('nothing')).toEqual([]);
  });

  it('asks the sites nothing for the icons of incognito tabs', async () => {
    const [tab] = await new FakeTabs('a*').query();
    if (tab === undefined) throw new Error('No tab.');
    const icon = (favIconUrl: string): string | null | undefined =>
      rowsOf([{ ...tab, incognito: true, favIconUrl }], '')[0]?.icon;
    expect(icon('https://a.example/i.png')).toBeNull();
    // This one is already here, so nothing is asked.
    expect(icon('data:image/png;base64,AA')).toBe('data:image/png;base64,AA');
  });

  it('accepts only icons that a page can load', async () => {
    const [tab] = await new FakeTabs('a*').query();
    if (tab === undefined) throw new Error('No tab.');
    const icon = (favIconUrl: string | null): string | null | undefined => rowsOf([{ ...tab, favIconUrl }], '')[0]?.icon;
    expect(icon('https://a.example/i.png')).toBe('https://a.example/i.png');
    expect(icon('data:image/png;base64,AA')).toBe('data:image/png;base64,AA');
    expect(icon('chrome://theme/icon')).toBeNull();
    expect(icon(null)).toBeNull();
  });

  it('tells which tabs play a sound and which are muted', async () => {
    const [tab] = await new FakeTabs('a*').query();
    if (tab === undefined) throw new Error('No tab.');
    const sound = (audible: boolean, muted: boolean): string | null | undefined => rowsOf([{ ...tab, audible, muted }], '')[0]?.sound;
    expect(sound(false, false)).toBeNull();
    expect(sound(true, false)).toBe('playing');
    // A muted tab keeps its button also in silence, or it could not be undone.
    expect(sound(true, true)).toBe('muted');
    expect(sound(false, true)).toBe('muted');
  });

  it('shows the address when there is no title', async () => {
    const [tab] = await new FakeTabs('a*').query();
    if (tab === undefined) throw new Error('No tab.');
    expect(rowsOf([{ ...tab, title: '' }], '')[0]?.title).toBe('https://a.example/');
  });
});
