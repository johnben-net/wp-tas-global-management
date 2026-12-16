// Prepares the test airlines for a person or a Claude session that examines them, and compares their letters.
//   node tools/grading-test.ts prepare FOLDER
//   node tools/grading-test.ts compare RESULT.json RESULT.json
// A result is, for example, [{ "airline": 1, "areas": { "scale": "A", "fleet": "B" } }].
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rowsOn } from '../src/model/register.ts';
import {
  areasOf,
  describeCase,
  type GradingCase,
  highestLetter,
  letterFrom,
  readCases,
  readTables,
  testDate,
} from './grading-cases.ts';
import { showProblems } from './show-problems.ts';

type Letters = Readonly<Record<string, string>>;

const register = readTables();
const date = testDate();

function prepare(folder: string): void {
  mkdirSync(folder, { recursive: true });
  for (const [index, item] of readCases().entries()) {
    const { problems, ...values } = describeCase(item);
    showProblems(register.label, problems);
    const text = JSON.stringify({ airline: index + 1, ...values }, null, 2);
    writeFileSync(join(folder, `airline-${index + 1}.json`), `${text}\n`);
  }
  console.log(`${readCases().length} airlines in ${folder}`);
}

const letters = rowsOn(register, 'letters', date);
const labelOf = (letterId: string | undefined) =>
  letters.find(({ id }) => id === letterId)?.label ?? letterId ?? 'no letter';

/** A grader writes the labels of the letters. An unknown letter stays, and gives an error. */
const idsIn = (areas: Letters): Letters =>
  Object.fromEntries(
    Object.entries(areas).map(([areaId, letter]) => {
      return [areaId, letters.find(({ label }) => label === letter)?.id ?? letter];
    }),
  );

/** The areas with a different letter, for example "fleet: C, not B". */
function differencesOf(item: GradingCase, given: Letters): string[] {
  return areasOf(register, item, date).flatMap(({ id }) => {
    const correct =
      item.areas[id] === undefined ? highestLetter(register, date).id : item.areas[id];
    const isCorrect = correct === null || correct === given[id];
    return isCorrect ? [] : [`${id}: ${labelOf(given[id])}, not ${labelOf(correct)}`];
  });
}

/** An area that is not important gets the letter of the grader. Thus, it has no effect on the result. */
function correctLetterOf(item: GradingCase, given: Letters): string | undefined {
  const highest = highestLetter(register, date).id;
  const areas = areasOf(register, item, date).map(({ id }) => [
    id,
    item.areas[id] ?? (item.areas[id] === null ? (given[id] ?? highest) : highest),
  ]);
  return letterFrom(register, Object.fromEntries(areas), date);
}

function compare(paths: readonly string[]): void {
  const results = paths.map((path): readonly { airline: number; areas: Letters }[] =>
    JSON.parse(readFileSync(path, 'utf8')),
  );
  let correct = 0;
  let total = 0;
  for (const [index, item] of readCases().entries()) {
    const lines = results.map((result) => {
      const given = idsIn(result.find(({ airline }) => airline === index + 1)?.areas ?? {});
      const letter = letterFrom(register, given, date);
      const isCorrect = letter !== undefined && letter === correctLetterOf(item, given);
      total += 1;
      if (isCorrect) correct += 1;
      return [labelOf(letter), isCorrect ? '' : 'INCORRECT', ...differencesOf(item, given)]
        .filter((part) => part !== '')
        .join(' | ');
    });
    console.log(`${index + 1} ${item.id}: correct ${labelOf(correctLetterOf(item, {}))}`);
    for (const line of lines) console.log(`    ${line}`);
  }
  console.log(`${correct} of ${total} letters are correct.`);
  if (correct < total) process.exitCode = 1;
}

const [command, ...parameters] = process.argv.slice(2);
if (command === 'prepare' && parameters[0] !== undefined) prepare(parameters[0]);
else if (command === 'compare' && parameters.length > 0) compare(parameters);
else throw new Error('Use "prepare FOLDER" or "compare RESULT.json".');
