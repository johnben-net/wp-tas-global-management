// The countries of the airlines, with their share of the movements in the real world.
import { type Named, nameOf } from './names.ts';
import { find } from './register.ts';
import type { OpenRegister } from './results.ts';
import { hasWords } from './search.ts';
import { largestFirst, putInSequence, type Sequence } from './sequences.ts';
import { describeShares, type ShareItem } from './shares.ts';

export interface CountryItem extends Named {
  readonly movements: number;
  /** The daily movements in the real world, as a full number. */
  readonly dailyMovements: number | null;
  readonly share: number | null;
  readonly airlines: readonly ShareItem[];
  readonly sourceIds: readonly (string | null)[];
}

/** To add a sequence, add one line here. The page finds it. */
export const COUNTRY_SEQUENCES: readonly Sequence<CountryItem>[] = [
  { id: 'share', compare: largestFirst(({ share }) => share) },
  { id: 'movements', compare: largestFirst(({ movements }) => movements) },
  { id: 'name', compare: (a, b, compareNames) => compareNames(a.label, b.label) },
];

export function listCountries(open: OpenRegister): CountryItem[] {
  const { register, results } = open;
  return [...results.countries.values()].map((country) => ({
    ...country,
    dailyMovements: country.dailyMovements === null ? null : Math.round(country.dailyMovements),
    ...nameOf(register, 'countries', country.id),
    airlines: describeShares(open, country.airlines),
    sourceIds: [find(register, 'countries', country.id)?.sourceId ?? null],
  }));
}

export interface CountryFilter {
  readonly text: string;
  readonly sequenceId: string;
}

export function filterCountries(
  open: OpenRegister,
  countries: readonly CountryItem[],
  { text, sequenceId }: CountryFilter,
): CountryItem[] {
  const found = countries.filter(({ id, label, airlines }) =>
    hasWords([id, label, ...airlines.map((airline) => airline.label)], text),
  );
  return putInSequence(open.register, found, COUNTRY_SEQUENCES, sequenceId);
}
