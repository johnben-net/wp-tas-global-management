// The names that a page shows for the items of the register.
import { find, type Register, rowsOn } from './register.ts';
import type { FunctionName, Kinds, LevelRow, Row } from './types.ts';

/** An item with the name that a person reads. */
export interface Named {
  readonly id: string;
  readonly label: string;
}

/** A letter or a status. The theme gives an appearance to its function. */
export interface Mark extends Named {
  readonly function: FunctionName;
}

type TableWithLabel = {
  [Kind in keyof Kinds]: Kinds[Kind] extends Row ? Kind : never;
}[keyof Kinds];

/** If the row is missing, the identifier is the name. Thus, a page can always show the item. */
export function nameOf(register: Register, kind: TableWithLabel, id: string): Named {
  return { id, label: find(register, kind, id)?.label ?? id };
}

export function markOf({ id, label, function: name }: Row & Mark): Mark {
  return { id, label, function: name };
}

/** The level of a congestion. The level with no maximum is the last one. */
export function levelOf(
  register: Register,
  congestion: number | null,
  date: string,
): LevelRow | null {
  if (congestion === null) return null;
  const maximumOf = ({ maximum }: LevelRow) => maximum ?? Number.POSITIVE_INFINITY;
  const levels = rowsOn(register, 'levels', date).sort((a, b) => maximumOf(a) - maximumOf(b));
  return levels.find((level) => congestion <= maximumOf(level)) ?? null;
}
