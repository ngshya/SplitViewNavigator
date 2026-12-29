/**
 * Finds an element that the page is known to contain.
 *
 * @throws Error when it is missing, which means that panel.html is wrong.
 */
export function get<T extends Element>(root: ParentNode, selector: string, type: new () => T): T {
  const found: Element | null = root.querySelector(selector);
  if (!(found instanceof type)) throw new Error(`Missing in the page: ${selector}`);
  return found;
}
