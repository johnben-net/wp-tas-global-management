// The letter of an airline comes from the letters of its areas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculate } from '../src/model/results.ts';
import { edit } from './sample.ts';
import { World } from './world.ts';

const AREAS = ['scale', 'network', 'fleet', 'world'];

const worldWith = (letters: string) =>
  new World()
    .player('bo')
    .airline('steppe', { player: 'bo' })
    .rating('steppe', {
      sentOn: '2027-01-10',
      areas: Object.fromEntries(AREAS.map((id, index) => [id, [letters[index] ?? 'A', 'Note']])),
    });

function letterFrom(world: World): string | null | undefined {
  const { airlines, problems } = calculate(world.all(), '2027-01-20');
  assert.deepEqual(problems, []);
  return airlines.get('steppe')?.rating.letterId;
}

test('one area with C or D gives the next higher letter, and 2 areas give the letter', () => {
  const expected = {
    AAAA: 'A',
    BAAA: 'B',
    BBBB: 'B',
    CAAA: 'B',
    CBBB: 'B',
    CCAA: 'C',
    DAAA: 'C',
    AAAD: 'C',
    DCCA: 'C',
    DDAA: 'D',
    DDDD: 'D',
  };
  for (const [letters, letter] of Object.entries(expected))
    assert.equal(letterFrom(worldWith(letters)), `letter${letter}`, letters);
});

test('the owner can change the number of areas for a letter', () => {
  const world = worldWith('DAAA');
  const files = edit(world.all(), 'tables/letters.json', ({ rows }) => {
    for (const row of rows) row.areasForAirline = 1;
  });
  assert.equal(letterFrom(world.with(files)), 'letterD');
});
