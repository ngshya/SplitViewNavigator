/** Where the window of the list opens, and how wide. */

/** The side of the browser where the list is. */
export type ListSide = 'left' | 'right';

/** The narrowest list that can still be used, in pixels. */
export const MIN_WIDTH: number = 100;
const MAX_WIDTH: number = 800;
const FIRST_WIDTH: number = 240;

/** Reads a saved side, of any kind: it can come from another version. */
export function parseSide(saved: unknown): ListSide {
  return saved === 'right' ? 'right' : 'left';
}

/** Reads a saved or written width, and keeps it inside the limits. */
export function parseWidth(saved: unknown): number {
  const width: number = typeof saved === 'number' || (typeof saved === 'string' && saved !== '') ? Number(saved) : Number.NaN;
  return Number.isNaN(width) ? FIRST_WIDTH : Math.min(Math.max(Math.round(width), MIN_WIDTH), MAX_WIDTH);
}
