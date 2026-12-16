// Reads the answers of a submission with the function of each question, not with its identifier.
import { total } from './numbers.ts';
import { entries, type Register } from './register.ts';
import type { Submission } from './types.ts';

export interface AircraftNumber {
  readonly aircraftId: string;
  readonly number: number;
}

export interface Hub {
  readonly airportId: string;
  readonly dailyMovements: number;
}

export interface Route {
  readonly fromAirportId: string;
  readonly toAirportId: string;
}

/** The model can read an answer only if its question has the applicable type. */
export const TYPES_OF_USES: Readonly<Record<string, string>> = {
  playerName: 'text',
  airlineName: 'text',
  iataCode: 'iataCode',
  icaoCode: 'icaoCode',
  country: 'country',
  fleet: 'aircraftList',
  hubs: 'hubList',
  routes: 'number',
  routeList: 'routeList',
};

/** The answer to the question with this use. A previous question and its replacement can have the same use. */
function answerWith(register: Register, { answers }: Submission, use: string): unknown {
  const question = entries(register, 'form')
    .map(({ value }) => value)
    .find(
      (row) => row.use === use && row.type === TYPES_OF_USES[use] && Object.hasOwn(answers, row.id),
    );
  return question && answers[question.id];
}

export function nameIn(register: Register, submission: Submission): string | null {
  return (answerWith(register, submission, 'airlineName') as string | undefined) ?? null;
}

/** The IATA code and the ICAO code, for example "LV / LSV". */
export function codesIn(register: Register, submission: Submission): string | null {
  const codes = ['iataCode', 'icaoCode'].flatMap(
    (use) => (answerWith(register, submission, use) as string | undefined) ?? [],
  );
  return codes.length === 0 ? null : codes.join(' / ');
}

export function countryIn(register: Register, submission: Submission): string | null {
  return (answerWith(register, submission, 'country') as string | undefined) ?? null;
}

export function routesIn(register: Register, submission: Submission): number | null {
  return (answerWith(register, submission, 'routes') as number | undefined) ?? null;
}

export function hubsIn(register: Register, submission: Submission): readonly Hub[] | null {
  return (answerWith(register, submission, 'hubs') as Hub[] | undefined) ?? null;
}

/** Most players do not give this list. */
export function routeListIn(register: Register, submission: Submission): readonly Route[] | null {
  return (answerWith(register, submission, 'routeList') as Route[] | undefined) ?? null;
}

export function fleetIn(
  register: Register,
  submission: Submission,
): readonly AircraftNumber[] | null {
  return (answerWith(register, submission, 'fleet') as AircraftNumber[] | undefined) ?? null;
}

export function fleetSizeIn(register: Register, submission: Submission): number | null {
  const fleet = fleetIn(register, submission);
  return fleet ? total(fleet.map(({ number }) => number)) : null;
}

export function movementsIn(register: Register, submission: Submission): number | null {
  const hubs = hubsIn(register, submission);
  return hubs && total(hubs.map(({ dailyMovements }) => dailyMovements));
}
