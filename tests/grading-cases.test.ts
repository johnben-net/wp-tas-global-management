// The test airlines agree with the tables, and the values in them show the problem that they test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rowsOn } from '../src/model/register.ts';
import {
  areasOf,
  describeCase,
  highestLetter,
  letterFrom,
  readCases,
  readTables,
  testDate,
} from '../tools/grading-cases.ts';

const cases = readCases();
const register = readTables();
const date = testDate();
const highest = highestLetter(register, date).id;
const LETTERS = rowsOn(register, 'letters', date).map(({ id }) => id);

for (const item of cases)
  test(`the test airline ${item.id} is correct`, () => {
    const { problems, newProfile } = describeCase(item);
    assert.deepEqual(problems, []);
    assert.ok(newProfile);
    const areas = areasOf(register, item, date).map(({ id }) => id);
    for (const id of Object.keys(item.areas)) assert.ok(areas.includes(id), id);
    // An area that is not important cannot change the letter of the airline.
    const lettersWith = (letter: string) =>
      letterFrom(
        register,
        Object.fromEntries(
          areas.map((id) => [id, item.areas[id] === null ? letter : (item.areas[id] ?? highest)]),
        ),
        date,
      );
    assert.equal(new Set(LETTERS.map(lettersWith)).size, 1);
  });

test('the test airlines have each letter, and the highest one is usual', () => {
  const letters = cases.map((item) => {
    const areas = Object.entries(item.areas).map(([id, letter]) => [id, letter ?? highest]);
    return letterFrom(register, { scale: highest, ...Object.fromEntries(areas) }, date);
  });
  assert.deepEqual([...new Set(letters)].sort(), LETTERS.toSorted());
  assert.ok(letters.filter((letter) => letter === highest).length >= cases.length / 4);
});
