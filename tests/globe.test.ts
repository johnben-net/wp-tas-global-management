// The geometry of the globe, and the data of the land areas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeSchemaChecker } from '../src/model/schema.ts';
import type { LandFile } from '../src/model/types.ts';
import { addOutline } from '../src/view/parts/globe/horizon.ts';
import { readLand } from '../src/view/parts/globe/land.ts';
import {
  areaOf,
  distance,
  greatCircle,
  projectionOf,
  type Vector,
  vectorOf,
} from '../src/view/parts/globe/sphere.ts';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const FILE: LandFile = read('maps/land.json');
/** The smallest distance between 2 points of a coast, and the length of each part of a route. */
const DETAIL = { landDetail: 4, smallestIsland: 8 };
const STEP = 2;
const at = (latitude: number, longitude: number) => vectorOf({ latitude, longitude });
const VIEW = { center: { latitude: 0, longitude: 0 }, x: 100, y: 100, radius: 50 };
const isNear = (value: number, expected: number) =>
  assert.ok(Math.abs(value - expected) < 1e-6, `${value} is not ${expected}`);

test('the land file agrees with its schema, and each arc is in the file', () => {
  const schemas = [read('schemas/map.schema.json'), read('schemas/common.schema.json')];
  assert.deepEqual(
    makeSchemaChecker(
      schemas,
      (id) => id,
      () => undefined,
    ).check('map', FILE),
    [],
  );
  const ids = [...FILE.land.flat(2), ...FILE.borders].map((id) => (id < 0 ? ~id : id));
  assert.ok(ids.every((id) => id < FILE.arcs.length));
  assert.equal(new Set(ids).size, FILE.arcs.length, 'all arcs are in use');
});

test('a small globe does not use all points of a large globe', () => {
  const landFor = (radius: number) => readLand(FILE)(radius, DETAIL);
  const numberOf = (radius: number) => landFor(radius).outlines.flat().length;
  assert.ok(numberOf(200) < numberOf(1000));
  assert.ok(numberOf(1000) < numberOf(5000));
  assert.ok(landFor(200).borders.length > 300);
});

test('the theme gives the smallest land area that shows', () => {
  const numberOf = (smallestIsland: number) =>
    readLand(FILE)(200, { ...DETAIL, smallestIsland }).outlines.length;
  assert.ok(numberOf(40) < numberOf(8));
  assert.ok(numberOf(8) < numberOf(1));
});

test('a coast does not contain the edge of a flat map', () => {
  const { coasts } = readLand(FILE)(200, DETAIL);
  // The south pole is in the land file only for a flat map.
  assert.ok(coasts.flat().every(({ z }) => z > -0.9999));
});

test('the point at the center of the view is in the center of the globe', () => {
  const projection = projectionOf({ ...VIEW, center: { latitude: 38.8, longitude: -9.1 } });
  const { x, y, depth } = projection(at(38.8, -9.1));
  for (const [value, expected] of [
    [x, 100],
    [y, 100],
    [depth, 1],
  ] as const)
    isNear(value, expected);
  assert.ok(projection(at(45, -9.1)).y < 100, 'north is up');
  assert.ok(projection(at(38.8, 10)).x > 100, 'east is to the right');
  assert.ok(projection(at(-38.8, 170.9)).depth < 0, 'a person does not see the other side');
});

test('a route is the shortest line, also across the longitude 180', () => {
  const route = greatCircle(at(35, 140), at(34, -118), STEP);
  assert.equal(route.length > 10, true);
  for (const { x, y, z } of route) isNear(Math.hypot(x, y, z), 1);
  assert.ok(Math.max(...route.map(({ z }) => z)) > Math.sin((45 * Math.PI) / 180));
  assert.equal(greatCircle(at(1, 1), at(1, 1), STEP).length, 1);
});

test('the area of some points contains all of them', () => {
  const area = areaOf([at(0, 170), at(0, -170)]);
  isNear(Math.abs(area?.center.longitude ?? 0), 180);
  isNear(area?.angle ?? 0, (10 * Math.PI) / 180);
  assert.equal(areaOf([]), null);
});

type Outline = readonly Vector[];

/** Records the path of the outlines. Then, tells if the canvas fills a location. */
function pathOf(outlines: readonly Outline[], view = VIEW) {
  const paths: { x: number; y: number }[][] = [];
  const lineTo = (x: number, y: number) => paths.at(-1)?.push({ x, y });
  const path = {
    moveTo: (x: number, y: number) => paths.push([{ x, y }]),
    lineTo,
    arc(x: number, y: number, radius: number, start: number, end: number) {
      for (let part = 0; part <= 90; part += 1) {
        const angle = start + ((end - start) * part) / 90;
        lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
      }
    },
    closePath: () => undefined,
  };
  const projection = projectionOf(view);
  for (const outline of outlines) addOutline(path, outline, projection, view);
  const fills = ({ x, y }: { readonly x: number; readonly y: number }) =>
    paths
      .flatMap((points) => points.map((point, index) => [point, points.at(index - 1) ?? point]))
      .filter(([a = VIEW, b = VIEW]) => {
        const part = (y - a.y) / (b.y - a.y);
        return a.y > y !== b.y > y && x < a.x + (b.x - a.x) * part;
      }).length %
      2 ===
    1;
  return { points: paths.flat(), fills };
}

/** The outline goes to the right around its area. */
const square = (south: number, west: number, north: number, east: number) => [
  at(south, west),
  at(north, west),
  at(north, east),
  at(south, east),
];

test('an area on the near side is complete, and an area on the other side is not there', () => {
  const { points, fills } = pathOf([square(-10, -10, 10, 10)]);
  assert.equal(points.length, 5);
  assert.ok(fills({ x: 100, y: 100 }));
  assert.deepEqual(pathOf([square(-10, 170, 10, 190)]).points, []);
});

test('an area at the horizon stops at the edge of the globe', () => {
  const { points, fills } = pathOf([square(-10, 60, 10, 120)]);
  for (const { x, y } of points) assert.ok(Math.hypot(x - 100, y - 100) < 50 + 1e-6);
  assert.ok(Math.max(...points.map(({ x }) => x)) > 149);
  assert.ok(fills({ x: 148, y: 100 }));
  assert.ok(!fills({ x: 100, y: 100 }));
});

test('a small outline that is not correct does not change the areas far from it', () => {
  const [a, b, c, d] = square(-1, 89, 1, 91);
  assert.ok(a && b && c && d);
  for (const outline of [
    [d, c, b, a],
    [a, c, b, d],
    [a, c, d, b],
  ])
    for (const location of [
      { x: 100, y: 100 },
      { x: 60, y: 100 },
    ])
      assert.ok(!pathOf([outline]).fills(location));
});

test('the land is land and the sea is sea from all directions', () => {
  const { outlines } = readLand(FILE)(300, DETAIL);
  const land = [at(25, 10), at(56, 38), at(39, -98), at(-10, -55), at(-25, 135), at(-85, 0)];
  const sea = [at(0, -150), at(30, -45), at(-30, 80), at(-55, -130), at(45, 180), at(86, 0)];
  for (const latitude of [-85, -60, -33, -5, 0, 20, 45, 85])
    for (let longitude = -180; longitude < 180; longitude += 9) {
      const view = { ...VIEW, center: { latitude, longitude } };
      const { fills } = pathOf(outlines, view);
      for (const place of [...land, ...sea]) {
        const point = projectionOf(view)(place);
        if (point.depth > 0.1)
          assert.equal(fills(point), land.includes(place), `${latitude} ${longitude}`);
      }
    }
});

test('the distance between 2 points is on a sphere with the radius 1', () => {
  isNear(distance(at(0, 0), at(0, 180)), 2);
});
