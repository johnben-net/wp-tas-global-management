// Reads the answers of a submission with the function of each question, not with its identifier.
import type { TypeOfAnswer } from './answers.ts';
import { connect } from './labels.ts';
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

interface Use {
  /** The model can read an answer only if its question has this type. */
  readonly type: TypeOfAnswer;
  /** If true, one question must have this use. */
  readonly isNecessary: boolean;
  /** If true, the title of the airline page shows the answer. The panel table gives the answers in the panels. */
  readonly isInTitle: boolean;
  /** If true, the player record keeps the answer. Then, the submission must not contain it. */
  readonly isOfPlayer: boolean;
}

/** All the uses that the model reads. The dashboard shows the answer to each other question as text. */
export const USES = {
  playerName: { type: 'text', isNecessary: true, isInTitle: false, isOfPlayer: true },
  playerUserId: {
    type: 'discordUserId',
    isNecessary: true,
    isInTitle: false,
    isOfPlayer: true,
  },
  airlineName: { type: 'text', isNecessary: true, isInTitle: true, isOfPlayer: false },
  iataCode: { type: 'iataCode', isNecessary: false, isInTitle: true, isOfPlayer: false },
  icaoCode: { type: 'icaoCode', isNecessary: false, isInTitle: true, isOfPlayer: false },
  country: { type: 'country', isNecessary: true, isInTitle: true, isOfPlayer: false },
  fleet: { type: 'aircraftList', isNecessary: true, isInTitle: false, isOfPlayer: false },
  hubs: { type: 'hubList', isNecessary: true, isInTitle: false, isOfPlayer: false },
  routes: { type: 'number', isNecessary: false, isInTitle: false, isOfPlayer: false },
  routeList: { type: 'routeList', isNecessary: false, isInTitle: false, isOfPlayer: false },
} as const satisfies Readonly<Record<string, Use>>;

export type UseOfForm = keyof typeof USES;

const useOf = (use: string) => (USES as Readonly<Record<string, Use>>)[use];

export const typeOfUse = (use: string): string | undefined => useOf(use)?.type;
export const isOfPlayer = (use: string): boolean => useOf(use)?.isOfPlayer ?? false;
export const isInTitle = (use: string): boolean => useOf(use)?.isInTitle ?? false;

/** The answer to the question with this use. A previous question and its replacement can have the same use. */
function answerWith(register: Register, { answers }: Submission, use: UseOfForm): unknown {
  const question = entries(register, 'form')
    .map(({ value }) => value)
    .find(
      (row) => row.use === use && row.type === USES[use].type && Object.hasOwn(answers, row.id),
    );
  return question && answers[question.id];
}

export function nameIn(register: Register, submission: Submission): string | null {
  return (answerWith(register, submission, 'airlineName') as string | undefined) ?? null;
}

/** The IATA code and the ICAO code, for example "LV / LSV". */
export function codesIn(register: Register, submission: Submission): string | null {
  const codes = (['iataCode', 'icaoCode'] as const).flatMap(
    (use) => (answerWith(register, submission, use) as string | undefined) ?? [],
  );
  const { label } = register;
  return codes.length === 0 ? null : connect(codes, (values) => label('codePair', values));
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
