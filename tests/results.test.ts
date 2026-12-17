// A person can calculate the correct values in these tests manually.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculate, type Results } from '../src/model/results.ts';
import { addRow, edit } from './sample.ts';
import { World } from './world.ts';

const DATE = '2027-03-01';
const hub = (airportId: string, dailyMovements: number) => ({ airportId, dailyMovements });

function results(world: World, date = DATE): Results {
  const result = calculate(world.all(), date);
  assert.deepEqual(result.problems, []);
  return result;
}

const airline = (result: Results, id: string) => {
  const value = result.airlines.get(id);
  assert.ok(value);
  return value;
};
const player = (result: Results, id: string) => {
  const value = result.players.get(id);
  assert.ok(value);
  return value;
};
const places = ({ letters }: Results) =>
  letters.flatMap(({ letterId, airlines }) =>
    airlines.map(({ airlineId, place }) => `${letterId} ${airlineId} ${place}`),
  );

/** 4 airlines. UBN has 40 + 20 movements in use, and PEK has 30. */
const fourAirlines = () =>
  new World()
    .player('bo')
    .player('mira', {
      tiers: [
        ['noClipper', '2027-01-10'],
        ['clipperGold', '2027-01-11'],
      ],
    })
    .airline('steppe', { player: 'bo' })
    .airline('gobi', { player: 'mira' })
    .airline('altai', { player: 'mira' })
    .airline('old', {
      player: 'mira',
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-02-01'],
      ],
    })
    .rating('steppe', { sentOn: '2027-01-10' })
    .rating('gobi', {
      sentOn: '2027-01-11',
      after: 'steppe',
      answers: {
        fleet: [{ aircraftId: 'B738', number: 10 }],
        hubs: [hub('UBN', 20), hub('PEK', 30)],
        totalRoutes: 5,
      },
    })
    .rating('altai', { sentOn: '2027-01-12', answers: { country: 'CN', hubs: [hub('PEK', 0)] } })
    .rating('old', { sentOn: '2027-01-13', letter: 'letterB' });

test('the profile of an airline', () => {
  const { profile } = airline(results(fourAirlines()), 'gobi');
  assert.ok(profile);
  assert.equal(profile.fleetSize, 10);
  assert.deepEqual(profile.aircraftSizes, [
    { sizeId: 'large', number: 0, share: 0 },
    { sizeId: 'standard', number: 10, share: 1 },
  ]);
  assert.equal(profile.movements, 50);
  // 1 of the 5 routes is between 2 hubs, and it has 1.25 times the flights of an average route.
  assert.equal(profile.flights, 40);
  assert.equal(profile.flightsForEachAircraft, 4);
  // 40 flights are 20 flights in each direction, on 5 routes.
  assert.equal(profile.flightsForEachRoute, 4);
  // 9,000 departures in a year are 18,000 / 365 movements in a day.
  assert.equal(profile.countryShare, 50 / (18000 / 365));
  assert.equal(profile.countryShareOfHubsInCountry, 20 / (18000 / 365));
  assert.deepEqual(profile.hubs[0], {
    airportId: 'UBN',
    movements: 20,
    isActive: true,
    isMoreThanCapacity: false,
    airportShare: 20 / 60,
    airport: {
      id: 'UBN',
      movements: 60,
      dailyMovements: 40,
      runwaysAtOneTime: 1,
      stands: null,
      dailyCapacity: 60,
      basis: 'publishedCapacity',
      congestion: 1,
      fairShare: null,
      airlines: [
        { airlineId: 'steppe', movements: 40, share: 40 / 60, excess: 0 },
        { airlineId: 'gobi', movements: 20, share: 20 / 60, excess: 0 },
      ],
    },
  });
});

test('an airline that is INACTIVE is not in the shares', () => {
  const result = results(fourAirlines());
  assert.deepEqual(
    result.airports.get('UBN')?.airlines.map(({ airlineId }) => airlineId),
    ['steppe', 'gobi'],
  );
  assert.deepEqual(
    result.countries.get('MN')?.airlines.map(({ airlineId, movements }) => [airlineId, movements]),
    [
      ['steppe', 40],
      ['gobi', 50],
    ],
  );
  const { profile } = airline(result, 'old');
  assert.equal(profile?.countryShare, null);
  assert.equal(profile?.hubs[0]?.airportShare, null);
  assert.equal(profile?.hubs[0]?.airport.movements, 60);
});

test('a missing value or 0 gives no result', () => {
  const world = fourAirlines();
  const withoutPublished = edit(world.all(), 'world/capacities.json', (t) => (t.rows = []));
  const withoutRunways = edit(withoutPublished, 'world/runways.json', (t) => (t.rows = []));
  const withoutData = edit(withoutRunways, 'world/airports.json', ({ rows }) => {
    for (const row of rows) {
      row.dailyMovements = null;
      row.movementsDate = null;
      row.movementsSourceId = null;
    }
  });
  const { profile } = airline(results(world.with(withoutData)), 'altai');
  assert.equal(profile?.countryShare, null);
  // An airport without data gets an estimate from its size.
  assert.equal(profile?.hubs[0]?.airport.basis, 'sizeCapacity');
  assert.equal(profile?.hubs[0]?.isMoreThanCapacity, false);
  assert.equal(profile?.hubs[0]?.isActive, false);
  assert.equal(profile?.hubs[0]?.airportShare, 0);
});

test('an airline gets its place from its letter and its position', () => {
  assert.deepEqual(places(results(fourAirlines())), [
    'letterA altai 1',
    'letterA steppe 2',
    'letterA gobi 3',
    'letterB old null',
  ]);
});

test('a new evaluation removes the airline from its previous position', () => {
  const world = fourAirlines()
    .rating('altai', { sentOn: '2027-02-10', letter: 'letterB', after: 'old' })
    .rating('steppe', { sentOn: '2027-02-11', after: 'gobi' });
  assert.deepEqual(places(results(world)), [
    'letterA gobi 1',
    'letterA steppe 2',
    'letterB old null',
    'letterB altai 3',
  ]);
});

test('an airline is the last one with its letter if the airline before it is not there', () => {
  const world = fourAirlines().rating('altai', { sentOn: '2027-02-10', after: 'old' });
  const result = calculate(world.all(), DATE);
  assert.deepEqual(places(result).slice(0, 3), [
    'letterA steppe 1',
    'letterA gobi 2',
    'letterA altai 3',
  ]);
  assert.deepEqual(result.problems, [
    {
      path: 'records/evaluations/altai/20270210t1200.json',
      message: 'positionIsNotPossible airline=old letter=A',
    },
  ]);
});

test('an airline with a rating that is OUT OF DATE gets no place', () => {
  const on = (date: string) => airline(results(fourAirlines(), date), 'steppe').rating;
  assert.deepEqual(on('2027-04-10'), {
    condition: 'correct',
    evaluationId: 'steppe-20270110t1200',
    letterId: 'letterA',
    place: 2,
    lastDate: '2027-04-10',
  });
  assert.equal(on('2027-04-11').condition, 'outOfDate');
  assert.equal(on('2027-04-11').place, null);
});

test('a new evaluation of the same submission does not make the rating newer', () => {
  const world = fourAirlines().rating('steppe', { sentOn: '2027-01-10', acceptedOn: '2027-04-01' });
  // The new evaluation has the same submission. Thus, the area "growth" does not apply.
  const files = edit(world.all(), 'records/evaluations/steppe/20270401t1200.json', (record) =>
    record.areas.pop(),
  );
  const { rating } = airline(results(world.with(files), '2027-04-11'), 'steppe');
  assert.equal(rating.condition, 'outOfDate');
  assert.equal(rating.evaluationId, 'steppe-20270401t1200');
});

test('the changes from the previous submission', () => {
  const world = fourAirlines().rating('gobi', {
    sentOn: '2027-02-20',
    answers: {
      fleet: [{ aircraftId: 'B738', number: 25 }],
      hubs: [hub('PEK', 30), hub('ULN', 45)],
      totalRoutes: 5,
      parentCompany: 'Gobi Group',
    },
  });
  const files = addRow(world.all(), 'world/airports.json', 'ULN', {
    countryId: 'MN',
    latitude: 1,
    longitude: 1,
    dailyMovements: null,
    movementsDate: null,
    movementsSourceId: null,
    isLarge: false,
    sourceId: 'sample',
  });
  assert.deepEqual(airline(results(world.with(files)), 'gobi').profile?.changes, {
    previousSubmissionId: 'gobi-20270111t0800',
    days: 40,
    fleetSize: { before: 10, after: 25, quotient: 2.5 },
    movements: { before: 50, after: 75, quotient: 1.5 },
    routes: { before: 5, after: 5, quotient: 1 },
    answers: [
      {
        questionId: 'fleet',
        parts: [
          {
            before: { aircraftId: 'B738', number: 10 },
            after: { aircraftId: 'B738', number: 25 },
          },
        ],
      },
      {
        questionId: 'hubs',
        parts: [
          { before: hub('UBN', 20), after: null },
          { before: null, after: hub('ULN', 45) },
        ],
      },
      { questionId: 'parentCompany', parts: [{ before: null, after: 'Gobi Group' }] },
    ],
  });
});

test('a submission without an evaluation gives a new profile', () => {
  const world = fourAirlines().submission('gobi', {
    sentOn: '2027-02-20',
    answers: { hubs: [hub('UBN', 80)] },
  });
  const result = results(world);
  const { profile, newProfile } = airline(result, 'gobi');
  assert.equal(profile?.movements, 50);
  assert.equal(newProfile?.movements, 80);
  // The new movements replace the previous 20. The 40 movements of "steppe" stay.
  assert.equal(newProfile?.hubs[0]?.airport.movements, 120);
  assert.equal(newProfile?.hubs[0]?.airportShare, 80 / 120);
  assert.equal(newProfile?.hubs[0]?.airport.congestion, 2);
  assert.equal(newProfile?.hubs[0]?.isMoreThanCapacity, true);
  // The capacity is 60. Thus, "steppe" also has more than its fair share of 30.
  assert.equal(newProfile?.hubs[0]?.airport.fairShare, 30);
  assert.deepEqual(
    newProfile?.hubs[0]?.airport.airlines.map(({ airlineId, excess }) => [airlineId, excess]),
    [
      ['steppe', 10],
      ['gobi', 50],
    ],
  );
  assert.equal(newProfile?.changes?.days, 40);
  assert.equal(result.airports.get('UBN')?.movements, 60);
  assert.equal(airline(result, 'steppe').newProfile, null);
});

test('the Clipper conditions use each counted airline', () => {
  const mira = player(results(fourAirlines()), 'mira');
  assert.deepEqual(
    mira.countedAirlines.map(({ airlineId }) => airlineId),
    ['gobi', 'altai'],
  );
  assert.equal(mira.ratingsAreSufficient, true);
  assert.equal(mira.maximumAirlines, 3);
  assert.equal(mira.canStartAirline, true);
  // One month is complete from 2027-01-10 to 2027-03-01, and Clipper Silver makes 1 month necessary.
  assert.equal(mira.activeMonths, 1);
  assert.equal(mira.possibleTierId, 'clipperSilver');

  const onSilver = fourAirlines().player('mira', {
    tiers: [
      ['noClipper', '2027-01-10'],
      ['clipperSilver', '2027-01-11'],
    ],
  });
  // The player has 2 airlines, and 2 is the maximum.
  assert.equal(player(results(onSilver), 'mira').canStartAirline, false);

  const withB = fourAirlines().rating('gobi', { sentOn: '2027-02-20', letter: 'letterB' });
  const after = player(results(withB), 'mira');
  assert.equal(after.ratingsAreSufficient, false);
  assert.equal(after.canStartAirline, false);
  assert.equal(after.possibleTierId, 'noClipper');
});

test('a rating that is OUT OF DATE is not sufficient', () => {
  const { ratingsAreSufficient, countedAirlines } = player(
    results(fourAirlines(), '2027-04-12'),
    'mira',
  );
  assert.equal(ratingsAreSufficient, false);
  assert.deepEqual(countedAirlines, [
    { airlineId: 'gobi', letterId: 'letterA', condition: 'outOfDate', isSufficient: false },
    { airlineId: 'altai', letterId: 'letterA', condition: 'correct', isSufficient: true },
  ]);
});

test('the ACTIVE months start again after INACTIVE and after a lower tier', () => {
  const on = (data: object) =>
    player(results(new World().player('bo', data), '2027-12-01'), 'bo').activeSince;
  const tiers = [
    ['noClipper', '2027-01-10'],
    ['clipperGold', '2027-05-01'],
  ];
  assert.equal(on({ tiers }), '2027-01-10');
  assert.equal(on({ tiers: [...tiers, ['clipperSilver', '2027-06-01']] }), '2027-06-01');
  const statuses = [
    ['active', '2027-01-10'],
    ['inactive', '2027-06-10'],
    ['active', '2027-07-10'],
  ];
  assert.equal(on({ statuses }), '2027-07-10');
  assert.equal(on({ statuses: statuses.slice(0, 2) }), null);
  // One more change to the same status does not start the time again.
  assert.equal(on({ statuses: [...statuses, ['active', '2027-08-10']] }), '2027-07-10');
});

test('a player can start an airline again after their only airline stopped', () => {
  const world = (statuses: [string, string][]) =>
    new World()
      .player('bo')
      .airline('steppe', { player: 'bo', statuses })
      .rating('steppe', { sentOn: '2027-01-10', letter: 'letterD' });
  const active: [string, string] = ['active', '2027-01-10'];
  assert.equal(player(results(world([active])), 'bo').canStartAirline, false);
  const stopped = player(results(world([active, ['removed', '2027-02-01']])), 'bo');
  assert.equal(stopped.canStartAirline, true);
  assert.equal(stopped.ratingsAreSufficient, false);
  const away = new World().player('bo', { statuses: [active, ['inactive', '2027-02-01']] });
  assert.equal(player(results(away), 'bo').canStartAirline, false);
});

test('the sizes are missing if an aircraft type is defective', () => {
  const files = edit(fourAirlines().all(), 'world/aircraft.json', (table) => {
    delete table.rows[0].sizeId;
  });
  const { profile } = airline(calculate(files, DATE), 'gobi');
  assert.equal(profile?.fleetSize, 10);
  assert.equal(profile?.aircraftSizes, null);
});

test('a defective record does not stop the other records', () => {
  const world = fourAirlines();
  const files = edit(world.all(), 'records/submissions/gobi/20270111t0800.json', (record) => {
    record.answers.hubs = 'Ulaanbaatar';
  });
  const result = calculate(files, DATE);
  assert.deepEqual(result.problems, [
    { path: 'records/submissions/gobi/20270111t0800.json', message: 'hubs: must be array' },
  ]);
  assert.equal(airline(result, 'gobi').rating.condition, 'unrated');
  assert.equal(airline(result, 'gobi').profile, null);
  assert.equal(airline(result, 'steppe').profile?.hubs[0]?.airportShare, 1);
  assert.equal(airline(result, 'steppe').rating.place, 2);
});

test('a defective player does not change the places of other airlines', () => {
  const world = new World();
  for (const id of ['a', 'b', 'c', 'd']) world.player(id).airline(`air-${id}`, { player: id });
  world.rating('air-a', { sentOn: '2027-01-10' });
  for (const [index, id] of ['b', 'c', 'd'].entries())
    world.rating(`air-${id}`, { sentOn: `2027-01-1${index + 1}`, after: 'air-a' });
  const files = edit(world.all(), 'records/players/a.json', (record) =>
    record.timeAway.push({ startDate: '2027-02-02', endDate: '2027-02-01' }),
  );
  const result = calculate(files, DATE);
  assert.deepEqual(places(result), [
    'letterA air-a null',
    'letterA air-d 1',
    'letterA air-c 2',
    'letterA air-b 3',
  ]);
  assert.deepEqual(
    result.problems.map(({ path }) => path),
    ['records/players/a.json'],
  );
});

test('an answer that is missing gives no result, and not 0', () => {
  const files = edit(fourAirlines().all(), 'tables/form.json', (form) => {
    for (const row of form.rows) row.necessary = false;
  });
  const world = new World().with(files).rating('gobi', {
    sentOn: '2027-02-20',
    answers: { fleet: undefined, hubs: undefined },
  });
  const { profile } = airline(results(world), 'gobi');
  assert.equal(profile?.fleetSize, null);
  assert.equal(profile?.movements, null);
  assert.equal(profile?.countryShare, null);
  assert.deepEqual(profile?.changes?.fleetSize, { before: 10, after: null, quotient: null });
});

test('a question with an incorrect type does not stop the other values', () => {
  const files = edit(fourAirlines().all(), 'tables/form.json', (form) => {
    form.rows.find((row: { use: string }) => row.use === 'fleet').type = 'text';
  });
  const { profile } = airline(calculate(files, DATE), 'steppe');
  assert.equal(profile, null);
  const text = edit(files, 'records/submissions/steppe/20270110t0800.json', (record) => {
    record.answers.fleet = '12 B738';
  });
  assert.equal(airline(calculate(text, DATE), 'steppe').profile?.fleetSize, null);
  assert.equal(airline(calculate(text, DATE), 'steppe').profile?.movements, 40);
});

test('the places of a previous date use only the evaluations until that date', () => {
  const world = fourAirlines().rating('steppe', { sentOn: '2027-02-20', letter: 'letterB' });
  assert.equal(places(results(world, '2027-02-19'))[1], 'letterA steppe 2');
  assert.equal(places(results(world, '2027-02-20'))[2], 'letterB steppe 3');
});

test('the owner can change the mechanics with rows', () => {
  const world = fourAirlines();
  const rows = { startDate: '2027-01-01' };
  let files = addRow(world.all(), 'tables/letters.json', 'letterAPlus', {
    ...rows,
    sequence: 5,
    definition: 'Sample',
    areasForAirline: 1,
    sufficientForClipper: true,
    sufficientForNewAirline: true,
    function: 'correct',
  });
  files = addRow(files, 'tables/tiers.json', 'clipperDiamond', {
    ...rows,
    sequence: 40,
    maximumAirlines: 9,
    ratingsMustBeSufficient: true,
    activeMonths: 1,
    condition: null,
  });
  // This status keeps the airline in the shares, but the airline gets no place.
  files = addRow(files, 'tables/statuses.json', 'paused', {
    ...rows,
    sequence: 15,
    getsPlace: false,
    isInShares: true,
    isUsedForTier: false,
    isOnAllPages: true,
    isInStaffList: true,
    function: 'usual',
  });
  // A new question replaces the question about the fleet. The previous submissions stay correct.
  files = edit(files, 'tables/form.json', (form) => {
    const fleet = form.rows.find((row: { use: string }) => row.use === 'fleet');
    form.rows.push({ ...fleet, id: 'fleetNow', startDate: '2027-02-15' });
    fleet.endDate = '2027-02-15';
  });
  world
    .with(files)
    .player('bo', {
      statuses: [
        ['active', '2027-01-10'],
        ['paused', '2027-02-01'],
      ],
    })
    .rating('altai', { sentOn: '2027-02-10', letter: 'letterAPlus' })
    .rating('gobi', {
      sentOn: '2027-02-20',
      after: 'steppe',
      answers: { fleet: undefined, fleetNow: [{ aircraftId: 'B738', number: 7 }] },
    });
  const result = results(world);
  assert.deepEqual(places(result), [
    'letterAPlus altai 1',
    'letterA steppe null',
    'letterA gobi 2',
    'letterB old null',
  ]);
  assert.equal(player(result, 'mira').possibleTierId, 'clipperDiamond');
  assert.equal(airline(result, 'steppe').profile?.fleetSize, 12);
  assert.equal(airline(result, 'gobi').profile?.fleetSize, 7);
  // The new submission of "altai" also has movements at UBN.
  assert.deepEqual(
    result.airports.get('UBN')?.airlines.map(({ airlineId }) => airlineId),
    ['steppe', 'gobi', 'altai'],
  );
});
