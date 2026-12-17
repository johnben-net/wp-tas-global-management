import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { README, withCredits } from '../tools/readme.ts';

test('the credits in the file agree with the table of sources', () => {
  const text = readFileSync(README, 'utf8');
  assert.equal(withCredits(text), text, 'Use "npm run readme".');
  // Without its 2 lines, the list does not change. Then, the first line of this test finds no error.
  assert.match(text, /^- \[© OpenStreetMap contributors\..*openstreetmap\.org\/copyright\)$/m);
});
