// The names that a page shows for the items of the register.
import { find, type Register, rowsOn } from './register.ts';
import type { CongestionName, FunctionName, Kinds, LevelRow, Row } from './types.ts';

/** An item with the name that a person reads. */
export interface Named {
  readonly id: string;
  readonly label: string;
}

/** A letter or a status. The theme gives an appearance to its function. */
export interface Mark extends Named {
  readonly function: FunctionName;
}

/** A level of the congestion. The theme gives an appearance and a symbol to its function. */
export interface LevelMark extends Named {
  readonly function: CongestionName;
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

/** The level with no maximum is the last one. */
function inSequence(levels: readonly LevelRow[]): LevelRow[] {
  const maximumOf = ({ maximum }: LevelRow) => maximum ?? Number.POSITIVE_INFINITY;
  return levels.toSorted((a, b) => maximumOf(a) - maximumOf(b));
}

const levelMarkOf = ({ id, label, function: name }: LevelRow): LevelMark => ({
  id,
  label,
  function: name,
});

/** The levels that apply on a date, in their sequence. */
export function levelsOn(register: Register, date: string): LevelMark[] {
  return inSequence(rowsOn(register, 'levels', date)).map(levelMarkOf);
}

/** The level of a congestion. */
export function levelOf(
  register: Register,
  congestion: number | null,
  date: string,
): LevelMark | null {
  if (congestion === null) return null;
  const level = inSequence(rowsOn(register, 'levels', date)).find(
    ({ maximum }) => maximum === null || congestion <= maximum,
  );
  return level ? levelMarkOf(level) : null;
}
