// Writes the number of runways and the size of each airport into `world/airports.json`. Then, use
// `npx biome check --write world` to give the file its usual format.
// The files `airports.csv` and `runways.csv` come from OurAirports. Example:
//   node tools/make-runways.ts FOLDER
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEGREES_IN_HALF_CIRCLE,
  DEGREES_IN_RUNWAY_NUMBER,
  METERS_IN_DEGREE,
  METERS_IN_FOOT,
} from '../src/constants.ts';
import { valueOfLimit } from '../src/model/limits.ts';
import { readRegister } from '../src/model/register.ts';
import { readFiles } from './read-files.ts';
import { countRunways, type Runway } from './runways.ts';

type Line = Readonly<Record<string, string>>;

const TABLE = 'world/airports.json';

const [folder] = process.argv.slice(2);
if (folder === undefined) throw new Error('Give the folder with the files from OurAirports.');

/** A text between quotation marks can contain a comma. */
function partsOf(line: string): string[] {
  return [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(([, part = '']) =>
    part.replace(/^"|"$/g, '').replaceAll('""', '"'),
  );
}

function readLines(name: string): Line[] {
  const [first = '', ...lines] = readFileSync(join(folder ?? '', name), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line !== '');
  const names = partsOf(first);
  return lines.map((line) => {
    const parts = partsOf(line);
    return Object.fromEntries(names.map((name, index) => [name, parts[index] ?? '']));
  });
}

const numberIn = (line: Line, name: string) =>
  line[name] === undefined || line[name] === '' ? null : Number(line[name]);

/** The name of a runway gives its approximate direction, for example 09L. */
function directionOf(line: Line): number | null {
  const name = Number(/^\d+/.exec(line.le_ident ?? '')?.[0]);
  return (
    numberIn(line, 'le_heading_degT') ??
    (Number.isNaN(name) ? null : name * DEGREES_IN_RUNWAY_NUMBER)
  );
}

function middleOf(line: Line): Runway['middle'] {
  const [a, b, c, d] = [
    'le_latitude_deg',
    'he_latitude_deg',
    'le_longitude_deg',
    'he_longitude_deg',
  ].map((name) => numberIn(line, name));
  if (a == null || b == null || c == null || d == null) return null;
  const [latitude, longitude] = [(a + b) / 2, (c + d) / 2];
  const east =
    longitude * METERS_IN_DEGREE * Math.cos((latitude * Math.PI) / DEGREES_IN_HALF_CIRCLE);
  return { east, north: latitude * METERS_IN_DEGREE };
}

function runwayOf(line: Line): Runway[] {
  const direction = directionOf(line);
  if (line.closed === '1' || direction === null) return [];
  const length = (numberIn(line, 'length_ft') ?? 0) * METERS_IN_FOOT;
  return [{ length, direction, middle: middleOf(line) }];
}

const airports = readLines('airports.csv');
const codes = new Map(airports.map((line) => [line.id, line.iata_code]));
const large = new Set(
  airports.filter(({ type }) => type === 'large_airport').map((line) => line.iata_code),
);
const runways = Map.groupBy(readLines('runways.csv'), (line) => codes.get(line.airport_ref));
interface Table {
  readonly schemaVersion: number;
  readonly rows: { id: string; runways: number | null; isLarge: boolean }[];
}
const table: Table = JSON.parse(readFileSync(TABLE, 'utf8'));
const { register } = readRegister(readFiles('.'));
const limits = {
  length: valueOfLimit(register, 'runwayLength'),
  angle: valueOfLimit(register, 'runwayAngle'),
  distance: valueOfLimit(register, 'runwayDistance'),
};
for (const row of table.rows) {
  row.runways = countRunways((runways.get(row.id) ?? []).flatMap(runwayOf), limits);
  row.isLarge = large.has(row.id);
}

// One line for each airport. Thus, a person can see which airports a change touches.
const { rows, ...other } = table;
const lines = rows.map((row) => JSON.stringify(row)).join(',\n');
writeFileSync(TABLE, `${JSON.stringify(other).slice(0, -1)},"rows":[\n${lines}\n]}\n`);
const missing = table.rows.filter((row) => row.runways === null).length;
console.log(`${table.rows.length} airports, ${missing} without runways`);
