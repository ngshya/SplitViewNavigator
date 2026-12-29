import { describe, expect, it } from 'vitest';
import { isOpenedByPage, type NewTab } from '../src/core/page-tab';

/** What Chromium 159 says of a tab opened by a link with its own new tab. */
const byPage: NewTab = { active: true, openerTabId: 1, url: '' };

describe('new tab', () => {
  it('comes from a page', () => {
    expect(isOpenedByPage(byPage)).toBe(true);
  });

  it.each<[string, Partial<NewTab>]>([
    ['Ctrl+T', { pendingUrl: 'chrome://newtab/' }],
    ['a middle click', { active: false, pendingUrl: 'https://x.example/' }],
    ['a duplicated tab', { url: 'https://x.example/', pendingUrl: 'https://x.example/' }],
    ['another app', { openerTabId: undefined }],
  ])('does not come from a page: %s', (_what, difference) => {
    expect(isOpenedByPage({ ...byPage, ...difference })).toBe(false);
  });
});
