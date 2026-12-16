// The checks that a schema cannot do, because they compare different items.
import { entries, find, type Register, readRegister } from './register.ts';
import { appliesAt, timeId } from './time.ts';
import type { Evaluation, Files, FormRow, Item, Problem, Row, Submission } from './types.ts';

type Check = (register: Register) => Problem[];

/** The uses that the model reads. One question must have each of these uses. */
const USES_OF_THE_MODEL = ['playerName', 'airlineName', 'country', 'fleet', 'hubs'];

function notUnique<T>(values: readonly T[]): T[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

const checkSequences: Check = (register) =>
  (['letters', 'statuses', 'tiers'] as const).flatMap((kind) => {
    const rows = entries(register, kind);
    return notUnique(rows.map(({ value }) => value.sequence)).map((sequence) => ({
      path: rows[0]?.path ?? kind,
      message: `The sequence number ${sequence} is in the table 2 times.`,
    }));
  });

const checkForm: Check = (register) => {
  const form = entries(register, 'form').filter(({ value }) => value.endDate === null);
  const path = form[0]?.path ?? 'tables/form.json';
  const uses = form.map(({ value }) => value.use).filter((use) => use !== 'showOnly');
  return [
    ...notUnique(uses).map((use) => `More than one question has the use "${use}".`),
    ...USES_OF_THE_MODEL.filter((use) => !uses.includes(use)).map(
      (use) => `No question has the use "${use}".`,
    ),
    ...form
      .filter(({ value }) => !register.checker.has(`answer-types/${value.type}`))
      .map(({ value }) => `There is no schema for the type "${value.type}".`),
  ].map((message) => ({ path, message }));
};

/** The identifier and the location that a record must have. Most records use only their identifier. */
function expectedName(register: Register, kind: string, value: Item): { id: string; name: string } {
  const withTime = (airlineId: string | undefined, time: string) => ({
    id: `${airlineId}-${timeId(time)}`,
    name: `${airlineId}/${timeId(time)}`,
  });
  if (kind === 'submissions') {
    const { airlineId, sentAt } = value as Submission;
    return withTime(airlineId, sentAt);
  }
  if (kind === 'evaluations') {
    const { submissionId, acceptedAt } = value as Evaluation;
    return withTime(find(register, 'submissions', submissionId)?.airlineId, acceptedAt);
  }
  return { id: value.id, name: value.id };
}

const checkLocations: Check = (register) =>
  [...register.items].flatMap(([kind, items]) =>
    [...items.values()]
      .filter(({ path }) => path.startsWith('records/'))
      .flatMap(({ path, value }) => {
        const item = value as Item;
        const { id, name } = expectedName(register, kind, item);
        const location = `records/${kind}/${name}.json`;
        return [
          ...(item.id === id ? [] : [`The identifier must be "${id}".`]),
          ...(path === location ? [] : [`The location must be ${location}.`]),
        ].map((message) => ({ path, message }));
      }),
  );

/** The questions that a submission must answer. The player record keeps the name of the player. */
function questionsFor(register: Register, submission: Submission): FormRow[] {
  return entries(register, 'form')
    .map(({ value }) => value)
    .filter((row) => row.use !== 'playerName' && appliesAt(row, submission.sentAt));
}

const checkAnswers: Check = (register) =>
  entries(register, 'submissions').flatMap(({ path, value }) => {
    const questions = new Map(questionsFor(register, value).map((row) => [row.id, row]));
    const messages = [
      ...(questions.size === 0 ? ['No question applied on this date.'] : []),
      ...[...questions.values()]
        .filter((row) => row.necessary && !(row.id in value.answers))
        .map((row) => `The answer to "${row.label}" is missing.`),
      ...Object.entries(value.answers).flatMap(([id, answer]) => {
        const row = questions.get(id);
        if (row === undefined) return [`The question "${id}" did not apply on this date.`];
        return register.checker
          .check(`answer-types/${row.type}`, answer, value.sentAt)
          .map((text) => `${id}: ${text}`);
      }),
    ];
    return messages.map((message) => ({ path, message }));
  });

/** The areas that an evaluation must have, and the areas that it can have. */
function areasFor(register: Register, evaluation: Evaluation) {
  const rows = entries(register, 'areas')
    .map(({ value }) => value)
    .filter((row) => appliesAt(row, evaluation.acceptedAt));
  const submission = find(register, 'submissions', evaluation.submissionId);
  const previous = entries(register, 'submissions')
    .map(({ value }) => value)
    .filter((other) => other.airlineId === submission?.airlineId)
    .filter((other) => other.sentAt < (submission?.sentAt ?? ''))
    .map((other) => other.id);
  // A previous submission can come into the register after this evaluation. Then, Claude did not see it.
  const isKnown = entries(register, 'evaluations').some(
    ({ value }) =>
      previous.includes(value.submissionId) && value.acceptedAt < evaluation.acceptedAt,
  );
  const ids = (useChanges: boolean) =>
    rows.filter((row) => useChanges || !row.needsPreviousSubmission).map((row) => row.id);
  return { necessary: ids(isKnown), possible: ids(previous.length > 0) };
}

const checkAreas: Check = (register) =>
  entries(register, 'evaluations').flatMap(({ path, value }) => {
    const { necessary, possible } = areasFor(register, value);
    const given = value.areas.map((area) => area.areaId);
    return [
      ...necessary.filter((id) => !given.includes(id)).map((id) => `The area "${id}" is missing.`),
      ...given
        .filter((id) => !possible.includes(id))
        .map((id) => `The area "${id}" does not apply.`),
      ...notUnique(given).map((id) => `The area "${id}" is in the evaluation 2 times.`),
    ].map((message) => ({ path, message }));
  });

const checkPositions: Check = (register) =>
  entries(register, 'evaluations')
    .filter(
      ({ value }) =>
        value.position.afterAirlineId !== null &&
        value.position.afterAirlineId ===
          find(register, 'submissions', value.submissionId)?.airlineId,
    )
    .map(({ path }) => ({
      path,
      message: 'An airline cannot have a position after the same airline.',
    }));

const checkPeriods: Check = (register) => {
  const rows = [...register.items.values()]
    .flatMap((items) => [...items.values()])
    .filter(({ path }) => !path.startsWith('records/'))
    .map(({ path, value }) => ({ path, periods: [value as Row] }));
  const players = entries(register, 'players').map(({ path, value }) => ({
    path,
    periods: value.timeAway,
  }));
  return [...rows, ...players]
    .filter(({ periods }) =>
      periods.some(({ startDate, endDate }) => endDate !== null && endDate < startDate),
    )
    .map(({ path }) => ({ path, message: 'An end date is before its start date.' }));
};

const checkAcceptedTimes: Check = (register) =>
  entries(register, 'evaluations')
    .filter(({ value }) => {
      const submission = find(register, 'submissions', value.submissionId);
      return submission !== undefined && value.acceptedAt < submission.sentAt;
    })
    .map(({ path }) => ({ path, message: 'The evaluation is before its submission.' }));

const checkAuditTimes: Check = (register) =>
  entries(register, 'audits')
    .filter(({ value }) => value.result !== null && value.result.at < value.startedAt)
    .map(({ path }) => ({ path, message: 'The result is before the start of the audit.' }));

/** The last change is the applicable one. Thus, the changes must be in the sequence of their times. */
const checkChangeTimes: Check = (register) => {
  const isInSequence = (changes: readonly { readonly at: string }[]) =>
    changes.every((change, index) => index === 0 || (changes[index - 1]?.at ?? '') <= change.at);
  const message = 'The changes are not in the sequence of their times.';
  return [
    ...entries(register, 'players').filter(
      ({ value }) => !isInSequence(value.statusChanges) || !isInSequence(value.tierChanges),
    ),
    ...entries(register, 'airlines').filter(({ value }) => !isInSequence(value.statusChanges)),
  ].map(({ path }) => ({ path, message }));
};

const CHECKS: readonly Check[] = [
  checkSequences,
  checkForm,
  checkLocations,
  checkAnswers,
  checkAreas,
  checkPositions,
  checkPeriods,
  checkAcceptedTimes,
  checkAuditTimes,
  checkChangeTimes,
];

/** Gives all problems in the register. An empty result tells you that all data is correct. */
export function checkRegister(files: Files): Problem[] {
  const { register, problems } = readRegister(files);
  return [...problems, ...CHECKS.flatMap((check) => check(register))];
}
