// The airlines as a list shows them: their names, their ratings, and the filters of the list.
import { type Mark, markOf, type Named, nameOf } from './names.ts';
import type { RatingCondition } from './ratings.ts';
import { find, rowsOn } from './register.ts';
import type { AirlineResult, OpenRegister } from './results.ts';
import { applicableStatus, startOfStatus } from './status.ts';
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
  readonly player: string;
  readonly tier: Named | null;
  readonly fleetSize: number | null;
  readonly hubs: readonly Named[];
  readonly sentAt: string | null;
  readonly status: (Mark & { readonly startDate: string }) | null;
  readonly isOnAllPages: boolean;
  readonly sign: Sign;
}

/**
 * The values that a person can select from a list. The identifier is also the one of the label.
 * To add a filter, add one line here. The page finds it.
 */
const FILTERS: readonly {
  readonly id: string;
  readonly itemOf: (airline: AirlineItem) => Named | null;
}[] = [{ id: 'country', itemOf: ({ country }) => country }];

export interface AirlineFilter {
  readonly text: string;
  readonly isOnAllPages: boolean;
  /** The identifier that a person selected in each list. It is empty or missing for all items. */
  readonly selected: Readonly<Record<string, string>>;
}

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
    player: player?.discordName ?? playerId,
    tier: player?.tierId ? nameOf(register, 'tiers', player.tierId) : null,
    fleetSize: profile?.fleetSize ?? null,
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

/** "São Paulo" becomes "sao paulo". Thus, a person can find it without the marks on the letters. */
function forSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase();
}

export function filterAirlines(
  airlines: readonly AirlineItem[],
  { text, isOnAllPages, selected }: AirlineFilter,
): AirlineItem[] {
  const words = forSearch(text).split(/\s+/);
  return airlines.filter((airline) => {
    if (airline.isOnAllPages !== isOnAllPages) return false;
    for (const { id, itemOf } of FILTERS)
      if (selected[id] && itemOf(airline)?.id !== selected[id]) return false;
    const { name, codes, player, hubs } = airline;
    const content = forSearch(
      [name, codes, player, ...hubs.flatMap(({ id, label }) => [id, label])].join(' '),
    );
    return words.every((word) => content.includes(word));
  });
}

/** A list from which a person can select one item. */
export interface Choice {
  readonly id: string;
  readonly items: readonly Named[];
}

/** Each filter, with the items that the airlines have. */
export function choicesOf(airlines: readonly AirlineItem[]): Choice[] {
  return FILTERS.map(({ id, itemOf }) => {
    const items = new Map(
      airlines.flatMap((airline) => itemOf(airline) ?? []).map((item) => [item.id, item]),
    );
    return { id, items: [...items.values()].sort((a, b) => a.label.localeCompare(b.label)) };
  });
}

/** The 2 parts of the list. Each part has the name of its first status. */
export function partsOfList({ register, results }: OpenRegister) {
  const statuses = rowsOn(register, 'statuses', results.date);
  const sorted = statuses.sort((a, b) => a.sequence - b.sequence);
  return [true, false].flatMap((value) => {
    const first = sorted.find(({ isOnAllPages }) => isOnAllPages === value);
    return first ? [{ value, label: first.label }] : [];
  });
}
