// Compares the estimate of the capacity with the published capacity of each airport that has one.
import {
  type CapacityBasis,
  capacityOf,
  estimatedStandsOf,
  estimateOf,
  publishedOf,
  trafficOf,
} from '../src/model/airport-capacity.ts';
import { numberOfLimit } from '../src/model/limits.ts';
import { divide } from '../src/model/numbers.ts';
import { entries, find, type Register } from '../src/model/register.ts';
import type { Results } from '../src/model/results.ts';

export interface ComparedAirport {
  readonly id: string;
  readonly published: number;
  readonly estimate: number;
  /** The data from which the estimate comes. */
  readonly basis: CapacityBasis;
  /** The estimate divided by the published capacity. 1 is fully correct. */
  readonly quotient: number;
}

export interface ComparedStands {
  readonly id: string;
  readonly counted: number;
  readonly estimate: number;
  readonly basis: CapacityBasis;
  /** The estimate divided by the counted stands */
  readonly quotient: number;
}

export interface UsedStands {
  readonly id: string;
  readonly stands: number;
  /** The real movements of one stand in one day. */
  readonly movements: number;
}

const bySize = (a: number, b: number) => a - b;

/** The number in the middle of the sequence. It is empty if there are no numbers. */
export function middleOf(numbers: readonly number[]): number | null {
  return numbers.toSorted(bySize)[Math.floor(numbers.length / 2)] ?? null;
}

/** The distance from 1. If the estimate is 2 times too large or 2 times too small, the error is the same. */
export const errorOf = (quotient: number): number => Math.max(quotient, 1 / quotient) - 1;

/**
 * The airports with a published capacity and an estimate, with the smallest quotient first. If the
 * counted stands are the limit, the published number is only for the runways. Thus, they are not here.
 */
export function compareCapacities(register: Register, date: string): ComparedAirport[] {
  return entries(register, 'capacities')
    .flatMap(({ value: { id } }) => {
      const published = publishedOf(register, id, date);
      const { dailyCapacity: estimate, basis } = estimateOf(register, id, date);
      const quotient = divide(estimate, published);
      if (published === null || estimate === null || quotient === null || basis === null) return [];
      return basis === 'standCapacity' ? [] : [{ id, published, estimate, basis, quotient }];
    })
    .sort((a, b) => bySize(a.quotient, b.quotient));
}

/**
 * The airports with counted stands and an estimate of them, with the smallest quotient first. An
 * estimate from the size is not a test, because it is the same for all airports of one size.
 */
export function compareStands(register: Register, date: string): ComparedStands[] {
  return entries(register, 'stands')
    .flatMap(({ value: { id } }) => {
      const { stands: counted } = capacityOf(register, id, date);
      const estimate = estimatedStandsOf(register, id, date);
      const quotient = divide(estimate?.stands ?? null, counted);
      if (counted === null || estimate === null || quotient === null) return [];
      const { basis, stands } = estimate;
      return basis === 'sizeCapacity' ? [] : [{ id, counted, estimate: stands, basis, quotient }];
    })
    .sort((a, b) => bySize(a.quotient, b.quotient));
}

/** The real use of the counted stands, with the smallest use first. */
export function standUses(register: Register, date: string): UsedStands[] {
  return entries(register, 'stands')
    .flatMap(({ value: { id } }) => {
      const { dailyMovements, stands } = capacityOf(register, id, date);
      const movements = divide(dailyMovements, stands);
      return stands === null || movements === null ? [] : [{ id, stands, movements }];
    })
    .sort((a, b) => bySize(a.movements, b.movements));
}

/**
 * The number of stands that the passengers give, for the airports of one size. The airports without
 * traffic data are almost the same as these airports. Thus, they are a test of the stands from the size.
 */
export function standsFromPassengers(register: Register, date: string, isLarge: boolean): number[] {
  return entries(register, 'passengers').flatMap(({ value: { id } }) => {
    if (find(register, 'airports', id)?.isLarge !== isLarge) return [];
    const averageUse = numberOfLimit(register, 'averageStandMovements');
    const stands = divide(trafficOf(register, id, date), averageUse);
    return stands === null ? [] : [stands];
  });
}

/** The hubs for which the limit does not come from a source or from counted stands. */
export const hubsWithEstimate = ({ airports }: Results): string[] =>
  [...airports.values()]
    .filter(({ basis }) => basis !== 'publishedCapacity' && basis !== 'standCapacity')
    .map(({ id }) => id)
    .sort();
