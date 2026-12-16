// The owner can change a mechanic with one row, and the records in the register stay correct.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRegister } from '../src/model/register-checks.ts';
import type { Files } from '../src/model/types.ts';
import { add, addRow, edit, evaluation, sampleFiles, sendFrom, submission } from './sample.ts';

const LATER = '2027-03-01';
const PATH = 'records/submissions/kim-air/20270302t0900.json';
const newSubmission = (answers: object) => {
  const record = submission('kim-air', '2027-03-02T09:00Z');
  return { ...record, answers: { ...record.answers, ...answers } };
};
const messages = (files: Files) => checkRegister(files).map(({ message }) => message);

test('a new necessary question applies only to new submissions', () => {
  const files = addRow(sampleFiles(), 'tables/form.json', 'slogan', {
    label: 'Slogan',
    startDate: LATER,
    type: 'text',
    use: 'showOnly',
    necessary: true,
    help: null,
    example: ['Fly blue'],
  });
  assert.deepEqual(messages(files), []);
  assert.deepEqual(messages(add(files, PATH, newSubmission({ slogan: 'Fly blue' }))), []);
  assert.deepEqual(messages(add(files, PATH, newSubmission({}))), [
    'The answer to "Slogan" is missing.',
  ]);
});

test('a question that stopped stays correct in previous submissions', () => {
  const files = edit(sampleFiles(), 'tables/form.json', (form) => {
    form.rows.find((row: { id: string }) => row.id === 'totalRoutes').endDate = LATER;
  });
  assert.deepEqual(messages(files), []);
  assert.deepEqual(messages(add(files, PATH, newSubmission({}))), [
    'The question "totalRoutes" did not apply on this date.',
  ]);
});

test('a new area applies only to new evaluations', () => {
  const files = addRow(sampleFiles(), 'tables/areas.json', 'brand', {
    startDate: LATER,
    examine: 'The brand',
    needsPreviousSubmission: false,
  });
  assert.deepEqual(messages(files), []);
  const record = evaluation('steppe-air', 'steppe-air-20261216t0900', '2027-03-02T09:00Z', [
    'scale',
    'network',
    'fleet',
    'world',
  ]);
  const path = 'records/evaluations/steppe-air/20270302t0900.json';
  assert.deepEqual(messages(add(files, path, record)), ['The area "brand" is missing.']);
});

test('one table can get a new version without the other tables', () => {
  const withSchema = edit(sampleFiles(), 'schemas/tables/form.schema.json', (schema) => {
    schema.tableVersion = 2;
  });
  const files = edit(withSchema, 'tables/form.json', (form) => {
    form.schemaVersion = 2;
  });
  assert.deepEqual(messages(files), []);
});

test('a letter above A is one new row', () => {
  const files = addRow(sampleFiles(), 'tables/letters.json', 'letterAPlus', {
    label: 'A+',
    sequence: 5,
    definition: 'An example for other airlines',
    areasForAirline: 1,
    sufficientForClipper: true,
    sufficientForNewAirline: true,
    function: 'correct',
  });
  assert.deepEqual(messages(files), []);
});

test('a tier and a status are one new row each', () => {
  const withTier = addRow(sampleFiles(), 'tables/tiers.json', 'clipperDiamond', {
    sequence: 40,
    maximumAirlines: 5,
    ratingsMustBeSufficient: true,
    activeMonths: 12,
    condition: null,
  });
  const withStatus = addRow(withTier, 'tables/statuses.json', 'newStatus', {
    sequence: 15,
    getsPlace: false,
    isInShares: true,
    isUsedForTier: true,
    isOnAllPages: true,
    isInStaffList: true,
    function: 'caution',
  });
  const used = edit(withStatus, 'records/players/kim.json', (player) =>
    player.tierChanges.push({
      ...player.tierChanges[0],
      tierId: 'clipperDiamond',
      at: '2027-01-01T00:00Z',
    }),
  );
  assert.deepEqual(messages(used), []);
});

const EVENT_SCHEMA = {
  $id: '/records/events',
  type: 'object',
  properties: { id: { type: 'string' }, playerId: { type: 'string', refersTo: 'players' } },
  required: ['id'],
};

test('a new record type is one new schema, and the checks apply to it', () => {
  const files = add(sampleFiles(), 'schemas/records/events.schema.json', EVENT_SCHEMA);
  const path = 'records/events/festival.json';
  const correct = add(files, path, { id: 'festival', playerId: 'bo' });
  assert.deepEqual(messages(correct), []);
  assert.deepEqual(sendFrom(files, correct, 'pat-account'), []);
  const own = add(files, path, { id: 'festival', playerId: 'kim' });
  assert.match(sendFrom(files, own, 'kim-account').join(), /about your status/);
  const unknown = add(files, path, { id: 'festival' });
  assert.match(sendFrom(files, unknown, 'pat-account').join(), /which player it is about/);
  const misplaced = add(files, 'records/events/x/y.json', { id: 'festival', playerId: 'bo' });
  assert.match(messages(misplaced).join(), /location must be records\/events\/festival.json/);
});

test('staff can give the first value to a new field in a previous record', () => {
  for (const change of ['once', 'addOnly']) {
    const files = edit(sampleFiles(), 'schemas/records/players.schema.json', (schema) => {
      schema.properties.notes = { type: 'array', change };
    });
    const after = edit(files, 'records/players/bo.json', (player) => (player.notes = ['One']));
    assert.deepEqual(messages(after), []);
    assert.deepEqual(sendFrom(files, after, 'pat-account'), []);
  }
});
