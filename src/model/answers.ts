// Changes the answer to a question into lines of text. Each type of answer has one function here.
import { nameOf } from './names.ts';
import { find, type Register } from './register.ts';
import type { AircraftNumber, Hub } from './submissions.ts';

type Reader = (register: Register, answer: never) => readonly string[];

interface Route {
  readonly fromAirportId: string;
  readonly toAirportId: string;
}

const READERS: Readonly<Record<string, Reader>> = {
  text: (_, text: string) => [text],
  number: (_, number: number) => [String(number)],
  country: (register, id: string) => [nameOf(register, 'countries', id).label],
  alliance: (register, id: string) => [find(register, 'alliances', id)?.name ?? id],
  aircraftList: (register, list: readonly AircraftNumber[]) =>
    list.map(({ aircraftId, number }) => {
      return `${number} ${nameOf(register, 'aircraft', aircraftId).label}`;
    }),
  hubList: (_, list: readonly Hub[]) =>
    list.map(({ airportId, dailyMovements }) => `${airportId} ${dailyMovements}`),
  // One line for each airport, because a list can have hundreds of routes.
  routeList: (_, list: readonly Route[]) =>
    [...Map.groupBy(list, ({ fromAirportId }) => fromAirportId)].map(([from, routes]) =>
      [`${from}:`, ...routes.map(({ toAirportId }) => toAirportId)].join(' '),
    ),
};

/** The types that this module can read. A check compares them with the schemas of the answers. */
export const TYPES_OF_ANSWERS: readonly string[] = Object.keys(READERS);

export function linesOf(register: Register, type: string, answer: unknown): readonly string[] {
  return READERS[type]?.(register, answer as never) ?? [JSON.stringify(answer)];
}
