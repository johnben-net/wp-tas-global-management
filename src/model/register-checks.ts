// The checks that a schema cannot do, because they compare different items.

import { PARTS_OF_DATE, unknownPartsIn } from './date-format.ts';
import { gatesOf } from './gates.ts';
import { listOf, messageFor } from './labels.ts';
import { LIMITS, limitOf } from './limits.ts';
import {
  allInSequence,
  entries,
  find,
  isIn,
  pathOf,
  type Register,
  readRegister,
  rowsInSequence,
  rowsOn,
} from './register.ts';
import { isOfPlayer, typeOfUse, USES } from './submissions.ts';
import { GATE_TABLES } from './terminals.ts';
import { timeId } from './time.ts';
import type {
  Evaluation,
  Files,
  FormRow,
  Item,
  LevelRow,
  Problem,
  Row,
  Submission,
  TerminalRow,
} from './types.ts';

type Check = (register: Register) => Problem[];

function notUnique<T>(values: readonly T[]): T[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

const checkSequences: Check = (register) =>
  (['letters', 'levels', 'statuses', 'tiers', 'pages', 'layers', 'panels'] as const).flatMap(
    (kind) =>
      notUnique(entries(register, kind).map(({ value }) => value.sequence)).map((sequence) => ({
        path: pathOf(kind),
        message: register.label('sequenceIsNotUnique', { sequence }),
      })),
  );

const checkForm: Check = (register) => {
  const { label } = register;
  const form = entries(register, 'form').filter(({ value }) => value.endDate === null);
  // More than one question can have a use that the model does not read.
  const uses = form.map(({ value }) => value.use).filter((use) => use in USES);
  return [
    ...notUnique(uses).map((use) => label('useIsNotUnique', { use })),
    ...Object.entries(USES)
      .filter(([use, { isNecessary }]) => isNecessary && !uses.includes(use))
      .map(([use]) => label('useIsMissing', { use })),
    ...form
      .filter(({ value }) => !register.checker.has(`answer-types/${value.type}`))
      .map(({ value }) => label('typeHasNoSchema', { type: value.type })),
    // A question that stops continues to be in previous submissions. Thus, examine it also.
    ...entries(register, 'form')
      .filter(({ value }) => (typeOfUse(value.use) ?? value.type) !== value.type)
      .map(({ value: { id, use } }) =>
        messageFor(label, id, label('typeIsNotCorrect', { type: typeOfUse(use) ?? '' })),
      ),
  ].map((message) => ({ path: pathOf('form'), message }));
};

/** One person is one player. If not, a person could have more airlines than the maximum of their tier. */
const checkPlayers: Check = (register) => {
  const players = entries(register, 'players');
  const ids = notUnique(players.map(({ value }) => value.discordUserId));
  return players
    .filter(({ value }) => ids.includes(value.discordUserId))
    .map(({ path }) => ({ path, message: register.label('playerIsNotUnique') }));
};

/** All links to one item must open the same page. */
const checkPages: Check = (register) => {
  const pages = entries(register, 'pages').filter(({ value }) => value.endDate === null);
  return notUnique(pages.flatMap(({ value }) => value.opens)).map((kind) => ({
    path: pathOf('pages'),
    message: register.label('pageIsNotUnique', { kind }),
  }));
};

/** Each airport must have one level. Thus, only the last level has no maximum. */
const checkLevels: Check = (register) => {
  const rows = allInSequence(register, 'levels').filter(({ endDate }) => endDate === null);
  const last = rows.findIndex(({ maximum }) => maximum === null);
  const isSame = (a: LevelRow, b: LevelRow) => a.maximum === b.maximum;
  return [
    ...(last !== -1 && last === rows.length - 1 ? [] : [register.label('lastLevelHasMaximum')]),
    ...rows
      .filter((row, index) => rows.findIndex((other) => isSame(row, other)) !== index)
      .map(({ maximum }) => register.label('maximumIsNotUnique', { maximum: String(maximum) })),
  ].map((message) => ({ path: pathOf('levels'), message }));
};

const checkLimits: Check = (register) =>
  LIMITS.filter((id) => limitOf(register, id)?.endDate !== null).map((id) => ({
    path: pathOf('limits'),
    message: register.label('limitIsNecessary', { id }),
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
      .filter(({ path }) => isIn('records', path))
      .flatMap(({ path, value }) => {
        const item = value as Item;
        const expected = expectedName(register, kind, item);
        // If its submission is defective, the name of the evaluation is not known.
        if (expected === undefined) return [];
        const { id, name } = expected;
        const location = `records/${kind}/${name}.json`;
        return [
          ...(item.id === id ? [] : [register.label('identifierIsNotCorrect', { id })]),
          ...(path === location ? [] : [register.label('locationIsNotCorrect', { location })]),
        ].map((message) => ({ path, message }));
      }),
  );

/** The questions that a submission must answer. */
function questionsFor(register: Register, submission: Submission): FormRow[] {
  return rowsOn(register, 'form', submission.sentAt).filter(({ use }) => !isOfPlayer(use));
}

const checkAnswers: Check = (register) => {
  const { label } = register;
  return entries(register, 'submissions').flatMap(({ path, value }) => {
    const questions = new Map(questionsFor(register, value).map((row) => [row.id, row]));
    const messages = [
      ...(questions.size === 0 ? [label('noQuestionApplied')] : []),
      ...[...questions.values()]
        .filter((row) => row.necessary && !(row.id in value.answers))
        .map((row) => label('answerIsMissing', { question: row.label })),
      ...Object.entries(value.answers).flatMap(([id, answer]) => {
        const row = questions.get(id);
        if (row === undefined) return [label('questionDidNotApply', { id })];
        return register.checker
          .check(`answer-types/${row.type}`, answer, value.sentAt)
          .map((text) => messageFor(label, id, text));
      }),
    ];
    return messages.map((message) => ({ path, message }));
  });
};

/** The areas that an evaluation must have, and the areas that it can have. */
const checkAreas: Check = (register) => {
  const { label } = register;
  const submissions = entries(register, 'submissions').map(({ value }) => value);
  const ofAirlines = Map.groupBy(submissions, ({ airlineId }) => airlineId);
  const firstTimes = new Map<string, string>();
  for (const { value } of entries(register, 'evaluations')) {
    const first = firstTimes.get(value.submissionId);
    if (first === undefined || value.acceptedAt < first)
      firstTimes.set(value.submissionId, value.acceptedAt);
  }
  return entries(register, 'evaluations').flatMap(({ path, value }) => {
    const rows = rowsOn(register, 'areas', value.acceptedAt);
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
        .map((id) => label('areaIsMissing', { id })),
      ...given
        .filter((id) => !possible.includes(id))
        .map((id) => label('areaDoesNotApply', { id })),
      ...notUnique(given).map((id) => label('areaIsNotUnique', { id })),
    ].map((message) => ({ path, message }));
  });
};

/** The notes are the only cause that an evaluation keeps. Thus, a low letter without a note has no cause. */
const checkNotes: Check = (register) =>
  entries(register, 'evaluations').flatMap(({ path, value }) => {
    const [highest] = rowsInSequence(register, 'letters', value.acceptedAt);
    return value.areas
      .filter(({ letterId, notes }) => letterId !== highest?.id && notes.length === 0)
      .map(({ areaId }) => ({
        path,
        message: register.label('noteIsMissing', { id: areaId }),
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
      message: register.label('positionIsNotCorrect'),
    }));

/** The map shows a part below its terminal. If the terminal does not apply, the part does not show. */
function isPartOf(part: TerminalRow, terminal: TerminalRow): boolean {
  const appliesLonger =
    terminal.endDate === null || (part.endDate !== null && part.endDate <= terminal.endDate);
  return (
    terminal.airportId === part.airportId &&
    terminal.terminalId === null &&
    terminal.startDate <= part.startDate &&
    appliesLonger
  );
}

const checkTerminals: Check = (register) =>
  entries(register, 'terminals')
    .filter(({ value }) => {
      const { terminalId } = value;
      const terminal = terminalId === null ? undefined : find(register, 'terminals', terminalId);
      return terminal !== undefined && !isPartOf(value, terminal);
    })
    .map(({ path, value }) => ({
      path,
      message: register.label('terminalIsNotCorrect', { id: value.id }),
    }));

const gateEntries = (register: Register) => GATE_TABLES.flatMap((kind) => entries(register, kind));

const checkGateGroups: Check = (register) =>
  gateEntries(register).flatMap(({ path, value: { id, gates } }) =>
    gates
      .filter((group) => gatesOf(group).length === 0)
      .map((group) => ({
        path,
        message: register.label('gatesAreNotInSequence', { id, ...group }),
      })),
  );

/** One claim of a gate must refer to only one terminal. A row that stopped can have the same gates as a new one. */
const checkGates: Check = (register) => {
  const open = gateEntries(register).filter(({ value }) => value.endDate === null);
  const ofAirports = Map.groupBy(
    open,
    ({ value }) => find(register, 'terminals', value.id)?.airportId ?? '',
  );
  return [...ofAirports].flatMap(([id, rows]) => {
    const gates = rows.flatMap(({ path, value }) =>
      value.gates.flatMap(gatesOf).map((gate) => ({ path, gate })),
    );
    const copies = notUnique(gates.map(({ gate }) => gate));
    return copies.map((gate) => ({
      path: gates.findLast((other) => other.gate === gate)?.path ?? '',
      message: register.label('gateIsNotUnique', { id, gate }),
    }));
  });
};

const checkPeriods: Check = (register) => {
  const rows = [...register.items.values()]
    .flatMap((items) => [...items.values()])
    .filter(({ path }) => !isIn('records', path))
    .map(({ path, value }) => ({ path, periods: [value as Row] }));
  const players = entries(register, 'players').map(({ path, value }) => ({
    path,
    periods: value.timeAway,
  }));
  return [...rows, ...players]
    .filter(({ periods }) =>
      periods.some(({ startDate, endDate }) => endDate !== null && endDate < startDate),
    )
    .map(({ path }) => ({ path, message: register.label('endIsBeforeStart') }));
};

const checkAcceptedTimes: Check = (register) =>
  entries(register, 'evaluations')
    .filter(({ value }) => {
      const submission = find(register, 'submissions', value.submissionId);
      return submission !== undefined && value.acceptedAt < submission.sentAt;
    })
    .map(({ path }) => ({ path, message: register.label('evaluationIsBeforeSubmission') }));

const checkAuditTimes: Check = (register) =>
  entries(register, 'audits')
    .filter(({ value }) => value.result !== null && value.result.at < value.startedAt)
    .map(({ path }) => ({ path, message: register.label('resultIsBeforeAudit') }));

/** The last change is the applicable one. Thus, the changes must be in the sequence of their times. */
const checkChangeTimes: Check = (register) => {
  const isInSequence = (changes: readonly { readonly at: string }[]) =>
    changes.every((change, index) => index === 0 || (changes[index - 1]?.at ?? '') <= change.at);
  const message = register.label('changesAreNotInSequence');
  return [
    ...entries(register, 'players').filter(
      ({ value }) => !isInSequence(value.statusChanges) || !isInSequence(value.tierChanges),
    ),
    ...entries(register, 'airlines').filter(({ value }) => !isInSequence(value.statusChanges)),
  ].map(({ path }) => ({ path, message }));
};

/** The browser cannot show a number or a date if the code of the language is not correct. */
const checkLanguage: Check = (register) => {
  try {
    Intl.getCanonicalLocales(register.label('language'));
    return [];
  } catch {
    return [{ path: pathOf('labels'), message: register.label('languageIsNotCorrect') }];
  }
};

const checkDateFormat: Check = ({ label }) =>
  unknownPartsIn(label('dateFormat')).map((part) => ({
    path: pathOf('labels'),
    message: label('datePartIsNotCorrect', { part, parts: listOf(label, PARTS_OF_DATE) }),
  }));

const CHECKS: readonly Check[] = [
  checkLanguage,
  checkDateFormat,
  checkSequences,
  checkForm,
  checkPlayers,
  checkPages,
  checkLevels,
  checkLimits,
  checkLocations,
  checkAnswers,
  checkAreas,
  checkNotes,
  checkPositions,
  checkTerminals,
  checkGateGroups,
  checkGates,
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
  const isCorrect = ({ path }: { path: string }) => !isIn('records', path) || !defective.has(path);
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
