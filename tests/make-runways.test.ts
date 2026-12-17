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

const COLUMNS =
  'airport_ref,length_ft,width_ft,surface,closed,le_ident,le_latitude_deg,le_longitude_deg,le_heading_degT,he_ident,he_latitude_deg,he_longitude_deg';

/** Operates the tool with these runways. Gives its 2 tables and its message. */
function make(runways: readonly string[]) {
  const files = new Map([
    ...sampleFiles(),
    [
      'airports.csv',
      '"id","type","iata_code"\n1,"large_airport","UBN"\n2,"medium_airport","PEK"\n',
    ],
    ['runways.csv', [COLUMNS, ...runways].join('\n')],
  ]);
  for (const [path, text] of files) {
    mkdirSync(dirname(join(top, path)), { recursive: true });
    writeFileSync(join(top, path), text);
  }
  const tool = resolve('tools/make-runways.ts');
  const { status, stderr, stdout } = spawnSync('node', [tool, top], { cwd: top, encoding: 'utf8' });
  assert.equal(status, 0, stderr);
  const rowsIn = (name: string): Data[] =>
    JSON.parse(readFileSync(join(top, `world/${name}.json`), 'utf8')).rows;
  return { airports: rowsIn('airports'), runways: rowsIn('runways'), message: stdout };
}

test('the tool writes the runways and the size of each airport', () => {
  const { airports, runways } = make([
    '1,10000,148,asp,0,"27",45,100.02,270,"09",45,100,',
    '2,10000,148,ASP,1,"18",,,180,"36",,',
  ]);
  assert.deepEqual(airports.map(({ id, isLarge }) => [id, isLarge]).sort(), [
    ['PEK', false],
    ['UBN', true],
  ]);
  // The only runway of PEK is closed. Thus, PEK has no row.
  assert.deepEqual(
    runways.map(({ id }) => id),
    ['UBN'],
  );
  assert.deepEqual(runways[0]?.runways, [
    {
      start: '27',
      end: '09',
      length: 3048,
      width: 45,
      surfaceId: 'asphalt',
      direction: 270,
      latitude: 45,
      longitude: 100.01,
    },
  ]);
});

test('the tool does not use the errors of the source', () => {
  const { runways, message } = make([
    '1,2,1,MUD,0,"09",,,90,"27",,',
    '1,10000,148,,0,"18",45,100,,"36",44.9,100',
    // The first direction is the opposite one, and the second one has an error.
    '1,10000,148,,0,"01",45,100,190,"19",45.1,100',
    '1,10000,148,,0,"27",45,100,270.26,"09",45.1,100',
    '1,10000,148,ASP,0,"35",,,,"17",,',
    '1,50,50,CON,0,"H1",,,,"",,',
    '1,10000,148,Delete,0,"10",,,100,"28",,',
  ]);
  const found = runways
    .flatMap((row) => row.runways as Data[])
    .map(({ start, length, width, surfaceId, direction, latitude }) => [
      start,
      length,
      width,
      surfaceId,
      direction,
      latitude,
    ]);
  assert.deepEqual(found, [
    ['01', 3048, 45, null, 0, 45.05],
    // The surface is unknown, and the dimensions are less than 1 meter.
    ['09', null, null, null, 90, null],
    // The positions of the ends give the direction.
    ['18', 3048, 45, null, 180, 44.95],
    ['27', 3048, 45, null, 270.3, 45.05],
    // Only the name gives the direction.
    ['35', 3048, 45, 'asphalt', 350, null],
  ]);
  assert.match(message, /not in the surface table: MUD/);
  assert.match(message, /have an error: UBN H1\/, UBN 10\/28/);
});
