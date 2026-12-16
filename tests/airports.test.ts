// The capacity of an airport, and the time that the airlines have to correct a full airport.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capacityOf, fairShareOf } from '../src/model/airport-capacity.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { calculate } from '../src/model/results.ts';
import { countRunways, type Runway } from '../tools/runways.ts';
import { type Data, edit, sampleFiles } from './sample.ts';
import { World } from './world.ts';

test('the capacity comes from a source, then from the runways, then from the real movements', () => {
  const capacity = ({ published, ...values }: Data) => {
    const none = { dailyMovements: null, movementsDate: null, movementsSourceId: null };
    const date = { movementsDate: '2026-12-15', movementsSourceId: 'sample' };
    const other = values.dailyMovements ? date : none;
    const airports = edit(sampleFiles(), 'world/airports.json', ({ rows }) =>
      Object.assign(rows[0], { runways: null }, other, values),
    );
    const files = edit(airports, 'world/capacities.json', (table) => {
      if (published) table.rows[0].dailyCapacity = published;
      else table.rows = [];
    });
    const { register, problems } = readCorrectRegister(files);
    assert.deepEqual(problems, []);
    const { dailyCapacity, basis } = capacityOf(register, 'UBN', '2027-01-01');
    return [dailyCapacity, basis];
  };
  const all = { dailyMovements: 300, runways: 2, published: 900 };
  assert.deepEqual(capacity(all), [900, 'publishedCapacity']);
  // The limit in `tests/tables/limits.json` is 720 movements for one runway.
  assert.deepEqual(capacity({ dailyMovements: 300, runways: 2 }), [1440, 'runwayCapacity']);
  assert.deepEqual(capacity({ dailyMovements: 300 }), [300, 'averageMovements']);
  // In the real world, the airport has more movements than these numbers.
  assert.deepEqual(capacity({ dailyMovements: 1548, runways: 1 }), [1548, 'averageMovements']);
  assert.deepEqual(capacity({ ...all, dailyMovements: 950 }), [950, 'averageMovements']);
  assert.deepEqual(capacity({}), [null, null]);
});

test('a published capacity applies until its end date', () => {
  const files = edit(sampleFiles(), 'world/capacities.json', ({ rows }) =>
    Object.assign(rows[0], { dailyCapacity: 900, endDate: '2028-01-01' }),
  );
  const { register } = readCorrectRegister(files);
  const basisOn = (date: string) => capacityOf(register, 'UBN', date).basis;
  assert.equal(basisOn('2027-12-31'), 'publishedCapacity');
  assert.notEqual(basisOn('2028-01-01'), 'publishedCapacity');
});

test('each airline gets the same share, and the others get the part that is not in use', () => {
  assert.equal(fairShareOf(100, [60, 40]), null);
  assert.equal(fairShareOf(100, [60, 60]), 50);
  // The airline with 20 movements stays. The 2 others divide the remaining 80.
  assert.equal(fairShareOf(100, [70, 20, 45]), 40);
  assert.equal(fairShareOf(100, [300]), 100);
  assert.equal(fairShareOf(100, [51, 50]), 50);
  assert.equal(fairShareOf(null, [300]), null);
});

/** UBN has the capacity 60. */
const hubs = (dailyMovements: number) => ({ hubs: [{ airportId: 'UBN', dailyMovements }] });
const shared = () =>
  new World()
    .player('bo')
    .player('mira', { timeAway: [{ startDate: '2027-02-10', endDate: '2027-02-15' }] })
    .airline('steppe', { player: 'bo' })
    .airline('gobi', { player: 'mira' })
    .rating('steppe', { sentOn: '2027-01-10', answers: hubs(50) })
    .rating('gobi', { sentOn: '2027-01-20', answers: hubs(20) });

function itemsOn(world: World, date: string): string[] {
  const { staffList, problems } = calculate(world.all(), date);
  assert.deepEqual(problems, []);
  return staffList
    .filter(({ cause }) => cause === 'airportIsFull')
    .map(({ airportId, airlineId, startDate, lastDate, canDecide }) =>
      [airportId, airlineId, startDate, lastDate, canDecide ? 'decide' : 'wait'].join(' '),
    );
}

test('all airlines at a full airport get one month, and then only those with too many movements', () => {
  assert.deepEqual(itemsOn(shared(), '2027-01-19'), []);
  // The player of "gobi" is not there for 5 days.
  const all = ['UBN steppe 2027-01-20 2027-02-20 wait', 'UBN gobi 2027-01-20 2027-02-25 wait'];
  assert.deepEqual(itemsOn(shared(), '2027-01-20'), all);
  assert.deepEqual(itemsOn(shared(), '2027-02-20'), all);
  // "gobi" has 20 movements. Thus, "steppe" can have 40, and it has 10 too many.
  const { conflicts } = calculate(shared().all(), '2027-02-26');
  assert.deepEqual(
    conflicts.map(({ airlineId, excess }) => [airlineId, excess]),
    [
      ['steppe', 10],
      ['gobi', 0],
    ],
  );
  assert.deepEqual(itemsOn(shared(), '2027-02-26'), ['UBN steppe 2027-01-20 2027-02-20 decide']);
});

test('a new form that corrects the problem, or a new evaluation, removes the decision', () => {
  const corrected = shared().rating('steppe', { sentOn: '2027-02-01', answers: hubs(40) });
  assert.deepEqual(itemsOn(corrected, '2027-02-26'), []);
  const evaluated = shared().rating('steppe', { sentOn: '2027-02-22', answers: hubs(50) });
  assert.deepEqual(itemsOn(evaluated, '2027-02-26'), []);
  assert.equal(calculate(evaluated.all(), '2027-02-26').conflicts.length, 2);
  // An evaluation during the correction time is not the decision.
  const early = shared().rating('steppe', { sentOn: '2027-02-01', answers: hubs(50) });
  assert.deepEqual(itemsOn(early, '2027-02-26'), ['UBN steppe 2027-01-20 2027-02-20 decide']);
});

test('an airport with only one airline is not in the list, and a new airline gets the full time', () => {
  const alone = new World()
    .player('bo')
    .airline('steppe', { player: 'bo' })
    .rating('steppe', { sentOn: '2027-01-10', answers: hubs(90) });
  const { airlines, conflicts } = calculate(alone.all(), '2027-01-20');
  assert.equal(airlines.get('steppe')?.profile?.hubs[0]?.isMoreThanCapacity, true);
  assert.deepEqual(conflicts, []);
  const third = shared()
    .airline('altai', { player: 'bo' })
    .rating('altai', { sentOn: '2027-02-15', answers: hubs(30) });
  assert.deepEqual(itemsOn(third, '2027-02-26'), [
    'UBN steppe 2027-01-20 2027-02-20 decide',
    'UBN altai 2027-02-15 2027-03-15 wait',
  ]);
});

test('only runways that can operate at the same time count', () => {
  const runway = (direction: number, east: number, length = 3000): Runway => ({
    length,
    direction,
    middle: { east, north: 0 },
  });
  const limits = { length: 1500, angle: 15, distance: 760 };
  const count = (runways: readonly Runway[]) => countRunways(runways, limits);
  assert.equal(count([]), null);
  assert.equal(count([runway(0, 0)]), 1);
  assert.equal(count([runway(0, 0), runway(0, 2000)]), 2);
  // The directions 0 and 180 are the same runway direction.
  assert.equal(count([runway(0, 0), runway(180, 2000)]), 2);
  assert.equal(count([runway(0, 0), runway(0, 400)]), 1);
  assert.equal(count([runway(0, 0), runway(90, 2000)]), 1);
  assert.equal(count([runway(0, 0), runway(0, 2000, 900)]), 1);
  assert.equal(count([runway(0, 0, 900)]), 1);
  // The limits select the runways.
  assert.equal(countRunways([runway(0, 0), runway(0, 400)], { ...limits, distance: 300 }), 2);
});
