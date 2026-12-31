import type { TabsApi } from '../src/core/tabs-api';
import { NONE, type TabInfo } from '../src/core/types';

type Mutable = { -readonly [K in keyof TabInfo]: TabInfo[K] };

/** A change the fake was asked for, as `method(arguments)`. */
type Call = string;

/**
 * An imitation of the tab strip of one window.
 *
 * It copies what Chromium 159 was seen to do, including the surprises:
 * - moving a tab of a split, or a tab between the two, dissolves the split;
 * - a tab moved away from its group leaves it, one moved inside a group joins it;
 * - grouping one tab of a split groups both, pinning one dissolves the split;
 * - a move across the border of the pinned tabs is shortened, not refused.
 */
export class FakeTabs implements TabsApi {
  public canSplit: boolean = true;
  /**
   * When something else, such as another extension, shows every new tab: after
   * this many reads of the tabs. `null` is never.
   */
  public showsNewTabsAfter: number | null = null;
  private toShow: { readonly tab: Mutable; reads: number } | null = null;
  public readonly calls: Call[] = [];
  /** Called before every change: a test can throw here, or alter the strip. */
  public beforeChange: (call: Call) => void = (): void => undefined;
  private tabs: Mutable[] = [];
  private nextSplitId: number = 100;

  /**
   * Builds a strip from a short text, one word per tab: `a* b c[ d]` has `a`
   * active and `c`, `d` in a split. `^` is pinned, `#7` is group 7.
   * The id of a tab is the character code of its name.
   */
  public constructor(strip: string) {
    let open: number = NONE;
    for (const word of strip.split(' ')) {
      const name: string = word.charAt(0);
      if (word.includes('[')) open = this.nextSplitId++;
      this.tabs.push({
        id: idOf(name),
        index: this.tabs.length,
        title: name,
        url: `https://${name}.example/`,
        favIconUrl: null,
        incognito: false,
        active: word.includes('*'),
        pinned: word.includes('^'),
        audible: false,
        muted: false,
        lastAccessed: 0,
        groupId: Number(/#(\d+)/.exec(word)?.[1] ?? NONE),
        splitViewId: open,
      });
      if (word.includes(']')) open = NONE;
    }
  }

  /** The strip in the notation of the constructor, for readable assertions. */
  public toString(): string {
    return this.tabs
      .map((tab: Mutable, i: number): string => {
        const paired: boolean = tab.splitViewId !== NONE;
        const first: boolean = paired && this.tabs[i + 1]?.splitViewId === tab.splitViewId;
        const group: string = tab.groupId === NONE ? '' : `#${tab.groupId}`;
        const bracket: string = !paired ? '' : first ? '[' : ']';
        return `${tab.title}${tab.pinned ? '^' : ''}${group}${tab.active ? '*' : ''}${bracket}`;
      })
      .join(' ');
  }

  public query(): Promise<TabInfo[]> {
    if (this.toShow !== null && this.toShow.reads-- === 0) {
      for (const tab of this.tabs) tab.active = tab === this.toShow.tab;
      this.toShow = null;
    }
    return Promise.resolve(this.tabs.map((tab: Mutable): TabInfo => ({ ...tab })));
  }

  /** The name of the new tab is the first letter of the host, or `n` for the page of the new tabs. */
  public async create(url: string | null, index: number): Promise<number> {
    const name: string = url === null ? 'n' : new URL(url).host.charAt(0);
    await this.change(`create(${name},${index})`, (): void => {
      const pinned: number = this.tabs.filter((t: Mutable): boolean => t.pinned).length;
      const tab: Mutable = {
        id: idOf(name),
        index: this.tabs.length,
        title: name,
        url: url ?? 'chrome://newtab/',
        favIconUrl: null,
        incognito: false,
        active: false,
        pinned: false,
        audible: false,
        muted: false,
        lastAccessed: 0,
        groupId: NONE,
        splitViewId: NONE,
      };
      this.tabs.push(tab);
      this.relocate(tab, Math.min(Math.max(index, pinned), this.tabs.length - 1));
      if (this.showsNewTabsAfter !== null) this.toShow = { tab, reads: this.showsNewTabsAfter };
    });
    return idOf(name);
  }

  public move(tabId: number, index: number): Promise<void> {
    return this.change(`move(${nameOf(tabId)},${index})`, (): void => {
      const tab: Mutable = this.get(tabId);
      const pinned: number = this.tabs.filter((t: Mutable): boolean => t.pinned).length;
      const target: number = tab.pinned
        ? Math.min(index, pinned - 1)
        : Math.min(Math.max(index, pinned), this.tabs.length - 1);
      if (target !== tab.index) this.relocate(tab, target);
    });
  }

  public group(tabId: number, groupId: number): Promise<void> {
    return this.change(`group(${nameOf(tabId)},${groupId})`, (): void => {
      const tab: Mutable = this.get(tabId);
      const members: Mutable[] = this.tabs.filter((t: Mutable): boolean => t.groupId === groupId);
      const first: Mutable | undefined = members[0];
      const last: Mutable | undefined = members.at(-1);
      if (first === undefined || last === undefined) throw new Error(`No group with id: ${groupId}.`);
      // The tab goes to the nearest edge of the group.
      const target: number = tab.index < first.index ? first.index - 1 : last.index + 1;
      if (target !== tab.index) this.relocate(tab, target);
      tab.groupId = groupId;
      this.partnerOf(tab, (other: Mutable): void => {
        other.groupId = groupId;
      });
    });
  }

  public ungroup(tabId: number): Promise<void> {
    return this.change(`ungroup(${nameOf(tabId)})`, (): void => {
      const tab: Mutable = this.get(tabId);
      const last: Mutable | undefined = this.tabs.filter((t: Mutable): boolean => t.groupId === tab.groupId).at(-1);
      const first: boolean = this.tabs.find((t: Mutable): boolean => t.groupId === tab.groupId) === tab;
      tab.groupId = NONE;
      // From the middle of a group a tab goes out to the end.
      if (!first && last !== undefined && last !== tab) this.relocate(tab, last.index);
    });
  }

  public setPinned(tabId: number, pinned: boolean): Promise<void> {
    return this.change(`setPinned(${nameOf(tabId)},${String(pinned)})`, (): void => {
      const tab: Mutable = this.get(tabId);
      if (tab.pinned === pinned) return;
      this.dissolve(tab.splitViewId);
      const count: number = this.tabs.filter((t: Mutable): boolean => t.pinned).length;
      tab.pinned = pinned;
      tab.groupId = NONE;
      this.relocate(tab, pinned ? count : count - 1);
    });
  }

  public activate(tabId: number): Promise<void> {
    return this.change(`activate(${nameOf(tabId)})`, (): void => {
      const target: Mutable = this.get(tabId);
      for (const tab of this.tabs) tab.active = tab === target;
    });
  }

  public close(tabId: number): Promise<void> {
    return this.change(`close(${nameOf(tabId)})`, (): void => {
      this.vanish(tabId);
    });
  }

  public reload(tabId: number): Promise<void> {
    return this.change(`reload(${nameOf(tabId)})`, (): void => {
      this.get(tabId);
    });
  }

  public setMuted(tabId: number, muted: boolean): Promise<void> {
    return this.change(`setMuted(${nameOf(tabId)},${String(muted)})`, (): void => {
      this.get(tabId).muted = muted;
    });
  }

  public createSplit(leftId: number, rightId: number): Promise<void> {
    return this.change(`createSplit(${nameOf(leftId)},${nameOf(rightId)})`, (): void => {
      const left: Mutable = this.get(leftId);
      const right: Mutable = this.get(rightId);
      if (Math.abs(left.index - right.index) !== 1) {
        throw new Error('Cannot create split view with non-adjacent tabs.');
      }
      if (left.splitViewId !== NONE || right.splitViewId !== NONE) throw new Error('Tab is already in a split view.');
      if (left.pinned !== right.pinned || left.groupId !== right.groupId) throw new Error('Tabs do not match.');
      left.splitViewId = right.splitViewId = this.nextSplitId++;
    });
  }

  public unsplit(splitViewId: number): Promise<void> {
    return this.change(`unsplit(${splitViewId})`, (): void => {
      if (!this.tabs.some((t: Mutable): boolean => t.splitViewId === splitViewId)) {
        throw new Error(`No split view with id: ${splitViewId}.`);
      }
      this.dissolve(splitViewId);
    });
  }

  /** Removes a tab at once, as if the user had closed it in the browser. */
  public vanish(tabId: number): void {
    const tab: Mutable = this.get(tabId);
    this.dissolve(tab.splitViewId);
    this.tabs.splice(tab.index, 1);
    this.renumber();
    const next: Mutable | undefined = this.tabs[Math.min(tab.index, this.tabs.length - 1)];
    if (tab.active && next !== undefined) next.active = true;
  }

  /** Runs one change like the browser does: later, and only if not refused. */
  private async change(call: Call, apply: () => void): Promise<void> {
    await Promise.resolve();
    this.calls.push(call);
    this.beforeChange(call);
    apply();
  }

  private get(tabId: number): Mutable {
    const tab: Mutable | undefined = this.tabs.find((t: Mutable): boolean => t.id === tabId);
    if (tab === undefined) throw new Error(`No tab with id: ${tabId}.`);
    return tab;
  }

  private partnerOf(tab: Mutable, use: (other: Mutable) => void): void {
    if (tab.splitViewId === NONE) return;
    for (const other of this.tabs) if (other !== tab && other.splitViewId === tab.splitViewId) use(other);
  }

  private relocate(tab: Mutable, index: number): void {
    this.dissolve(tab.splitViewId);
    this.tabs.splice(tab.index, 1);
    this.tabs.splice(index, 0, tab);
    this.renumber();
    const before: Mutable | undefined = this.tabs[index - 1];
    const after: Mutable | undefined = this.tabs[index + 1];
    if (before !== undefined && before.splitViewId === after?.splitViewId) this.dissolve(before.splitViewId);
    // Groups are contiguous: the neighbours decide the group of the tab.
    if (before !== undefined && before.groupId !== NONE && before.groupId === after?.groupId) {
      tab.groupId = before.groupId;
    } else if (before?.groupId !== tab.groupId && after?.groupId !== tab.groupId) {
      tab.groupId = NONE;
    }
  }

  private dissolve(splitViewId: number): void {
    if (splitViewId === NONE) return;
    for (const tab of this.tabs) if (tab.splitViewId === splitViewId) tab.splitViewId = NONE;
  }

  private renumber(): void {
    this.tabs.forEach((tab: Mutable, i: number): void => {
      tab.index = i;
    });
  }
}

/** The id the fake gives to the tab with this name. */
export function idOf(name: string): number {
  return name.charCodeAt(0);
}

function nameOf(id: number): string {
  return String.fromCharCode(id);
}
