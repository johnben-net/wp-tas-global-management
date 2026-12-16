// The checks that a schema cannot do, because they compare different items.
import { entries, find, type Register, readRegister } from './register.ts';
import { TYPES_OF_USES } from './submissions.ts';
import { appliesAt, timeId } from './time.ts';
import type { Evaluation, Files, FormRow, Item, Problem, Row, Submission } from './types.ts';

type Check = (register: Register) => Problem[];

/** The uses that the model reads. One question must have each of these uses. */
const USES_OF_THE_MODEL = ['playerName', 'airlineName', 'country', 'fleet', 'hubs'];

/** The limits that the model and the views read. */
const NECESSARY_LIMITS = [
  'ratingMonths',
  'correctionMonths',
  'removalMonths',
  'awayMonths',
  'listRows',
  'runwayMovements',
];

function notUnique<T>(values: readonly T[]): T[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

const checkSequences: Check = (register) =>
  (['letters', 'levels', 'statuses', 'tiers', 'pages'] as const).flatMap((kind) => {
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
    // A question that stops continues to be in previous submissions. Thus, examine it also.
    ...entries(register, 'form')
      .filter(({ value }) => (TYPES_OF_USES[value.use] ?? value.type) !== value.type)
      .map(({ value }) => `${value.id}: The type must be "${TYPES_OF_USES[value.use]}".`),
  ].map((message) => ({ path, message }));
};

/** Each airport must have one level. Thus, only the last level has no maximum. */
const checkLevels: Check = (register) => {
  const rows = entries(register, 'levels')
    .map(({ value }) => value)
    .filter(({ endDate }) => endDate === null)
    .sort((a, b) => a.sequence - b.sequence);
  const last = rows.findIndex(({ maximum }) => maximum === null);
  const limits = rows.map(({ measure, maximum }) => `${maximum} of ${measure}`);
  return [
    ...(last !== -1 && last === rows.length - 1
      ? []
      : ['Only the last level must have no maximum.']),
    ...notUnique(limits).map((maximum) => `2 levels have the maximum ${maximum}.`),
  ].map((message) => ({ path: 'tables/levels.json', message }));
};

const checkLimits: Check = (register) =>
  NECESSARY_LIMITS.filter((id) => find(register, 'limits', id)?.endDate !== null).map((id) => ({
    path: 'tables/limits.json',
    message: `The limit "${id}" is necessary.`,
  }));

/** The identifier and the location that a record must have. Most records use only their identifier. */
function expectedName(
  register: Register,
  kind: string,
  value: Item,
): { id: string; name: string } | undefined {
  const withTime = (airlineId: string, time: string) => ({
    id: `${airlineId}-${timeId(time)}`,
    name: `${airlineId}/${timeId(time)}`,
  });
  if (kind === 'submissions') {
    const { airlineId, sentAt } = value as Submission;
    return withTime(airlineId, sentAt);
  }
  if (kind === 'evaluations') {
    const { submissionId, acceptedAt } = value as Evaluation;
    const submission = find(register, 'submissions', submissionId);
    return submission && withTime(submission.airlineId, acceptedAt);
  }
  return { id: value.id, name: value.id };
}

const checkLocations: Check = (register) =>
  [...register.items].flatMap(([kind, items]) =>
    [...items.values()]
      .filter(({ path }) => path.startsWith('records/'))
      .flatMap(({ path, value }) => {
        const item = value as Item;
        const expected = expectedName(register, kind, item);
        // If its submission is defective, the name of the evaluation is not known.
        if (expected === undefined) return [];
        const { id, name } = expected;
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
const checkAreas: Check = (register) => {
  const submissions = entries(register, 'submissions').map(({ value }) => value);
  const ofAirlines = Map.groupBy(submissions, ({ airlineId }) => airlineId);
  const firstTimes = new Map<string, string>();
  for (const { value } of entries(register, 'evaluations')) {
    const first = firstTimes.get(value.submissionId);
    if (first === undefined || value.acceptedAt < first)
      firstTimes.set(value.submissionId, value.acceptedAt);
  }
  return entries(register, 'evaluations').flatMap(({ path, value }) => {
    const rows = entries(register, 'areas')
      .map((entry) => entry.value)
      .filter((row) => appliesAt(row, value.acceptedAt));
    const submission = find(register, 'submissions', value.submissionId);
    const previous = (ofAirlines.get(submission?.airlineId ?? '') ?? []).filter(
      (other) => other.sentAt < (submission?.sentAt ?? ''),
    );
    // A previous submission can come into the register after this evaluation. Then, Claude did not see it.
    const isKnown = previous.some(
      ({ id }) => (firstTimes.get(id) ?? value.acceptedAt) < value.acceptedAt,
    );
    const ids = (useChanges: boolean) =>
      rows.filter((row) => useChanges || !row.needsPreviousSubmission).map((row) => row.id);
    const given = value.areas.map((area) => area.areaId);
    const possible = ids(previous.length > 0);
    return [
      ...ids(isKnown)
        .filter((id) => !given.includes(id))
        .map((id) => `The area "${id}" is missing.`),
      ...given
        .filter((id) => !possible.includes(id))
        .map((id) => `The area "${id}" does not apply.`),
      ...notUnique(given).map((id) => `The area "${id}" is in the evaluation 2 times.`),
    ].map((message) => ({ path, message }));
  });
};

/** The notes are the only cause that an evaluation keeps. Thus, a low letter without a note has no cause. */
const checkNotes: Check = (register) =>
  entries(register, 'evaluations').flatMap(({ path, value }) => {
    const letters = entries(register, 'letters')
      .map((entry) => entry.value)
      .filter((row) => appliesAt(row, value.acceptedAt))
      .sort((a, b) => a.sequence - b.sequence);
    return value.areas
      .filter(({ letterId, notes }) => letterId !== letters[0]?.id && notes.length === 0)
      .map(({ areaId }) => ({
        path,
        message: `The area "${areaId}" must have a note, because its letter is not the highest one.`,
      }));
  });

const checkPositions: Check = (register) =>
  entries(register, 'evaluations')
    .filter(
      ({ value }) =>
        value.afterAirlineId !== null &&
        value.afterAirlineId === find(register, 'submissions', value.submissionId)?.airlineId,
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
  checkLevels,
  checkLimits,
  checkLocations,
  checkAnswers,
  checkAreas,
  checkNotes,
  checkPositions,
  checkPeriods,
  checkAcceptedTimes,
  checkAuditTimes,
  checkChangeTimes,
];

/** Gives all problems, and the register without its defective records. Thus, one record cannot stop the others. */
export function readCorrectRegister(files: Files): { register: Register; problems: Problem[] } {
  const { register, problems: readProblems } = readRegister(files);
  const problems = [...readProblems, ...CHECKS.flatMap((check) => check(register))];
  const defective = new Set(problems.map(({ path }) => path));
  const isCorrect = ({ path }: { path: string }) =>
    !path.startsWith('records/') || !defective.has(path);
  const items = [...register.items].map(
    ([kind, ofKind]) =>
      [kind, new Map([...ofKind].filter(([, entry]) => isCorrect(entry)))] as const,
  );
  return { register: { ...register, items: new Map(items) }, problems };
}

/** Gives all problems in the register. An empty result tells you that all data is correct. */
export function checkRegister(files: Files): Problem[] {
  return readCorrectRegister(files).problems;
}
