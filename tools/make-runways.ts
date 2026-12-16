// Writes the number of runways of each airport into `world/airports.json`. Then, use
// `npx biome check --write world` to give the file its usual format.
// The files `airports.csv` and `runways.csv` come from OurAirports. Example:
//   node tools/make-runways.ts FOLDER
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { countRunways, type Runway } from './runways.ts';

type Line = Readonly<Record<string, string>>;

const TABLE = 'world/airports.json';
const METERS_IN_FOOT = 0.3048;
const METERS_IN_DEGREE = 111_320;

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

/** The name of a runway gives its direction, for example 09L is approximately 90 degrees. */
function directionOf(line: Line): number | null {
  const name = Number.parseInt(line.le_ident ?? '', 10);
  return numberIn(line, 'le_heading_degT') ?? (Number.isNaN(name) ? null : name * 10);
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
  const east = longitude * METERS_IN_DEGREE * Math.cos((latitude * Math.PI) / 180);
  return { east, north: latitude * METERS_IN_DEGREE };
}

function runwayOf(line: Line): Runway[] {
  const direction = directionOf(line);
  if (line.closed === '1' || direction === null) return [];
  const length = (numberIn(line, 'length_ft') ?? 0) * METERS_IN_FOOT;
  return [{ length, direction, middle: middleOf(line) }];
}

const codes = new Map(readLines('airports.csv').map((line) => [line.id, line.iata_code]));
const runways = Map.groupBy(readLines('runways.csv'), (line) => codes.get(line.airport_ref));
const table: { schemaVersion: number; rows: { id: string; runways: number | null }[] } = JSON.parse(
  readFileSync(TABLE, 'utf8'),
);
for (const row of table.rows)
  row.runways = countRunways((runways.get(row.id) ?? []).flatMap(runwayOf));

// One line for each airport. Thus, a person can see which airports a change touches.
const { rows, ...other } = table;
const lines = rows.map((row) => JSON.stringify(row)).join(',\n');
writeFileSync(TABLE, `${JSON.stringify(other).slice(0, -1)},"rows":[\n${lines}\n]}\n`);
const missing = table.rows.filter((row) => row.runways === null).length;
console.log(`${table.rows.length} airports, ${missing} without runways`);
