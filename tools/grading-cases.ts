// The test airlines for the grading, as a register that contains only one of them.
import { readFileSync } from 'node:fs';
import { letterOfAirline } from '../src/model/airline-letter.ts';
import { find, isIn, type Register, readRegister, rowsOn } from '../src/model/register.ts';
import { type OpenRegister, openRegister } from '../src/model/results.ts';
import { isOfPlayer, type UseOfForm } from '../src/model/submissions.ts';
import { addDays, dateOf, timeId } from '../src/model/time.ts';
import type { Files, LetterRow } from '../src/model/types.ts';
import { readFiles } from './read-files.ts';

const USER_ID: UseOfForm = 'playerUserId';

type Numbers = Readonly<Record<string, number>>;

interface Answers {
  readonly fleet: Numbers;
  readonly hubs: Numbers;
  readonly totalRoutes: number;
}

/** One test airline. Only the owner and the comparison use its cause and its correct letters. */
export interface GradingCase extends Answers {
  readonly id: string;
  readonly cause: string;
  readonly country: string;
  readonly airlineType: string;
  /** The facts that a person usually finds on the internet. */
  readonly facts?: readonly string[];
  /** The hubs of other airlines in the register. */
  readonly others?: readonly Numbers[];
  /** The last submission. An answer that is missing did not change. */
  readonly previous?: Partial<Answers> & { readonly days: number };
  /** The identifiers of the correct letters. An area that is missing has the highest letter, and `null` is not important. */
  readonly areas: Readonly<Record<string, string | null>>;
}

const FILE = '.claude/skills/correct-grading/test-airlines.json';
const ID = 'test';

export const readCases = (): readonly GradingCase[] =>
  JSON.parse(readFileSync(FILE, 'utf8')).airlines;

/** The tables must also apply on the dates of the previous submissions. Thus, the test is after today. */
export function testDate(): string {
  const days = readCases().map(({ previous }) => previous?.days ?? 0);
  return addDays(dateOf(new Date().toISOString()), Math.max(...days) + 1);
}

const withoutRecords = (): Files =>
  new Map([...readFiles('.')].filter(([path]) => !isIn('records', path)));

export const readTables = (): Register => readRegister(withoutRecords()).register;

const firstOf = <Item extends { readonly sequence: number }>(items: readonly Item[]): Item => {
  const [first] = items.toSorted((a, b) => a.sequence - b.sequence);
  if (first === undefined) throw new Error('A table has no rows.');
  return first;
};

export const highestLetter = (register: Register, date: string): LetterRow =>
  firstOf(rowsOn(register, 'letters', date));

/** The identifier of the letter of the airline, from the letters of its areas. */
export function letterFrom(
  register: Register,
  areas: Readonly<Record<string, string>>,
  date: string,
): string | undefined {
  const letters = rowsOn(register, 'letters', date);
  const given = Object.entries(areas).map(([areaId, letterId]) => {
    if (!letters.some(({ id }) => id === letterId))
      throw new Error(`There is no letter "${letterId}" (${areaId}).`);
    return { areaId, letterId, notes: [] };
  });
  return letterOfAirline(register, { areas: given, acceptedAt: date })?.id;
}

/** The areas that apply to a test airline. */
export const areasOf = (register: Register, { previous }: GradingCase, date: string) =>
  rowsOn(register, 'areas', date).filter((area) => previous || !area.needsPreviousSubmission);

/** Puts the test airline and the other airlines in the register. */
export function openCase(item: GradingCase): OpenRegister {
  const files = new Map(withoutRecords());
  const { register } = readRegister(files);
  const date = testDate();
  const start = addDays(date, -(item.previous ? item.previous.days : 1));
  const staffId = rowsOn(register, 'staff', start)[0]?.id;
  const change = { at: `${start}T08:00Z`, staffId, cause: 'Test' };
  const letterId = highestLetter(register, start).id;
  const write = (path: string, record: object) =>
    files.set(`records/${path}.json`, JSON.stringify({ schemaVersion: 1, ...record }));

  // The form gives an example of the number. Thus, the format stays correct if it changes.
  const example = rowsOn(register, 'form', date).find(({ use }) => use === USER_ID)?.example[0];
  const addAirline = (id: string, index = 0) => {
    const statusChanges = [
      { statusId: firstOf(rowsOn(register, 'statuses', start)).id, ...change },
    ];
    const tierChanges = [{ tierId: firstOf(rowsOn(register, 'tiers', start)).id, ...change }];
    const discordUserId = String(BigInt(example ?? '') + BigInt(index));
    const player = {
      discordName: id,
      discordUserId,
      startDate: start,
      statusChanges,
      tierChanges,
      timeAway: [],
    };
    write(`players/${id}`, { id, ...player });
    write(`airlines/${id}`, { id, playerId: id, startDate: start, statusChanges });
  };
  const addSubmission = (airlineId: string, day: string, { fleet, hubs, totalRoutes }: Answers) => {
    const sentAt = `${day}T09:00Z`;
    const id = `${airlineId}-${timeId(sentAt)}`;
    // The form table gives the questions. Thus, the test airlines stay correct if a question changes.
    const ofUses: Readonly<Record<string, unknown>> = {
      airlineName: airlineId,
      country: item.country,
      fleet: Object.entries(fleet).map(([aircraftId, number]) => ({ aircraftId, number })),
      hubs: Object.entries(hubs).map(([airportId, dailyMovements]) => ({
        airportId,
        dailyMovements,
      })),
      routes: totalRoutes,
    };
    const answers = Object.fromEntries(
      rowsOn(register, 'form', sentAt)
        .filter(({ use, necessary }) => !isOfPlayer(use) && (necessary || use in ofUses))
        .map(({ id: question, use, type, example: [text = ''] }) => [
          question,
          ofUses[use] ??
            (type === 'airlineType' ? item.airlineType : type === 'number' ? Number(text) : text),
        ]),
    );
    write(`submissions/${airlineId}/${timeId(sentAt)}`, {
      id,
      airlineId,
      sentAt,
      staffId,
      answers,
    });
    return id;
  };
  const addRating = (airlineId: string, answers: Answers) => {
    const submissionId = addSubmission(airlineId, start, answers);
    const acceptedAt = `${start}T10:00Z`;
    const areas = rowsOn(register, 'areas', start)
      .filter((area) => !area.needsPreviousSubmission)
      .map(({ id }) => ({ areaId: id, letterId, notes: [] }));
    const evaluation = { submissionId, acceptedAt, staffId, areas, afterAirlineId: null };
    const id = `${airlineId}-${timeId(acceptedAt)}`;
    write(`evaluations/${airlineId}/${timeId(acceptedAt)}`, { id, ...evaluation, sources: [] });
  };

  addAirline(ID);
  if (item.previous) addRating(ID, { ...item, ...item.previous });
  addSubmission(ID, date, item);
  for (const [index, hubs] of (item.others ?? []).entries()) {
    addAirline(`other-${index + 1}`, index + 1);
    addRating(`other-${index + 1}`, { ...item, hubs });
  }
  return openRegister(files, date);
}

/** The text and the values that a person examines. They do not contain the correct letters. */
export function describeCase(item: GradingCase) {
  const { register, results } = openCase(item);
  const textOf = (kind: 'aircraft' | 'airports' | 'countries' | 'airline-types', id: string) =>
    find(register, kind, id)?.label ?? id;
  return {
    problems: results.problems,
    form: {
      country: textOf('countries', item.country),
      airlineType: textOf('airline-types', item.airlineType),
      fleet: Object.entries(item.fleet).map(
        ([id, number]) => `${number} ${textOf('aircraft', id)}`,
      ),
      hubs: Object.entries(item.hubs).map(
        ([id, number]) => `${textOf('airports', id)} (${id}): ${number}`,
      ),
      totalRoutes: item.totalRoutes,
    },
    facts: item.facts ?? [],
    date: results.date,
    newProfile: results.airlines.get(ID)?.newProfile ?? null,
    conflicts: results.conflicts,
  };
}
