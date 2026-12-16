// The address of each page and each item. A person can send it on Discord.

export interface Address {
  /** Empty for the first page. */
  readonly pageId: string;
  /** Empty if the page has no item. */
  readonly itemId: string;
}

/** "#/airline/lusovia" gives the page "airline" and the item "lusovia". */
export function readAddress(text: string): Address {
  const [pageId = '', itemId = ''] = text.replace(/^#?\/?/, '').split('/');
  return { pageId, itemId };
}

/** A link also does this. Use it only if a person selects something that cannot be a link. */
export function openAddress(address: string): void {
  window.location.hash = address;
}

export function writeAddress(pageId: string, itemId?: string): string {
  return `#/${itemId === undefined ? pageId : `${pageId}/${itemId}`}`;
}
