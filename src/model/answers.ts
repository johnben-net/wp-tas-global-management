// Changes the answer to a question into lines of text. Each type of answer has one function here.
import { nameOf } from './names.ts';
import { find, type Register } from './register.ts';
import type { AircraftNumber, Hub, Route } from './submissions.ts';

type Reader = (register: Register, answer: never) => readonly string[];

const READERS: Readonly<Record<string, Reader>> = {
  text: (_, text: string) => [text],
  number: (_, number: number) => [String(number)],
  iataCode: (_, code: string) => [code],
  icaoCode: (_, code: string) => [code],
  country: (register, id: string) => [nameOf(register, 'countries', id).label],
  airlineType: (register, id: string) => [nameOf(register, 'airline-types', id).label],
  alliance: (register, id: string) => [find(register, 'alliances', id)?.name ?? id],
  aircraftList: (register, list: readonly AircraftNumber[]) =>
    list.map(({ aircraftId, number }) => {
      return `${number} ${nameOf(register, 'aircraft', aircraftId).label}`;
    }),
  hubList: (_, list: readonly Hub[]) =>
    list.map(({ airportId, dailyMovements }) => `${airportId} ${dailyMovements}`),
  // The GCMap format, for example "LIS-OPO/FAO". Each airport has one line, because a list can have many routes.
  routeList: (_, list: readonly Route[]) =>
    [...Map.groupBy(list, ({ fromAirportId }) => fromAirportId)].map(
      ([from, routes]) => `${from}-${routes.map(({ toAirportId }) => toAirportId).join('/')}`,
    ),
};

/** The types that this module can read. A check compares them with the schemas of the answers. */
export const TYPES_OF_ANSWERS: readonly string[] = Object.keys(READERS);

export function linesOf(register: Register, type: string, answer: unknown): readonly string[] {
  return READERS[type]?.(register, answer as never) ?? [JSON.stringify(answer)];
}
