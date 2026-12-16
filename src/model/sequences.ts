// Puts the items of a list in the sequence that a person selects.
import { nameComparison } from './names.ts';
import type { Register } from './register.ts';

/** One sequence of a list. The identifier is also the one of its label. */
export interface Sequence<Item> {
  readonly id: string;
  readonly compare: (a: Item, b: Item, compareNames: (a: string, b: string) => number) => number;
}

/** The largest value is first, and an item without a value is last. */
export function largestFirst<Item>(valueIn: (item: Item) => number | null) {
  return (a: Item, b: Item) => (valueIn(b) ?? -1) - (valueIn(a) ?? -1);
}

/** The first sequence applies if a person did not select one. */
export function putInSequence<Item>(
  register: Register,
  items: readonly Item[],
  sequences: readonly Sequence<Item>[],
  id: string,
): Item[] {
  const sequence = sequences.find((other) => other.id === id) ?? sequences[0];
  const compareNames = nameComparison(register);
  return items.toSorted((a, b) => sequence?.compare(a, b, compareNames) ?? 0);
}
