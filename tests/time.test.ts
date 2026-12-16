import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, completeMonths, isComplete, lastDateOf } from '../src/model/time.ts';

const away = (startDate: string, endDate: string) => ({ startDate, endDate });

test('a month that is too short gives its last day', () => {
  assert.equal(addMonths('2026-07-01', 3), '2026-10-01');
  assert.equal(addMonths('2026-12-31', 2), '2027-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addMonths('2026-01-31', 12), '2027-01-31');
});

test('a time is complete after its last date', () => {
  assert.equal(isComplete('2026-07-01', 3, [], '2026-10-01'), false);
  assert.equal(isComplete('2026-07-01', 3, [], '2026-10-02'), true);
  assert.equal(isComplete('2026-07-01', 0, [], '2026-07-01'), true);
  assert.equal(completeMonths('2026-07-01', [], '2026-10-01'), 2);
  assert.equal(completeMonths('2026-07-01', [], '2026-10-02'), 3);
});

const TIMES_AWAY: readonly [string, ReturnType<typeof away>[], string][] = [
  ['5 days', [away('2026-09-20', '2026-09-25')], '2026-10-06'],
  ['0 days', [away('2026-09-20', '2026-09-20')], '2026-10-01'],
  ['days before the start do not count', [away('2026-06-20', '2026-07-05')], '2026-10-04'],
  ['all days are before the start', [away('2026-06-20', '2026-07-01')], '2026-10-01'],
  ['all days are after the last date', [away('2026-10-02', '2026-11-01')], '2026-10-01'],
  ['it starts on the last date', [away('2026-10-01', '2026-10-04')], '2026-10-04'],
  [
    'the same days count only 1 time',
    [away('2026-09-05', '2026-09-15'), away('2026-09-01', '2026-09-11')],
    '2026-10-15',
  ],
  [
    'one more time is in the added days',
    [away('2026-09-20', '2026-09-25'), away('2026-10-04', '2026-10-07')],
    '2026-10-09',
  ],
];

for (const [name, periods, expected] of TIMES_AWAY) {
  test(`time away: ${name}`, () => {
    assert.equal(lastDateOf('2026-07-01', 3, periods), expected);
  });
}
