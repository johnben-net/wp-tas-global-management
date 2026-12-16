// The values that the model gives to the pages "Players" and "Staff list".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choicesOfAirlines, listAirlines } from '../src/model/airline-list.ts';
import {
  choicesOfPlayers,
  filterOfPlayer,
  filterPlayers,
  listPlayers,
} from '../src/model/player-list.ts';
import { find } from '../src/model/register.ts';
import { openRegister } from '../src/model/results.ts';
import { describeStaffPage } from '../src/model/staff-page.ts';
import { edit, rowIn } from './sample.ts';
import { SAMPLE_DATE, sampleWorld } from './sample-world.ts';
import { World } from './world.ts';

const open = openRegister(sampleWorld(), SAMPLE_DATE);
const players = listPlayers(open);
const idsOf = (items: readonly { readonly id: string }[]) => items.map(({ id }) => id);
const findIds = (filter: object) =>
  idsOf(filterPlayers(players, { ...filterOfPlayer(players, ''), ...filter }));

test('the ACTIVE players are first, then the highest tier, and then the names', () => {
  assert.deepEqual(idsOf(players), [
    'anke',
    'maren',
    'marlow',
    'wanjiku',
    'callum',
    'drew',
    'hart',
    'mateo',
    'priya',
    'tiago',
    'devon',
  ]);
});

test('a player has the number of airlines that the register uses for the tier', () => {
  const numbersOf = (id: string) => {
    const player = players.find((item) => item.id === id);
    return [player?.countedAirlines, player?.maximumAirlines, idsOf(player?.airlines ?? [])];
  };
  assert.deepEqual(numbersOf('anke'), [1, 3, ['amberline']]);
  // The register does not count an airline that is REMOVED, but the player has it.
  assert.deepEqual(numbersOf('drew'), [0, 1, ['halcyon']]);
});

test('the airlines of a player have the sequence of their ratings', () => {
  const files = edit(sampleWorld(), 'records/airlines/fjordlys.json', (airline) => {
    airline.playerId = 'tiago';
  });
  const player = listPlayers(openRegister(files, SAMPLE_DATE)).find(({ id }) => id === 'tiago');
  assert.deepEqual(idsOf(player?.airlines ?? []), ['fjordlys', 'lusovia']);
});

test('the filters find players', () => {
  assert.deepEqual(findIds({ selected: { tier: 'clipperGold' } }), ['anke']);
  assert.deepEqual(findIds({ selected: { status: 'inactive' } }), ['devon']);
  assert.deepEqual(findIds({ text: 'LUSOVIA' }), ['tiago'], 'the name of an airline');
  assert.deepEqual(findIds({ text: 'mar' }), ['maren', 'marlow']);
  assert.deepEqual(findIds({ text: 'mar', selected: { tier: 'noClipper' } }), []);
  assert.equal(findIds({ selected: { tier: '', status: '' } }).length, players.length);
});

test('the lists have the highest tier first, and each list has a label', () => {
  const choices = choicesOfPlayers(open, players);
  assert.deepEqual(
    choices.map(({ id, items }) => [id, idsOf(items)]),
    [
      ['tier', ['clipperGold', 'clipperSilver', 'noClipper']],
      ['status', ['active', 'inactive']],
    ],
  );
  for (const { id } of choices) assert.ok(find(open.register, 'labels', id), id);
});

test('the identifier of a player shows only this player', () => {
  // The names of the other players and of an airline contain the name "bo".
  const world = new World()
    .player('bo')
    .player('bob')
    .player('kim')
    .airline('bongo', { player: 'kim' });
  const all = listPlayers(openRegister(world.all(), '2027-02-01'));
  const filter = filterOfPlayer(all, 'bo');
  assert.deepEqual(idsOf(filterPlayers(all, filter)), ['bo']);
  assert.equal(filter.text, 'bo');
  const afterChange = { ...filter, text: 'bo', playerId: '' };
  assert.deepEqual(idsOf(filterPlayers(all, afterChange)), ['bo', 'bob', 'kim']);
  for (const id of ['', 'no-one'])
    assert.equal(filterPlayers(all, filterOfPlayer(all, id)).length, 3);
});

test('the list gives the date when the status started, also after a lower tier', () => {
  const world = new World()
    .player('bo', {
      tiers: [
        ['noClipper', '2027-01-10'],
        ['clipperGold', '2027-01-20'],
        ['clipperSilver', '2027-02-07'],
      ],
    })
    .player('ivo', {
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-02-01'],
      ],
    })
    .player('abe', { statuses: [['active', '2027-03-01']] });
  const all = listPlayers(openRegister(world.all(), '2027-02-10'));
  assert.deepEqual(
    all.map(({ id, status, statusAt }) => [id, status?.label, statusAt?.slice(0, 10)]),
    [
      ['bo', 'ACTIVE', '2027-01-10'],
      ['ivo', 'INACTIVE', '2027-02-01'],
      // The first status of this player starts after the date.
      ['abe', undefined, undefined],
    ],
  );
});

test('a list has a value also if the row of the value is defective', () => {
  const files = edit(sampleWorld(), 'world/countries.json', (countries) => {
    rowIn(countries, 'PT').label = 4;
  });
  const register = openRegister(files, SAMPLE_DATE);
  const [countries] = choicesOfAirlines(register, listAirlines(register));
  assert.deepEqual(countries?.items.at(-1), { id: 'PT', label: 'PT' });
});

test('the staff list has the decisions and the problems that a player can correct', () => {
  const { date, decisions, corrections, report } = describeStaffPage(open);
  assert.equal(date, SAMPLE_DATE);
  assert.deepEqual(
    decisions.map(({ cause, player, airline, tier, status }) =>
      [cause, player.label, airline?.name ?? '-', tier?.label ?? status?.label ?? '-'].join(', '),
    ),
    [
      'ratingIsNotSufficient, marlow, Crown Republic, No Clipper status',
      'evaluationIsMissing, priya, Saffron Air, -',
      'noActiveAirline, drew, -, INACTIVE',
      'auditHasNoResult, callum, Thistle Airways, -',
      'higherTierIsPossible, maren, -, Clipper Gold',
      'higherTierIsPossible, wanjiku, -, Clipper Gold',
      'evaluationIsMissing, callum, Thistle Airways, -',
    ],
  );
  assert.deepEqual(
    corrections.map(({ cause, airline, lastDate, remainingDays }) => [
      cause,
      airline?.name,
      lastDate,
      remainingDays,
    ]),
    [
      ['airportIsFull', 'Lusovia', '2027-04-10', 21],
      ['airportIsFull', 'Atlântica Norte', '2027-04-10', 21],
      ['ratingIsOutOfDate', 'Cordillera del Sur', '2027-04-17', 28],
    ],
  );
  // The correction time has 31 days.
  assert.equal(corrections[2]?.remainingPart, 28 / 31);
  assert.deepEqual(corrections[0]?.airport, {
    id: 'LIS',
    label: find(open.register, 'airports', 'LIS')?.label,
  });
  assert.deepEqual(report, []);
});

test('if a new form waits after the correction time, the staff must only examine the form', () => {
  const world = new World()
    .player('bo')
    .airline('steppe', { player: 'bo' })
    .rating('steppe', { sentOn: '2027-01-10', letter: 'letterB' })
    .submission('steppe', { sentOn: '2027-05-01' });
  const causesOn = (date: string) => {
    const { number, decisions, corrections } = describeStaffPage(openRegister(world.all(), date));
    assert.equal(number, decisions.length + corrections.length);
    return [decisions, corrections].map((lines) => lines.map(({ cause }) => cause));
  };
  // The last date of the correction time is 2027-05-11.
  assert.deepEqual(causesOn('2027-05-11'), [['evaluationIsMissing'], ['ratingIsOutOfDate']]);
  assert.deepEqual(causesOn('2027-05-12'), [['evaluationIsMissing'], []]);
});

test('each cause and each decision has a label', () => {
  // Bo has too many airlines. Ivo stopped, and some months are complete after that date.
  const world = new World()
    .player('bo')
    .airline('steppe', { player: 'bo' })
    .airline('gobi', { player: 'bo' })
    .player('ivo', {
      statuses: [
        ['active', '2027-01-10'],
        ['inactive', '2027-02-01'],
      ],
      tiers: [
        ['noClipper', '2027-01-10'],
        ['clipperSilver', '2027-01-11'],
      ],
    })
    .airline('altai', { player: 'ivo' });
  const lines = [open, openRegister(world.all(), '2027-05-02')].flatMap((register) => {
    const { decisions, corrections } = describeStaffPage(register);
    return [...decisions, ...corrections];
  });
  assert.equal(new Set(lines.map(({ cause }) => cause)).size, 10);
  for (const { cause, causeText, decisionText } of lines) {
    // A text with a value that is missing contains the name of the value.
    for (const text of [causeText, decisionText]) assert.doesNotMatch(text, /[{}]/, cause);
    assert.notEqual(causeText, cause);
    assert.notEqual(decisionText, cause);
  }
});

test('the remaining time starts again after a tier change, and it is 0 after the last date', () => {
  const world = new World()
    .player('bo', {
      tiers: [
        ['noClipper', '2027-01-10'],
        ['clipperGold', '2027-01-20'],
        ['clipperSilver', '2027-04-07'],
      ],
    })
    .airline('steppe', { player: 'bo' })
    .rating('steppe', { sentOn: '2027-01-10' })
    .rating('steppe', { sentOn: '2027-03-05', letter: 'letterB' });
  const lineOn = (date: string) => {
    const { decisions, corrections } = describeStaffPage(openRegister(world.all(), date));
    return [...decisions, ...corrections].find(({ cause }) => cause === 'ratingIsNotSufficient');
  };
  // The correction time is from 2027-04-07 to 2027-05-07.
  assert.deepEqual(
    [lineOn('2027-04-07')?.remainingDays, lineOn('2027-04-07')?.remainingPart],
    [30, 1],
  );
  assert.equal(lineOn('2027-04-22')?.remainingPart, 0.5);
  assert.deepEqual(
    [lineOn('2027-05-08')?.remainingDays, lineOn('2027-05-08')?.remainingPart],
    [0, 0],
  );
  assert.equal(lineOn('2027-05-08')?.tier?.label, 'No Clipper status');
  assert.equal(lineOn('2027-04-06')?.tier?.label, 'Clipper Silver');
});
