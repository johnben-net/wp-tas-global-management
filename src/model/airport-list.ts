// The airports that are a hub of an airline, with their congestion and the shares of the airlines.

import type { CapacityBasis } from './airport-capacity.ts';
import { type Choice, choicesOf, isSelected, type Selected } from './choices.ts';
import { type GlobePoint, pointsOf } from './globe-data.ts';
import {
  congestionOf,
  countryOf,
  type GroupedProperty,
  groupItems,
  isRemoved,
  type Property,
  type Removed,
} from './groups.ts';
import { type LevelMark, levelOf, type Named, nameOf } from './names.ts';
import { find } from './register.ts';
import type { OpenRegister } from './results.ts';
import { hasWords } from './search.ts';
import { largestFirst, putInSequence, type Sequence } from './sequences.ts';
import { describeShares, type ShareItem } from './shares.ts';
import { gateRowsOf, terminalsOf } from './terminals.ts';

export interface AirportItem extends Named {
  readonly country: Named | null;
  readonly movements: number;
  readonly dailyMovements: number | null;
  readonly runwaysAtOneTime: number | null;
  readonly stands: number | null;
  readonly dailyCapacity: number | null;
  readonly basis: CapacityBasis | null;
  readonly congestion: number | null;
  /** Empty if the capacity is sufficient. */
  readonly fairShare: number | null;
  readonly level: LevelMark | null;
  readonly airlines: readonly ShareItem[];
  /** Empty if the airport is not in the airport table. */
  readonly point: GlobePoint | null;
  readonly sourceIds: readonly (string | null)[];
}

/** To add a sequence, add one line here. The page finds it. */
const byCongestion = largestFirst<AirportItem>(({ congestion }) => congestion);
const byMovements = largestFirst<AirportItem>(({ movements }) => movements);
export const AIRPORT_SEQUENCES: readonly Sequence<AirportItem>[] = [
  { id: 'congestion', compare: (a, b) => byCongestion(a, b) || byMovements(a, b) },
  { id: 'movements', compare: byMovements },
  { id: 'name', compare: (a, b, compareNames) => compareNames(a.label, b.label) },
];

export function listAirports(open: OpenRegister): AirportItem[] {
  const { register, results } = open;
  const airports = [...results.airports.values()].map((airport) => {
    const { id, airlines, movements, dailyMovements, dailyCapacity, basis } = airport;
    const { congestion, fairShare, runwaysAtOneTime, stands } = airport;
    const row = find(register, 'airports', id);
    return {
      ...nameOf(register, 'airports', id),
      country: row ? nameOf(register, 'countries', row.countryId) : null,
      movements,
      dailyMovements,
      runwaysAtOneTime,
      stands,
      dailyCapacity,
      basis,
      congestion,
      fairShare,
      level: levelOf(register, congestion, results.date),
      airlines: describeShares(open, airlines),
      sourceIds: [
        row?.sourceId ?? null,
        row?.movementsSourceId ?? null,
        ...(['passengers', 'stands', 'capacities', 'runways'] as const).map(
          (kind) => find(register, kind, id)?.sourceId ?? null,
        ),
        ...terminalsOf(register, id, results.date)
          .flatMap((terminal) => gateRowsOf(register, terminal.id, results.date))
          .map(({ sourceId }) => sourceId),
      ],
    };
  });
  const points = new Map(pointsOf(register, airports).map((point) => [point.id, point]));
  return airports.map((airport) => ({ ...airport, point: points.get(airport.id) ?? null }));
}

export interface AirportFilter {
  readonly text: string;
  readonly selected: Selected;
  readonly removed: Removed;
  readonly sequenceId: string;
}

/** To add a list from which a person can select, add one item here. The page finds it. */
const LISTS: readonly Property<AirportItem>[] = [countryOf()];

/** To add a property that a person can remove, add one item here. The pages find it. */
export const PROPERTIES_OF_AIRPORTS: readonly Property<AirportItem>[] = [congestionOf()];

export function groupAirports(
  open: OpenRegister,
  airports: readonly AirportItem[],
  removed: Removed,
): GroupedProperty[] {
  return PROPERTIES_OF_AIRPORTS.map((property) => groupItems(open, property, airports, removed));
}

export function choicesOfAirports(open: OpenRegister, airports: readonly AirportItem[]): Choice[] {
  return choicesOf(open, LISTS, airports);
}

export function filterAirports(
  open: OpenRegister,
  airports: readonly AirportItem[],
  { text, selected, removed, sequenceId }: AirportFilter,
): AirportItem[] {
  const found = airports.filter(
    (airport) =>
      isSelected(LISTS, selected, airport) &&
      !isRemoved(PROPERTIES_OF_AIRPORTS, removed, airport) &&
      hasWords([airport.id, airport.label, ...airport.airlines.map(({ label }) => label)], text),
  );
  return putInSequence(open.register, found, AIRPORT_SEQUENCES, sequenceId);
}
