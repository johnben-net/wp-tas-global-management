// The format of numbers and dates. A value that is missing becomes "Not given".
import { PERCENT } from '../constants.ts';
import type { TotalChange } from '../model/changes.ts';
import { makeDateText } from '../model/date-format.ts';
import type { Values } from '../model/labels.ts';
import { limitOf } from '../model/limits.ts';
import type { Register } from '../model/register.ts';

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
  /** A number of items, for example "8 airlines". The 2 identifiers are the labels for one item and for more. */
  numberOf(value: number, oneId: string, moreId: string, values?: Values): string;
}

/** The label table gives the language and the format of a date. The limit table gives the decimals. */
export function makeTexts(register: Register): Texts {
  const { label } = register;
  const formatOf = (options: Intl.NumberFormatOptions = {}) => {
    const format = new Intl.NumberFormat(label('language'), options);
    return (value: number) => format.format(value);
  };
  const decimals = limitOf(register, 'decimals')?.value ?? 0;
  const distance = (limitOf(register, 'decimalPercent')?.value ?? 0) / PERCENT;
  const numberText = formatOf();
  // Each language has its rule. For example, French also uses the name of one item for 0.
  const forms = new Intl.PluralRules(label('language'));
  const isOne = (value: number) => forms.select(value) === 'one';
  const fullPercentText = formatOf({ style: 'percent' });
  const smallPercentText = formatOf({ style: 'percent', maximumFractionDigits: decimals });
  const percentChangeText = formatOf({ style: 'percent', signDisplay: 'exceptZero' });

  /** Usually a full number. Near 0% and 100% it also has decimals, because these limits are important. */
  const percentText = (value: number) => {
    const isNearLimit = [0, 1].some((limit) => Math.abs(value - limit) < distance);
    return isNearLimit ? smallPercentText(value) : fullPercentText(value);
  };
  const orNotGiven =
    <T>(show: (value: T) => string) =>
    (value: T | null) =>
      value === null ? label('notGiven') : show(value);
  return {
    number: orNotGiven(numberText),
    decimal: orNotGiven(
      formatOf({ minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    ),
    percent: orNotGiven(percentText),
    share: (value) => (value === null ? '' : percentText(value)),
    date: orNotGiven(makeDateText(label)),
    change: orNotGiven(formatOf({ signDisplay: 'exceptZero' })),
    totalChange({ before, quotient }) {
      if (before === null) return '';
      const values = { before: numberText(before) };
      return quotient === null
        ? label('changeFrom', values)
        : label('percentFrom', { ...values, change: percentChangeText(quotient - 1) });
    },
    numberOf: (value, oneId, moreId, values) =>
      label(isOne(value) ? oneId : moreId, { ...values, number: numberText(value) }),
  };
}
