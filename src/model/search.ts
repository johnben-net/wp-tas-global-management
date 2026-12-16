// Finds the items that contain the words of a person.

/** "São Paulo" becomes "sao paulo". Thus, a person can find it without the marks on the letters. */
function forSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase();
}

/** True if the items contain all words of the text. An empty text agrees with all items. */
export function hasWords(content: readonly (string | null)[], text: string): boolean {
  const all = forSearch(content.join(' '));
  return forSearch(text)
    .split(/\s+/)
    .every((word) => all.includes(word));
}
