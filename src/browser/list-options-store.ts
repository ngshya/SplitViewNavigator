/**
 * Remembers where the window of the list opens, and how wide.
 */
import { parseSide, parseWidth, type ListSide } from '../core/list-options';
import { read, save } from './store';

const SIDE: string = 'listSide';
const WIDTH: string = 'startWidth';

export async function readSide(): Promise<ListSide> {
  return parseSide(await read(SIDE));
}

export async function saveSide(side: ListSide): Promise<void> {
  await save(SIDE, side);
}

export async function readWidth(): Promise<number> {
  return parseWidth(await read(WIDTH));
}

export async function saveWidth(width: number): Promise<void> {
  await save(WIDTH, width);
}
