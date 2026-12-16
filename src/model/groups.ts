// Puts the items of a list in groups, for example one group for each letter. A person can remove each group.
import { levelsOn, type Named, nameComparison } from './names.ts';
import { allInSequence, entries } from './register.ts';
import type { OpenRegister } from './results.ts';
import type { CongestionName } from './types.ts';

/** The theme gives a symbol only to a level of the congestion. */
interface Value extends Named {
  readonly symbol?: CongestionName;
}

/** One property of an item. The identifier is also the one of its label. */
export interface Property<Item> {
  readonly id: string;
  /** Empty if the item does not have the property. */
  readonly valueIn: (item: Item) => Named | null;
  /** All values in their sequence. */
  readonly valuesFrom: (open: OpenRegister) => readonly Value[];
}

/** For each property, the identifiers of the values that a person removed. */
export type Removed = Readonly<Record<string, readonly string[]>>;

export interface Group {
  readonly id: string;
  /** Empty for the items that do not have the property. */
  readonly label: string | null;
  readonly symbol: CongestionName | 'notGiven' | null;
  readonly number: number;
  readonly isRemoved: boolean;
}

export interface GroupedProperty {
  readonly id: string;
  readonly groups: readonly Group[];
}

/** The identifier of the items that do not have the property. */
const NOT_GIVEN = '';

/** The values that the code can use for more than one type of item. */
export const congestionOf = <Item extends { readonly level: Named | null }>(): Property<Item> => ({
  id: 'congestion',
  valueIn: ({ level }) => level,
  valuesFrom: ({ register, results }) =>
    levelsOn(register, results.date).map((level) => ({ ...level, symbol: level.function })),
});

export const countryOf = <Item extends { readonly country: Named | null }>(): Property<Item> => ({
  id: 'country',
  valueIn: ({ country }) => country,
  valuesFrom: ({ register }) => {
    const compareNames = nameComparison(register);
    return entries(register, 'countries')
      .map(({ value }) => value)
      .sort((a, b) => compareNames(a.label, b.label));
  },
});

export const ratingOf = <
  Item extends { readonly sign: { readonly letter: Named | null } },
>(): Property<Item> => ({
  id: 'rating',
  valueIn: ({ sign }) => sign.letter,
  // An airline can have a letter that stopped.
  valuesFrom: ({ register }) => allInSequence(register, 'letters'),
});

/** Gives only the groups that have items. */
export function groupItems<Item>(
  open: OpenRegister,
  { id: propertyId, valueIn, valuesFrom }: Property<Item>,
  items: readonly Item[],
  removed: Removed,
): GroupedProperty {
  const byId = Map.groupBy(items, (item) => valueIn(item)?.id ?? NOT_GIVEN);
  const values = valuesFrom(open).concat();
  // The row of a value can be defective. Then, the value is after the others.
  for (const item of items) {
    const value = valueIn(item);
    if (value && !values.some(({ id }) => id === value.id)) values.push(value);
  }
  const hasSymbols = values.some(({ symbol }) => symbol !== undefined);
  const groupOf = (
    id: string,
    label: string | null,
    symbol: CongestionName | 'notGiven' | null,
  ) => ({
    id,
    label,
    symbol,
    number: byId.get(id)?.length ?? 0,
    isRemoved: removed[propertyId]?.includes(id) ?? false,
  });
  const groups = [
    ...values.map(({ id, label, symbol }) => groupOf(id, label, symbol ?? null)),
    groupOf(NOT_GIVEN, null, hasSymbols ? 'notGiven' : null),
  ];
  return { id: propertyId, groups: groups.filter(({ number }) => number > 0) };
}

export function isRemoved<Item>(
  properties: readonly Property<Item>[],
  removed: Removed,
  item: Item,
): boolean {
  return properties.some(({ id, valueIn }) =>
    removed[id]?.includes(valueIn(item)?.id ?? NOT_GIVEN),
  );
}

/** Removes a group, or puts it in the list again. */
export function changeGroup(
  removed: Removed,
  propertyId: string,
  groupId: string,
  isSelected: boolean,
): Removed {
  const others = (removed[propertyId] ?? []).filter((id) => id !== groupId);
  return { ...removed, [propertyId]: isSelected ? others : [...others, groupId] };
}
