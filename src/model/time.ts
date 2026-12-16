import { MILLISECONDS_IN_DAY } from '../constants.ts';
import type { Row } from './types.ts';

/** Tells if a row applies on the date of a time. The row does not apply on its end date. */
export function appliesAt(row: Row, time: string): boolean {
  return row.startDate <= dateOf(time) && !stoppedAt(row, time);
}

export function stoppedAt(row: Row, time: string): boolean {
  return row.endDate !== null && row.endDate <= dateOf(time);
}

/** "2026-12-15T14:30Z" becomes "20261215t1430". */
export function timeId(time: string): string {
  return time.replace(/[-:Z]/g, '').toLowerCase();
}

/** A time when a player is not there. The player is back on the end date. */
export interface Period {
  readonly startDate: string;
  readonly endDate: string;
}

export function dateOf(time: string): string {
  return time.replace(/T.*/, '');
}

/** "2026-12-15T14:30:05.120Z" becomes "2026-12-15T14:30Z". The records use this format. */
export function minuteOf(time: string): string {
  return time.replace(/:\d+\.\d+Z$/, 'Z');
}

export function addDays(date: string, days: number): string {
  return dateOf(new Date(Date.parse(date) + days * MILLISECONDS_IN_DAY).toISOString());
}

/** Finds the date when a condition started. The condition continues from that date until `date`. */
export function startOf(
  changeDates: readonly string[],
  date: string,
  isTrue: (date: string) => boolean,
): string {
  const previousDates = changeDates.filter((other) => other <= date).sort();
  const lastFalse = previousDates.findLastIndex((other) => !isTrue(other));
  return previousDates[lastFalse + 1] ?? date;
}

export function daysBetween(first: string, last: string): number {
  return (Date.parse(last) - Date.parse(first)) / MILLISECONDS_IN_DAY;
}

export function lastOf(first: string, ...others: readonly string[]): string {
  return [first, ...others].sort().at(-1) ?? first;
}

/** Gives the same day in a subsequent month, or the last day of that month. */
export function addMonths(date: string, months: number): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return dateOf(new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString());
}

/** Gives the last date of a time in months. The days in `timeAway` do not count. */
export function lastDateOf(from: string, months: number, timeAway: readonly Period[]): string {
  let last = addMonths(from, months);
  let next = addDays(from, 1);
  const periods = [...timeAway].sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
  for (const { startDate, endDate } of periods) {
    const first = lastOf(next, startDate);
    if (first > last) break;
    if (endDate <= first) continue;
    last = addDays(last, daysBetween(first, endDate));
    next = endDate;
  }
  return last;
}

/** Tells if a time in months is complete on a date. A time of 0 months is always complete. */
export function isComplete(
  from: string,
  months: number,
  timeAway: readonly Period[],
  date: string,
): boolean {
  return months === 0 || lastDateOf(from, months, timeAway) < date;
}

/** Counts the months that are complete on a date. */
export function completeMonths(from: string, timeAway: readonly Period[], date: string): number {
  let months = 0;
  while (isComplete(from, months + 1, timeAway, date)) months += 1;
  return months;
}
