// The tool that counts the stands of an airport on the map of OpenStreetMap.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { METERS_IN_DEGREE } from '../src/constants.ts';
import { countStands, type MapElement } from '../tools/stands-on-map.ts';
import { type Data, edit, sampleFiles } from './sample.ts';

const START = { latitude: 0, longitude: 0 };
const LIMITS = { stand: 20, number: 100, line: 3 };

type Point = readonly [east: number, north: number];
const pointAt = ([east, north]: Point) => ({
  lat: north / METERS_IN_DEGREE,
  lon: east / METERS_IN_DEGREE,
});

let id = 0;
const element = (ref: string | undefined, aeroway: string, position: object): MapElement => {
  id += 1;
  return { type: 'way', id, tags: { aeroway, ...(ref && { ref }) }, ...position };
};
const line = (points: readonly Point[], ref?: string, aeroway = 'parking_position') =>
  element(ref, aeroway, { geometry: points.map(pointAt) });
const stop = (point: Point, ref?: string) => element(ref, 'parking_position', pointAt(point));
const taxiway = line(
  [
    [-500, 0],
    [500, 0],
  ],
  'A',
  'taxiway',
);
const count = (...elements: MapElement[]) => countStands(elements, START, LIMITS);

test('each line from a taxiway to a stand is one stand', () => {
  assert.equal(count(), 0);
  assert.equal(count(taxiway), 0);
  assert.equal(
    count(
      taxiway,
      line([
        [0, 0],
        [0, 90],
      ]),
      line([
        [40, 0],
        [40, 90],
      ]),
    ),
    2,
  );
  // The point where the aircraft stops can also be on the map.
  assert.equal(
    count(
      taxiway,
      line(
        [
          [0, 0],
          [0, 90],
        ],
        '7',
      ),
      stop([0, 90], '7'),
    ),
    1,
  );
  assert.equal(count(stop([0, 0], '7'), stop([0, 10], '8')), 1);
  assert.equal(count(stop([0, 0]), stop([0, 40])), 2);
  // A line that touches nothing is one stand, not 2.
  assert.equal(
    count(
      line([
        [0, 0],
        [0, 90],
      ]),
    ),
    1,
  );
});

test('a line that only connects a stand with a taxiway does not count', () => {
  const stand = line(
    [
      [0, 50],
      [0, 120],
    ],
    '12',
  );
  const left = line([
    [-40, 0],
    [-10, 20],
    [0, 50],
  ]);
  const right = line([
    [40, 0],
    [10, 20],
    [0, 50],
  ]);
  assert.equal(count(taxiway, stand, left, right), 1);
  // The end of a line can touch the middle of a different line.
  assert.equal(
    count(
      taxiway,
      stand,
      line([
        [0, 80],
        [60, 0],
      ]),
    ),
    1,
  );
});

test('only its number shows a stand through which the aircraft go', () => {
  const other = line(
    [
      [-500, 90],
      [500, 90],
    ],
    'B',
    'taxiway',
  );
  assert.equal(
    count(
      taxiway,
      other,
      line(
        [
          [0, 0],
          [0, 90],
        ],
        '301',
      ),
    ),
    1,
  );
  assert.equal(
    count(
      taxiway,
      other,
      line([
        [0, 0],
        [0, 90],
      ]),
    ),
    0,
  );
});

test('the lines for different aircraft on one stand have almost the same number', () => {
  const three = [
    line(
      [
        [0, 0],
        [-30, 90],
      ],
      '136L',
    ),
    line(
      [
        [0, 0],
        [0, 90],
      ],
      '136',
    ),
    line(
      [
        [0, 0],
        [30, 90],
      ],
      '136R',
    ),
  ];
  assert.equal(count(taxiway, ...three), 1);
  // The same number far away is a different stand.
  assert.equal(count(stop([0, 0], '7'), stop([0, 150], '7')), 2);
  // A position near 2 stands connects them, also if it is the last one.
  assert.equal(count(stop([0, 0]), stop([0, 30]), stop([0, 15])), 1);
});

test('a line around a stand gives its middle', () => {
  const square = (east: number, ref?: string) =>
    line(
      [
        [east, 0],
        [east + 40, 0],
        [east + 40, 40],
        [east, 40],
        [east, 0],
      ],
      ref,
    );
  assert.equal(count(square(0), square(40)), 2);
  // A corner touches the taxiway, but this does not remove the stand.
  assert.equal(count(taxiway, square(0)), 1);
  assert.equal(count(square(0), stop([20, 20])), 1);
  assert.equal(count(square(0), stop([1, 1])), 2);
});

test('stands with the same number are one stand only if all of them are near', () => {
  const row = [0, 60, 120, 180].map((east) => stop([east, 0], '49A'));
  assert.equal(count(...row.slice(0, 2)), 1);
  assert.equal(count(...row), 2);
  // The letters before the number are the area of the stand.
  assert.equal(count(stop([0, 0], 'A12'), stop([60, 0], 'B12')), 2);
  assert.equal(count(stop([0, 0], 'a 12l'), stop([60, 0], 'A12R')), 1);
  // A text without a number is not the number of a stand.
  assert.equal(count(stop([0, 0], 'Apron'), stop([60, 0], 'Apron')), 2);
});

test('the limits select the stands', () => {
  const elements = [stop([0, 0]), stop([0, 30])];
  const tagged = { ...stop([0, 60]), tags: { aeroway: 'parking_position', name: '7' } };
  assert.equal(count(...elements), 2);
  assert.equal(countStands(elements, START, { ...LIMITS, stand: 31 }), 1);
  assert.equal(count(tagged, stop([0, 0], '7')), 1);
  assert.equal(countStands([tagged, stop([0, 0], '7')], START, { ...LIMITS, number: 59 }), 2);
  // The distance between the end of the line and the taxiway is 5 meters.
  const near = [
    taxiway,
    line([
      [0, 5],
      [0, 90],
    ]),
  ];
  const far = [
    ...near,
    line(
      [
        [0, 90],
        [0, 95],
      ],
      undefined,
      'taxiway',
    ),
  ];
  assert.equal(count(...far), 1);
  assert.equal(countStands(far, START, { ...LIMITS, line: 6 }), 0);
});

const top = mkdtempSync(join(tmpdir(), 'stands-'));
after(() => rmSync(top, { recursive: true }));

test('the tool writes the stands of the airports in the file', () => {
  const files = edit(sampleFiles(), 'world/airports.json', ({ rows }) => (rows[1].latitude = 20));
  for (const [path, text] of files) {
    mkdirSync(dirname(join(top, path)), { recursive: true });
    writeFileSync(join(top, path), text);
  }
  const [first, other]: Data[] = JSON.parse(files.get('world/airports.json') ?? '').rows;
  const airport = (iata: string) => ({
    ...element(undefined, 'aerodrome', {}),
    tags: { aeroway: 'aerodrome', iata },
  });
  const near = ({ latitude, longitude }: Data, north: number) => ({
    ...stop([0, 0]),
    lat: latitude + north / METERS_IN_DEGREE,
    lon: longitude,
  });
  const makeFrom = (changes: object) => {
    const map = { osm3s: { timestamp_osm_base: '2026-12-17T02:34:55Z' }, elements: [], ...changes };
    writeFileSync(join(top, 'map.json'), JSON.stringify(map));
    const tool = resolve('tools/make-map-stands.ts');
    const { stderr } = spawnSync('node', [tool, 'map.json', 'sample'], {
      cwd: top,
      encoding: 'utf8',
    });
    const { rows } = JSON.parse(readFileSync(join(top, 'world/map-stands.json'), 'utf8'));
    return { stderr, rows: rows.map(({ id, stands, date }: Data) => [id, stands, date]) };
  };
  const make = (...elements: Data[]) => makeFrom({ elements });
  const two = [near(first, 0), near(first, 60), near(other, 0)];
  const date = '2026-12-17';
  assert.deepEqual(make(airport(first.id), airport(other.id), ...two).rows, [
    [other.id, 1, date],
    [first.id, 2, date],
  ]);
  const start = '2026-12-01';
  const table = join(top, 'world/map-stands.json');
  writeFileSync(
    table,
    readFileSync(table, 'utf8').replaceAll(`"startDate":"${date}"`, `"startDate":"${start}"`),
  );
  // The airports that are not in the file keep their rows, and each row keeps its start date.
  assert.deepEqual(make(airport(first.id), near(first, 0)).rows, [
    [other.id, 1, date],
    [first.id, 1, date],
  ]);
  assert.equal(readFileSync(table, 'utf8').split(start).length, 3);
  // An element can be in the file 2 times.
  const taxiLine = {
    ...line([
      [0, 0],
      [0, 90],
    ]),
    geometry: [first, other].map((point) => ({ lat: point.latitude, lon: point.longitude })),
  };
  assert.deepEqual(make(airport(first.id), taxiLine, taxiLine).rows, [
    [other.id, 1, date],
    [first.id, 1, date],
  ]);
  // An answer that is not complete does not change the table.
  const incomplete = makeFrom({ elements: [airport(first.id)], remark: 'timed out' });
  assert.match(incomplete.stderr, /not complete/);
  assert.equal(incomplete.rows.length, 2);
  // An airport without stands on the map has no row.
  assert.deepEqual(make(airport(first.id)).rows, [[other.id, 1, date]]);
  assert.match(make(airport('XXX')).stderr, /XXX is not in the airport table/);
  assert.match(make().stderr, /no airports/);
});
