// Writes the runways of each airport into `world/runways.json`, and the size of each airport into
// `world/airports.json`. Then, use `npx biome check --write world` to give the files their usual format.
// The files `airports.csv` and `runways.csv` come from OurAirports. Example:
//   node tools/make-runways.ts FOLDER
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEGREES_IN_CIRCLE,
  DEGREES_IN_HALF_CIRCLE,
  DEGREES_IN_RUNWAY_NUMBER,
  METERS_IN_DEGREE,
  METERS_IN_FOOT,
} from '../src/constants.ts';
import { entries } from '../src/model/register.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import {
  angleBetween,
  flatPosition,
  type GlobePosition,
  longitudeFrom,
} from '../src/model/runways.ts';
import type { AirportRow, RunwayRow } from '../src/model/types.ts';
import { readFiles } from './read-files.ts';

type Line = Readonly<Record<string, string>>;

const AIRPORTS = 'world/airports.json';
const RUNWAYS = 'world/runways.json';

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

/** A dimension of less than 1 meter is an error in the source. */
const metersIn = (line: Line, name: string) => {
  const meters = (numberIn(line, name) ?? 0) * METERS_IN_FOOT;
  return meters < 1 ? null : Math.round(meters);
};

/** The source also contains helicopter areas and lines with an error. Their names are not the one of a runway. */
const NAME = /^(\d|[NESW]{1,2}$)/;
/** Some persons who add data to the source ask for the removal of a line in this location. */
const REMOVED = /^delete/i;

const isRunway = (line: Line) =>
  line.closed !== '1' &&
  [line.le_ident, line.he_ident].every((name) => NAME.test(name ?? '')) &&
  !REMOVED.test(line.surface ?? '');

function endOf(line: Line, side: 'le' | 'he'): GlobePosition | null {
  const latitude = numberIn(line, `${side}_latitude_deg`);
  const longitude = numberIn(line, `${side}_longitude_deg`);
  return latitude === null || longitude === null ? null : { latitude, longitude };
}

/** A direction from 0 to 360 degrees. */
const inCircle = (direction: number) => (direction + DEGREES_IN_CIRCLE) % DEGREES_IN_CIRCLE;

function directionBetween(first: GlobePosition, other: GlobePosition): number {
  const { east, north } = flatPosition(other, first);
  return inCircle((Math.atan2(east, north) * DEGREES_IN_HALF_CIRCLE) / Math.PI);
}

/**
 * The source gives the direction, and the 2 ends also give it. One of them can have an error. The name
 * of a runway is its approximate direction, for example 09L. Thus, the nearest direction is the correct one.
 */
function directionOf(line: Line, ends: readonly [GlobePosition, GlobePosition] | null) {
  const given = [numberIn(line, 'le_heading_degT'), ends && directionBetween(...ends)].filter(
    (direction) => direction !== null,
  );
  const [number] = /^\d+/.exec(line.le_ident ?? '') ?? [];
  const [first = null] = given;
  if (number === undefined) return first;
  const name = Number(number) * DEGREES_IN_RUNWAY_NUMBER;
  const [nearest = name] = given.sort((a, b) => angleBetween(a, name) - angleBetween(b, name));
  return nearest;
}

/** With these decimals, a position is accurate to approximately 1 meter. */
const DECIMALS = Math.floor(Math.log10(METERS_IN_DEGREE));
const inDecimals = (degrees: number) => Number(degrees.toFixed(DECIMALS));

function middleOf(first: GlobePosition, other: GlobePosition): GlobePosition {
  const longitude = first.longitude + longitudeFrom(first.longitude, other.longitude) / 2;
  return {
    latitude: inDecimals((first.latitude + other.latitude) / 2),
    longitude: inDecimals(longitudeFrom(0, longitude)),
  };
}

const airports = readLines('airports.csv');
const codes = new Map(airports.map((line) => [line.id, line.iata_code]));
const large = new Set(
  airports.filter(({ type }) => type === 'large_airport').map((line) => line.iata_code),
);
const { register } = readCorrectRegister(readFiles('.'));
const surfaces = new Map(
  entries(register, 'surfaces').flatMap(({ value }) =>
    value.sourceNames.map((name) => [name, value.id] as const),
  ),
);
const unknownSurfaces = new Set<string>();

function surfaceOf({ surface = '' }: Line): string | null {
  const name = surface.trim().toUpperCase();
  const id = surfaces.get(name) ?? null;
  if (id === null && name !== '') unknownSurfaces.add(name);
  return id;
}

function runwayOf(line: Line): RunwayRow['runways'] {
  if (!isRunway(line)) return [];
  const [first, other] = [endOf(line, 'le'), endOf(line, 'he')];
  const ends = first && other && ([first, other] as const);
  const direction = directionOf(line, ends);
  if (direction === null) return [];
  const middle = ends && middleOf(...ends);
  return [
    {
      start: line.le_ident ?? '',
      end: line.he_ident ?? '',
      length: metersIn(line, 'length_ft'),
      width: metersIn(line, 'width_ft'),
      surfaceId: surfaceOf(line),
      direction: Number(direction.toFixed(1)) % DEGREES_IN_CIRCLE,
      latitude: middle?.latitude ?? null,
      longitude: middle?.longitude ?? null,
    },
  ];
}

interface Table<T> {
  readonly schemaVersion: number;
  readonly rows: readonly T[];
}
const readTable = <T>(path: string): Table<T> => JSON.parse(readFileSync(path, 'utf8'));

/** One line for each airport. Thus, a person can see which airports a change touches. */
function writeTable<T>(path: string, { rows, ...other }: Table<T>): void {
  const lines = rows.map((row) => JSON.stringify(row)).join(',\n');
  writeFileSync(path, `${JSON.stringify(other).slice(0, -1)},"rows":[\n${lines}\n]}\n`);
}

const airportTable = readTable<AirportRow>(AIRPORTS);
const runwayTable = readTable<RunwayRow>(RUNWAYS);
writeTable(AIRPORTS, {
  ...airportTable,
  rows: airportTable.rows.map((row) => ({ ...row, isLarge: large.has(row.id) })),
});

const lines = Map.groupBy(readLines('runways.csv'), (line) => codes.get(line.airport_ref));
// The runways apply on the same dates as their airport.
const rows = airportTable.rows.flatMap(({ id, startDate, endDate, sourceId }): RunwayRow[] => {
  const runways = (lines.get(id) ?? [])
    .flatMap(runwayOf)
    .sort((a, b) => a.start.localeCompare(b.start));
  return runways.length === 0 ? [] : [{ id, label: id, startDate, endDate, runways, sourceId }];
});
/** An error in the source can remove a correct runway. Thus, the owner must see these lines. */
const notUsed = rows.flatMap(({ id }) =>
  (lines.get(id) ?? [])
    .filter((line) => line.closed !== '1' && runwayOf(line).length === 0)
    .map((line) => `${id} ${line.le_ident}/${line.he_ident}`),
);
writeTable(RUNWAYS, { ...runwayTable, rows });

console.log(
  `${airportTable.rows.length} airports, ${airportTable.rows.length - rows.length} without runways`,
);
if (unknownSurfaces.size > 0)
  console.log(`These surfaces are not in the surface table: ${[...unknownSurfaces].join(', ')}`);
console.log(`These open lines are not runways, or have an error: ${notUsed.join(', ')}`);
