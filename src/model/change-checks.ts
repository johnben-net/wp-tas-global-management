// The checks of a pull request from a staff member.
import { isSameValue } from './compare.ts';
import { type Label, messageFor } from './labels.ts';
import { findPlaces, readRatings } from './ratings.ts';
import {
  entries,
  find,
  isIn,
  kindOf,
  pathOf,
  type Register,
  readRegister,
  rowsInSequence,
  rowsOn,
} from './register.ts';
import { TIME_FIELDS } from './schema.ts';
import { countedAirlines, tierOf } from './status.ts';
import { dateOf } from './time.ts';
import type { Files, Problem, StaffRow } from './types.ts';

export interface PullRequest {
  readonly before: Files;
  readonly after: Files;
  /** All files that the pull request changes. This includes files that are not data. */
  readonly changedPaths: readonly string[];
  readonly gitHubAccount: string;
  /** The time of the check, for example "2026-12-15T14:30Z". */
  readonly now: string;
}

type ChangeRule = 'never' | 'once' | 'addOnly' | 'free';
type Fields = Readonly<Record<string, unknown>>;

interface Context {
  readonly request: PullRequest;
  readonly before: Register;
  readonly after: Register;
  readonly staff: StaffRow;
}

/** The fields that connect a record to its player, and the kind of the item in each field. */
const CONNECTIONS = [
  ['playerId', 'players'],
  ['airlineId', 'airlines'],
  ['submissionId', 'submissions'],
] as const;

/** The player that a record is about. */
function playerOf(register: Register, kind: string, value: Fields): string | undefined {
  if (kind === 'players') return String(value.id);
  for (const [field, nextKind] of CONNECTIONS) {
    const id = value[field];
    if (typeof id !== 'string') continue;
    const next = register.items.get(nextKind)?.get(id)?.value as Fields | undefined;
    return next && playerOf(register, nextKind, next);
  }
  return undefined;
}

/** Finds all values of some fields, at all levels of a value. */
function valuesOf(names: readonly string[], value: unknown): unknown[] {
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([name, part]) =>
    names.includes(name) ? [part] : valuesOf(names, part),
  );
}

/** Tells if the only differences are empty fields that get a value. */
function fillsEmptyFields(before: unknown, after: unknown): boolean {
  if (isSameValue(before, after)) return true;
  if (typeof before !== 'object' || typeof after !== 'object') return false;
  if (before === null || after === null) return false;
  const [previous, next] = [before as Fields, after as Fields];
  return (
    isSameValue(Object.keys(previous).sort(), Object.keys(next).sort()) &&
    Object.keys(previous).every(
      (name) => previous[name] === null || isSameValue(previous[name], next[name]),
    )
  );
}

function readRecord(text: string): Fields | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null ? (value as Fields) : undefined;
  } catch {
    return undefined;
  }
}

/** Compares one field. Gives the new parts, or a message if the rule does not let the field change. */
function compareField(
  label: Label,
  rule: ChangeRule,
  before: unknown,
  after: unknown,
): unknown[] | string {
  if (rule === 'free') return [after];
  if (rule === 'once' && (before ?? null) === null) return [after];
  if (rule === 'addOnly' && Array.isArray(before ?? []) && Array.isArray(after)) {
    const previous = (before ?? []) as unknown[];
    const isCorrect =
      after.length >= previous.length &&
      previous.every((item, index) => fillsEmptyFields(item, after[index]));
    if (isCorrect) return after.filter((item, index) => !isSameValue(item, previous[index]));
    return label('previousItemIsDifferent');
  }
  return label('fieldCannotChange');
}

function compareRecord({ label, schemas }: Register, kind: string, before: Fields, after: Fields) {
  const schema: Fields | undefined = schemas.get(`/records/${kind}`);
  const properties = (schema?.properties ?? {}) as Record<string, { change?: ChangeRule }>;
  const added: unknown[] = [];
  const messages: string[] = [];
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (isSameValue(before[name], after[name])) continue;
    // A field without a rule in its schema cannot change.
    const result = compareField(
      label,
      properties[name]?.change ?? 'never',
      before[name],
      after[name],
    );
    if (typeof result === 'string') messages.push(messageFor(label, name, result));
    else added.push(...result);
  }
  return { added, messages };
}

/** A new player or airline starts with the first status, and a new player starts with the first tier. */
function checkStart(register: Register, value: Fields, now: string): string[] {
  const starts = [
    ['statusChanges', 'statusId', 'statuses'],
    ['tierChanges', 'tierId', 'tiers'],
  ] as const;
  return starts.flatMap(([field, idField, kind]) => {
    const changes = value[field] as Fields[] | undefined;
    if (changes === undefined) return [];
    const [first] = rowsInSequence(register, kind, now);
    if (changes.length === 1 && changes[0]?.[idField] === first?.id) return [];
    const { label } = register;
    return [messageFor(label, field, label('startIsNotCorrect', { id: first?.id ?? '' }))];
  });
}

function isAboutStaffMember(path: string, value: Fields, { before, after, staff }: Context) {
  const { kind } = kindOf(path);
  const name = kind === 'players' ? String(value.discordName).toLowerCase() : undefined;
  if (name === staff.discordName.toLowerCase()) return true;
  const players = [playerOf(after, kind, value), playerOf(before, kind, value)];
  return staff.playerId !== null && players.includes(staff.playerId);
}

function checkRecord(path: string, context: Context): Problem[] {
  const { after, request, staff } = context;
  const { label } = after;
  const { kind } = kindOf(path);
  const oldText = request.before.get(path);
  const newText = request.after.get(path);
  if (newText === undefined) return [{ path, message: label('recordIsRemoved') }];

  const value = readRecord(newText);
  if (value === undefined) return [{ path, message: label('recordIsNotCorrect') }];
  const { added, messages } =
    oldText === undefined
      ? { added: [value], messages: checkStart(after, value, request.now) }
      : compareRecord(after, kind, readRecord(oldText) ?? {}, value);

  if (valuesOf(['staffId'], added).some((id) => id !== staff.id))
    messages.push(label('staffMemberIsDifferent'));
  if (valuesOf(TIME_FIELDS, added).some((time) => typeof time !== 'string' || time > request.now))
    messages.push(label('timeIsAfterCheck'));
  // A player can tell the staff before they stop. Thus, only the start of `timeAway` can be a later date.
  const dates = [...valuesOf(['endDate'], added), oldText === undefined ? value.startDate : null];
  if (dates.some((date) => typeof date === 'string' && date > dateOf(request.now)))
    messages.push(label('dateIsAfterCheck'));
  if (playerOf(after, kind, value) === undefined) messages.push(label('playerIsNotKnown'));
  if (isAboutStaffMember(path, value, context)) messages.push(label('recordIsAboutStaffMember'));
  return messages.map((message) => ({ path, message }));
}

function checkMaximum({ before, after, request }: Context): Problem[] {
  const date = dateOf(request.now);
  return entries(after, 'players').flatMap(({ path, value: player }) => {
    const previous = countedAirlines(before, player.id, date).map((airline) => airline.id);
    const airlines = countedAirlines(after, player.id, date);
    const maximum = tierOf(after, player, date)?.maximumAirlines ?? 0;
    const hasNew = airlines.some((airline) => !previous.includes(airline.id));
    if (!hasNew || airlines.length <= maximum) return [];
    const message = after.label('airlinesAreMoreThanMaximum', {
      number: airlines.length,
      maximum,
    });
    return [{ path, message }];
  });
}

/** A new evaluation must have a correct position, and must not change the position of a previous one. */
function checkPositions({ before, after, request }: Context): Problem[] {
  const findProblems = (register: Register) =>
    findPlaces(register, readRatings(register), dateOf(request.now)).problems;
  const previous = new Set(findProblems(before).map(({ path }) => path));
  const message = after.label('previousPositionIsDifferent');
  return findProblems(after)
    .filter(({ path }) => !previous.has(path))
    .map((problem) => (request.before.has(problem.path) ? { ...problem, message } : problem));
}

/** An evaluation of a previous submission must not replace the evaluation of a newer submission. */
function checkSubmissions({ after, request }: Context): Problem[] {
  const { submissions } = readRatings(after);
  return entries(after, 'evaluations')
    .filter(({ path }) => !request.before.has(path))
    .filter(({ value: { submissionId } }) => {
      const airlineId = find(after, 'submissions', submissionId)?.airlineId ?? '';
      return submissions.get(airlineId)?.at(-1)?.id !== submissionId;
    })
    .map(({ path }) => ({
      path,
      message: after.label('submissionIsNotNewest'),
    }));
}

/** The list of changed files can show a removed file and a new file as one change. Thus, also compare all the files. */
function changedPathsOf({ before, after, changedPaths }: PullRequest): string[] {
  const paths = new Set([...before.keys(), ...after.keys()]);
  const different = [...paths].filter((path) => before.get(path) !== after.get(path));
  return [...new Set([...changedPaths, ...different])];
}

/** Use this after `checkRegister`, when the register of the pull request has no problems. */
export function checkPullRequest(request: PullRequest): Problem[] {
  const { register: before } = readRegister(request.before);
  // Read the staff table before the change. Thus, a new person cannot use a row that the pull request adds.
  const account = request.gitHubAccount.toLowerCase();
  const staff = rowsOn(before, 'staff', request.now).find(
    (row) => row.gitHubAccount.toLowerCase() === account,
  );
  if (staff === undefined)
    return [{ path: pathOf('staff'), message: before.label('accountIsNotStaffMember') }];
  if (staff.isOwner) return [];

  const paths = changedPathsOf(request);
  const other = paths.filter((path) => !(isIn('records', path) && path.endsWith('.json')));
  if (other.length > 0)
    return other.map((path) => ({ path, message: before.label('onlyOwnerCanChange') }));

  const { register: after } = readRegister(request.after);
  const context: Context = { request, before, after, staff };
  return [
    ...paths.flatMap((path) => checkRecord(path, context)),
    ...checkMaximum(context),
    ...checkPositions(context),
    ...checkSubmissions(context),
  ];
}
