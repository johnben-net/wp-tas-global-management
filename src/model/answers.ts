// Changes the answer to a question into lines of text. Each type of answer has one function here.
import { nameOf } from './names.ts';
import { find, type Register } from './register.ts';
import type { AircraftNumber, Hub, Route } from './submissions.ts';

/** The dashboard gives the format of a number. */
type NumberText = (value: number) => string;
type Reader = (register: Register, answer: never, textOf: NumberText) => readonly string[];

const READERS = {
  text: (_, text: string) => [text],
  discordUserId: (_, id: string) => [id],
  number: (_, number: number, textOf) => [textOf(number)],
  iataCode: (_, code: string) => [code],
  icaoCode: (_, code: string) => [code],
  country: (register, id: string) => [nameOf(register, 'countries', id).label],
  airlineType: (register, id: string) => [nameOf(register, 'airline-types', id).label],
  alliance: (register, id: string) => [find(register, 'alliances', id)?.name ?? id],
  aircraftList: (register, list: readonly AircraftNumber[], textOf) =>
    list.map(({ aircraftId, number }) => {
      return `${textOf(number)} ${nameOf(register, 'aircraft', aircraftId).label}`;
    }),
  hubList: (_, list: readonly Hub[], textOf) =>
    list.map(({ airportId, dailyMovements }) => `${airportId} ${textOf(dailyMovements)}`),
  // The GCMap format, for example "LIS-OPO/FAO". Each airport has one line, because a list can have many routes.
  routeList: (_, list: readonly Route[]) =>
    [...Map.groupBy(list, ({ fromAirportId }) => fromAirportId)].map(
      ([from, routes]) => `${from}-${routes.map(({ toAirportId }) => toAirportId).join('/')}`,
    ),
} as const satisfies Readonly<Record<string, Reader>>;

export type TypeOfAnswer = keyof typeof READERS;

/** The types that this module can read. A check compares them with the schemas of the answers. */
export const TYPES_OF_ANSWERS: readonly string[] = Object.keys(READERS);

export function linesOf(
  register: Register,
  type: string,
  answer: unknown,
  textOf: NumberText,
): readonly string[] {
  const read = (READERS as Readonly<Record<string, Reader>>)[type];
  return read?.(register, answer as never, textOf) ?? [JSON.stringify(answer)];
}
