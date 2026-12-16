// Shows the calculated values. Examples:
//   node tools/show.ts airline steppe-air
//   node tools/show.ts places --drafts FOLDER
// The folder contains records that are not in the register, for example FOLDER/records/players/bo.json.
import { parseArgs } from 'node:util';
import { calculate, type Results } from '../src/model/results.ts';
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
const results = calculate(files, new Date().toISOString().slice(0, 10));
const value = VIEWS[view]?.(results, id);

showProblems(results.problems);
if (drafts?.size === 0) {
  console.error(`There are no drafts in ${values.drafts}.`);
  process.exitCode = 1;
} else if (value === undefined) {
  const names = Object.keys(VIEWS).join(', ');
  console.error(`There are no values for "${view} ${id}". You can use: ${names}.`);
  process.exitCode = 1;
} else {
  const round = (_: string, part: unknown) =>
    typeof part === 'number' && !Number.isInteger(part) ? Number(part.toPrecision(4)) : part;
  console.log(JSON.stringify({ date: results.date, [view]: value }, round, 2));
}
