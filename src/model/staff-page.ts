// The staff list as its page shows it.
import { type AirlineItem, describeAirline } from './airline-item.ts';
import { putValues } from './labels.ts';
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
  readonly cause: StaffCause;
  readonly causeText: string;
  readonly player: Named;
  readonly airline: AirlineItem | null;
  readonly startDate: string;
  readonly lastDate: string | null;
  /** The days until the last date. */
  readonly remainingDays: number | null;
  /** The remaining days, divided by all days from the start of the correction time to the last date. */
  readonly remainingPart: number | null;
  readonly decisionText: string;
  /** The tier and the status after the decision. */
  readonly tier: Named | null;
  readonly status: Named | null;
  /** The airport that does not have sufficient capacity. */
  readonly airport: Named | null;
}

/** The status that the airlines and players in use have. */
const activeStatusOf = ({ register, results }: OpenRegister) =>
  firstStatus(register, results.date, ({ isUsedForTier }) => isUsedForTier);

function describeItem(open: OpenRegister, item: StaffItem): StaffLine {
  const { register, results } = open;
  const { cause, playerId, airlineId, airportId, auditId, startDate, firstDate, lastDate } = item;
  const airline = airlineId === null ? undefined : results.airlines.get(airlineId);
  const audit = auditId === null ? undefined : find(register, 'audits', auditId);
  const remainingDays = lastDate === null ? null : Math.max(0, daysBetween(results.date, lastDate));
  const days = firstDate === null || lastDate === null ? null : daysBetween(firstDate, lastDate);
  const part = divide(remainingDays, days);
  const tier = item.tierId === null ? null : nameOf(register, 'tiers', item.tierId);
  const status = item.statusId === null ? null : nameOf(register, 'statuses', item.statusId);
  const airport = airportId === null ? null : nameOf(register, 'airports', airportId);
  const notGiven = register.label('notGiven');
  const row = find(register, 'causes', cause);
  const values = {
    outOfDate: register.label('outOfDate'),
    activeStatus: activeStatusOf(open)?.label ?? notGiven,
    tier: tier?.label ?? notGiven,
    status: status?.label ?? notGiven,
    airport: airport?.id ?? notGiven,
    from: audit?.fromAirportId ?? notGiven,
    to: audit?.toAirportId ?? notGiven,
  };
  return {
    id: [cause, playerId, airlineId, airportId, auditId].join(' '),
    cause,
    causeText: row ? putValues(row.label, values) : cause,
    player: { id: playerId, label: results.players.get(playerId)?.discordName ?? playerId },
    airline: airline ? describeAirline(open, airline) : null,
    startDate,
    lastDate,
    remainingDays,
    // The correction time can start after this date.
    remainingPart: part === null ? null : Math.min(1, part),
    decisionText: row ? register.label(row.decisionId, values) : cause,
    tier,
    status,
    airport,
  };
}

export interface ReportLine extends Problem {
  readonly id: string;
}

export interface StaffPage {
  readonly date: string;
  /** The number of decisions and corrections. */
  readonly number: number;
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
    decisions,
    corrections,
    // A file can have the same message 2 times.
    report: problems.map((problem, index) => ({ ...problem, id: String(index) })),
  };
}
