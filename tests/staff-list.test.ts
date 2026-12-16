// A person can calculate the correct dates in these tests manually.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findConflicts } from '../src/model/airport-conflicts.ts';
import { readRatings } from '../src/model/ratings.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { calculate } from '../src/model/results.ts';
import { makeStaffList, type StaffItem } from '../src/model/staff-list.ts';
import { addDays } from '../src/model/time.ts';
import { edit, rowIn } from './sample.ts';
import { FIRST, type PlayerData, World } from './world.ts';

type Change = [id: string, date: string];
const ACTIVE: Change = ['active', FIRST];
const NO_CLIPPER: Change = ['noClipper', FIRST];
/** The usual airport is full if 2 airlines use it. */
const AT_OTHER_AIRPORT = { hubs: [{ airportId: 'PEK', dailyMovements: 40 }] };

function listOn(world: World, date: string): readonly StaffItem[] {
  const { staffList, problems } = calculate(world.all(), date);
  assert.deepEqual(problems, []);
  return staffList;
}

/** Gives each item as one line of text: the cause, the airline, the 2 dates, and the decision. */
const linesOn = (world: World, date: string) =>
  listOn(world, date).map(({ cause, airlineId, startDate, lastDate, canDecide }) =>
    [cause, airlineId ?? '-', startDate, lastDate ?? '-', canDecide ? 'decide' : 'wait'].join(' '),
  );

const oneAirline = (data: PlayerData = {}) =>
  new World().player('bo', data).airline('steppe', { player: 'bo' });

test('a rating that is OUT OF DATE gives the player one month', () => {
  const world = oneAirline().rating('steppe', { sentOn: FIRST, letter: 'letterB' });
  assert.deepEqual(linesOn(world, '2027-04-10'), []);
  const item = 'ratingIsOutOfDate steppe 2027-04-11 2027-05-11';
  assert.deepEqual(linesOn(world, '2027-04-11'), [`${item} wait`]);
  assert.deepEqual(linesOn(world, '2027-05-11'), [`${item} wait`]);
  assert.deepEqual(linesOn(world, '2027-05-12'), [`${item} decide`]);
});

test('the days in `timeAway` do not count', () => {
  const away = (endDate: string | null) =>
    oneAirline({ timeAway: [{ startDate: '2027-04-21', endDate }] }).rating('steppe', {
      sentOn: FIRST,
      letter: 'letterB',
    });
  // The player is not there for 10 days of the correction time.
  assert.deepEqual(linesOn(away('2027-05-01'), '2027-05-12'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-05-21 wait',
  ]);
  // The player does not come back. The limit is 6 months, from 2027-04-21 to 2027-10-21. This is 184 days.
  assert.deepEqual(linesOn(away(null), '2027-11-11'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-11-11 wait',
  ]);
  assert.deepEqual(linesOn(away(null), '2027-11-12'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-11-11 decide',
  ]);
  // A player who comes back after the limit does not get more time.
  assert.deepEqual(linesOn(away('2027-11-01'), '2027-11-12'), linesOn(away(null), '2027-11-12'));
});

test('a Clipper player with a rating that is not sufficient gets one month for each tier', () => {
  const world = (tiers: Change[]) =>
    oneAirline({ tiers: [NO_CLIPPER, ...tiers] })
      .rating('steppe', { sentOn: FIRST })
      .rating('steppe', { sentOn: '2027-03-05', letter: 'letterB' });
  const gold: Change = ['clipperGold', '2027-01-20'];
  assert.deepEqual(linesOn(world([gold]), '2027-03-04'), []);
  assert.deepEqual(linesOn(world([gold]), '2027-04-06'), [
    'ratingIsNotSufficient steppe 2027-03-05 2027-04-05 decide',
  ]);
  // The time starts again after the change to Clipper Silver.
  assert.deepEqual(linesOn(world([gold, ['clipperSilver', '2027-04-07']]), '2027-04-08'), [
    'ratingIsNotSufficient steppe 2027-03-05 2027-05-07 wait',
  ]);
  assert.deepEqual(linesOn(world([gold, ['noClipper', '2027-04-07']]), '2027-04-08'), []);
});

test('an item gives the tier or the status after its decision', () => {
  const after = (world: World, date: string) =>
    listOn(world, date).map(({ cause, tierId, statusId }) => [cause, tierId, statusId]);
  const tiers: Change[] = [NO_CLIPPER, ['clipperGold', '2027-01-20']];
  const inactive = oneAirline({ statuses: [ACTIVE, ['inactive', '2027-02-01']], tiers });
  assert.deepEqual(after(inactive.rating('steppe', { sentOn: FIRST }), '2027-05-02'), [
    ['playerIsInactive', 'noClipper', null],
    ['airlineIsInactive', null, 'removed'],
  ]);
  const gold = oneAirline({ tiers }).rating('steppe', { sentOn: FIRST, letter: 'letterB' });
  assert.deepEqual(after(gold, '2027-04-11'), [
    ['ratingIsNotSufficient', 'clipperSilver', null],
    ['ratingIsOutOfDate', null, 'inactive'],
  ]);
});

test('2 short problems are not one long problem', () => {
  const world = new World()
    .player('bo', { tiers: [NO_CLIPPER, ['clipperSilver', '2027-01-11']] })
    .airline('steppe', { player: 'bo' })
    .airline('gobi', { player: 'bo' })
    .rating('steppe', { sentOn: FIRST })
    .rating('gobi', { sentOn: '2027-02-05', answers: AT_OTHER_AIRPORT })
    .rating('steppe', { sentOn: '2027-05-10' });
  // "steppe" was OUT OF DATE from 2027-04-11. The player corrected this before the last date, 2027-05-11.
  assert.deepEqual(linesOn(world, '2027-05-12'), [
    'ratingIsOutOfDate gobi 2027-05-06 2027-06-06 wait',
    'ratingIsNotSufficient gobi 2027-05-06 2027-06-06 wait',
  ]);
});

test('the staff cannot make a decision while a submission has no evaluation', () => {
  const world = oneAirline()
    .rating('steppe', { sentOn: FIRST, letter: 'letterB' })
    .submission('steppe', { sentOn: '2027-05-01' });
  assert.deepEqual(linesOn(world, '2027-05-12'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-05-11 wait',
    'evaluationIsMissing steppe 2027-05-01 - decide',
  ]);
  assert.deepEqual(linesOn(world, '2027-04-30'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-05-11 wait',
  ]);
});

test('a submission waits from its date until the date of its evaluation', () => {
  const world = oneAirline()
    .rating('steppe', { sentOn: FIRST, letter: 'letterB' })
    .rating('steppe', { sentOn: '2027-03-01', acceptedOn: '2027-03-05', letter: 'letterB' });
  const waits = ['evaluationIsMissing steppe 2027-03-01 - decide'];
  assert.deepEqual(linesOn(world, '2027-02-28'), []);
  assert.deepEqual(linesOn(world, '2027-03-01'), waits);
  assert.deepEqual(linesOn(world, '2027-03-04'), waits);
  assert.deepEqual(linesOn(world, '2027-03-05'), []);
});

test('an ACTIVE airline without an evaluation is in the list', () => {
  assert.deepEqual(linesOn(oneAirline(), '2027-02-01'), [
    `evaluationIsMissing steppe ${FIRST} - decide`,
  ]);
});

test('a lower tier can make the number of airlines too high', () => {
  const world = new World()
    .player('bo', {
      tiers: [NO_CLIPPER, ['clipperSilver', '2027-01-11'], ['noClipper', '2027-02-01']],
    })
    .airline('steppe', { player: 'bo' })
    .airline('gobi', { player: 'bo', statuses: [['active', '2027-01-12']] })
    .rating('steppe', { sentOn: FIRST, letter: 'letterB' })
    .rating('gobi', { sentOn: '2027-01-12', letter: 'letterB', answers: AT_OTHER_AIRPORT });
  assert.deepEqual(linesOn(world, '2027-02-02'), ['tooManyAirlines - 2027-02-01 2027-03-01 wait']);
});

test('the correction time does not start before the limit applies', () => {
  const world = oneAirline().rating('steppe', { sentOn: FIRST, letter: 'letterB' });
  const files = edit(world.all(), 'tables/limits.json', ({ rows }) => {
    rows.find((row: { id: string }) => row.id === 'correctionMonths').startDate = '2027-06-01';
  });
  assert.deepEqual(linesOn(world.with(files), '2027-06-02'), [
    'ratingIsOutOfDate steppe 2027-04-11 2027-07-01 wait',
  ]);
});

test('an ACTIVE player without an ACTIVE airline, and an airline that is INACTIVE', () => {
  const world = new World()
    .player('bo', { tiers: [NO_CLIPPER, ['clipperSilver', '2027-01-11']] })
    .airline('steppe', { player: 'bo', statuses: [ACTIVE, ['inactive', '2027-02-01']] })
    .rating('steppe', { sentOn: FIRST });
  const noAirline = 'noActiveAirline - 2027-02-01 - decide';
  // There is no item about the ratings, because the player has no counted airline.
  assert.deepEqual(linesOn(world, '2027-05-01'), [noAirline]);
  assert.deepEqual(linesOn(world, '2027-05-02'), [
    noAirline,
    'airlineIsInactive steppe 2027-02-01 - decide',
  ]);
});

test('a player who is INACTIVE keeps the tier for some time', () => {
  const statuses: Change[] = [ACTIVE, ['inactive', '2027-02-01']];
  const world = oneAirline({
    statuses,
    tiers: [NO_CLIPPER, ['clipperSilver', '2027-01-11']],
  }).rating('steppe', { sentOn: FIRST });
  assert.deepEqual(linesOn(world, '2027-05-01'), []);
  assert.deepEqual(linesOn(world, '2027-05-02'), [
    'playerIsInactive - 2027-02-01 - decide',
    'airlineIsInactive steppe 2027-02-01 - decide',
  ]);
  const withoutTier = oneAirline({ statuses }).rating('steppe', { sentOn: FIRST });
  assert.deepEqual(linesOn(withoutTier, '2027-05-02'), [
    'airlineIsInactive steppe 2027-02-01 - decide',
  ]);
});

test('an airline that is REMOVED is not in the list', () => {
  const world = new World()
    .player('bo', { statuses: [ACTIVE, ['removed', '2027-02-01']] })
    .airline('steppe', { player: 'bo' })
    .rating('steppe', { sentOn: FIRST })
    .audit('route', 'steppe', '2027-01-20');
  assert.deepEqual(linesOn(world, '2028-01-01'), []);
});

test('a higher tier is possible after the last condition becomes satisfactory', () => {
  const world = oneAirline().rating('steppe', { sentOn: '2027-01-20' });
  assert.deepEqual(linesOn(world, '2027-02-10'), []);
  assert.deepEqual(linesOn(world, '2027-02-11'), ['higherTierIsPossible - 2027-02-11 - decide']);
  const withB = oneAirline()
    .rating('steppe', { sentOn: '2027-01-20', letter: 'letterB' })
    .rating('steppe', { sentOn: '2027-03-15' });
  assert.deepEqual(linesOn(withB, '2027-03-20'), ['higherTierIsPossible - 2027-03-15 - decide']);
});

test('an audit without a result is in the list', () => {
  const world = oneAirline()
    .rating('steppe', { sentOn: FIRST, letter: 'letterB' })
    .audit('route', 'steppe', '2027-01-20');
  assert.deepEqual(linesOn(world, '2027-01-21'), ['auditHasNoResult steppe 2027-01-20 - decide']);
});

/** Gives the same sequence of numbers each time. Thus, you can do a defective test again. */
function makeNumbers(seed: number) {
  let state = seed;
  return (maximum: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * maximum);
  };
}

const DAYS = 400;

function randomWorld(seed: number): World {
  const number = makeNumbers(seed);
  const select = <T>(items: readonly T[]) => items[number(items.length)] as T;
  const dates = (count: number) =>
    Array.from({ length: count }, () => addDays(FIRST, 1 + number(DAYS - 1))).sort();
  const changes = (first: Change, ids: readonly string[], count: number): Change[] => [
    first,
    ...dates(count).map((date): Change => [select(ids), date]),
  ];
  const statuses = ['active', 'active', 'inactive', 'removed'];
  const tiers = ['noClipper', 'clipperSilver', 'clipperGold', 'clipperPlatinum'];
  const [startDate = FIRST, endDate = FIRST] = dates(2);
  const timeAway = [{ startDate, endDate: number(6) === 0 ? null : endDate }];
  const world = new World().player('bo', {
    statuses: changes(ACTIVE, statuses, number(3)),
    tiers: changes(NO_CLIPPER, tiers, number(5)),
    timeAway: number(2) === 0 ? timeAway : [],
  });
  for (const id of ['steppe', 'gobi', 'altai'].slice(0, 1 + number(3))) {
    world.airline(id, { player: 'bo', statuses: changes(ACTIVE, statuses, number(3)) });
    const delay = number(4);
    for (const sentOn of new Set([FIRST, ...dates(number(5))]))
      world.rating(id, {
        sentOn,
        acceptedOn: addDays(sentOn, delay),
        letter: select(['letterA', 'letterA', 'letterB']),
      });
    if (number(3) === 0) world.submission(id, { sentOn: dates(1)[0] ?? FIRST });
  }
  return world;
}

test('each start date agrees with the first date that a check of all the dates finds', () => {
  let count = 0;
  for (let seed = 1; seed <= 60; seed += 1) {
    const { register, problems } = readCorrectRegister(randomWorld(seed).all());
    assert.deepEqual(problems, []);
    const ratings = readRatings(register);
    const firstDays = new Map<string, string>();
    for (let day = 0; day <= DAYS; day += 1) {
      const date = addDays(FIRST, day);
      const conflicts = findConflicts(register, ratings, date);
      const items = [
        ...makeStaffList(register, ratings, conflicts, date).filter(
          // These items are not always in the list when their condition starts.
          ({ cause }) =>
            !['playerIsInactive', 'airlineIsInactive', 'airportIsFull'].includes(cause),
        ),
        ...conflicts.map((conflict) => ({ ...conflict, cause: 'airportIsFull' })),
      ];
      const key = ({ cause, airlineId }: Pick<StaffItem, 'airlineId'> & { cause: string }) =>
        `${cause} ${airlineId}`;
      const keys = items.map(key);
      for (const other of [...firstDays.keys()]) if (!keys.includes(other)) firstDays.delete(other);
      for (const item of items) {
        if (!firstDays.has(key(item))) firstDays.set(key(item), date);
        assert.equal(item.startDate, firstDays.get(key(item)), `${seed} ${date} ${key(item)}`);
        count += 1;
      }
    }
  }
  // Make sure that the random registers have sufficient items for this test.
  assert.ok(count > 4000, `${count}`);
});

test('the cause table can stop a cause without a change to the code', () => {
  const world = oneAirline().rating('steppe', { sentOn: FIRST, letter: 'letterB' });
  assert.equal(linesOn(world, '2027-04-11').length, 1);
  const stopped = new World().with(
    edit(world.all(), 'tables/causes.json', (causes) => {
      rowIn(causes, 'ratingIsOutOfDate').endDate = '2027-04-01';
    }),
  );
  assert.deepEqual(linesOn(stopped, '2027-04-11'), []);
});
