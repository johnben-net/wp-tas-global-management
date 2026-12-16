import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRegister } from '../src/model/register-checks.ts';
import { readFiles } from '../tools/read-files.ts';
import {
  add,
  type Data,
  EVALUATION,
  edit,
  rowIn,
  SUBMISSION,
  sampleFiles,
  submission,
} from './sample.ts';

const PLAYER = 'records/players/bo.json';
const AIRLINE = 'records/airlines/steppe-air.json';

test('the data in the repository has no problems', () => {
  assert.deepEqual(checkRegister(readFiles('.')), []);
});

test('the sample register has no problems', () => {
  assert.deepEqual(checkRegister(sampleFiles()), []);
});

test('an area with the highest letter can have no notes', () => {
  const files = edit(sampleFiles(), EVALUATION, (e) => (e.areas[0].notes = []));
  assert.deepEqual(checkRegister(files), []);
});

/** Each row makes one error in the sample register and gives the message that must show. */
const ERRORS: readonly [name: string, path: string, task: (data: Data) => void, message: RegExp][] =
  [
    ['a missing field', PLAYER, (p) => delete p.discordName, /discordName/],
    ['an unknown field', PLAYER, (p) => (p.realName = 'X'), /"realName" is not in the schema/],
    [
      'a date that is not on the calendar',
      AIRLINE,
      (a) => (a.startDate = '2026-02-30'),
      /format "date"/,
    ],
    ['a time without UTC', SUBMISSION, (s) => (s.sentAt = '2026-12-16T09:00'), /format "utc-time"/],
    ['an unknown player', AIRLINE, (a) => (a.playerId = 'nobody'), /no item "nobody" in players/],
    [
      'an unknown airport in an answer',
      SUBMISSION,
      (s) => (s.answers.hubs[0].airportId = 'XXX'),
      /hubs: .*no item "XXX" in airports/,
    ],
    [
      'an answer with the incorrect type',
      SUBMISSION,
      (s) => (s.answers.totalRoutes = 'many'),
      /totalRoutes: must be integer/,
    ],
    [
      'a necessary answer that is missing',
      SUBMISSION,
      (s) => delete s.answers.hubs,
      /The answer to "Hubs.*" is missing/,
    ],
    [
      'the name of the player in a submission',
      SUBMISSION,
      (s) => (s.answers.discordName = 'bo'),
      /"discordName" did not apply/,
    ],
    ['an area that is missing', EVALUATION, (e) => e.areas.pop(), /"world" is missing/],
    [
      'growth in the first evaluation',
      EVALUATION,
      (e) => e.areas.push({ ...e.areas[0], areaId: 'growth' }),
      /"growth" does not apply/,
    ],
    [
      'an area 2 times',
      EVALUATION,
      (e) => e.areas.push(e.areas[0]),
      /"scale" is in the .* 2 times/,
    ],
    [
      'an unknown letter of an area',
      EVALUATION,
      (e) => (e.areas[0].letterId = 'letterZ'),
      /letterId: .*no item "letterZ" in letters/,
    ],
    [
      'an unknown airline in the position',
      EVALUATION,
      (e) => (e.afterAirlineId = 'nobody'),
      /afterAirlineId: .*no item "nobody" in airlines/,
    ],
    [
      'a low letter without a note',
      EVALUATION,
      (e) => Object.assign(e.areas[0], { letterId: 'letterC', notes: [] }),
      /The area "scale" must have a note/,
    ],
    [
      'too many notes for one area',
      EVALUATION,
      (e) => (e.areas[0].notes = ['One', 'Two', 'Three']),
      /areas\/0\/notes: must NOT have more than 2 items/,
    ],
    [
      'a note that is too long',
      EVALUATION,
      (e) => (e.areas[0].notes = ['A long note. '.repeat(10)]),
      /areas\/0\/notes\/0: must NOT have more than 80 characters/,
    ],
    [
      'an empty note',
      EVALUATION,
      (e) => (e.areas[0].notes = [' ']),
      /areas\/0\/notes\/0: must match pattern/,
    ],
    [
      'an airline after the same airline',
      EVALUATION,
      (e) => (e.afterAirlineId = 'steppe-air'),
      /after the same airline/,
    ],
    [
      'an incorrect identifier',
      SUBMISSION,
      (s) => (s.id = 'other'),
      /identifier must be "steppe-air-/,
    ],
    [
      'an incorrect location',
      AIRLINE,
      (a) => (a.id = 'new-air'),
      /location must be .*new-air.json/,
    ],
    [
      'changes in an incorrect sequence',
      PLAYER,
      (p) => p.statusChanges.push({ ...p.statusChanges[0], at: '2026-12-01T10:00Z' }),
      /not in the sequence/,
    ],
    ['no status', PLAYER, (p) => (p.statusChanges = []), /fewer than 1/],
    [
      'the same sequence number 2 times',
      'tables/letters.json',
      (t) => (t.rows[1].sequence = 10),
      /sequence number 10 is in the table 2 times/,
    ],
    [
      'the same identifier 2 times',
      'tables/tiers.json',
      (t) => t.rows.push(t.rows[0]),
      /"noClipper" is in the data 2 times/,
    ],
    [
      'an unknown function',
      'tables/letters.json',
      (t) => (t.rows[0].function = 'green'),
      /function: Use one of these: correct, usual/,
    ],
    [
      'an unknown type of question',
      'tables/form.json',
      (t) => (rowIn(t, 'parentCompany').type = 'picture'),
      /no schema for the type "picture"/,
    ],
    [
      'no question for the fleet',
      'tables/form.json',
      (t) => (rowIn(t, 'fleet').endDate = '2027-01-01'),
      /No question has the use "fleet"/,
    ],
    [
      'a question that the model cannot read',
      'tables/form.json',
      (t) => (rowIn(t, 'hubs').type = 'text'),
      /hubs: The type must be "hubList"/,
    ],
    [
      'no level for a high congestion',
      'tables/levels.json',
      (t) => (t.rows[2].maximum = 2),
      /Only the last level must have no maximum/,
    ],
    [
      '2 levels with the same maximum',
      'tables/levels.json',
      (t) => (t.rows[1].measure = t.rows[0].measure),
      /2 levels have the maximum 1 of dailyMovements/,
    ],
    [
      'an unknown parent of a page',
      'tables/pages.json',
      (t) => (t.rows[1].parentId = 'other'),
      /There is no item "other" in pages/,
    ],
    [
      'a limit that is missing',
      'tables/limits.json',
      (t) => t.rows.pop(),
      /limit "listRows" is necessary/,
    ],
    [
      'a question with an end date that the model cannot read',
      'tables/form.json',
      (t) => Object.assign(rowIn(t, 'hubs'), { type: 'text', endDate: '2027-06-01' }),
      /hubs: The type must be "hubList"/,
    ],
    [
      'a limit that is too large',
      'tables/limits.json',
      (t) => (t.rows[0].value = 99999),
      /value: must be <= 1200/,
    ],
    [
      'a year that is too large',
      PLAYER,
      (p) => p.timeAway.push({ startDate: '2026-12-20', endDate: '9999-12-31' }),
      /must match format "date"/,
    ],
    [
      'a limit that stopped',
      'tables/limits.json',
      (t) => (t.rows[0].endDate = '2027-01-01'),
      /limit "ratingMonths" is necessary/,
    ],
    ['no version number', 'tables/areas.json', (t) => delete t.schemaVersion, /schemaVersion/],
    [
      'a letter after its end date',
      'tables/letters.json',
      (t) => (t.rows[0].endDate = '2026-12-16'),
      /"letterA" in letters stopped/,
    ],
    [
      'an airport after its end date',
      'world/airports.json',
      (t) => (t.rows[0].endDate = '2026-12-16'),
      /hubs: .*"UBN" in airports stopped/,
    ],
    [
      'a capacity of an unknown airport',
      'world/capacities.json',
      (t) => (t.rows[0].id = 'XXX'),
      /There is no item "XXX" in airports/,
    ],
    [
      'real movements without a source',
      'world/airports.json',
      (t) => (t.rows[0].movementsSourceId = null),
      /all of these fields, or to none: dailyMovements/,
    ],
    [
      'real movements without a date',
      'world/airports.json',
      (t) => (t.rows[0].movementsDate = null),
      /all of these fields, or to none: dailyMovements/,
    ],
    [
      'a staff member after their end date',
      'tables/staff.json',
      (t) => (t.rows[2].endDate = '2026-12-16'),
      /"kim" in staff stopped/,
    ],
    [
      'an evaluation before its submission',
      EVALUATION,
      (e) => (e.acceptedAt = '2026-12-16T08:00Z'),
      /before its submission/,
    ],
    [
      'a submission before the first questions',
      SUBMISSION,
      (s) => (s.sentAt = '2025-12-16T09:00Z'),
      /No question applied/,
    ],
    [
      'a hub 2 times',
      SUBMISSION,
      (s) => s.answers.hubs.push({ airportId: 'UBN', dailyMovements: 5 }),
      /hubs: .*"UBN" is in the list 2 times/,
    ],
    [
      'an IATA code with 3 letters',
      SUBMISSION,
      (s) => (s.answers.iataCode = 'SMP'),
      /iataCode: must match pattern/,
    ],
    [
      'an ICAO code with 2 letters',
      SUBMISSION,
      (s) => (s.answers.icaoCode = 'SA'),
      /icaoCode: must match pattern/,
    ],
    [
      'an airline type that is not in the table',
      SUBMISSION,
      (s) => (s.answers.airlineType = 'charter'),
      /airlineType: .*"charter"/,
    ],
    [
      'an aircraft 2 times',
      SUBMISSION,
      (s) => s.answers.fleet.push({ aircraftId: 'B738', number: 3 }),
      /fleet: .*"B738" is in the list 2 times/,
    ],
    [
      'an audit result before the start of the audit',
      'records/audits/ubn-gru.json',
      (a) =>
        (a.result = {
          decision: 'realistic',
          cause: 'Sample cause',
          at: '2026-12-16T08:00Z',
          staffId: 'kim',
        }),
      /before the start of the audit/,
    ],
    [
      'a period that stops before it starts',
      PLAYER,
      (p) => p.timeAway.push({ startDate: '2026-12-20', endDate: '2026-01-01' }),
      /end date is before its start date/,
    ],
    [
      'a table with a different version',
      'tables/form.json',
      (t) => (t.schemaVersion = 2),
      /version of the table must be 1/,
    ],
  ];

for (const [name, path, task, message] of ERRORS) {
  test(`finds ${name}`, () => {
    const messages = checkRegister(edit(sampleFiles(), path, task)).map((p) => p.message);
    assert.ok(
      messages.some((text) => message.test(text)),
      `${message} is not in: ${messages.join(' | ') || 'no problems'}`,
    );
  });
}

test('finds a file that is not JSON and continues with the other files', () => {
  const problems = checkRegister(new Map(sampleFiles()).set('records/audits/bad.json', '{ "id": '));
  assert.deepEqual(problems, [
    { path: 'records/audits/bad.json', message: 'The file is not correct JSON.' },
  ]);
});

test('finds a record type that has no schema', () => {
  const problems = checkRegister(add(sampleFiles(), 'records/events/one.json', { id: 'one' }));
  assert.match(problems[0]?.message ?? '', /no schema "records\/events"/);
});

test('lets an airline have 2 submissions on the same day', () => {
  const second = submission('steppe-air', '2026-12-16T15:30Z');
  const files = add(sampleFiles(), 'records/submissions/steppe-air/20261216t1530.json', second);
  assert.deepEqual(checkRegister(files), []);
});

test('finds a record in a folder with a "#" at the end of its name', () => {
  const record = JSON.parse(sampleFiles().get(PLAYER) ?? '');
  const problems = checkRegister(add(sampleFiles(), 'records/players#/bo.json', record));
  assert.ok(
    problems.some(({ message }) => message.endsWith('There is no schema "records/players#".')),
  );
});

test('a previous submission that comes after an evaluation does not make it incorrect', () => {
  const late = submission('steppe-air', '2026-12-16T07:00Z');
  const files = add(sampleFiles(), 'records/submissions/steppe-air/20261216t0700.json', late);
  assert.deepEqual(checkRegister(files), []);

  const record = JSON.parse(sampleFiles().get(EVALUATION) ?? '');
  const lateEvaluation = {
    ...record,
    id: 'steppe-air-20261216t1600',
    submissionId: late.id,
    acceptedAt: '2026-12-16T16:00Z',
  };
  const path = 'records/evaluations/steppe-air/20261216t1600.json';
  assert.deepEqual(checkRegister(add(files, path, lateEvaluation)), []);
});

test('growth is necessary after a previous evaluation', () => {
  const second = submission('steppe-air', '2026-12-17T09:00Z');
  const record = { ...JSON.parse(sampleFiles().get(EVALUATION) ?? ''), submissionId: second.id };
  record.id = 'steppe-air-20261217t1200';
  record.acceptedAt = '2026-12-17T12:00Z';
  const files = add(
    add(sampleFiles(), 'records/submissions/steppe-air/20261217t0900.json', second),
    'records/evaluations/steppe-air/20261217t1200.json',
    record,
  );
  assert.deepEqual(
    checkRegister(files).map(({ message }) => message),
    ['The area "growth" is missing.'],
  );
});

test('finds a table that is missing', () => {
  const files = new Map(sampleFiles());
  files.delete('tables/labels.json');
  assert.deepEqual(checkRegister(files), [
    { path: 'tables/labels.json', message: 'This file is missing.' },
  ]);
});

test('an evaluation without a correct submission gives no message about its name', () => {
  const problems = checkRegister(edit(sampleFiles(), SUBMISSION, (record) => delete record.sentAt));
  assert.deepEqual([...new Set(problems.map(({ path }) => path))], [SUBMISSION]);
});
