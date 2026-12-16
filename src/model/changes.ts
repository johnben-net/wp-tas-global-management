// The differences between a submission and the previous submission of the same airline.
import { isSameValue } from './compare.ts';
import { divide } from './numbers.ts';
import { entries, find, type Register } from './register.ts';
import { fleetSizeIn, movementsIn, routesIn } from './submissions.ts';
import { dateOf, daysBetween } from './time.ts';
import type { Submission } from './types.ts';

/** One part of an answer, before and after. A part that is new or that stopped has one empty side. */
export interface PartChange {
  readonly before: unknown;
  readonly after: unknown;
}

export interface TotalChange {
  readonly before: number | null;
  readonly after: number | null;
  /** The value after the change, divided by the value before it. */
  readonly quotient: number | null;
}

export interface SubmissionChanges {
  readonly previousSubmissionId: string;
  readonly days: number;
  readonly fleetSize: TotalChange;
  readonly movements: TotalChange;
  readonly routes: TotalChange;
  readonly answers: readonly {
    readonly questionId: string;
    readonly parts: readonly PartChange[];
  }[];
}

function compareTotals(before: number | null, after: number | null): TotalChange {
  return { before, after, quotient: divide(after, before) };
}

/** Compares 2 lists. If the list has a `uniqueField`, 2 items with the same value in it are one part that changed. */
function compareLists(
  before: readonly unknown[],
  after: readonly unknown[],
  uniqueField: string | undefined,
): PartChange[] {
  const byKey = (items: readonly unknown[]) =>
    new Map(
      items.map((item) => {
        const fields = item as Readonly<Record<string, unknown>>;
        const key = uniqueField ? fields[uniqueField] : Object.entries(fields).sort();
        return [JSON.stringify(key), item];
      }),
    );
  const [previous, next] = [byKey(before), byKey(after)];
  return [...new Set([...previous.keys(), ...next.keys()])]
    .map((key) => ({ before: previous.get(key) ?? null, after: next.get(key) ?? null }))
    .filter((part) => !isSameValue(part.before, part.after));
}

function compareAnswers(register: Register, questionId: string, before: unknown, after: unknown) {
  if (isSameValue(before, after)) return [];
  if (!Array.isArray(before ?? []) || !Array.isArray(after ?? [])) return [{ before, after }];
  const type = find(register, 'form', questionId)?.type;
  const uniqueField = register.schemas.get(`/answer-types/${type}`)?.uniqueField;
  return compareLists(
    (before ?? []) as unknown[],
    (after ?? []) as unknown[],
    uniqueField as string | undefined,
  );
}

/** Gives no result for the first submission of an airline. */
export function examineChanges(
  register: Register,
  submission: Submission,
): SubmissionChanges | null {
  const previous = entries(register, 'submissions')
    .map(({ value }) => value)
    .filter(
      ({ airlineId, sentAt }) => airlineId === submission.airlineId && sentAt < submission.sentAt,
    )
    .sort((a, b) => (a.sentAt < b.sentAt ? -1 : 1))
    .at(-1);
  if (previous === undefined) return null;
  const compare = (read: (register: Register, submission: Submission) => number | null) =>
    compareTotals(read(register, previous), read(register, submission));
  const questionIds = new Set([
    ...Object.keys(previous.answers),
    ...Object.keys(submission.answers),
  ]);
  return {
    previousSubmissionId: previous.id,
    days: daysBetween(dateOf(previous.sentAt), dateOf(submission.sentAt)),
    fleetSize: compare(fleetSizeIn),
    movements: compare(movementsIn),
    routes: compare(routesIn),
    answers: [...questionIds]
      .map((questionId) => ({
        questionId,
        parts: compareAnswers(
          register,
          questionId,
          previous.answers[questionId] ?? null,
          submission.answers[questionId] ?? null,
        ),
      }))
      .filter(({ parts }) => parts.length > 0),
  };
}
