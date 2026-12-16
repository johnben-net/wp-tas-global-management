import type { Row } from './types.ts';

/** Tells if a row applies on the date of a time. The row does not apply on its end date. */
export function appliesAt(row: Row, time: string): boolean {
  const date = time.slice(0, 10);
  return row.startDate <= date && !stoppedAt(row, time);
}

export function stoppedAt(row: Row, time: string): boolean {
  return row.endDate !== null && row.endDate <= time.slice(0, 10);
}

/** "2026-12-15T14:30Z" becomes "20261215t1430". */
export function timeId(time: string): string {
  return time.replace(/[-:Z]/g, '').toLowerCase();
}
