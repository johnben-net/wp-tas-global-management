// The capacity of an airport, and the fair share of each airline that uses it.
import { limitOf } from './limits.ts';
import { total } from './numbers.ts';
import { find, type Register } from './register.ts';
import { appliesAt } from './time.ts';

/** The data that gives the capacity. The identifier is also the one of its label. */
export type CapacityBasis = 'publishedCapacity' | 'runwayCapacity' | 'averageMovements';

export interface Capacity {
  /** The daily average of the real movements. */
  readonly dailyMovements: number | null;
  readonly dailyCapacity: number | null;
  readonly basis: CapacityBasis | null;
}

/** An airport has its real movements each day. Thus, its capacity is not less than these movements. */
export function capacityOf(register: Register, airportId: string, date: string): Capacity {
  const airport = find(register, 'airports', airportId);
  const published = find(register, 'capacities', airportId);
  const ofRunway = limitOf(register, 'runwayMovements')?.value;
  const dailyMovements = airport?.dailyMovements ?? null;
  const runways = airport?.runways ?? null;
  const values: readonly (readonly [CapacityBasis, number | null])[] = [
    ['publishedCapacity', published && appliesAt(published, date) ? published.dailyCapacity : null],
    ['runwayCapacity', runways === null || ofRunway === undefined ? null : runways * ofRunway],
  ];
  const [basis, dailyCapacity] = values.find(([, value]) => value !== null) ?? [null, null];
  if (dailyMovements === null || (dailyCapacity ?? 0) >= dailyMovements)
    return { dailyMovements, dailyCapacity, basis };
  return { dailyMovements, dailyCapacity: dailyMovements, basis: 'averageMovements' };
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
