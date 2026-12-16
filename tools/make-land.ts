// Makes `maps/land.json` from a TopoJSON file with the objects "land" and "countries".
// The file comes from Natural Earth. Use this tool only if the land areas or the borders must change.
import { readFileSync, writeFileSync } from 'node:fs';
import { arcOf } from '../src/view/parts/globe/land.ts';
import { distance, type Vector, vectorOf } from '../src/view/parts/globe/sphere.ts';

type Point = readonly [longitude: number, latitude: number];

interface Shape {
  readonly type: string;
  readonly arcs: number[][] | number[][][];
}

interface Topology {
  readonly transform: { readonly scale: Point; readonly translate: Point };
  readonly arcs: readonly (readonly Point[])[];
  readonly objects: Readonly<Record<string, { readonly geometries?: readonly Shape[] } & Shape>>;
}

/** The number of steps in one degree. */
const SCALE = 50;
/** All distances are on a sphere with the radius 1. A person cannot see a smaller difference. */
const DIFFERENCE = 0.0011;
const SMALLEST_LAND = 0.0035;
const SMALLEST_LAKE = 0.02;

const [path] = process.argv.slice(2);
if (path === undefined) throw new Error('Give the location of the TopoJSON file.');
const { transform, arcs: steps, objects }: Topology = JSON.parse(readFileSync(path, 'utf8'));

const arcs = steps.map((arc) => {
  let [x, y] = [0, 0];
  return arc.map(([right, up]): Point => {
    x += right;
    y += up;
    return [
      x * transform.scale[0] + transform.translate[0],
      y * transform.scale[1] + transform.translate[1],
    ];
  });
});

/** The distance from a point to the line between 2 other points. */
function distanceToLine(point: Vector, start: Vector, end: Vector): number {
  const length = distance(start, end);
  if (length === 0) return distance(point, start);
  const [a, b, c] = [end.x - start.x, end.y - start.y, end.z - start.z];
  const [d, e, f] = [point.x - start.x, point.y - start.y, point.z - start.z];
  return Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) / length;
}

const positionOf = ([longitude, latitude]: Point): Vector => vectorOf({ longitude, latitude });

/** Removes the points that are almost on the line between the other points. */
function simplify(points: readonly Point[]): readonly Point[] {
  const [start, end] = [points[0], points.at(-1)];
  if (start === undefined || end === undefined || points.length < 3) return points;
  const [first, last] = [positionOf(start), positionOf(end)];
  const distances = points.map((point) => distanceToLine(positionOf(point), first, last));
  const largest = Math.max(...distances);
  if (largest <= DIFFERENCE) return [start, end];
  const middle = distances.indexOf(largest);
  return [...simplify(points.slice(0, middle + 1)).slice(0, -1), ...simplify(points.slice(middle))];
}

function areasIn(name: string): readonly (readonly (readonly number[])[])[] {
  const object = objects[name];
  if (object === undefined) throw new Error(`The file has no object "${name}".`);
  return (object.geometries ?? [object]).flatMap(({ type, arcs }) =>
    type === 'Polygon' ? [arcs as number[][]] : (arcs as number[][][]),
  );
}

function sizeOf(ring: readonly number[]): number {
  const points = ring.flatMap((id) => (arcs[arcOf(id)] ?? []).map(positionOf));
  const [first] = points;
  return first ? Math.max(...points.map((point) => distance(point, first))) : 0;
}

/** "10 5-3 2" has the first point, and then the steps to the other points. */
function textOf(points: readonly Point[]): string {
  let [x, y] = [0, 0];
  const numbers = points.flatMap(([longitude, latitude]) => {
    const [right, up] = [Math.round(longitude * SCALE), Math.round(latitude * SCALE)];
    const step = [right - x, up - y];
    [x, y] = [right, up];
    return step;
  });
  return numbers.join(' ').replace(/ -/g, '-');
}

const used: string[] = [];
const newIds = new Map<number, number>();
function newIdOf(id: number): number {
  const arc = arcOf(id);
  const known = newIds.get(arc);
  const newId = known ?? used.push(textOf(simplify(arcs[arc] ?? []))) - 1;
  newIds.set(arc, newId);
  return id < 0 ? ~newId : newId;
}

const land = areasIn('land')
  .map((rings) =>
    rings.filter((ring, index) => sizeOf(ring) > (index === 0 ? SMALLEST_LAND : SMALLEST_LAKE)),
  )
  .filter(([outline]) => outline !== undefined)
  .map((rings) => rings.map((ring) => ring.map(newIdOf)));

// A border is an arc that 2 countries use. A coast is an arc of only one country.
const uses = areasIn('countries').flat(2).map(arcOf);
const borders = [...Map.groupBy(uses, (id) => id)]
  .filter(([, countries]) => countries.length > 1)
  .map(([id]) => newIdOf(id));

const file = {
  schemaVersion: 1,
  source: {
    label: 'Natural Earth',
    url: 'https://www.naturalearthdata.com/',
    credit: 'Made with Natural Earth. This data is in the public domain.',
  },
  scale: SCALE,
  arcs: used,
  land,
  borders,
};
writeFileSync('maps/land.json', `${JSON.stringify(file)}\n`);
console.log(`${used.length} arcs, ${land.length} land areas, ${borders.length} borders`);
