// Counts the stands of the airports in a file, and writes them into `world/map-stands.json`. Then, use
// `npx biome check --write world` to give the file its usual format. The skill "examine-airport" tells
// you how to get the file from OpenStreetMap. Example:
//   node tools/make-map-stands.ts FILE SOURCE
import { readFileSync } from 'node:fs';
import { find } from '../src/model/register.ts';
import { readCorrectRegister } from '../src/model/register-checks.ts';
import { flatPosition, type GlobePosition } from '../src/model/runways.ts';
import { dateOf } from '../src/model/time.ts';
import type { StandRow } from '../src/model/types.ts';
import { readFiles } from './read-files.ts';
import { countStands, limitsOfStands, type MapElement, pointsOfElement } from './stands-on-map.ts';
import { readTable, writeTable } from './world-tables.ts';

interface MapFile {
  readonly osm3s: { readonly timestamp_osm_base: string };
  /** Only an answer that is not complete has it. */
  readonly remark?: string;
  readonly elements: readonly MapElement[];
}

const STANDS = 'world/map-stands.json';

const AIRPORT = 'aerodrome';

const [path, sourceId] = process.argv.slice(2);
if (path === undefined || sourceId === undefined)
  throw new Error('Give the file from OpenStreetMap and the identifier of its source.');
const { elements: all, osm3s, remark }: MapFile = JSON.parse(readFileSync(path, 'utf8'));
if (remark !== undefined) throw new Error(`The file is not complete. Get it again. ${remark}`);
/** An element is in the file 2 times if 2 areas of an airport contain it. */
const elements = [
  ...new Map(all.map((element) => [`${element.type}${element.id}`, element])).values(),
];
const date = dateOf(osm3s.timestamp_osm_base);

/** The file also contains the airports. Thus, a person cannot forget one of them. */
const codes = new Set(
  elements
    .filter(({ tags }) => tags.aeroway === AIRPORT)
    .flatMap(({ tags }) => (tags.iata ? [tags.iata] : [])),
);
if (codes.size === 0) throw new Error('The file has no airports.');

const { register } = readCorrectRegister(readFiles('.'));
const limits = limitsOfStands(register);
if (limits === null) throw new Error('A limit of the stands is missing from the limits table.');

const airports = [...codes].map((id) => {
  const airport = find(register, 'airports', id);
  if (airport === undefined) throw new Error(`${id} is not in the airport table.`);
  return airport;
});

function distanceTo(airport: GlobePosition, point: GlobePosition): number {
  const { east, north } = flatPosition(point, airport);
  return Math.hypot(east, north);
}

/** The file can contain more than one airport. Each element is at the nearest one. */
const nearestTo = (point: GlobePosition) =>
  airports.toSorted((a, b) => distanceTo(a, point) - distanceTo(b, point))[0]?.id;

const atAirport = Map.groupBy(elements, (element) => {
  const [point] = pointsOfElement(element);
  return point && nearestTo(point);
});

const table = readTable<StandRow>(STANDS);
const previous = new Map(table.rows.map((row) => [row.id, row]));
const rows = airports.flatMap((airport) => {
  const { id } = airport;
  const stands = countStands(atAirport.get(id) ?? [], airport, limits);
  console.log(`${id}: ${stands}`);
  const startDate = previous.get(id)?.startDate ?? date;
  return stands === 0 ? [] : [{ id, label: id, startDate, endDate: null, stands, date, sourceId }];
});
writeTable(STANDS, {
  ...table,
  rows: [...table.rows.filter(({ id }) => !codes.has(id)), ...rows].sort((a, b) =>
    a.id.localeCompare(b.id),
  ),
});
