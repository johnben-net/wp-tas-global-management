// The format of numbers and dates. A value that is missing becomes "Not given".
import type { TotalChange } from '../model/changes.ts';
import { useLabel } from './labels.ts';

const LANGUAGE = 'en-US';
const NUMBER = new Intl.NumberFormat(LANGUAGE);
const DECIMAL = new Intl.NumberFormat(LANGUAGE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const PERCENT = new Intl.NumberFormat(LANGUAGE, { style: 'percent' });
const SMALL_PERCENT = new Intl.NumberFormat(LANGUAGE, {
  style: 'percent',
  maximumFractionDigits: 1,
});
const CHANGE = new Intl.NumberFormat(LANGUAGE, { signDisplay: 'exceptZero' });
const PERCENT_CHANGE = new Intl.NumberFormat(LANGUAGE, {
  style: 'percent',
  signDisplay: 'exceptZero',
});
const MONTH = new Intl.DateTimeFormat(LANGUAGE, { month: 'short', timeZone: 'UTC' });

/** Usually a full percent. Near 0% and 100% it also has one decimal, because these limits are important. */
function percentText(value: number): string {
  const isNearLimit = [0, 1].some((limit) => Math.abs(value - limit) < 0.01);
  return (isNearLimit ? SMALL_PERCENT : PERCENT).format(value);
}

/** "2027-03-10" or "2027-03-10T08:00Z" becomes "10 Mar 2027". A date stays on one line. */
function dateText(text: string): string {
  const date = new Date(text);
  return [date.getUTCDate(), MONTH.format(date), date.getUTCFullYear()].join('\u00a0');
}

export interface Texts {
  number(value: number | null): string;
  decimal(value: number | null): string;
  percent(value: number | null): string;
  /** The share of an airline after its name. It is empty if there is no share. */
  share(value: number | null): string;
  date(value: string | null): string;
  change(value: number | null): string;
  /** Empty if there is no previous value. */
  totalChange(value: TotalChange): string;
}

export function useTexts(): Texts {
  const label = useLabel();
  const orNotGiven =
    <T>(show: (value: T) => string) =>
    (value: T | null) =>
      value === null ? label('notGiven') : show(value);
  return {
    number: orNotGiven((value: number) => NUMBER.format(value)),
    decimal: orNotGiven((value: number) => DECIMAL.format(value)),
    percent: orNotGiven(percentText),
    share: (value) => (value === null ? '' : percentText(value)),
    date: orNotGiven(dateText),
    change: orNotGiven((value: number) => CHANGE.format(value)),
    totalChange({ before, quotient }) {
      if (before === null) return '';
      const values = { before: NUMBER.format(before) };
      return quotient === null
        ? label('changeFrom', values)
        : label('percentFrom', { ...values, change: PERCENT_CHANGE.format(quotient - 1) });
    },
  };
}
