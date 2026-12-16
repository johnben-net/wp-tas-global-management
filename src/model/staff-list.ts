// The airlines and players for which a decision can be necessary.
import type { AirportConflict } from './airport-conflicts.ts';
import { examineAirlines, examinePlayer, tiersOn } from './clipper.ts';
import { limitOf } from './limits.ts';
import { conditionOn, type Ratings, ratingOn, submissionWithoutEvaluation } from './ratings.ts';
import { entries, find, type Register, rowsOn } from './register.ts';
import {
  airlinesOf,
  applicableStatus,
  changesUntil,
  firstStatus,
  statusOf,
  tierOf,
  timeAwayOf,
} from './status.ts';
import { addDays, dateOf, isComplete, lastDateOf, lastOf, startOf } from './time.ts';
import type { Airline, Player, StatusRow } from './types.ts';

/** Each cause has its texts in the cause table. */
export type StaffCause =
  | 'ratingIsOutOfDate'
  | 'ratingIsNotSufficient'
  | 'tooManyAirlines'
  | 'airportIsFull'
  | 'evaluationIsMissing'
  | 'noActiveAirline'
  | 'playerIsInactive'
  | 'airlineIsInactive'
  | 'higherTierIsPossible'
  | 'auditHasNoResult';

export interface StaffItem {
  readonly cause: StaffCause;
  readonly playerId: string;
  readonly airlineId: string | null;
  readonly airportId: string | null;
  readonly auditId: string | null;
  /** The tier after the decision. It is empty if the decision is not about a tier. */
  readonly tierId: string | null;
  /** The status of the airline or the player after the decision. It is empty if the decision is not about a status. */
  readonly statusId: string | null;
  /** The date when the cause started. */
  readonly startDate: string;
  /** The date when the correction time started. It is empty if there is no correction time. */
  readonly firstDate: string | null;
  /** The last date when the player can correct the problem. It is empty if there is no correction time. */
  readonly lastDate: string | null;
  readonly canDecide: boolean;
}

interface Context {
  readonly register: Register;
  readonly ratings: Ratings;
  readonly conflicts: readonly AirportConflict[];
  readonly date: string;
}

type IsTrue = (date: string) => boolean;

function isRemoved(status: StatusRow | undefined): boolean {
  return status?.isInStaffList === false;
}

/** All dates on which a condition of a player or of their airlines can change. */
function changeDatesOf({ register, ratings }: Context, player: Player): string[] {
  const airlines = airlinesOf(register, player.id);
  const tiers = entries(register, 'tiers').map(({ value }) => value);
  const ofRatings = airlines.flatMap(({ id }) => ratings.ofAirlines.get(id) ?? []);
  const submissions = airlines.flatMap(({ id }) => ratings.submissions.get(id) ?? []);
  const timeAway = timeAwayOf(register, player);
  const ofPlayer = [...player.statusChanges, ...player.tierChanges].map(({ at }) => dateOf(at));
  const lastDates = [
    ...ofRatings.map(({ lastDate }) => lastDate),
    ...ofPlayer.flatMap((from) =>
      tiers.map(({ activeMonths }) => lastDateOf(from, activeMonths, timeAway)),
    ),
  ];
  return [
    ...ofPlayer,
    ...airlines.flatMap(({ statusChanges }) => statusChanges.map(({ at }) => dateOf(at))),
    ...ofRatings.map(({ evaluation }) => dateOf(evaluation.acceptedAt)),
    ...submissions.map(({ sentAt }) => dateOf(sentAt)),
    ...lastDates.map((last) => addDays(last, 1)),
    ...tiers.flatMap(({ startDate, endDate }) => [startDate, endDate]).filter((on) => on !== null),
  ];
}

/** The tier or the status after a decision. */
type After = Partial<Pick<StaffItem, 'tierId' | 'statusId'>>;
/** Most items do not have these fields. */
const EMPTY = { airportId: null, auditId: null, tierId: null, statusId: null };

/** The airline or the player is not in use, but it is in the staff list. */
const isStopped = (status: StatusRow) => !status.isUsedForTier && !isRemoved(status);

/** The player has time to correct these problems. */
function findProblems(context: Context, player: Player, changeDates: readonly string[]) {
  const { register, ratings, date } = context;
  const tierChange = changesUntil(player.tierChanges, date).at(-1);
  const limit = limitOf(register, 'correctionMonths');
  const timeAway = timeAwayOf(register, player);
  const examine = (
    cause: StaffCause,
    airlineId: string | null,
    isTrue: IsTrue,
    after: After = {},
  ): StaffItem[] => {
    if (!isTrue(date) || limit === undefined) return [];
    const startDate = startOf(changeDates, date, isTrue);
    // The time starts again after a tier change. It does not start before the limit applies.
    const firstDate = lastOf(startDate, limit.startDate, dateOf(tierChange?.at ?? startDate));
    const lastDate = lastDateOf(firstDate, limit.value, timeAway);
    // If the player sent a new form, the staff must examine it before they make a decision.
    const isWaiting =
      airlineId !== null && submissionWithoutEvaluation(ratings, airlineId, date) !== undefined;
    const canDecide = !isWaiting && isComplete(firstDate, limit.value, timeAway, date);
    const item = { ...EMPTY, ...after, cause, playerId: player.id, airlineId };
    return [{ ...item, startDate, firstDate, lastDate, canDecide }];
  };

  const isOutOfDate = (airline: Airline) => (on: string) =>
    applicableStatus(register, airline, on)?.getsPlace === true &&
    conditionOn(ratingOn(ratings, airline.id, on), on) === 'outOfDate';
  const isNotSufficient = (airline: Airline) => (on: string) =>
    tierOf(register, player, on)?.ratingsMustBeSufficient === true &&
    examineAirlines(register, ratings, player.id, on).some(
      ({ airlineId, isSufficient }) => airlineId === airline.id && !isSufficient,
    );
  const sequence = tierOf(register, player, date)?.sequence ?? 0;
  const tierBefore = tiersOn(register, date).findLast((tier) => tier.sequence < sequence);
  const statusId = firstStatus(register, date, isStopped)?.id ?? null;
  return [
    ...airlinesOf(register, player.id).flatMap((airline) => [
      ...examine('ratingIsOutOfDate', airline.id, isOutOfDate(airline), { statusId }),
      ...examine('ratingIsNotSufficient', airline.id, isNotSufficient(airline), {
        tierId: tierBefore?.id ?? null,
      }),
    ]),
    ...examine(
      'tooManyAirlines',
      null,
      (on) =>
        examineAirlines(register, ratings, player.id, on).length >
        (tierOf(register, player, on)?.maximumAirlines ?? 0),
      { statusId },
    ),
  ];
}

/** The staff can make these decisions immediately. */
function findDecisions(context: Context, player: Player, changeDates: readonly string[]) {
  const { register, ratings, date } = context;
  const months = limitOf(register, 'removalMonths')?.value;
  const timeAway = timeAwayOf(register, player);
  const examine = (
    cause: StaffCause,
    airlineId: string | null,
    afterMonths: number | undefined,
    isTrue: IsTrue,
    after: After = {},
  ): StaffItem[] => {
    if (afterMonths === undefined || !isTrue(date)) return [];
    const startDate = startOf(changeDates, date, isTrue);
    if (!isComplete(startDate, afterMonths, timeAway, date)) return [];
    const item = { ...EMPTY, ...after, cause, playerId: player.id, airlineId };
    return [{ ...item, startDate, firstDate: null, lastDate: null, canDecide: true }];
  };

  const [firstTier] = tiersOn(register, date);
  const hasTier = (tierOf(register, player, date)?.sequence ?? 0) > (firstTier?.sequence ?? 0);
  const canGoUp = (on: string) => {
    const { possibleTierId } = examinePlayer(register, ratings, player, on);
    const possible = possibleTierId === null ? undefined : find(register, 'tiers', possibleTierId);
    return (possible?.sequence ?? 0) > (tierOf(register, player, on)?.sequence ?? 0);
  };
  const needsEvaluation = (airline: Airline) => (on: string) =>
    applicableStatus(register, airline, on)?.getsPlace === true &&
    (ratingOn(ratings, airline.id, on) === undefined ||
      submissionWithoutEvaluation(ratings, airline.id, on) !== undefined);
  const isInactive = (airline: Airline) => (on: string) => {
    const status = applicableStatus(register, airline, on);
    return status !== undefined && isStopped(status);
  };
  return [
    ...examine(
      'noActiveAirline',
      null,
      0,
      (on) =>
        statusOf(register, player, on)?.isUsedForTier === true &&
        examineAirlines(register, ratings, player.id, on).length === 0,
      { statusId: firstStatus(register, date, isStopped)?.id ?? null },
    ),
    ...examine(
      'playerIsInactive',
      null,
      hasTier ? months : undefined,
      (on) => statusOf(register, player, on)?.isUsedForTier === false,
      { tierId: firstTier?.id ?? null },
    ),
    ...airlinesOf(register, player.id).flatMap((airline) => [
      ...examine('evaluationIsMissing', airline.id, 0, needsEvaluation(airline)),
      ...examine('airlineIsInactive', airline.id, months, isInactive(airline), {
        statusId: firstStatus(register, date, isRemoved)?.id ?? null,
      }),
    ]),
    ...examine('higherTierIsPossible', null, 0, canGoUp, {
      tierId: examinePlayer(register, ratings, player, date).possibleTierId,
    }),
  ];
}

/**
 * All airlines at the airport can correct the problem. After the last date, only an airline with more
 * than its fair share needs a new evaluation. An evaluation after that date includes the problem.
 */
function findFullAirports({ register, ratings, conflicts, date }: Context): StaffItem[] {
  return conflicts.flatMap((conflict) => {
    const { airportId, airlineId, excess, startDate, firstDate, lastDate } = conflict;
    const playerId = find(register, 'airlines', airlineId)?.playerId;
    if (playerId === undefined) return [];
    const canDecide = lastDate < date;
    const acceptedAt = ratingOn(ratings, airlineId, date)?.evaluation.acceptedAt ?? '';
    const isDecided = dateOf(acceptedAt) > lastDate;
    // If the player sent a new form, the list has an item for its evaluation.
    const isWaiting = submissionWithoutEvaluation(ratings, airlineId, date) !== undefined;
    if (canDecide && (excess === 0 || isDecided || isWaiting)) return [];
    const item = { ...EMPTY, cause: 'airportIsFull' as const, playerId, airlineId, airportId };
    return [{ ...item, startDate, firstDate, lastDate, canDecide }];
  });
}

function findAudits({ register, date }: Context): StaffItem[] {
  return entries(register, 'audits').flatMap(({ value: audit }) => {
    const airline = find(register, 'airlines', audit.airlineId);
    if (audit.result !== null || airline === undefined) return [];
    if (isRemoved(applicableStatus(register, airline, date))) return [];
    return [
      {
        ...EMPTY,
        cause: 'auditHasNoResult',
        playerId: airline.playerId,
        airlineId: airline.id,
        auditId: audit.id,
        startDate: dateOf(audit.startedAt),
        firstDate: null,
        lastDate: null,
        canDecide: true,
      },
    ];
  });
}

/** The items with the first last date are at the top. The items without a last date are at the end. */
export function makeStaffList(
  register: Register,
  ratings: Ratings,
  conflicts: readonly AirportConflict[],
  date: string,
): StaffItem[] {
  const context: Context = { register, ratings, conflicts, date };
  const items = entries(register, 'players').flatMap(({ value: player }) => {
    const changeDates = changeDatesOf(context, player);
    return [
      ...findProblems(context, player, changeDates),
      ...findDecisions(context, player, changeDates),
    ];
  });
  const key = ({ lastDate, startDate }: StaffItem) => `${lastDate ?? ''} ${startDate}`;
  // The cause table can stop a cause.
  const causes = new Set<string>(rowsOn(register, 'causes', date).map(({ id }) => id));
  return [...items, ...findFullAirports(context), ...findAudits(context)]
    .filter(({ cause }) => causes.has(cause))
    .sort(
      (a, b) =>
        Number(a.lastDate === null) - Number(b.lastDate === null) || (key(a) < key(b) ? -1 : 1),
    );
}
