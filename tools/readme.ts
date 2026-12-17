// The list of credits in `README.md`. It comes from the table of sources and from the file of the globe.
import { readFileSync } from 'node:fs';
import { nameComparison } from '../src/model/names.ts';
import { entries } from '../src/model/register.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { readFiles } from './read-files.ts';

export const README = 'README.md';
const GLOBE = 'maps/land.json';
/** The text between these 2 lines is the list. */
const LIST = /(?<=<!-- credits -->\n)[\s\S]*(?=<!-- end of credits -->)/;

interface Credit {
  readonly credit: string;
  readonly url: string;
}

/** Gives the text of the file with a new list of credits. */
export function withCredits(text: string): string {
  const { register } = readCorrectRegister(readFiles('.'));
  const compareNames = nameComparison(register);
  const globe: Credit = JSON.parse(readFileSync(GLOBE, 'utf8')).source;
  const lines = [...entries(register, 'sources').map(({ value }) => value), globe]
    .sort((a, b) => compareNames(a.credit, b.credit))
    .map(({ credit, url }) => register.label('creditLine', { credit, url }));
  return text.replace(LIST, ['', ...lines, '', ''].join('\n'));
}
