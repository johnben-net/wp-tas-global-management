// The format of a date. The label table gives the parts, their sequence, and the language.
import { FIXED_SPACE } from '../constants.ts';
import { type Label, namesInText, putValues } from './labels.ts';

type Options = Readonly<Intl.DateTimeFormatOptions>;

/** The parts that the format can contain. The browser finds each one for the language. */
const PARTS = {
  day: { day: 'numeric' },
  dayWithZero: { day: '2-digit' },
  month: { month: 'short' },
  fullMonth: { month: 'long' },
  monthNumber: { month: 'numeric' },
  monthNumberWithZero: { month: '2-digit' },
  year: { year: 'numeric' },
  shortYear: { year: '2-digit' },
} as const satisfies Readonly<Record<string, Options>>;

/** In some languages, the name of a month is different if the date also has a day. */
const FULL_DATE: Options = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };

export const PARTS_OF_DATE: readonly string[] = Object.keys(PARTS);

/** The parts in the format that this module does not know. */
export const unknownPartsIn = (format: string): string[] =>
  namesInText(format).filter((part) => !PARTS_OF_DATE.includes(part));

/** "2027-03-10" or "2027-03-10T08:00Z" becomes "10 Mar 2027". A date stays on one line. */
export function makeDateText(label: Label): (time: string) => string {
  const parts = Object.entries(PARTS).map(([name, options]) => {
    // The name of the option is also the type of the part.
    const [type] = Object.keys(options);
    const format = new Intl.DateTimeFormat(label('language'), { ...FULL_DATE, ...options });
    const textOf = (date: Date) =>
      format.formatToParts(date).find((part) => part.type === type)?.value ?? '';
    return [name, textOf] as const;
  });
  // Put the values in the text of the table. The label function does not know the parts.
  const format = label('dateFormat');
  return (time) => {
    const date = new Date(time);
    const values = Object.fromEntries(parts.map(([name, textOf]) => [name, textOf(date)]));
    return putValues(format, values).replaceAll(' ', FIXED_SPACE);
  };
}
