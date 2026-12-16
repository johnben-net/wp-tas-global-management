// Shows the empty form and a completed example as one Markdown text for Discord.
// All questions, labels, and example answers come from the tables.
import { listOf } from '../src/model/labels.ts';
import { entries, isIn, type Register, readRegister, rowsOn } from '../src/model/register.ts';
import { appliesAt, dateOf } from '../src/model/time.ts';
import type { FormRow, TableKinds } from '../src/model/types.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

/** If an answer is one row of a table, the form shows the labels of that table. */
function choicesOf(register: Register, type: string, date: string): string | null {
  const table = register.schemas.get(`/answer-types/${type}`)?.refersTo as keyof TableKinds;
  const labels = entries(register, table)
    .filter(({ path, value }) => isIn('tables', path) && appliesAt(value, date))
    .map(({ value }) => value.label);
  return labels.length === 0 ? null : listOf(register.label, labels);
}

function emptyLine(register: Register, row: FormRow, date: string): string {
  const { label } = register;
  const notes = [
    row.help,
    choicesOf(register, row.type, date),
    row.necessary ? null : label('voluntary'),
  ].flatMap((note) => note ?? []);
  return [
    label('formQuestion', { question: row.label }),
    ...notes.map((note) => label('formNote', { note })),
  ].join(' ');
}

/** An answer with more than one line becomes a list. */
function exampleLine({ label }: Register, { label: name, example }: FormRow): string {
  const question = label('formQuestion', { question: name });
  if (example.length === 1) return [question, ...example].join(' ');
  return [question, ...example.map((line) => label('formAnswer', { line }))].join('\n');
}

const date = dateOf(new Date().toISOString());
const { register, problems } = readRegister(readFiles('.'));
const questions = rowsOn(register, 'form', date);

showProblems(register.label, problems);
console.log(
  [
    register.label('formTitle'),
    '',
    ...questions.map((row) => emptyLine(register, row, date)),
    '',
    register.label('formExample'),
    '',
    ...questions.map((row) => exampleLine(register, row)),
  ].join('\n'),
);
