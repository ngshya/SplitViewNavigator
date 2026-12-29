/**
 * Dragging rows to change the order of the tabs.
 */
import { dropPlace, mateOf } from '../core/planner';
import type { Snapshot, TabInfo } from '../core/types';
import { tabIdOf } from './list';

export interface DragOptions {
  /** The tabs as the panel shows them. */
  readonly tabs: () => Snapshot;
  /** Called when a tab is dropped in a new place. `null` is the end. */
  readonly onDrop: (tabId: number, beforeId: number | null) => void;
}

/**
 * Makes the rows of a list draggable.
 *
 * @param list - The element that holds the rows.
 */
export function enableDrag(list: HTMLUListElement, options: DragOptions): void {
  let draggedId: number | null = null;
  /** Where the tab would land now. `undefined` when it would not move. */
  let place: number | null | undefined;

  list.addEventListener('dragstart', (event: DragEvent): void => {
    draggedId = tabIdOf(event.target);
    if (draggedId === null || event.dataTransfer === null) return;
    event.dataTransfer.effectAllowed = 'move';
    // Some data is needed to start. It is empty, so other apps receive nothing.
    event.dataTransfer.setData('text/plain', '');
    const tabs: Snapshot = options.tabs();
    const tab: TabInfo | undefined = tabs.find((t: TabInfo): boolean => t.id === draggedId);
    // A pair moves together, so both rows fade.
    for (const moving of tab === undefined ? [] : [tab, mateOf(tabs, tab)]) {
      if (moving !== undefined) rowOf(list, moving.id)?.classList.add('dragged');
    }
  });

  list.addEventListener('dragover', (event: DragEvent): void => {
    if (draggedId === null) return;
    // Accepting everywhere avoids the animation of a refused drop.
    event.preventDefault();
    place = dropPlace(options.tabs(), draggedId, rowBelow(list, event.clientY));
    clearMark(list);
    if (place === null) list.lastElementChild?.classList.add('drop-after');
    else if (place !== undefined) rowOf(list, place)?.classList.add('drop-before');
  });

  list.addEventListener('dragleave', (event: DragEvent): void => {
    // The event also fires between two rows: only leaving the list counts.
    if (event.relatedTarget instanceof Node && list.contains(event.relatedTarget)) return;
    place = undefined;
    clearMark(list);
  });

  list.addEventListener('drop', (event: DragEvent): void => {
    event.preventDefault();
    if (draggedId !== null && place !== undefined) options.onDrop(draggedId, place);
  });

  // Fires on the dragged row after a drop and after Esc.
  document.addEventListener('dragend', (): void => {
    draggedId = null;
    place = undefined;
    clearMark(list);
    for (const row of list.querySelectorAll('.dragged')) row.classList.remove('dragged');
  });
}

/** The first tab whose row has its middle below a height, or `null`. */
function rowBelow(list: HTMLUListElement, y: number): number | null {
  for (const row of list.children) {
    const box: DOMRect = row.getBoundingClientRect();
    if (y < box.top + box.height / 2) return tabIdOf(row);
  }
  return null;
}

function rowOf(list: HTMLUListElement, tabId: number): Element | null {
  return list.querySelector(`[data-tab-id="${tabId}"]`);
}

function clearMark(list: HTMLUListElement): void {
  for (const row of list.querySelectorAll('.drop-before, .drop-after')) {
    row.classList.remove('drop-before', 'drop-after');
  }
}
