// The airlines as a list shows them: their names, their ratings, and the filters of the list.
import { type Choice, choicesOf, isSelected, type Selected } from './choices.ts';
import { countryOf, type Property } from './groups.ts';
import { type Mark, markOf, type Named, nameOf } from './names.ts';
import type { RatingCondition } from './ratings.ts';
import { find } from './register.ts';
import type { AirlineResult, OpenRegister } from './results.ts';
import { hasWords } from './search.ts';
import { applicableStatus, firstStatus, startOfStatus } from './status.ts';
import { codesIn } from './submissions.ts';

/** The letter and the place. The letter is empty if the airline is UNRATED. */
export interface Sign {
  readonly letter: Mark | null;
  readonly place: number | null;
  readonly condition: RatingCondition;
}

export interface AirlineItem {
  readonly id: string;
  readonly name: string;
  readonly codes: string | null;
  readonly country: Named | null;
  readonly player: Named;
  readonly tier: Named | null;
  readonly fleetSize: number | null;
  readonly routes: number | null;
  readonly hubs: readonly Named[];
  readonly sentAt: string | null;
  readonly status: (Mark & { readonly startDate: string }) | null;
  readonly isOnAllPages: boolean;
  readonly sign: Sign;
}

/** To add a list from which a person can select, add one item here. The pages find it. */
const PROPERTIES: readonly Property<AirlineItem>[] = [countryOf()];

export interface AirlineFilter {
  readonly text: string;
  readonly isOnAllPages: boolean;
  readonly selected: Selected;
}

export const NO_AIRLINE_FILTER: AirlineFilter = { text: '', isOnAllPages: true, selected: {} };

/** The last evaluated form applies. If there is no evaluation, the page shows the new form. */
export function profileOf({ profile, newProfile }: AirlineResult) {
  return profile ?? newProfile;
}

export function describeAirline(
  { register, results }: OpenRegister,
  airline: AirlineResult,
): AirlineItem {
  const { id, playerId, rating } = airline;
  const profile = profileOf(airline);
  const submission = profile && find(register, 'submissions', profile.submissionId);
  const record = find(register, 'airlines', id);
  const status = record && applicableStatus(register, record, results.date);
  const player = results.players.get(playerId);
  const letter = rating.letterId === null ? undefined : find(register, 'letters', rating.letterId);
  return {
    id,
    name: profile?.name ?? id,
    codes: submission ? codesIn(register, submission) : null,
    country: profile?.countryId ? nameOf(register, 'countries', profile.countryId) : null,
    player: { id: playerId, label: player?.discordName ?? playerId },
    tier: player?.tierId ? nameOf(register, 'tiers', player.tierId) : null,
    fleetSize: profile?.fleetSize ?? null,
    routes: profile?.routes ?? null,
    hubs: (profile?.hubs ?? []).map(({ airportId }) => nameOf(register, 'airports', airportId)),
    sentAt: profile?.sentAt ?? null,
    status:
      record && status
        ? { ...markOf(status), startDate: startOfStatus(register, record, results.date) }
        : null,
    isOnAllPages: status?.isOnAllPages ?? false,
    sign: {
      letter: letter ? markOf(letter) : null,
      place: rating.place,
      condition: rating.condition,
    },
  };
}

/**
 * All airlines in the sequence of their ratings. The airlines without a rating are at the end.
 * If the record of a player is defective, the status is not known, and the airline is not in the list.
 */
export function listAirlines(open: OpenRegister): AirlineItem[] {
  const { airlines, letters } = open.results;
  const sequence = letters.flatMap((letter) => letter.airlines.map(({ airlineId }) => airlineId));
  const position = new Map(sequence.map((id, index) => [id, index]));
  const positionOf = ({ id }: AirlineItem) => position.get(id) ?? sequence.length;
  return [...airlines.values()]
    .map((airline) => describeAirline(open, airline))
    .filter(({ status }) => status !== null)
    .sort((a, b) => positionOf(a) - positionOf(b) || a.name.localeCompare(b.name));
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
