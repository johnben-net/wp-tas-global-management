// Shows the empty form and a completed example as one Markdown text for Discord.
// All questions, labels, and example answers come from the tables.
import { entries, type Register, readRegister, rowsOn } from '../src/model/register.ts';
import { appliesAt } from '../src/model/time.ts';
import type { FormRow, TableKinds } from '../src/model/types.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

/** If an answer is one row of a table, the form shows the labels of that table. */
function choicesOf(register: Register, type: string, date: string): string | null {
  const table = register.schemas.get(`/answer-types/${type}`)?.refersTo as keyof TableKinds;
  const labels = entries(register, table)
    .filter(({ path, value }) => path.startsWith('tables/') && appliesAt(value, date))
    .map(({ value }) => value.label);
  return labels.length === 0 ? null : labels.join(', ');
}

function emptyLine(register: Register, row: FormRow, date: string): string {
  const notes = [
    row.help,
    choicesOf(register, row.type, date),
    row.necessary ? null : 'voluntary',
  ].filter((note) => note !== null);
  return [`- **${row.label}:**`, ...notes.map((note) => `*(${note})*`)].join(' ');
}

/** An answer with more than one line becomes a list. */
function exampleLine({ label, example }: FormRow): string {
  const answer =
    example.length === 1 ? ` ${example[0]}` : example.map((line) => `\n  - ${line}`).join('');
  return `- **${label}:**${answer}`;
}

const date = new Date().toISOString().slice(0, 10);
const { register, problems } = readRegister(readFiles('.'));
const questions = rowsOn(register, 'form', date);

showProblems(problems);
console.log(
  [
    '## Airline form',
    '',
    ...questions.map((row) => emptyLine(register, row, date)),
    '',
    '## Example',
    '',
    ...questions.map(exampleLine),
  ].join('\n'),
);
