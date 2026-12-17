// The capacity of an airport, and the time that the airlines have to correct a full airport.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capacityOf, estimateOf, fairShareOf } from '../src/model/airport-capacity.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { calculate } from '../src/model/results.ts';
import { countRunways } from '../src/model/runways.ts';
import type { Runway } from '../src/model/types.ts';
import { edit, runway, sampleFiles, terminal } from './sample.ts';
import { World } from './world.ts';

/** The data of UBN in the world tables. A value that is not there has no row and no source. */
interface Airport {
  /** Parallel runways with a sufficient distance between them */
  readonly runways?: number;
  readonly isLarge?: boolean;
  readonly dailyMovements?: number;
  readonly passengers?: number;
  readonly stands?: number;
  readonly mapStands?: number;
  readonly gates?: number;
  readonly published?: readonly [movements: number, period: string];
  readonly endDate?: string;
}

function registerWith(airport: Airport) {
  const { runways = 0, dailyMovements = null, passengers, stands, published } = airport;
  const { mapStands, gates } = airport;
  const isKnown = dailyMovements !== null;
  const isLarge = airport.isLarge ?? false;
  const row = {
    id: 'UBN',
    label: 'UBN',
    startDate: '2026-12-15',
    endDate: airport.endDate ?? null,
    date: '2026-12-15',
    sourceId: 'sample',
  };
  const [movements, period] = published ?? [];
  const tables = {
    capacities: published && { ...row, movements, period },
    stands: stands && { ...row, stands },
    'map-stands': mapStands && { ...row, stands: mapStands },
    terminals: gates && terminal('main', { numberOfGates: gates }),
    passengers: passengers && { ...row, passengers },
    runways: runways > 0 && {
      ...row,
      date: undefined,
      runways: Array.from({ length: runways }, (_, index) =>
        runway({ start: `09-${index}`, latitude: 45 + index / 100 }),
      ),
    },
  };
  let files = edit(sampleFiles(), 'world/airports.json', ({ rows }) =>
    Object.assign(rows[0], {
      isLarge,
      dailyMovements,
      movementsDate: isKnown ? row.date : null,
      movementsSourceId: isKnown ? row.sourceId : null,
    }),
  );
  for (const [name, data] of Object.entries(tables))
    files = edit(files, `world/${name}.json`, (table) => (table.rows = data ? [data] : []));
  const { register, problems } = readCorrectRegister(files);
  assert.deepEqual(problems, []);
  return register;
}

const capacity = (airport: Airport, date = '2027-01-01') => {
  const { dailyCapacity, basis } = capacityOf(registerWith(airport), 'UBN', date);
  return [dailyCapacity, basis];
};

// The limits in `tests/tables/limits.json`: 720 movements for one runway, 10 for one stand, usually 5 for
// one stand, not less than 3 stands, 100 passengers for one movement, and 16 hours in one day.
test('the capacity is the smallest limit of the runways and the stands', () => {
  assert.deepEqual(capacity({ runways: 1, stands: 27 }), [270, 'standCapacity']);
  assert.deepEqual(capacity({ runways: 1, stands: 90 }), [720, 'runwayCapacity']);
  assert.deepEqual(capacity({ runways: 2, stands: 90 }), [900, 'standCapacity']);
  assert.deepEqual(capacity({ stands: 27 }), [270, 'standCapacity']);
});

test('the traffic gives an estimate of a missing number of stands', () => {
  // 100 movements need approximately 20 stands.
  assert.deepEqual(capacity({ runways: 1, dailyMovements: 100 }), [200, 'trafficCapacity']);
  assert.deepEqual(capacity({ runways: 1, dailyMovements: 600 }), [720, 'runwayCapacity']);
  assert.deepEqual(capacity({ runways: 1, dailyMovements: 2 }), [30, 'trafficCapacity']);
  assert.deepEqual(capacity({ dailyMovements: 100, stands: 12 }), [120, 'standCapacity']);
  // 3,650,000 passengers in one year are 100 movements in one day.
  const passengers = 3_650_000;
  assert.deepEqual(capacity({ runways: 1, passengers }), [200, 'trafficCapacity']);
  assert.deepEqual(capacity({ dailyMovements: 50, passengers }), [100, 'trafficCapacity']);
});

test('the map and the gates give a minimum of the stands', () => {
  // 100 movements need approximately 20 stands.
  const airport: Airport = { runways: 1, dailyMovements: 100 };
  assert.deepEqual(capacity({ ...airport, mapStands: 30 }), [300, 'mapCapacity']);
  assert.deepEqual(capacity({ ...airport, gates: 25 }), [250, 'gateCapacity']);
  assert.deepEqual(capacity({ ...airport, mapStands: 30, gates: 35 }), [350, 'gateCapacity']);
  // Some stands can be missing from the map. Thus, a smaller number has no effect.
  assert.deepEqual(capacity({ ...airport, mapStands: 8, gates: 9 }), [200, 'trafficCapacity']);
  assert.deepEqual(capacity({ ...airport, mapStands: 30, stands: 12 }), [120, 'standCapacity']);
  // The map is better than the size of the airport, but the smallest number of stands applies.
  assert.deepEqual(capacity({ isLarge: true, mapStands: 6 }), [60, 'mapCapacity']);
  assert.deepEqual(capacity({ mapStands: 2 }), [30, 'mapCapacity']);
});

test('a published capacity replaces the estimate of the runways, but not the counted stands', () => {
  const published = [900, 'day'] as const;
  assert.deepEqual(capacity({ published, runways: 1 }), [900, 'publishedCapacity']);
  assert.deepEqual(capacity({ published, runways: 1, stands: 40 }), [400, 'standCapacity']);
  // The published number is better than an estimate of the stands.
  const dailyMovements = 100;
  assert.deepEqual(capacity({ published, dailyMovements }), [900, 'publishedCapacity']);
  assert.deepEqual(capacity({ published: [30, 'hour'] }), [480, 'publishedCapacity']);
  assert.deepEqual(capacity({ published: [480_000, 'year'] }), [1315, 'publishedCapacity']);
});

test('the capacity is not less than the real movements', () => {
  assert.deepEqual(capacity({ dailyMovements: 950, runways: 1 }), [950, 'averageMovements']);
  const published = [900, 'day'] as const;
  assert.deepEqual(capacity({ dailyMovements: 950, published }), [950, 'averageMovements']);
  assert.deepEqual(capacity({ dailyMovements: 300, stands: 27 }), [300, 'averageMovements']);
  // These movements are an estimate from the passengers.
  const passengers = 36_500_000;
  assert.deepEqual(capacity({ passengers, runways: 1 }), [1000, 'trafficCapacity']);
});

test('an airport without traffic data gets an estimate from its size', () => {
  // The limits are 3 stands for a usual airport, and 20 stands for a large one.
  assert.deepEqual(capacity({ runways: 1 }), [30, 'sizeCapacity']);
  assert.deepEqual(capacity({ runways: 1, isLarge: true }), [200, 'sizeCapacity']);
  assert.deepEqual(capacity({ isLarge: true, dailyMovements: 2 }), [30, 'trafficCapacity']);
  assert.deepEqual(capacity({ isLarge: true, stands: 4 }), [40, 'standCapacity']);
});

test('the capacity is empty if the limits are missing', () => {
  const files = edit(sampleFiles(), 'tables/limits.json', (table) => (table.rows = []));
  const withoutRows = edit(files, 'world/capacities.json', (table) => (table.rows = []));
  const { register } = readCorrectRegister(withoutRows);
  const { basis, dailyCapacity } = estimateOf(register, 'UBN', '2027-01-01');
  assert.deepEqual([dailyCapacity, basis], [40, 'averageMovements']);
  assert.equal(estimateOf(register, 'XXX', '2027-01-01').dailyCapacity, null);
});

test('runways count until their end date', () => {
  const airport: Airport = { dailyMovements: 600, runways: 1, endDate: '2028-01-01' };
  assert.deepEqual(capacity(airport, '2027-12-31'), [720, 'runwayCapacity']);
  assert.deepEqual(capacity(airport, '2028-01-01'), [1200, 'trafficCapacity']);
});

test('a published capacity and a number of stands apply until their end date', () => {
  const endDate = '2028-01-01';
  const airport: Airport = { dailyMovements: 100, runways: 1, published: [900, 'day'], endDate };
  assert.deepEqual(capacity(airport, '2027-12-31'), [900, 'publishedCapacity']);
  assert.deepEqual(capacity(airport, endDate), [200, 'trafficCapacity']);
  const withStands: Airport = { dailyMovements: 100, runways: 1, stands: 12, endDate };
  assert.deepEqual(capacity(withStands, '2027-12-31'), [120, 'standCapacity']);
  assert.deepEqual(capacity(withStands, endDate), [200, 'trafficCapacity']);
  const withMap: Airport = { dailyMovements: 100, runways: 1, mapStands: 30, endDate };
  assert.deepEqual(capacity(withMap, '2027-12-31'), [300, 'mapCapacity']);
  assert.deepEqual(capacity(withMap, endDate), [200, 'trafficCapacity']);
});

test('the estimate does not use the published capacity', () => {
  const register = registerWith({ dailyMovements: 100, runways: 1, published: [900, 'day'] });
  assert.equal(estimateOf(register, 'UBN', '2027-01-01').dailyCapacity, 200);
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
  // Near the equator, 0.01 degrees are approximately 1,100 meters.
  const at = (direction: number, longitude: number, length = 3000) =>
    runway({ direction, longitude, length, latitude: 0 }) as Runway;
  const limits = { length: 1500, angle: 15, distance: 760 };
  const count = (runways: readonly Runway[]) => countRunways(runways, limits);
  assert.equal(count([]), null);
  assert.equal(count([at(0, 0)]), 1);
  assert.equal(count([at(0, 0), at(0, 0.02)]), 2);
  // The directions 0 and 180 are the same runway direction.
  assert.equal(count([at(0, 0), at(180, 0.02)]), 2);
  assert.equal(count([at(0, 0), at(0, 0.004)]), 1);
  assert.equal(count([at(0, 0), at(90, 0.02)]), 1);
  assert.equal(count([at(0, 0), at(0, 0.02, 900)]), 1);
  assert.equal(count([at(0, 0, 900)]), 1);
  // A distance to the north has no effect on the distance to the side, also far from the equator.
  const far = { ...at(0, -113), latitude: 53 };
  assert.equal(count([far, { ...far, latitude: 53.03 }]), 1);
  assert.equal(count([far, { ...far, latitude: 53.03, longitude: -112.97 }]), 2);
  // Runways without a position count as one more runway.
  const withoutPosition = { ...at(0, 10), latitude: null, longitude: null };
  assert.equal(count([at(0, 10), withoutPosition, withoutPosition]), 2);
  assert.equal(count([at(0, 10), { ...at(0, 10.02), length: null }]), 1);
  // The limits select the runways.
  assert.equal(countRunways([at(0, 0), at(0, 0.004)], { ...limits, distance: 300 }), 2);
});
