import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import type { Files } from '../src/model/types.ts';
import { sampleFiles } from './sample.ts';
import { World } from './world.ts';

const TOOL = resolve('tools/show.ts');
const top = mkdtempSync(join(tmpdir(), 'show-'));
after(() => rmSync(top, { recursive: true }));

function write(folder: string, files: Files): void {
  for (const [path, text] of files) {
    const location = join(top, folder, path);
    mkdirSync(dirname(location), { recursive: true });
    writeFileSync(location, text);
  }
}

function show(...parameters: string[]) {
  const { status, stdout, stderr } = spawnSync('node', [TOOL, ...parameters], {
    cwd: join(top, 'register'),
    encoding: 'utf8',
  });
  return { status, stderr, value: stdout === '' ? undefined : JSON.parse(stdout) };
}

const today = new Date().toISOString().slice(0, 10);
write('register', sampleFiles());
write('empty', new Map([['readme.txt', '']]));
// A draft of a new airline. Its player is in the sample register.
const draft = new World()
  .airline('gobi', { player: 'bo', statuses: [['active', '2026-12-15']] })
  .rating('gobi', {
    sentOn: today,
    after: 'steppe-air',
    answers: { hubs: [{ airportId: 'UBN', dailyMovements: 20 }] },
  });
write('drafts', new Map([...draft.all()].filter(([path]) => path.startsWith('records/'))));

test('shows the values of one item', () => {
  const { status, value } = show('airline', 'steppe-air');
  assert.equal(status, 0);
  assert.equal(value.date, today);
  assert.equal(value.airline.profile.movements, 40);
  assert.equal(value.airline.profile.countryShare, 0.8111);
});

test('shows the values with the drafts, and does not change the register', () => {
  const places = (...parameters: string[]) => {
    const { places: letters } = show('places', ...parameters).value;
    return letters[0].airlines.map(({ airlineId }: { airlineId: string }) => airlineId);
  };
  assert.deepEqual(places('--drafts', join(top, 'drafts')), ['steppe-air', 'gobi']);
  assert.deepEqual(places(), ['steppe-air']);
  const { airport } = show('airport', 'UBN', '--drafts', join(top, 'drafts')).value;
  assert.equal(airport.movements, 60);
});

test('shows the capacity of an airport that no airline uses', () => {
  const { airport } = show('airport', 'PEK').value;
  assert.deepEqual([airport.movements, airport.dailyCapacity], [0, 60]);
  assert.equal(show('airport', 'XXX').status, 1);
});

test('tells Claude if an item or a draft is not there', () => {
  const unknown = show('airline', 'nobody');
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /valuesAreMissing item=airline nobody/);
  const empty = show('places', '--drafts', join(top, 'empty'));
  assert.equal(empty.status, 1);
  assert.equal(empty.value, undefined);
  assert.match(empty.stderr, /draftsAreMissing/);
});

test('shows the problems of a defective draft', () => {
  write('defective', new Map([['records/airlines/bad.json', '{ "id": "bad" }']]));
  const { status, stderr } = show('places', '--drafts', join(top, 'defective'));
  assert.equal(status, 1);
  assert.match(stderr, /records\/airlines\/bad\.json: bad: .*playerId/);
});
