// The limits of the limit table.
import { find, type Register } from './register.ts';
import type { LimitRow } from './types.ts';

/** All the limits that the code uses. The limit table gives the function of each one. */
export const LIMITS = [
  'ratingMonths',
  'correctionMonths',
  'removalMonths',
  'awayMonths',
  'runwayMovements',
  'standMovements',
  'averageStandMovements',
  'smallestStands',
  'largeAirportStands',
  'flightPassengers',
  'hubRouteFlights',
  'capacityHours',
  'runwayLength',
  'runwayAngle',
  'runwayDistance',
  'standDistance',
  'standNumberDistance',
  'standLineDistance',
  'listRows',
  'decimals',
  'decimalPercent',
  'toolDigits',
  'sendCycles',
  'sharedAirlines',
] as const;

export type LimitId = (typeof LIMITS)[number];

export function limitOf(register: Register, id: LimitId): LimitRow | undefined {
  return find(register, 'limits', id);
}

/** The value of a limit for a calculation. Empty if the limit is missing. */
export const numberOfLimit = (register: Register, id: LimitId): number | null =>
  limitOf(register, id)?.value ?? null;

/** The value of a limit that a tool cannot operate without. The dashboard must continue if a limit is missing. */
export function valueOfLimit(register: Register, id: LimitId): number {
  const limit = limitOf(register, id);
  if (limit === undefined) throw new Error(`There is no limit "${id}".`);
  return limit.value;
}
