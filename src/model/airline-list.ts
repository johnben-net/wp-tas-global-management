// The list of all airlines, and its filters.
import { type AirlineItem, describeAirline } from './airline-item.ts';
import { type Choice, choicesOf, isSelected, type Selected } from './choices.ts';
import { countryOf, type Property } from './groups.ts';
import { nameComparison } from './names.ts';
import type { OpenRegister } from './results.ts';
import { hasWords } from './search.ts';
import { firstStatus } from './status.ts';

/** To add a list from which a person can select, add one item here. The pages find it. */
const PROPERTIES: readonly Property<AirlineItem>[] = [countryOf()];

export interface AirlineFilter {
  readonly text: string;
  readonly isOnAllPages: boolean;
  readonly selected: Selected;
}

export const NO_AIRLINE_FILTER: AirlineFilter = { text: '', isOnAllPages: true, selected: {} };

/**
 * All airlines in the sequence of their ratings. The airlines without a rating are at the end.
 * If the record of a player is defective, the status is not known, and the airline is not in the list.
 */
export function listAirlines(open: OpenRegister): AirlineItem[] {
  const { airlines, letters } = open.results;
  const compareNames = nameComparison(open.register);
  const sequence = letters.flatMap((letter) => letter.airlines.map(({ airlineId }) => airlineId));
  const position = new Map(sequence.map((id, index) => [id, index]));
  const positionOf = ({ id }: AirlineItem) => position.get(id) ?? sequence.length;
  return [...airlines.values()]
    .map((airline) => describeAirline(open, airline))
    .filter(({ status }) => status !== null)
    .sort((a, b) => positionOf(a) - positionOf(b) || compareNames(a.name, b.name));
}

export function filterAirlines<Airline extends AirlineItem>(
  airlines: readonly Airline[],
  { text, isOnAllPages, selected }: AirlineFilter,
): Airline[] {
  return airlines.filter((airline) => {
    if (airline.isOnAllPages !== isOnAllPages) return false;
    if (!isSelected(PROPERTIES, selected, airline)) return false;
    const { name, codes, player, hubs } = airline;
    return hasWords(
      [name, codes, player.label, ...hubs.flatMap(({ id, label }) => [id, label])],
      text,
    );
  });
}

export function choicesOfAirlines(open: OpenRegister, airlines: readonly AirlineItem[]): Choice[] {
  return choicesOf(open, PROPERTIES, airlines);
}

/** The 2 parts of the list. Each part has the name of its first status. */
export function partsOfList({ register, results }: OpenRegister) {
  return [true, false].flatMap((value) => {
    const first = firstStatus(register, results.date, ({ isOnAllPages }) => isOnAllPages === value);
    return first ? [{ value, label: first.label }] : [];
  });
}
