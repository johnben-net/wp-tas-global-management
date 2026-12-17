import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRegister } from '../src/model/register-checks.ts';
import type { Files } from '../src/model/types.ts';
import {
  add,
  type Data,
  EVALUATION,
  edit,
  evaluation,
  SUBMISSION,
  sampleFiles,
  sendFrom,
  submission,
  userIdOf,
} from './sample.ts';

const BEFORE = sampleFiles();
const BO = 'records/players/bo.json';
const AUDIT = 'records/audits/ubn-gru.json';

const send = (after: Files, account = 'pat-account', before = BEFORE) =>
  sendFrom(before, after, account);

const newChange = (id: Data, staffId = 'pat') => ({
  ...id,
  at: '2026-12-20T10:00Z',
  staffId,
  cause: 'Sample cause',
});
const newAirline = (id: string, playerId: string): Data => ({
  schemaVersion: 1,
  id,
  playerId,
  startDate: '2026-12-20',
  statusChanges: [newChange({ statusId: 'active' })],
});

test('a staff member can add the application of a new player', () => {
  const sent = submission('new-air', '2026-12-20T09:00Z');
  const areas = ['scale', 'network', 'fleet', 'world'];
  const records: Readonly<Record<string, Data>> = {
    'records/players/new.json': {
      ...JSON.parse(BEFORE.get(BO) ?? ''),
      id: 'new',
      discordName: 'new',
      discordUserId: userIdOf('new'),
      startDate: '2026-12-20',
      statusChanges: [newChange({ statusId: 'active' })],
      tierChanges: [newChange({ tierId: 'noClipper' })],
    },
    'records/airlines/new-air.json': newAirline('new-air', 'new'),
    'records/submissions/new-air/20261220t0900.json': sent,
    'records/evaluations/new-air/20261220t1200.json': evaluation(
      'new-air',
      sent.id,
      '2026-12-20T12:00Z',
      areas,
    ),
    'records/alliances/new-sky.json': {
      schemaVersion: 1,
      id: 'new-sky',
      name: 'New Sky',
      startDate: '2026-12-20',
      playerId: 'new',
    },
  };
  const after = Object.entries(records).reduce(
    (files, [path, record]) => add(files, path, record),
    BEFORE,
  );
  assert.deepEqual(checkRegister(after), []);
  assert.deepEqual(send(after), []);
});

test('a staff member can add records until their end date', () => {
  const rename = (files: Files) => edit(files, BO, (player) => (player.discordName = 'bo-2'));
  const withEnd = (endDate: string) =>
    edit(BEFORE, 'tables/staff.json', (table) => (table.rows[1].endDate = endDate));
  const later = withEnd('2027-06-30');
  assert.deepEqual(send(rename(later), 'pat-account', later), []);
  const stopped = withEnd('2026-12-31');
  assert.match(send(rename(stopped), 'pat-account', stopped).join(), /accountIsNotStaffMember/);
});

test('a staff member can add a submission and its evaluation', () => {
  const sent = submission('steppe-air', '2026-12-20T09:00Z');
  const accepted = evaluation('steppe-air', sent.id, '2026-12-20T12:00Z', [
    'scale',
    'growth',
    'network',
    'fleet',
    'world',
  ]);
  const after = add(
    add(BEFORE, 'records/submissions/steppe-air/20261220t0900.json', sent),
    'records/evaluations/steppe-air/20261220t1200.json',
    accepted,
  );
  assert.deepEqual(checkRegister(after), []);
  assert.deepEqual(send(after), []);
});

test('a staff member can add a status change, a Discord name, and a row to `timeAway`', () => {
  const after = edit(BEFORE, BO, (player) => {
    player.statusChanges.push(newChange({ statusId: 'inactive' }));
    player.discordName = 'bo-2';
    player.timeAway.push({ startDate: '2026-12-20', endDate: null });
  });
  assert.deepEqual(send(after), []);
});

test('a staff member can complete an audit that a different staff member started', () => {
  const result = { decision: 'notRealistic', cause: 'No demand', at: '2026-12-20T10:00Z' };
  const after = edit(BEFORE, AUDIT, (audit) => (audit.result = { ...result, staffId: 'pat' }));
  assert.deepEqual(send(after), []);
  const again = edit(after, AUDIT, (audit) => (audit.result.decision = 'realistic'));
  assert.deepEqual(send(again, 'pat-account', after), ['result: fieldCannotChange']);
});

const REFUSED: readonly [name: string, after: Files, account: string, message: RegExp][] = [
  [
    'a person who is not staff',
    edit(BEFORE, BO, (p) => (p.discordName = 'x')),
    'x',
    /accountIsNotStaffMember/,
  ],
  [
    'a person who adds their name to the staff table',
    edit(BEFORE, 'tables/staff.json', (table) =>
      table.rows.push({ ...table.rows[1], id: 'new', gitHubAccount: 'new-account' }),
    ),
    'new-account',
    /accountIsNotStaffMember/,
  ],
  [
    'a change to a table',
    edit(BEFORE, 'tables/letters.json', (table) => (table.rows[3].sufficientForClipper = true)),
    'pat-account',
    /onlyOwnerCanChange/,
  ],
  [
    'a change to a previous submission',
    edit(BEFORE, SUBMISSION, (record) => (record.answers.totalRoutes = 9)),
    'pat-account',
    /answers: fieldCannotChange/,
  ],
  [
    'a change to a previous evaluation',
    edit(BEFORE, EVALUATION, (record) => (record.areas[0].letterId = 'letterD')),
    'pat-account',
    /areas: fieldCannotChange/,
  ],
  [
    'a change to a previous status change',
    edit(BEFORE, BO, (player) => (player.statusChanges[0].cause = 'Other')),
    'pat-account',
    /previousItemIsDifferent/,
  ],
  [
    'a different player for an airline',
    edit(BEFORE, 'records/airlines/steppe-air.json', (airline) => (airline.playerId = 'kim')),
    'pat-account',
    /playerId: fieldCannotChange/,
  ],
  [
    'a different start date',
    edit(BEFORE, BO, (player) => (player.startDate = '2020-01-01')),
    'pat-account',
    /startDate: fieldCannotChange/,
  ],
  [
    'a record that is not there',
    new Map([...BEFORE].filter(([path]) => path !== AUDIT)),
    'pat-account',
    /recordIsRemoved/,
  ],
  [
    'the name of a different staff member',
    edit(BEFORE, BO, (player) =>
      player.statusChanges.push(newChange({ statusId: 'inactive' }, 'kim')),
    ),
    'pat-account',
    /staffMemberIsDifferent/,
  ],
  [
    'a staff member who changes their tier',
    edit(BEFORE, 'records/players/kim.json', (player) =>
      player.tierChanges.push(newChange({ tierId: 'clipperGold' }, 'kim')),
    ),
    'kim-account',
    /recordIsAboutStaffMember/,
  ],
  [
    'a staff member who adds a submission for their airline',
    add(
      BEFORE,
      'records/submissions/kim-air/20261220t0900.json',
      submission('kim-air', '2026-12-20T09:00Z', 'kim'),
    ),
    'kim-account',
    /recordIsAboutStaffMember/,
  ],
  [
    'an evaluation that replaces a previous evaluation with a new name',
    add(
      new Map([...BEFORE].filter(([path]) => path !== EVALUATION)),
      'records/evaluations/steppe-air/20261216t1201.json',
      evaluation('steppe-air', 'steppe-air-20261216t0900', '2026-12-16T12:01Z', ['scale']),
    ),
    'pat-account',
    /recordIsRemoved/,
  ],
  [
    'a time after the time of the check',
    edit(BEFORE, BO, (player) =>
      player.statusChanges.push({
        ...newChange({ statusId: 'inactive' }),
        at: '2099-01-01T00:00Z',
      }),
    ),
    'pat-account',
    /timeIsAfterCheck/,
  ],
  [
    'a new player who starts with a high tier',
    add(BEFORE, 'records/players/new.json', {
      ...JSON.parse(BEFORE.get(BO) ?? ''),
      id: 'new',
      discordName: 'new',
      discordUserId: userIdOf('new'),
      tierChanges: [newChange({ tierId: 'clipperPlatinum' })],
      statusChanges: [newChange({ statusId: 'active' })],
    }),
    'pat-account',
    /tierChanges: startIsNotCorrect id=noClipper/,
  ],
  [
    'a new airline that starts INACTIVE',
    add(BEFORE, 'records/airlines/new-air.json', {
      ...newAirline('new-air', 'bo'),
      statusChanges: [newChange({ statusId: 'inactive' })],
    }),
    'pat-account',
    /startIsNotCorrect id=active/,
  ],
  [
    'a staff member who adds a player record with their Discord user ID',
    add(BEFORE, 'records/players/new.json', {
      ...JSON.parse(BEFORE.get(BO) ?? ''),
      id: 'new',
      discordName: 'a different name',
      discordUserId: userIdOf('pat'),
    }),
    'pat-account',
    /recordIsAboutStaffMember/,
  ],
  [
    'a new airline above the maximum',
    add(BEFORE, 'records/airlines/new-air.json', newAirline('new-air', 'bo')),
    'pat-account',
    /airlinesAreMoreThanMaximum maximum=1 number=2/,
  ],
  [
    'an INACTIVE airline that becomes ACTIVE above the maximum',
    edit(BEFORE, 'records/airlines/old-air.json', (airline) =>
      airline.statusChanges.push(newChange({ statusId: 'active' })),
    ),
    'pat-account',
    /airlinesAreMoreThanMaximum maximum=1 number=2/,
  ],
];

for (const [name, after, account, message] of REFUSED) {
  test(`stops ${name}`, () => {
    const messages = send(after, account);
    assert.ok(
      messages.some((text) => message.test(text)),
      `${message} is not in: ${messages.join(' | ') || 'no problems'}`,
    );
  });
}

test('a player with Clipper Silver can have 2 airlines', () => {
  const after = add(BEFORE, 'records/airlines/kim-two.json', newAirline('kim-two', 'kim'));
  assert.deepEqual(send(after), []);
});

const OVER = ['new-air', 'third-air'].reduce(
  (files, id) => add(files, `records/airlines/${id}.json`, newAirline(id, 'bo')),
  BEFORE,
);

test('a player can go from 3 airlines to 2, although the maximum is 1', () => {
  const after = edit(OVER, 'records/airlines/new-air.json', (airline) =>
    airline.statusChanges.push(newChange({ statusId: 'inactive' })),
  );
  assert.deepEqual(send(after, 'pat-account', OVER), []);
});

test('stops a player who becomes ACTIVE again with too many airlines', () => {
  const away = edit(OVER, BO, (player) =>
    player.statusChanges.push(newChange({ statusId: 'inactive' })),
  );
  const after = edit(away, BO, (player) =>
    player.statusChanges.push(newChange({ statusId: 'active' })),
  );
  assert.deepEqual(send(after, 'pat-account', away), [
    'airlinesAreMoreThanMaximum maximum=1 number=3',
  ]);
});

test('the owner can correct a previous record', () => {
  const after = edit(BEFORE, SUBMISSION, (record) => (record.answers.totalRoutes = 9));
  assert.deepEqual(send(after, 'Owner-Account'), []);
});

test('stops a new airline that replaces an airline of a player above the maximum', () => {
  const start = add(BEFORE, 'records/airlines/new-air.json', newAirline('new-air', 'bo'));
  const without = edit(start, 'records/airlines/new-air.json', (airline) =>
    airline.statusChanges.push(newChange({ statusId: 'inactive' })),
  );
  const after = add(without, 'records/airlines/third-air.json', newAirline('third-air', 'bo'));
  assert.deepEqual(send(after, 'pat-account', start), [
    'airlinesAreMoreThanMaximum maximum=1 number=2',
  ]);
});

test('a staff member can complete a row of `timeAway`, but cannot change its start', () => {
  const start = edit(BEFORE, BO, (player) =>
    player.timeAway.push({ startDate: '2026-12-20', endDate: null }),
  );
  const complete = edit(start, BO, (player) => (player.timeAway[0].endDate = '2026-12-28'));
  assert.deepEqual(send(complete, 'pat-account', start), []);
  const different = edit(start, BO, (player) => (player.timeAway[0].startDate = '2026-12-01'));
  assert.match(send(different, 'pat-account', start).join(), /previousItemIsDifferent/);
  const removed = edit(start, BO, (player) => (player.timeAway = []));
  assert.match(send(removed, 'pat-account', start).join(), /previousItemIsDifferent/);
});

/** Adds a submission and its evaluation on the same day. */
function evaluate(files: Files, airlineId: string, day: string, data: Data = {}): Files {
  const { after = null, letter = 'letterA', sentOn = day, areas = [] } = data;
  const sent = submission(airlineId, `2026-12-${sentOn}T09:00Z`);
  const time = `2026-12-${day}T12:00Z`;
  const all = ['scale', 'network', 'fleet', 'world', ...areas];
  const record = evaluation(airlineId, sent.id, time, all);
  return add(
    add(files, `records/submissions/${airlineId}/202612${sentOn}t0900.json`, sent),
    `records/evaluations/${airlineId}/202612${day}t1200.json`,
    {
      ...record,
      areas: record.areas.map((area) => ({ ...area, letterId: letter })),
      afterAirlineId: after,
    },
  );
}

test('stops an evaluation with an incorrect position, but not because of a previous one', () => {
  assert.deepEqual(send(evaluate(BEFORE, 'old-air', '20', { after: 'steppe-air' })), []);
  // At this time, "kim-air" has no evaluation.
  const incorrect = evaluate(BEFORE, 'old-air', '20', { after: 'kim-air' });
  assert.match(send(incorrect).join(), /positionIsNotPossible airline=kim-air letter=A/);
  assert.deepEqual(
    send(evaluate(incorrect, 'old-air', '22', { areas: ['growth'] }), 'pat-account', incorrect),
    [],
  );
});

test('stops a late evaluation that changes the position of a previous one', () => {
  const before = evaluate(BEFORE, 'old-air', '22', { after: 'steppe-air' });
  const change = { letter: 'letterB', areas: ['growth'] };
  const late = evaluate(before, 'steppe-air', '20', change);
  assert.match(send(late, 'pat-account', before).join(), /previousPositionIsDifferent/);
  assert.deepEqual(send(evaluate(before, 'steppe-air', '23', change), 'pat-account', before), []);
});

test('stops a new evaluation of a submission that is not the last one', () => {
  const before = evaluate(BEFORE, 'old-air', '20');
  const old = evaluate(before, 'old-air', '22', { sentOn: '18' });
  assert.match(send(old, 'pat-account', before).join(), /submissionIsNotNewest/);
});

test('stops a date that is after the date of the check', () => {
  const away = (startDate: string, endDate: string | null) =>
    send(edit(BEFORE, BO, (player) => player.timeAway.push({ startDate, endDate })));
  assert.deepEqual(away('2026-12-20', '2027-01-01'), []);
  // A player can tell the staff before they stop.
  assert.deepEqual(away('2027-02-01', null), []);
  assert.deepEqual(away('2026-12-20', '2072-05-01'), ['dateIsAfterCheck']);
  const airline = { ...newAirline('new-air', 'bo'), startDate: '2072-05-01' };
  const before = edit(BEFORE, 'records/airlines/steppe-air.json', (record) =>
    record.statusChanges.push(newChange({ statusId: 'inactive' })),
  );
  assert.deepEqual(
    send(add(before, 'records/airlines/new-air.json', airline), 'pat-account', before),
    ['dateIsAfterCheck'],
  );
});

test('a new player starts with the first tier that applies at that time', () => {
  const before = edit(BEFORE, 'tables/tiers.json', ({ rows }) => {
    rows.push({ ...rows[0], id: 'basic', sequence: 1, startDate: '2026-12-20' });
    rows[0].endDate = '2026-12-20';
  });
  const player = (tierId: string) =>
    send(
      add(before, 'records/players/new.json', {
        ...JSON.parse(BEFORE.get(BO) ?? ''),
        id: 'new',
        discordName: 'new',
        discordUserId: userIdOf('new'),
        startDate: '2026-12-20',
        statusChanges: [newChange({ statusId: 'active' })],
        tierChanges: [newChange({ tierId })],
      }),
      'pat-account',
      before,
    );
  assert.deepEqual(player('basic'), []);
  assert.match(player('clipperSilver').join(), /startIsNotCorrect id=basic/);
});

test('stops a file that is not a record, and gives no exception', () => {
  for (const text of ['{ "id": ', 'null', '3'])
    assert.deepEqual(send(new Map(BEFORE).set('records/audits/bad.json', text)), [
      'recordIsNotCorrect',
    ]);
});
