// The values that the model gives to the pages.
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { basename } from 'node:path';
import { test } from 'node:test';
import {
  choicesOfAirlines,
  filterAirlines,
  listAirlines,
  partsOfList,
} from '../src/model/airline-list.ts';
import { type AnswerItem, describeAirlinePage } from '../src/model/airline-page.ts';
import { linesOf, TYPES_OF_ANSWERS } from '../src/model/answers.ts';
import { levelOf } from '../src/model/names.ts';
import { find } from '../src/model/register.ts';
import { openRegister } from '../src/model/results.ts';
import type { Files } from '../src/model/types.ts';
import { addRow, edit } from './sample.ts';
import { SAMPLE_DATE, sampleWorld } from './sample-world.ts';
import { World } from './world.ts';

const open = openRegister(sampleWorld(), SAMPLE_DATE);
const airlines = listAirlines(open);
const NO_FILTER = { text: '', isOnAllPages: true, selected: {} };
const findIds = (filter: object) =>
  filterAirlines(airlines, { ...NO_FILTER, ...filter }).map(({ id }) => id);

test('the sample world has no problems', () => {
  assert.deepEqual(open.results.problems, []);
});

test('the list has the sequence of the ratings, and the airlines without a rating are last', () => {
  assert.deepEqual(findIds({}), [
    'fjordlys',
    'amberline',
    'kilima',
    'lusovia',
    'cordillera',
    'atlantica',
    'thistle',
    'crown',
    'saffron',
  ]);
});

test('the filters find airlines', () => {
  assert.deepEqual(findIds({ isOnAllPages: false }), ['prairie', 'halcyon']);
  assert.deepEqual(findIds({ selected: { country: 'PT' } }), ['lusovia', 'atlantica']);
  assert.deepEqual(findIds({ text: 'ATLANTICA' }), ['atlantica'], 'the marks are not necessary');
  assert.deepEqual(findIds({ text: 'tiago' }), ['lusovia'], 'the player');
  assert.deepEqual(
    findIds({ text: 'humberto lis' }),
    ['lusovia', 'atlantica'],
    'all words of a hub',
  );
  assert.deepEqual(findIds({ text: 'lis', selected: { country: 'GB' } }), []);
  const [countries] = choicesOfAirlines(open, airlines);
  assert.deepEqual(countries?.items.slice(0, 2), [
    { id: 'CA', label: 'Canada' },
    { id: 'CL', label: 'Chile' },
  ]);
});

test('each filter has a label', () => {
  for (const { id } of choicesOfAirlines(open, airlines))
    assert.ok(find(open.register, 'labels', id), id);
});

test('each part of the list has the name of its first status', () => {
  const names = (files: Files) => partsOfList(openRegister(files, SAMPLE_DATE));
  assert.deepEqual(names(sampleWorld()), [
    { value: true, label: 'ACTIVE' },
    { value: false, label: 'INACTIVE' },
  ]);
  const files = edit(sampleWorld(), 'tables/statuses.json', ({ rows }) => {
    rows[0].label = 'FLYING';
  });
  assert.equal(names(files)[0]?.label, 'FLYING');
});

test('an airline without a submission has empty values', () => {
  const world = new World().player('bo').airline('new-air', { player: 'bo' });
  const [airline] = listAirlines(openRegister(world.all(), '2027-02-01'));
  assert.equal(airline?.name, 'new-air');
  assert.deepEqual(airline?.sign, { letter: null, place: null, condition: 'unrated' });
  assert.deepEqual([airline?.country, airline?.fleetSize, airline?.sentAt], [null, null, null]);
});

test('the status of a player applies to the airline, with its date', () => {
  const world = new World()
    .player('bo', {
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-01-20'],
      ],
    })
    .airline('new-air', { player: 'bo' });
  const [airline] = listAirlines(openRegister(world.all(), '2027-02-01'));
  assert.equal(airline?.status?.label, 'INACTIVE');
  assert.equal(airline?.status?.startDate, '2027-01-20');
  assert.equal(airline?.isOnAllPages, false);
});

test('if the airline and its player have the same status, its first date applies', () => {
  const world = new World()
    .player('bo', {
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-01-20'],
      ],
    })
    .airline('new-air', {
      player: 'bo',
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-03-20'],
      ],
    });
  const open = openRegister(world.all(), '2027-05-01');
  assert.equal(listAirlines(open)[0]?.status?.startDate, '2027-01-20');
  const item = open.results.staffList.find(({ cause }) => cause === 'airlineIsInactive');
  assert.equal(item?.startDate, '2027-01-20');
});

test('if the record of a player is defective, the list does not show the airline', () => {
  const files = edit(sampleWorld(), 'records/players/drew.json', (player) => {
    player.discordName = '';
  });
  const ids = listAirlines(openRegister(files, SAMPLE_DATE)).map(({ id }) => id);
  assert.ok(!ids.includes('halcyon'));
  assert.equal(ids.length, airlines.length - 1);
});

test('the airline page gives the last evaluation, and all evaluations with the newest first', () => {
  const page = describeAirlinePage(open, 'lusovia');
  assert.equal(page?.airline.sign.letter?.label, 'B');
  assert.equal(page?.airline.codes, 'LV / LSV');
  assert.equal(page?.lastDate, '2027-06-10');
  assert.equal(page?.newSubmissionAt, null);
  assert.deepEqual(
    page?.evaluations.map(({ date, letter, fleetSize }) => [date, letter?.label, fleetSize]),
    [
      ['2027-03-10', 'B', 92],
      ['2026-12-17', 'A', 71],
    ],
  );
  assert.deepEqual(page?.areas[1], {
    id: 'growth',
    label: 'Growth',
    letter: { id: 'letterC', label: 'C', function: 'caution' },
    notes: ['21 more aircraft in 83 days', 'No cause found'],
  });
  const [airlineType, parentCompany, routeList, ...others] = page?.answers ?? [];
  const textsOf = (item: AnswerItem | undefined) =>
    linesOf(open.register, item?.type ?? '', item?.answer, String);
  assert.deepEqual(textsOf(airlineType), ['FSC']);
  assert.deepEqual(textsOf(parentCompany), ['Grupo Lusovia']);
  assert.match(textsOf(routeList)[2] ?? '', /^PDL-FNC\/OPO/);
  assert.deepEqual(others, []);
  assert.equal(describeAirlinePage(open, 'no-air'), undefined);
});

test('the fleet shows the changes, also of a type that the airline does not have now', () => {
  const fleet = (numbers: Readonly<Record<string, number>>) => ({
    fleet: Object.entries(numbers).map(([aircraftId, number]) => ({ aircraftId, number })),
  });
  const world = new World();
  const files = addRow(world.all(), 'world/aircraft.json', 'A20N', {
    service: 'passenger',
    sourceId: 'sample',
  });
  world
    .with(files)
    .player('bo')
    .airline('new-air', { player: 'bo' })
    .rating('new-air', { sentOn: '2027-01-10', answers: fleet({ B738: 10 }) })
    .rating('new-air', { sentOn: '2027-01-20', answers: fleet({ A20N: 4 }) });
  const first = describeAirlinePage(openRegister(world.all(), '2027-01-11'), 'new-air');
  assert.deepEqual(first?.fleet, [
    { id: 'B738', label: 'B738', number: 10, change: null, quotient: 1 },
  ]);
  const last = describeAirlinePage(openRegister(world.all(), '2027-01-21'), 'new-air');
  assert.deepEqual(
    last?.fleet.map(({ id, number, change }) => [id, number, change]),
    [
      ['A20N', 4, 4],
      ['B738', 0, -10],
    ],
  );
});

test('a submission without an evaluation is the new form, and the last rating applies', () => {
  const page = describeAirlinePage(open, 'thistle');
  assert.equal(page?.newSubmissionAt, '2027-03-18T08:00Z');
  assert.equal(page?.totals.fleetSize.after, 52);
  const unrated = describeAirlinePage(open, 'saffron');
  assert.equal(unrated?.totals.fleetSize.after, 54);
  assert.deepEqual(unrated?.areas, []);
});

test('the level of an airport compares its movements with the real movements and the capacity', () => {
  const levels = (dailyMovements: number | null, dailyCapacity: number | null) =>
    [0, 300, 301, 700, 701].map(
      (movements) =>
        levelOf(open.register, { movements, dailyMovements, dailyCapacity }, SAMPLE_DATE)?.id,
    );
  assert.deepEqual(levels(300, 700), ['low', 'low', 'moderate', 'moderate', 'high']);
  // If the capacity is the real movements, no airport has the level "moderate".
  assert.deepEqual(levels(300, 300), ['low', 'low', 'high', 'high', 'high']);
  const none = undefined;
  // Without the real movements, only an airport with too many movements has a level.
  assert.deepEqual(levels(null, 700), [none, none, none, none, 'high']);
  assert.deepEqual(levels(null, null), [none, none, none, none, none]);
});

test('the model can show each type of answer', () => {
  const types = globSync('schemas/answer-types/*.json').map((path) =>
    basename(path, '.schema.json'),
  );
  assert.deepEqual([...TYPES_OF_ANSWERS].sort(), types.sort());
  const lines = (type: string, answer: unknown) =>
    linesOf(open.register, type, answer, (number) => `${number} in total`);
  assert.deepEqual(lines('country', 'PT'), ['Portugal']);
  assert.deepEqual(lines('iataCode', 'LV'), ['LV']);
  assert.deepEqual(lines('airlineType', 'lcc'), ['LCC']);
  assert.deepEqual(lines('alliance', 'blue-sky'), ['blue-sky']);
  assert.deepEqual(lines('aircraftList', [{ aircraftId: 'A20N', number: 4 }]), [
    '4 in total Airbus A320neo',
  ]);
  assert.deepEqual(lines('hubList', [{ airportId: 'LIS', dailyMovements: 40 }]), [
    'LIS 40 in total',
  ]);
  const routes = ['OPO', 'FAO'].map((id) => ({ fromAirportId: 'LIS', toAirportId: id }));
  assert.deepEqual(lines('routeList', [...routes, { fromAirportId: 'OPO', toAirportId: 'FAO' }]), [
    'LIS-OPO/FAO',
    'OPO-FAO',
  ]);
  assert.deepEqual(lines('number', 4), ['4 in total']);
});
