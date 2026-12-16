// The lists from which a person can select one value, for example one country.
import { groupItems, type Property } from './groups.ts';
import type { Named } from './names.ts';
import type { OpenRegister } from './results.ts';

/** One list. The identifier is also the one of its label. */
export interface Choice {
  readonly id: string;
  readonly items: readonly Named[];
}

/** The identifier that a person selected in each list. It is empty or missing for all items. */
export type Selected = Readonly<Record<string, string>>;

/** Gives only the values that the items have. */
export function choicesOf<Item>(
  open: OpenRegister,
  properties: readonly Property<Item>[],
  items: readonly Item[],
): Choice[] {
  return properties.map((property) => ({
    id: property.id,
    items: groupItems(open, property, items, {}).groups.flatMap(({ id, label }) =>
      label === null ? [] : { id, label },
    ),
  }));
}

export function isSelected<Item>(
  properties: readonly Property<Item>[],
  selected: Selected,
  item: Item,
): boolean {
  return properties.every(({ id, valueIn }) => !selected[id] || valueIn(item)?.id === selected[id]);
}
