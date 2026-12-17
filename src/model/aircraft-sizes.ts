// The share of each size of aircraft in a fleet.
import { divide, total } from './numbers.ts';
import { entries, find, type Register } from './register.ts';
import type { AircraftNumber } from './submissions.ts';

export interface SizeShare {
  readonly sizeId: string;
  readonly number: number;
  readonly share: number | null;
}

/** All the sizes of the table, also a size that the fleet does not have. Empty if a size is missing. */
export function sizesOf(
  register: Register,
  fleet: readonly AircraftNumber[] | null,
  fleetSize: number | null,
): readonly SizeShare[] | null {
  const aircraft = fleet?.map(({ aircraftId, number }) => ({
    sizeId: find(register, 'aircraft', aircraftId)?.sizeId,
    number,
  }));
  if (!aircraft || aircraft.some(({ sizeId }) => sizeId === undefined)) return null;
  return entries(register, 'aircraft-sizes').map(({ value: { id: sizeId } }) => {
    const ofSize = aircraft.filter((item) => item.sizeId === sizeId);
    const number = total(ofSize.map((item) => item.number));
    return { sizeId, number, share: divide(number, fleetSize) };
  });
}
