// The test of the airport limits: it compares the estimates with the published numbers.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { openRegister } from '../src/model/results.ts';
import type { Files } from '../src/model/types.ts';
import {
  compareCapacities,
  errorOf,
  hubsWithEstimate,
  middleOf,
  standsFromPassengers,
  standUses,
} from '../tools/grading-capacities.ts';
import { type Data, edit, sampleFiles } from './sample.ts';

const DATE = '2027-01-01';
const SOURCE = { date: '2026-12-15', sourceId: 'sample' };

/** In the sample, UBN and PEK have 1 runway, 40 real movements, and a published capacity of 60. */
const withStands = (files: Files, id: string, stands: number): Files =>
  edit(files, 'world/stands.json', ({ rows }) =>
    rows.push({ id, label: id, startDate: SOURCE.date, endDate: null, stands, ...SOURCE }),
  );

test('each estimate is compared with the published capacity', () => {
  // The estimate is 80, because the limits of the tests give 8 stands for 40 movements.
  const files = edit(sampleFiles(), 'world/capacities.json', ({ rows }) => {
    rows[0].movements = 160;
  });
  const { register } = openRegister(files, DATE);
  assert.deepEqual(
    compareCapacities(register, DATE).map(({ id, estimate, basis, quotient }) => [
      id,
      estimate,
      basis,
      quotient,
    ]),
    [
      ['UBN', 80, 'trafficCapacity', 0.5],
      ['PEK', 80, 'trafficCapacity', 80 / 60],
    ],
  );
});

test('an airport with a limit from counted stands is only in the use of the stands', () => {
  const { register } = openRegister(withStands(sampleFiles(), 'UBN', 5), DATE);
  assert.deepEqual(
    compareCapacities(register, DATE).map(({ id }) => id),
    ['PEK'],
  );
  assert.deepEqual(standUses(register, DATE), [{ id: 'UBN', stands: 5, movements: 8 }]);
});

test('the error does not change if the estimate is too large or too small', () => {
  assert.equal(errorOf(1), 0);
  assert.equal(errorOf(2), errorOf(0.5));
  assert.equal(middleOf([3, 1, 2]), 2);
  assert.equal(middleOf([]), null);
});

test('the passengers of the airports of one size give their usual number of stands', () => {
  const row = { startDate: SOURCE.date, endDate: null, ...SOURCE };
  const files = edit(sampleFiles(), 'world/passengers.json', ({ rows }) =>
    rows.push({ ...row, id: 'XXX', label: 'XXX', passengers: 365_000 }),
  );
  const withAirport = edit(files, 'world/airports.json', ({ rows }) => {
    const empty = { dailyMovements: null, movementsDate: null, movementsSourceId: null };
    rows.push({ ...rows[0], ...empty, id: 'XXX', isLarge: true });
  });
  const { register } = openRegister(withAirport, DATE);
  // 1,000 passengers in one day are 10 movements, and one stand usually has 5 movements.
  assert.deepEqual(standsFromPassengers(register, DATE, true), [2]);
  assert.deepEqual(standsFromPassengers(register, DATE, false), []);
});

test('a hub is in the list if its limit is an estimate', () => {
  const only = edit(sampleFiles(), 'world/capacities.json', (table: Data) => (table.rows = []));
  const hubs = (files: Files) => hubsWithEstimate(openRegister(files, DATE).results);
  assert.deepEqual(hubs(only), ['UBN']);
  assert.deepEqual(hubs(withStands(only, 'UBN', 5)), []);
  assert.deepEqual(hubs(sampleFiles()), []);
  // There are more stands than the runway can use. Thus, the limit comes from the runway.
  assert.deepEqual(hubs(withStands(only, 'UBN', 500)), ['UBN']);
});

test('the owner can use the test of the limits', () => {
  const { status, stdout } = spawnSync('node', ['tools/grading-airports.ts'], { encoding: 'utf8' });
  assert.equal(status, 0);
  assert.match(stdout, /^The middle error is \d+%\.$/m);
});
