// The tool that writes the runways and the size of each airport.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { type Data, sampleFiles } from './sample.ts';

const top = mkdtempSync(join(tmpdir(), 'runways-'));
after(() => rmSync(top, { recursive: true }));

test('the tool writes the runways and the size of each airport', () => {
  const files = new Map([
    ...sampleFiles(),
    [
      'airports.csv',
      '"id","type","iata_code"\n1,"large_airport","UBN"\n2,"medium_airport","PEK"\n',
    ],
    [
      'runways.csv',
      [
        'airport_ref,length_ft,closed,le_ident,le_heading_degT',
        '1,10000,0,"09",90',
        '2,10000,1,"18",180',
      ].join('\n'),
    ],
  ]);
  for (const [path, text] of files) {
    mkdirSync(dirname(join(top, path)), { recursive: true });
    writeFileSync(join(top, path), text);
  }
  const tool = resolve('tools/make-runways.ts');
  const { status, stderr } = spawnSync('node', [tool, top], { cwd: top, encoding: 'utf8' });
  assert.equal(status, 0, stderr);
  const { rows } = JSON.parse(readFileSync(join(top, 'world/airports.json'), 'utf8'));
  // The only runway of PEK is closed.
  assert.deepEqual(rows.map(({ id, runways, isLarge }: Data) => [id, runways, isLarge]).sort(), [
    ['PEK', null, false],
    ['UBN', 1, true],
  ]);
});
