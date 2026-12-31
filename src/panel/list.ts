/**
 * Draws the rows. Each tab keeps its element for as long as it is open: if a
 * click replaced the element, the browser would not report the double click.
 */
import type { Row } from '../core/rows';
import { get } from './dom';

export interface TabList {
  /** Draws the rows, changing only what is different. */
  draw(rows: readonly Row[], options: DrawOptions): void;
  /** Brings a row into view, moving the list as little as possible. */
  reveal(tabId: number): void;
}

export interface DrawOptions {
  /** Whether the browser has the split functions. */
  readonly canSplit: boolean;
  /** Whether rows can be dragged. */
  readonly canDrag: boolean;
}

/**
 * Creates the list.
 *
 * @param list - The element that holds the rows.
 * @param template - The empty row.
 */
export function createTabList(list: HTMLUListElement, template: HTMLTemplateElement): TabList {
  const elements: Map<number, HTMLLIElement> = new Map();

  function create(id: number): HTMLLIElement {
    const copy: DocumentFragment = document.importNode(template.content, true);
    const element: HTMLLIElement = get(copy, 'li', HTMLLIElement);
    element.dataset['tabId'] = String(id);
    const image: HTMLImageElement = get(element, 'img', HTMLImageElement);
    // An icon that cannot be loaded gives way to the first letter.
    image.addEventListener('error', (): void => {
      showIcon(element, false);
    });
    elements.set(id, element);
    return element;
  }

  return {
    draw(rows: readonly Row[], options: DrawOptions): void {
      const open: Set<number> = new Set(rows.map((row: Row): number => row.id));
      for (const [id, element] of elements) {
        if (open.has(id)) continue;
        element.remove();
        elements.delete(id);
      }
      rows.forEach((row: Row, position: number): void => {
        const element: HTMLLIElement = elements.get(row.id) ?? create(row.id);
        fill(element, row, options);
        const occupant: Element | null = list.children.item(position);
        if (occupant !== element) list.insertBefore(element, occupant);
      });
    },
    reveal(tabId: number): void {
      elements.get(tabId)?.scrollIntoView({ block: 'nearest' });
    },
  };
}

/** The id of the tab of an element inside a row, or `null` outside the rows. */
export function tabIdOf(target: EventTarget | null): number | null {
  const row: HTMLElement | null = target instanceof Element ? target.closest<HTMLElement>('.row') : null;
  return row?.dataset['tabId'] === undefined ? null : Number(row.dataset['tabId']);
}

/** Writes a row. Titles come from the pages, so they are only ever text. */
function fill(element: HTMLLIElement, row: Row, options: DrawOptions): void {
  element.hidden = !row.matches;
  element.draggable = options.canDrag;
  element.classList.toggle('active', row.active);
  element.classList.toggle('in-view', row.inView);
  element.classList.toggle('pinned', row.pinned);
  get(element, '.lock', SVGElement).toggleAttribute('hidden', !row.locked);
  element.classList.toggle('half-left', row.half === 'left');
  element.classList.toggle('half-right', row.half === 'right');

  const open: HTMLButtonElement = get(element, '.open', HTMLButtonElement);
  open.title = `${row.title}\n${row.url}`;
  if (row.active) open.setAttribute('aria-current', 'true');
  else open.removeAttribute('aria-current');
  setText(get(element, '.title', HTMLElement), row.title);
  setText(get(element, '.letter', HTMLElement), row.title.trim().charAt(0).toUpperCase());

  const image: HTMLImageElement = get(element, 'img', HTMLImageElement);
  if (row.icon === null) {
    image.removeAttribute('src');
    showIcon(element, false);
  } else if (image.getAttribute('src') !== row.icon) {
    // Setting the same address again would load it again.
    image.src = row.icon;
    showIcon(element, true);
  }

  const sound: HTMLButtonElement = get(element, '.sound', HTMLButtonElement);
  sound.hidden = row.sound === null;
  sound.classList.toggle('muted', row.sound === 'muted');
  sound.title = row.sound === 'muted' ? 'Unmute' : 'Mute';
  sound.setAttribute('aria-label', sound.title);

  for (const side of ['left', 'right'] as const) {
    const button: HTMLButtonElement = get(element, `.${side}`, HTMLButtonElement);
    button.disabled = !options.canSplit || !row.canPlace || row.blocked === side;
    button.setAttribute('aria-pressed', String(row.half === side));
  }
}

function showIcon(element: HTMLLIElement, shown: boolean): void {
  get(element, 'img', HTMLImageElement).hidden = !shown;
  get(element, '.letter', HTMLElement).hidden = shown;
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
