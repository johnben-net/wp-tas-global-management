// The format of numbers and dates comes from the label table and the limit table.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nameComparison } from '../src/model/names.ts';
import { readRegister } from '../src/model/register.ts';
import { makeTexts } from '../src/view/texts.ts';
import { type Data, edit, rowIn, sampleFiles } from './sample.ts';

const textsWith = (path: string, change: (table: Data) => void = () => undefined) =>
  makeTexts(readRegister(edit(sampleFiles(), path, change)).register);
const LABELS = 'tables/labels.json';
const LIMITS = 'tables/limits.json';
/** A date stays on one line. */
const inLine = (text: string) => text.replaceAll(' ', ' ');

test('numbers and dates have the usual format', () => {
  const texts = textsWith(LABELS);
  assert.equal(texts.number(12345), '12,345');
  assert.equal(texts.number(null), 'notGiven');
  assert.equal(texts.decimal(2), '2.0');
  assert.equal(texts.change(3), '+3');
  assert.deepEqual([0.123, 0.004, 0.996, 1, 0].map(texts.percent), [
    '12%',
    '0.4%',
    '99.6%',
    '100%',
    '0%',
  ]);
  assert.equal(texts.date('2027-03-10'), inLine('10 Mar 2027'));
  assert.equal(texts.date('2027-03-10T23:59Z'), inLine('10 Mar 2027'));
  assert.equal(
    texts.totalChange({ before: 10, after: 12, quotient: 1.2 }),
    'percentFrom before=10 change=+20%',
  );
});

test('one row changes the format of all dates, the language, or the decimals', () => {
  const date = textsWith(LABELS, (t) => (rowIn(t, 'dateFormat').label = '{month} {day}, {year}'));
  assert.equal(date.date('2027-03-10'), inLine('Mar 10, 2027'));
  const numbers = textsWith(
    LABELS,
    (t) => (rowIn(t, 'dateFormat').label = '{dayWithZero}.{monthNumberWithZero}.{shortYear}'),
  );
  assert.equal(numbers.date('2027-03-05'), '05.03.27');
  const full = textsWith(LABELS, (t) => (rowIn(t, 'dateFormat').label = '{fullMonth} {year}'));
  assert.equal(full.date('2027-03-10'), inLine('March 2027'));
  const language = textsWith(LABELS, (t) => (rowIn(t, 'language').label = 'de-DE'));
  assert.equal(language.number(12345), '12.345');
  const decimals = textsWith(LIMITS, (t) => (rowIn(t, 'decimals').value = 2));
  assert.equal(decimals.decimal(2), '2.00');
  const distance = textsWith(LIMITS, (t) => (rowIn(t, 'decimalPercent').value = 20));
  assert.equal(distance.percent(0.123), '12.3%');
});

test('the language of the label table selects the name of a number and the sequence of the names', () => {
  const registerIn = (language: string) =>
    readRegister(
      edit(sampleFiles(), LABELS, (table) => {
        rowIn(table, 'language').label = language;
      }),
    ).register;
  const zeroIn = (language: string) =>
    makeTexts(registerIn(language)).numberOf(0, 'oneAirline', 'numberOfAirlines').split(' ')[0];
  assert.deepEqual([zeroIn('en-US'), zeroIn('fr')], ['numberOfAirlines', 'oneAirline']);
  const namesIn = (language: string) =>
    ['Zebra', 'Öland', 'Oslo'].sort(nameComparison(registerIn(language)));
  assert.deepEqual(namesIn('en-US'), ['Öland', 'Oslo', 'Zebra']);
  assert.deepEqual(namesIn('sv'), ['Oslo', 'Zebra', 'Öland']);
});

test('if a limit is missing, the pages continue to show numbers', () => {
  const texts = textsWith(LIMITS, (t) => (t.rows = []));
  assert.equal(texts.decimal(2.4), '2');
  assert.equal(texts.percent(0.123), '12%');
});
