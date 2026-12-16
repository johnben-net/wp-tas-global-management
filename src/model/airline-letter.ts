// The letter of an airline, from the letters of its areas.
import { find, type Register, rowsOn } from './register.ts';
import type { Evaluation, LetterRow } from './types.ts';

/** One area with a low letter decreases the rating, but it does not set the rating. The table gives the number. */
export function letterOfAirline(
  register: Register,
  { areas, acceptedAt }: Pick<Evaluation, 'areas' | 'acceptedAt'>,
): LetterRow | undefined {
  const letters = areas.flatMap(({ letterId }) => find(register, 'letters', letterId) ?? []);
  const lowest = letters.toSorted((a, b) => b.sequence - a.sequence)[0];
  if (lowest === undefined) return undefined;
  const number = letters.filter(({ id }) => id === lowest.id).length;
  if (number >= lowest.areasForAirline) return lowest;
  const higher = rowsOn(register, 'letters', acceptedAt)
    .filter(({ sequence }) => sequence < lowest.sequence)
    .sort((a, b) => b.sequence - a.sequence)[0];
  return higher ?? lowest;
}
