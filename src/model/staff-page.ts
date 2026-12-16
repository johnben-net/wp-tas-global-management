// The staff list as its page shows it.
import { type AirlineItem, describeAirline } from './airline-list.ts';
import { type Named, nameOf } from './names.ts';
import { divide } from './numbers.ts';
import { find } from './register.ts';
import type { OpenRegister } from './results.ts';
import type { StaffCause, StaffItem } from './staff-list.ts';
import { firstStatus } from './status.ts';
import { daysBetween } from './time.ts';
import type { Problem } from './types.ts';

export interface StaffLine {
  readonly id: string;
  /** The identifier is also the one of its label. */
  readonly cause: StaffCause;
  readonly player: Named;
  readonly airline: AirlineItem | null;
  readonly startDate: string;
  readonly lastDate: string | null;
  /** The days until the last date. */
  readonly remainingDays: number | null;
  /** The remaining days, divided by all days from the start of the correction time to the last date. */
  readonly remainingPart: number | null;
  /** The identifier of the label for the decision. */
  readonly decision: string;
  /** The tier and the status after the decision. */
  readonly tier: Named | null;
  readonly status: Named | null;
  /** The airport that does not have sufficient capacity. */
  readonly airport: Named | null;
  /** The route of an audit. */
  readonly route: { readonly from: string; readonly to: string } | null;
}

/** The decision for each cause. If a cause is missing, the type check shows an error. */
const DECISIONS: Readonly<Record<StaffCause, string>> = {
  ratingIsOutOfDate: 'changeAirline',
  ratingIsNotSufficient: 'changeTier',
  tooManyAirlines: 'selectAirlines',
  airportIsFull: 'examineAirline',
  evaluationIsMissing: 'examineAirline',
  noActiveAirline: 'changePlayer',
  playerIsInactive: 'changeTier',
  airlineIsInactive: 'changeAirline',
  higherTierIsPossible: 'examineTier',
  auditHasNoResult: 'completeAudit',
};

function describeItem(open: OpenRegister, item: StaffItem): StaffLine {
  const { register, results } = open;
  const { cause, playerId, airlineId, airportId, auditId, startDate, firstDate, lastDate } = item;
  const airline = airlineId === null ? undefined : results.airlines.get(airlineId);
  const audit = auditId === null ? undefined : find(register, 'audits', auditId);
  const remainingDays = lastDate === null ? null : Math.max(0, daysBetween(results.date, lastDate));
  const days = firstDate === null || lastDate === null ? null : daysBetween(firstDate, lastDate);
  const part = divide(remainingDays, days);
  return {
    id: [cause, playerId, airlineId, airportId, auditId].join(' '),
    cause,
    player: { id: playerId, label: results.players.get(playerId)?.discordName ?? playerId },
    airline: airline ? describeAirline(open, airline) : null,
    startDate,
    lastDate,
    remainingDays,
    // The correction time can start after this date.
    remainingPart: part === null ? null : Math.min(1, part),
    decision: DECISIONS[cause],
    tier: item.tierId === null ? null : nameOf(register, 'tiers', item.tierId),
    status: item.statusId === null ? null : nameOf(register, 'statuses', item.statusId),
    airport: airportId === null ? null : nameOf(register, 'airports', airportId),
    route: audit ? { from: audit.fromAirportId, to: audit.toAirportId } : null,
  };
}

export interface ReportLine extends Problem {
  readonly id: string;
}

export interface StaffPage {
  readonly date: string;
  /** The number of decisions and corrections. */
  readonly number: number;
  /** The status that the airlines and players in use have. */
  readonly activeStatus: Named | null;
  /** The decisions that the staff can make. */
  readonly decisions: readonly StaffLine[];
  /** The problems that a player has time to correct. */
  readonly corrections: readonly StaffLine[];
  readonly report: readonly ReportLine[];
}

export function describeStaffPage(open: OpenRegister): StaffPage {
  const { date, staffList, problems } = open.results;
  const linesOf = (isInList: (item: StaffItem) => boolean) =>
    staffList.filter(isInList).map((item) => describeItem(open, item));
  const decisions = linesOf(({ canDecide }) => canDecide);
  // If the time is complete, but there is no decision, the staff must first examine a new form. The
  // decisions contain an item for this form.
  const corrections = linesOf(
    ({ canDecide, lastDate }) => !canDecide && lastDate !== null && date <= lastDate,
  );
  return {
    date,
    number: decisions.length + corrections.length,
    activeStatus: firstStatus(open.register, date, ({ isUsedForTier }) => isUsedForTier) ?? null,
    decisions,
    corrections,
    // A file can have the same message 2 times.
    report: problems.map((problem, index) => ({ ...problem, id: String(index) })),
  };
}
