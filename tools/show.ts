// Shows the calculated values. Examples:
//   node tools/show.ts airline steppe-air
//   node tools/show.ts places --drafts FOLDER
// The folder contains records that are not in the register, for example FOLDER/records/players/bo.json.
import { parseArgs } from 'node:util';
import { listOf } from '../src/model/labels.ts';
import { valueOfLimit } from '../src/model/limits.ts';
import { openRegister, type Results } from '../src/model/results.ts';
import { dateOf } from '../src/model/time.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const VIEWS: Readonly<Record<string, (results: Results, id: string) => unknown>> = {
  airline: ({ airlines }, id) => airlines.get(id),
  player: ({ players }, id) => players.get(id),
  airport: ({ airports }, id) => airports.get(id),
  conflicts: ({ conflicts }) => conflicts,
  country: ({ countries }, id) => countries.get(id),
  places: ({ letters }) => letters,
  staffList: ({ staffList }) => staffList,
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { drafts: { type: 'string' } },
});
const [view = '', id = ''] = positionals;
const drafts = values.drafts === undefined ? undefined : readFiles(values.drafts);
const files = new Map([...readFiles('.'), ...(drafts ?? [])]);
const { register, results } = openRegister(files, dateOf(new Date().toISOString()));
const value = VIEWS[view]?.(results, id);

showProblems(register.label, results.problems);
if (drafts?.size === 0) {
  console.error(register.label('draftsAreMissing', { folder: values.drafts ?? '' }));
  process.exitCode = 1;
} else if (value === undefined) {
  const views = listOf(register.label, Object.keys(VIEWS));
  console.error(register.label('valuesAreMissing', { item: `${view} ${id}`, views }));
  process.exitCode = 1;
} else {
  const digits = valueOfLimit(register, 'toolDigits');
  const round = (_: string, part: unknown) =>
    typeof part === 'number' && !Number.isInteger(part) ? Number(part.toPrecision(digits)) : part;
  console.log(JSON.stringify({ date: results.date, [view]: value }, round, 2));
}
