// The capacity of an airport, and the fair share of each airline that uses it.
import { DAYS_IN_YEAR } from '../constants.ts';
import { numberOfLimit } from './limits.ts';
import { divide, multiply, total } from './numbers.ts';
import { find, type Register } from './register.ts';
import { countRunways } from './runways.ts';
import { appliesAt } from './time.ts';
import type { AirportRow, CapacityRow, Kinds, Runway } from './types.ts';

/** The data that gives the capacity. The identifier is also the one of its label. */
export type CapacityBasis =
  | 'publishedCapacity'
  | 'runwayCapacity'
  | 'standCapacity'
  | 'trafficCapacity'
  | 'sizeCapacity'
  | 'averageMovements';

export interface Capacity {
  /** The daily average of the real movements. */
  readonly dailyMovements: number | null;
  readonly runwaysAtOneTime: number | null;
  /** Empty if no source gives the number of stands. */
  readonly stands: number | null;
  readonly dailyCapacity: number | null;
  readonly basis: CapacityBasis | null;
}

interface Limit {
  readonly basis: CapacityBasis;
  readonly movements: number;
}

const limitFrom = (basis: CapacityBasis, movements: number | null): Limit[] =>
  movements === null ? [] : [{ basis, movements }];

/** The data of one airport from a table that has one row for each airport. */
function dataOf<K extends 'capacities' | 'stands' | 'passengers' | 'runways'>(
  register: Register,
  kind: K,
  airportId: string,
  date: string,
): Kinds[K] | undefined {
  const row = find(register, kind, airportId);
  return row && appliesAt(row, date) ? row : undefined;
}

export const runwaysOf = (register: Register, airportId: string, date: string): readonly Runway[] =>
  dataOf(register, 'runways', airportId, date)?.runways ?? [];

/** The runways that can operate at the same time. Empty if a limit or the runways are missing. */
function runwaysAtOneTimeOf(register: Register, airportId: string, date: string): number | null {
  const length = numberOfLimit(register, 'runwayLength');
  const angle = numberOfLimit(register, 'runwayAngle');
  const distance = numberOfLimit(register, 'runwayDistance');
  if (length === null || angle === null || distance === null) return null;
  return countRunways(runwaysOf(register, airportId, date), { length, angle, distance });
}

/** The published movements, changed to the movements for one day. Empty if there is no published capacity. */
export function publishedOf(register: Register, airportId: string, date: string): number | null {
  const row = dataOf(register, 'capacities', airportId, date);
  if (row === undefined) return null;
  const inOneDay: Readonly<Record<CapacityRow['period'], number | null>> = {
    hour: multiply(row.movements, numberOfLimit(register, 'capacityHours')),
    day: row.movements,
    year: row.movements / DAYS_IN_YEAR,
  };
  return inOneDay[row.period];
}

/** The real movements for one day. If no source gives them, the passengers give an estimate. */
export function trafficOf(register: Register, airportId: string, date: string): number | null {
  const passengers = dataOf(register, 'passengers', airportId, date)?.passengers ?? null;
  const inOneYear = divide(passengers, numberOfLimit(register, 'flightPassengers'));
  return find(register, 'airports', airportId)?.dailyMovements ?? divide(inOneYear, DAYS_IN_YEAR);
}

/** The limit of the counted stands. If nobody counted them, the traffic or the size gives an estimate. */
function standLimitOf(
  register: Register,
  airport: AirportRow | undefined,
  stands: number | null,
  traffic: number | null,
): Limit[] {
  const limitFor = (basis: CapacityBasis, number: number | null) =>
    limitFrom(basis, multiply(number, numberOfLimit(register, 'standMovements')));
  if (stands !== null) return limitFor('standCapacity', stands);
  const smallest = numberOfLimit(register, 'smallestStands');
  const usual = divide(traffic, numberOfLimit(register, 'averageStandMovements'));
  if (usual !== null) return limitFor('trafficCapacity', Math.max(usual, smallest ?? 0));
  const isLarge = airport?.isLarge ?? false;
  return limitFor(
    'sizeCapacity',
    isLarge ? numberOfLimit(register, 'largeAirportStands') : smallest,
  );
}

/** The smallest limit is the capacity. The table of the limits gives the values of the calculation. */
function calculate(
  register: Register,
  airportId: string,
  date: string,
  published: number | null,
): Capacity {
  const airport = find(register, 'airports', airportId);
  const dailyMovements = airport?.dailyMovements ?? null;
  const runways = runwaysAtOneTimeOf(register, airportId, date);
  const stands = dataOf(register, 'stands', airportId, date)?.stands ?? null;
  const traffic = trafficOf(register, airportId, date);

  const isEstimate = published === null;
  const runwayLimit = isEstimate
    ? limitFrom('runwayCapacity', multiply(runways, numberOfLimit(register, 'runwayMovements')))
    : limitFrom('publishedCapacity', published);
  // A published number is better than an estimate of the stands, but not better than counted stands.
  const standLimit =
    isEstimate || stands !== null ? standLimitOf(register, airport, stands, traffic) : [];
  const [smallest] = [...runwayLimit, ...standLimit].sort((a, b) => a.movements - b.movements);

  // An airport has its real movements each day. Thus, its capacity is not less than these movements.
  const [ofTraffic] = limitFrom(
    dailyMovements === null ? 'trafficCapacity' : 'averageMovements',
    traffic,
  );
  const limit =
    ofTraffic && ofTraffic.movements > (smallest?.movements ?? 0) ? ofTraffic : smallest;
  return {
    dailyMovements,
    runwaysAtOneTime: runways,
    stands,
    dailyCapacity: limit ? Math.round(limit.movements) : null,
    basis: limit?.basis ?? null,
  };
}

export function capacityOf(register: Register, airportId: string, date: string): Capacity {
  return calculate(register, airportId, date, publishedOf(register, airportId, date));
}

/** The capacity without the published number. The test of the limits compares the 2 numbers. */
export function estimateOf(register: Register, airportId: string, date: string): Capacity {
  return calculate(register, airportId, date, null);
}

/**
 * The largest number of movements that each airline can have. Each airline gets the same part, and
 * the others get the part that an airline does not use. Empty if the capacity is sufficient.
 */
export function fairShareOf(
  dailyCapacity: number | null,
  movements: readonly number[],
): number | null {
  if (dailyCapacity === null || total(movements) <= dailyCapacity) return null;
  let remaining = dailyCapacity;
  for (const [index, number] of movements.toSorted((a, b) => a - b).entries()) {
    const share = Math.floor(remaining / (movements.length - index));
    if (number > share) return share;
    remaining -= number;
  }
  return null;
}
