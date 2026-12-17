import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRegister } from '../src/model/register-checks.ts';
import { readFiles } from '../tools/read-files.ts';
import {
  add,
  type Data,
  EVALUATION,
  edit,
  mapGates,
  rowIn,
  SUBMISSION,
  sampleFiles,
  submission,
  terminal,
  userIdOf,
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
    ['a Discord user ID that is a name', PLAYER, (p) => (p.discordUserId = 'bo'), /discordUserId/],
    [
      '2 players with one Discord user ID',
      PLAYER,
      (p) => (p.discordUserId = userIdOf('kim')),
      /playerIsNotUnique/,
    ],
    ['an unknown field', PLAYER, (p) => (p.realName = 'X'), /fieldIsNotInSchema field=realName/],
    [
      'a date that is not on the calendar',
      AIRLINE,
      (a) => (a.startDate = '2026-02-30'),
      /format "date"/,
    ],
    ['a time without UTC', SUBMISSION, (s) => (s.sentAt = '2026-12-16T09:00'), /format "utc-time"/],
    [
      'an unknown player',
      AIRLINE,
      (a) => (a.playerId = 'nobody'),
      /itemIsMissing id=nobody kind=players/,
    ],
    [
      'an unknown airport in an answer',
      SUBMISSION,
      (s) => (s.answers.hubs[0].airportId = 'XXX'),
      /hubs: .*itemIsMissing id=XXX kind=airports/,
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
      /answerIsMissing question=Hubs/,
    ],
    [
      'the name of the player in a submission',
      SUBMISSION,
      (s) => (s.answers.discordName = 'bo'),
      /questionDidNotApply id=discordName/,
    ],
    ['an area that is missing', EVALUATION, (e) => e.areas.pop(), /areaIsMissing id=world/],
    [
      'growth in the first evaluation',
      EVALUATION,
      (e) => e.areas.push({ ...e.areas[0], areaId: 'growth' }),
      /areaDoesNotApply id=growth/,
    ],
    ['an area 2 times', EVALUATION, (e) => e.areas.push(e.areas[0]), /areaIsNotUnique id=scale/],
    [
      'an unknown letter of an area',
      EVALUATION,
      (e) => (e.areas[0].letterId = 'letterZ'),
      /letterId: itemIsMissing id=letterZ kind=letters/,
    ],
    [
      'an unknown airline in the position',
      EVALUATION,
      (e) => (e.afterAirlineId = 'nobody'),
      /afterAirlineId: itemIsMissing id=nobody kind=airlines/,
    ],
    [
      'a low letter without a note',
      EVALUATION,
      (e) => Object.assign(e.areas[0], { letterId: 'letterC', notes: [] }),
      /noteIsMissing id=scale/,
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
      /positionIsNotCorrect/,
    ],
    [
      'an incorrect identifier',
      SUBMISSION,
      (s) => (s.id = 'other'),
      /identifierIsNotCorrect id=steppe-air-/,
    ],
    [
      'an incorrect location',
      AIRLINE,
      (a) => (a.id = 'new-air'),
      /locationIsNotCorrect location=.*new-air\.json/,
    ],
    [
      'changes in an incorrect sequence',
      PLAYER,
      (p) => p.statusChanges.push({ ...p.statusChanges[0], at: '2026-12-01T10:00Z' }),
      /changesAreNotInSequence/,
    ],
    ['no status', PLAYER, (p) => (p.statusChanges = []), /fewer than 1/],
    [
      'the same sequence number 2 times',
      'tables/letters.json',
      (t) => (t.rows[1].sequence = 10),
      /sequenceIsNotUnique sequence=10/,
    ],
    [
      'the same identifier 2 times',
      'tables/tiers.json',
      (t) => t.rows.push(t.rows[0]),
      /identifierIsNotUnique id=noClipper/,
    ],
    [
      'an unknown function',
      'tables/letters.json',
      (t) => (t.rows[0].function = 'green'),
      /function: possibleValues values=correct, usual/,
    ],
    [
      'an unknown type of question',
      'tables/form.json',
      (t) => (rowIn(t, 'parentCompany').type = 'picture'),
      /typeHasNoSchema type=picture/,
    ],
    [
      'no question for the fleet',
      'tables/form.json',
      (t) => (rowIn(t, 'fleet').endDate = '2027-01-01'),
      /useIsMissing use=fleet/,
    ],
    [
      'a question that the model cannot read',
      'tables/form.json',
      (t) => (rowIn(t, 'hubs').type = 'text'),
      /hubs: typeIsNotCorrect type=hubList/,
    ],
    [
      'no level for a high congestion',
      'tables/levels.json',
      (t) => (t.rows[2].maximum = 2),
      /lastLevelHasMaximum/,
    ],
    [
      '2 levels with the same maximum',
      'tables/levels.json',
      (t) => (t.rows[1].maximum = t.rows[0].maximum),
      /maximumIsNotUnique maximum=0.8/,
    ],
    [
      'a language that a browser does not know',
      'tables/labels.json',
      (t) => (rowIn(t, 'language').label = 'English (US)'),
      /languageIsNotCorrect/,
    ],
    [
      'a cause with an unknown decision',
      'tables/causes.json',
      (t) => (rowIn(t, 'airportIsFull').decisionId = 'other'),
      /itemIsMissing id=other kind=labels/,
    ],
    [
      'an unknown parent of a page',
      'tables/pages.json',
      (t) => (t.rows[1].parentId = 'other'),
      /itemIsMissing id=other kind=pages/,
    ],
    [
      '2 pages that open the same items',
      'tables/pages.json',
      (t) => (rowIn(t, 'players').opens = ['airports']),
      /pageIsNotUnique kind=airports/,
    ],
    [
      'a limit that is missing',
      'tables/limits.json',
      (t) => (t.rows = t.rows.filter(({ id }: { id: string }) => id !== 'listRows')),
      /limitIsNecessary id=listRows/,
    ],
    [
      'a question with an end date that the model cannot read',
      'tables/form.json',
      (t) => Object.assign(rowIn(t, 'hubs'), { type: 'text', endDate: '2027-06-01' }),
      /hubs: typeIsNotCorrect type=hubList/,
    ],
    [
      'a limit that is too large',
      'tables/limits.json',
      (t) => (t.rows[0].value = 99999),
      /value: must be <= 60/,
    ],
    [
      'a limit that is too large for a different unit',
      'tables/limits.json',
      (t) => (rowIn(t, 'decimals').value = 20),
      /value: must be <= 10/,
    ],
    [
      'a limit of 0 rows',
      'tables/limits.json',
      (t) => (rowIn(t, 'listRows').value = 0),
      /value: must be >= 1/,
    ],
    [
      'an unknown part of a date',
      'tables/labels.json',
      (t) => (rowIn(t, 'dateFormat').label = '{day}. {monat}'),
      /datePartIsNotCorrect part=monat parts=day, dayWithZero/,
    ],
    [
      'a panel with an unknown width',
      'tables/panels.json',
      (t) => (rowIn(t, 'fleet').width = 'quarter'),
      /width: possibleValues values=third, half, twoThirds/,
    ],
    [
      'a layer of the map without a sequence',
      'tables/layers.json',
      (t) => delete rowIn(t, 'borders').sequence,
      /sequence/,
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
      /limitIsNecessary id=ratingMonths/,
    ],
    ['no version number', 'tables/areas.json', (t) => delete t.schemaVersion, /schemaVersion/],
    [
      'a letter after its end date',
      'tables/letters.json',
      (t) => (t.rows[0].endDate = '2026-12-16'),
      /rowStopped date=2026-12-16 id=letterA kind=letters/,
    ],
    [
      'an airport after its end date',
      'world/airports.json',
      (t) => (t.rows[0].endDate = '2026-12-16'),
      /hubs: .*rowStopped date=2026-12-16 id=UBN kind=airports/,
    ],
    [
      'a capacity of an unknown airport',
      'world/capacities.json',
      (t) => (t.rows[0].id = 'XXX'),
      /itemIsMissing id=XXX kind=airports/,
    ],
    [
      'a part in a terminal of a different airport',
      'world/terminals.json',
      (t) =>
        t.rows.push(
          terminal('pier', { terminalId: 'main' }),
          terminal('main', { airportId: 'PEK' }),
        ),
      /terminalIsNotCorrect id=pier/,
    ],
    [
      'a part in a part of a terminal',
      'world/terminals.json',
      (t) =>
        t.rows.push(
          terminal('main'),
          terminal('pier', { terminalId: 'main' }),
          terminal('room', { terminalId: 'pier' }),
        ),
      /terminalIsNotCorrect id=room/,
    ],
    [
      'a part that applies longer than its terminal',
      'world/terminals.json',
      (t) =>
        t.rows.push(
          terminal('main', { endDate: '2027-01-01' }),
          terminal('pier', { terminalId: 'main' }),
        ),
      /terminalIsNotCorrect id=pier/,
    ],
    [
      'a group of gates in the opposite sequence',
      'world/terminals.json',
      (t) => t.rows.push(terminal('main', { gates: [{ first: 'A10', last: 'A6' }] })),
      /gatesAreNotInSequence first=A10 id=main last=A6/,
    ],
    [
      'a group of gates with different letters',
      'world/terminals.json',
      (t) => t.rows.push(terminal('main', { gates: [{ first: 'A1', last: 'B9' }] })),
      /gatesAreNotInSequence first=A1 id=main last=B9/,
    ],
    [
      'one gate in 2 terminals',
      'world/terminals.json',
      (t) =>
        t.rows.push(
          terminal('main', { gates: [{ first: 'A1', last: 'A9' }] }),
          terminal('other', { gates: [{ first: 'A9', last: 'A9' }] }),
        ),
      /gateIsNotUnique gate=A9 id=UBN/,
    ],
    [
      'gates of a terminal that is not in the register',
      'world/map-gates.json',
      (t) => t.rows.push(mapGates('main')),
      /itemIsMissing id=main kind=terminals/,
    ],
    [
      'a runway 2 times',
      'world/runways.json',
      (t) => t.rows[0].runways.push(t.rows[0].runways[0]),
      /runways: valueIsNotUnique value=09/,
    ],
    [
      'real movements without a source',
      'world/airports.json',
      (t) => (t.rows[0].movementsSourceId = null),
      /fieldsAreNotComplete fields=dailyMovements/,
    ],
    [
      'real movements without a date',
      'world/airports.json',
      (t) => (t.rows[0].movementsDate = null),
      /fieldsAreNotComplete fields=dailyMovements/,
    ],
    [
      'a staff member after their end date',
      'tables/staff.json',
      (t) => (t.rows[2].endDate = '2026-12-16'),
      /rowStopped date=2026-12-16 id=kim kind=staff/,
    ],
    [
      'an evaluation before its submission',
      EVALUATION,
      (e) => (e.acceptedAt = '2026-12-16T08:00Z'),
      /evaluationIsBeforeSubmission/,
    ],
    [
      'a submission before the first questions',
      SUBMISSION,
      (s) => (s.sentAt = '2025-12-16T09:00Z'),
      /noQuestionApplied/,
    ],
    [
      'a hub 2 times',
      SUBMISSION,
      (s) => s.answers.hubs.push({ airportId: 'UBN', dailyMovements: 5 }),
      /hubs: valueIsNotUnique value=UBN/,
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
      /airlineType: itemIsMissing id=charter kind=airline-types/,
    ],
    [
      'an aircraft 2 times',
      SUBMISSION,
      (s) => s.answers.fleet.push({ aircraftId: 'B738', number: 3 }),
      /fleet: valueIsNotUnique value=B738/,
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
      /resultIsBeforeAudit/,
    ],
    [
      'a period that stops before it starts',
      PLAYER,
      (p) => p.timeAway.push({ startDate: '2026-12-20', endDate: '2026-01-01' }),
      /endIsBeforeStart/,
    ],
    [
      'a table with a different version',
      'tables/form.json',
      (t) => (t.schemaVersion = 2),
      /versionIsNotCorrect version=1/,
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
  assert.deepEqual(problems, [{ path: 'records/audits/bad.json', message: 'fileIsNotJson' }]);
});

test('finds a record type that has no schema', () => {
  const problems = checkRegister(add(sampleFiles(), 'records/events/one.json', { id: 'one' }));
  assert.match(problems[0]?.message ?? '', /schemaIsMissing id=records\/events/);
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
    problems.some(({ message }) => message.endsWith('schemaIsMissing id=records/players#')),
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
    ['areaIsMissing id=growth'],
  );
});

test('the 2 tables with gates cannot have the same gate', () => {
  const gates = [{ first: 'A9', last: 'A12' }];
  const main = edit(sampleFiles(), 'world/terminals.json', (t) =>
    t.rows.push(terminal('main', { gates }), terminal('other')),
  );
  const problemsWith = (changes: Data) =>
    checkRegister(
      edit(main, 'world/map-gates.json', (t) => t.rows.push(mapGates('other', changes))),
    );
  assert.deepEqual(problemsWith({}), [
    { path: 'world/map-gates.json', message: 'gateIsNotUnique gate=A9 id=UBN' },
  ]);
  assert.deepEqual(problemsWith({ gates: [{ first: 'A1', last: 'A8' }] }), []);
  assert.deepEqual(
    problemsWith({ gates: [{ first: 'A8', last: 'A1' }] }).map(({ message }) => message),
    ['gatesAreNotInSequence first=A8 id=other last=A1'],
  );
});

test('finds a table that is missing', () => {
  const files = new Map(sampleFiles());
  files.delete('tables/labels.json');
  // The texts come from this table. Without it, a message is the identifier of its text.
  assert.ok(
    checkRegister(files).some(
      ({ path, message }) => path === 'tables/labels.json' && message === 'fileIsMissing',
    ),
  );
  const withoutAreas = new Map(sampleFiles());
  withoutAreas.delete('tables/areas.json');
  assert.deepEqual(
    checkRegister(withoutAreas).filter(({ path }) => path.startsWith('tables/')),
    [{ path: 'tables/areas.json', message: 'fileIsMissing' }],
  );
});

test('an evaluation without a correct submission gives no message about its name', () => {
  const problems = checkRegister(edit(sampleFiles(), SUBMISSION, (record) => delete record.sentAt));
  assert.deepEqual([...new Set(problems.map(({ path }) => path))], [SUBMISSION]);
});
