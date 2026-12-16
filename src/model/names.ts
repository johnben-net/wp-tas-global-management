// The names that a page shows for the items of the register.
import { divide } from './numbers.ts';
import { find, type Register, rowsInSequence } from './register.ts';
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

/** Compares 2 names in the language of the label table, not in the one of the browser. */
export const nameComparison = (register: Register): ((a: string, b: string) => number) =>
  new Intl.Collator(register.label('language')).compare;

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

const levelMarkOf = ({ id, label, function: name }: LevelRow): LevelMark => ({
  id,
  label,
  function: name,
});

/** The levels that apply on a date, in their sequence. */
export function levelsOn(register: Register, date: string): LevelMark[] {
  return rowsInSequence(register, 'levels', date).map(levelMarkOf);
}

/** The values of an airport that give its level. */
type Measures = Readonly<Record<'movements', number> & Record<LevelRow['measure'], number | null>>;

/** The level of an airport. If a value is missing, the airport can only have a level without it. */
export function levelOf(register: Register, airport: Measures, date: string): LevelMark | null {
  let isKnown = true;
  for (const level of rowsInSequence(register, 'levels', date)) {
    const quotient = divide(airport.movements, airport[level.measure]);
    if (quotient === null) isKnown = false;
    else if (level.maximum === null) return levelMarkOf(level);
    else if (quotient <= level.maximum) return isKnown ? levelMarkOf(level) : null;
  }
  return null;
}
