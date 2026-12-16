// The test airlines agree with the tables, and the values in them show the problem that they test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  areasOf,
  describeCase,
  letterFrom,
  readCases,
  readTables,
  testDate,
} from '../tools/grading-cases.ts';

const cases = readCases();
const register = readTables();
const date = testDate();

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
          areas.map((id) => [id, item.areas[id] === null ? letter : (item.areas[id] ?? 'A')]),
        ),
        date,
      );
    assert.equal(new Set(['A', 'B', 'C', 'D'].map(lettersWith)).size, 1);
  });

test('the test airlines have each letter, and an A is usual', () => {
  const letters = cases.map((item) => {
    const areas = Object.entries(item.areas).map(([id, letter]) => [id, letter ?? 'A']);
    return letterFrom(register, { scale: 'A', ...Object.fromEntries(areas) }, date);
  });
  assert.deepEqual([...new Set(letters)].sort(), ['A', 'B', 'C', 'D']);
  assert.ok(letters.filter((letter) => letter === 'A').length >= cases.length / 4);
});
