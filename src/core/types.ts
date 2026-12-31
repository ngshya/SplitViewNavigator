/**
 * Types shared by the whole extension. No browser object appears here, so the
 * rules can be tested without one.
 */

/** Value of `splitViewId` and `groupId` when a tab has neither. */
export const NONE: number = -1;

/** One half of a split view. */
export type Side = 'left' | 'right';

/** The facts about a tab that the extension uses. */
export interface TabInfo {
  readonly id: number;
  readonly index: number;
  readonly title: string;
  readonly url: string;
  readonly favIconUrl: string | null;
  readonly incognito: boolean;
  readonly active: boolean;
  readonly pinned: boolean;
  /** Whether it plays a sound. It stays true while the tab is muted. */
  readonly audible: boolean;
  readonly muted: boolean;
  /** When it was last in view, in milliseconds. */
  readonly lastAccessed: number;
  /** Group of the tab, or {@link NONE}. */
  readonly groupId: number;
  /** Split of the tab, or {@link NONE}. */
  readonly splitViewId: number;
}

/** All the tabs of one window, in the order of the tab strip. */
export type Snapshot = readonly TabInfo[];

/** What the user asks for on a tab that exists. */
export type TabAction =
  /**
   * Put a tab on one side of the visible split, or create the split. With
   * `besideId` it is the split of that tab, whatever tab is in view.
   */
  | { readonly type: 'place'; readonly tabId: number; readonly side: Side; readonly besideId?: number }
  /** Put a tab in the pane of another one, if that one is in a split. */
  | { readonly type: 'replace'; readonly tabId: number; readonly targetId: number }
  /** Show a tab. A tab in a split brings its split into view. */
  | { readonly type: 'open'; readonly tabId: number }
  /** Show a tab in the full window, dissolving its split. */
  | { readonly type: 'isolate'; readonly tabId: number }
  | { readonly type: 'close'; readonly tabId: number }
  /** Load the page of a tab again. */
  | { readonly type: 'reload'; readonly tabId: number }
  /** Silence a tab, or let it play again. */
  | { readonly type: 'mute'; readonly tabId: number; readonly muted: boolean }
  /** Move a tab, or its whole pair, before another tab. `null` is the end. */
  | { readonly type: 'reorder'; readonly tabId: number; readonly beforeId: number | null };

/** Open a link beside the tab that contains it, in the place of its mate. */
export interface LinkAction {
  readonly type: 'openLink';
  /** The tab with the link. */
  readonly tabId: number;
  readonly url: string;
  /** Whether to close the tab that was there, instead of keeping it open. */
  readonly closeOld: boolean;
}

/** Open a new tab. */
export interface NewTabAction {
  readonly type: 'newTab';
  /** The side of the visible split, or of the one to create. `null` is the full window. */
  readonly side: Side | null;
}

/** Everything the user can ask for. */
export type Action = TabAction | LinkAction | NewTabAction;

/**
 * One elementary change of the tab strip.
 *
 * `align` and `moveNextTo` name tabs, not positions: the executor reads the
 * positions right before the change, because earlier steps may have moved them.
 */
export type Step =
  | { readonly type: 'unsplit'; readonly splitViewId: number }
  /** Give a tab the pinned state and the group of another one. */
  | { readonly type: 'align'; readonly tabId: number; readonly likeId: number }
  | { readonly type: 'move'; readonly tabId: number; readonly index: number }
  | {
      readonly type: 'moveNextTo';
      readonly tabId: number;
      readonly anchorId: number;
      readonly where: 'before' | 'after';
    }
  | { readonly type: 'createSplit'; readonly leftId: number; readonly rightId: number }
  | { readonly type: 'activate'; readonly tabId: number }
  | { readonly type: 'close'; readonly tabId: number }
  | { readonly type: 'reload'; readonly tabId: number }
  | { readonly type: 'mute'; readonly tabId: number; readonly muted: boolean };

/** The outcome of an action. The message is meant for the user. */
export type Result = { readonly ok: true } | { readonly ok: false; readonly message: string };
